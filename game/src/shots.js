// The screenshot scenes behind ?shot=start|mid|late|breath. Each one plays the real
// rules forward from a fresh puzzle for a fixed number of steps, steered by a simple
// autopilot that turns each ring toward where that scene needs it, so the frame is what
// a real session looks like at that moment and the same seed always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_BREATH, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** How close, in radians, a ring must be to its staged angle before the pilot lets go. */
const ARRIVE = 0.03;
/** The most simulated seconds any scene may run before it gives up waiting. */
const LIMIT_SECONDS = 180;

/** -1, 0 or 1: which way a ring must turn to reach `wanted`, by the short way round. */
function rateToward(angle, wanted) {
  let distance = (wanted - angle) % (Math.PI * 2);
  if (distance > Math.PI) distance -= Math.PI * 2;
  if (distance < -Math.PI) distance += Math.PI * 2;
  if (distance > ARRIVE) return 1;
  if (distance < -ARRIVE) return -1;
  return 0;
}

/** Step the real puzzle until every ring is turning no more, or the limit runs out. */
function settle(puzzle, wanted) {
  for (let index = 0; index < LIMIT_SECONDS / STEP; index += 1) {
    const rates = puzzle.state.rings.map((ring, i) => (ring.locked ? 0 : rateToward(ring.angle, wanted[i])));
    puzzle.step(STEP, rates);
    if (rates.every((rate) => rate === 0)) break;
  }
}

/** Let the dimming catch up with the progress, so the staged frame shows the true night. */
function dimSettle(puzzle, seconds) {
  for (let index = 0; index < seconds / STEP; index += 1) puzzle.step(STEP, [0, 0, 0]);
}

/**
 * Set `puzzle` and `breath` to the named scene (start, mid, late or breath; any other
 * name is start) and return the screen to draw over it and the scene's clock.
 */
export function stageShot(name, puzzle, breath) {
  puzzle.reset();
  const targets = puzzle.state.rings.map((ring) => ring.target);
  if (name !== 'mid' && name !== 'late' && name !== 'breath') {
    dimSettle(puzzle, 2);
    return { screen: SCREEN_TITLE, time: 12 };
  }
  if (name === 'mid') {
    // Two rings settled, the third halfway home: the beam half-lit, the night half-dark.
    settle(puzzle, [targets[0], targets[1], targets[2] + 1.0]);
    dimSettle(puzzle, 6);
    return { screen: SCREEN_PLAY, time: 40 };
  }
  settle(puzzle, targets);
  dimSettle(puzzle, 6);
  if (name !== 'breath') {
    return { screen: SCREEN_PLAY, time: 80 };
  }
  // All three settled, the beam home, and the breathing cue halfway through its second breath.
  breath.start();
  for (let index = 0; index < (4 + 1 + 5 + 2) / STEP; index += 1) breath.step(STEP);
  return { screen: SCREEN_BREATH, time: 100 };
}
