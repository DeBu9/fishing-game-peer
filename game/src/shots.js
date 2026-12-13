// Staged scenes for the screenshots (?shot=start|play|end&seed=1).
// Each one is the real game in a real state — dawn title with a line
// already in the water, a mid-fight fish on the line with the catch
// counted, and the dusk settlement with the ledger open — so the
// pictures show exactly what playing shows.

import { SPOTS } from './config.js';
import { addRipple, say } from './lake.js';
import { recordCatch, settleDay, speciesById } from './ledger.js';

function seedCreel(game, catches) {
  for (const [speciesId, kg, value, atMinute, spotIndex, perfect] of catches) {
    const sp = speciesById(speciesId);
    recordCatch(game, {
      speciesId, name: sp.name, rarity: sp.rarity, kg, value, atMinute, spotIndex, perfect,
    });
  }
}

export function stageShot(game, name) {
  game.shotMode = name;
  if (name === 'start') {
    // First light, title up, but the lake already alive: a line out to
    // the Deep Channel and a fish ringing the surface beside the bobber.
    game.phase = 'title';
    game.minutes = 438; // 07:18, sun up over the channel
    game.spotIndex = 1;
    game.bobber = { x: SPOTS[1].x, y: SPOTS[1].y, dip: 0, state: 'rest' };
    addRipple(game, SPOTS[1].x + 54, SPOTS[1].y + 6, true);
    addRipple(game, SPOTS[1].x - 70, SPOTS[1].y + 14);
    game.shadows[0].x = SPOTS[1].x + 120;
    game.shadows[0].y = SPOTS[1].y + 34;
    game.shadows[0].len = 92;
    game.shadows[0].dir = -1;
  } else if (name === 'play') {
    // Golden afternoon, seven fish already counted, and an Ember Trout
    // leaping on the line with the tension needle in the amber.
    game.phase = 'fight';
    game.minutes = 1005; // 16:45
    game.spotIndex = 2;
    game.coins = 186;
    game.gear = { rod: 1, line: 1, bait: 1 };
    game.casts = 11;
    seedCreel(game, [
      ['perch', 0.82, 31, 402, 0, true],
      ['perch', 0.64, 24, 438, 0, false],
      ['roach', 1.05, 46, 512, 0, false],
      ['carp', 2.9, 128, 688, 1, true],
      ['minnow', 0.21, 6, 742, 0, false],
      ['trout', 1.6, 132, 905, 2, true],
      ['roach', 0.9, 40, 968, 2, false],
    ]);
    const sp = speciesById('trout');
    game.bobber = { x: SPOTS[2].x, y: SPOTS[2].y, dip: 12, state: 'bite' };
    game.fight = {
      species: sp,
      fish: { speciesId: 'trout', name: sp.name, rarity: sp.rarity, kg: 2.05, value: 170, atMinute: 1005, spotIndex: 2, perfect: true },
      perfect: true,
      distance: 0.52,
      tension: 0.78,
      stamina: 0.62,
      staminaMax: sp.stamina,
      dir: 1,
      dirTimer: 99,
      surge: 'telegraph',
      surgeTimer: 99,
      lean: -0.7,
      overStrain: 0,
      reelClickT: 0,
      leap: 0.72,
      x: 858,
      y: 522,
    };
    say(game, 'Hooked! Something serious is on the line.', 999);
  } else if (name === 'end') {
    // Dusk settlement: the ledger closes over a full creel, a Golden
    // Koi as best catch, and a day that cleared the goal.
    game.phase = 'end';
    game.minutes = 1172; // 19:32
    game.spotIndex = 1;
    game.coins = 236;
    game.gear = { rod: 1, line: 2, bait: 1 };
    game.casts = 17;
    game.escapes = 2;
    game.snaps = 1;
    seedCreel(game, [
      ['perch', 0.95, 36, 398, 0, true],
      ['perch', 0.71, 27, 431, 0, false],
      ['trout', 1.85, 153, 486, 2, true],
      ['roach', 1.12, 49, 574, 0, false],
      ['carp', 3.4, 150, 702, 1, false],
      ['catfish', 4.6, 244, 861, 1, true],
      ['roach', 0.88, 39, 934, 2, false],
      ['eel', 1.9, 150, 1048, 2, false],
      ['koi', 2.4, 330, 1115, 1, true],
    ]);
    // Most of the creel was sold through the day; two fish remain.
    game.creel = game.log.slice(-2);
    settleDay(game);
  }
  return game;
}
