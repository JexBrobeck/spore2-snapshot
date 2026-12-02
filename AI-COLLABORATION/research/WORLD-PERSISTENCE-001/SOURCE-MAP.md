# Source map — read-only review

Canonical main confirmed `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Primary inspection target `15906d9d6eabf4a82be04e2616980b7f793bd9ab`. GitHub connector source inspection only; no real game fixture loaded. Branch `m6-rep-01-stable-anchors` confirmed `c3dabc9172a9cb0662c2fded9e6e669fe8f93c98`.

| Source at primary inspection target | Existing authority / gap |
|---|---|
| `buildings.js` 706–803 | `st.homes` records contain style version, occupancy, decay, dates; creation appends records without permanent site IDs/coordinates; reuse, renovation and owner updates occur in model. |
| `buildings.js` 882–919 | Town ruin summarized with cell, count, materials, date and cause; resettlement generates footing records, not per-site continuity. |
| `town.js` 19–144 | Seeded illustration layout depends on canvas dimensions, house count, road count, terrain and features; not canonical geographic placement. |
| `folk.js` 54–65 | Ordinary citizen generated from settlement, year and crowd index. |
| `lives.js` 37–73 | Followed lives saved, with private stream; deliberately noncausal toward demographic simulation. |
| `persons.js` 258 onward | Model-tracked cast has person sequence IDs and decision influence. |
| `wealth.js` 73–165 | Household lines have settlement-local sequence IDs; aggregate households, not individual census. |
| `sim.js` 946–998 | Default 144x72 model grid; fields, settlements and lineage arrays. |
| `game.js` 9–41 | Planet seed reproducibility and lazy initialization; seed is not a guaranteed global identity. |
| `loop.js` 20–45 | Claimed initialized planets stepped; close-up separate; save hold not universal freeze. LP-01-BRIDGE owns this seam. |
| `saves.js` 1–65 | Tagged graph serialization and version 2; prototype does not change it. |
| `closeup.js` 1275–1331 | Background roamer samples active local patches. |

Existing anchor prototype at c3dabc9: `AI-COLLABORATION/reference/M6-REP-01-PROTOTYPE.md` explicitly separates presentation representatives from model individuals. Preserve that distinction. R5 and staged LP-01 reports have not been reproduced; original executable archives unavailable in this review.

Research scope: persistent site/structure semantics, not another anchor planner, terrain system, visual adapter or session controller. No changes to game files, reference hashes, save schema or thresholds.
