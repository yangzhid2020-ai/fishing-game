// Everything drawn over the lake: the top HUD (day, sun clock, money, creel
// and today's catch count), the cast power and line tension meters, the
// message and hint lines, and the panels — title, catch card, dock shop with
// its log and codex tabs, day-end market tally and pause. Panels register
// their buttons on g.buttons so input.js can click them.

import { W, H, DAY_SECONDS, UPGRADES, coins, kgText } from './config.js';
import { SPECIES, rarityOf, speciesById } from './species.js';
import { creelCap, creelValue, effectOf, levelOf, todayValue, bestToday } from './state.js';
import { drawFish } from './fishart.js';

// Tackle-box styling: everything over the lake is wood, rope and parchment —
// deep teal, warm orange and cream paper — so the interface itself smells
// of the dock. Panels are paper sheets in a wooden frame with corner nails;
// buttons are planks; HUD tags hang like tackle labels; the log reads as a
// fisherman's ledger with ruled lines. Serif display type throughout, from
// the system stack only (no web fonts, no network).

const INK = '#3a2a18';          // dark ink on parchment
const DIM = '#7a6242';          // faded ink
const CREAM = '#f7ecd2';        // light text over the scene / on wood
const TAN = '#d9bd8a';
const WOOD = '#6e4a2c';
const WOOD_DARK = '#46301a';
const TEAL = '#123a3c';
const ORANGE = '#e8873a';
const EDGE = 'rgba(110,74,44,0.55)';
// Rarity colours darkened so they read as ink on paper.
const RARITY_INK = { common: '#5d6d78', rare: '#1c7ca6', epic: '#7d4fc9', legendary: '#b97d10' };
const serif = (weight, size) => `${weight} ${size}px Georgia, 'Times New Roman', serif`;

function woodGradient(ctx, x, y, h, light, dark) {
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, light);
  grad.addColorStop(0.5, dark);
  grad.addColorStop(1, light);
  return grad;
}

function grainLines(ctx, x, y, w, h, count, alpha) {
  ctx.strokeStyle = `rgba(40,24,10,${alpha})`;
  ctx.lineWidth = 1.1;
  for (let i = 0; i < count; i += 1) {
    const gy = y + ((i + 0.5) / count) * h + Math.sin(i * 7.3 + x) * 1.6;
    ctx.beginPath();
    ctx.moveTo(x + 5, gy);
    ctx.bezierCurveTo(x + w * 0.3, gy + 2, x + w * 0.7, gy - 2, x + w - 5, gy + 1);
    ctx.stroke();
  }
}

function nail(ctx, x, y) {
  ctx.fillStyle = '#2e2013';
  ctx.beginPath();
  ctx.arc(x, y, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,240,210,0.75)';
  ctx.beginPath();
  ctx.arc(x - 1, y - 1, 1.2, 0, Math.PI * 2);
  ctx.fill();
}

/** A parchment sheet in a wooden frame, nailed at the corners. */
function panel(ctx, x, y, w, h, r = 12) {
  ctx.save();
  ctx.shadowColor = 'rgba(4,8,14,0.55)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = woodGradient(ctx, x, y, h, '#7d5636', WOOD_DARK);
  ctx.fill();
  ctx.restore();
  grainLines(ctx, x, y, w, 12, 2, 0.35);
  grainLines(ctx, x, y + h - 12, w, 12, 2, 0.35);
  // The paper sheet inside the frame.
  const px = x + 11;
  const py = y + 11;
  const pw = w - 22;
  const ph = h - 22;
  const paper = ctx.createLinearGradient(px, py, px + pw * 0.4, py + ph);
  paper.addColorStop(0, '#f6ead0');
  paper.addColorStop(0.55, '#f0deb8');
  paper.addColorStop(1, '#e7d0a2');
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, Math.max(4, r - 6));
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.strokeStyle = 'rgba(110,74,44,0.5)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // Paper speckle, deterministic so frames never shimmer.
  ctx.fillStyle = 'rgba(140,105,60,0.16)';
  for (let i = 0; i < 90; i += 1) {
    const sx = px + ((i * 173 + 41) % Math.max(1, pw - 16)) + 8;
    const sy = py + ((i * 97 + 23) % Math.max(1, ph - 16)) + 8;
    ctx.fillRect(sx, sy, 2, 1.4);
  }
  nail(ctx, x + 12, y + 12);
  nail(ctx, x + w - 12, y + 12);
  nail(ctx, x + 12, y + h - 12);
  nail(ctx, x + w - 12, y + h - 12);
}

/** A dashed ledger rule across a paper panel. */
function ledgerRule(ctx, x, y, w) {
  ctx.strokeStyle = 'rgba(122,98,66,0.55)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.stroke();
  ctx.setLineDash([]);
}

function button(ctx, g, x, y, w, h, label, action, opts = {}) {
  const hover = g.mouse.x >= x && g.mouse.x <= x + w && g.mouse.y >= y && g.mouse.y <= y + h;
  ctx.save();
  ctx.shadowColor = 'rgba(4,8,14,0.45)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fillStyle = opts.disabled ? woodGradient(ctx, x, y, h, '#7a7268', '#5c554c')
    : hover ? woodGradient(ctx, x, y, h, '#c97e3e', '#a35d24')
      : opts.primary ? woodGradient(ctx, x, y, h, '#e08a3e', '#b4651f')
        : woodGradient(ctx, x, y, h, '#1d4c4c', TEAL);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(46,32,19,0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.stroke();
  grainLines(ctx, x, y, w, h, 3, 0.22);
  nail(ctx, x + 11, y + h / 2);
  nail(ctx, x + w - 11, y + h / 2);
  ctx.fillStyle = opts.disabled ? '#cfc6b4' : CREAM;
  ctx.font = serif(700, opts.fontSize || 19);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(30,18,6,0.65)';
  ctx.shadowBlur = 2;
  ctx.shadowOffsetY = 1;
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.textBaseline = 'alphabetic';
  if (!opts.disabled) g.buttons.push({ x, y, w, h, action });
}

/** A tackle tag: dark teal wood, rope hole, small-caps label over the value. */
function chip(ctx, x, y, label, value, color = CREAM) {
  ctx.font = serif(700, 12);
  const labelW = ctx.measureText(label).width;
  ctx.font = serif(800, 22);
  const w = Math.max(labelW, ctx.measureText(value).width) + 34;
  ctx.save();
  ctx.shadowColor = 'rgba(4,8,14,0.5)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 54, 9);
  ctx.fillStyle = woodGradient(ctx, x, y, 54, '#1d4c4c', '#0e2e30');
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(217,189,138,0.65)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 54, 9);
  ctx.stroke();
  grainLines(ctx, x, y, w, 54, 3, 0.18);
  // Rope hole with a twine loop.
  ctx.strokeStyle = TAN;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x + 13, y + 13, 4.6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 13, y + 9);
  ctx.quadraticCurveTo(x + 20, y - 7, x + 30, y - 3);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = serif(700, 12);
  ctx.fillStyle = TAN;
  ctx.fillText(label, x + 24, y + 19);
  ctx.font = serif(800, 22);
  ctx.fillStyle = color;
  ctx.fillText(value, x + 15, y + 45);
  return w;
}

function drawTopHud(ctx, g) {
  let x = 18;
  x += chip(ctx, x, 16, 'DAY', String(g.day)) + 10;
  // Sun clock: a bar that drains as dusk falls.
  const frac = Math.max(0, g.dayLeft) / DAY_SECONDS;
  ctx.beginPath();
  ctx.roundRect(x, 16, 196, 54, 9);
  ctx.fillStyle = woodGradient(ctx, x, 16, 54, '#1d4c4c', '#0e2e30');
  ctx.fill();
  ctx.strokeStyle = 'rgba(217,189,138,0.65)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  grainLines(ctx, x, 16, 196, 54, 3, 0.18);
  ctx.textAlign = 'left';
  ctx.font = serif(700, 12);
  ctx.fillStyle = TAN;
  ctx.fillText('DAYLIGHT', x + 15, 35);
  const grad = ctx.createLinearGradient(x + 15, 0, x + 181, 0);
  grad.addColorStop(0, '#ff9a5c');
  grad.addColorStop(1, '#ffd34d');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(x + 15, 42, 166, 12, 6);
  ctx.fill();
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x + 15, 42, Math.max(10, 166 * frac), 12, 6);
  ctx.fill();
  ctx.fillStyle = '#ffdf9e';
  ctx.beginPath();
  ctx.arc(x + 15 + Math.max(10, 166 * frac), 48, 6.5, 0, Math.PI * 2);
  ctx.fill();
  const mins = Math.floor(Math.max(0, g.dayLeft) / 60);
  const secs = Math.floor(Math.max(0, g.dayLeft) % 60);
  ctx.font = serif(700, 14);
  ctx.fillStyle = CREAM;
  ctx.fillText(mins + ':' + String(secs).padStart(2, '0'), x + 150, 35);
  x += 206;
  x += chip(ctx, x, 16, 'MONEY', coins(g.money), '#ffd98a') + 10;
  x += chip(ctx, x, 16, 'CREEL', g.creel.length + '/' + creelCap(g) + ' · ' + coins(creelValue(g))) + 10;
  chip(ctx, x, 16, 'CAUGHT TODAY', String(g.today.length) + ' fish · ' + coins(todayValue(g)), '#a8e6c8');

  button(ctx, g, W - 268, 16, 118, 52, 'Shop  [S]', 'shop', { fontSize: 19 });
  button(ctx, g, W - 138, 16, 118, 52, 'Log  [L]', 'log', { fontSize: 19 });
}

function drawMeters(ctx, g) {
  if (g.phase === 'charge') {
    const x = 470, y = H - 92, w = 340, h = 26;
    ctx.font = serif(800, 17);
    ctx.textAlign = 'center';
    ctx.fillStyle = CREAM;
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 5;
    ctx.fillText('CAST POWER', W / 2, y - 12);
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.roundRect(x - 5, y - 5, w + 10, h + 10, 14);
    ctx.fillStyle = woodGradient(ctx, x, y, h, '#7d5636', WOOD_DARK);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 11);
    ctx.fillStyle = 'rgba(14,34,36,0.92)';
    ctx.fill();
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#57b8d6');
    grad.addColorStop(0.7, '#ffd34d');
    grad.addColorStop(1, '#ff7a4d');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x + 3, y + 3, Math.max(8, (w - 6) * g.power), h - 6, 10);
    ctx.fill();
    // Zone ticks: shallows | open | deep, scaled by the rod's reach.
    const reach = effectOf(g, 'rod');
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '600 12px system-ui, sans-serif';
    for (const [at, label] of [[0.38 / reach, 'open'], [0.72 / reach, 'deep']]) {
      if (at < 1) {
        ctx.fillRect(x + w * at, y + 2, 2, h - 4);
        ctx.fillText(label, x + w * at + 20, y + h + 16);
      }
    }
  }
  if (g.phase === 'reel' && g.hooked) {
    const f = g.hooked;
    const limit = effectOf(g, 'line');
    const x = 390, y = H - 132, w = 500, h = 30;
    ctx.font = serif(800, 18);
    ctx.textAlign = 'center';
    ctx.fillStyle = f.struggling ? '#ffb59a' : CREAM;
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 5;
    ctx.fillText(f.struggling ? 'IT RUNS — EASE OFF!' : f.telegraph > 0 ? 'It is about to run…' : 'LINE TENSION — hold to reel', W / 2, y - 12);
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.roundRect(x - 5, y - 5, w + 10, h + 10, 16);
    ctx.fillStyle = woodGradient(ctx, x, y, h, '#7d5636', WOOD_DARK);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 13);
    ctx.fillStyle = 'rgba(14,34,36,0.92)';
    ctx.fill();
    // Red zone past the line's limit.
    const limitX = x + w * (limit / 130);
    ctx.fillStyle = 'rgba(217,83,79,0.5)';
    ctx.beginPath();
    ctx.roundRect(limitX, y + 3, x + w - limitX - 3, h - 6, 8);
    ctx.fill();
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#57d68a');
    grad.addColorStop(0.55, '#ffd34d');
    grad.addColorStop(1, '#ff5a4d');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x + 3, y + 3, Math.max(8, (w - 6) * (f.tension / 130)), h - 6, 12);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(limitX - 1.5, y - 4, 3, h + 8);
    // The tension reading rides the bar as a red-and-white bobber.
    const bx = x + 3 + (w - 6) * (f.tension / 130);
    ctx.fillStyle = '#f2f4f6';
    ctx.beginPath();
    ctx.arc(bx, y + h / 2, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9534f';
    ctx.beginPath();
    ctx.arc(bx, y + h / 2, 10, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(46,32,19,0.8)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(bx, y + h / 2, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = serif(700, 12);
    ctx.fillStyle = TAN;
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 4;
    ctx.fillText('snap point', limitX, y + h + 18);
    ctx.shadowBlur = 0;
    // Distance left to reel in.
    ctx.font = serif(700, 15);
    ctx.fillStyle = CREAM;
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 4;
    ctx.fillText('Fish ' + Math.max(0, Math.round(f.dist * 40)) + ' m out', W / 2, y + h + 36);
    ctx.shadowBlur = 0;
  }
}

const HINTS = {
  aim: 'Move mouse to aim · hold mouse or SPACE to charge the cast',
  charge: 'Release to throw — farther water, bigger fish',
  fly: '…',
  wait: 'Wait for the bobber to dive — do not strike at nibbles',
  bite: 'STRIKE! Click or press SPACE',
  reel: 'Hold to reel · release while it runs or the line snaps',
  caught: 'Choose what to do with your catch',
};

function drawMessageAndHint(ctx, g) {
  if (g.message && g.time - g.messageAt < 4.5 && g.screen === 'play') {
    ctx.font = serif(700, 21);
    const w = ctx.measureText(g.message).width + 56;
    ctx.save();
    ctx.shadowColor = 'rgba(4,8,14,0.5)';
    ctx.shadowBlur = 9;
    ctx.shadowOffsetY = 3;
    ctx.beginPath();
    ctx.roundRect(W / 2 - w / 2, 84, w, 42, 7);
    const scroll = ctx.createLinearGradient(0, 84, 0, 126);
    scroll.addColorStop(0, '#f6ead0');
    scroll.addColorStop(1, '#e7d0a2');
    ctx.fillStyle = scroll;
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(110,74,44,0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(W / 2 - w / 2, 84, w, 42, 7);
    ctx.stroke();
    // Rolled parchment ends.
    for (const ex of [W / 2 - w / 2, W / 2 + w / 2]) {
      ctx.fillStyle = '#d9bd8a';
      ctx.beginPath();
      ctx.ellipse(ex, 105, 7, 21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(110,74,44,0.8)';
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.fillText(g.message, W / 2, 112);
  }
  if (g.screen === 'play' && HINTS[g.phase]) {
    ctx.font = serif(600, 17);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(247,236,210,0.95)';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 6;
    ctx.fillText(HINTS[g.phase] + '   ·   S shop · L log · P pause · M mute', W / 2, H - 22);
    ctx.shadowBlur = 0;
  }
}

function drawTitle(ctx, g) {
  ctx.fillStyle = 'rgba(8,12,24,0.34)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 360, y = 96, w = 720, h = 470;
  // Ropes the sign hangs from.
  ctx.strokeStyle = TAN;
  ctx.lineWidth = 3;
  for (const rx of [x + 90, x + w - 90]) {
    ctx.beginPath();
    ctx.moveTo(rx, y + 4);
    ctx.lineTo(rx + (rx < W / 2 ? -34 : 34), -6);
    ctx.stroke();
  }
  panel(ctx, x, y, w, h, 14);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8a5410';
  ctx.font = '900 74px Georgia, serif';
  ctx.fillText('DUSKWATER', W / 2, y + 92);
  ctx.fillStyle = '#2e6b66';
  ctx.font = 'italic 600 21px Georgia, serif';
  ctx.fillText('— a fishing day —', W / 2, y + 128);
  ctx.fillStyle = INK;
  ctx.font = serif(500, 20);
  const lines = [
    'Three minutes of dusk, one rod, twelve species.',
    'Aim with the mouse, hold to charge, release to cast.',
    'Strike when the bobber dives. Then hold to reel —',
    'but ease off while the fish runs, or the line snaps.',
    'Farther water hides rarer fish. Sell the creel at the',
    'dock shop and upgrade rod, line, bait and creel.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, W / 2, y + 176 + i * 30));
  button(ctx, g, W / 2 - 150, y + 372, 300, 62, 'Start fishing', 'start', { primary: true, fontSize: 24 });
}

function drawCatchCard(ctx, g) {
  const c = g.lastCatch;
  if (!c) return;
  const sp = speciesById(c.speciesId);
  const rarity = rarityOf(sp.rarity);
  ctx.fillStyle = 'rgba(8,12,24,0.42)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 320, y = 108, w = 640, h = 452;
  panel(ctx, x, y, w, h, 14);
  // A ribbon banner across the top in the rarity colour.
  ctx.fillStyle = RARITY_INK[sp.rarity];
  ctx.beginPath();
  ctx.moveTo(x + 70, y - 6);
  ctx.lineTo(x + w - 70, y - 6);
  ctx.lineTo(x + w - 52, y + 26);
  ctx.lineTo(x + w - 70, y + 58);
  ctx.lineTo(x + 70, y + 58);
  ctx.lineTo(x + 52, y + 26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(46,32,19,0.7)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = CREAM;
  ctx.font = serif(900, 21);
  ctx.fillText((g.lastCatchNew ? 'NEW SPECIES · ' : '') + rarity.label.toUpperCase() + ' CATCH', W / 2, y + 34);
  ctx.fillStyle = INK;
  ctx.font = '900 46px Georgia, serif';
  ctx.fillText(sp.name, W / 2, y + 100);
  // The fish itself, large, gently swimming in place.
  const len = 270 + Math.min(120, c.kg * 20);
  drawFish(ctx, sp, W / 2, y + 208, len, false, Math.sin(g.time * 2.6) * 0.7);
  ctx.font = serif(800, 30);
  ctx.fillStyle = INK;
  ctx.fillText(kgText(c.kg), W / 2 - 130, y + 312);
  ctx.fillStyle = '#a86a12';
  ctx.fillText(coins(c.price), W / 2 + 130, y + 312);
  ctx.font = serif(600, 15);
  ctx.fillStyle = DIM;
  ctx.fillText('weight', W / 2 - 130, y + 336);
  ctx.fillText('market price', W / 2 + 130, y + 336);
  ctx.font = serif(600, 17);
  ctx.fillText('Creel ' + g.creel.length + '/' + creelCap(g) + ' · caught today: ' + (g.today.length + 1), W / 2, y + 368);
  const full = g.creel.length >= creelCap(g);
  button(ctx, g, x + 36, y + 384, 176, 50, full ? 'Creel full' : 'Keep  [1]', 'keep', { primary: !full, disabled: full });
  button(ctx, g, x + 232, y + 384, 176, 50, 'Sell now  [2]', 'sellone');
  button(ctx, g, x + 428, y + 384, 176, 50, 'Release  [3]', 'release');
}

function drawShop(ctx, g) {
  ctx.fillStyle = 'rgba(8,12,24,0.5)';
  ctx.fillRect(0, 0, W, H);
  const x = 120, y = 72, w = W - 240, h = H - 144;
  panel(ctx, x, y, w, h, 22);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8a5410';
  ctx.font = '900 40px Georgia, serif';
  ctx.fillText('Dock Shop', x + 36, y + 56);
  ctx.textAlign = 'right';
  ctx.font = serif(800, 26);
  ctx.fillStyle = INK;
  ctx.fillText('Money ' + coins(g.money), x + w - 36, y + 52);
  ctx.font = serif(600, 17);
  ctx.fillStyle = DIM;
  ctx.fillText('Creel ' + g.creel.length + '/' + creelCap(g) + ' worth ' + coins(creelValue(g)), x + w - 36, y + 80);

  const tabs = [['shop', 'Upgrades'], ['log', "Today's log"], ['codex', 'Fish codex']];
  tabs.forEach(([id, label], i) => {
    button(ctx, g, x + 36 + i * 190, y + 78, 176, 44, label, 'tab:' + id,
      { primary: g.shopTab === id, fontSize: 18 });
  });
  button(ctx, g, x + w - 176, y + h - 66, 140, 48, 'Back  [Esc]', 'close', { fontSize: 18 });

  if (g.shopTab === 'shop') {
    UPGRADES.forEach((track, i) => {
      const rowY = y + 146 + i * 92;
      const level = levelOf(g, track.id);
      const maxed = level >= track.prices.length;
      ctx.beginPath();
      ctx.roundRect(x + 36, rowY, w - 72, 80, 14);
      ctx.fillStyle = 'rgba(122,90,50,0.10)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(110,74,44,0.4)';
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = INK;
      ctx.font = serif(800, 24);
      ctx.fillText(track.name + ' — ' + track.blurb[level], x + 60, rowY + 34);
      ctx.font = serif(500, 17);
      ctx.fillStyle = DIM;
      ctx.fillText(track.detail + (maxed ? '' : '  ·  next: ' + track.blurb[level + 1]), x + 60, rowY + 62);
      // Level pips.
      for (let p = 0; p < 5; p += 1) {
        const px = x + 560 + p * 30;
        ctx.beginPath();
        ctx.arc(px, rowY + 42, 10, 0, Math.PI * 2);
        ctx.fillStyle = p < level ? '#f2f4f6' : 'rgba(110,74,44,0.18)';
        ctx.fill();
        if (p < level) {
          ctx.fillStyle = '#d9534f';
          ctx.beginPath();
          ctx.arc(px, rowY + 42, 10, Math.PI, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(px - 1.2, rowY + 22, 2.4, 11);
        }
        ctx.strokeStyle = 'rgba(110,74,44,0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(px, rowY + 42, 10, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (maxed) {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#2e7d52';
        ctx.font = serif(800, 20);
        ctx.fillText('MAX', x + w - 128, rowY + 48);
      } else {
        const price = track.prices[level];
        button(ctx, g, x + w - 216, rowY + 16, 176, 48, 'Buy ' + coins(price), 'buy:' + track.id,
          { primary: g.money >= price, disabled: g.money < price, fontSize: 19 });
      }
    });
    button(ctx, g, x + 36, y + h - 66, 320, 48,
      g.creel.length ? 'Sell creel for ' + coins(creelValue(g)) : 'Creel is empty',
      'sellall', { primary: g.creel.length > 0, disabled: g.creel.length === 0, fontSize: 19 });
  } else if (g.shopTab === 'log') {
    ctx.textAlign = 'left';
    ctx.fillStyle = INK;
    ctx.font = serif(800, 24);
    ctx.fillText('Day ' + g.day + ' — ' + g.today.length + ' fish kept, worth ' + coins(todayValue(g)), x + 36, y + 160);
    if (g.today.length === 0) {
      ctx.font = serif(500, 19);
      ctx.fillStyle = DIM;
      ctx.fillText('Nothing yet. The lake is waiting.', x + 36, y + 204);
    }
    g.today.slice(-7).forEach((c, i) => {
      const sp = speciesById(c.speciesId);
      const rowY = y + 192 + i * 38;
      drawFish(ctx, sp, x + 96, rowY - 6, 70, false, 0);
      ctx.fillStyle = INK;
      ctx.font = serif(700, 20);
      ctx.fillText(sp.name, x + 168, rowY);
      ctx.fillStyle = RARITY_INK[sp.rarity];
      ctx.font = serif(700, 16);
      ctx.fillText(rarityOf(sp.rarity).label, x + 420, rowY);
      ctx.fillStyle = DIM;
      ctx.fillText(kgText(c.kg), x + 540, rowY);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#a86a12';
      ctx.font = serif(800, 20);
      ctx.fillText(coins(c.price), x + w - 60, rowY);
      ctx.textAlign = 'left';
      ledgerRule(ctx, x + 36, rowY + 12, w - 72);
    });
    const best = bestToday(g);
    ctx.font = serif(600, 18);
    ctx.fillStyle = DIM;
    if (best) {
      ctx.fillText('Best today: ' + speciesById(best.speciesId).name + ' ' + kgText(best.kg) +
        ' (' + coins(best.price) + ')   ·   Species discovered: ' +
        Object.keys(g.codex).length + ' / ' + SPECIES.length, x + 36, y + h - 96);
    }
    button(ctx, g, x + 36, y + h - 66, 320, 48,
      g.creel.length ? 'Sell creel for ' + coins(creelValue(g)) : 'Creel is empty',
      'sellall', { primary: g.creel.length > 0, disabled: g.creel.length === 0, fontSize: 19 });
  } else {
    // Codex: every species, silhouette until caught.
    SPECIES.forEach((sp, i) => {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const cx = x + 60 + col * ((w - 120) / 4);
      const cy = y + 150 + row * 128;
      const entry = g.codex[sp.id];
      ctx.beginPath();
      ctx.roundRect(cx, cy, (w - 160) / 4, 114, 14);
      ctx.fillStyle = 'rgba(122,90,50,0.10)';
      ctx.fill();
      ctx.strokeStyle = entry ? RARITY_INK[sp.rarity] : 'rgba(110,74,44,0.3)';
      ctx.stroke();
      drawFish(ctx, sp, cx + (w - 160) / 8, cy + 42, 120, false, 0, !entry);
      ctx.textAlign = 'center';
      ctx.fillStyle = entry ? INK : DIM;
      ctx.font = serif(800, 17);
      ctx.fillText(entry ? sp.name : '???', cx + (w - 160) / 8, cy + 88);
      ctx.font = serif(600, 14);
      ctx.fillStyle = entry ? RARITY_INK[sp.rarity] : DIM;
      ctx.fillText(entry ? rarityOf(sp.rarity).label + ' · best ' + kgText(entry.bestKg) + ' · ×' + entry.count
        : rarityOf(sp.rarity).label + ' · not caught yet', cx + (w - 160) / 8, cy + 106);
    });
  }
}

function drawDayEnd(ctx, g) {
  ctx.fillStyle = 'rgba(6,10,22,0.55)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 380, y = 78, w = 760, h = 548;
  panel(ctx, x, y, w, h, 22);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#a86a12';
  ctx.font = '900 44px Georgia, serif';
  ctx.fillText('Day ' + g.day + ' — market tally', W / 2, y + 62);
  ctx.fillStyle = DIM;
  ctx.font = serif(600, 18);
  ctx.fillText('The lantern is lit, the creel is sold, the lake goes quiet.', W / 2, y + 94);

  const best = bestToday(g);
  ctx.textAlign = 'left';
  if (g.today.length === 0) {
    ctx.fillStyle = INK;
    ctx.font = serif(500, 21);
    ctx.fillText('A blank day — not one fish kept. Tomorrow, then.', x + 60, y + 160);
  }
  g.today.slice(0, 8).forEach((c, i) => {
    const sp = speciesById(c.speciesId);
    const rowY = y + 142 + i * 38;
    drawFish(ctx, sp, x + 110, rowY - 6, 88, false, 0);
    ctx.fillStyle = INK;
    ctx.font = serif(700, 20);
    ctx.fillText(sp.name, x + 182, rowY);
    ctx.fillStyle = DIM;
    ctx.font = serif(600, 17);
    ctx.fillText(kgText(c.kg), x + 470, rowY);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#a86a12';
    ctx.font = serif(800, 20);
    ctx.fillText(coins(c.price), x + w - 60, rowY);
    ctx.textAlign = 'left';
    ledgerRule(ctx, x + 48, rowY + 12, w - 96);
  });
  if (g.today.length > 8) {
    ctx.fillStyle = DIM;
    ctx.font = serif(600, 16);
    ctx.fillText('…and ' + (g.today.length - 8) + ' more', x + 182, y + 142 + 8 * 38);
  }
  const totalY = y + h - 148;
  ctx.strokeStyle = 'rgba(110,74,44,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 48, totalY - 38);
  ctx.lineTo(x + w - 48, totalY - 38);
  ctx.moveTo(x + 48, totalY - 32);
  ctx.lineTo(x + w - 48, totalY - 32);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = serif(800, 24);
  ctx.fillText(g.today.length + ' fish · day worth ' + coins(todayValue(g)), x + 60, totalY);
  if (best) {
    ctx.font = serif(600, 18);
    ctx.fillStyle = RARITY_INK[speciesById(best.speciesId).rarity];
    ctx.fillText('Best: ' + speciesById(best.speciesId).name + ' ' + kgText(best.kg) + ' (' + coins(best.price) + ')', x + 60, totalY + 32);
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = INK;
  ctx.font = serif(800, 24);
  ctx.fillText('Money ' + coins(g.money), x + w - 60, totalY);
  button(ctx, g, W / 2 - 170, y + h - 78, 340, 56, 'Fish day ' + (g.day + 1), 'nextday', { primary: true, fontSize: 22 });
}

function drawPause(ctx, g) {
  ctx.fillStyle = 'rgba(6,10,22,0.55)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 260, y = 190, w = 520, h = 320;
  panel(ctx, x, y, w, h, 20);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = '900 40px Georgia, serif';
  ctx.fillText('Paused', W / 2, y + 66);
  ctx.font = serif(500, 18);
  ctx.fillStyle = DIM;
  const lines = [
    'Aim: mouse · Charge cast: hold mouse / SPACE',
    'Strike: click / SPACE when the bobber dives',
    'Reel: hold · ease off while the fish runs',
    'S shop · L log · C codex · M mute',
  ];
  lines.forEach((line, i) => ctx.fillText(line, W / 2, y + 112 + i * 30));
  button(ctx, g, W / 2 - 130, y + 242, 260, 54, 'Keep fishing', 'resume', { primary: true, fontSize: 21 });
}

/** Draw HUD + whichever panel the screen calls for. Resets g.buttons first. */
export function drawHud(ctx, g) {
  g.buttons = [];
  if (g.screen !== 'title') drawTopHud(ctx, g);
  drawMeters(ctx, g);
  drawMessageAndHint(ctx, g);
  if (g.screen === 'title') drawTitle(ctx, g);
  else if (g.screen === 'shop') drawShop(ctx, g);
  else if (g.screen === 'dayend') drawDayEnd(ctx, g);
  else if (g.phase === 'caught') drawCatchCard(ctx, g);
  if (g.paused && g.screen === 'play') drawPause(ctx, g);
}
