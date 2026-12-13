# Ambermere Ledger — one day of fishing

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/DeBu9/fishing-game-peer/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/DeBu9/fishing-game-peer/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

A complete, original fishing game for the make.fun bounty
“Make the best fishing game”, written from scratch in plain JavaScript
and canvas — no engine, no assets, no network, every sound synthesised.

## The game

One day on Lake Ambermere, 05:40 to 19:40. You fish from the dock into
three spots — the Reed Shallows, the Deep Channel and the Sunken Logs —
each with its own fish, its own cast sweet spot, and its own hours.
Dawn and dusk feed fast, midday they nap, and the rare ones keep their
own schedule: Ember Trout at first light, Moon Eels after dark gathers,
and Old Lanternfish only for a perfect cast into deep water at dusk.

Charge the cast and release in the gold to land in the parlour. Then
read the bobber: nibbles lie, the plunge is the moment. Strike, and the
fight is a tension bargain — hold to reel, ease off when the fish
leaps and surges, lean the rod against its run, and watch the line
strain toward the SNAP marker. Nine species from Glass Minnow to
Golden Koi, each drawn with its own colours and markings, every catch
counted in the ledger.

Sell the creel at the dockside shop and upgrade rod, line and bait
through three tiers each. Make the day worth 700 coins by dusk for an
S — the ledger closes with your counted fish, best catch, and grade.

## Controls

- Cast / hook / reel: hold and release Space, or the mouse button
- Choose spot: A/D or 1·2·3 (or click a spot ring)
- Lean against the run: A/D while fighting
- Catch log: L · Shop: B (S sells, 1·2·3 buys) · Pause: P
- Mute: M · New day: R · Start: Enter

## Play it

Serve `game/` with any static server and open `index.html`:

```sh
node serve.ts   # http://localhost:8080
```

## Layout

- `game/index.html` — the page
- `game/src/config.js` — spots, species, gear, the shape of the day
- `game/src/lake.js` — game state, the day's light, ambient life
- `game/src/angler.js` — charging the cast, reading the bobber, the fight
- `game/src/ledger.js` — catch records, selling, upgrades, grading
- `game/src/scene.js` — painting the lake, dock, angler, line and fish
- `game/src/panels.js` — HUD, meters, catch card, log, shop, settlement
- `game/src/input.js`, `game/src/audio.js`, `game/src/random.js` — keys and mouse, synth sound, seeded chance
- `game/src/shots.js` — the staged scenes the screenshots were taken from
- `main.ts` — hands the game in: copies `game/` and `screenshots/` out and writes the dossier
