# WP-08 — contextual HUD model and additional tile streaming (AOD-002)

Node-only implementation. No browser was used to build or measure this; the live page does not yet consume either
module, so **browser verification is pending** and queued, not claimed.

## Files

- `spike2/procedural/tilestream.js` — deterministic, DOM-free frame planner for more terrain tiles than the current
  single ring: canonical keys on an equal-angle grid, view-cone priority, per-frame build/evict/resident budgets,
  hysteresis, antimeridian wrapping and clamped poles.
- `spike2/procedural/hud.js` — serialisable contextual UI model: focus inspector, compass, three-slot prompt bar,
  notice queue expiring in ticks, and unit-aware formatters. Pure `update(model, event)`, no HTML strings.
- `tests/t_aod_tilestream.js` — 16 checks, `node:assert`, exit 1 on failure.
- `AI-COLLABORATION/renders/aod-002/wp08-ui-stream/node-test.txt` — transcript of the run below.

## Verification actually performed

`node --check` on all three files: clean. `node tests/t_aod_tilestream.js`: **16 passed, 0 failed**, exit 0.

| Check | What it establishes |
| --- | --- |
| A, B | +180° and −180° are one identity; the last column flags `wraps` and ends exactly at +180°; zonal width shrinks with latitude while meridional height is constant (16.000 km vs 4.141 km centre width at 75°) |
| C | reversed resident ordering gives an identical plan, including deferred ordering |
| D | no tile is rebuilt while resident, no duplicate in a plan, across a 40-frame walk |
| E | camera tile resident from frame one and never evicted, across a 60-frame diagonal walk |
| F | build ≤ 4, evict ≤ 2, resident ≤ 50 on every frame of a 60-frame walk |
| G | 200-frame shuttle across a boundary at 800 m separation: **0 evictions**, no tile built twice |
| H | deferred work drains in ≤ `ceil(wanted/5)+2` frames, no duplicates survive |
| I | raising `maxBuild` admits exactly the previously deferred tiles, in the same order |
| J | at 89.99999° the plan has no duplicates, keeps the pole row, camera tile resident |
| K | 12 frames straddling the antimeridian: every built tile distinct |
| L–P | notices expire at the tick, not early or late; ticks cannot run backwards; prompt bar caps at 3 by priority; unit round-trips; focus object identity preserved when the target is unchanged; snapshot is JSON-safe and detached |

Planner readings at `tileSize` 2000 m, view 3000 m, `maxBuild` 40:

| Latitude | Built | Candidates enumerated | Deferred |
| --- | --- | --- | --- |
| 0° | 7 | 62 | 0 |
| 45° | 9 | 76 | 0 |
| 75° | 27 | 118 | 0 |
| 89.9° | 40 (budget) | 14,123 | 4,008 |

Antimeridian at 4000 m view: 11 built, 2 of them flagged `wraps`.

## Contract and limits

- Grid identity is equal-angle, so near a pole a tile is narrow in metres. `widthMAtCentre` reports the truth;
  the planner never applies equatorial width to a high-latitude row.
- Candidate enumeration is bounded by the view disc and capped at 60,000 tiles; a tile size too fine for a view
  distance throws rather than stalling. At 89.9° this shows up as 14,123 candidates — correct, but a pole visit is
  the expensive case and needs a coarser tile size or a real spatial index.
- At the pole the budget is the binding constraint: 40 built of 14,123 candidates, 4,008 deferred beyond the budget.
  Coverage there is deliberately not claimed as complete in one frame.
- `hud.js` has no DOM renderer yet, so nothing about its appearance, layout or reading order is verified.

## Not verified

Live renderer integration, frame time, feel of the 400 m hysteresis band in play, and every visual property of the
HUD. All queued for browser verification.
