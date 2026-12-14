// Painting fish with paths: one body plan (a tapered lens with a forked tail,
// dorsal and pectoral fins, gill curve and eye) dressed per species — bars,
// spots, scales, a rainbow band, koi patches, sturgeon plates, aurora sheen.
// The same painter draws the fish on the line, the catch card and the codex,
// so a species looks like itself everywhere.

function bodyPath(ctx, len, round) {
  const h = len * round * 0.5;
  ctx.beginPath();
  ctx.moveTo(-len / 2, 0);                                   // nose
  ctx.bezierCurveTo(-len * 0.28, -h, len * 0.18, -h * 0.92, len * 0.38, -h * 0.34);
  ctx.lineTo(len * 0.38, h * 0.34);                          // tail peduncle
  ctx.bezierCurveTo(len * 0.18, h * 0.92, -len * 0.28, h, -len / 2, 0);
  ctx.closePath();
}

function tailPath(ctx, len, round) {
  const h = len * round * 0.5;
  ctx.beginPath();
  ctx.moveTo(len * 0.34, 0);
  ctx.lineTo(len * 0.62, -h * 1.05);
  ctx.quadraticCurveTo(len * 0.5, 0, len * 0.62, h * 1.05);
  ctx.closePath();
}

function pattern(ctx, sp, len, round) {
  const h = len * round * 0.5;
  ctx.save();
  bodyPath(ctx, len, round);
  ctx.clip();
  ctx.fillStyle = sp.stripe;
  if (sp.pattern === 'bars') {
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 5; i += 1) {
      const x = -len * 0.3 + i * len * 0.16;
      ctx.beginPath();
      ctx.ellipse(x, 0, len * 0.035, h * 1.05, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'spots' || sp.pattern === 'mottle') {
    ctx.globalAlpha = sp.pattern === 'spots' ? 0.8 : 0.4;
    for (let i = 0; i < 26; i += 1) {
      const x = -len * 0.42 + ((i * 37) % 80) / 100 * len * 0.8;
      const y = -h * 0.8 + ((i * 53) % 100) / 100 * h * 1.6;
      ctx.beginPath();
      ctx.ellipse(x, y, len * 0.028, len * 0.02, i, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'scales') {
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = sp.stripe;
    ctx.lineWidth = Math.max(1, len * 0.008);
    for (let row = 0; row < 5; row += 1) {
      for (let col = 0; col < 9; col += 1) {
        ctx.beginPath();
        ctx.arc(-len * 0.4 + col * len * 0.1 + (row % 2) * len * 0.05,
          -h * 0.8 + row * h * 0.4, len * 0.055, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (sp.pattern === 'rainbow' || sp.pattern === 'aurora' || sp.pattern === 'lateral') {
    const grad = ctx.createLinearGradient(0, -h * 0.4, 0, h * 0.5);
    if (sp.pattern === 'rainbow') {
      grad.addColorStop(0, 'rgba(232,122,154,0)');
      grad.addColorStop(0.5, 'rgba(232,122,154,0.85)');
      grad.addColorStop(1, 'rgba(232,122,154,0)');
    } else if (sp.pattern === 'aurora') {
      grad.addColorStop(0, 'rgba(120,255,200,0.55)');
      grad.addColorStop(0.5, 'rgba(180,140,232,0.75)');
      grad.addColorStop(1, 'rgba(120,200,255,0.3)');
    } else {
      grad.addColorStop(0, 'rgba(51,73,31,0)');
      grad.addColorStop(0.5, 'rgba(51,73,31,0.8)');
      grad.addColorStop(1, 'rgba(51,73,31,0)');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(-len / 2, -h * 0.45, len, h * 0.95);
  } else if (sp.pattern === 'koi') {
    ctx.globalAlpha = 0.9;
    const patches = [[-0.3, -0.3, 0.16], [-0.02, 0.25, 0.2], [0.22, -0.35, 0.13], [0.05, -0.55, 0.1]];
    for (const [px, py, pr] of patches) {
      ctx.beginPath();
      ctx.ellipse(px * len, py * h * 1.4, pr * len, pr * len * 0.62, px * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'plates') {
    ctx.globalAlpha = 0.85;
    for (let i = 0; i < 7; i += 1) {
      const x = -len * 0.34 + i * len * 0.115;
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.52);
      ctx.lineTo(x + len * 0.045, -h * 0.2);
      ctx.lineTo(x - len * 0.045, -h * 0.2);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Draw species `sp` centred at (x, y), `len` px nose-to-tail, facing left
 * when flip is false. `wiggle` in [-1, 1] bends the tail for swimming.
 * `silhouette` paints it dark, for undiscovered codex entries.
 */
export function drawFish(ctx, sp, x, y, len, flip = false, wiggle = 0, silhouette = false) {
  const round = sp.round * (sp.long ? 0.82 : 1);
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.rotate(wiggle * 0.06);
  const body = silhouette ? '#26303e' : sp.body;
  const belly = silhouette ? '#26303e' : sp.belly;
  const fin = silhouette ? '#1d2632' : sp.fin;

  // Tail, wagging around the peduncle.
  ctx.save();
  ctx.translate(len * 0.36, 0);
  ctx.rotate(wiggle * 0.45);
  ctx.translate(-len * 0.36, 0);
  tailPath(ctx, len, round);
  ctx.fillStyle = fin;
  ctx.fill();
  ctx.restore();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -len * round * 0.44);
  ctx.quadraticCurveTo(len * 0.05, -len * round * 0.78, len * 0.24, -len * round * 0.4);
  ctx.quadraticCurveTo(len * 0.05, -len * round * 0.34, -len * 0.12, -len * round * 0.44);
  ctx.fillStyle = fin;
  ctx.fill();

  // Body: back colour over a pale belly, blended by a vertical gradient.
  const h = len * round * 0.5;
  const grad = ctx.createLinearGradient(0, -h, 0, h);
  grad.addColorStop(0, body);
  grad.addColorStop(0.55, body);
  grad.addColorStop(1, belly);
  bodyPath(ctx, len, round);
  ctx.fillStyle = grad;
  ctx.fill();
  if (!silhouette) pattern(ctx, sp, len, round);
  bodyPath(ctx, len, round);
  ctx.strokeStyle = 'rgba(10,18,28,0.35)';
  ctx.lineWidth = Math.max(1, len * 0.01);
  ctx.stroke();

  // Pectoral fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.24, h * 0.28);
  ctx.quadraticCurveTo(-len * 0.08, h * 0.75, len * 0.02, h * 0.55);
  ctx.quadraticCurveTo(-len * 0.1, h * 0.32, -len * 0.24, h * 0.28);
  ctx.fillStyle = fin;
  ctx.globalAlpha = 0.85;
  ctx.fill();
  ctx.globalAlpha = 1;

  // Gill curve and mouth.
  ctx.beginPath();
  ctx.arc(-len * 0.3, 0, h * 0.72, -1.1, 1.1);
  ctx.strokeStyle = 'rgba(10,18,28,0.4)';
  ctx.lineWidth = Math.max(1, len * 0.012);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-len / 2, h * 0.08);
  ctx.quadraticCurveTo(-len * 0.44, h * 0.2, -len * 0.38, h * 0.14);
  ctx.stroke();

  if (sp.whiskers && !silhouette) {
    ctx.strokeStyle = 'rgba(230,238,244,0.8)';
    ctx.lineWidth = Math.max(1, len * 0.008);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-len * 0.48, h * 0.18);
      ctx.quadraticCurveTo(-len * 0.62, h * (0.3 + 0.22 * s), -len * 0.7, h * (0.55 + 0.3 * s));
      ctx.stroke();
    }
  }

  // Eye.
  if (!silhouette) {
    ctx.beginPath();
    ctx.arc(-len * 0.38, -h * 0.28, Math.max(1.6, len * 0.032), 0, Math.PI * 2);
    ctx.fillStyle = '#10161f';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-len * 0.39, -h * 0.34, Math.max(0.7, len * 0.012), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fill();
  }
  ctx.restore();
}
