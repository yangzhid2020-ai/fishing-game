// Shared numbers: the stage, the day, and the four upgrade tracks the dock
// shop sells. Everything visual derives from these so the scene, the HUD and
// the mechanics agree about where the water is.

export const W = 1280;
export const H = 720;
export const HORIZON = 408;          // y of the far shore / waterline
export const DOCK_X = 150;           // where the fisherman stands
export const DOCK_Y = 512;           // dock deck height
export const ROD_TIP = { x: 238, y: 408 };
export const DAY_SECONDS = 180;      // one fishing day: three minutes of dusk

// The four shop tracks, five levels each (level 0 is what you start with).
// effect(level) is read by the mechanics; prices[level] buys level+1.
export const UPGRADES = [
  { id: 'rod', name: 'Rod', icon: 'rod',
    blurb: ['Bamboo pole', 'Fibreglass rod', 'Carbon rod', 'Tournament rod', 'Moonwood rod', 'Aurora rod'],
    detail: 'Longer casts reach deeper water',
    prices: [40, 110, 260, 560, 1100],
    effect: (level) => 0.62 + level * 0.11 },              // max reach, fraction of the lake
  { id: 'line', name: 'Line', icon: 'line',
    blurb: ['Cotton twine', 'Nylon line', 'Braided line', 'Fluorocarbon', 'Steel leader', 'Dragonsilk line'],
    detail: 'Holds more tension before it snaps',
    prices: [35, 95, 230, 500, 1000],
    effect: (level) => 62 + level * 13 },                   // tension limit, 0..130 scale
  { id: 'bait', name: 'Bait', icon: 'bait',
    blurb: ['Bread crumbs', 'Garden worms', 'Glow grubs', 'Scented lures', 'Silver spoons', 'Moonmoth flies'],
    detail: 'Faster bites, rarer fish',
    prices: [45, 120, 280, 600, 1200],
    effect: (level) => level },                             // bait level for rollCatch
  { id: 'creel', name: 'Creel', icon: 'creel',
    blurb: ['Cloth sack', 'Wicker creel', 'Deep creel', 'Iced chest', 'Dock cooler', 'Market crate'],
    detail: 'Carry more fish before selling',
    prices: [30, 85, 200, 450, 900],
    effect: (level) => 4 + level * 3 },                     // fish the creel holds
];

export const upgradeById = (id) => UPGRADES.find((u) => u.id === id);

/** Format coins the way the HUD and shop show them. */
export const coins = (n) => '$' + n.toLocaleString('en-US');

/** A weight with the precision the catch card uses. */
export const kgText = (kg) => (kg < 1 ? Math.round(kg * 1000) + ' g' : kg.toFixed(2) + ' kg');
