// SUNPATCH input: mouse and keyboard for the gardener's hand.
// Clicks land on panel rows (choose a seed or a tool) or on beds (use the
// tool in hand); keys 1–4, W and H do the same choosing from the keyboard.

import { CROP_ORDER } from './config.js';
import { bedRect, seedRowRect, toolRect } from './render.js';
import { sfx } from './audio.js';

function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

const ACTION_SFX = {
  plant: () => sfx.plant(),
  water: () => sfx.water(),
  harvest: () => sfx.harvest(),
  shoo: () => sfx.shoo(),
};

/** Wire a canvas to a Garden; returns the live mouse state for the cursor. */
export function attachInput(canvas, game) {
  const mouse = { x: 600, y: 375, down: false };

  function toGame(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    Object.assign(mouse, toGame(event));
  });

  canvas.addEventListener('mousedown', (event) => {
    mouse.down = true;
    const { x, y } = toGame(event);
    Object.assign(mouse, { x, y });
    click(game, x, y);
  });

  window.addEventListener('mouseup', () => { mouse.down = false; });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '4') {
      game.tool = 'seed';
      game.seedType = CROP_ORDER[Number(key) - 1];
    } else if (key === 'w') game.tool = 'water';
    else if (key === 'h') game.tool = 'harvest';
    else if (key === 'r' && game.phase === 'over') startSeason(game);
  });

  return mouse;
}

/** One click, wherever it lands. */
export function click(game, x, y) {
  if (game.phase === 'title') { game.phase = 'play'; sfx.bell(); return; }
  if (game.phase === 'over') { startSeason(game); return; }
  if (game.phase === 'dusk') { game.startNextDay(); return; }
  for (let k = 0; k < CROP_ORDER.length; k += 1) {
    if (inside(x, y, seedRowRect(k))) {
      game.tool = 'seed';
      game.seedType = CROP_ORDER[k];
      return;
    }
  }
  for (const tool of ['water', 'harvest']) {
    if (inside(x, y, toolRect(tool))) { game.tool = tool; return; }
  }
  for (let i = 0; i < game.beds.length; i += 1) {
    if (inside(x, y, bedRect(i))) {
      const action = game.applyTool(i, { x, y });
      if (action && ACTION_SFX[action]) ACTION_SFX[action]();
      else if (!action) sfx.thud();
      return;
    }
  }
}

function startSeason(game) {
  game.reset();
  game.phase = 'play';
  sfx.bell();
}
