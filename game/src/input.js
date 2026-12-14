// Mouse and keyboard, translated into game actions. The canvas is scaled to
// the window, so pointer positions are mapped back into the 1280x720 stage.
// Buttons drawn by hud.js are hit-tested here; everything else is the rod:
// hold to charge, release to cast, click to strike, hold to reel.

import { W, H } from './config.js';

export function attachInput(canvas, g, actions) {
  const toStage = (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / W, rect.height / H);
    const ox = (rect.width - W * scale) / 2;
    const oy = (rect.height - H * scale) / 2;
    return {
      x: (event.clientX - rect.left - ox) / scale,
      y: (event.clientY - rect.top - oy) / scale,
    };
  };

  canvas.addEventListener('pointermove', (event) => {
    g.mouse = toStage(event);
    g.aim = Math.max(0, Math.min(1, (g.mouse.x - 310) / 880));
  });

  canvas.addEventListener('pointerdown', (event) => {
    g.mouse = toStage(event);
    actions.press(g.mouse);
  });
  window.addEventListener('pointerup', () => actions.release());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      actions.press(g.mouse, true);
    } else {
      actions.key(key);
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.key === ' ') actions.release(true);
  });
}

/** The button under a stage point, if any (last drawn wins). */
export function buttonAt(g, point) {
  for (let i = g.buttons.length - 1; i >= 0; i -= 1) {
    const b = g.buttons[i];
    if (point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h) return b;
  }
  return null;
}
