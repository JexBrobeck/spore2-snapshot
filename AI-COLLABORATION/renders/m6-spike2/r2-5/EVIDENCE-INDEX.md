# Evidence index — M6 Spike 2.5 (planetary scale + sampling contract)

**Implementation branch:** `m6-spike-2-5-scale`
**Base:** `82c33dd` (cleaned Revision 3 tip; Revision 3 itself is `18a4256`)
**Delivery commit:** `f1c5612`
**Captured:** 2026-12-02, seed 424242, planet year 4
**Report:** [`VISUAL-008-M6-SPIKE2-5-SCALE.md`](../../../reference/VISUAL-008-M6-SPIKE2-5-SCALE.md)
**Reconciliation:** [`M6-SPIKE2-5-RECONCILIATION.md`](../../../reference/M6-SPIKE2-5-RECONCILIATION.md)

## Environment

| Item | Value |
| --- | --- |
| Browser | Chrome 158.0.0.0, `ANGLE (Apple, ANGLE Metal Renderer: Apple M5 Pro)` — GPU-backed, but no GPU timer was used |
| Platform | macOS (cloud VM host), 18 logical cores, 32 GB reported device memory |
| Viewport | 1440 × 900, DPR 1 |
| Node (tests and Node bench) | v24.22.1 |
| Server | local no-store static server on port 3000 (adds `Cache-Control: no-store`; a plain `http.server` served stale modules in Revision 3) |
| Cache-busting | page loaded with `?r25sampling=1`; module identities recorded as SHA-256 in `environment/module-checksums.txt` |
| Settings | default presentation: geometry Auto (levels 2/1/0), individuals 2400, candidates 12000, LOD bands on |

Full machine-readable record: `environment/page-environment.json` (extracted from the page's own bench environment block).

## Captures (`screenshots/`)

All three are desktop 1440 × 900 at the primary eye height, camera heading 0°, taken **after** the sampling fix. The HUD
in each capture shows cell, longitude/latitude, biome, eye height and "ground under eye vs field".

| File | Pose (cell i, j) | Lon, lat | Biome | Eye | Expected | Observed |
| --- | --- | --- | --- | --- | --- | --- |
| `edge-095-corrected.png` | 17, 28 | −136.3°, 18.8° | Temperate forest | 0.95 u | Forest edge on solid ground; no trunks below the waterline | Green slope, trunks on land, water plane left; ground-vs-field `+0.0000 u` |
| `grass-095-corrected.png` | 137, 31 | 163.7°, 11.3° | Savanna | 0.95 u | Open savanna, dry ground; no flooded foreground | Dry slope in the foreground, water beyond; far shore still shows the cell staircase (unresolved, §4.1 of the report) |
| `coast-095-corrected.png` | 72, 8 | 1.3°, 68.8° | Barren ground | 0.95 u | Coast without the black band; sea and shelf distinct | Flat sea, no black band, shelf visible, ground-vs-field `+0.0000 u` |

Checksums: `environment/screenshot-checksums.txt`. Each capture's meaning is argued in the report; a screenshot alone is
not treated as proof of a property.

## Benchmarks (`benchmarks/`)

| File | What it holds |
| --- | --- |
| `sampling.json` | `spike2/bench-sampling.json`: three sampling conventions measured at all 10,368 cell centres, by terrain type, plus continuity and coastal classification |
| `radii.json` | Five experimental radii: cell footprint, relief/cell, walking time, implied vegetation spacing, band composition, float32 spacing |
| `fidelity.json` | Three seeds × four difficult regions: between-centre field error, chord sag, ground intersection, camera separation |

Revision 3 page and Node benches are indexed separately under `../r3/benchmarks/`.

## Tests (`tests/`)

| File | Suite | Result |
| --- | --- | --- |
| `scale.log` | `tests/t_m6_spike2_5_scale.js` | **60 passed, 0 failed** |
| `sampling.log` | `tests/t_m6_spike2_5_sampling.js` | **32 passed, 0 failed** |
| `r3-suite-on-2-5.log` | `tests/t_m6_spike2_r3.js` re-run on this branch | **110 passed, 0 failed** (unchanged expectations) |
| `r2-suite-on-2-5.log` | `tests/t_m6_spike2.js` re-run on this branch | **111 passed, 0 failed** (unchanged expectations) |
| `spike1-suite.log` | `tests/t_m6_spike1.js` | **202 passed, 0 failed** |
| `stream.log` | `tests/t_m6_spike2_5_stream.js` | **38 passed, 0 failed** |
| `distribute.log` | `tests/t_m6_spike2_5_distribute.js` | **23 passed, 0 failed** |

## Reproduction

```
git checkout m6-spike-2-5-scale
node tests/t_m6_spike2_5_scale.js
node tests/t_m6_spike2_5_sampling.js
node spike2/sampling-report.js          # rewrites spike2/bench-sampling.json
python3 -m http.server 3000             # or the no-store server; open /spike2/index.html?fresh=N
```

In the page: `window.__spike2.goToCell(17, 28, 0); window.__spike2.setPose({alt: 0.95, heading: 0})`, then compare the
HUD's "ground under eye vs field" with the report's tolerance table.

## Rejected trials preserved

- **Brute-force subdivision** (enumerate 4^level subcells per cell) was implemented first and rejected: at a 109 km cell
  and a 40 m target it requires level ~11 (4.2 M leaves per cell). It is preserved as a documented failure in
  `spike2/stream.js` (the `subcellsInCell` comment) and in the follow-up test expectations. It produced no screenshot
  because it never reached the renderer.
- **Nearest-cell terrain sampling** is preserved in `spike2/sampling.js` as a rejected convention with its measurement
  (307.5 m boundary jumps), not deleted.

## What this evidence does not show

- No GPU timing, no hardware frame pacing, no overdraw re-measurement (Track F is untouched by this milestone).
- No mobile captures for 2.5; Revision 3's mobile evidence stands unchanged.
- No capture of streaming or distribution: both are models with tests, not wired into the page. The screenshots here
  predate them and demonstrate only the sampling fix.
- The captures show three poses, not a matrix; they are chosen to test the specific defect that was fixed.

## Correctness hardening (Tracks A–D)

| Artefact | Path | Notes |
| --- | --- | --- |
| Track A transcript | `t_m6_spike2_5_habitat.txt` | 8 checks, independent bilinear reference |
| Track B/C transcript | `t_m6_spike2_5_ownership.txt` | 28 checks, coverage vs independent enumeration |
| Track D transcript | `t_m6_spike2_5_representative.txt` | 22 checks |
| Stream transcript | `t_m6_spike2_5_stream.txt` | 39 checks (band-edge rule amended) |
| Scale / sampling / distribute | `t_m6_spike2_5_scale.txt`, `_sampling.txt`, `_distribute.txt` | 60 / 39 / 23 checks |
| Ownership benchmark | `benchmarks/bench-ownership.json` | draw/replace/duplicate/budget/coverage |
| Representative benchmark | `benchmarks/bench-representative.json` | three density strategies, cap, composition |
| Benchmark entry point | `spike2/ownership-report.js` | reproducible on any hardware |
| Track H document | `AI-COLLABORATION/reference/EMERGENT-COSMOS-001.md` | supplied text, unchanged, documentation only |

## Live metre-scale slice (Track B–E) and Design Bible

| Artefact | Path | Notes |
| --- | --- | --- |
| Live prototype | `spike2/live/index.html`, `spike2/live/main.js` | experimental, metre scale, streamed tiles |
| Live README | `live/README.md` | recorded vs generated, controls, capture parameters, gaps |
| Walk evidence | `live/walk-evidence.json` | rebases, builds/disposals, identical keys on return, holes |
| Integrated benchmark | `live/bench-live.json` | frame intervals, triangles, draw calls, residency |
| Captures | `live/c1..c5-*.png` | interior, boundary, new region, return, mobile controls |
| Rejected attempts | `live/attempt-1..3.png` | missing scene add; 45k-crown frame; density/height tuning |
| Design bible index | `AI-COLLABORATION/reference/DESIGN-BIBLE-INDEX.md` | three documents with SHA-256 and status |

## Revision 2 — correctness and polar

| Artefact | Path | Notes |
| --- | --- | --- |
| Correctness measurements | `live/r2-correctness.json` | resource ownership, merge completeness, holes, rebase log, ground equality, bench |
| Polar and global coverage | `live/r2-polar.json` | 100 % at seven fixtures, 1.12:1 polar subcell |
| Captures | `live/r2-1-interior.png`, `r2-2-after-rebase.png`, `r2-3-return.png` | same forest, after rebase, on return |
| Ownership transcript | `t_m6_spike2_5_ownership.txt` | 33 checks, positive polar gate |
| Stream transcript | `t_m6_spike2_5_stream.txt` | 39 checks |

## Revision 3 — ecology and geographic correctness

| Artefact | Path | Notes |
| --- | --- | --- |
| Ecology measurements | `live/r3-ecology.json` | two fixtures, extents vs reference, resource counts, not-claimed list |
| Wooded fixture | `live/r3-forest.png` | conifer/broadleaf mix from recorded woody cover |
| Open low-vegetation fixture | `live/r3-grass.png` | no trees; low cover only |
| High latitude | `live/r3-high-latitude.png` | anisotropic extents at 70°N (zero recorded cover) |
| Antimeridian | `live/r3-antimeridian.png` | wrap handled, extents exact |
| Revision 2 screenshot | `live/r2-1-interior.png` | absent from the tree at `61273da`; republished here |

## Revision 4 — allocation, kingdoms, geography, lifecycle

| Artefact | Path | Notes |
| --- | --- | --- |
| Revision 4 measurements | `live/r4-ecology.json` | five habitats, vertex error, eviction campaign, reset return |
| Captures | `live/r4-forest.png`, `r4-grass.png`, `r4-fungus.png`, `r4-mixed.png`, `r4-zero.png` | one per habitat |
| Allocation contract transcript | `t_m6_spike2_5_representative_r4.txt` | 13 arithmetic checks |

## Revision 5 — acceptance-candidate evidence

| Artefact | Path | Notes |
| --- | --- | --- |
| Candidate matrix | `AI-COLLABORATION/reference/R5-ACCEPTANCE-CANDIDATE.md` | what is verified, what is known-defective, what is unexecuted |
| Measurements | `live/r5-ecology.json` | corrected categories, recount equality, dual return, teardown |
| Captures | `live/r5-forest.png`, `r5-grass.png`, `r5-fungus.png`, `r5-mixed.png`, `r5-zero.png` | corrected categories |
| Allocation transcript | `t_m6_spike2_5_representative_r4.txt` | 15 assertions, dynamic total |
