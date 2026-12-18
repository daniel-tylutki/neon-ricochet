# Neon Ricochet

A browser twin-stick shooter where shots bounce off walls. It has two modes: an open world (a 3x3 grid of zones plus the Null Sector sticking out above the top middle, with five boss lairs) and an arena (endless waves, a boss every tenth wave (`BOSS_EVERY` in enemies.js)). See README.md for the controls.

## Working across machines

This repo is worked on from two computers. Claude's conversations and memory do not sync between them; this file and NOTES.md do.

- At the start of a session: `git pull`, then read NOTES.md and `git log` since the last entry there.
- Every commit updates NOTES.md in the same commit: add what changed under today's date (newest entry first), and keep "In progress" and "Next" current. Keep it short; one line is enough for a small change.
- Push after committing, so the other machine can pull it.

## How the code is laid out

- Plain HTML, CSS and JavaScript. No build step, no bundler, no npm, no modules.
- Everything the game serves is in `site/`. GitHub Pages publishes that folder on every push to `main` (`.github/workflows/pages.yml`) at https://daniel-tylutki.github.io/neon-ricochet/. Netlify (`netlify.toml`, neonricochet1.netlify.app) also deploys on push, but its deploys use plan credits and pause when they run out.
- `site/index.html` loads `site/js/*.js` as classic `<script>` tags, in a fixed order. They all share one global scope: a file can only use what earlier files defined at load time. A new file needs its own `<script>` tag in the right place; `main.js` stays last.
- Roughly by file:
  - `core.js`: constants, helpers, colours, wall layouts. `state.js`: shared game state.
  - `world.js`, `world-mode.js`: open world mode. `arena-mode.js`: arena mode. The global `mode` says which is loaded.
  - `player.js`, `bullets.js`, `enemies.js`, `bosses.js`, `pathfind.js`, `collision.js`, `upgrades.js`: gameplay.
  - `update.js`, `flow.js`, `input.js`: per-frame logic, game flow, input.
  - `draw.js`, `render.js`, `effects.js`, `minimap.js`, `hud.js`, `canvas.js`, `audio.js`: output.
  - `main.js`: the main loop. Loaded last.

## Conventions

- Avoid allocating new arrays or objects every frame; use the in-place `prune` helper from `core.js` to remove items from lists.
- Respect `reduce` (prefers-reduced-motion) for screen shake and flashes.
- Two-space indent, single quotes, semicolons, matching the existing files.

## Testing

There are no automated tests. Open `site/index.html` in a browser and play both modes; check the browser console for errors.
