// Small deterministic RNG (mulberry32) plus a stateless hash for rain and sparkle
// placement, so a staged screenshot is the same frame on every run.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic pseudo-random value in [0, 1) from integer inputs; no stored state. */
export function hash2(x, y, salt) {
  let h = (x * 374761393 + y * 668265263 + salt * 974634211) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = (h ^ (h >>> 16)) >>> 0;
  return h / 4294967296;
}

/** A value in [lo, hi) drawn from the stream `rng`. */
export function range(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

/** Pick an element from `items` using the stream `rng`. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length) % items.length];
}
