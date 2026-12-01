# CODEX-010 verification findings

## QA-005

The story gate now requires a confirmed animal and plant card interaction. Missing either kind fails the assertion even if every attempted interaction passed. An attempted town interaction must also agree with its hit. The animal retry can recover from misses while animals move. It stops on the first non-null hit, so a wrong-kind hit or a card with the wrong identity fails. This checks eventual interaction within the bounded search and does not establish first-tap reliability. Both 400×850 and 1400×850 passed 17/17 with animal 16 and plant 6; see the raw logs.

## QA-006

Original failure: “A half step leaves the calendar and the bank untouched.” The 12-call search returned no half step. The paused probe first reached it on call 49 on canonical main `be6c61002f4231f6db05c97392319f75af8c4c7c`, M4 `188a49640f0fa012e392afed986a2ebaeac051ec`, and QA M5 `347ef85d40730cc0c391d0148a38f51be8b5e08a`. The observed states matched across all three.

| State | Calendar | Energy | Step | Half marker | Pending jobs |
| --- | ---: | ---: | ---: | --- | ---: |
| Before | 1.0000000000000007 | 304.8000000000011 | 96 | null | 15 |
| First half returned false | 1.0000000000000007 | 304.8000000000011 | 96 | 1 | 14 |
| Completion returned true | 1.020833333333334 | 304.9000000000011 | 97 | null | 14 |

The first correction exposed that the test's request for an unsplit step was overwritten by `stepAll`, which intentionally selects split mode for the watched planet. The final gate pauses playback, waits up to two model years for queued work, and temporarily selects whole-step mode at the test's model entry point. It restores the method after each comparison. The M5 gate passed 8/8. Production scheduling code was unchanged. Reproduce with `node tests/serve.js <absolute-path-to-half-step-probe.js>` from each target checkout.

## MODEL-001

Canonical main reproduced K2 under full-tier conditions with all five original seeds. Herbivores rose in 5/5. Average plant cover fell slightly, but the expected direction appeared in 2/5 against the unchanged 4/5 criterion. All five per-seed cover changes match the original M5 report. This is a baseline finding. Land-mean cover at year 40 is an outcome proxy. It cannot isolate grazing from regrowth, climate or spatial redistribution. Five seeds suffice to evaluate the predefined gate and do not establish robustness outside those streams.

Reproduce with `TIER=full`, `ONLY=K2`, `SEEDS=1,2,3,4,5`, durable `KO_RAW` and `KO_REPORT`, and `node tests/knockouts.js` from canonical main. Raw, report and console are archived.

The malformed `spent` field is an aggregation defect. `tests/knockouts.js:101` adds `R.spent` directly to a numeric accumulator. `works.js`, `campaign.js` and `wonders.js` store numbers by category inside that object. JavaScript addition coerces the object to `[object Object]` and concatenates it. The chain predicates use persons and wonders and do not consult this field. Keep the original raw file. A numerical aggregate would need a specified unit and scope before being used as a gate.

Other failures remain open. K3's “dead matter” outcome is standing plant mass, not a measured dead-matter pool. K5's captured zero baseline for sacks and conquests cannot demonstrate a directional reduction; fixture event availability needs checking. Neither observation supplies an alternative threshold.

## Future QA coverage

M6 neighboring-tile streaming requires continuity and bounded resources across tile boundaries. M7 requires persistent building identity across visits and saves. M8 requires visible activity grounded in simulation records. M9 requires consistent ruin and historical-place identity. M10 requires verifying these invariants through integrated navigation. These are planning notes for future test scopes.
## PERF-004 dynamic observations

Both 1400×850 Headless Chrome runs used hardware WebGL on ANGLE Intel UHD 630 D3D11. Chrome GPU compositing and rasterization were enabled. Each action window lasted 2.5 seconds, with three sequential cycles on each revision. The probe used programmatic view changes on the same settled fixture. Both runs exited 0 and stayed in 3D. Full interval arrays, scene state and GPU metadata are in `perf004-dynamic-m4.log` and `perf004-dynamic-m5.log`. This is browser rAF timing around the action, with no claim that the entire window is camera motion.

| Action | M4 max by cycle (ms) | M5 max by cycle (ms) |
| --- | --- | --- |
| Enter system | 483.8 / 33.7 / 17.0 | 734.0 / 16.9 / 17.0 |
| Descent to close | 583.8 / 83.3 / 100.0 | 400.3 / 83.5 / 66.6 |
| Playing surface | 33.3 / 33.3 / 24.7 | 44.2 / 33.3 / 17.2 |
| Return globe | 17.4 / 33.7 / 16.9 | 23.8 / 17.2 / 21.7 |

The first system entry and descent stand out on both builds. One sample per cold path does not establish a revision regression. After the first cycle, both revisions returned to 41 geometries and 17 textures on globe return, and 52/17 on the surface. These counters do not establish retained heap behavior. The fixture had no second initialized planet, which skipped switching and alternate focus. Texture generation/upload attribution, user-driven movement, organism observation, a multi-planet fixture, and physical mobile verification remain open.

