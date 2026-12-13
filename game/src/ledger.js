// The ledger: what was caught, what it is worth, selling the creel, and
// buying better gear. The day's score is coins in hand plus the creel's
// unsold value — the shop just turns fish into spending power.

import { GEAR, SPECIES, gradeFor } from './config.js';
import { range, weightedPick } from './random.js';
import { say } from './lake.js';

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id);
}

// Which fish takes the bait: spot haunts, feeding hours, cast accuracy
// and bait quality all bend the weights. A perfect cast in the sweet
// spot is how the rare ones find you.
export function rollSpecies(game, spotId, perfect) {
  const rareBoost = [1, 1.5, 2.4][game.gear.bait];
  const rows = SPECIES.map((sp) => {
    let w = sp.haunts[spotId] || 0;
    const [from, to] = sp.hours;
    if (game.minutes < from || game.minutes > to) w *= 0.22;
    if (sp.rarity >= 2) w *= rareBoost * (perfect ? 1.9 : 1);
    if (sp.rarity >= 4 && !perfect) w *= 0.35; // the old one wants a perfect cast
    return { sp, weight: w };
  });
  return weightedPick(game.rng, rows).sp;
}

export function rollCatch(game, sp, perfect) {
  const sizeT = Math.pow(game.rng(), 0.72); // skew toward smaller fish
  const kg = sp.kg[0] + (sp.kg[1] - sp.kg[0]) * sizeT * (perfect ? 1.08 : 1);
  const value = Math.max(2, Math.round(kg * sp.perKg * (1 + sp.rarity * 0.16)));
  return {
    speciesId: sp.id,
    name: sp.name,
    rarity: sp.rarity,
    kg: Math.round(kg * 100) / 100,
    value,
    atMinute: Math.floor(game.minutes),
    spotId: game.spotIndex,
    perfect: !!perfect,
  };
}

export function creelValue(game) {
  return game.creel.reduce((sum, f) => sum + f.value, 0);
}

export function dayWorth(game) {
  return game.coins + creelValue(game);
}

export function bestCatch(game) {
  let best = null;
  for (const f of game.log) if (!best || f.value > best.value) best = f;
  return best;
}

export function recordCatch(game, fish) {
  game.creel.push(fish);
  game.log.push(fish);
}

export function sellCreel(game, sfx) {
  const value = creelValue(game);
  if (!game.creel.length) {
    say(game, 'The creel is empty — nothing to sell yet.');
    sfx.denied();
    return 0;
  }
  game.coins += value;
  const n = game.creel.length;
  game.creel = [];
  say(game, `Sold ${n} fish for ${value} coins. The ledger smiles.`);
  sfx.coin();
  return value;
}

export function nextTier(game, trackId) {
  const track = GEAR.find((g) => g.id === trackId);
  const tier = game.gear[trackId];
  return tier >= track.tiers.length - 1 ? null : track.tiers[tier + 1];
}

export function buyGear(game, trackId, sfx) {
  const next = nextTier(game, trackId);
  if (!next) {
    say(game, 'Already the finest the shop stocks.');
    sfx.denied();
    return false;
  }
  if (game.coins < next.cost) {
    say(game, `${next.name} costs ${next.cost} — you hold ${game.coins}. Sell some fish first.`);
    sfx.denied();
    return false;
  }
  game.coins -= next.cost;
  game.gear[trackId] += 1;
  say(game, `Bought the ${next.name}. ${next.note}`);
  sfx.buy();
  return true;
}

// Grouped log rows for the ledger panel: species, count, heaviest, value.
export function logRows(game) {
  const bySpecies = new Map();
  for (const f of game.log) {
    const row = bySpecies.get(f.speciesId) || {
      speciesId: f.speciesId, name: f.name, rarity: f.rarity, count: 0, heaviest: 0, value: 0,
    };
    row.count += 1;
    row.heaviest = Math.max(row.heaviest, f.kg);
    row.value += f.value;
    bySpecies.set(f.speciesId, row);
  }
  return [...bySpecies.values()].sort((a, b) => b.value - a.value);
}

export function settleDay(game) {
  const worth = dayWorth(game);
  const grade = gradeFor(worth);
  game.endStats = {
    worth,
    coins: game.coins,
    creelValue: creelValue(game),
    caught: game.log.length,
    totalKg: Math.round(game.log.reduce((s, f) => s + f.kg, 0) * 10) / 10,
    best: bestCatch(game),
    casts: game.casts,
    escapes: game.escapes,
    snaps: game.snaps,
    grade,
  };
  return game.endStats;
}
