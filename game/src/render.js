// Drawing only: the puzzle's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. The sky, the stars, the moon, the cottage and the beam are all painted from the
// puzzle's dimLevel, so the scene darkens smoothly as the rings settle — never in a jump.
import { COTTAGE, FIELD, FONT, GAP_HALF, HUB, MOON, PALETTE, RINGS } from './config.js';
import { angleDistance } from './puzzle.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_BREATH = 'breath';
export const SCREEN_GOODNIGHT = 'goodnight';

/** Seeded star and firefly positions, so a seed always paints the same sky. */
const STAR_COUNT = 110;
const FIREFLY_COUNT = 14;

function hexRgb(hex) {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function mix(a, b, t) {
  const from = hexRgb(a);
  const to = hexRgb(b);
  return `rgb(${from.map((v, i) => Math.round(v + (to[i] - v) * t)).join(',')})`;
}

export function createRenderer(canvas, random) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  const stars = [];
  for (let i = 0; i < STAR_COUNT; i += 1) {
    stars.push({ x: random() * FIELD.width, y: random() * FIELD.height * 0.62, size: 0.6 + random() * 1.6, twinkle: random() * Math.PI * 2 });
  }
  const fireflies = [];
  for (let i = 0; i < FIREFLY_COUNT; i += 1) {
    fireflies.push({ x: 120 + random() * 1040, y: 300 + random() * 300, phase: random() * Math.PI * 2, speed: 0.2 + random() * 0.3 });
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align = 'center') {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function drawSky(dim) {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, mix(PALETTE.skyDuskTop, PALETTE.skyNightTop, dim));
    gradient.addColorStop(1, mix(PALETTE.skyDuskBottom, PALETTE.skyNightBottom, dim));
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawStars(dim, time) {
    for (const star of stars) {
      const twinkle = 0.75 + 0.25 * Math.sin(time * 0.4 + star.twinkle);
      context.globalAlpha = dim * twinkle;
      context.fillStyle = PALETTE.star;
      context.beginPath();
      context.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawMoon(dim) {
    const glow = context.createRadialGradient(MOON.x, MOON.y, 10, MOON.x, MOON.y, 130);
    glow.addColorStop(0, 'rgba(247, 236, 200, 0.35)');
    glow.addColorStop(1, 'rgba(247, 236, 200, 0)');
    context.fillStyle = glow;
    context.fillRect(MOON.x - 130, MOON.y - 130, 260, 260);
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(MOON.x, MOON.y, MOON.radius, 0, Math.PI * 2);
    context.fill();
    // The crescent: a bite taken out of the moon by the night sky above it.
    context.fillStyle = mix(PALETTE.skyDuskTop, PALETTE.skyNightTop, dim);
    context.beginPath();
    context.arc(MOON.x + 22, MOON.y - 14, MOON.radius - 6, 0, Math.PI * 2);
    context.fill();
  }

  function drawHill(dim) {
    context.fillStyle = mix('#3d3358', '#0b0f24', dim);
    context.beginPath();
    context.moveTo(0, FIELD.height);
    context.lineTo(0, 640);
    context.quadraticCurveTo(640, 580, FIELD.width, 648);
    context.lineTo(FIELD.width, FIELD.height);
    context.closePath();
    context.fill();
  }

  function drawCottage(beam) {
    const cx = COTTAGE.x;
    const cy = COTTAGE.y;
    const w = COTTAGE.width;
    const h = COTTAGE.height;
    context.fillStyle = PALETTE.cottageWall;
    context.fillRect(cx - w / 2, cy - h, w, h);
    context.fillStyle = PALETTE.cottageRoof;
    context.beginPath();
    context.moveTo(cx - w / 2 - 12, cy - h);
    context.lineTo(cx, cy - h - 52);
    context.lineTo(cx + w / 2 + 12, cy - h);
    context.closePath();
    context.fill();
    // The one lit window: it brightens as the beam comes home.
    const windowGlow = 0.35 + 0.65 * beam;
    context.globalAlpha = windowGlow;
    context.fillStyle = PALETTE.windowLit;
    context.fillRect(cx - 18, cy - h + 26, 36, 36);
    context.globalAlpha = windowGlow * 0.25;
    const glow = context.createRadialGradient(cx, cy - h + 44, 4, cx, cy - h + 44, 70);
    glow.addColorStop(0, 'rgba(255, 217, 138, 0.5)');
    glow.addColorStop(1, 'rgba(255, 217, 138, 0)');
    context.fillStyle = glow;
    context.fillRect(cx - 70, cy - h - 26, 140, 140);
    context.globalAlpha = 1;
    // A quiet door, a chimney on the roof, and a curl of smoke above it.
    context.fillStyle = PALETTE.cottageRoof;
    context.fillRect(cx + 34, cy - 30, 26, 30);
    context.fillRect(cx + 36, cy - h - 58, 16, 34);
    context.fillStyle = 'rgba(233, 230, 242, 0.3)';
    context.beginPath();
    context.arc(cx + 44, cy - h - 66, 6, 0, Math.PI * 2);
    context.arc(cx + 50, cy - h - 80, 8, 0, Math.PI * 2);
    context.fill();
  }

  function drawRings(puzzle, selected) {
    for (let index = 0; index < puzzle.rings.length; index += 1) {
      const ring = puzzle.rings[index];
      const spec = RINGS[index];
      const aligned = ring.aligned;
      context.lineWidth = spec.width;
      context.strokeStyle = aligned ? PALETTE.ringAligned : PALETTE.ring;
      context.globalAlpha = aligned ? 0.95 : 0.55;
      if (aligned) {
        context.shadowColor = PALETTE.ringAligned;
        context.shadowBlur = 18;
      }
      context.beginPath();
      // The ring is one long arc with a gap where the moonlight passes through.
      context.arc(HUB.x, HUB.y, spec.radius, ring.angle + GAP_HALF, ring.angle - GAP_HALF + Math.PI * 2);
      context.stroke();
      context.shadowBlur = 0;
      context.globalAlpha = 1;
      // The selected ring wears a soft outer halo, so the player always knows which one turns.
      if (selected === index && !ring.locked) {
        context.lineWidth = 2;
        context.strokeStyle = 'rgba(233, 230, 242, 0.5)';
        context.beginPath();
        context.arc(HUB.x, HUB.y, spec.radius + spec.width / 2 + 8, 0, Math.PI * 2);
        context.stroke();
      }
      // A locked ring keeps a firefly at its gap, a small light that stays.
      if (ring.locked) {
        const fx = HUB.x + Math.cos(ring.angle) * spec.radius;
        const fy = HUB.y + Math.sin(ring.angle) * spec.radius;
        context.fillStyle = PALETTE.firefly;
        context.beginPath();
        context.arc(fx, fy, 5, 0, Math.PI * 2);
        context.fill();
      }
    }
    // The hub: a small still moon at the centre of the dial.
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(HUB.x, HUB.y, 16, 0, Math.PI * 2);
    context.fill();
  }

  /**
   * How much moonlight a ring lets through: only while its gap truly overlaps the
   * beam — the gap's own half-width plus a little for the beam's width. A ring a
   * whole turn away lets nothing through, however close the puzzle is overall.
   */
  function ringPass(ring) {
    if (ring.locked) return 1;
    return Math.max(0, 1 - angleDistance(ring.angle, ring.target) / (GAP_HALF + 0.05));
  }

  function drawBeam(puzzle) {
    // The beam travels from the moon to the cottage window, and it only shines as far
    // as the rings let it: it stops at the first ring whose gap is not lined up with
    // it, so the player can see exactly how far the moonlight has come.
    const credits = puzzle.rings.map(ringPass); // inner to outer, as puzzle holds them
    const wx = COTTAGE.x;
    const wy = COTTAGE.y - COTTAGE.height + 44;
    const ux = (wx - MOON.x) / Math.hypot(wx - MOON.x, wy - MOON.y);
    const uy = (wy - MOON.y) / Math.hypot(wx - MOON.x, wy - MOON.y);
    // Points along the beam where it meets each ring, outer to inner on the moon side,
    // then the hub, then inner to outer on the window side.
    const radii = [RINGS[2].radius, RINGS[1].radius, RINGS[0].radius];
    const points = [{ x: MOON.x, y: MOON.y }];
    for (const radius of radii) points.push({ x: HUB.x - ux * radius, y: HUB.y - uy * radius });
    points.push({ x: HUB.x, y: HUB.y });
    for (const radius of [RINGS[0].radius, RINGS[1].radius, RINGS[2].radius]) {
      points.push({ x: HUB.x + ux * radius, y: HUB.y + uy * radius });
    }
    points.push({ x: wx, y: wy });
    // The strength of each stretch: the moon-to-first-ring stretch always shines; each
    // stretch past a ring shines only as much as that ring lets through.
    const outerFirst = [credits[2], credits[1], credits[0]];
    const strengths = [1];
    for (let i = 0; i < 3; i += 1) strengths.push(Math.min(...outerFirst.slice(0, i + 1)));
    for (let i = 0; i < 4; i += 1) strengths.push(Math.min(...credits));
    context.strokeStyle = PALETTE.beam;
    context.lineCap = 'round';
    context.shadowColor = PALETTE.beam;
    context.shadowBlur = 16;
    for (let i = 0; i < points.length - 1; i += 1) {
      const strength = strengths[i];
      if (strength <= 0.02) continue;
      context.globalAlpha = strength * 0.85;
      context.lineWidth = 7;
      context.beginPath();
      context.moveTo(points[i].x, points[i].y);
      context.lineTo(points[i + 1].x, points[i + 1].y);
      context.stroke();
      context.lineWidth = 2.5;
      context.globalAlpha = strength;
      context.beginPath();
      context.moveTo(points[i].x, points[i].y);
      context.lineTo(points[i + 1].x, points[i + 1].y);
      context.stroke();
    }
    context.shadowBlur = 0;
    context.globalAlpha = 1;
  }

  function drawFireflies(dim, time) {
    for (const fly of fireflies) {
      const x = fly.x + Math.sin(time * fly.speed + fly.phase) * 26;
      const y = fly.y + Math.cos(time * fly.speed * 0.7 + fly.phase) * 14;
      context.globalAlpha = dim * (0.35 + 0.3 * Math.sin(time * 0.9 + fly.phase));
      context.fillStyle = PALETTE.firefly;
      context.beginPath();
      context.arc(x, y, 2.4, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawPanel(title, lines, prompt) {
    const width = 640;
    const height = 150 + lines.length * 34;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.globalAlpha = 0.95;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, width, height);
    context.globalAlpha = 1;
    text(title, FIELD.width / 2, y + 72, 46, PALETTE.text);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 122 + index * 34, 21, PALETTE.muted);
    }
    text(prompt, FIELD.width / 2, y + height - 34, 22, PALETTE.windowLit);
  }

  function drawBreath(breath, time) {
    const dim = 0.92;
    drawSky(dim);
    drawStars(dim, time);
    // The breathing moon: it grows as you breathe in, rests, and shrinks as you breathe out.
    let scale = 1;
    if (breath.phase === 'in') scale = 0.85 + 0.3 * breath.phaseProgress;
    else if (breath.phase === 'hold') scale = 1.15;
    else if (breath.phase === 'out') scale = 1.15 - 0.3 * breath.phaseProgress;
    const radius = 92 * scale;
    const glow = context.createRadialGradient(FIELD.width / 2, 300, 10, FIELD.width / 2, 300, 260);
    glow.addColorStop(0, 'rgba(247, 236, 200, 0.30)');
    glow.addColorStop(1, 'rgba(247, 236, 200, 0)');
    context.fillStyle = glow;
    context.fillRect(FIELD.width / 2 - 260, 40, 520, 520);
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(FIELD.width / 2, 300, radius, 0, Math.PI * 2);
    context.fill();
    const cue = breath.phase === 'in' ? 'breathe in…' : breath.phase === 'hold' ? 'hold…' : '…breathe out';
    text(cue, FIELD.width / 2, 520, 34, PALETTE.text);
    // Four small dots: one lights for each breath already taken.
    for (let i = 0; i < 4; i += 1) {
      context.fillStyle = i < breath.breathIndex ? PALETTE.windowLit : 'rgba(233, 230, 242, 0.35)';
      context.beginPath();
      context.arc(FIELD.width / 2 - 45 + i * 30, 566, 7, 0, Math.PI * 2);
      context.fill();
    }
    text('slowly, in your own time', FIELD.width / 2, 620, 20, PALETTE.muted);
  }

  /** Paint one frame: the night scene, then the panel for the screen the game is on. */
  function draw(puzzle, breath, screen, selected, time) {
    const dim = puzzle.dimLevel;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.skyNightTop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    if (screen === SCREEN_BREATH) {
      drawBreath(breath, time);
      return;
    }
    drawSky(dim);
    drawStars(dim, time);
    drawMoon(dim);
    drawHill(dim);
    drawCottage(Math.min(...puzzle.rings.map(ringPass)));
    drawRings(puzzle, selected);
    // The beam is painted last, over the roof and through the gaps, so it reaches the window.
    drawBeam(puzzle);
    drawFireflies(dim, time);

    if (screen === SCREEN_TITLE) {
      drawPanel('Lullock', [
        'Guide the moonbeam home, one slow turn at a time.',
        'Drag a ring, or choose it with 1 2 3 and turn it with ← →.',
        'Line up all three gaps of moonlight with the moon.',
        'There is no hurry here. No score, no timer, no way to fail.',
      ], 'Press Space or click to begin');
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Resting…', ['The rings will wait for you.'], 'Press P to carry on');
    } else if (screen === SCREEN_GOODNIGHT) {
      drawPanel('good night', [
        'The moonbeam is home, and the house is asleep.',
        'Sleep well.',
      ], 'Press Space to begin again');
    } else if (screen === SCREEN_PLAY) {
      const settled = puzzle.alignedCount;
      const hint = settled === 0
        ? 'turn a ring until its gap of moonlight points at the moon'
        : settled < 3
          ? `${settled} of 3 rings settled — the night grows darker`
          : 'the moonbeam is home';
      text(hint, FIELD.width / 2, 52, 22, PALETTE.muted);
      text('Lullock', 28, 52, 24, PALETTE.text, 'left');
      text('P to rest', FIELD.width - 28, 52, 20, PALETTE.muted, 'right');
    }
  }

  /** Convert a pointer's client coordinates into playfield coordinates. */
  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - view.x / (window.devicePixelRatio || 1)) / (view.scale / (window.devicePixelRatio || 1)),
      y: (clientY - rect.top - view.y / (window.devicePixelRatio || 1)) / (view.scale / (window.devicePixelRatio || 1)),
    };
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toField };
}
