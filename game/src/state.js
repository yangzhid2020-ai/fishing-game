// The whole game state in one object, plus the economy verbs that change it:
// keeping, selling and releasing fish, buying upgrades, and rolling the day
// over. Mechanics (fishing.js) and drawing (scene/hud) read this; only the
// functions here and in fishing.js write it.

import { DAY_SECONDS, UPGRADES, upgradeById } from './config.js';
import { speciesById } from './species.js';

export function newGame(rand) {
  return {
    rand,
    screen: 'title',        // title | play | shop | dayend
    shopTab: 'shop',        // shop | log | codex
    paused: false,
    muted: false,
    day: 1,
    dayLeft: DAY_SECONDS,
    money: 25,
    levels: { rod: 0, line: 0, bait: 0, creel: 0 },
    creel: [],              // catch records kept, unsold
    today: [],              // every catch kept today (the log)
    codex: {},              // speciesId -> { count, bestKg }
    totalEarned: 0,
    phase: 'aim',           // aim | charge | fly | wait | bite | reel | caught
    aim: 0.55,              // aim angle fraction toward the far shore
    power: 0,
    cast: null,             // { x, y, vx, vy, t } while the lure flies
    bobber: null,           // { x, reach, biteAt, nibbleAt }
    hooked: null,           // the catch record on the line + fight state
    lastCatch: null,
    message: '',
    messageAt: 0,
    time: 0,                // seconds since boot, drives ambient animation
    ripples: [],            // { x, y, r, a } expanding rings on the water
    splashes: [],           // { x, y, vx, vy, life } droplets
    floaters: [],           // { x, y, text, color, life } rising labels
  };
}

export const levelOf = (g, id) => g.levels[id];
export const effectOf = (g, id) => upgradeById(id).effect(g.levels[id]);
export const creelCap = (g) => effectOf(g, 'creel');
export const creelValue = (g) => g.creel.reduce((sum, c) => sum + c.price, 0);
export const todayValue = (g) => g.today.reduce((sum, c) => sum + c.price, 0);

export function say(g, text) {
  g.message = text;
  g.messageAt = g.time;
}

/** Record a landed fish in the codex; returns true if it is a new species. */
export function recordCodex(g, catchRec) {
  const entry = g.codex[catchRec.speciesId];
  if (!entry) {
    g.codex[catchRec.speciesId] = { count: 1, bestKg: catchRec.kg };
    return true;
  }
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, catchRec.kg);
  return false;
}

/** Keep the catch in the creel and today's log. Caller checks capacity. */
export function keepCatch(g, catchRec) {
  g.creel.push(catchRec);
  g.today.push(catchRec);
}

/** Sell everything in the creel; returns the coins gained. */
export function sellCreel(g) {
  const gained = creelValue(g);
  g.money += gained;
  g.totalEarned += gained;
  g.creel = [];
  return gained;
}

/** Sell one fish straight off the hook (still counts in today's log). */
export function sellOne(g, catchRec) {
  g.money += catchRec.price;
  g.totalEarned += catchRec.price;
  g.today.push(catchRec);
}

/** Buy the next level of an upgrade track. Returns true when bought. */
export function buyUpgrade(g, id) {
  const track = upgradeById(id);
  const level = g.levels[id];
  if (level >= track.prices.length) return false;
  const price = track.prices[level];
  if (g.money < price) return false;
  g.money -= price;
  g.levels[id] = level + 1;
  return true;
}

/** The best fish of today, by price (or null on a blank day). */
export function bestToday(g) {
  let best = null;
  for (const c of g.today) if (!best || c.price > best.price) best = c;
  return best;
}

/** Start the next day: the creel was sold at the market tally, log resets. */
export function nextDay(g) {
  g.day += 1;
  g.dayLeft = DAY_SECONDS;
  g.today = [];
  g.creel = [];
  g.phase = 'aim';
  g.cast = null;
  g.bobber = null;
  g.hooked = null;
  g.screen = 'play';
  say(g, 'Day ' + g.day + ' — the lake is calm and the fish are hungry.');
}

export { UPGRADES, speciesById };
