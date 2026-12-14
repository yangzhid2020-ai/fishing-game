// The fishing itself: charge and throw the cast, wait on the bobber, strike
// when it dives, then reel against a tension meter while the fish rests and
// runs. Reading the fish — easing off during a run, winding during a rest —
// is the skill; mashing the reel snaps the line.

import { ROD_TIP, coins } from './config.js';
import { landingPoint, rodTip } from './scene.js';
import { rollCatch, speciesById, zoneOf, ZONE_NAMES, rarityOf } from './species.js';
import { effectOf, levelOf, recordCodex, say } from './state.js';
import { range } from './random.js';
import { sfx } from './audio.js';

export function addRipple(g, x, y, big = false) {
  g.ripples.push({ x, y, r: big ? 12 : 6, a: 0.8, grow: big ? 64 : 40 });
}

export function addSplash(g, x, y, count = 14, spread = 90) {
  for (let i = 0; i < count; i += 1) {
    g.splashes.push({
      x, y,
      vx: range(g.rand, -spread, spread),
      vy: range(g.rand, -190, -60),
      life: range(g.rand, 0.35, 0.7),
    });
  }
}

export function addFloater(g, x, y, text, color = '#ffe9b0') {
  g.floaters.push({ x, y, text, color, life: 1.6 });
}

function updateParticles(g, dt) {
  for (const r of g.ripples) { r.r += r.grow * dt; r.a -= dt * 0.85; }
  g.ripples = g.ripples.filter((r) => r.a > 0);
  for (const s of g.splashes) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 620 * dt;
    s.life -= dt;
  }
  g.splashes = g.splashes.filter((s) => s.life > 0);
  for (const f of g.floaters) { f.y -= 34 * dt; f.life -= dt; }
  g.floaters = g.floaters.filter((f) => f.life > 0);
}

/** Begin charging a cast (mouse or space pressed while aiming). */
export function startCharge(g) {
  if (g.phase !== 'aim') return;
  g.phase = 'charge';
  g.power = 0;
  g.chargeDir = 1;
}

/** Release the cast: the lure flies to a landing set by power and rod. */
export function releaseCast(g) {
  if (g.phase !== 'charge') return;
  const reach = Math.max(0.06, g.power * effectOf(g, 'rod'));
  const land = landingPoint(reach);
  const tip = rodTip(g);
  g.cast = { x: tip.x, y: tip.y, fromX: tip.x, fromY: tip.y, landX: land.x, landY: land.y, reach, t: 0, dur: 0.55 + reach * 0.55 };
  g.phase = 'fly';
  sfx.cast();
}

function landLure(g) {
  const { landX, landY, reach } = g.cast;
  g.cast = null;
  const bait = levelOf(g, 'bait');
  g.bobber = {
    x: landX, y: landY, reach,
    biteIn: range(g.rand, 2.0, 6.2) / (1 + bait * 0.16),
    nibbleIn: range(g.rand, 0.7, 1.6),
  };
  g.phase = 'wait';
  addRipple(g, landX, landY, true);
  addSplash(g, landX, landY, 12, 60);
  sfx.splash();
  say(g, 'Cast into ' + ZONE_NAMES[zoneOf(reach)] + ' — watch the bobber…');
}

/** Strike: click or space while the bobber is down. */
export function strike(g) {
  if (g.phase === 'bite' && g.bobber) {
    const zone = zoneOf(g.bobber.reach);
    const catchRec = rollCatch(g.rand, zone, levelOf(g, 'bait'));
    const sp = speciesById(catchRec.speciesId);
    g.hooked = {
      catch: catchRec,
      dist: 0.35 + g.bobber.reach * 0.65,   // 1 = far, 0 = at the dock
      startX: g.bobber.x, startY: g.bobber.y,
      x: g.bobber.x, y: g.bobber.y + 16,
      tension: 24,
      struggling: false,
      telegraph: 0,
      cycleIn: range(g.rand, 0.9, 1.8),
      strain: 0,
      fight: sp.fight * (0.8 + Math.min(0.7, catchRec.kg / 8)),
    };
    g.bobber = null;
    g.phase = 'reel';
    addSplash(g, g.hooked.x, g.hooked.y, 20, 120);
    sfx.hook();
    say(g, 'Hooked! Hold to reel — ease off when it runs!');
  } else if (g.phase === 'wait') {
    // Struck at a nibble: the fish spooks and the cast is wasted.
    g.bobber = null;
    g.phase = 'aim';
    sfx.escape();
    say(g, 'Too soon — that was only a nibble. Cast again.');
  }
}

function snapLine(g) {
  const sp = speciesById(g.hooked.catch.speciesId);
  addSplash(g, g.hooked.x, g.hooked.y, 16, 100);
  addFloater(g, g.hooked.x, g.hooked.y - 40, 'SNAP!', '#ff9a8a');
  g.hooked = null;
  g.phase = 'aim';
  sfx.snap();
  say(g, 'The line snapped — the ' + sp.name + ' is gone. Watch the red zone!');
}

function landFish(g) {
  const catchRec = g.hooked.catch;
  const sp = speciesById(catchRec.speciesId);
  addSplash(g, 330, 560, 26, 130);
  g.hooked = null;
  g.lastCatch = catchRec;
  g.lastCatchNew = recordCodex(g, catchRec);
  g.phase = 'caught';
  sfx.caught(sp.rarity === 'epic' || sp.rarity === 'legendary');
  say(g, 'Landed a ' + sp.name + ' worth ' + coins(catchRec.price) + '!');
}

function updateReel(g, dt, holding) {
  const f = g.hooked;
  const limit = effectOf(g, 'line');
  // Struggle cycle: rest, a short telegraph (the fish shakes), then a run.
  f.cycleIn -= dt;
  if (f.cycleIn <= 0) {
    if (!f.struggling && f.telegraph <= 0) {
      f.telegraph = 0.38;
      f.cycleIn = 0.38;
    } else if (f.telegraph > 0) {
      f.telegraph = 0;
      f.struggling = true;
      f.cycleIn = range(g.rand, 0.8, 1.7) * (0.7 + f.fight * 0.3);
    } else {
      f.struggling = false;
      f.cycleIn = range(g.rand, 1.1, 2.3);
    }
  }
  if (f.telegraph > 0) f.telegraph -= dt;

  // Presentation only: the cranking arm turns while line is wound in.
  g.crank = (g.crank || 0) + dt * (holding ? 13 : 1.6);
  if (holding) {
    const gain = (f.struggling ? 46 : 17) * f.fight;
    f.tension += gain * dt;
    const windRate = f.tension > limit ? 0.012 : 0.085;
    f.dist -= windRate * dt * (f.struggling ? 0.35 : 1);
    if (Math.random() < dt * 14) sfx.reelClick();
  } else {
    f.tension -= 58 * dt;
    if (f.struggling) f.dist += 0.045 * f.fight * dt;   // it takes line back
  }
  f.tension = Math.max(4, Math.min(130, f.tension));

  if (f.tension > limit) {
    f.strain += dt;
    if (f.strain > 0.45) { snapLine(g); return; }
  } else {
    f.strain = Math.max(0, f.strain - dt * 2);
  }
  if (f.dist <= 0) { landFish(g); return; }
  if (f.dist > 1.18) {
    addFloater(g, f.x, f.y - 40, 'It slipped the hook…', '#c8d6e2');
    g.hooked = null;
    g.phase = 'aim';
    sfx.escape();
    say(g, 'It ran too far and slipped the hook. Keep some pressure on.');
    return;
  }
  // Screen position: from the cast point toward the dock, rising as it nears.
  const t = 1 - f.dist;
  f.x = f.startX + (336 - f.startX) * t;
  f.y = f.startY + 16 + (548 - f.startY) * t * t + Math.sin(g.time * 3.1) * 4;
  if (f.struggling && Math.random() < dt * 22) addSplash(g, f.x, f.y + 6, 3, 70);
  if (Math.random() < dt * 3) addRipple(g, f.x, f.y + 10);
}

/** Advance the fishing phases by dt seconds. `holding` is mouse/space down. */
export function updateFishing(g, dt, holding) {
  updateParticles(g, dt);
  if (g.screen !== 'play' || g.paused) return;

  if (g.phase === 'charge') {
    g.power += g.chargeDir * dt / 1.05;
    if (g.power >= 1) { g.power = 1; g.chargeDir = -1; }
    if (g.power <= 0) { g.power = 0; g.chargeDir = 1; }
  } else if (g.phase === 'fly' && g.cast) {
    const c = g.cast;
    c.t += dt / c.dur;
    if (c.t >= 1) {
      landLure(g);
    } else {
      c.x = c.fromX + (c.landX - c.fromX) * c.t;
      const arc = Math.sin(c.t * Math.PI) * (150 + c.reach * 130);
      c.y = c.fromY + (c.landY - c.fromY) * c.t - arc;
    }
  } else if (g.phase === 'wait' && g.bobber) {
    const b = g.bobber;
    b.biteIn -= dt;
    b.nibbleIn -= dt;
    if (b.nibbleIn <= 0 && b.biteIn > 0.4) {
      b.nibbleIn = range(g.rand, 0.8, 1.9);
      addRipple(g, b.x, b.y);
      sfx.nibble();
    }
    if (Math.random() < dt * 0.7) addRipple(g, b.x, b.y);
    if (b.biteIn <= 0) {
      g.phase = 'bite';
      g.biteLeft = 0.9;
      addRipple(g, b.x, b.y, true);
      addSplash(g, b.x, b.y, 8, 50);
      sfx.bite();
      say(g, 'Now! Strike!');
    }
  } else if (g.phase === 'bite') {
    g.biteLeft -= dt;
    if (g.biteLeft <= 0) {
      g.bobber = null;
      g.phase = 'aim';
      sfx.escape();
      say(g, 'It spat the hook. Be quicker on the strike.');
    }
  } else if (g.phase === 'reel' && g.hooked) {
    updateReel(g, dt, holding);
  }
}

export { rarityOf, ROD_TIP };
