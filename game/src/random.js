// A tiny seeded random source (mulberry32). Normal play seeds from the clock;
// screenshot scenes seed from the URL, so a staged frame is the same every time.

export function makeRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [lo, hi). */
export function range(rand, lo, hi) {
  return lo + rand() * (hi - lo);
}

/** Pick one entry of `list` weighted by `weightOf(entry)`. */
export function pickWeighted(rand, list, weightOf) {
  let total = 0;
  for (const item of list) total += weightOf(item);
  let roll = rand() * total;
  for (const item of list) {
    roll -= weightOf(item);
    if (roll <= 0) return item;
  }
  return list[list.length - 1];
}
