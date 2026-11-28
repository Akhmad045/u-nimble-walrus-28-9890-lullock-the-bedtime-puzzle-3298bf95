// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/**
 * The hub the moon-dial rings turn around, and the moon and cottage the beam connects.
 * The three sit on one straight line — moon, hub, cottage window — so the beam the
 * rings must line up runs exactly through every gap.
 */
export const HUB = { x: 640, y: 318 };
export const MOON = { x: 176, y: 118, radius: 46 };
export const COTTAGE = { x: 1064, y: 560, width: 150, height: 104 };

/** The three rings of the moon dial, inner to outer. */
export const RINGS = [
  { radius: 132, width: 26 },
  { radius: 196, width: 26 },
  { radius: 260, width: 26 },
];

/** Half the angular width of a ring's moonlight gap, in radians. */
export const GAP_HALF = 0.17;
/** How close a gap must be to the beam to count as aligned, in radians (~6 degrees). */
export const ALIGN_TOLERANCE = 0.105;
/** How near the beam a ring gives partial progress: full credit inside the tolerance, none at 90 degrees. */
export const PARTIAL_SPAN = Math.PI / 2;
/** The fastest a ring turns, radians per second: one slow, unhurried turn. */
export const MAX_TURN = 0.55;
/** How quickly a ring's spin eases toward the speed the player asks for. */
export const TURN_EASE = 6;
/** A ring must sit inside the tolerance this long, nearly still, before it locks. */
export const LOCK_SETTLE = 0.4;
/** A ring counts as nearly still below this spin, radians per second. */
export const STILL_SPIN = 0.05;
/** How fast the displayed dimming chases the puzzle's progress: slow enough to never jump. */
export const DIM_EASE = 0.8;
/** Seconds the full moonbeam rests on the cottage window before the breathing cue. */
export const BEAM_REST = 1.2;

/** The closing breathing cue: four slow breaths, about forty seconds in all. */
export const BREATH = { in: 4, hold: 1, out: 5, breaths: 4 };

/** Dusk colours (start of the session) and deep-night colours (its end). */
export const PALETTE = {
  skyDuskTop: '#3a3f6e',
  skyDuskBottom: '#8a6f8f',
  skyNightTop: '#070a1d',
  skyNightBottom: '#141a38',
  moon: '#f7ecc8',
  moonGlow: '#f7ecc8',
  ring: '#8d94b8',
  ringAligned: '#f7ecc8',
  beam: '#f2e3ae',
  star: '#e8ecff',
  cottageWall: '#4a3a52',
  cottageRoof: '#2e2438',
  windowLit: '#ffd98a',
  firefly: '#cfe8a8',
  text: '#e9e6f2',
  muted: '#b9b4cc',
  panel: '#1c2140',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
