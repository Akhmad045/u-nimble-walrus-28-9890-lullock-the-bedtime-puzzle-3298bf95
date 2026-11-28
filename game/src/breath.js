// The closing breathing cue, as a small state machine with no drawing and no browser
// in it: a slow breath in, a short hold, a slow breath out, repeated for a few breaths,
// then done. The renderer reads phase and phaseProgress to grow and shrink the moon.
import { BREATH } from './config.js';

const PHASES = ['in', 'hold', 'out'];

export function createBreath() {
  const state = { phase: 'idle', phaseT: 0, phaseProgress: 0, breathIndex: 0, done: false };

  function phaseDuration(phase) {
    return BREATH[phase];
  }

  function start() {
    state.phase = 'in';
    state.phaseT = 0;
    state.phaseProgress = 0;
    state.breathIndex = 0;
    state.done = false;
  }

  function step(dt) {
    if (state.done || state.phase === 'idle') return;
    state.phaseT += dt;
    const duration = phaseDuration(state.phase);
    state.phaseProgress = Math.min(1, state.phaseT / duration);
    if (state.phaseT < duration) return;
    state.phaseT = 0;
    state.phaseProgress = 0;
    const next = PHASES[PHASES.indexOf(state.phase) + 1];
    if (next) {
      state.phase = next;
      return;
    }
    state.breathIndex += 1;
    if (state.breathIndex >= BREATH.breaths) {
      state.phase = 'done';
      state.done = true;
    } else {
      state.phase = 'in';
    }
  }

  return { state, start, step };
}
