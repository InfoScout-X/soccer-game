[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/InfoScout-X/soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/InfoScout-X/soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Striker's Cup


A tiny original 5-a-side arcade soccer game, built for the make.fun
"Make the best soccer game" bounty. No libraries, no network requests, no
external assets — one canvas, plain ES modules, and WebAudio synth sounds.


## How to play


Open `game/index.html` from any static server (or run `node serve.ts` and
open http://localhost:8080).


- **Move**: WASD / arrow keys — you control the ringed Azure player;
  control switches to the Azure outfield player nearest the ball.
- **Pass**: X, or click anywhere on the pitch to pass toward that spot.
- **Shoot**: C or Space — shots rise off the grass.
- **Tackle**: Z — a short lunge that knocks the ball loose.
- **Sprint**: hold Shift — drains stamina, which refills when you ease off.
- **Pause**: P or Esc. **Mute**: M. **Start / restart**: Enter or click.


## The match


Azure FC vs Crimson FC, two minutes on the clock, 5-a-side with a
goalkeeper each. Teammates hold a formation and offer for passes;
opponents press the carrier, cover, and shoot when they get close;
goalkeepers guard their line and rush out for loose balls. Score more
than Crimson before the final whistle — the full-time screen shows shots,
passes, tackles and possession.


## Files


- `game/index.html` — the page; `game/src/` one job per file:
  `config` (tuning), `random` (seeded RNG), `input` (keyboard + mouse),
  `audio` (synth sounds), `teams` (formations), `physics` (the ball),
  `ai` (teammates, opponents, goalkeepers), `world` (the match),
  `render` (all drawing), `shots` (screenshot staging), `main` (boot + loop).
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `screenshots/` — 1-start (title), 2-play (mid-match), 3-goal
  (celebration), 4-end (full time), each a real render of the game's own
  code, staged with `?shot=…&seed=1`.


## Screenshots


Staged with the game's own `?shot=` scenes (`shots.json` lists them):
title screen, a live attack at 1–0 with 1:23 left, the GOAL! celebration
with confetti, and the full-time screen at 2–1.

