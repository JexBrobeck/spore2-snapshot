# Branch dependency graph

Repository `JexBrobeck/spore2-snapshot`. SHA links may be opened as `https://github.com/JexBrobeck/spore2-snapshot/tree/<sha>`. V = Git comparison/source; R = recorded evidence. Counts below are ahead/behind relative to the specified base, not chronology or readiness.

## Root and visual trunk

| Alias / ref | Exact pin | Comparison against main (ahead/behind) | Purpose |
|---|---|---:|---|
| MAIN `main` | `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5` | 0/0 | Canonical integrated simulation and optional 3D; latest merge registers manual performance workflow |
| BOOT `boot-001-frame-init` | `860d341fd8652eb2624597f12927386c6b363777` | 0/12 | Already ancestor, not a pending landing |
| M2 `visual-003-m2-cosmic-exploration` | `982d5c8e8ea6a8ec21b3486eb259b872524c324e` | 5/2 | Presentation clock, orbits, navigation and frame |
| M3 `visual-004-m3-living-worlds` | `f20f36f8a0132b0aefb69665e06b51bb28b2a927` | 7/2 | Biological fidelity and frame records |
| M4 `visual-005-m4-planetary-immersion` | `188a49640f0fa012e392afed986a2ebaeac051ec` | 10/2 | Immersion, lighting and surface |
| M5 `visual-006-m5-living-planet` | `13f407ca6f6ebe1e5cec0d5fe1871afd8dea84d2` | 25/2 | Geography worker, navigation and GPU cache |
| ATLAS `visual-005-living-atlas-interface` | `810af9c3d999968911fcbd886d040f8771bbeb72` | 5/0 | Independent UI line; not M5 descendant |
| S0 `m6-spike-0` | `0e58607da5ad399f8e8692099e3d1074bc7ee3ed` | 29/2 | Residency/world and town audit |
| S1 `m6-spike-1` | `ee3d925c02778514c01f4d7f5513443b5d585ba0` | 34/2 | LOD, budget, content/presentation |
| S2 `m6-spike-2` | `82c33dd828efb957d33e2e9e399a434f36539a12` | 39/2 | Geodesic scene, crowns, terrain |
| SCALE `m6-spike-2-5-scale` | `2358ab31d3f272845286ccb60cb6a85f4cf4d496` | 98/2 | Scale track and historical coastal evidence |
| EDGE `m6-edge-01-continuity` | `d08d5b1df2672049b90375ad86343599c57ffa41` | 70/2 | Repaired mixed-resolution seams |
| REP `m6-rep-01-stable-anchors` | `c3dabc9172a9cb0662c2fded9e6e669fe8f93c98` | 74/2 | Geographic anchor membership/ownership; separate candidate |
| S2C5 `m6-spike2-candidate-5` | `4eae46f3038c96e2a37bd3a61dcf5859a23d6070` | not measured here | Ancestor of EDGE; not PERF-003 Candidate 5 |
| AOD `aod-001/surfaces` | `15906d9d6eabf4a82be04e2616980b7f793bd9ab` | not measured here | Living surfaces, procedural AOD-002 modules |
| R3 `wp-03c-r3` | `81e09358ea9acc7e5ddfe619ad2a3bcb1deba060` | not measured here | Failed visual qualification; archived control |
| R4 `wp-03c-r4` | `8e5c3897be54ff372627a2713055876926bcd64a` | not measured here | Inspection and resource correction candidate |
| R5 `wp-03c-r5` | `18b5653d98a795f42f05fce1af07d10721cec16f` | not measured here | Successor; mixed/failed visual result |

M2–M5 and S0/S1/S2/SCALE/EDGE/REP comparisons with main all share `be6c61002f4231f6db05c97392319f75af8c4c7c`; main has two commits beyond that base. VISUAL-001 optional WebGL and VISUAL-002 M1 close-up precede the later visual trunk; root main contains their integrated code. M1 frozen candidate historical pin `2caed75` (short ID in previous records; exact full SHA not resolved here); this is not acceptance. AOD-002 is represented by procedural modules on surfaces/R5, not a separate live branch named AOD-002 in this inventory.

## Verified pair comparisons (V)

| Base → head | ahead/behind | merge base | Consequence |
|---|---:|---|---|
| M2 → M3 | 2/0 | M2 | ancestry |
| M3 → M4 | 3/0 | M3 | ancestry |
| M4 → M5 | 15/0 | M4 | ancestry |
| M5 → S0 | 4/0 | M5 | experimental descendants include prior root stack |
| S0 → S1 | 5/0 | S0 | ancestry |
| S1 → S2 | 5/0 | S1 | ancestry |
| S2 → SCALE | 59/0 | S2 | ancestry |
| S2 → EDGE | 31/0 | S2 | ancestry |
| S2C5 → EDGE | 13/0 | S2C5 | ancestry |
| EDGE → REP | 4/0 | EDGE | ancestry |
| REP → SCALE | 33/9 | `b27450c9613821fc864092cb756d354a7c83bf27` | divergence; no assumption of REP in SCALE |
| SCALE → AOD | 20/33 | same `b27450c...` | divergence; distinct live module modifications |
| REP → AOD | 15/4 | EDGE | anchor R4 is NOT ancestor of AOD |
| AOD → R5 | 8/0 | AOD | fauna correction line; R3/R4 preserved |

Simplified graph: historical base -> M2 -> M3 -> M4 -> M5 -> S0 -> S1 -> S2. Separate main -> ATLAS. From S2, the shared b27450c history leads separately to SCALE and EDGE; EDGE forks to REP and AOD -> R5. This is ancestry only; intermediate commits omitted. A conceptual dependency on REP's geographic admission policy for a future fauna/vegetation integration is proposed, not a Git edge. A conceptual dependency on M5's session/cache protocol for the landscape bridge is likewise not a proof of integration.

## Tooling and PERF-003

| Ref | Pin | Role |
|---|---|---|
| `codex/env-001-runner` | `4427a6b22d1a9976ce71955764d0af7ac42e8f71` | Tooling candidate, 5 ahead/0 behind main; paired controls, server and profiles |
| `codex/perf-003-bounded-construction` | `dac73bb7f279e900d7db841d4ed2dd69589c78ef` | C5 evidence; implementation `bc569549883e598402ba7677f054d4bab542e863` |
| `codex/perf-003-candidate6` | `bdee60ff5016fcdbda4f1fb33051a7af7f27db60` | C6 shader follow-up, 1 ahead/0 behind C5; cold terrain not changed |
| `codex/perf-003-shader-readiness` | `618f139a3f6d6a2e3c4e7ffbaf03ac8434243599` | C4 follow-up, historical evidence; C5 diverges 2 ahead/1 behind from shared `eaa213c2d758d64eeda6ac187a1671186775f819` |
| `perf-003-attribution-landing` | `ea3b01c0c362b9d630145063a09b19398b77287e` | 2 ahead/2 behind main at be6c610; one workflow file; do not re-land by branch name |
| `perf-003-attribution` | `1c9c397ff56df1a1101e2ec0474600b7c00427cf` | earlier attribution research |
| `perf-003-terrain-identity` | `a9d75b924e6602fe9e5c09b7ac4ebace2fd5674b` | earlier terrain comparison |
| `codex/perf-003-cpu-landing` | `1db0ac3c4c92f6d5b5b7bf1d8e412d59c90f87da` | historical runner verification |
| `codex/perf-003-cpu-throttle` | `2ca93a2bfbc8e5cb3d171be2871c7b0f42bebd31` | earlier runner branch |

V: main → C6 = 9 ahead/5 behind, M5 → C6 = 9 ahead/28 behind, both with common base `2b21e91bb0c05656c61cf00b2b518e388a6a0550`. C6 is not a patch on M5. Separate renderer port and matched requalification required. C5/C6 also differ from M6 spike Candidate 5 in purpose and lineage. Main's latest merge adds the approved manual workflow; do not overwrite it with attribution landing.

## Research and documentation

| Ref | Pin | Status |
|---|---|---|
| `onboarding-handbook` | `a9125d8d81aa378033219822fb0dece047bf9f59` | historic docs |
| `onboarding/current-status` | `09cfa391c7b7828895c31493d6300d835fb968ef` | 7 ahead/0 behind main; five files, no game code; M5 entry incorrect |
| `docs/player-001` | `61fccaff7c77342c2e4af3c40f26e8b5c3bf87d6` | design proposal |
| `audit/hyper-audit-002-freebuff` | `7bf0ba326a89eed8b5d22cdde813c18309002c29` | report + evidence |
| `research/world-persistence-001` | `9fc50d027d0d5551da096514e1291275f915f4d1` | R1 |
| `research/world-persistence-001-r2` | `48e0e7250ff97effac6657ec0fda0ec53c810173` | R2 |
| `research/world-persistence-001-r3` | `2f4ec70babde8c58ddf6e5a6dac229b9e84b82cc` | R3 |
| `research/world-persistence-001-r4` | `ee0c6c8eb03e928f87e3b4f0902c2ebee09eb74f` | R4, 1 ahead/0 behind main, 13 files |
| `codex/research-audit-archives` | `8f89c381e4f74795875de64e2eceed4920ba165e` | separate original transport-preserving archive |
| `research/archival-2026-12-02` | `606f5627dbb7df8dacc89903009be876c318a1e5` | missing-original inventory |

R1–R4 are independently archived prototypes, not a Git implementation chain. Conceptual sequence R1 identity -> R2 canonical adapter -> R3 proposed geography -> R4 population reconciliation. No automatic migration follows. Earlier R1–R3 archive parent reports identify MAIN, not independently recomputed here.

Other evidence refs: Codex M1 (`964cff5`), M5 R2 (`8f3b86b`), M6 EDGE R1/R2/R3/R3.1 (`22f9473`, `b35385b`, `2c38a57`, `78a5c71`), M6 traversal (`a5d4f61`), procedural probes (`ff9542b`), Atlas R2/R3 (`d2cf0c7`, `9061d13`), QA (`c1fe508`), baseline (`9117088`), WP-03c (`675fb37`), R3 harness (`1092da2`). These are evidence sources, not independently accepted integration candidates. Earlier PERF-003 experiment, bottleneck, staging, geometry reuse, first submission, native and provenance refs retain their evidence; inspect individual commits before reusing any code. This review does not claim every evidence branch is free of code changes.
