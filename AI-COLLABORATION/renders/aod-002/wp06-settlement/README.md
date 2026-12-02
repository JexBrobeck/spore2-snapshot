# AOD-002 WP-06 — persistent settlement geometry and resource budgeting

Source: `spike2/procedural/settlement.js`, `spike2/procedural/budget.js`.
Test: `tests/t_aod_settlement.js` (`node tests/t_aod_settlement.js` → **29 passed, 0 failed**).
No browser was used; this package is source-level by design. Browser verification is **pending** and belongs in the
AOD-002 browser queue, not in this evidence.

## What the modules do

`settlement.js` builds a settlement from its canonical geography once and grows it additively:

| call | result |
| --- | --- |
| `settlementId(site)` | `stl-…` derived only from quantised lon/lat and planet radius — no seed, population, session or camera |
| `layout(seed, site)` | buildings, streets, walls and fields for `site.population` |
| `growth(layout, population)` | the same layout with more buildings appended; existing ids and coordinates are untouched |
| `geometry(layout)` | `Float32Array` positions/colours plus triangle and part counts |

Placement refuses water (centre and all four footprint corners), refuses ground steeper than 0.35 rise/run, and keeps a
street segment only when its graded slope is within 0.15. Blocks are enumerated in an outward spiral and slots inside a
block in a fixed order, so the candidate sequence never depends on the current population: a larger settlement takes
*more of the same sequence* rather than a new one. Buildings carry their own footprint, storeys, roof form (gable, hip,
flat), use (house, workshop, hall, temple) and base height.

`budget.js` is the shared admission contract for generated content: `request`, `release`, `touch`, `report`, with hard
per-category and total caps, deterministic eviction (oldest logical tick first, ascending id as tie-break) and deferral
separate from rejection. It reads no clock — time is a caller-supplied tick — so identical ticks reproduce the identical
admitted set.

## Measured (Node 24, this machine, single run — a reading, not a benchmark)

| measurement | value |
| --- | --- |
| 2,000-building town, layout | 6 ms |
| 2,000-building town, geometry | 18 ms |
| town triangles | 31,432 |
| town position + colour bytes | 2,263,104 |
| 200-building village, geometry | 3,762 triangles |
| streets kept / refused (village site) | 323 / 19 |
| growth 120 → 1,400 population | 20 → 233 buildings, all 20 original ids and coordinates preserved |
| 40 one-unit requests, 5-unit cap, reversed order | identical admitted set `x035…x039` both ways |
| 300 mixed requests, caps 100/80, total 150 | flora 75, fauna 75, total 150, never exceeded |

## What is verified, and what is not

Verified by the test: determinism of layout, streets, fields and geometry bytes; no building on water; slope limit;
graded street limit; additive growth with stable ids; unique ids; a 2,000-building town inside the stated time; cap
enforcement; order-independent eviction; deferral admitted on release; oversize/duplicate rejection; settlement identity
independent of population, seed and unknown session fields.

Not verified, stated plainly: nothing here has been drawn — no mesh has been uploaded, no material applied, no LOD or
collision built, and the module is not yet called from `spike2/live/main.js`. The terrain sampler in the test is
synthetic (rolling ground, a lake, one steep hill), not the planet's recorded field. Budget throughput under a real
flora/fauna request stream is untested, and the budget's fairness between categories sharing a total cap is unexamined.
