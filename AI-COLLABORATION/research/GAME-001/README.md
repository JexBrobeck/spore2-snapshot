# GAME-001 R1 — Thalassa field station

Isolated player-experience research; no game source, saves, simulation, or milestone gates modified. Thalassa, its geography, populations, lineages, events and settlement records are fictional hand-authored fixtures, not measurements from Spore2.

## Purpose

Explore the observer loop in MASTER-001 and PLAYER-001: discover → investigate → decide (including no action) → advance or revisit → remember. Reference design library: `m6-spike-2-5-scale` at `2132aedd48b6f162651566762a3f46c00802915e`, specifically `AI-COLLABORATION/reference/MASTER-001.md` and its indexed PLAYER-001 proposal. No design or implementation acceptance is implied. This experiment deliberately focuses on the first few minutes of observation rather than avatar control, building, intervention, or space travel.

## Run

Open `preview.html` in an ordinary browser. The HTML contains the complete JS, CSS, map and fixture; it needs no network access or external assets. If local file access is prohibited, a normal local static server may serve it, subject to the environment's policies. There is no storage permission request. Session notes disappear on refresh; export the journal JSON before leaving if desired. Journal import and game saves are not supported.

Rebuild and run tests from this directory (Node 22+):

```
node --check game001.mjs
node --check ui.js
node build-preview.mjs
node --test test-game001.mjs test-ui.mjs
```

`test-game001.mjs` exercises the pure reducer and observation model; `test-ui.mjs` executes the exact embedded script with a minimal mock DOM. Actual results are in `test-results.tap`: 25 model tests and four mock-DOM tests, 29 total, Node 22.16.0. The mock cannot establish CSS, accessibility, browser rendering, real download behavior or keyboard operation. `smoke.py` is an optional Python Playwright script for the 1280×850 and 390×844 viewports. It expects a server at http://127.0.0.1:8765/preview.html and local Chromium at `/usr/bin/chromium`; adapt paths for Windows. Both real browser attempts were stopped by `ERR_BLOCKED_BY_ADMINISTRATOR` at navigation (file and localhost). Preserve both logs. No screenshots or real browser passes were produced. On a normal environment with permission, serve the directory (`python -m http.server 8765 --bind 127.0.0.1`) and run `python smoke.py` with Playwright installed.

## Prototype decisions

- Five selectable sites, four discrete historical snapshots, nine fictional entities and six fictional chronicle events. The atlas is schematic; descent is a UI transition, not geometric or camera travel. The historical year selector displays existing snapshots; it does not rewind or advance a simulation.
- Plant, fungal and animal records explicitly describe representative lineages, not persistent individuals. Building and settlement records are fictional authoritative examples. Lineage ancestry is shown only when the descendant is available at the selected year. Historical notes persist while navigating earlier dates.
- A journal records observations once per entity and historical date, or once per event. Bookmark return restores exact world/date/site/focus. Export uses JSON schema 1 and a fictional world identifier. No import, durable save, cloud data, real world fingerprint or mutation API.
- Optional questions reward collecting evidence, not completing prescribed interventions. The prototype separates observations, hypotheses, and confidence text. It makes no causal or scientific claims about real worlds. Event buttons in the inspector record evidence directly and open Chronicle; this interaction choice needs user feedback.
- Focus is currently re-rendered on some controls. Full keyboard focus management, screen-reader testing, color/contrast review and responsive layout validation remain open. The map and site landscape are schematic SVG/CSS, not real terrain or biological geometry. No generated screenshots.

## First playtest (uncoached)

Ask a player to try the prototype for five minutes without being told where to click. Observe whether they understand atlas navigation, historical viewing, the distinction between a lineage and an individual, and whether evidence collection gives them a reason to revisit. Do not tell them the investigation solution first. See PLAYTEST.md for scripted verification and feedback questions. No user testing performed yet.

## Integration recommendation

Do not port the fixture or UI into production. If playtesting supports this loop, map each read-only interaction to existing authoritative world records and the Living Atlas/Why?/Story functions, preserving representation provenance. Keep journal and bookmarks separate from scientific records. Production history may be unavailable, lossy, or reconstructed; never fabricate missing snapshots or imply guaranteed individual persistence. Any save persistence or live controls require explicit reviewed contracts. No acceptance threshold changes.
