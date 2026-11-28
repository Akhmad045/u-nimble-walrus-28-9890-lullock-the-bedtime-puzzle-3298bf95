// The puzzle's rules and state, with no drawing and no browser in it: three rings turn
// slowly around the hub, each carrying one gap of moonlight. A gap lined up with the beam
// — the line from the hub to the moon — counts as aligned; a ring that sits aligned and
// nearly still locks, and the scene dims as the rings settle. step() advances one fixed
// step and the caller reads progress, dimLevel and complete from the state.
import { ALIGN_TOLERANCE, DIM_EASE, HUB, LOCK_SETTLE, MAX_TURN, MOON, PARTIAL_SPAN, RINGS, STILL_SPIN, TURN_EASE } from './config.js';

/** The smallest angle between two directions, in radians, always 0..PI. */
export function angleDistance(a, b) {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

/** The beam's direction: from the hub toward the moon. Every gap must point along it. */
export const BEAM_ANGLE = Math.atan2(MOON.y - HUB.y, MOON.x - HUB.x);

export function createPuzzle(random) {
  const rings = RINGS.map(() => ({
    angle: random() * Math.PI * 2,
    target: BEAM_ANGLE,
    spin: 0,
    aligned: false,
    locked: false,
    lockTimer: 0,
  }));
  const state = { rings, alignedCount: 0, progress: 0, dimLevel: 0, complete: false };

  function reset() {
    for (const ring of rings) {
      ring.angle = random() * Math.PI * 2;
      ring.spin = 0;
      ring.aligned = false;
      ring.locked = false;
      ring.lockTimer = 0;
    }
    state.alignedCount = 0;
    state.progress = 0;
    state.dimLevel = 0;
    state.complete = false;
  }

  /**
   * Drag a ring straight to a new angle: a pointer drag moves the ring at once, and
   * the ring is left spinning, so it cannot lock until the player lets it settle.
   * A locked ring does not move.
   */
  function nudgeRing(index, delta) {
    const ring = rings[index];
    if (ring.locked) return;
    ring.angle += delta;
    ring.spin = delta / (1 / 60);
  }

  /**
   * One fixed step. `turns` holds -1, 0 or 1 per ring: the direction the player is
   * turning that ring this step. A locked ring no longer turns.
   */
  function step(dt, turns) {
    let aligned = 0;
    let progress = 0;
    for (let index = 0; index < rings.length; index += 1) {
      const ring = rings[index];
      if (!ring.locked) {
        const wanted = (turns[index] || 0) * MAX_TURN;
        ring.spin += (wanted - ring.spin) * Math.min(1, TURN_EASE * dt);
        ring.angle += ring.spin * dt;
      } else {
        ring.spin = 0;
      }
      const distance = angleDistance(ring.angle, ring.target);
      const near = distance <= ALIGN_TOLERANCE;
      if (near && Math.abs(ring.spin) < STILL_SPIN) ring.lockTimer += dt;
      else ring.lockTimer = 0;
      if (ring.lockTimer >= LOCK_SETTLE) ring.locked = true;
      ring.aligned = near || ring.locked;
      if (ring.aligned) aligned += 1;
      // Partial credit: a ring halfway to the beam is halfway there.
      progress += ring.locked ? 1 : Math.max(0, 1 - distance / PARTIAL_SPAN);
    }
    state.alignedCount = aligned;
    state.progress = progress / rings.length;
    // The dimming chases the progress slowly, so the light never jumps.
    state.dimLevel += (state.progress - state.dimLevel) * Math.min(1, DIM_EASE * dt);
    state.complete = aligned === rings.length;
  }

  return { state, reset, step, nudgeRing };
}
