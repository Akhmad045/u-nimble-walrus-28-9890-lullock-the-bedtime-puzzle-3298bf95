// A small seeded random number generator (mulberry32), so a ?seed=N session always
// starts the same way: the same ring angles, the same stars, the same fireflies.

/** Returns a function that yields a float in [0, 1) from the given seed. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
