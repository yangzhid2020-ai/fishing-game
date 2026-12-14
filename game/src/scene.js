// The lake at dusk: gradient sky and a sinking sun, layered far hills and a
// pine shore, water that mirrors the sky with drifting shimmer, reed beds,
// the wooden dock and the fisherman whose rod bends with line tension. The
// cast lure, bobber, line and the hooked fish are drawn here too, from the
// same state the mechanics write.

import { W, H, HORIZON, DOCK_X, DOCK_Y, ROD_TIP, DAY_SECONDS } from './config.js';
import { drawFish } from './fishart.js';
import { speciesById } from './species.js';

/** Where a cast of `reach` (0..1) lands on screen. */
export function landingPoint(reach) {
  return { x: 310 + reach * 880, y: 664 - reach * 216 };
}

function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  return `rgb(${Math.round(lerp(c1[0], c2[0], t))},${Math.round(lerp(c1[1], c2[1], t))},${Math.round(lerp(c1[2], c2[2], t))})`;
}

// Sky palettes: [top, mid, glow] at day start (golden) and day end (violet).
const SKY_EARLY = [[58, 84, 138], [196, 120, 92], [250, 186, 110]];
const SKY_LATE = [[16, 22, 52], [74, 52, 96], [196, 96, 84]];

function drawSky(ctx, g, dusk) {
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON);
  grad.addColorStop(0, mix(SKY_EARLY[0], SKY_LATE[0], dusk));
  grad.addColorStop(0.62, mix(SKY_EARLY[1], SKY_LATE[1], dusk));
  grad.addColorStop(1, mix(SKY_EARLY[2], SKY_LATE[2], dusk));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, HORIZON + 2);

  // Stars fade in as the light goes.
  if (dusk > 0.35) {
    ctx.fillStyle = `rgba(255,246,220,${(dusk - 0.35) * 1.1})`;
    for (let i = 0; i < 70; i += 1) {
      const x = (i * 173) % W;
      const y = (i * 97) % 240;
      const tw = 0.6 + 0.4 * Math.sin(g.time * 2 + i * 1.7);
      ctx.globalAlpha = tw;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // The sun, sinking toward the far shore, with a soft halo.
  const sunX = 880;
  const sunY = lerp(150, HORIZON - 26, dusk);
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255,205,130,0.75)');
  halo.addColorStop(1, 'rgba(255,160,90,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fillStyle = mix([255, 226, 160], [255, 150, 96], dusk);
  ctx.fill();

  // Slow clouds catching the light.
  ctx.fillStyle = 'rgba(255,190,150,0.28)';
  for (let i = 0; i < 5; i += 1) {
    const cx = ((i * 330 + g.time * (4 + i)) % (W + 360)) - 180;
    const cy = 70 + i * 44;
    for (const [ox, oy, r] of [[0, 0, 46], [42, 8, 34], [-44, 10, 30], [8, -14, 30]]) {
      ctx.beginPath();
      ctx.ellipse(cx + ox, cy + oy, r * 1.7, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Birds heading home.
  ctx.strokeStyle = 'rgba(30,34,54,0.75)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    const bx = ((g.time * 26 + i * 190) % (W + 160)) - 80;
    const by = 92 + i * 30 + Math.sin(g.time * 1.4 + i) * 6;
    const flap = Math.sin(g.time * 7 + i * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
    ctx.stroke();
  }
}

function hillPath(ctx, baseY, amp, seed) {
  ctx.beginPath();
  ctx.moveTo(0, HORIZON + 2);
  for (let x = 0; x <= W; x += 32) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + seed)) * amp - Math.sin(x * 0.011 + seed * 2) * amp * 0.3;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, HORIZON + 2);
  ctx.closePath();
}

function drawShore(ctx, dusk) {
  ctx.fillStyle = mix([84, 92, 128], [36, 40, 70], dusk);
  hillPath(ctx, HORIZON - 64, 92, 1.7);
  ctx.fill();
  ctx.fillStyle = mix([52, 70, 92], [24, 32, 54], dusk);
  hillPath(ctx, HORIZON - 26, 58, 4.2);
  ctx.fill();
  // Pine silhouettes along the far shore.
  ctx.fillStyle = mix([30, 48, 52], [14, 22, 34], dusk);
  for (let i = 0; i < 46; i += 1) {
    const x = (i * 61) % W + ((i * 29) % 17);
    const hgt = 22 + ((i * 41) % 30);
    const y = HORIZON + 2;
    ctx.beginPath();
    ctx.moveTo(x, y - hgt);
    ctx.lineTo(x + hgt * 0.24, y);
    ctx.lineTo(x - hgt * 0.24, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x - 1.5, y - 4, 3, 4);
  }
}

function drawWater(ctx, g, dusk) {
  const grad = ctx.createLinearGradient(0, HORIZON, 0, H);
  grad.addColorStop(0, mix([196, 128, 96], [104, 70, 96], dusk));
  grad.addColorStop(0.24, mix([86, 104, 128], [44, 52, 88], dusk));
  grad.addColorStop(1, mix([26, 44, 68], [12, 20, 42], dusk));
  ctx.fillStyle = grad;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);

  // The sun's glitter path.
  const sunX = 880;
  for (let i = 0; i < 90; i += 1) {
    const y = HORIZON + 8 + ((i * 53) % (H - HORIZON - 24));
    const spread = 26 + (y - HORIZON) * 0.55;
    const x = sunX + Math.sin(i * 12.9898) * spread + Math.sin(g.time * 1.6 + i * 2.3) * 7;
    const wdt = 12 + ((i * 31) % 42) * (0.5 + (y - HORIZON) / (H - HORIZON));
    ctx.fillStyle = `rgba(255,${190 - Math.round(dusk * 60)},120,${0.34 - (y - HORIZON) / (H - HORIZON) * 0.2})`;
    ctx.fillRect(x - wdt / 2, y, wdt, 2.4);
  }

  // Drifting shimmer lines across the whole lake.
  ctx.strokeStyle = 'rgba(200,222,240,0.13)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 42; i += 1) {
    const y = HORIZON + 16 + ((i * 71) % (H - HORIZON - 40));
    const x = ((i * 211 + g.time * (6 + (i % 5) * 3)) % (W + 160)) - 80;
    const len = 26 + ((i * 37) % 60);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y - 2.5, x + len, y);
    ctx.stroke();
  }

  // Fish shadows cruising under the surface — the lake is alive.
  ctx.fillStyle = 'rgba(10,22,36,0.4)';
  for (let i = 0; i < 7; i += 1) {
    const speed = 14 + (i % 3) * 7;
    const dir = i % 2 === 0 ? 1 : -1;
    const span = W + 240;
    let x = (g.time * speed * dir + i * 263) % span;
    if (x < 0) x += span;
    x -= 120;
    const y = 500 + ((i * 67) % 170) + Math.sin(g.time * 0.9 + i * 2) * 5;
    const len = 44 + (i % 4) * 16;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.beginPath();
    ctx.ellipse(0, 0, len / 2, len * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(len / 2 - 4, 0);
    ctx.lineTo(len / 2 + 14, -9);
    ctx.lineTo(len / 2 + 14, 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawReeds(ctx, g, dusk) {
  const sway = Math.sin(g.time * 1.1) * 3;
  const clusters = [[36, 640], [84, 676], [1188, 652], [1236, 690], [1090, 700]];
  for (const [cx, cy] of clusters) {
    for (let i = 0; i < 9; i += 1) {
      const x = cx + (i - 4) * 9;
      const hgt = 92 + ((i * 47 + cx) % 64);
      ctx.strokeStyle = mix([44, 74, 58], [20, 38, 36], dusk);
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(x, cy + 40);
      ctx.quadraticCurveTo(x + sway * 0.4, cy - hgt * 0.6, x + sway + (i - 4) * 2.4, cy - hgt);
      ctx.stroke();
      if (i % 3 === 0) {  // cattail head
        ctx.fillStyle = mix([96, 64, 40], [52, 36, 26], dusk);
        ctx.beginPath();
        ctx.ellipse(x + sway + (i - 4) * 2.4, cy - hgt + 12, 4.4, 15, sway * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Fireflies over the reeds as dusk deepens.
  if (dusk > 0.3) {
    for (let i = 0; i < 16; i += 1) {
      const x = 60 + ((i * 149) % 1160) + Math.sin(g.time * 0.7 + i * 2.4) * 22;
      const y = 560 + ((i * 83) % 120) + Math.cos(g.time * 0.9 + i) * 12;
      const glow = Math.max(0, Math.sin(g.time * 2.2 + i * 1.9));
      ctx.fillStyle = `rgba(255,240,160,${glow * 0.85 * dusk})`;
      ctx.beginPath();
      ctx.arc(x, y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawDock(ctx, dusk) {
  const wood = mix([104, 76, 52], [58, 42, 34], dusk);
  const woodDark = mix([78, 56, 38], [42, 30, 24], dusk);
  // Posts into the water.
  ctx.fillStyle = woodDark;
  for (const x of [26, 120, 214, 292]) ctx.fillRect(x, DOCK_Y, 13, 132 - (x / 3));
  // Deck planks.
  ctx.fillStyle = wood;
  ctx.fillRect(0, DOCK_Y - 12, 322, 14);
  ctx.strokeStyle = 'rgba(30,20,12,0.5)';
  ctx.lineWidth = 1.4;
  for (let x = 14; x < 322; x += 26) {
    ctx.beginPath();
    ctx.moveTo(x, DOCK_Y - 12);
    ctx.lineTo(x, DOCK_Y + 2);
    ctx.stroke();
  }
  // A lantern on a post, lit as the light fails.
  ctx.fillStyle = woodDark;
  ctx.fillRect(300, DOCK_Y - 96, 7, 86);
  const lampGlow = ctx.createRadialGradient(303, DOCK_Y - 104, 2, 303, DOCK_Y - 104, 64);
  lampGlow.addColorStop(0, `rgba(255,214,140,${0.25 + dusk * 0.6})`);
  lampGlow.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = lampGlow;
  ctx.fillRect(236, DOCK_Y - 172, 136, 136);
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(294, DOCK_Y - 118, 19, 26);
  ctx.fillStyle = mix([255, 196, 110], [255, 224, 150], dusk);
  ctx.fillRect(297, DOCK_Y - 114, 13, 18);
  // Bucket and tackle box beside the fisherman.
  ctx.fillStyle = mix([70, 96, 110], [40, 56, 66], dusk);
  ctx.beginPath();
  ctx.moveTo(84, DOCK_Y - 12);
  ctx.lineTo(88, DOCK_Y - 40);
  ctx.lineTo(116, DOCK_Y - 40);
  ctx.lineTo(120, DOCK_Y - 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = mix([150, 64, 52], [92, 40, 34], dusk);
  ctx.fillRect(196, DOCK_Y - 34, 46, 22);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(196, DOCK_Y - 34, 46, 5);
}

/**
 * The fisherman's pose for this frame, derived from the phase so the body
 * tells the story: crouched back while charging, whipping forward through
 * the cast, leaning away from a running fish while the free hand cranks,
 * rod high and fist up on a catch. Angles are radians; `rod` is the rod's
 * angle from horizontal (negative = tip up), `lean` the torso's tilt from
 * vertical (positive = toward the water).
 */
function poseOf(g) {
  const t = g.time;
  const p = {
    lean: 0.07, crouch: 0, bob: Math.sin(t * 1.7) * 1.5, rod: -0.58,
    head: 0.1, crank: g.crank || 0, freeArm: 'grip', celebrate: 0, scratch: 0,
  };
  if (g.phase === 'aim') {
    p.rod += Math.sin(t * 1.3) * 0.02;
  } else if (g.phase === 'charge') {
    const k = g.power;
    p.lean = 0.02 - k * 0.34;          // weight rocks back onto the rear foot
    p.crouch = k * 8;
    p.rod = -0.58 - k * 1.22;          // rod cocked back over the shoulder
    p.head = -0.08 - k * 0.18;
  } else if (g.phase === 'fly' && g.cast) {
    const k = Math.min(1, g.cast.t / 0.36);
    const e = 1 - Math.pow(1 - k, 3);  // whip: fast through, then settle
    p.lean = lerp(-0.32, 0.3, e) - Math.max(0, g.cast.t - 0.36) * 0.22;
    p.rod = lerp(-1.8, 0.14, e);       // follow-through, tip toward the water
    p.crouch = Math.sin(e * Math.PI) * 6;
    p.head = lerp(-0.2, 0.24, e);
  } else if (g.phase === 'wait' || g.phase === 'bite') {
    p.lean = 0.11;
    p.rod = -0.36 + Math.sin(t * 1.1) * 0.015;
    p.head = g.phase === 'bite' ? 0.34 : 0.24;   // eyes on the bobber
    // Now and then the free hand comes up to scratch under the hat.
    const cycle = t % 8;
    if (g.phase === 'wait' && cycle > 5.6 && cycle < 7.1) {
      p.scratch = Math.sin((cycle - 5.6) / 1.5 * Math.PI);
      p.freeArm = 'scratch';
    }
  } else if (g.phase === 'reel' && g.hooked) {
    const tension = g.hooked.tension / 100;
    p.lean = -0.1 - tension * 0.24 + Math.sin(t * 2.3) * 0.012;  // braced back
    p.crouch = 3 + tension * 5;
    p.rod = -0.82 - tension * 0.16;
    p.head = 0.3;
    p.freeArm = 'crank';
  } else if (g.phase === 'caught') {
    p.celebrate = Math.abs(Math.sin(t * 5.2));
    p.lean = -0.05;
    p.bob = -p.celebrate * 7;          // little hops of joy
    p.rod = -1.38;                     // rod held high
    p.head = -0.16;
    p.freeArm = 'cheer';
  }
  return p;
}

/**
 * Skeleton geometry shared by the body, the rod and the line, so the line
 * always leaves the true rod tip. The rod bends under load: tip deflection
 * grows with tension (toward the fish) and lags behind during the cast.
 */
function rodGeometry(g) {
  const pose = poseOf(g);
  const feet = DOCK_Y - 12;
  const hip = { x: DOCK_X, y: feet - 56 + pose.crouch + pose.bob };
  const torsoDir = { x: Math.sin(pose.lean), y: -Math.cos(pose.lean) };
  const shoulder = { x: hip.x + torsoDir.x * 58, y: hip.y + torsoDir.y * 58 };
  const rodDir = { x: Math.cos(pose.rod), y: Math.sin(pose.rod) };
  const frontHand = {
    x: shoulder.x + rodDir.x * 40 + 6,
    y: shoulder.y + rodDir.y * 40 + 12,
  };
  const rearHand = {
    x: shoulder.x + rodDir.x * 8 - 2,
    y: shoulder.y + rodDir.y * 8 + 18,
  };
  const butt = { x: rearHand.x - rodDir.x * 30, y: rearHand.y - rodDir.y * 30 };
  // Tip deflection: toward the fish under tension, trailing in the cast.
  let bend = { x: 0, y: 0 };
  if (g.phase === 'reel' && g.hooked) {
    const tension = g.hooked.tension / 100;
    const shake = g.hooked.struggling ? Math.sin(g.time * 26) * 3.2 : 0;
    bend = { x: tension * 40 + shake, y: tension * 58 };
  } else if (g.phase === 'charge') {
    bend = { x: -g.power * 16, y: g.power * 10 };
  } else if (g.phase === 'fly' && g.cast && g.cast.t < 0.36) {
    bend = { x: -20 * (1 - g.cast.t / 0.36), y: 14 * (1 - g.cast.t / 0.36) };
  }
  const tipBase = { x: frontHand.x + rodDir.x * 152, y: frontHand.y + rodDir.y * 152 };
  const tip = { x: tipBase.x + bend.x, y: tipBase.y + bend.y };
  const ctrl = {
    x: frontHand.x + rodDir.x * 80 + bend.x * 0.22,
    y: frontHand.y + rodDir.y * 80 + bend.y * 0.22,
  };
  return { pose, feet, hip, shoulder, frontHand, rearHand, butt, ctrl, tip, rodDir };
}

/** Rod tip position (the cast starts here, the line leaves here). */
export function rodTip(g) {
  return rodGeometry(g).tip;
}

/** Point on the rod's quadratic curve at u (0 = butt end of the blank). */
function rodPoint(geo, u) {
  const a = geo.frontHand;
  const b = geo.ctrl;
  const c = geo.tip;
  const v = 1 - u;
  return {
    x: v * v * a.x + 2 * v * u * b.x + u * u * c.x,
    y: v * v * a.y + 2 * v * u * b.y + u * u * c.y,
  };
}

function limb(ctx, from, elbow, hand, sleeve, skin) {
  // Rolled sleeve: coat to the elbow, bare forearm after, cuff band between.
  ctx.strokeStyle = sleeve;
  ctx.lineWidth = 10.5;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(elbow.x, elbow.y);
  ctx.stroke();
  ctx.strokeStyle = skin;
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.moveTo(elbow.x, elbow.y);
  ctx.lineTo(hand.x, hand.y);
  ctx.stroke();
  ctx.strokeStyle = sleeve;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(elbow.x, elbow.y);
  ctx.lineTo(elbow.x + (hand.x - elbow.x) * 0.22, elbow.y + (hand.y - elbow.y) * 0.22);
  ctx.stroke();
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(hand.x, hand.y, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawFisherman(ctx, g, dusk) {
  const geo = rodGeometry(g);
  const { pose, feet, hip, shoulder } = geo;
  const skin = mix([228, 182, 142], [158, 120, 94], dusk);
  const shirt = mix([84, 116, 110], [46, 66, 64], dusk);       // deep teal shirt
  const vest = mix([150, 92, 54], [88, 52, 32], dusk);         // tan fishing vest
  const waders = mix([52, 70, 66], [28, 40, 40], dusk);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Legs in waders: front knee bends as he crouches or braces.
  const frontFoot = { x: DOCK_X + 24 + pose.lean * 16, y: feet };
  const rearFoot = { x: DOCK_X - 20 + pose.lean * 8, y: feet };
  const frontKnee = {
    x: (hip.x + frontFoot.x) / 2 + 9 + pose.crouch * 0.9,
    y: (hip.y + frontFoot.y) / 2 + 2,
  };
  const rearKnee = {
    x: (hip.x + rearFoot.x) / 2 - 3,
    y: (hip.y + rearFoot.y) / 2 + 2,
  };
  ctx.strokeStyle = waders;
  ctx.lineWidth = 12.5;
  ctx.beginPath();
  ctx.moveTo(hip.x - 3, hip.y + 4);
  ctx.lineTo(rearKnee.x, rearKnee.y);
  ctx.lineTo(rearFoot.x, rearFoot.y - 4);
  ctx.moveTo(hip.x + 5, hip.y + 4);
  ctx.lineTo(frontKnee.x, frontKnee.y);
  ctx.lineTo(frontFoot.x, frontFoot.y - 4);
  ctx.stroke();
  // Boots.
  ctx.strokeStyle = mix([38, 34, 30], [20, 18, 16], dusk);
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(rearFoot.x - 4, feet - 2);
  ctx.lineTo(rearFoot.x + 11, feet - 2);
  ctx.moveTo(frontFoot.x - 4, feet - 2);
  ctx.lineTo(frontFoot.x + 12, feet - 2);
  ctx.stroke();

  // Torso: shirt, then the vest over it with pockets and a belt.
  const chest = { x: shoulder.x, y: shoulder.y + 6 };
  ctx.strokeStyle = shirt;
  ctx.lineWidth = 23;
  ctx.beginPath();
  ctx.moveTo(hip.x, hip.y + 6);
  ctx.lineTo(chest.x, chest.y);
  ctx.stroke();
  ctx.strokeStyle = vest;
  ctx.lineWidth = 19;
  ctx.beginPath();
  ctx.moveTo(hip.x + 1, hip.y + 2);
  ctx.lineTo(chest.x + 1, chest.y + 4);
  ctx.stroke();
  // Vest front opening, pocket flaps, belt.
  const along = (u) => ({
    x: hip.x + (chest.x - hip.x) * u + 8,
    y: hip.y + (chest.y - hip.y) * u,
  });
  ctx.strokeStyle = 'rgba(46,28,14,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const top = along(0.92);
  const bot = along(0.12);
  ctx.moveTo(top.x, top.y);
  ctx.lineTo(bot.x, bot.y);
  ctx.stroke();
  ctx.fillStyle = 'rgba(46,28,14,0.4)';
  for (const u of [0.62, 0.34]) {
    const p = along(u);
    ctx.fillRect(p.x - 1, p.y - 5, 11, 9);
  }
  ctx.strokeStyle = mix([70, 48, 28], [40, 28, 18], dusk);
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(hip.x - 11, hip.y + 7);
  ctx.lineTo(hip.x + 13, hip.y + 5);
  ctx.stroke();

  // Head in profile: nose, eye, beard, and a hat with a lure pinned to it.
  const headC = {
    x: shoulder.x + Math.sin(pose.lean + pose.head) * 20 + 3,
    y: shoulder.y - Math.cos(pose.lean + pose.head) * 20 - 4,
  };
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(headC.x, headC.y, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();  // nose
  ctx.moveTo(headC.x + 11, headC.y - 1);
  ctx.lineTo(headC.x + 16.5, headC.y + 2.5);
  ctx.lineTo(headC.x + 11, headC.y + 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = mix([112, 84, 60], [66, 48, 36], dusk);  // beard
  ctx.beginPath();
  ctx.arc(headC.x + 6, headC.y + 7, 8.5, 0.15 * Math.PI, 0.95 * Math.PI);
  ctx.fill();
  ctx.fillStyle = '#241a12';  // eye, looking where the head points
  ctx.beginPath();
  ctx.arc(headC.x + 7, headC.y - 2, 1.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,36,18,0.8)';  // brow: raised on a catch, set in a fight
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  const browLift = pose.celebrate * 3;
  ctx.moveTo(headC.x + 3.5, headC.y - 6.5 - browLift);
  ctx.lineTo(headC.x + 10.5, headC.y - 5.5 - browLift - (g.phase === 'reel' ? 1.6 : 0));
  ctx.stroke();
  // Hat: crown, band, wide brim tilted with the head.
  const hatTilt = pose.lean + pose.head - 0.05;
  ctx.save();
  ctx.translate(headC.x, headC.y - 9);
  ctx.rotate(hatTilt);
  ctx.fillStyle = mix([120, 90, 52], [70, 52, 32], dusk);
  ctx.beginPath();
  ctx.ellipse(1, 0, 25, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-13, -15, 27, 15);
  ctx.fillStyle = mix([168, 74, 44], [104, 46, 28], dusk);  // rust band
  ctx.fillRect(-13, -5, 27, 5);
  ctx.fillStyle = '#d9534f';  // a spare lure pinned to the band
  ctx.beginPath();
  ctx.arc(-8, -2.5, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2f4f6';
  ctx.beginPath();
  ctx.arc(-8, 0.5, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Arms. Front arm always works the rod; the free arm grips, cranks,
  // scratches or cheers depending on the moment.
  const frontElbow = {
    x: (shoulder.x + geo.frontHand.x) / 2 + 2,
    y: (shoulder.y + geo.frontHand.y) / 2 + 17,
  };
  limb(ctx, shoulder, frontElbow, geo.frontHand, shirt, skin);

  const reelC = { x: geo.frontHand.x - 14, y: geo.frontHand.y + 17 };
  let freeHand = geo.rearHand;
  if (pose.freeArm === 'crank') {
    freeHand = {
      x: reelC.x + Math.cos(pose.crank) * 14,
      y: reelC.y + Math.sin(pose.crank) * 14,
    };
  } else if (pose.freeArm === 'scratch') {
    const scratchHand = { x: headC.x - 6, y: headC.y - 13 + Math.sin(g.time * 16) * 2.4 };
    freeHand = {
      x: lerp(geo.rearHand.x, scratchHand.x, pose.scratch),
      y: lerp(geo.rearHand.y, scratchHand.y, pose.scratch),
    };
  } else if (pose.freeArm === 'cheer') {
    freeHand = {
      x: shoulder.x - 16 + Math.sin(g.time * 10) * 5,
      y: shoulder.y - 52 - pose.celebrate * 8,
    };
  }
  const freeElbow = pose.freeArm === 'cheer' || pose.freeArm === 'scratch'
    ? { x: shoulder.x - 20, y: shoulder.y - 6 }
    : { x: (shoulder.x + freeHand.x) / 2 - 4, y: (shoulder.y + freeHand.y) / 2 + 16 };
  limb(ctx, { x: shoulder.x - 4, y: shoulder.y + 4 }, freeElbow, freeHand, shirt, skin);

  // The rod: cork handle, then the blank tapering to the tip, with guides.
  ctx.strokeStyle = mix([196, 154, 102], [128, 98, 64], dusk);
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(geo.butt.x, geo.butt.y);
  ctx.lineTo(geo.frontHand.x + geo.rodDir.x * 12, geo.frontHand.y + geo.rodDir.y * 12);
  ctx.stroke();
  for (const [u0, u1, wdt] of [[0, 0.4, 4.6], [0.4, 0.72, 3.4], [0.72, 1, 2.2]]) {
    ctx.strokeStyle = mix([74, 58, 40], [42, 32, 24], dusk);
    ctx.lineWidth = wdt;
    ctx.beginPath();
    const a = rodPoint(geo, u0);
    const b = rodPoint(geo, (u0 + u1) / 2);
    const c = rodPoint(geo, u1);
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(b.x, b.y, c.x, c.y);
    ctx.stroke();
  }
  // Guides: little rings the line runs through.
  ctx.strokeStyle = 'rgba(210,220,228,0.9)';
  ctx.lineWidth = 1.4;
  for (const u of [0.3, 0.52, 0.72, 0.88, 1]) {
    const p = rodPoint(geo, u);
    ctx.beginPath();
    ctx.arc(p.x, p.y + 3.4, 3.4 - u * 1.6, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Reel: spool under the handle, crank arm to the free hand while reeling.
  ctx.fillStyle = '#39424e';
  ctx.beginPath();
  ctx.arc(reelC.x, reelC.y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#aeb9c6';
  ctx.beginPath();
  ctx.arc(reelC.x, reelC.y, 5.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#39424e';
  ctx.beginPath();
  ctx.arc(reelC.x, reelC.y, 2, 0, Math.PI * 2);
  ctx.fill();
  if (pose.freeArm === 'crank') {
    ctx.strokeStyle = '#aeb9c6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(reelC.x, reelC.y);
    ctx.lineTo(freeHand.x, freeHand.y);
    ctx.stroke();
  }
  // Line from the spool up through the guides to the tip.
  ctx.strokeStyle = 'rgba(238,244,250,0.55)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(reelC.x, reelC.y - 6);
  for (const u of [0.3, 0.52, 0.72, 0.88, 1]) {
    const p = rodPoint(geo, u);
    ctx.lineTo(p.x, p.y + 3.4);
  }
  ctx.stroke();
  return geo;
}

// Presentation-only line state: the belly of the line lags behind whatever
// it is tied to, so it sways after the bobber or fish moves. Smoothed here,
// never written back into game state.
const lineState = { sway: 0, prevX: null, prevTime: null };

function updateLineSway(g, targetX, seedSway) {
  if (lineState.prevTime === null || g.time < lineState.prevTime) {
    lineState.sway = seedSway;
    lineState.prevX = targetX;
    lineState.prevTime = g.time;
    return lineState.sway;
  }
  const dt = Math.min(0.05, g.time - lineState.prevTime);
  if (dt > 0) {
    const vel = (targetX - lineState.prevX) / dt;
    const want = Math.max(-70, Math.min(70, -vel * 0.14));
    lineState.sway += (want - lineState.sway) * Math.min(1, dt * 3.2);
    lineState.prevX = targetX;
    lineState.prevTime = g.time;
  }
  return lineState.sway;
}

/**
 * A hanging line: sampled catenary-ish curve whose belly (sag) shrinks as
 * tension rises, with a sideways lag sway. This is the physics the eye
 * expects — slack line droops, tight line straightens.
 */
function drawHangingLine(ctx, a, b, sag, sway) {
  ctx.beginPath();
  const steps = 26;
  for (let i = 0; i <= steps; i += 1) {
    const u = i / steps;
    const belly = 1 - Math.pow(2 * u - 1, 2);   // parabola, max mid-span
    const x = lerp(a.x, b.x, u) + sway * belly;
    const y = lerp(a.y, b.y, u) + sag * belly;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawBobber(ctx, x, y) {
  ctx.fillStyle = '#f2f4f6';
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9534f';
  ctx.beginPath();
  ctx.arc(x, y, 7, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 1.4, y - 15, 2.8, 9);
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath();
  ctx.arc(x, y - 16, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawLine(ctx, g, geo) {
  const tip = geo.tip;
  ctx.strokeStyle = 'rgba(240,246,250,0.92)';
  ctx.lineWidth = 1.6;
  if (g.phase === 'fly' && g.cast) {
    const c = g.cast;
    // The line pays out behind the lure: a lagging belly plus a faint
    // trail along the flight path it has just flown.
    const sway = updateLineSway(g, c.x, -52);
    drawHangingLine(ctx, tip, c, 34 + c.t * 26, sway);
    ctx.strokeStyle = 'rgba(240,246,250,0.3)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 10; i += 1) {
      const u = Math.max(0, c.t - i * 0.016);
      const x = c.fromX + (c.landX - c.fromX) * u;
      const y = c.fromY + (c.landY - c.fromY) * u - Math.sin(u * Math.PI) * (150 + c.reach * 130);
      if (i === 0) ctx.moveTo(c.x, c.y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    drawBobber(ctx, c.x, c.y);
  } else if ((g.phase === 'wait' || g.phase === 'bite') && g.bobber) {
    const b = g.bobber;
    const dip = g.phase === 'bite' ? 9 : Math.sin(g.time * 2.2) * 2.4;
    const target = { x: b.x, y: b.y + dip - 12 };
    const dist = Math.hypot(target.x - tip.x, target.y - tip.y);
    // Slack while waiting: deep droop. The bite pulls it nearly straight.
    const sag = g.phase === 'bite' ? dist * 0.045 : Math.min(96, dist * 0.15);
    const sway = updateLineSway(g, b.x, -14);
    drawHangingLine(ctx, tip, target, sag, sway);
    drawBobber(ctx, b.x, b.y + dip);
    if (g.phase === 'bite') {
      ctx.fillStyle = '#ffd34d';
      ctx.strokeStyle = 'rgba(60,36,0,0.85)';
      ctx.lineWidth = 3;
      ctx.font = '900 44px Georgia, serif';
      ctx.textAlign = 'center';
      const pop = 1 + Math.sin(g.time * 18) * 0.08;
      ctx.save();
      ctx.translate(b.x, b.y - 34);
      ctx.scale(pop, pop);
      ctx.strokeText('!', 0, 0);
      ctx.fillText('!', 0, 0);
      ctx.restore();
    }
  } else if (g.phase === 'reel' && g.hooked) {
    const f = g.hooked;
    const sp = speciesById(f.catch.speciesId);
    const len = 92 + Math.min(110, f.catch.kg * 17);
    const mouth = { x: f.x - len * 0.46, y: f.y - len * 0.12 };
    const dist = Math.hypot(mouth.x - tip.x, mouth.y - tip.y);
    // Sag dies as tension climbs; a running fish pulls it bar-tight and
    // the line hums. The belly still lags sideways behind the fish.
    const slack = Math.max(0, 1 - f.tension / 105);
    const sag = dist * 0.11 * slack * (f.struggling ? 0.35 : 1);
    const sway = updateLineSway(g, f.x, 22);
    const hum = f.tension > 55 ? Math.sin(g.time * 60) * 1.4 : 0;
    drawHangingLine(ctx, tip, { x: mouth.x + hum, y: mouth.y }, sag, sway);
    // Where the line cuts the surface, a small entry ripple.
    const surfY = f.y + len * 0.16;
    const u = Math.max(0, Math.min(1, (surfY - tip.y) / Math.max(1, mouth.y - tip.y)));
    const entryX = lerp(tip.x, mouth.x, u) + sway * (1 - Math.pow(2 * u - 1, 2));
    ctx.strokeStyle = 'rgba(240,248,252,0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(entryX, surfY, 17 + Math.sin(g.time * 7) * 3, 4.6, 0, 0, Math.PI * 2);
    ctx.stroke();
    const wiggle = Math.sin(g.time * (f.struggling ? 16 : 7)) * (f.struggling ? 1 : 0.5);
    ctx.fillStyle = 'rgba(240,248,252,0.38)';
    ctx.beginPath();
    ctx.ellipse(f.x, f.y + len * 0.2, len * 0.6, len * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    drawFish(ctx, sp, f.x, f.y - len * 0.1, len, false, wiggle);
    ctx.strokeStyle = 'rgba(240,248,252,0.75)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.ellipse(f.x, f.y + 8, len * (0.34 + i * 0.16) + Math.sin(g.time * 6 + i) * 4, 7 + i * 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (g.phase === 'aim' || g.phase === 'charge' || g.phase === 'caught') {
    // Idle or celebrating: the lure dangles and swings like a pendulum,
    // dragged back as the cast charges.
    const swing = Math.sin(g.time * 1.9) * 0.16
      - (g.phase === 'charge' ? g.power * 0.5 : 0);
    const drop = 58;
    const lure = { x: tip.x + Math.sin(swing) * drop, y: tip.y + Math.cos(swing) * drop };
    drawHangingLine(ctx, tip, lure, 3, swing * 14);
    drawBobber(ctx, lure.x, lure.y);
  }
}

function drawParticles(ctx, g) {
  ctx.strokeStyle = 'rgba(220,238,248,0.55)';
  for (const r of g.ripples) {
    ctx.globalAlpha = Math.max(0, r.a);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(238,248,252,0.9)';
  for (const s of g.splashes) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.font = '700 21px system-ui, sans-serif';
  for (const f of g.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

/** Draw the whole lake scene (not the HUD or panels). */
export function drawScene(ctx, g) {
  const dusk = 1 - Math.max(0, g.dayLeft) / DAY_SECONDS;
  drawSky(ctx, g, dusk);
  drawShore(ctx, dusk);
  drawWater(ctx, g, dusk);
  drawReeds(ctx, g, dusk);
  drawDock(ctx, dusk);
  const geo = drawFisherman(ctx, g, dusk);
  drawLine(ctx, g, geo);
  drawParticles(ctx, g);
  // Vignette to settle the frame.
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.52, W / 2, H / 2, H * 0.98);
  vig.addColorStop(0, 'rgba(6,10,20,0)');
  vig.addColorStop(1, 'rgba(6,10,20,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}
