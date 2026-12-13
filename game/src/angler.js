// The angler's craft: charging the cast, reading the bobber, and the
// tension fight. Holding reels the fish in but strains the line;
// letting go sheds strain while the fish takes line back. Lean the rod
// against the fish's run (A/D) to steal its strength, and never reel
// through a surge — that is how lines snap.

import { ANGLER, BAIT_FX, LINE_FX, ROD_FX } from './config.js';
import { addRipple, say, splashParticles, spot } from './lake.js';
import { recordCatch, rollCatch, rollSpecies } from './ledger.js';
import { clamp, lerp, range } from './random.js';

// Rod tip position for the current pose; render and line physics agree.
export function rodTip(game) {
  const base = { x: ANGLER.x + 172, y: ANGLER.shoulderY - 132 };
  if (game.phase === 'charging') {
    return { x: base.x - game.charge * 74, y: base.y - game.charge * 58 };
  }
  if (game.phase === 'casting' && game.castAnim) {
    const t = game.castAnim.t;
    const swing = Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.5);
    return { x: lerp(base.x - 74, base.x + 96, swing), y: lerp(base.y - 58, base.y + 26, swing) };
  }
  if (game.phase === 'fight' && game.fight) {
    const f = game.fight;
    const bend = clamp(f.tension, 0, 1.3);
    return {
      x: base.x + 54 + f.lean * 46 - bend * 26,
      y: base.y + 8 + bend * 44,
    };
  }
  if (game.phase === 'waiting') return { x: base.x + 62, y: base.y + 34 };
  if (game.phase === 'caught') return { x: base.x + 30, y: base.y - 30 };
  return base;
}

export function startCharge(game) {
  game.phase = 'charging';
  game.charge = 0;
  game.chargeDir = 1;
  game.bobber = null;
}

export function updateCharge(game, dt, input) {
  const speed = ROD_FX[game.gear.rod].chargeSpeed;
  game.charge += game.chargeDir * speed * dt;
  if (game.charge >= 1) { game.charge = 1; game.chargeDir = -1; }
  if (game.charge <= 0) { game.charge = 0; game.chargeDir = 1; }
  if (input.actionReleased) releaseCast(game);
}

export function castQuality(game, power) {
  const s = spot(game);
  const pad = ROD_FX[game.gear.rod].sweetPad;
  const [lo, hi] = [s.sweet[0] - pad, s.sweet[1] + pad];
  if (power >= lo && power <= hi) return 'perfect';
  if (power < lo) return 'short';
  return 'long';
}

function releaseCast(game) {
  const s = spot(game);
  const power = game.charge;
  const quality = castQuality(game, power);
  // Landing spot: power maps across the water; the sweet band centres
  // on the spot, short falls near the dock, long overshoots past it.
  const sweetMid = (s.sweet[0] + s.sweet[1]) / 2;
  const offset = (power - sweetMid) * 560;
  const toX = clamp(s.x + offset + range(game.rng, -14, 14), 440, 1245);
  const toY = clamp(s.y + (power - sweetMid) * 90, 392, 664);
  const tip = rodTip(game);
  game.castAnim = {
    t: 0, fromX: tip.x, fromY: tip.y, toX, toY, power, quality,
  };
  game.phase = 'casting';
  game.casts += 1;
}

export function updateCasting(game, dt, sfx) {
  const anim = game.castAnim;
  anim.t += dt / 0.85;
  if (anim.t >= 1) {
    game.bobber = { x: anim.toX, y: anim.toY, dip: 0, state: 'rest' };
    addRipple(game, anim.toX, anim.toY, true);
    splashParticles(game, anim.toX, anim.toY, 10);
    sfx.plop();
    if (anim.quality === 'perfect') say(game, 'Perfect cast — right in the parlour.', 1.8);
    else if (anim.quality === 'short') say(game, 'Short cast. The shallows shrug.', 1.8);
    else say(game, 'Long cast, past the spot. Still fishable.', 1.8);
    beginWait(game, anim.quality);
    game.castAnim = null;
  }
}

export function bobberPos(game) {
  if (game.phase === 'casting' && game.castAnim) {
    const a = game.castAnim;
    const t = clamp(a.t, 0, 1);
    return {
      x: lerp(a.fromX, a.toX, t),
      y: lerp(a.fromY, a.toY, t) - Math.sin(t * Math.PI) * 190,
    };
  }
  if (game.bobber) return { x: game.bobber.x, y: game.bobber.y + game.bobber.dip };
  return null;
}

function beginWait(game, quality) {
  const s = spot(game);
  const bait = BAIT_FX[game.gear.bait];
  // Dawn and dusk feed fast; midday is a siesta.
  const hourHeat = (game.minutes < 600 || game.minutes > 1000) ? 0.68 : 1.18;
  const qualityScale = quality === 'perfect' ? 0.62 : 1.25;
  const biteAt = range(game.rng, 3.2, 7.5) * s.bite * bait.biteScale * hourHeat * qualityScale;
  const nibbles = [];
  const n = 1 + Math.floor(game.rng() * 3);
  for (let i = 0; i < n; i++) nibbles.push(biteAt * range(game.rng, 0.35, 0.88));
  nibbles.sort((a, b) => a - b);
  game.wait = { biteAt, nibbles, elapsed: 0, quality, biteWindow: bait.window, nibbleFlash: 0 };
  game.phase = 'waiting';
}

export function updateWaiting(game, dt, input, sfx) {
  const wait = game.wait;
  const bobber = game.bobber;
  wait.elapsed += dt;
  const sinceBite = wait.elapsed - wait.biteAt;

  if (sinceBite < 0) {
    bobber.state = 'rest';
    bobber.dip = Math.sin(game.t * 2.4) * 2.2;
    if (wait.nibbles.length && wait.elapsed >= wait.nibbles[0]) {
      wait.nibbles.shift();
      wait.nibbleFlash = 0.45;
      addRipple(game, bobber.x, bobber.y);
      sfx.nibble();
    }
    if (wait.nibbleFlash > 0) {
      wait.nibbleFlash -= dt;
      bobber.state = 'nibble';
      bobber.dip = 5 + Math.sin(game.t * 26) * 2;
    }
    if (input.actionPressed) {
      // Striking at a nibble usually scares the fish off the bait.
      if (game.rng() < 0.62) {
        say(game, 'Too eager — you struck at a nibble and scared it off.');
        sfx.escape();
        endCast(game);
      } else {
        say(game, 'Easy… that was only a nibble. Wait for the plunge.', 1.6);
        wait.biteAt += range(game.rng, 1.2, 2.4);
      }
    }
    return;
  }

  // The plunge: the bobber vanishes and the window opens.
  if (bobber.state !== 'bite') {
    bobber.state = 'bite';
    addRipple(game, bobber.x, bobber.y, true);
    splashParticles(game, bobber.x, bobber.y, 14);
    sfx.bite();
  }
  bobber.dip = 13 + Math.sin(game.t * 18) * 2.5;

  if (input.actionPressed) {
    startFight(game, sfx);
    return;
  }
  if (sinceBite > wait.biteWindow) {
    say(game, 'It spat the hook. The plunge is your moment — strike then.');
    sfx.escape();
    endCast(game);
  }
}

function startFight(game, sfx) {
  const s = spot(game);
  const perfect = game.wait.quality === 'perfect';
  const sp = rollSpecies(game, s.id, perfect);
  const fish = rollCatch(game, sp, perfect);
  game.fight = {
    species: sp,
    fish,
    perfect,
    distance: clamp((game.bobber.x - 430) / 760, 0.34, 1),
    tension: 0.32,
    stamina: sp.stamina,
    staminaMax: sp.stamina,
    dir: game.rng() < 0.5 ? -1 : 1,
    dirTimer: range(game.rng, 1.1, 2.2),
    surge: 'calm', // calm | telegraph | surging
    surgeTimer: range(game.rng, 1.6, 3.2),
    lean: 0,
    overStrain: 0,
    reelClickT: 0,
    leap: 0,
    x: game.bobber.x,
    y: game.bobber.y,
  };
  game.phase = 'fight';
  game.wait = null;
  say(game, `Hooked! Something ${sp.rarity >= 2 ? 'serious' : 'lively'} is on the line.`, 2);
  sfx.splash();
}

export function updateFight(game, dt, input, sfx) {
  const f = game.fight;
  const sp = f.species;
  const line = LINE_FX[game.gear.line];
  const rod = ROD_FX[game.gear.rod];
  const tired = 1 - f.stamina / f.staminaMax; // 0 fresh, 1 spent

  // The fish picks a run direction and occasionally surges; the surge
  // is telegraphed by a leap and a shout of spray before it hits.
  f.dirTimer -= dt;
  if (f.dirTimer <= 0) {
    f.dir = game.rng() < 0.5 ? -1 : 1;
    f.dirTimer = range(game.rng, 0.9, 2.1) * (1 + tired * 0.7);
  }
  f.surgeTimer -= dt;
  if (f.surge === 'calm' && f.surgeTimer <= 0) {
    f.surge = 'telegraph';
    f.surgeTimer = 0.62;
    f.leap = 1;
    splashParticles(game, f.x, f.y, 18);
    sfx.splash();
  } else if (f.surge === 'telegraph' && f.surgeTimer <= 0) {
    f.surge = 'surging';
    f.surgeTimer = range(game.rng, 0.7, 1.05);
  } else if (f.surge === 'surging' && f.surgeTimer <= 0) {
    f.surge = 'calm';
    f.surgeTimer = range(game.rng, 1.7, 3.4) * (1 + tired);
  }
  f.leap = Math.max(0, f.leap - dt * 1.6);

  // Lean: rod against the run steals strength; with the run, feeds it.
  const leanTarget = input.lean || clamp((input.pointer.x - 640) / 420, -1, 1) * (input.pointer.down ? 1 : 0);
  f.lean = lerp(f.lean, clamp(leanTarget, -1, 1), Math.min(1, dt * 9));
  const against = -f.lean * f.dir; // +1 leaning fully against the run
  const pull = sp.strength * (1 - tired * 0.55) * (f.surge === 'surging' ? 1.85 : 1) * (1 - against * 0.34);

  if (input.actionHeld) {
    // Reeling gains line, strains the line, and tires the fish — but
    // reeling into a surge is how hemp line becomes two hemp lines.
    const gain = rod.reel * (1.25 - clamp(f.tension, 0, 1.2) * 0.55) * (f.surge === 'surging' ? 0.35 : 1);
    f.distance -= gain * dt;
    f.tension += (0.34 + pull * 0.52) * dt;
    f.stamina -= dt * (0.16 + Math.max(0, against) * 0.14) * (f.surge === 'surging' ? 0.3 : 1);
    f.reelClickT -= dt;
    if (f.reelClickT <= 0) { sfx.reelClick(); f.reelClickT = 0.09; }
  } else {
    f.tension -= line.shed * dt;
    f.distance += pull * 0.085 * dt;
    f.stamina = Math.min(f.staminaMax, f.stamina + dt * 0.02);
  }
  f.tension = clamp(f.tension, 0, 1.6);
  f.stamina = Math.max(0, f.stamina);

  if (f.tension > line.snapAt) {
    f.overStrain += dt;
    if (f.overStrain > 0.38) {
      game.snaps += 1;
      say(game, `The line snapped! Ease off when the ${sp.name} surges.`);
      sfx.snap();
      splashParticles(game, f.x, f.y, 22);
      endCast(game);
      return;
    }
  } else {
    f.overStrain = Math.max(0, f.overStrain - dt * 2);
  }

  if (f.distance > 1.04) {
    game.escapes += 1;
    say(game, `The ${sp.name} took all your line and was gone.`);
    sfx.escape();
    endCast(game);
    return;
  }
  if (f.distance <= 0.015) {
    landFish(game, sfx);
    return;
  }

  // Where the fish shows: near the surface, thrashing toward its run.
  const s = spot(game);
  f.x = lerp(452, game.bobber.x, clamp(f.distance, 0, 1)) + f.dir * Math.sin(game.t * 3.1) * 16;
  f.y = lerp(600, s.y, clamp(f.distance, 0, 1)) + Math.sin(game.t * 5.3) * 5;
  if (game.rng() < dt * 7) addRipple(game, f.x, f.y);
}

function landFish(game, sfx) {
  const f = game.fight;
  recordCatch(game, f.fish);
  game.lastCatch = f.fish;
  game.caughtUntil = game.t + 2.6;
  game.phase = 'caught';
  splashParticles(game, 430, 585, 30, '#ffe9a8');
  addRipple(game, 430, 592, true);
  sfx.catchFanfare(f.fish.rarity);
  game.fight = null;
  game.bobber = null;
}

export function endCast(game) {
  game.phase = 'idle';
  game.bobber = null;
  game.wait = null;
  game.fight = null;
  game.castAnim = null;
}
