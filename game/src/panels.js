// Everything the player reads: the top ledger bar (clock, catch count,
// coins, creel value), cast-power and tension meters, the catch card,
// and the full panels — title, catch log, shop, pause, day's settlement.
// Panels register their clickable buttons on game.buttons each frame.

import {
  GEAR, GOAL_COINS, RARITY_COLORS, RARITY_NAMES, SPOTS, W,
  clockLabel, dayPhaseName,
} from './config.js';
import { castQuality } from './angler.js';
import { creelValue, dayWorth, logRows, nextTier, speciesById } from './ledger.js';
import { drawFishShape, roundRect } from './scene.js';
import { clamp } from './random.js';

const INK = '#f4ead2';
const PANEL = 'rgba(24,30,44,0.92)';
const PANEL_EDGE = 'rgba(255,209,102,0.55)';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function button(game, ctx, id, x, y, w, h, label, { primary = false, disabled = false } = {}) {
  game.buttons.push({ id, x, y, w, h, disabled });
  ctx.fillStyle = disabled ? 'rgba(90,98,112,0.55)' : primary ? '#c47b2a' : 'rgba(58,72,96,0.95)';
  roundRect(ctx, x, y, w, h, 9);
  ctx.fill();
  ctx.strokeStyle = primary ? '#ffd166' : 'rgba(200,216,232,0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = disabled ? '#aab4c0' : '#fff6e0';
  ctx.font = '700 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
}

export function drawPanels(ctx, game) {
  game.buttons = [];
  if (game.phase !== 'title') drawHud(ctx, game);
  if (!game.overlay) {
    if (game.phase === 'idle') drawIdleHint(ctx, game);
    if (game.phase === 'charging') drawChargeMeter(ctx, game);
    if (game.phase === 'waiting') drawWaitHint(ctx, game);
    if (game.phase === 'fight' && game.fight) drawFightMeter(ctx, game);
    if (game.phase === 'caught' && game.lastCatch) drawCatchCard(ctx, game);
    if (game.message && game.t < game.messageUntil && game.phase !== 'title') drawMessage(ctx, game);
  }
  if (game.phase === 'title') drawTitle(ctx, game);
  if (game.overlay === 'log') drawLog(ctx, game);
  if (game.overlay === 'shop') drawShop(ctx, game);
  if (game.overlay === 'pause') drawPause(ctx, game);
  if (game.phase === 'end') drawEnd(ctx, game);
}

function drawHud(ctx, game) {
  ctx.fillStyle = 'rgba(18,24,38,0.82)';
  roundRect(ctx, 14, 12, W - 28, 58, 13);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.4)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.textBaseline = 'middle';
  // Clock + phase of day.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 27px Georgia, serif';
  ctx.fillText(clockLabel(game.minutes), 34, 42);
  ctx.fillStyle = INK;
  ctx.font = '600 15px Georgia, serif';
  ctx.fillText(dayPhaseName(game.minutes), 128, 42);
  // Day progress bar.
  const dayT = clamp((game.minutes - 340) / (1180 - 340), 0, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, 34, 60, 210, 5, 3);
  ctx.fill();
  ctx.fillStyle = '#ffb35c';
  roundRect(ctx, 34, 60, 210 * dayT, 5, 3);
  ctx.fill();

  // The counted catch, big and unmissable.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff6e0';
  ctx.font = '800 25px Georgia, serif';
  ctx.fillText(`Fish caught: ${game.log.length}`, 470, 42);
  ctx.font = '600 15px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.fillText(`in creel ${game.creel.length} · worth ${creelValue(game)}`, 470, 63);

  ctx.fillStyle = '#ffd166';
  ctx.font = '800 25px Georgia, serif';
  ctx.fillText(`${game.coins} coins`, 712, 42);
  ctx.font = '600 15px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.fillText(`day worth ${dayWorth(game)} / ${GOAL_COINS}`, 712, 63);

  button(game, ctx, 'open-log', 852, 22, 128, 40, 'Catch Log (L)');
  button(game, ctx, 'open-shop', 992, 22, 128, 40, 'Shop (B)', { primary: true });
  button(game, ctx, 'pause', 1132, 22, 116, 40, game.muted ? 'Muted (M)' : 'Pause (P)');
}

function drawMessage(ctx, game) {
  ctx.font = '700 19px Georgia, serif';
  const w = Math.min(880, ctx.measureText(game.message).width + 44);
  const x = (W - w) / 2;
  ctx.fillStyle = 'rgba(24,30,44,0.88)';
  roundRect(ctx, x, 82, w, 38, 19);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.45)';
  ctx.stroke();
  ctx.fillStyle = '#fff2d8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(game.message, W / 2, 102);
}

function drawIdleHint(ctx, game) {
  const s = SPOTS[game.spotIndex];
  panel(ctx, 330, 622, 820, 84);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 20px Georgia, serif';
  ctx.fillText(s.name, 356, 646);
  ctx.fillStyle = INK;
  ctx.font = '600 16px Georgia, serif';
  ctx.fillText(s.blurb, 356, 672);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff6e0';
  ctx.font = '700 17px Georgia, serif';
  ctx.fillText('Hold SPACE / mouse: charge cast', 1124, 646);
  ctx.fillStyle = INK;
  ctx.font = '600 15px Georgia, serif';
  ctx.fillText('A/D or 1·2·3: choose spot · L log · B shop', 1124, 672);
}

function drawChargeMeter(ctx, game) {
  const s = SPOTS[game.spotIndex];
  const x = 390;
  const y = 636;
  const w = 700;
  panel(ctx, x - 24, y - 42, w + 48, 96);
  ctx.fillStyle = INK;
  ctx.font = '700 16px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Cast power — release in the gold to land in ${s.name}`, x, y - 20);
  // Track with short / sweet / long zones.
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, y, w, 22, 8);
  ctx.fill();
  const pad = [0, 0.05, 0.1][game.gear.rod];
  const lo = Math.max(0, s.sweet[0] - pad);
  const hi = Math.min(1, s.sweet[1] + pad);
  ctx.fillStyle = '#ffd166';
  roundRect(ctx, x + lo * w, y, (hi - lo) * w, 22, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(120,70,10,0.9)';
  ctx.font = '800 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('SWEET SPOT', x + ((lo + hi) / 2) * w, y + 12);
  // Needle.
  const nx = x + game.charge * w;
  ctx.fillStyle = '#fff6e0';
  ctx.beginPath();
  ctx.moveTo(nx, y - 8);
  ctx.lineTo(nx - 8, y - 20);
  ctx.lineTo(nx + 8, y - 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(nx - 2, y - 4, 4, 30);
  const q = castQuality(game, game.charge);
  ctx.font = '800 17px Georgia, serif';
  ctx.fillStyle = q === 'perfect' ? '#ffd166' : '#c8d4dc';
  ctx.fillText(q === 'perfect' ? 'PERFECT — release!' : q === 'short' ? 'short…' : 'too long…', x + w / 2, y + 40);
}

function drawWaitHint(ctx, game) {
  const bite = game.bobber && game.bobber.state === 'bite';
  const nibble = game.bobber && game.bobber.state === 'nibble';
  panel(ctx, 430, 636, 640, 62);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (bite) {
    ctx.fillStyle = '#ffe14d';
    ctx.font = '900 26px Georgia, serif';
    ctx.fillText('IT PLUNGED — STRIKE! (Space / click)', 750, 668);
  } else {
    ctx.fillStyle = nibble ? '#ffd9a0' : INK;
    ctx.font = '700 19px Georgia, serif';
    ctx.fillText(nibble ? 'A nibble… hold your nerve. Wait for the plunge.' : 'Watch the bobber. Strike only when it plunges.', 750, 668);
  }
}

function drawFightMeter(ctx, game) {
  const f = game.fight;
  const x = 350;
  const y = 590;
  const w = 760;
  panel(ctx, x - 24, y - 16, w + 48, 126);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff6e0';
  ctx.font = '800 20px Georgia, serif';
  const runArrow = f.dir > 0 ? 'running right ▸' : '◂ running left';
  ctx.fillText(`${f.species.name} on the line — ${runArrow}`, x, y + 8);
  ctx.textAlign = 'right';
  ctx.font = '700 16px Georgia, serif';
  ctx.fillStyle = f.surge === 'surging' ? '#ff8a75' : f.surge === 'telegraph' ? '#ffe14d' : INK;
  ctx.fillText(
    f.surge === 'surging' ? 'SURGE — LET GO!' : f.surge === 'telegraph' ? 'It leaps — surge coming…' : 'Hold to reel · lean A/D against the run',
    x + w, y + 8,
  );
  // Tension bar with snap zone.
  const snapAt = [1.0, 1.18, 1.38][game.gear.line];
  const scale = 1.5;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, y + 28, w, 24, 8);
  ctx.fill();
  const tensionT = clamp(f.tension / scale, 0, 1);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd48a');
  grad.addColorStop(0.45, '#ffd166');
  grad.addColorStop(0.72, '#ff9a52');
  grad.addColorStop(1, '#ff5348');
  ctx.fillStyle = grad;
  if (tensionT > 0.01) {
    roundRect(ctx, x, y + 28, w * tensionT, 24, 8);
    ctx.fill();
  }
  // Snap marker.
  const snapX = x + (snapAt / scale) * w;
  ctx.fillStyle = '#fff';
  ctx.fillRect(snapX - 2, y + 22, 4, 36);
  ctx.font = '800 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('SNAP', snapX, y + 66);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText('LINE TENSION', x, y + 66);
  // Distance + stamina.
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, y + 78, w * 0.62, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#6fc3e7';
  roundRect(ctx, x, y + 78, w * 0.62 * clamp(1 - f.distance, 0, 1), 12, 6);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText('REELING IN', x, y + 84 + 14);
  const staminaT = clamp(f.stamina / f.staminaMax, 0, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x + w * 0.68, y + 78, w * 0.32, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#c99af0';
  roundRect(ctx, x + w * 0.68, y + 78, w * 0.32 * staminaT, 12, 6);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.fillText('FISH STAMINA', x + w * 0.68, y + 98);
}

function drawCatchCard(ctx, game) {
  const fish = game.lastCatch;
  const sp = speciesById(fish.speciesId);
  const x = 790;
  const y = 120;
  panel(ctx, x, y, 400, 196);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = RARITY_COLORS[fish.rarity];
  ctx.font = '800 15px Georgia, serif';
  ctx.fillText(`${RARITY_NAMES[fish.rarity].toUpperCase()} CATCH${fish.perfect ? ' · PERFECT CAST' : ''}`, x + 26, y + 30);
  ctx.fillStyle = '#fff6e0';
  ctx.font = '900 34px Georgia, serif';
  ctx.fillText(fish.name, x + 26, y + 66);
  ctx.save();
  ctx.translate(x + 200, y + 118);
  drawFishShape(ctx, sp, 190, game.t, 1);
  ctx.restore();
  ctx.fillStyle = INK;
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText(`${fish.kg.toFixed(2)} kg`, x + 26, y + 168);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 24px Georgia, serif';
  ctx.fillText(`worth ${fish.value} coins`, x + 374, y + 168);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText(`Catch #${game.log.length} counted in the ledger`, x + 200, y + 222 > 720 ? y + 190 : y + 222);
}

function drawTitle(ctx, game) {
  panel(ctx, 48, 44, 548, 452);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText('ONE DAY ON LAKE AMBERMERE · 05:40 — 19:40', 84, 82);
  ctx.fillStyle = '#fff6e0';
  ctx.font = '900 56px Georgia, serif';
  ctx.fillText('Ambermere Ledger', 82, 130);
  ctx.fillStyle = INK;
  ctx.font = '600 19px Georgia, serif';
  const lines = [
    'Cast into three spots, read the bobber, and strike',
    'only when it plunges. Reel against the tension,',
    'lean against the run, ease off when it surges —',
    'then sell the creel and upgrade rod, line and bait.',
    '',
    `Make the day worth ${GOAL_COINS} coins by dusk. Dawn and`,
    'dusk feed fast; rare fish keep their own hours.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 84, 182 + i * 27));
  button(game, ctx, 'start', 84, 392, 300, 54, 'Start fishing  (Enter)', { primary: true });
  ctx.textAlign = 'left';
  ctx.fillStyle = '#c8d4dc';
  ctx.font = '600 15px Georgia, serif';
  ctx.fillText('Space / mouse: cast · hook · reel      A/D: spot & lean', 84, 468);
  void game;
}

function drawLog(ctx, game) {
  ctx.fillStyle = 'rgba(10,14,24,0.55)';
  ctx.fillRect(0, 0, W, 720);
  panel(ctx, 300, 92, 680, 540);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 34px Georgia, serif';
  ctx.fillText('Catch Log', 344, 140);
  ctx.fillStyle = INK;
  ctx.font = '700 18px Georgia, serif';
  ctx.fillText(
    `${game.log.length} fish counted · ${game.log.reduce((s, f) => s + f.kg, 0).toFixed(1)} kg · creel worth ${creelValue(game)} coins`,
    344, 178,
  );
  const rows = logRows(game);
  if (!rows.length) {
    ctx.font = '600 19px Georgia, serif';
    ctx.fillText('No fish yet. The lake is patient; be patient back.', 344, 240);
  }
  rows.slice(0, 9).forEach((row, i) => {
    const y = 224 + i * 40;
    const sp = speciesById(row.speciesId);
    ctx.save();
    ctx.translate(392, y);
    drawFishShape(ctx, sp, 74, game.t, 1);
    ctx.restore();
    ctx.fillStyle = RARITY_COLORS[row.rarity];
    ctx.font = '800 19px Georgia, serif';
    ctx.fillText(row.name, 448, y);
    ctx.fillStyle = INK;
    ctx.font = '600 17px Georgia, serif';
    ctx.fillText(`× ${row.count}`, 700, y);
    ctx.fillText(`heaviest ${row.heaviest.toFixed(2)} kg`, 770, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd166';
    ctx.font = '800 18px Georgia, serif';
    ctx.fillText(`${row.value}`, 936, y);
    ctx.textAlign = 'left';
  });
  button(game, ctx, 'close-overlay', 500, 566, 280, 48, 'Back to the water (L)', { primary: true });
}

function drawShop(ctx, game) {
  ctx.fillStyle = 'rgba(10,14,24,0.55)';
  ctx.fillRect(0, 0, W, 720);
  panel(ctx, 240, 84, 800, 556);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 34px Georgia, serif';
  ctx.fillText('Dockside Shop', 284, 130);
  ctx.fillStyle = INK;
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText(`You hold ${game.coins} coins · creel: ${game.creel.length} fish worth ${creelValue(game)}`, 284, 168);
  button(game, ctx, 'sell', 700, 106, 296, 52, `Sell creel (+${creelValue(game)})  (S)`, {
    primary: true, disabled: !game.creel.length,
  });

  GEAR.forEach((track, i) => {
    ctx.textAlign = 'left';
    const y = 214 + i * 118;
    const tier = game.gear[track.id];
    const current = track.tiers[tier];
    const next = nextTier(game, track.id);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, 284, y, 712, 100, 12);
    ctx.fill();
    ctx.fillStyle = '#8fd49a';
    ctx.font = '800 15px Georgia, serif';
    ctx.fillText(`${track.label.toUpperCase()} · TIER ${tier + 1} OF 3`, 308, y + 24);
    ctx.fillStyle = '#fff6e0';
    ctx.font = '900 25px Georgia, serif';
    ctx.fillText(current.name, 308, y + 56);
    ctx.fillStyle = INK;
    ctx.font = '600 16px Georgia, serif';
    ctx.fillText(next ? `Next: ${next.name} — ${next.note}` : current.note, 308, y + 84);
    if (next) {
      button(game, ctx, `buy-${track.id}`, 748, y + 24, 224, 52, `Buy · ${next.cost} coins (${i + 1})`, {
        primary: game.coins >= next.cost, disabled: game.coins < next.cost,
      });
    } else {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd166';
      ctx.font = '800 18px Georgia, serif';
      ctx.fillText('★ FINEST ★', 860, y + 50);
      ctx.textAlign = 'left';
    }
  });
  button(game, ctx, 'close-overlay', 500, 578, 280, 46, 'Back to the water (B)');
}

function drawPause(ctx, game) {
  ctx.fillStyle = 'rgba(10,14,24,0.55)';
  ctx.fillRect(0, 0, W, 720);
  panel(ctx, 390, 190, 500, 330);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff6e0';
  ctx.font = '900 40px Georgia, serif';
  ctx.fillText('Paused', 640, 248);
  ctx.fillStyle = INK;
  ctx.font = '600 18px Georgia, serif';
  const lines = [
    'Hold Space / mouse — charge and release to cast',
    'Strike when the bobber plunges, not at nibbles',
    'Hold to reel · release to shed tension',
    'A/D — choose spot, lean against the run',
    'L catch log · B shop · M mute · R new day',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 300 + i * 30));
  button(game, ctx, 'close-overlay', 500, 452, 280, 48, 'Resume (P)', { primary: true });
  void game;
}

function drawEnd(ctx, game) {
  const s = game.endStats;
  if (!s) return;
  ctx.fillStyle = 'rgba(10,14,24,0.45)';
  ctx.fillRect(0, 0, W, 720);
  panel(ctx, 250, 74, 780, 566);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 17px Georgia, serif';
  ctx.fillText('DUSK ON AMBERMERE · THE DAY IS SETTLED', 300, 120);
  ctx.fillStyle = '#fff6e0';
  ctx.font = '900 46px Georgia, serif';
  ctx.fillText('The Ledger Closes', 298, 166);

  // Grade seal.
  ctx.fillStyle = '#c47b2a';
  ctx.beginPath();
  ctx.arc(908, 196, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#fff6e0';
  ctx.font = '900 72px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(s.grade.letter, 908, 200);
  ctx.font = '700 16px Georgia, serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(s.grade.title, 908, 282);
  ctx.textAlign = 'left';

  const rows = [
    ['Fish counted', `${s.caught}  (${s.totalKg.toFixed(1)} kg)`],
    ['Coins in hand', `${s.coins}`],
    ['Unsold creel value', `${s.creelValue}`],
    ['Casts made', `${s.casts}`],
    ['Escaped / lines snapped', `${s.escapes} / ${s.snaps}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 238 + i * 44;
    ctx.fillStyle = INK;
    ctx.font = '600 20px Georgia, serif';
    ctx.fillText(label, 300, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fff6e0';
    ctx.font = '800 22px Georgia, serif';
    ctx.fillText(value, 740, y);
    ctx.textAlign = 'left';
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.moveTo(300, y + 20);
    ctx.lineTo(740, y + 20);
    ctx.stroke();
  });

  if (s.best) {
    const sp = speciesById(s.best.speciesId);
    ctx.fillStyle = RARITY_COLORS[s.best.rarity];
    ctx.font = '800 17px Georgia, serif';
    ctx.fillText('BEST CATCH OF THE DAY', 300, 474);
    ctx.save();
    ctx.translate(392, 522);
    drawFishShape(ctx, sp, 150, game.t, 1);
    ctx.restore();
    ctx.fillStyle = '#fff6e0';
    ctx.font = '900 27px Georgia, serif';
    ctx.fillText(`${s.best.name}`, 500, 508);
    ctx.fillStyle = INK;
    ctx.font = '700 19px Georgia, serif';
    ctx.fillText(`${s.best.kg.toFixed(2)} kg · worth ${s.best.value} coins · ${clockLabel(s.best.atMinute)}`, 500, 542);
  }

  ctx.fillStyle = '#ffd166';
  ctx.font = '900 30px Georgia, serif';
  ctx.fillText(`Day worth: ${s.worth} / ${GOAL_COINS} coins`, 300, 592);
  button(game, ctx, 'restart', 760, 566, 220, 52, 'Fish tomorrow (R)', { primary: true });
}
