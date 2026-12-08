[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/rohmanaskng69/best-soccer-game-20261207/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/rohmanaskng69/best-soccer-game-20261207/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Lantern Cup

A night soccer final for make.fun's [best-soccer-game-20261207-1600](https://make.fun/bounty/best-soccer-game-20261207-1600) bounty. Ember Foxes against Frost Wolves, 5-a-side under the floodlights at Harbour Stadium. You are #9 Ash, the Foxes striker — three minutes on the clock, most goals wins the cup.

The whole match is painted in code on a canvas: a striped pitch, two goals with nets, a crowd that jumps when the ball crosses the line, floodlight glare, and a ball you can always find by its trail. No images, no network, no libraries — just layered shapes and Web Audio whistles, thumps and cheers.

## The match

1. **Kick off.** Press Enter (or click) and the Foxes start from the centre spot.
2. **Build the move.** Dribble with the ball at your feet, sprint past a marker with Shift (watch the stamina bar — it drains while you sprint), pass with X to the teammate with the most space, and shoot with Space. Aim high or low with the arrow keys as you shoot; click anywhere to shoot at that spot instead.
3. **Mind the other end.** The Wolves press, pass and shoot too, and their keeper dives. Win the ball back with a tackle — get close and the ball pops loose.
4. **Win the cup.** Goals, corners, goal kicks and throw-ins all happen. At 0:00 the whistle goes three times and the full-time screen shows the result, the shots and the passes. Press R to play again.

## How to play

- **WASD / arrow keys** — run. The ball stays at your feet while you dribble.
- **Shift** — sprint. Drains stamina; ease off and it comes back.
- **Space** — shoot at the Wolves' goal (hold Up/Down to aim for a corner).
- **X** — pass to the best-placed teammate.
- **Click** — shoot toward that spot.
- **Enter** — kick off. **R** — play again after full-time.

The scoreboard at the top shows both teams, the score and the clock. The stamina bar sits bottom-left, the controls bottom-right.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` directly in a browser (the game is plain static files; it works from `file://` too).

To stage a screenshot, add a query: `game/index.html?shot=strike&seed=20261208` (shots: `strike`, `hud`, `night`, `goal`). Each shot paints the same frame twice and sets `window.__shotReady` for a screenshot tool.

To build the entry dossier locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Design

The source is split into files with one job each, loaded in order as classic scripts (so the game runs from `file://` as well as over HTTP):

- `game/src/config.js` — every tuning number, colour and layout rect; the two original teams, the formation, the match length.
- `game/src/random.js` — a seeded RNG (mulberry32), so the same seed replays the same match and the same screenshots.
- `game/src/world.js` — the stadium that never changes: the night sky, the floodlight towers and the seeded crowd.
- `game/src/state.js` — the match's rules: dribbling, tackling, passing and shooting, goalkeeper saves, throw-ins, corners, goal kicks, the clock and full-time.
- `game/src/art.js` — the painting: stands and crowd, the striped pitch and its lines, goals with nets, players and the ball.
- `game/src/render.js` — a frame: the stadium, the match, the scoreboard, the stamina bar and the title, goal and full-time banners.
- `game/src/input.js` — keyboard and mouse: held keys plus one-shot shoot, pass, click, start and restart.
- `game/src/audio.js` — synthesized sound: whistles, kick thumps, saves, goal cheers. No audio files.
- `game/src/shots.js` — the four staged moments, reached through the game's own rules.
- `game/src/main.js` — boot, the fixed-step loop, `?shot` handling and `window.__GAME__`.

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library. `vendor/makefun-game.ts` is the kit's file, unchanged.

## Screenshots

1. `1-strike.jpg` (101,748 bytes) — #9 Ash has just shot; the ball flies at the top corner, the keeper dives.
2. `2-hud.jpg` (101,047 bytes) — midfield, 1-0 up: scoreboard, clock and sprint bar in use.
3. `3-night.jpg` (100,730 bytes) — a corner at night: floodlights, crowd, Harbour Stadium.
4. `4-goal.jpg` (66,533 bytes) — GOAL! Confetti over the Wolves' goal, the crowd on its feet, 2-1.

All four are real renders of this build (1280×720, staged with `?shot=…&seed=20261208`), each under the 256 KiB cap.

## Verified

- **Headless play-test** (`playtest.mjs` in the work dir, kept out of the repo): a scripted player plays a whole match — title → kick-off → playing → goal → kick-off → full-time at 1-1, with goals in both nets, throw-ins, corners and goal kicks all firing. Same seed replays the identical match (byte-identical fingerprint).
- **Live browser play-test**: opened from `file://` in headless Chrome, Enter kicks off, the clock runs, running, shooting, sprinting and passing all work, zero console errors.
- **Determinism**: the capture script run twice with the same seed produces byte-identical screenshots.
- **Dossier**: `MAKEFUN_OUTPUT_DIR=out node main.ts` exits 0 and writes a 554,884-byte `dossier.json` (cap 1.5 MiB).
