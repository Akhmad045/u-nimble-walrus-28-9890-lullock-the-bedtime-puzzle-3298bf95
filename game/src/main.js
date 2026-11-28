// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The session moves between five screens: title, play, paused, breath and
// goodnight. There is no score, no timer and no fail state — only the rings, the dimming
// night, and the breathing cue at the end.
//
// ?seed=N fixes the ring angles and the stars. ?shot=start|mid|late|breath (with
// &seed=N) stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEAM_REST, STEP } from './config.js';
import { createRandom } from './random.js';
import { createPuzzle } from './puzzle.js';
import { createBreath } from './breath.js';
import { createAudio } from './audio.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { SCREEN_BREATH, SCREEN_GOODNIGHT, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const puzzle = createPuzzle(random);
const breath = createBreath();
const audio = createAudio();
const renderer = createRenderer(canvas, random);

function runShot(name) {
  const scene = stageShot(name, puzzle, breath);
  let painted = 0;
  function paint() {
    renderer.draw(puzzle.state, breath.state, scene.screen, 0, scene.time);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer.toField);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let time = 0;
  let beamRest = 0;
  let lockedCount = 0;

  // What the playtest reads: the screen, the progress, the rings and the breath, live.
  function publishState() {
    window.__lullock = {
      screen,
      progress: puzzle.state.progress,
      dimLevel: puzzle.state.dimLevel,
      complete: puzzle.state.complete,
      alignedCount: puzzle.state.alignedCount,
      rings: puzzle.state.rings.map((ring) => ({ angle: ring.angle, target: ring.target, locked: ring.locked })),
      breathPhase: breath.state.phase,
      breathIndex: breath.state.breathIndex,
      breathDone: breath.state.done,
      selected: input.selected,
      audioReady: audio.ready,
    };
  }

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startSession() {
    puzzle.reset();
    beamRest = 0;
    lockedCount = 0;
    screen = SCREEN_PLAY;
    audio.ensure();
    announce('Playing. Turn the rings so their gaps of moonlight point at the moon.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_GOODNIGHT)) startSession();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Resting. The rings will wait for you.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    if (screen === SCREEN_PLAY) {
      const drag = input.takeDrag();
      if (drag.delta !== 0) puzzle.nudgeRing(drag.index, drag.delta);
      const turns = [0, 0, 0];
      turns[input.selected] = input.direction();
      puzzle.step(STEP, turns);
      if (puzzle.state.alignedCount > lockedCount) {
        lockedCount = puzzle.state.alignedCount;
        audio.chime();
        if (lockedCount === 1) announce('One ring settled. Two to go.');
        else if (lockedCount === 2) announce('Two rings settled. One to go.');
      }
      audio.setQuiet(puzzle.state.dimLevel);
      audio.tick(puzzle.state.dimLevel);
      if (puzzle.state.complete) {
        beamRest += STEP;
        if (beamRest >= BEAM_REST) {
          breath.start();
          screen = SCREEN_BREATH;
          announce('The moonbeam is home. Now breathe with the moon.');
        }
      }
    } else if (screen === SCREEN_BREATH) {
      breath.step(STEP);
      audio.setQuiet(0.9);
      if (breath.state.done) {
        screen = SCREEN_GOODNIGHT;
        announce('Good night. The moonbeam is home, and the house is asleep.');
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY || screen === SCREEN_BREATH) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY || screen === SCREEN_BREATH)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    time += 1 / 60;
    renderer.draw(puzzle.state, breath.state, screen, input.selected, time);
    publishState();
  }

  // Leaving the tab pauses a running game rather than letting the night pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Resting. The rings will wait for you.');
    }
  });

  announce('Lullock. Press Space or click to begin.');
  publishState();
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
