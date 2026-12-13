// Ambermere Ledger — boot, the frame loop, and routing input to the
// phase machine. The day clock runs while you fish and rests while you
// read the log or haggle in the shop.

import { DAY_END, DAY_SECONDS, DAY_START, H, SPOTS, W } from './config.js';
import { Sfx } from './audio.js';
import { Input } from './input.js';
import { createGame, say, updateAmbient } from './lake.js';
import {
  endCast, startCharge, updateCasting, updateCharge, updateFight, updateWaiting,
} from './angler.js';
import { buyGear, dayWorth, sellCreel, settleDay } from './ledger.js';
import { drawScene } from './scene.js';
import { drawPanels } from './panels.js';
import { stageShot } from './shots.js';
import { clamp } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const view = { scale: 1, ox: 0, oy: 0 };
const input = new Input(canvas, view);
const sfx = new Sfx();

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 1;
let game = createGame(seed);
const shot = params.get('shot');
if (shot) stageShot(game, shot);

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  view.scale = Math.min(canvas.width / W, canvas.height / H);
  view.ox = (canvas.width - W * view.scale) / 2;
  view.oy = (canvas.height - H * view.scale) / 2;
}
window.addEventListener('resize', resize);
resize();

function newDay() {
  game = createGame(seed + Math.floor(Math.random() * 100000));
  game.phase = 'idle';
  say(game, 'First light on Ambermere. Choose a spot and cast.', 3.4);
}

function startDay() {
  game.phase = 'idle';
  game.bobber = null;
  say(game, 'First light on Ambermere. Hold Space to charge your cast.', 3.4);
  sfx.wake();
}

function handleButton(id) {
  if (id === 'start') startDay();
  else if (id === 'restart') newDay();
  else if (id === 'open-log') game.overlay = 'log';
  else if (id === 'open-shop') game.overlay = 'shop';
  else if (id === 'pause') game.overlay = game.overlay === 'pause' ? null : 'pause';
  else if (id === 'close-overlay') game.overlay = null;
  else if (id === 'sell') sellCreel(game, sfx);
  else if (id.startsWith('buy-')) buyGear(game, id.slice(4), sfx);
}

function routeClick() {
  if (!input.pointer.pressed) return;
  // Buttons are registered during drawing; hit-test last frame's set.
  for (const b of game.buttons) {
    if (b.disabled) continue;
    const p = input.pointer;
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      handleButton(b.id);
      return true;
    }
  }
  return false;
}

function update(dt) {
  game.t += dt;
  updateAmbient(game, dt);
  if (input.anyGesture) sfx.wake();

  if (input.wasPressed('KeyM')) {
    game.muted = sfx.toggleMute();
    say(game, game.muted ? 'Sound off. Just the water.' : 'Sound on.', 1.4);
  }

  const clickedButton = routeClick();

  if (game.phase === 'title') {
    if (input.wasPressed('Enter', 'Space') && !clickedButton) startDay();
    return;
  }
  if (game.phase === 'end') {
    if (input.wasPressed('KeyR', 'Enter')) newDay();
    return;
  }

  // Overlays freeze the clock: reading and haggling are free.
  if (input.wasPressed('KeyL')) game.overlay = game.overlay === 'log' ? null : 'log';
  if (input.wasPressed('KeyB')) game.overlay = game.overlay === 'shop' ? null : 'shop';
  if (input.wasPressed('KeyP', 'Escape')) game.overlay = game.overlay === 'pause' ? null : 'pause';
  if (game.overlay) {
    if (game.overlay === 'shop') {
      if (input.wasPressed('KeyS')) sellCreel(game, sfx);
      if (input.wasPressed('Digit1')) buyGear(game, 'rod', sfx);
      if (input.wasPressed('Digit2')) buyGear(game, 'line', sfx);
      if (input.wasPressed('Digit3')) buyGear(game, 'bait', sfx);
    }
    return;
  }
  if (input.wasPressed('KeyR')) {
    newDay();
    return;
  }

  // The day clock.
  const fishing = ['idle', 'charging', 'casting', 'waiting', 'fight', 'caught'].includes(game.phase);
  if (fishing) {
    game.minutes += dt * ((DAY_END - DAY_START) / DAY_SECONDS);
    if (game.minutes >= DAY_END && game.phase !== 'fight' && game.phase !== 'caught') {
      game.minutes = DAY_END;
      settleDay(game);
      game.phase = 'end';
      sfx.duskBell();
      return;
    }
  }

  switch (game.phase) {
    case 'idle': {
      if (input.wasPressed('KeyA', 'ArrowLeft')) game.spotIndex = clamp(game.spotIndex - 1, 0, SPOTS.length - 1);
      if (input.wasPressed('KeyD', 'ArrowRight')) game.spotIndex = clamp(game.spotIndex + 1, 0, SPOTS.length - 1);
      if (input.wasPressed('Digit1')) game.spotIndex = 0;
      if (input.wasPressed('Digit2')) game.spotIndex = 1;
      if (input.wasPressed('Digit3')) game.spotIndex = 2;
      // Clicking a spot ring chooses it; holding anywhere else charges.
      if (input.pointer.pressed && !clickedButton) {
        const hit = SPOTS.findIndex((s) => Math.abs(input.pointer.x - s.x) < 95 && Math.abs(input.pointer.y - s.y) < 42);
        if (hit >= 0 && hit !== game.spotIndex) {
          game.spotIndex = hit;
          say(game, `${SPOTS[hit].name}. ${SPOTS[hit].blurb}`, 2.2);
          break;
        }
      }
      if (input.actionPressed && !clickedButton) startCharge(game);
      break;
    }
    case 'charging':
      updateCharge(game, dt, input);
      if (game.phase === 'casting') sfx.castWhoosh();
      break;
    case 'casting':
      updateCasting(game, dt, sfx);
      break;
    case 'waiting':
      if (!clickedButton) updateWaiting(game, dt, input, sfx);
      break;
    case 'fight':
      updateFight(game, dt, input, sfx);
      break;
    case 'caught':
      if (game.t >= game.caughtUntil || input.actionPressed) {
        game.phase = 'idle';
        if (game.minutes >= DAY_END) {
          settleDay(game);
          game.phase = 'end';
          sfx.duskBell();
        }
      }
      break;
    default:
      break;
  }
  void endCast;
}

let lastStatus = '';
function announce() {
  const text = game.phase === 'title'
    ? 'Ambermere Ledger. Press Enter to start fishing.'
    : `Fish caught ${game.log.length}. Day worth ${dayWorth(game)} coins.`;
  if (text !== lastStatus) {
    status.textContent = text;
    lastStatus = text;
  }
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (!game.shotMode) update(dt);
  else {
    // Staged scenes hold their pose; only the water keeps breathing.
    game.t += dt;
    updateAmbient(game, dt);
    if (game.phase === 'fight' && game.fight) game.fight.leap = 0.72;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#101623';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
  drawScene(ctx, game);
  drawPanels(ctx, game);
  announce();
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small handle for the maker's headless playtests: read the state,
// never reach in and move the fish.
window.__ambermere = {
  state: () => ({
    phase: game.phase,
    overlay: game.overlay,
    minutes: Math.round(game.minutes),
    spotIndex: game.spotIndex,
    coins: game.coins,
    caught: game.log.length,
    creel: game.creel.length,
    casts: game.casts,
    charge: Math.round(game.charge * 100) / 100,
    bobberState: game.bobber ? game.bobber.state : null,
    fight: game.fight
      ? {
        distance: Math.round(game.fight.distance * 100) / 100,
        tension: Math.round(game.fight.tension * 100) / 100,
        surge: game.fight.surge,
        dir: game.fight.dir,
        species: game.fight.species.name,
      }
      : null,
    worth: dayWorth(game),
  }),
};
