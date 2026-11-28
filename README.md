# Gobble or Gone! — Pippa Outruns Thanksgiving

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/dftaufiq/gobble-or-gone/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/dftaufiq/gobble-or-gone/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

A top-down stealth escape game for the make.fun **turkey-run-game-01** bounty
("Make the best turkey escape game").

Thanksgiving is coming — and Pippa the turkey is **not** the main course.
Gobble **3 golden corn** in every room to open the exit gate, slip past
**Hank** and **Cleo** (two farmers with patrol → suspicious → chase → search
brains and visible vision cones) and **Biscuit** the hound (who hears you
run and barks the farmers onto your tail), hide in hay bales and flour
sacks, throw a loud **gobble** to lure the hunters the wrong way, dodge a
rolling pumpkin, the glowing **oven** and the swinging **carving knife** —
and burst out of the farmhouse gate.

## The game

- **3 rooms, growing danger:** Golden Farmyard → The Old Barn → Farmhouse Kitchen
- **Hunter AI:** PATROL → SUSPICIOUS (?) → CHASE (!) → SEARCH last-seen → PATROL,
  with detection meters and noise: running is loud, sneaking is silent
- **Hide & disguise:** hay/flour hiding spots (E) and a straw-hat disguise pickup
- **10 named feats:** GHOST GOBBLER, NEAR MISS, HAY FEVER x3, GOBBLE BAIT,
  HAT TRICK, FEATHER STORM, CORN ROYALTY, UNSINGED, SPEED GOBBLER, FIRST CORN
- **Full HUD:** score, corn, timer, distance, lives, ESCAPE PLAN checklist,
  HUNTER WATCH with live states, NOISE meter, FEATS board and a farm minimap
- **Sound:** all WebAudio-synthesised — gobbles, barks, alarms, fanfares
- **Screens:** title menu, caught and escaped end screens with full run
  stats and one-key restart

## Controls

| Keys | Action |
| --- | --- |
| WASD / arrow keys | Run |
| SHIFT | Sneak (quiet, slower, harder to spot) |
| SPACE | Gobble — a loud lure that pulls hunters to the spot |
| E | Hide / leave a hay bale or flour sack |
| M | Mute · R — restart the run |

## Play it

The game is plain static files — serve the `game/` folder with any static
server and open `index.html` in desktop Chrome. No network, no build step.

## Layout

- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `game/index.html` — page shell and canvas
- `game/src/config.js` — layout, the three rooms, the feat list
- `game/src/actors.js` — Pippa, the hunters, vision cones, the chase brain
- `game/src/render.js` — every drawing: rooms, characters, panel, screens
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — the WebAudio synth
- `game/src/main.js` — game state, the loop, pickups, hazards, feats
- `screenshots/` — the maker's screenshots of the game itself

## License

MIT — see `LICENSE`.
