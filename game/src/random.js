// Seeded chance: one mulberry32 stream per game, so a ?seed= day deals
// the same fish in the same order and the staged screenshots are stable.

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const range = (rng, lo, hi) => lo + rng() * (hi - lo);
export const intRange = (rng, lo, hi) => Math.floor(range(rng, lo, hi + 1));
export const chance = (rng, p) => rng() < p;
export const pick = (rng, list) => list[Math.floor(rng() * list.length)];

// Weighted pick over [{weight, ...}] rows; weights may be any positives.
export function weightedPick(rng, rows) {
  let total = 0;
  for (const row of rows) total += Math.max(0, row.weight);
  if (total <= 0) return rows[0];
  let roll = rng() * total;
  for (const row of rows) {
    roll -= Math.max(0, row.weight);
    if (roll <= 0) return row;
  }
  return rows[rows.length - 1];
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);
