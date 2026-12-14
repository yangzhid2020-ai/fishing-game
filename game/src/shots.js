// Screenshot scenes behind ?shot=start|play|catch|shop&seed=N. Each stages a
// real moment of the game with the seeded random source — a cast in flight
// over the dusk lake, a fish fighting on the line, the catch card for an
// epic, and the dock shop with the day's log — then freezes it, so the frame
// is deterministic and shows the game as it actually renders.

import { landingPoint } from './scene.js';
import { speciesById } from './species.js';
import { keepCatch, recordCodex } from './state.js';

function seedCreel(g, catches) {
  for (const c of catches) {
    keepCatch(g, c);
    recordCodex(g, c);
  }
}

const SAMPLE_CREEL = [
  { speciesId: 'perch', kg: 0.62, price: 10 },
  { speciesId: 'bass', kg: 2.1, price: 63 },
  { speciesId: 'trout', kg: 1.45, price: 49 },
];

/** Put `g` into the named screenshot scene. Returns true when staged. */
export function stageShot(g, name) {
  g.time = 42.5;
  g.day = 2;
  g.dayLeft = 118;
  g.money = 186;
  g.levels = { rod: 1, line: 1, bait: 1, creel: 0 };
  g.screen = 'play';

  if (name === 'start') {
    // Cover: the cast in flight, creel already holding fish, sun low.
    seedCreel(g, SAMPLE_CREEL);
    g.phase = 'fly';
    const land = landingPoint(0.78);
    g.cast = { x: 742, y: 196, fromX: 238, fromY: 408, landX: land.x, landY: land.y, reach: 0.78, t: 0.52, dur: 1 };
    g.message = 'Casting into the deep far water…';
    g.messageAt = g.time;
    return true;
  }
  if (name === 'play') {
    // Mid-fight: an epic pike on the line, tension high, white water flying.
    seedCreel(g, SAMPLE_CREEL.slice(0, 2));
    const land = landingPoint(0.66);
    g.phase = 'reel';
    g.hooked = {
      catch: { speciesId: 'pike', kg: 4.6, price: 221 },
      dist: 0.42, startX: land.x, startY: land.y,
      x: 618, y: 522, tension: 74, struggling: true, telegraph: 0,
      cycleIn: 1, strain: 0, fight: 1.7,
    };
    for (let i = 0; i < 26; i += 1) {
      g.splashes.push({ x: 618 + Math.sin(i * 2.7) * 74, y: 522 - Math.abs(Math.cos(i * 1.9)) * 44, vx: 0, vy: 0, life: 1 });
    }
    g.ripples.push({ x: 618, y: 544, r: 96, a: 0.7, grow: 0 }, { x: 618, y: 544, r: 58, a: 0.85, grow: 0 });
    g.crank = 2.35;  // crank handle caught mid-turn
    g.message = 'Hooked! Hold to reel — ease off when it runs!';
    g.messageAt = g.time;
    return true;
  }
  if (name === 'catch') {
    seedCreel(g, SAMPLE_CREEL);
    g.phase = 'caught';
    g.lastCatch = { speciesId: 'koi', kg: 2.84, price: 241 };
    g.lastCatchNew = true;
    return true;
  }
  if (name === 'shop') {
    seedCreel(g, [
      ...SAMPLE_CREEL,
      { speciesId: 'carp', kg: 3.2, price: 35 },
    ]);
    // Earlier catches already sold still belong in today's log.
    for (const c of [
      { speciesId: 'bluegill', kg: 0.4, price: 6 },
      { speciesId: 'catfish', kg: 2.9, price: 38 },
      { speciesId: 'perch', kg: 0.31, price: 5 },
      { speciesId: 'bass', kg: 1.2, price: 36 },
    ]) { g.today.push(c); recordCodex(g, c); }
    recordCodex(g, { speciesId: 'bluegill', kg: 0.4, price: 6 });
    recordCodex(g, { speciesId: 'catfish', kg: 2.9, price: 38 });
    g.screen = 'shop';
    g.shopTab = 'log';
    g.phase = 'aim';
    return true;
  }
  return false;
}

export { speciesById };
