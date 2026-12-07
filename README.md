# VOLT STRIKERS — 12 teams, 4 stadiums, 3 difficulties, 22-round league, 9 medals

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/kurakmisan/volt-strikers-soccer/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/kurakmisan/volt-strikers-soccer/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

A complete, original 2D soccer game, built for the [make.fun "Make the best soccer game" bounty](https://make.fun/bounty/best-soccer-game-20261207-1600). It runs offline in a desktop browser from static files — no network requests, no build step, no external assets.

## The game

You are the Volt Strikers, an original club in an original league. Pick your team from 12 clubs, your stadium from 4 arenas, and your difficulty from 3 AI levels — then play.

- **A complete soccer game**: a marked pitch with two goals, two 5-a-side teams, a ball that rises and spins, a scoreboard with a running 90-minute clock, and matches that end — full-time, then a penalty shootout when a cup tie or quick match is drawn.
- **Fun and depth**: passing that leads the receiver, charged shots, sprinting that drains stamina, pressing defenders who tackle, goalkeepers who dive at hard shots, and AI opponents on 3 difficulties (Rookie / Pro / Legend) that dribble, pass and shoot.
- **4 modes**: Quick Match, Penalty Shootout (5 kicks each), the Volt League (12 teams, 22 rounds, home and away, with a live table) and the Volt Cup (8-team knockout: quarter-final, semi-final, final).
- **60 named players**: every club has a 5-man squad with names, numbers and roles (GK, DEF, MID, FWD).
- **Feel**: a pass that travels, a shot that rises with a motion trail, a crowd that jumps when the ball crosses the line, a GOAL! banner with confetti, screen shake and a short slow-motion moment, and synthesized WebAudio sounds (kick, whistle, cheer) — no audio files.
- **Meta-progress**: 9 medals (First Goal, Hat-Trick Hero, Clean Sheet, Comeback King, League Champion, Cup Winner, Penalty King, Thunder Shot, Unbeaten Run), match records and top scorer, saved between sessions in localStorage.
- **Cause and effect, on screen**: live match stats (shots, passes, tackles, possession), a scorers list with long-range flags, and a full-time report with stats, medals and your league position.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static server). Click a mode on the title screen to kick off.

- **WASD / Arrow keys** — move the controlled player (gold ring; auto-switches to the receiver)
- **SPACE (hold and release)** — charge and shoot; the power bar shows while charging
- **X or click a teammate** — pass
- **SHIFT** — sprint (drains stamina)
- **P / ESC** — pause · **R** — restart · **Q** — quit to title · **M** — mute · **TAB** — toggle stats panels
- **Penalties** — move the mouse to aim inside the goal, click to shoot

## How to run the checks

```bash
PLAYWRIGHT_FROM=/path/to/node_modules node tools/playtest.mjs   # end-to-end: match, goal, full-time, shootout, league
PLAYWRIGHT_FROM=/path/to/node_modules node tools/take-shots.mjs  # 4 staged screenshots (1280x480 JPEG)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts             # hand-in: game/ + screenshots/ + dossier.json
```

## Files

- `game/index.html` + `game/src/` — the game: `config.js` (teams, stadiums, difficulties, medals), `state.js` (state, squads, records), `physics.js` (ball and player physics), `ai.js` (teammates, opponents, goalkeepers), `match.js` (match engine, shootout), `league.js` (22-round league, cup bracket), `render.js` (pitch, players, ball, crowd), `hud.js` (scoreboard, screens), `audio.js` (synthesized sound), `input.js` (keyboard and mouse), `shots.js` (staged screenshot poses), `main.js` (loop and wiring)
- `main.ts` — the hand-in program (Node 22, stdlib only)
- `vendor/makefun-game.ts` — the kit's library, unchanged
- `tools/` — `playtest.mjs` and `take-shots.mjs` (development only)
- `screenshots/` — 4 real renders of the game's own code
