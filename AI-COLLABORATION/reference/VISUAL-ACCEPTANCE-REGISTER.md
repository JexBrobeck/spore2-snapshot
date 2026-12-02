# Visual acceptance register — M1 to M5

**Purpose.** Close the verification gaps the audit named for Track A *without* declaring any milestone accepted, and establish the ancestry and dependency relationship between M1 and the visual milestones built after it.

**Rule this register enforces.** A later milestone being implemented, tested and captured does not accept an earlier one. M1 has no formal acceptance and is not accepted by implication of M2–M5.

**Date:** 2026-12-01. **Canonical:** `main` = `be6c610`, unchanged.

---

## 1. Ancestry and dependency

Verified in this repository with `git merge-base --is-ancestor` for every consecutive pair:

| Step | Commit | Branch | Contains | Depends on |
| --- | --- | --- | --- | --- |
| Canonical baseline | `be6c610` | `main` | PERF-002 successor evidence | — |
| M1 (visual foundation) | `a4891fd` / earlier M1 work, archived in `codex/collab-001-m1-evidence` `964cff5` | `codex/collab-001-m1-evidence` | the living-tile renderer, its frame recorder and budgets | canonical baseline |
| M2 | `982d5c8` | `visual-003-m2-cosmic-exploration` | presentation clock, rotation, atmosphere, system view | M1 |
| M3 | `457afd6` | `visual-004-m3-living-worlds` | trait-shaped organisms, observation chip | M2 |
| M3 R2 | `f20f36f` | `visual-004-m3-living-worlds` | record-derived anatomy, coordinated motion, botanical/fungal differentiation | M3 |
| M4 | `188a496` | `visual-005-m4-planetary-immersion` | one look derived from the record: atmosphere, clouds, sea, orbit tilt, ground light | M3 R2 |
| M5 | `visual-006-m5-living-planet` | same name | continuous geography, exploration continuity, one star, biodiversity proportions, observing interface | M4 |

Every step is a *visual* dependency on the step before it; none of them is an acceptance of the step before it. The chain is linear and no branch contains a merge from another visual branch.

## 2. Evidence inventory

| Milestone | Model tests | Browser captures | Document |
| --- | --- | --- | --- |
| M1 | `t_vis3d`, `t_vis3d_surface`, `t_vis3d_surface_render`, `t_rendered_frame` | M1 render set | `VISUAL-002-M1-PERF-001-INVESTIGATION.md` |
| M2 | `t_presentation`, `t_orbit_cycle`, `t_m3_visuals` | M2 preview set | `VISUAL-003-M2-COSMIC-EXPLORATION-PREVIEW.md` |
| M3 / M3 R2 | `t_m3_visuals`, `t_m3r2_biology` | `visual-004-m3r2-preview/` (3 captures + evidence JSON) | `VISUAL-004-M3-LIVING-WORLDS.md`, `VISUAL-004-M3R2-BIOLOGICAL-FIDELITY.md` |
| M4 | `t_m4_immersion` | `visual-005-m4-preview/` (9 captures + evidence JSON) | `VISUAL-005-M4-PLANETARY-IMMERSION.md` |
| M5 | `t_m5_geography`, `t_m5_exploration` | `visual-006-m5-preview/` (16 captures + evidence JSON, incl. three M4 baselines) | `VISUAL-006-M5-LIVING-PLANET.md` |
| M6 Spike 0 | `t_m6_spike0` | `visual-007-m6-spike0-preview/` (2 captures) | `VISUAL-007-M6-SPIKE0-RESULTS.md` |
| M6 Spike 1 | `t_m6_spike1` (202 checks) | `spike1/renders/` (10 captures, 1280 × 820) | `VISUAL-008-M6-SPIKE1-LIVING-LANDSCAPES.md` (Revision 2); 3D proposal `VISUAL-008-M6-SPIKE2-3D-ARCHITECTURE-PROPOSAL.md` (prepared, not implemented) |

## 3. Register

| Item | Disposition | Basis | Outstanding |
| --- | --- | --- | --- |
| VISUAL-002 M1 | **Pending** | Implementation exists and its model suites pass; no formal acceptance was ever recorded | Independent visual review of the M1 captures; formal acceptance decision |
| VISUAL-003 M2 | **Conditional** | R3 disposition recorded; suites pass | Page-level acceptance in a supported environment |
| VISUAL-004 M3 | **Conditional** | Superseded visually by M3 R2 | Formal acceptance |
| VISUAL-004 M3 R2 | **Conditional** | 52-check biology suite; three captures; organism tracking evidence | Independent visual judgement of lineage distinguishability at a glance |
| VISUAL-005 M4 | **Conditional** | 14-check look suite; nine captures; budgets within | Page gates; physical-device verification; frame pacing (now measured for M5 and M4 in one environment, see §5) |
| VISUAL-006 M5 | **Submitted** | 35 new checks; 303 regression checks; 16 captures; pacing measured before and after | Audit; page gates; the open pacing question in §5 |
| VISUAL-006 M5 R2 | **Submitted** | Branch `visual-006-m5-living-planet` at `0b5b950`; 27-check R2 suite; 49 suites / 946 checks green (two invocations, see §4); worker field, waterline, shoreline vegetation, entry wash and narrow-screen controls each measured; three captures | Audit; page gates; real-hardware pacing (§5) |
| VISUAL-006 M5 R3 | **Submitted** | R3 implementation `3826240`, corrections `8503589`; 64-check R3 suite; 215 checks across the touched suites; cold navigation measured cold/warm/duplicate/superseded in a browser session, and the texture lifecycle reduced to zero allocations on a cache hit (three disposals and three allocations before). Codex's independent verification then found two further defects, both answered in `8503589`: the frame verifier restated the pre-M5-R2 seabed pose, so every animal in water failed by up to 4.4 cm (the two failing page checks of 26 — the pose rule is now one exported function, `core.bodyY`), and a same-seed replacement kept the previous world's geography (the world test is now also the planet object and the save generation, and the remembered-field map keyed by seed+grid is removed). Codex's R3 verification then reported four further items, all answered in `573ab7e`: an unsuccessful worker reply was handled before its request identity was checked (now `Vis3DCache.geoReply`, identity first, so an obsolete reply is stale whether it succeeded or failed); a lost context left the field worker running with a pending key (now `geoWorkerStop` on loss and on disposal); `geo()` could not tell an ordinary refresh lag from post-replacement staleness (now reports the installed and live world and field, the last decision, per-decision counters and how many incarnations were replaced); and the observation toolbar dropped keyboard focus (the column is now inert, focus moves into the chip, Escape closes it, and closing returns focus to the now-focusable 3D canvas). The R3 suite is now 82 checks and the twelve touched suites total **378 checks, 0 failures**; `t_m5r2`'s "a different world is still drawn synchronously" had been red since `8503589` (a stale regex, not a regression) and is repaired in the same commit. GPT's corrective audit then found two more, both answered in `1c70c8a`: the rendered-frame verifier's tolerance let a non-finite component through on either side, because `Math.abs(NaN) > slack` is false (non-finite components are now rejected before any tolerance, with twelve negative checks, `t_rendered_frame` 51 → 63), and a same-seed replacement whose first field was identical returned `'none'`, leaving the live texture and the bookkeeping on the incarnation that had been replaced (identity is now decided before any field key, and a replacement abandons the pending reply even on a matching key, `t_m5r3` 82 → 94) | Independent verification of the 26 page checks by Codex; page gates; hardware frame pacing; the year-vs-data refresh policy reviewed as a simulation-visibility decision |
| VISUAL-007 M6 Continuous World | **Spike 0 delivered, production not started** | Director directive of 2026-12-01; proposal audited; Spike 0 built on isolated branch `m6-spike-0`: 42-check suite, a traversable streamed prototype driven across the antimeridian, the granularity matrix on a real planet, and the M7 placement experiment. Result: terrain ~0.02 ms/cell vs content ~0.25 ms/cell, a radius-3 ring at 3 cells would hold 73,304 plants, so granularity is a content-budget decision and 3 × 3 is not approved; LOD re-banding costs 6 rebuilds per chunk step; residency holds at 49 across traversal and the seam | The Director's content budget (the one number that fixes the configuration); independent Windows/hardware frame pacing; textures, rivers, settlements and organisms not yet streamed |
| VISUAL-008 M6 Spike 1 | **Delivered as an isolated experiment; production not authorised; acceptance pending** | Directive of 2026-12-01; branch `m6-spike-1` from `0e58607`; Revision 1 at `e2b43aa`, independently audited; **Revision 2 at `0e90218`** on `origin/m6-spike-1` (202-check suite green, bench rebuilt). Revision 2 answers the audit finding by finding: (A) two independent residency bounds — full candidate records under `candidateBudget`, individuals under the presentation budget — with a compact per-cell summary always resident, six residency classes reported separately, and memory reported as **measured** 184.1 B/record vs the 48 B arithmetic layout (×3.8) with an explicit statement that the instance cap does not bound total memory; (B) `retained.some()` replaced by indexed membership, one cell sort instead of a candidate sort, bucket selection, and dirty-driven rebuilds (14 rebuilds / 684 skips, 0.1 ms skip path), stages timed separately at 500–20 k on a dense ring (total 2.16–19.26 ms) with a granularity scaling table; (C) residual stands carry the exact excluded population, omitted/partial stands counted, `doubleCounted 0` and `represented = authoritative` at every cap, a zero-cap run leaving 31,429/31,429 plants as 1,034 stands, 0 of 1,034 stand centres moved when the cap halved, plants and fungi partitioned; (D) `replaceSource` clears cache/queue/counters and bumps a cookie that refuses stale installs, with different-seed, same-seed-identical, same-seed-divergent and stale-install tests plus `revise(keys)` local invalidation; (E) wrapped longitude used in admission, ranking and eviction — restricted caps 9/25/49 identical at the seam and inland, tracking bounded by the ring, `settle()` exercised by the page (225 tracked, +0 bands), finer-band cost stated in representation records with triangle cost deferred; (F) full pipeline instrumented (`gen/rank/build/total/idle`), worst cases recorded over two runs — cold entry 75–85 ms, sustained 6–7 (worst 12–23), rapid 7–8 (worst 20–28), cap change 1–1.5 (worst 28–31), replacement 8–14 ms — with **no bounded-frame claim**. Hysteresis, incremental generation, deterministic placement and the level concept re-asserted. A 3D Spike 2 architecture is **prepared, not implemented**. No simulation, save-format, reference-hash or threshold change | No production streaming integration; no frame, GPU, triangle or hardware measurement — every timing is synchronous CPU work; the prototype is still a top-down 2D view, so 3D quality and triangle cost are unverified; presentation rebuild is whole-ring; `replaceSource` depends on the caller supplying the new source; polar clamp inherited; the full repository regression tier was not re-run for this spike |
| VISUAL-008 M7 Building Civilization | **Recorded, not started; placement audited** | Directive; systems audited in the roadmap §3; Spike 0's `town-audit.js` measures the placement question: one new house moves all 8 existing houses (up to 231 px), adding works moves them up to 297 px (25 % of layout width), determinism holds but save→load reproduces a placement that is a function of size/works/routes, and losing one house re-labels every later index (2/8 records kept). `buildings.js:912` and `society.js:451` replace the arrays outright | Director decision on the migration proposal (explicit `pid` + saved local coordinates) before any schema change; it is offered in `VISUAL-007-M6-SPIKE0-RESULTS.md` §8, not applied |
| VISUAL-009 M8 Living Civilization · VISUAL-010 M9 Historical Landscapes · VISUAL-011 M10 Unified Experience | **Recorded, not started** | Directive; dependency order in the roadmap §4–§5 | Depend on M6 and M7; M8 additionally needs the decorative-versus-authoritative boundary specified before it is built |
| Canonical visual integration | **Not authorised** | Director instruction | Director decision |

### 3.1 M5 R3: what is approved, what is verified, what is still pending

Kept as separate levels on purpose, because they are not the same claim and must not be read as one.

| Level | Status for M5 R3 |
| --- | --- |
| Source approval (independent review) | **Approved in principle** by GPT's review: the shared `bodyY` contract, runtime world identity (planet object plus save generation) and removal of the stale `fieldFor` lookup. The review's own findings (A1, A2) are answered in `1c70c8a`; approval in principle is not acceptance. |
| Model verification (this repository) | **Green**: 402 checks across the twelve suites named in the R3 row, on the tree that carries `1c70c8a`. |
| Independent browser verification | **Pending, and not substituted for**: the full 26-check phone/desktop page suite and the end-to-end replacement reproduction remain Codex's, in an environment where Chromium and the page gates run. The scripted cloud-browser observations in `VISUAL-006-M5R3-NAVIGATION-AND-RESOURCES.md` §7.4–7.5 are supporting evidence from this session, not that suite. |
| Acceptance | **Pending.** No M5 R3 page acceptance is claimed, and no PERF-003 resolution is claimed. |

## 4. Verification executed this cycle

Executed and recorded, not inferred:

- **Ancestry** — `git merge-base --is-ancestor` over each consecutive pair above; all true.
- **Branch preservation** — every visual branch still exists at the commit recorded here; nothing was force-updated or rewritten.
- **Model regression on the M5 branch** — `t_presentation` 45, `t_orbit_cycle` 20, `t_m3_visuals` 29, `t_m3r2_biology` 52, `t_m4_immersion` 14, `t_m5_geography` 18, `t_m5_exploration` 17, `t_vis3d` 36, `t_vis3d_surface` 54, `t_vis3d_surface_render` 10, `t_rendered_frame` 43. 338 checks, 0 failures.
- **The whole regression tier** — `node tests/run.js --full --skip knockouts` on the committed tree at M5 R2: **49 of 49 executed suites green, 946 checks, 0 failures.** `knockouts` is the one suite excluded, by name, because it costs about two hours and this milestone touches no simulation file; the exclusion is reported, not hidden. The tier took **two invocations**: the cloud runner restarted mid-run, killing the first at `t_pace_wars` after 28 suites (388 checks), and the second ran the remaining 21 suites (558 checks) on the identical tree — so every suite in the tier ran once, and neither log contains a `FAIL`. (For comparison, the 45/45 and 777 checks the audit acknowledged were the *quick* tier, which remains a smaller claim.) The tier is Node only: it says nothing about page-level behaviour, which is covered by the manual browser evidence in §4 and is still not an automated page gate.
- **Responsive captures at 320, 400, 850 and 1400 px** for globe, system and surface, with horizontal overflow measured (0 at every width).
- **Organism observation** — a tap on a fungus produced the chip with kingdom, form, behaviour and traits, the `observing` stage class, a cleared tool column, and a 236 × 120 chip at 400 px.
- **Camera navigation** — a globe drag of 280 px changed the yaw to −8.716954 rad and the descent inherited exactly that heading; the globe's own fit distance was measured at four widths and equals the requested fit at each.
- **Repeated scene transitions** — globe ↔ system ↔ surface cycled repeatedly across sessions without a fallback, a lost context or a stale texture; each transition's draw calls and triangles were read from the renderer.
- **Frame pacing, measured separately from budgets** — see §5.

**M5 R3 cycle (implementation `3826240`).** Ten suites touched by the changed files were re-run: `t_m5r3` (new, 52 checks), `t_m5r2` (27), `t_vis3d` (36), `t_vis3d_surface` (54), `t_rendered_frame` (43), `t_m4_immersion` (14), `t_m5_geography` (18), `t_m5_exploration` (17), `t_runner_gate` (12), `t_saves_model` (15) — **288 checks, 0 failures**. The full tier was not re-run for this package. Browser evidence for both defects comes from a scripted cloud-browser session: cold card 1.4 ms (was 1,461 ms of world generation), cold entry 1,223 / 929 ms behind a painted loading state, warm entry 0 ms with year and play state preserved, duplicate press one build, superseded build never made; field first build 53–87.6 ms then a 122–259 ms worker refinement, warm hit 0 allocations and 0 disposals, and the 23-installs-in-4.4 s rebuild storm reduced to 1 in 3.6 s. The cloud browser is throttled to ~200 ms frames, so no frame-time claim is made.

**M6 Spike 1 cycle (`m6-spike-1`), Revision 2.** The spike's own suite — `node tests/t_m6_spike1.js` — passed **202 checks, 0 failures**, over LOD policy and walker invariants (including `coarser 0` / `maxSlack 1` for every traversal script), generator interruption, cancellation, eviction, regeneration identity, budget ranking, presentation levels, cap-independence of stand centres, pool reference counting, and the Spike 0 geographic/seam contracts (re-asserted, unchanged), plus the Revision 2 block: independent candidate and presentation budgets, degradation/upgrade determinism, source-level negative assertions on the removed linear search, coverage (omitted, partial, residual, zero-retained near stand), represented-population invariance across caps, the three world-replacement cases with stale-install refusal, `revise` local invalidation, restricted seam caps, hysteresis tracking bound, settling, and simulation non-mutation. The bench was run with `node --expose-gc spike1/bench.js --json` (3.1 s) and its output is `spike1/bench-results.json`; `--expose-gc` is required for the measured-memory columns. Browser evidence is a scripted cloud-browser session driving `window.__spike1` on `/spike1/index.html`: 225/225 resident through a 3 s walk, generated cells bounded at 2,025 after walking and after the revisit, `identical (952 stands compared)` on return, 49,497 candidates held as 47,708 full records + 1,589 aggregates, represented population equal to authoritative at the 5,000 and 500 caps, the candidate budget reduced from 50,000 to 10,000 with identical drawn levels, `settle` running on idle (225 tracked, +0 bands). That session is observation of counts and composition in a throttled browser — **not** frame pacing, GPU evidence or hardware evidence, and the page's own pipeline readout is not quoted as a frame time.

**M6 Spike 2 cycle (`m6-spike-2`, implementation `94717e5`).** `node tests/t_m6_spike2.js` passed **62 checks, 0 failures** over the geography frame, the terrain disc (no non-manifold edge, every interior edge shared by two triangles, monotonic ring spacing, every vertex radius equal to the recorded height to 5.7e-6, byte-identical rebuilds, antimeridian and 84°N finiteness), the disc's residency and disposal, population conservation at all three representation levels, the Spike 1 presentation defaults, deterministic 3D placement, the generator's source-replacement contract, and simulation non-mutation; `node tests/t_m6_spike1.js` still passes **202 checks, 0 failures**, including the default bands after `present.js` gained optional ones. Browser evidence is a scripted cloud-browser session driving `window.__spike2` on `/spike2/index.html`: 2,305 terrain vertices / 4,416 triangles in one indexed mesh (no internal seam to crack), disc build p50 3.1 ms and worst 6.7 ms over three rebuilds (17 ms worst in the live HUD), 2,000 individuals / 258 stands / 107 cards with represented equal to authoritative and `doubleCounted 0`, 20–36 draw calls and 60k–646k submitted triangles by view, 1,118 resources disposed on world replacement leaving 2, and `motion-0..3` plus `c1..c8` captured. The rAF interval is the cloud browser's (50 ms quantisation, 250–366 ms idle spikes): **no frame-time, GPU or hardware claim is made**, and the walking CPU tail (p99 23.6 ms) is the terrain disc rebuilding on cell crossings, reported as such. Known visual limits are stated in the report: dark under-canopy views, stylised crowns, an atomic rebuild that can shimmer, a hard disc rim on high ridges, sparse animals, no player collision, and a mobile HUD that covers the scene at 390 px.
**M6 Spike 2 cycle (`m6-spike-2`), Revision 2.** `node tests/t_m6_spike2.js` passed **111 checks, 0 failures** and `node tests/t_m6_spike1.js` **202 checks, 0 failures**; the acceptance thresholds were not touched. Track A: the direct geodesic is solved in 3D (distance exact to 1e-9 against an independent haversine reference, zero-length identity, heading transported, both sides of the antimeridian the same 3D direction), the disc is built from exact directions with no cosine compression (ring chords bounded by mesh spacing at 84.5° N), 3,457 vertices / 6,720 triangles with every interior edge shared twice, finite non-zero triangle areas, a full-coverage overlap raster, vertex radius equal to the recorded height to 5.7e-6, normals away from the centre, interpolation sampled through triangle interiors with a median error ≤ 0.1 u, rendered-ground placement asserted for individuals, stands, animals and the observer, 200 continuous re-anchors with no rebuild and no vertex jump, re-anchored disc equal to a fresh build, rim exposure negative at 0.35/1.35/4/7.5 u, byte-identical rebuilds, and 50 rebuilds at p50 4.8 / p95 20.2 / worst 41.5 ms. Track B: volumetric crowns with skeleton, thin twigs and leaf cards at three distance levels, crown thickness derived from the plate height (the width-derived thickness hung the canopy to the old 1.35 u eye), fungi domes and grass prisms, exact accounting with `doubleCounted 0` at five poses, geometry levels 629,004 / 860,424 / 1,614,904 triangles with overdraw 2.87–2.89 and layers terrain 2.57, plants 2.89, stands 2.04, cards 1.97, animals 1.98 — overdraw measured separately from triangles. Track D: rendered-ground eye with snap-up/ease-down, trunk push-out moving the body 0.300 u out of the trunk and leaving it 0.500 u from the axis, mobile chip + Places dock + pad with the dock hiding the pad while open, a found defect fixed (the pad was wired only for coarse pointers, so a 390 px fine-pointer window had a dead pad), and interaction-driven traversal from 31.25° N to 68.6° N (86 u, 18 cells, `newChunks` 355 → 661, population 22,635/4,973 → 0/0), with touch traversal 31.25° → 33.97° at 2.9 u/s and a 90.7° turn. Track E: object 207.9 B/record vs packed 31 B vs hybrid 9.95 B retained over 11,913 records under `--expose-gc` with `arrayBuffers`; identical read-back, byte-identical packed regeneration, ranking 4.5–6.3 ms, 20 replacement cycles at +84 KiB and 5.0 ms/cycle, eviction halving to 12 rounds, 1,000-step traversal covering 2.116 circumferences in 1.5–3.6 ms, 12 world replacements with −1.5 MiB heap, page traversal 420 steps / 93.1 u / 15 cells / 0 rebuilds. Track F: disjoint 9-cell patch tiles with one deterministic anchor each, residency window and eviction tested, identity and CloseUp explicitly absent. Captures: `r2-opening-1440`, `r2-forest-055/135/56`, `r2-mixed`, `r2-coast`, `r2-ridge-75`, 390×844 `r2-mobile-closed/places/touch`, `r2-motion-0..3`, and the same-pose R1 pair `r1-forest-135/56`. **Acceptance is withheld by the auditor decision**; the revision does not meet its own bar on presentation: dense forest interiors do not read at 1.35 or 5.6 u, a black water band at the 0.55 coastal pose is undiagnosed, distant vegetation is a density mass, `traversalRepeat` does not reproduce the same mesh signature, GPU time and hardware frame pacing are unmeasured, video was not captured, interpolation percentiles are not exported, and the 85° clamp remains. No merge, no M6 completion claim, no production integration, no threshold change.

## 5. Frame pacing, stated exactly

Method: `window.__vis3d.bench`, the intervals of the presented canvas. Environment: headless cloud browser, Chromium, WebGL2, `ANGLE (Apple, ANGLE Metal Renderer: Apple M5 Pro)`, device scale factor 2.

| Measurement | Median | p95 |
| --- | --- | --- |
| Tab with the 3D layer off | 16.7 ms | 33.3 ms |
| M4 globe (`188a496`), 1400 × 900 | 183.4 ms | 216.7 ms |
| M5 globe, 1400 × 900 | 183.3 ms | 233.2 ms |
| M5 system, 1400 × 900 | 33.4 ms | 50.1 ms |
| M5 surface, 1400 × 900 | 183.3 ms | 183.4 ms |

What this establishes: **no measurable difference in the median frame interval between the M4 and M5 globe** in the session where both were measured (183.4 ms against 183.3 ms; 16 and 11 frames).

What it does **not** establish: equivalence of any kind. The samples are tens of frames, the tab's own frame ceiling varied threefold between sessions on the same host (16.7 ms in one, 50.1 ms in another), and a headless cloud browser is not a player's machine. "No measurable regression" is the honest form of the claim; "performance equivalent" is not, and no such claim is made here.

**Update, M5 R2:** the unexplained gap has since been attributed by ablation, not left as a question. On one host, with the scene held constant, the globe's frame is about half two transparent shells (clouds ~109 ms, atmosphere ~33 ms), about a quarter the textured planet (~58 ms), and the rest the tab's own ceiling. Draw calls, triangles, compositing and JavaScript were each ruled out by measurement. See `PERF-004-FRAME-PACING.md`; the item stays open until it is measured on real hardware.

## 6. Verification not executed (reported as unexecuted)

1. **Automated page gates** (`tests/run.js --pages`): the local Chromium cannot launch here (missing system libraries, no root to install them). The browser evidence is manual driving of the cloud browser against the real build — measurements and captures, not an automated gate.
2. **Save / load round trip in a browser** this cycle. The model suite covers it (`t_saves_model`, `t_identity_roundtrip`), and the browser path was not exercised here.
3. **Selection clearing when an organism leaves the crop or dies** — covered by the M3 R2 page evidence, not re-exercised this cycle.
4. **System-view camera travel and focus** — the code path is unchanged this cycle and was not re-exercised.
5. **Physical devices, discrete GPUs, touch hardware.**
6. **M6 Spike 2 on real hardware.** Every Spike 2 frame number is a shared, throttled cloud VM with an emulated GPU stack; the terrain's atomic rebuild and the under-canopy lighting were not judged on a player's machine.
7. **M6 Spike 2 packed candidate storage.** Authorized for investigation; investigated in Revision 2 and **not adopted** — object 207.9 B/record, packed 31 B, hybrid 9.95 B retained over 11,913 records (`heapUsed + arrayBuffers`, `--expose-gc`), identical read-back and byte-identical packed regeneration, with ranking and eviction as the reasons the object layout stays.
8. **PERF-003 attribution** — blocked on Director authorisation of the default-branch workflow file; see `PERF-003-LANDING-VERIFICATION.md`.

## 7. What would close the register

- An acceptance decision on M1, made on its own evidence.
- One automated page-gate run in an environment where Chromium starts (the workflow in `perf-003-attribution-landing` proves the project already knows how to get one).
- Independent visual review of the captured sets, with the lineage-distinguishability question answered by a human looking at the contact sheets.
- The pacing question in §5 attributed or explicitly accepted as an environment artefact.

None of these is claimed to have happened.

## 4. M6 Spike 2, Revision 3 (experimental, acceptance pending)

Branch `m6-spike-2`, based on Revision 2 `74c3bb5`. Production, `main` and the save format are untouched.

| Question | Revision 2 | Revision 3 | Status |
| --- | --- | --- | --- |
| Why `sameMeshSignature: false`? | unexplained | split into geography / topology / surface / colour / presentation; return to the same pose reports `component: "none"` over four signatures | **established** |
| Interpolation quality | bound only | empirical p50/p95/p99/max by ring, terrain and latitude, sag and intersection separated | **established** |
| 85° clamp | necessary? | removed; both poles crossed by a walker, polar discs clean | **established** |
| Black coastal band | undiagnosed | caused by NaN vertex colour from a malformed `mix`; fixed and regression-tested | **established** |
| Forest interiors | fail | readable at 0.95 u in the flagship cell (trunks, layered crowns, sky gaps, corridors) | **partially established** |
| Canopy density | 18.7× over one cell | measured; the mismatch is the 9× cell scale; individuals beyond budget move to residual stands with exact accounting | **established as a scale defect, mitigated** |
| Coastal ground | fail | still drawn low: rendered ground under the eye differs from the field by 1.57 u at the edge pose | **not established** |
| Silhouette diversity | partial | lumped crowns, conifer tiers, palm fronds, fungus builder fix, distinct signatures | **established** |
| Mobile usability | provisional | dock open/close and Places verified; drag and touch-cancel not driven | **partial** |
| Performance | incomplete | CPU and cloud-browser distributions; no GPU timing; 183× overdraw reported | **incomplete by design** |
| Continuous traversal | provisional | three-frame walk with coordinates; no rebuild over 600 anchors | **established** |

**What this register does not do:** it does not accept Spike 2, does not authorize merging, and does not authorize Spike 3.
Revision 3 remains subject to independent audit.

## 5. M6 Spike 2.5 — planetary scale and sampling contract (experimental, acceptance pending)

Branch `m6-spike-2-5-scale`, based on `82c33dd`. Production, saves and `main` untouched.

| Question | Finding | Status |
| --- | --- | --- |
| Was Revision 3's "cell drawn 9× too small" correct? | No. Production's `SIZE = 44` is a **9-cell window** (`WINDOW_CELLS = 9`), so production is 4.889 u/cell — the same local scale. The comparison was a category error. | **corrected** |
| Why did coastal ground flood? | `heightAt` sampled the continuous coordinate as if it were a cell index, shifting every sample half a cell east and south: 20.3 % of coastal cell centres were drawn on the wrong side of the sea datum, maximum error 6.3 km. | **established and fixed** |
| Which sampling convention is correct? | Cell-centred bilinear: exact at cell centres, continuous (1.5 m maximum boundary jump), zero land/sea disagreement. Nearest-cell is exact but discontinuous (307 m jumps). | **established** |
| What is authoritative vs presentation? | 144 × 72 angular cells, 2.5°, metres, counts-per-cell (no area) are authoritative; units per cell, metres per unit, observer height, radius and vertical mapping are declared presentation. | **established** |
| Is the current scale coherent? | No: circumference 1,232 m vs 7,500 m relief (6.1×), relief 876× a cell, observer 19.4 % of a cell. | **quantified, not resolved** |
| Which architecture? | Candidate 3 (authoritative metres + observer-relative frame), with candidate 1 retained as a stylised system view. Track D is the migration. | **decided, not implemented** |
| Distance-based streaming | Not implemented; residency is still 18 rings. | **not started** |
| Overdraw / GPU bottleneck | Unchanged from R3 (183.6×); no GPU timing. | **unverified** |

**This register does not accept Spike 2 or Spike 2.5, does not authorize merging, and does not authorize Spike 3.**

## 6. M6 Spike 2.5, continuation — radius, fidelity, distribution, streaming

| Question | Finding | Status |
| --- | --- | --- |
| Is 2,500 km an established radius? | No. It is an experimental parameter; five radii were priced and all show the same failure of recorded density. | **corrected as a claim, parameterised in code** |
| Does any radius make recorded counts a forest? | No: 121 trees per cell is 661× (1,000 km) to 4,212× (6,371 km) sparser than a 6 m canopy. The 144 × 72 grid is a map, not a human-scale surface. | **established** |
| Is cell-centre exactness terrain fidelity? | No. Between centres the field error is p95 739 m / max 7,243 m and chord sag p95 2,511 m; the ground query itself is exact against the triangle (4.8×10⁻¹³ u). | **over-claim corrected and measured** |
| Population distribution | Habitat-constrained deterministic clusters; `placed + residual == count` in 18/18 cells; sea cells keep their count as residual, never fabricated. | **established at model level** |
| Distance-based streaming | Implemented as a pure model with tests: metre bands, pruned subdivision, 29 rebases over 1,195 m, identical keys on return, bounded disposal, finite plans at the antimeridian and poles. | **model established; renderer not migrated** |
| Visual re-evaluation at local scale | Not delivered: nothing visible changed, no capture is claimed. Requires the scene migration plus a declared density convention. | **not established** |
| Fill rate / GPU | Unchanged from R3; no GPU timing. | **unverified** |

**Not accepted, not merged, Spike 3 still unauthorized.**

### Continuation — correctness hardening (Tracks A–D)

| Question | Finding | Status |
| --- | --- | --- |
| Does habitat placement use the corrected sampling contract? | Yes: `distribute.elevAt` routes through `sampling.sample(..., CHOSEN)`. The old path differs on 48/48 sampled points. | **corrected, tested against an independent bilinear reference** |
| Is the shoreline fully resolved? | No. 5/12 triangles within 300 m of the datum classify differently between per-vertex mesh sampling and the cell-centre contract. Reported, not asserted away. | **open, measured** |
| Does one representation level count the same ground twice? | No: 0/1,188 duplicate points after replacement, maximum cover 1. Before replacement the probe finds cover 3, so the detector is real. | **established at model level** |
| Are nearer items protected under budget pressure? | Yes: cap 100 keeps exactly the 100 nearest, farthest kept 1,647.5 m; 707 dropped and reported. | **established at model level** |
| Does coverage hold away from the equator? | Yes: 100 % against an independent leaf enumeration and 100 % point-in-item at the equator, 31°N, 85°N and the antimeridian. Subcells are 11.5:1 elongated at 85°N. | **established at model level** |
| Can recorded abundance be scaled into a closed forest? | No. One 10,891 km² cell needs ~2×10⁸ instances for a 3 m canopy; recorded density is 121. Representatives must be observer-local. | **established; renderer not migrated** |
| Live metre-scale landscape, captures, integrated performance | Not delivered. No capture, no GPU measurement, no smoothness claim. | **not established** |

### Continuation — live slice, publication and design bible

| Question | Finding | Status |
| --- | --- | --- |
| Is the unpublished work preserved? | Branch `m6-spike-2-5-scale` published: remote `c773f96` after `9bfe28d` (design doc) and `c773f96` (A–D). | **published** |
| Are the design documents byte-identical? | Yes as far as the interface can show: each repository copy's SHA-256 equals the digest the attachment interface assigned (21,337 / 31,190 / 32,789 bytes). | **verified against supplied digests** |
| Does the renderer honour hierarchical holes? | Yes: 2 resident tiles carried 35 holes and the mesh skipped every quad inside them. | **established in the live slice** |
| What are the seven duplicate ownership observations? | Presentation-layer instances sharing a 1/64 microcell; recorded abundance untouched, recounted and matched independently. Not duplicate spatial ownership and not duplicate population. | **resolved** |
| Is polar coverage sound? | No. At 89.9° the near band covers 12.7 % of a 150 m disc; subcell aspect 573:1. Level choice, not the intersection test, is at fault. | **open defect, measured and pinned** |
| Is there a live explorable landscape? | Yes, experimentally: one forest biome, streamed tiles, rebasing, disposal, deterministic return, captured walk. | **delivered as a slice, not accepted** |
| Integrated performance | Cloud browser only (~3 fps rAF): median 352.7 ms, p95 397.5 ms, 106 draw calls, 313,750 triangles peak. | **measured, no hardware claim** |

### Revision 2 — renderer correctness

| Question | Finding | Status |
| --- | --- | --- |
| Are shared vegetation resources safe from tile teardown? | Yes: 0 shared disposals; 165–339 skips recorded; tile-owned terrain/material disposed normally. | **fixed** |
| Is crown geometry complete after merging? | Yes: indexed parts expanded before sizing; 0 problems over 232–236 meshes. | **fixed** |
| Is hierarchical ownership exact? | Yes: grid aligned to hole edges, so quads are wholly owned or omitted; vegetation filtered too; masks rebuild on change. | **fixed** |
| Does a rebase rebuild the world? | No: groups translate; 0 tiles disposed or rebuilt by a rebase. | **fixed** |
| Is polar coverage correct? | Yes: 100 % at seven fixtures including ±89.9°, 1.12:1 subcells, 36–41 items; positive > 97 % gates replaced the known-defect assertion. | **fixed, gated** |
| Is deterministic return exact? | Yes: ground identical to 1e-9 both ways; earlier 0.4 m difference was a stale HUD read. | **established** |
| Is the ecosystem actually integrated? | No. Fixed presentation density and even species split; `representative.js` does not drive placement. | **open, largest gap** |
| Additional biomes | Forest only. | **not delivered** |

### Revision 3 — ecology and geographic correctness

| Question | Finding | Status |
| --- | --- | --- |
| Does the landscape respond to recorded ecology? | Yes: two fixtures from the records differ visibly and in composition (907 conifers + 2,158 broadleaves vs 4,637 low plants); zero cover yields zero instances. | **fixed** |
| Is recorded abundance still hardcoded? | No; `121` removed, cover → estimated stems → presentation reported separately. | **fixed** |
| Does the renderer honour anisotropic subdivision? | Yes: extents match an independent geographic reference within 0.06 %, anisotropic keys observed at 70°N and the antimeridian. | **fixed** |
| Is ownership exact? | Dyadic grids with hole edges as grid lines; both axes compared; exact union area replaces sampling. | **fixed at source** |
| Are instance buffers released? | Yes, `InstancedMesh.dispose()` on eviction; shared identity check replaces the dead counter. | **fixed** |
| Are rebases geographically consistent? | Positions recomputed through one transform; no accumulated delta. | **fixed at source** |
| Fungal / coastline / mountain environments | Not demonstrated. | **open** |
| Context loss and restore | Not tested. | **open** |
