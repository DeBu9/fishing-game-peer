// The lake itself: game state, the day's light (dawn gold -> noon blue
// -> dusk violet), and the ambient life that keeps the water breathing —
// clouds, birds, drifting fish shadows, ripples, dusk fireflies.

import { DAY_START, SPOTS, START_COINS } from './config.js';
import { clamp, lerp, makeRng, range } from './random.js';

export function createGame(seed) {
  const rng = makeRng(seed);
  const game = {
    rng,
    seed,
    phase: 'title', // title | idle | charging | casting | waiting | fight | caught | end
    overlay: null, // null | 'log' | 'shop' | 'pause'
    t: 0,
    minutes: DAY_START,
    spotIndex: 1,
    coins: START_COINS,
    creel: [], // fish caught and not yet sold
    log: [], // every fish caught today, sold or not
    gear: { rod: 0, line: 0, bait: 0 },
    casts: 0,
    escapes: 0,
    snaps: 0,
    message: '',
    messageUntil: 0,
    charge: 0,
    chargeDir: 1,
    castAnim: null, // {t, fromX, fromY, toX, toY, power, perfect}
    bobber: null, // {x, y, dip, state: 'rest'|'nibble'|'bite'}
    wait: null, // {biteAt, nibbles:[times], elapsed, scared}
    fight: null, // see angler.js startFight
    lastCatch: null,
    caughtUntil: 0,
    endStats: null,
    ripples: [],
    particles: [],
    clouds: [],
    birds: [],
    shadows: [],
    fireflies: [],
    buttons: [], // clickable rects registered by panels each frame
    muted: false,
    shotMode: null,
  };
  for (let i = 0; i < 7; i++) {
    game.clouds.push({
      x: range(rng, -100, 1380), y: range(rng, 36, 190),
      s: range(rng, 0.45, 1.05), v: range(rng, 3, 9),
    });
  }
  for (let i = 0; i < 9; i++) {
    game.shadows.push({
      x: range(rng, 430, 1240), y: range(rng, 400, 680),
      dir: rng() < 0.5 ? -1 : 1, v: range(rng, 9, 26),
      len: range(rng, 34, 74), wob: range(rng, 0, 6.28),
    });
  }
  for (let i = 0; i < 26; i++) {
    game.fireflies.push({
      x: range(rng, 30, 1250), y: range(rng, 330, 640),
      ph: range(rng, 0, 6.28), v: range(rng, 4, 14),
    });
  }
  return game;
}

export function say(game, text, seconds = 2.6) {
  game.message = text;
  game.messageUntil = game.t + seconds;
}

export function spot(game) {
  return SPOTS[game.spotIndex];
}

// Sky/water palettes keyed by minute of day; lerped between stops.
const PALETTE_STOPS = [
  { m: 340, skyTop: '#2c3a63', skyMid: '#7d6a9e', skyLow: '#f2a65e', sun: '#ffd9a0', waterTop: '#4a5f8a', waterLow: '#22304f', hill: '#33415e', tree: '#22304a', glow: 0.9 },
  { m: 520, skyTop: '#4a7fb8', skyMid: '#8fb8d8', skyLow: '#f7d9a8', sun: '#fff0c4', waterTop: '#4d7fa8', waterLow: '#274a68', hill: '#4a6480', tree: '#2e4a3e', glow: 0.65 },
  { m: 780, skyTop: '#3d7ac2', skyMid: '#7db3dd', skyLow: '#cfe8f2', sun: '#fff7dd', waterTop: '#3f7cab', waterLow: '#1f4a6e', hill: '#55748c', tree: '#2f5a44', glow: 0.4 },
  { m: 1020, skyTop: '#4a6aa8', skyMid: '#93a8cc', skyLow: '#f4c98a', sun: '#ffe3ae', waterTop: '#46688f', waterLow: '#243d5c', hill: '#46597a', tree: '#2a4638', glow: 0.6 },
  { m: 1120, skyTop: '#353a6e', skyMid: '#8a5f8e', skyLow: '#f28a52', sun: '#ffb37a', waterTop: '#4c527e', waterLow: '#232544', hill: '#33355c', tree: '#1f2c3a', glow: 0.95 },
  { m: 1180, skyTop: '#1d2447', skyMid: '#4a4370', skyLow: '#c96a5e', sun: '#ff9d6e', waterTop: '#333a63', waterLow: '#161c38', hill: '#252b4a', tree: '#16222e', glow: 0.8 },
];

function hexLerp(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = pa.map((v, i) => Math.round(lerp(v, pb[i], t)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function paletteAt(minutes) {
  const stops = PALETTE_STOPS;
  let i = 0;
  while (i < stops.length - 2 && minutes > stops[i + 1].m) i++;
  const a = stops[i];
  const b = stops[i + 1];
  const t = clamp((minutes - a.m) / (b.m - a.m), 0, 1);
  const out = { glow: lerp(a.glow, b.glow, t) };
  for (const key of ['skyTop', 'skyMid', 'skyLow', 'sun', 'waterTop', 'waterLow', 'hill', 'tree']) {
    out[key] = hexLerp(a[key], b[key], t);
  }
  // Sun arcs east (left) to west (right), peaking near midday.
  const dayT = clamp((minutes - 340) / (1180 - 340), 0, 1);
  out.sunX = lerp(560, 1150, dayT);
  out.sunY = 292 - Math.sin(dayT * Math.PI) * 215;
  out.dayT = dayT;
  out.dusk = clamp((minutes - 1040) / 140, 0, 1);
  return out;
}

export function addRipple(game, x, y, big = false) {
  game.ripples.push({ x, y, r: big ? 8 : 4, max: big ? 64 : 34, a: 0.55 });
  if (game.ripples.length > 60) game.ripples.shift();
}

export function splashParticles(game, x, y, n = 16, color = '#dff2fb') {
  for (let i = 0; i < n; i++) {
    game.particles.push({
      x, y,
      vx: range(game.rng, -70, 70), vy: range(game.rng, -190, -40),
      life: range(game.rng, 0.35, 0.8), age: 0, color,
      r: range(game.rng, 1.4, 3.4),
    });
  }
}

export function updateAmbient(game, dt) {
  for (const cloud of game.clouds) {
    cloud.x += cloud.v * dt;
    if (cloud.x > 1450) cloud.x = -220;
  }
  // Occasional bird flock crossing the sky.
  if (game.rng() < dt * 0.05 && game.minutes < 1080) {
    const y = range(game.rng, 70, 200);
    for (let i = 0; i < 5; i++) {
      game.birds.push({ x: -40 - i * 34, y: y + Math.abs(i - 2) * 13, v: range(game.rng, 52, 66), ph: range(game.rng, 0, 6) });
    }
  }
  for (const bird of game.birds) bird.x += bird.v * dt;
  game.birds = game.birds.filter((b) => b.x < 1360);

  for (const s of game.shadows) {
    s.x += s.dir * s.v * dt;
    s.wob += dt * 2.2;
    if (s.x < 410) { s.x = 410; s.dir = 1; }
    if (s.x > 1255) { s.x = 1255; s.dir = -1; }
  }
  // A shadow occasionally rises and rings the surface.
  if (game.rng() < dt * 0.5 && game.shadows.length) {
    const s = game.shadows[Math.floor(game.rng() * game.shadows.length)];
    addRipple(game, s.x, s.y);
  }
  for (const r of game.ripples) {
    r.r += dt * 46;
    r.a = 0.55 * Math.max(0, 1 - r.r / r.max);
  }
  game.ripples = game.ripples.filter((r) => r.r < r.max);

  for (const p of game.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 620 * dt;
  }
  game.particles = game.particles.filter((p) => p.age < p.life);

  for (const f of game.fireflies) {
    f.ph += dt * 1.7;
    f.x += Math.sin(f.ph * 0.7) * f.v * dt;
    f.y += Math.cos(f.ph * 0.9) * f.v * 0.5 * dt;
  }
}
