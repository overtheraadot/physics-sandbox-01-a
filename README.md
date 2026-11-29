[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/overtheraadot/physics-sandbox-01-a/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/overtheraadot/physics-sandbox-01-a/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

# Truss & Tower — a physics sandbox

Build beam-and-joint structures (trusses, towers, bridges) from the build
toolbar, then test them: drop heavy weights, swing the wrecking ball, blow
gusts of wind, and watch joints strain — green to amber to red — until the
structure holds or collapses. Three hold-the-load challenges give free play
a goal: bridge the gap, touch the sky line, and survive the wrecking ball.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit
http://localhost:8080). No build step, no network requests, no libraries.

- **1 / 2 / 3** — wood beam, steel beam, rope. Drag between two joints to span.
- **4** — drop a heavy weight. **5** — drag the wrecking ball and let go.
- **6** — wind gust. **7** — erase a beam or joint.
- **Space** — pause. **C** — clear. **R** — reset.

The physics is a hand-written verlet simulation: particles joined by distance
constraints, breakable joints, ball-on-beam collision, wind and debris.

## Layout

- `game/index.html` — the page
- `game/src/config.js` — constants and materials
- `game/src/random.js` — seeded random for deterministic scenes
- `game/src/physics.js` — verlet particles, beams, weights, wrecking ball, wind
- `game/src/structures.js` — trusses, bridges, towers, challenges
- `game/src/toolbar.js` — tools, toolbar and top-bar layout
- `game/src/render.js` — canvas drawing: sky, ground, beams, stress, HUD
- `game/src/input.js` — mouse and keyboard
- `game/src/shots.js` — staged screenshot scenes
- `game/src/main.js` — boot, game loop, shot mode
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json`

## Screenshots

`shots.json` lists the four staged scenes, taken with headless Chrome from
the game itself:

1. `1-cover.jpg` — a tower mid-collapse under a falling weight
2. `2-standing.jpg` — a bridge holding a weight, beams glowing under load
3. `3-wreck.jpg` — the wrecking ball smashing into a tower
4. `4-build.jpg` — build mode, half-finished truss with the next beam mid-drag

Entry for the make.fun competition
[best-physics-sandbox-game-20261129-0300](https://make.fun/c/best-physics-sandbox-game-20261129-0300).
