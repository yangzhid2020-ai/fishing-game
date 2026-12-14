// The twelve fish of Duskwater Lake: rarity, home water, size, price, fight
// and the colours fishart.js paints them with. Cast distance decides which
// of them can bite: the shallows by the reeds, the open middle, or the deep
// far water only a long cast (or a better rod) reaches.

export const RARITIES = [
  { id: 'common', label: 'Common', color: '#b8c4ce', weight: 100 },
  { id: 'rare', label: 'Rare', color: '#4fc3e8', weight: 34 },
  { id: 'epic', label: 'Epic', color: '#c792ff', weight: 11 },
  { id: 'legendary', label: 'Legendary', color: '#ffc857', weight: 3.2 },
];

export const rarityOf = (id) => RARITIES.find((r) => r.id === id);

// zone: 0 shallows, 1 open water, 2 deep far water. fight: how hard it runs
// against the line (tension per second while struggling). pricePerKg in coins.
export const SPECIES = [
  { id: 'bluegill', name: 'Bluegill', rarity: 'common', zone: 0, kg: [0.1, 0.6], pricePerKg: 14, fight: 0.55,
    body: '#5b7fa6', belly: '#d9e4ec', fin: '#33506e', pattern: 'bars', stripe: '#2e4a66', round: 0.72 },
  { id: 'perch', name: 'Yellow Perch', rarity: 'common', zone: 0, kg: [0.15, 0.9], pricePerKg: 16, fight: 0.65,
    body: '#c9a83c', belly: '#f2e3ae', fin: '#d97b2f', pattern: 'bars', stripe: '#6e5a1e', round: 0.5 },
  { id: 'carp', name: 'Common Carp', rarity: 'common', zone: 1, kg: [0.8, 4.5], pricePerKg: 11, fight: 0.9,
    body: '#9a7b4f', belly: '#e3d3ae', fin: '#6e5636', pattern: 'scales', stripe: '#7a6238', round: 0.46 },
  { id: 'catfish', name: 'Channel Catfish', rarity: 'common', zone: 1, kg: [0.7, 5.5], pricePerKg: 13, fight: 1.0,
    body: '#5d6b74', belly: '#cfd8dc', fin: '#3d4a52', pattern: 'plain', stripe: '#46545e', round: 0.4, whiskers: true },
  { id: 'trout', name: 'Rainbow Trout', rarity: 'rare', zone: 1, kg: [0.4, 2.6], pricePerKg: 34, fight: 1.15,
    body: '#7fae9e', belly: '#eef3ea', fin: '#52796b', pattern: 'rainbow', stripe: '#e87a9a', round: 0.42 },
  { id: 'bass', name: 'Largemouth Bass', rarity: 'rare', zone: 0, kg: [0.5, 3.8], pricePerKg: 30, fight: 1.25,
    body: '#5e7d46', belly: '#e6ecd2', fin: '#3f5a2e', pattern: 'lateral', stripe: '#33491f', round: 0.48 },
  { id: 'walleye', name: 'Walleye', rarity: 'rare', zone: 2, kg: [0.6, 4.2], pricePerKg: 36, fight: 1.1,
    body: '#8a8552', belly: '#efe9c8', fin: '#5e5a36', pattern: 'mottle', stripe: '#6b663c', round: 0.4 },
  { id: 'pike', name: 'Northern Pike', rarity: 'epic', zone: 1, kg: [1.2, 7.5], pricePerKg: 48, fight: 1.55,
    body: '#4f7355', belly: '#dce8d2', fin: '#33503a', pattern: 'spots', stripe: '#cfe0b8', round: 0.3, long: true },
  { id: 'koi', name: 'Golden Koi', rarity: 'epic', zone: 0, kg: [0.8, 4.0], pricePerKg: 85, fight: 1.2,
    body: '#e8a33c', belly: '#fdf0d2', fin: '#c97e24', pattern: 'koi', stripe: '#fdf6e0', round: 0.5 },
  { id: 'muskie', name: 'Muskellunge', rarity: 'epic', zone: 2, kg: [2.0, 11], pricePerKg: 55, fight: 1.8,
    body: '#6e7d5a', belly: '#e8ecd8', fin: '#47543a', pattern: 'bars', stripe: '#46543a', round: 0.3, long: true },
  { id: 'sturgeon', name: 'Moonlit Sturgeon', rarity: 'legendary', zone: 2, kg: [4, 18], pricePerKg: 95, fight: 2.1,
    body: '#7d8aa8', belly: '#e8ecf6', fin: '#525f7d', pattern: 'plates', stripe: '#aebad2', round: 0.34, long: true },
  { id: 'aurora', name: 'Aurora Salmon', rarity: 'legendary', zone: 2, kg: [1.5, 6.5], pricePerKg: 130, fight: 1.9,
    body: '#4f9e8f', belly: '#f2e8f6', fin: '#2e6e7d', pattern: 'aurora', stripe: '#b48ce8', round: 0.42 },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);

/** Which zone a cast landing at fraction `reach` (0 dock .. 1 far shore) fishes. */
export function zoneOf(reach) {
  return reach < 0.38 ? 0 : reach < 0.72 ? 1 : 2;
}

export const ZONE_NAMES = ['the reed shallows', 'open water', 'the deep far water'];

/**
 * Roll the fish that takes the bait in `zone`. Neighbouring zones stray in at
 * low weight; better bait lifts rare-and-up weights. Returns a catch record.
 */
export function rollCatch(rand, zone, baitLevel) {
  const pool = SPECIES.map((s) => {
    const zoneFactor = s.zone === zone ? 1 : Math.abs(s.zone - zone) === 1 ? 0.22 : 0.04;
    const rarityBoost = s.rarity === 'common' ? 1 : 1 + baitLevel * 0.55;
    return { s, w: rarityOf(s.rarity).weight * zoneFactor * rarityBoost };
  });
  let total = 0;
  for (const p of pool) total += p.w;
  let roll = rand() * total;
  let chosen = pool[pool.length - 1].s;
  for (const p of pool) {
    roll -= p.w;
    if (roll <= 0) { chosen = p.s; break; }
  }
  // Weight skews small: the square of a uniform roll toward the low end.
  const t = rand() * rand();
  const kg = chosen.kg[0] + (chosen.kg[1] - chosen.kg[0]) * (0.15 + 0.85 * t);
  const price = Math.max(2, Math.round(kg * chosen.pricePerKg));
  return { speciesId: chosen.id, kg: Math.round(kg * 100) / 100, price };
}
