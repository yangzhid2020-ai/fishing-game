// Duskwater boot and main loop: size the canvas to the window (letterboxed
// 1280x720 stage), run the day clock, route input actions to the mechanics
// and economy, and draw scene + HUD each frame. ?shot=…&seed=N stages a
// frozen screenshot scene instead of live play.

import { W, H, coins } from './config.js';
import { makeRandom } from './random.js';
import {
  newGame, say, keepCatch, sellCreel, sellOne, buyUpgrade, nextDay, creelCap,
} from './state.js';
import { startCharge, releaseCast, strike, updateFishing, addFloater } from './fishing.js';
import { drawScene } from './scene.js';
import { drawHud } from './hud.js';
import { attachInput, buttonAt } from './input.js';
import { stageShot } from './shots.js';
import { ensureAudio, setMuted, sfx } from './audio.js';
import { speciesById } from './species.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed')) || 1;
const g = newGame(makeRandom(shotName ? seed : (Date.now() % 2147483647)));
g.mouse = { x: W / 2, y: H / 2 };
g.buttons = [];
const staged = shotName ? stageShot(g, shotName) : false;

let holding = false;

function announce(text) {
  status.textContent = text;
}

function endDay() {
  const gained = sellCreel(g);
  g.screen = 'dayend';
  g.phase = 'aim';
  g.cast = null;
  g.bobber = null;
  g.hooked = null;
  sfx.dayEnd();
  announce('Day over. Sold the creel for ' + coins(gained) + '.');
}

function resolveCatch(action) {
  const c = g.lastCatch;
  if (!c) return;
  const sp = speciesById(c.speciesId);
  if (action === 'keep') {
    if (g.creel.length >= creelCap(g)) { sfx.denied(); return; }
    keepCatch(g, c);
    say(g, sp.name + ' in the creel (' + g.creel.length + '/' + creelCap(g) + ').');
    announce('Kept the ' + sp.name + '.');
  } else if (action === 'sellone') {
    sellOne(g, c);
    addFloater(g, 330, 470, '+' + coins(c.price), '#ffd98a');
    sfx.coin();
    say(g, 'Sold the ' + sp.name + ' for ' + coins(c.price) + '.');
  } else {
    say(g, 'Released the ' + sp.name + ' back into the dusk.');
    sfx.splash();
  }
  g.lastCatch = null;
  g.phase = 'aim';
}

function doAction(action) {
  ensureAudio();
  if (action === 'start') {
    g.screen = 'play';
    say(g, 'Day 1 — hold to charge your first cast.');
    announce('Fishing started.');
  } else if (action === 'shop' || action === 'log') {
    if (g.screen === 'play' && g.phase !== 'caught') {
      g.screen = 'shop';
      g.shopTab = action === 'log' ? 'log' : 'shop';
    }
  } else if (action.startsWith('tab:')) {
    g.shopTab = action.slice(4);
  } else if (action === 'close') {
    g.screen = 'play';
  } else if (action === 'sellall') {
    const gained = sellCreel(g);
    if (gained > 0) {
      sfx.coin();
      say(g, 'Sold the creel for ' + coins(gained) + '.');
    }
  } else if (action.startsWith('buy:')) {
    if (buyUpgrade(g, action.slice(4))) sfx.buy();
    else sfx.denied();
  } else if (action === 'keep' || action === 'sellone' || action === 'release') {
    resolveCatch(action);
  } else if (action === 'nextday') {
    nextDay(g);
    announce('Day ' + g.day + ' started.');
  } else if (action === 'resume') {
    g.paused = false;
  }
}

const actions = {
  press(point, fromKey = false) {
    ensureAudio();
    if (staged) return;
    if (!fromKey) {
      const hit = buttonAt(g, point);
      if (hit) { doAction(hit.action); return; }
    }
    if (g.screen === 'title') { doAction('start'); return; }
    if (g.screen !== 'play' || g.paused) return;
    holding = true;
    if (g.phase === 'aim') startCharge(g);
    else if (g.phase === 'wait' || g.phase === 'bite') strike(g);
    else if (g.phase === 'caught' && fromKey) resolveCatch('keep');
  },
  release() {
    if (staged) return;
    if (holding && g.phase === 'charge') releaseCast(g);
    holding = false;
  },
  key(key) {
    if (staged) return;
    ensureAudio();
    if (key === 'm') {
      g.muted = !g.muted;
      setMuted(g.muted);
      say(g, g.muted ? 'Sound off.' : 'Sound on.');
    } else if (key === 'p' || key === 'escape') {
      if (g.screen === 'shop') g.screen = 'play';
      else if (g.screen === 'play') g.paused = !g.paused;
    } else if (key === 's' || key === 'l' || key === 'c') {
      if (g.screen === 'play' && g.phase !== 'caught') {
        g.screen = 'shop';
        g.shopTab = key === 's' ? 'shop' : key === 'l' ? 'log' : 'codex';
      } else if (g.screen === 'shop') {
        g.shopTab = key === 's' ? 'shop' : key === 'l' ? 'log' : 'codex';
      }
    } else if (g.phase === 'caught' && g.screen === 'play') {
      if (key === '1') resolveCatch('keep');
      else if (key === '2') resolveCatch('sellone');
      else if (key === '3') resolveCatch('release');
    }
  },
};

attachInput(canvas, g, actions);

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!staged) {
    g.time += dt;
    if (g.screen === 'play' && !g.paused) {
      // The day clock runs while fishing; opening a panel holds the light.
      g.dayLeft -= dt;
      if (g.dayLeft <= 0 && g.phase !== 'caught') endDay();
    }
    updateFishing(g, dt, holding);
  }
  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#101623';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  drawScene(ctx, g);
  drawHud(ctx, g);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
