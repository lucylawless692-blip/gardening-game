// SUNPATCH boot: find the canvas, build a garden, wire the hand, and run the
// day loop. With ?shot=<scene>&seed=<n> in the address it instead builds one
// frozen screenshot scene and flags the window when the frame is painted.

import { VIEW_H, VIEW_W } from './config.js';
import { Garden } from './garden.js';
import { attachInput } from './input.js';
import { draw } from './render.js';
import { buildShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? 7) || 7;

if (shotName) {
  const { garden, mouse } = buildShotScene(shotName, seed);
  draw(ctx, garden, mouse, 2.4);
  window.__shotReady = shotName;
} else {
  const garden = new Garden((Date.now() % 100000) + 1);
  const mouse = attachInput(canvas, garden);
  let last = performance.now();
  function frame(nowMs) {
    const dt = Math.min(0.05, (nowMs - last) / 1000);
    last = nowMs;
    garden.update(dt);
    draw(ctx, garden, mouse, nowMs / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
