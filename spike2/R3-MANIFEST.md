# Spike 2 Revision 3 — changed-file manifest

Branch `m6-spike-2`, based on Revision 2 `74c3bb5`. Everything is experimental; `main` is untouched.

## Implementation

| File | State | What it does |
| --- | --- | --- |
| `spike2/crownplan.js` | **new** | Pure, Node-testable crown contract: species clearance (`0.62 × bole + 0.12`, ±10 % species hash, headroom floor 1.05, cap = min(bole·0.95, height·0.75)), crown masses with a vertical-radius floor, far-form aggregate, `formSignature`, `canopyArea`. No descriptor is mutated. |
| `spike2/crowns.js` | modified | Crown geometry from the plan: 4–6 jittered lumps per mass at detail 1–2, one at detail 0; jitter now hashes the *vertex position* (non-indexed copies stay welded — R3's first capture had sky through the crowns); conifer tiers, palm fronds, broadleaf/shrub masses, twigs; fungi built from `kingdom === 'fungus'` (R2 built fungi with the plant builder); cap dome/rim. |
| `spike2/pop3d.js` | modified | `groveWarp` (deterministic grove organization inside each cell), `localOffset`, `crownAreaOf`, `densityReport`, and a **canopy-capacity** pass: per cell, individuals beyond a canopy budget move into that cell's residual stand, so the drawn forest fits its ground while `represented == authoritative` and `doubleCounted == 0` still hold. |
| `spike2/terrain.js` | modified | Four signatures (`geography`, `topology`, `surface`, `colour`), `signature`, `firstDivergence` with an ordered component list, `equivalenceContract`, `SURFACE_PROBES`, `interpolationReport` (p50/p95/p99/max by ring, terrain and latitude, with chord sag and intersection error separated), `WATER_GAP` 0.06 → 0.004, pole-stable `writeExact` in tangent-basis form, seabed colour fix. |
| `spike2/planet.js` | modified | Primary eye `EYE_GROUND` 0.55 → **0.95 u**, `METRES_PER_UNIT` 1.75 / `EYE_METRES` 1.6625 with documentation, `LAT_LIMIT` 90° (the 85° clamp removed), `heightOf` (square-root vertical mapping, documented), pole-stable heading transport. |
| `spike2/scene.js` | modified | Water drawn after opaque terrain (`renderOrder 3`, `depthWrite false`), `scene.background` = fog colour, shallow shelf/wet sand, new light rig, `spawnClearance` with crown reach (low crowns block, high crowns are passed under), `residentKeys`/`presentationSignature`/`canonicalPresentation`/`signatures`, bench additions (interpolation, density, per-level ms, component-wise `traversalRepeat`), bench snapshot fix (`focusGeo`/`layout`/`maxR`). |
| `spike2/index.html` | modified | R3 titles/labels; crownplan script; Grass = open herb-rich savanna (not the least-covered forest cell); Ridge restricted to warm, ice-free, inland high relief; Places jump nudges only when the eye is inside geometry (≤1.5 u); canopy row in the HUD; `canopy()` and `clearSpawn(minDist, maxRadius)` in the debug API. |
| `spike2/bench-results.json` | replaced | Page bench, Revision 3 (environment, terrain, population, geometry levels, overdraw, frames, density, traversal, `traversalRepeat` with `component: "none"`, memory). |

## Tests and measurements

| File | State | What it holds |
| --- | --- | --- |
| `tests/t_m6_spike2.js` | modified | **111 checks, 0 failed.** R2 regression suite, with three scale-relative expectations restated in cell-relative terms (ring chord bound, median interior error, vertex step) because the measured relief changed; the properties are unchanged. |
| `tests/t_m6_spike2_r3.js` | **new** | **110 checks, 0 failed.** Signatures and `firstDivergence` ordering, colour tolerance, interpolation distribution, pole traversal and clean polar discs, crown clearance, silhouette/family signatures, grove determinism, canopy accounting, density, coastal colour integrity (no NaN), waterline, water ordering, traversal repeatability. |
| `tests/t_m6_spike1.js` | unchanged | 202 checks, 0 failed (regression). |

## Captures (`spike2/renders/`)

All Revision 3 captures are 1440 × 900 unless stated, at seed 424242, and were taken with the recorded camera pose
(focus cell, longitude/latitude, eye height, heading) printed in the page's own HUD. See the report's §31 for the table.

| File | Shows |
| --- | --- |
| `r3-opening.png` | Opening pose (62, 23), lon −24.9°, lat 32.2°, eye 0.95 u |
| `r3-forest-095.png` | Forest interior at the primary height, heading 0° |
| `r3-forest-095-b.png` | Same place and height, heading 138° |
| `r3-forest-edge.png` | Forest edge (17, 28), −136.3°, 18.8° |
| `r3-grass.png` | Open savanna (137, 31), 163.7°, 11.3° |
| `r3-ridge.png` | Steppe ridge (18, 21), −133.3°, 36.6°, eye 1.35 u |
| `r3-distant.png` | Distant woodland from 2.2 u at the forest edge |
| `r3-fungal.png` | Fungal/mixed environment (51, 51), −51.5°, −38.5° |
| `r3-mixed.png` | Mixed ecosystem (62, 24), 1.2 u |
| `r3-coast-095.png`, `r3-coast-450.png` | Coast (72, 8), 1.3°, 68.8°, at 0.95 u and 4.0 u |
| `r3-highlat.png` | High-latitude tundra (40, 60), −78.8°, −61.1° |
| `r3-antimeridian.png` | Antimeridian and high latitude (0, 1), −178.8°, 86.3° |
| `r3-move-1..3.png` | Continuous walk, three frames with recorded coordinates |
| `r3-mobile.png`, `r3-mobile-dock.png`, `r3-mobile-after.png` | 390 × 844: dock closed, dock open, after a Places selection (dock closed) |
| `r3-coast-water.png`, `r3-coast-nowater.png` | The black-band diagnosis: the same pose with the water shown and hidden |
| `r1-forest-56/135.png`, `r2-forest-055/135/56.png`, `r2-coast.png` | Revision 1 and Revision 2 at comparable poses |

## Benchmarks

| File | State | What it holds |
| --- | --- | --- |
| `spike2/bench-results.json` | replaced | Page bench (cloud browser): terrain anchor/build distributions, population build, resident/drawn counts, per-level triangles, overdraw, frame intervals, density, traversal, `traversalRepeat`, memory |
| `spike2/bench-node.json` | unchanged | Revision 2 Node bench (storage kept for the record; storage architecture was not changed in R3) |

## Documentation

| File | State | What it holds |
| --- | --- | --- |
| `AI-COLLABORATION/reference/VISUAL-008-M6-SPIKE2-3D-LANDSCAPES.md` | appended | Revision 3: findings by track, the equivalence contract, interpolation tables, limitations, evidence table |
| `AI-COLLABORATION/reference/VISUAL-ACCEPTANCE-REGISTER.md` | appended | Spike 2 Revision 3 row: what it establishes and what remains unaccepted |
| `AI-COLLABORATION/reference/VISUAL-008-M6-SPIKE3-PROPOSAL.md` | appended | Revision 3 findings that change Spike 3's prerequisites (cell scale, vertical scale, fill rate) |
