# Starlight Cartographer

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/minaverse/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/minaverse/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Starlight Cartographer** — pilot the survey vessel *Meridian* across a living star system. Thrust with WASD or arrows — drift is real and fuel is not free — click a world to plot a course, fly close and press E to scan it. Chart all 6 sites, from the glass dunes of Aurelia to the strange signal of the Whisper, then dock at Hearthgate Station before the fuel or the mission clock runs out. The further out you fly, the richer the find — and the thinner the margin home.

## Screenshots

![Start](screenshots/1-start.jpg)
![Gameplay](screenshots/2-play.jpg)
![Ending](screenshots/3-end.jpg)

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. WASD / arrows thrust, click a world to plot a course, E scans when close, P pauses, M toggles sound.

## How it is built

Plain static files under `game/` — no build step, no network requests at runtime, no libraries. The world and its rules live in `game/src/world.js`; the tuning and the star system in `game/src/config.js`; the canvas painting in `game/src/render.js`; keyboard and mouse in `game/src/input.js`; WebAudio bleeps in `game/src/sound.js`; boot and the fixed-step loop in `game/src/main.js`; deterministic screenshot scenes in `game/src/shots.js`.

Deterministic screenshots: `?shot=start&seed=1`, `?shot=play&seed=1`, `?shot=end&seed=1`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=bluurina&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
