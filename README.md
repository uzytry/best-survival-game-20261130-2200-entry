# Embervale — Survive the Long Night

[![best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/uzytry/best-survival-game-20261130-2200-entry/rank.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/uzytry/best-survival-game-20261130-2200-entry/reward.svg)](https://make.fun/c/best-survival-game-20261130-2200)

A complete, original survival game that runs offline in a desktop browser
from static files. You are the last lantern-keeper of Embervale, a valley
where the sun sets fast and the ash wolves hunt by night.

## How to play

Serve `game/` with any static server and open `game/index.html`, or just open
the folder with `node serve.ts` if present — no build step, no network.

- **WASD / arrows** — move
- **Mouse** — aim, **Click / Space / E** — swing the axe (chop, mine, pick, fight)
- **1** — build a campfire (5 wood + 3 stone): light, warmth, wolves keep away
- **2** — craft a torch (2 wood + 1 fiber): wider lantern glow
- **3** — cook a meal at a campfire (3 berries + 1 meat): +45 hunger
- **Q** — eat (meal, then berries, then raw meat)
- **C** — crafting panel, **R** — restart after the vale claims you

## The loop

Gather wood, stone, fiber and berries by day. Hunger drains constantly and
starving hurts, so eat. When dusk falls, build or reach a campfire: its light
holds the wolves back and slowly heals you. Wolves chase by scent and bite;
three axe swings drive one off, and it drops raw meat — cook it, and the hunt
feeds you instead. Each dawn you survive starts a harder day, with more wolves.

## What's inside

- `game/index.html` — the page, canvas only
- `game/src/config.js` — all tuning numbers in one place
- `game/src/world.js` — seeded world generation (trees, rocks, bushes, pond)
- `game/src/player.js` — movement, hunger, health, inventory, crafting
- `game/src/enemies.js` — ash-wolf AI: wander, chase, flee at dawn
- `game/src/render.js` — canvas drawing, day/night light, HUD
- `game/src/audio.js` — synthesized WebAudio sounds, no audio files
- `game/src/input.js` — keyboard + mouse
- `game/src/shots.js` — deterministic screenshot staging (`?shot=cover|gather|night|build`)
- `main.ts` — the make.fun hand-in program (copies `game/` + `screenshots/`,
  writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's library, unchanged

## Screenshots

Four real renders of the game's own code (headless Chromium): dusk cover,
morning gathering, deep night by the campfire, and the crafting panel.

## License

MIT — see [LICENSE](LICENSE).
