// Calm ambient sound, synthesised with WebAudio only: no audio files, no network. A
// soft low pad hums underneath, a slow pentatonic lullaby plucks one quiet note every
// few seconds, and a faint chime marks a ring settling into place. Everything starts
// only after the player's first gesture, and the whole mix quiets as the night deepens.

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33];
const PLUCK_EVERY = 8;

export function createAudio() {
  let context = null;
  let master = null;
  let lullabyGain = null;
  let noteIndex = 0;
  let lastPluck = 0;

  /** Build the graph on the player's first gesture; browsers forbid sound before one. */
  function ensure() {
    if (context !== null) {
      if (context.state === 'suspended') context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0.9;
    master.connect(context.destination);

    // The pad: two low, detuned voices through a soft lowpass, breathing very slowly.
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    filter.connect(master);
    const lfo = context.createOscillator();
    lfo.frequency.value = 0.05;
    const lfoGain = context.createGain();
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
    for (const [frequency, gain] of [[110, 0.05], [164.81, 0.035], [220, 0.02]]) {
      const voice = context.createOscillator();
      voice.type = 'triangle';
      voice.frequency.value = frequency;
      voice.detune.value = (frequency === 110 ? -4 : 3);
      const voiceGain = context.createGain();
      voiceGain.gain.value = gain;
      voice.connect(voiceGain);
      voiceGain.connect(filter);
      voice.start();
    }

    lullabyGain = context.createGain();
    lullabyGain.gain.value = 0.5;
    lullabyGain.connect(master);
    lastPluck = context.currentTime;
  }

  function pluck(frequency, volume) {
    const voice = context.createOscillator();
    voice.type = 'sine';
    voice.frequency.value = frequency;
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0, context.currentTime);
    envelope.gain.linearRampToValueAtTime(volume, context.currentTime + 0.08);
    envelope.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 3.5);
    voice.connect(envelope);
    envelope.connect(lullabyGain);
    voice.start();
    voice.stop(context.currentTime + 3.6);
  }

  /** One frame of the lullaby: a quiet note every few seconds, fading as the night deepens. */
  function tick(dimLevel) {
    if (context === null || lullabyGain === null) return;
    if (context.currentTime - lastPluck < PLUCK_EVERY) return;
    lastPluck = context.currentTime;
    pluck(PENTATONIC[noteIndex % PENTATONIC.length], 0.06 * (1 - dimLevel * 0.7));
    noteIndex += 1;
  }

  /** Ease the whole mix toward quiet as the scene dims: full at dusk, a whisper at night. */
  function setQuiet(dimLevel) {
    if (context === null || master === null) return;
    const target = 0.9 * (1 - dimLevel * 0.85);
    master.gain.setTargetAtTime(target, context.currentTime, 0.8);
  }

  /** The soft chime of a ring settling into its place. */
  function chime() {
    if (context === null) return;
    pluck(880, 0.05);
    pluck(1318.5, 0.03);
  }

  return { ensure, tick, setQuiet, chime, get ready() { return context !== null; } };
}
