// SUNPATCH drawing: every pixel of the game is canvas vector art made here —
// the beds and their crops at every stage, the panels, the season calendar,
// the tool in the hand, and the title, dusk and game-over screens.

import {
  CROPS, CROP_ORDER, FAIR_DAYS, SEASON_DAYS, SEASONS, VIEW_H, VIEW_W, seasonOf,
} from './config.js';
import { isPrime, stageOf } from './garden.js';

export const BED_X = 216;
export const BED_Y = 76;
export const BED_W = 234;
export const BED_H = 132;
export const BED_GAP = 10;

/** The rectangle of bed i (0..11, row by row) in canvas coordinates. */
export function bedRect(i) {
  const col = i % 4;
  const row = Math.floor(i / 4);
  return { x: BED_X + col * (BED_W + BED_GAP), y: BED_Y + row * (BED_H + BED_GAP), w: BED_W, h: BED_H };
}

/** Rectangles of the clickable panel rows, shared with input.js. */
export function seedRowRect(k) { return { x: 14, y: 84 + k * 58, w: 186, h: 52 }; }
export function toolRect(tool) {
  return tool === 'water' ? { x: 14, y: 330, w: 186, h: 44 } : { x: 14, y: 382, w: 186, h: 44 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function lerp(a, b, t) { return a + (b - a) * t; }

function mix(hexA, hexB, t) {
  const pa = [1, 3, 5].map((i) => parseInt(hexA.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(hexB.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], t))).join(',')})`;
}

function text(ctx, str, x, y, size, colour, align = 'left', weight = 700) {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

/** The whole frame: scene first, then panels, calendar, cursor and screens. */
export function draw(ctx, game, mouse, now) {
  drawBackdrop(ctx, game);
  for (let i = 0; i < game.beds.length; i += 1) drawBed(ctx, game, i, now);
  drawPanel(ctx, game);
  drawHud(ctx, game);
  drawDaylight(ctx, game);
  drawCalendar(ctx, game);
  drawFx(ctx, game);
  if (game.deadClock > 0 && game.deadNote) {
    text(ctx, `A crop ${game.deadNote}!  −1 sun`, 699, 66, 17, '#ff9d86', 'center');
  }
  if (game.combo > 1 && game.phase === 'play') {
    text(ctx, `COMBO ×${game.combo}`, 699, 512, 20, '#ffe066', 'center', 800);
  }
  text(ctx, 'Keys 1–4 choose a seed · W water · H harvest · click a pest to shoo it · click a bed to use the tool in hand',
    VIEW_W / 2, 724, 14, '#eaf7e2', 'center', 400);
  if (game.phase === 'title') drawTitle(ctx, game, now);
  if (game.phase === 'dusk') drawDusk(ctx, game);
  if (game.phase === 'over') drawOver(ctx, game);
  drawCursor(ctx, game, mouse, now);
}

function drawBackdrop(ctx, game) {
  const season = seasonOf(game.day);
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, season.sky);
  sky.addColorStop(0.45, season.grass);
  sky.addColorStop(1, mix(season.grass, '#2f6b2f', 0.35));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // A low sun whose height follows the daylight left in the day.
  const t = game.phase === 'play' ? 1 - game.dayClock / 40 : 0.65;
  ctx.fillStyle = 'rgba(255, 214, 90, 0.9)';
  ctx.beginPath();
  ctx.arc(lerp(240, 1160, t), lerp(120, 66, t), 26, 0, Math.PI * 2);
  ctx.fill();
}

function drawBed(ctx, game, i, now) {
  const bed = game.beds[i];
  const r = bedRect(i);
  const wet = bed.moisture / 100;
  // Soil darkens as it drinks: dry beds read pale, wet beds read rich.
  ctx.fillStyle = mix('#a9744a', '#54371f', wet);
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#6d4a2c';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let row = 0; row < 3; row += 1) ctx.fillRect(r.x + 12, r.y + 26 + row * 38, r.w - 24, 5);
  if (bed.crop) drawCrop(ctx, bed, r, now);
  if (bed.pest) drawPest(ctx, bed.pest, r, now);
  // Moisture meter along the bed's foot.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, r.x + 10, r.y + r.h - 14, r.w - 20, 6, 3);
  ctx.fill();
  ctx.fillStyle = '#5db9f5';
  if (bed.moisture > 1) {
    roundRect(ctx, r.x + 10, r.y + r.h - 14, (r.w - 20) * wet, 6, 3);
    ctx.fill();
  }
  if (bed.crop && stageOf(bed.crop) === 'ripe') {
    text(ctx, isPrime(bed.crop) ? 'PRIME!' : 'RIPE', r.x + r.w - 12, r.y + 16, 13,
      isPrime(bed.crop) ? '#ffd94d' : '#fff3a0', 'right', 800);
  }
}

function drawCrop(ctx, bed, r, now) {
  const crop = bed.crop;
  const spec = CROPS[crop.type];
  const stage = stageOf(crop);
  const cx = r.x + r.w / 2;
  const ground = r.y + r.h - 22;
  const sway = Math.sin(now * 1.6 + r.x) * 2;
  const f = Math.min(1, crop.growth / crop.target);
  const dull = stage === 'wilting';
  const leaf = dull ? '#7a8a4a' : spec.leaf;

  if (stage === 'seed') {
    ctx.fillStyle = '#6d4a2c';
    ctx.beginPath(); ctx.ellipse(cx, ground - 2, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = spec.hue;
    for (const dx of [-12, 0, 12]) { ctx.beginPath(); ctx.arc(cx + dx, ground - 5, 4, 0, Math.PI * 2); ctx.fill(); }
    return;
  }
  const h = stage === 'sprout' ? 16 : stage === 'bud' ? 30 : 34 + f * 30;
  // Stem and leaves, sized by the stage so growth reads at a glance.
  ctx.strokeStyle = leaf;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(cx, ground); ctx.quadraticCurveTo(cx + sway, ground - h * 0.6, cx + sway, ground - h); ctx.stroke();
  ctx.fillStyle = leaf;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + sway * 0.5 + s * (6 + f * 7), ground - h * 0.55, 7 + f * 6, 3.5 + f * 2, s * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  const topX = cx + sway;
  const topY = ground - h;
  if (stage === 'sprout') {
    ctx.beginPath(); ctx.ellipse(topX - 5, topY, 6, 3, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(topX + 5, topY, 6, 3, 0.5, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (stage === 'bud') {
    ctx.fillStyle = mix(spec.hue, '#ffffff', 0.25);
    ctx.beginPath(); ctx.arc(topX, topY - 4, 6.5, 0, Math.PI * 2); ctx.fill();
    return;
  }
  drawProduce(ctx, crop.type, topX, topY, cx, ground, f, dull, spec);
}

/** The signature produce of each crop, drawn once it is growing or ripe. */
function drawProduce(ctx, type, topX, topY, cx, ground, f, dull, spec) {
  const s = 0.55 + f * 0.45;
  const hue = dull ? mix(spec.hue, '#8a7a5a', 0.55) : spec.hue;
  if (type === 'radish') {
    ctx.fillStyle = hue;
    ctx.beginPath(); ctx.ellipse(cx, ground - 6, 15 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(cx, ground - 1, 7 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
  } else if (type === 'marigold') {
    for (const [dx, dy, r] of [[-14, 6, 9], [0, -6, 11], [14, 6, 9]]) {
      ctx.fillStyle = hue;
      for (let p = 0; p < 6; p += 1) {
        const a = (p / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(topX + dx * s + Math.cos(a) * r * s * 0.6, topY + dy * s + 8 + Math.sin(a) * r * s * 0.6, r * s * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#8a5a12';
      ctx.beginPath(); ctx.arc(topX + dx * s, topY + dy * s + 8, r * s * 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = hue;
    }
  } else if (type === 'pepper') {
    for (const [dx, dy] of [[-13, 14], [2, 20], [14, 10]]) {
      ctx.fillStyle = hue;
      ctx.beginPath(); ctx.ellipse(topX + dx * s, topY + dy * s, 6.5 * s, 10 * s, 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3c8a44';
      ctx.fillRect(topX + dx * s - 2, topY + dy * s - 11 * s, 4, 4);
      ctx.fillStyle = hue;
    }
  } else if (type === 'moonmelon') {
    ctx.strokeStyle = dull ? '#7a8a4a' : spec.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 34 * s, ground - 2); ctx.quadraticCurveTo(cx, ground - 14 * s, cx + 34 * s, ground - 2); ctx.stroke();
    ctx.fillStyle = hue;
    ctx.beginPath(); ctx.ellipse(cx, ground - 13 * s, 24 * s, 16 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2.5;
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath(); ctx.ellipse(cx + dx * s, ground - 13 * s, 5 * s, 15 * s, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
}

function drawPest(ctx, pest, r, now) {
  const x = r.x + r.w - 34 + Math.sin(now * 2 + pest.wobble) * 3;
  const y = r.y + 30;
  if (pest.kind === 'snail') {
    ctx.fillStyle = '#d9c27a';
    ctx.beginPath(); ctx.ellipse(x, y + 6, 13, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a4713a';
    ctx.beginPath(); ctx.arc(x - 3, y, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#6d4a2c';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x - 3, y, 5.5, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#d9c27a';
    ctx.beginPath(); ctx.moveTo(x + 9, y + 2); ctx.lineTo(x + 14, y - 6); ctx.stroke();
  } else {
    ctx.fillStyle = '#5f8f2e';
    for (const [dx, dy] of [[-9, 2], [0, -4], [9, 2], [-6, 8], [6, 8]]) {
      ctx.beginPath(); ctx.arc(x + dx, y + dy, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#3e5f1e';
    ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
  }
  text(ctx, 'PEST!', x, y - 18, 11, '#ffdf6b', 'center', 800);
}

function drawPanel(ctx, game) {
  ctx.fillStyle = 'rgba(38, 64, 32, 0.88)';
  roundRect(ctx, 8, 66, 198, 640, 12);
  ctx.fill();
  text(ctx, 'SEED SACK', 107, 76 + 2, 15, '#ffe9a8', 'center', 800);
  CROP_ORDER.forEach((type, k) => {
    const r = seedRowRect(k);
    const spec = CROPS[type];
    const selected = game.tool === 'seed' && game.seedType === type;
    ctx.fillStyle = selected ? 'rgba(255, 233, 168, 0.28)' : 'rgba(255,255,255,0.08)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (selected) { ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2; ctx.stroke(); }
    // A seed packet: a coloured pouch with the crop's mark.
    ctx.fillStyle = spec.hue;
    roundRect(ctx, r.x + 8, r.y + 8, 34, 36, 5);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(r.x + 25, r.y + 26, 7, 0, Math.PI * 2); ctx.fill();
    text(ctx, spec.name, r.x + 50, r.y + 17, 14, '#ffffff', 'left', 700);
    text(ctx, `${spec.growDays}d · ${spec.value}c`, r.x + 50, r.y + 36, 12, '#cfe8c0', 'left', 400);
    text(ctx, `×${game.seeds[type]}`, r.x + r.w - 10, r.y + 20, 16, '#ffe9a8', 'right', 800);
    text(ctx, `[${k + 1}]`, r.x + r.w - 10, r.y + 39, 11, '#9fc48d', 'right', 400);
  });
  for (const tool of ['water', 'harvest']) {
    const r = toolRect(tool);
    const active = game.tool === tool;
    ctx.fillStyle = active ? 'rgba(125, 200, 247, 0.3)' : 'rgba(255,255,255,0.08)';
    if (tool === 'harvest') ctx.fillStyle = active ? 'rgba(255, 190, 90, 0.32)' : 'rgba(255,255,255,0.08)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (active) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke(); }
    text(ctx, tool === 'water' ? '💧 Watering Can  [W]' : '🧤 Harvest Gloves  [H]', r.x + 12, r.y + 23, 14, '#ffffff', 'left', 700);
  }
  // Quota box.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  roundRect(ctx, 14, 438, 186, 74, 8);
  ctx.fill();
  text(ctx, `TODAY'S QUOTA`, 107, 454, 13, '#ffe9a8', 'center', 800);
  const q = game.quota();
  for (let i = 0; i < q; i += 1) {
    ctx.fillStyle = i < game.harvestedToday ? '#ffd94d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(107 + (i - (q - 1) / 2) * 20, 478, 7, 0, Math.PI * 2); ctx.fill();
  }
  text(ctx, `${game.harvestedToday} of ${q} blooms picked`, 107, 500, 12, '#eaf7e2', 'center', 400);
  // Harvest basket.
  text(ctx, 'HARVEST BASKET', 107, 534, 15, '#ffe9a8', 'center', 800);
  CROP_ORDER.forEach((type, k) => {
    const y = 556 + k * 24;
    ctx.fillStyle = CROPS[type].hue;
    ctx.beginPath(); ctx.arc(30, y, 6, 0, Math.PI * 2); ctx.fill();
    text(ctx, CROPS[type].short, 44, y, 13, '#ffffff', 'left', 400);
    text(ctx, `×${game.basket[type]}`, 192, y, 14, '#ffe9a8', 'right', 700);
  });
  text(ctx, `🪙 ${game.coins} coins earned`, 107, 668, 14, '#ffd94d', 'center', 700);
  text(ctx, `Best combo ×${Math.max(1, game.bestCombo)}`, 107, 690, 12, '#cfe8c0', 'center', 400);
}

function drawHud(ctx, game) {
  ctx.fillStyle = 'rgba(30, 48, 26, 0.9)';
  ctx.fillRect(0, 0, VIEW_W, 58);
  text(ctx, `SCORE ${String(game.score).padStart(6, '0')}`, 16, 30, 22, '#ffffff', 'left', 800);
  const season = seasonOf(game.day);
  const fair = FAIR_DAYS[game.day];
  text(ctx, `${season.name.toUpperCase()} · DAY ${game.day} OF ${SEASON_DAYS}`, VIEW_W / 2, 24, 20, '#ffe9a8', 'center', 800);
  text(ctx, fair ? `★ ${fair.label}: ${CROPS[fair.crop].short} pays double ★` : 'Tend the beds before dusk',
    VIEW_W / 2, 46, 13, '#cfe8c0', 'center', 400);
  for (let i = 0; i < 5; i += 1) {
    const x = VIEW_W - 30 - i * 34;
    ctx.fillStyle = i < game.energy ? '#ffd94d' : 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.arc(x, 29, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < game.energy ? '#e8a812' : 'rgba(255,255,255,0.1)';
    ctx.beginPath(); ctx.arc(x, 29, 6, 0, Math.PI * 2); ctx.fill();
  }
  text(ctx, 'SUN ENERGY', VIEW_W - 16, 52, 10, '#cfe8c0', 'right', 400);
}

function drawDaylight(ctx, game) {
  const x = BED_X;
  const w = BED_W * 4 + BED_GAP * 3;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  roundRect(ctx, x, 502, w, 10, 5);
  ctx.fill();
  const left = Math.max(0, game.dayClock / 40);
  ctx.fillStyle = mix('#e8873a', '#ffd94d', left);
  if (left > 0.01) { roundRect(ctx, x, 502, w * left, 10, 5); ctx.fill(); }
  text(ctx, 'DAYLIGHT', x + w + 8, 507, 11, '#eaf7e2', 'left', 700);
}

/** The season calendar: twelve day cells, seasons banded, today ringed. */
function drawCalendar(ctx, game) {
  const y = 548;
  const h = 84;
  ctx.fillStyle = 'rgba(30, 48, 26, 0.88)';
  roundRect(ctx, 8, y, VIEW_W - 16, h, 12);
  ctx.fill();
  text(ctx, 'SEASON CALENDAR', 20, y + 15, 12, '#ffe9a8', 'left', 800);
  const cellW = 96;
  const gap = 2;
  const x0 = 14;
  const cy = y + 26;
  const ch = 50;
  for (let d = 1; d <= SEASON_DAYS; d += 1) {
    const x = x0 + (d - 1) * (cellW + gap);
    const season = SEASONS[Math.floor((d - 1) / 3)];
    ctx.fillStyle = d < game.day ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.07)';
    roundRect(ctx, x, cy, cellW, ch, 6);
    ctx.fill();
    ctx.fillStyle = season.band;
    roundRect(ctx, x, cy, cellW, 10, 5);
    ctx.fill();
    if (d === game.day && game.phase !== 'over') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      roundRect(ctx, x, cy, cellW, ch, 6);
      ctx.stroke();
    }
    text(ctx, `${d}`, x + cellW / 2, cy + 24, 16, '#ffffff', 'center', 800);
    const fair = FAIR_DAYS[d];
    if (game.dayResults[d - 1] !== undefined) {
      text(ctx, game.dayResults[d - 1] ? '✓ quota' : '✗ missed', x + cellW / 2, cy + 41, 10,
        game.dayResults[d - 1] ? '#9fe870' : '#ff9d86', 'center', 700);
    } else if (fair) {
      text(ctx, `★ ${CROPS[fair.crop].short}`, x + cellW / 2, cy + 41, 10, '#ffd94d', 'center', 700);
    } else {
      text(ctx, season.name, x + cellW / 2, cy + 41, 10, '#cfe8c0', 'center', 400);
    }
  }
}

function drawFx(ctx, game) {
  for (const f of game.fx) {
    const k = f.t / f.life;
    if (f.kind === 'note') {
      text(ctx, f.text, f.x, f.y - k * 34, 17, f.colour, 'center', 800);
    } else {
      ctx.fillStyle = f.colour;
      ctx.globalAlpha = 1 - k;
      ctx.beginPath();
      ctx.arc(f.x + f.vx * f.t, f.y + f.vy * f.t + 190 * f.t * f.t, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

/** The tool in the hand, drawn at the mouse: can, seed packet or glove. */
function drawCursor(ctx, game, mouse, now) {
  const { x, y } = mouse;
  ctx.save();
  ctx.translate(x, y);
  if (game.tool === 'water') {
    const tilt = mouse.down ? 0.55 : 0.12;
    ctx.rotate(tilt);
    ctx.fillStyle = '#3f8fbf';
    roundRect(ctx, -6, -14, 34, 26, 6); ctx.fill();
    ctx.strokeStyle = '#2c6a91'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-6, -6); ctx.lineTo(-24, 4); ctx.stroke();
    ctx.fillStyle = '#2c6a91';
    ctx.beginPath(); ctx.arc(-26, 5, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2c6a91';
    ctx.beginPath(); ctx.arc(11, -16, 9, Math.PI, Math.PI * 2); ctx.stroke();
    if (mouse.down) {
      ctx.strokeStyle = 'rgba(125,200,247,0.85)';
      ctx.lineWidth = 2;
      for (const dx of [-30, -25, -20]) {
        ctx.beginPath(); ctx.moveTo(dx, 8); ctx.lineTo(dx - 4, 24 + Math.sin(now * 30 + dx) * 2); ctx.stroke();
      }
    }
  } else if (game.tool === 'seed') {
    const spec = CROPS[game.seedType];
    ctx.fillStyle = spec.hue;
    roundRect(ctx, -12, -16, 26, 32, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(1, 0, 6, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#e8a13a';
    roundRect(ctx, -8, -6, 20, 22, 8); ctx.fill();
    for (const dx of [-5, 1, 7]) { roundRect(ctx, dx - 2, -16, 5, 12, 2.5); ctx.fill(); }
    ctx.fillStyle = '#b97a24';
    ctx.fillRect(-8, 12, 20, 6);
  }
  ctx.restore();
}

function veil(ctx) {
  ctx.fillStyle = 'rgba(16, 30, 14, 0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawTitle(ctx, game, now) {
  veil(ctx);
  text(ctx, 'S U N P A T C H', VIEW_W / 2, 218 + Math.sin(now * 1.2) * 4, 84, '#ffe9a8', 'center', 800);
  text(ctx, 'a season in twelve days', VIEW_W / 2, 278, 26, '#ffffff', 'center', 400);
  text(ctx, 'Sow seeds from your sack · keep the soil wet · pick blooms before they wilt', VIEW_W / 2, 348, 19, '#eaf7e2', 'center', 400);
  text(ctx, 'Slow melons pay most, quick radishes save a hungry day — mind the calendar fairs', VIEW_W / 2, 380, 19, '#eaf7e2', 'center', 400);
  text(ctx, 'Shoo the pests, meet each day\'s quota, and guard your five suns', VIEW_W / 2, 412, 19, '#eaf7e2', 'center', 400);
  text(ctx, 'CLICK TO BEGIN THE SEASON', VIEW_W / 2, 486, 24, '#ffd94d', 'center', 800);
}

function drawDusk(ctx, game) {
  veil(ctx);
  const rep = game.duskReport || { met: false, bonus: 0, lost: 0 };
  roundRect(ctx, 380, 250, 440, 220, 16);
  ctx.fillStyle = 'rgba(24, 40, 20, 0.95)';
  ctx.fill();
  text(ctx, `DUSK · DAY ${game.day}`, VIEW_W / 2, 292, 28, '#ffe9a8', 'center', 800);
  if (rep.met) {
    text(ctx, `Quota met — ${game.harvestedToday} blooms picked`, VIEW_W / 2, 344, 19, '#9fe870', 'center', 700);
    text(ctx, `Market bonus: +${rep.bonus} coins`, VIEW_W / 2, 378, 17, '#ffffff', 'center', 400);
  } else {
    text(ctx, `Quota missed — ${game.harvestedToday} of ${game.quota()} blooms`, VIEW_W / 2, 344, 19, '#ff9d86', 'center', 700);
    text(ctx, 'A sun burns out in the night  −1', VIEW_W / 2, 378, 17, '#ffffff', 'center', 400);
  }
  text(ctx, 'The soil keeps its water overnight. Dawn comes…', VIEW_W / 2, 424, 15, '#cfe8c0', 'center', 400);
}

function drawOver(ctx, game) {
  veil(ctx);
  roundRect(ctx, 330, 168, 540, 400, 18);
  ctx.fillStyle = 'rgba(24, 40, 20, 0.96)';
  ctx.fill();
  text(ctx, game.seasonComplete ? 'THE SEASON IS COMPLETE' : 'THE GARDEN RESTS', VIEW_W / 2, 216, 32, '#ffe9a8', 'center', 800);
  text(ctx, 'FINAL SCORE', VIEW_W / 2, 268, 17, '#cfe8c0', 'center', 700);
  text(ctx, String(game.score).padStart(6, '0'), VIEW_W / 2, 312, 52, '#ffffff', 'center', 800);
  const rows = [
    ['Days tended', `${game.dayResults.length + (game.seasonComplete ? 1 : 0)} of ${SEASON_DAYS}`],
    ['Blooms harvested', `${game.harvestedTotal}`],
    ['Coins earned', `${game.coins}`],
    ['Best harvest combo', `×${Math.max(1, game.bestCombo)}`],
    ['Suns remaining', `${game.energy}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 366 + i * 30;
    text(ctx, label, 380, y, 17, '#eaf7e2', 'left', 400);
    text(ctx, value, 820, y, 17, '#ffe9a8', 'right', 700);
  });
  text(ctx, 'Click or press R to garden again', VIEW_W / 2, 538, 16, '#ffd94d', 'center', 700);
}
