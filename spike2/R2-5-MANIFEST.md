# Spike 2.5 — changed-file manifest

**Branch:** `m6-spike-2-5-scale`, based on `82c33dd` (cleaned Revision 3 tip). Not merged. Production untouched.

Staging rule for this milestone: explicit paths only, `git status --porcelain` checked before the commit. The
`tests/cal/` contamination from Revision 3 is not repeated (see `M6-SPIKE2-5-RECONCILIATION.md`).

## New implementation

| File | What it does |
| --- | --- |
| `spike2/scale.js` | The scale contract. Authoritative layer (144 × 72 grid, 2.5° steps, row centres, metres, counts-without-area) and presentation layer (units per cell, metres per unit, observer, vertical mapping, derived radius), with exact spherical cell areas, per-latitude footprints, float32 precision and three priced candidate architectures. Pure; no DOM, no RNG, no writes. |
| `spike2/sampling.js` | The terrain sampling contract. Three conventions (`cornerBilinear`, `cellCentredBilinear`, `nearestCell`), centre-error distributions by terrain type, coastal land/sea classification disagreement, boundary continuity, and the chosen contract as data. |
| `spike2/sampling-report.js` | Measures the three conventions on seed 424242 and writes `spike2/bench-sampling.json`. |
| `spike2/bench-sampling.json` | The measurements: 10,368 cell centres, 1,425 coastal cells, continuity rows. |

## Modified

| File | Change |
| --- | --- |
| `spike2/planet.js` | `heightAt` now samples at `(fi − 0.5, fj − 0.5)`, matching the continuous coordinate convention (cell centre at `i + 0.5`). This is the Track C fix: the old call averaged a cell with its eastern and southern neighbours, misclassifying 20.3 % of coastal cells. Docstring rewritten with the measured evidence; the false claim that the correction had already been applied is removed. |

Nothing else in `spike2/` changed in this milestone: `terrain.js`, `crowns.js`, `crownplan.js`, `pop3d.js`, `scene.js`
and `index.html` are byte-identical to `82c33dd` (checksums in the evidence directory).

## Tests

| File | State | Result |
| --- | --- | --- |
| `tests/t_m6_spike2_5_scale.js` | new | **60 passed, 0 failed** — contract vs simulator declarations, sphere identities, arc/chord, contradictions, candidates, production-window correction, purity |
| `tests/t_m6_spike2_5_sampling.js` | new | **32 passed, 0 failed** — convention behaviour, coastal classification, wiring, no simulation writes |
| `tests/t_m6_spike2_r3.js` | unchanged | **110 passed, 0 failed** on this branch |
| `tests/t_m6_spike2.js` | unchanged | **111 passed, 0 failed** on this branch |
| `tests/t_m6_spike1.js` | unchanged | **202 passed, 0 failed** |

No existing assertion was changed, restated or weakened in Spike 2.5. The sampling fix passed both prior suites without
editing them.

## Documentation

| File | What it holds |
| --- | --- |
| `AI-COLLABORATION/reference/VISUAL-008-M6-SPIKE2-5-SCALE.md` | Decision record: the R3 scale diagnosis corrected, the contract, measurements, three candidates, the decision, unresolved items |
| `AI-COLLABORATION/reference/M6-SPIKE2-5-RECONCILIATION.md` | Track A: remote `main` at `5011a3c`, the `tests/cal/` origin and removal, clean-manifest rule |
| `AI-COLLABORATION/reference/VISUAL-ACCEPTANCE-REGISTER.md` | Spike 2.5 row (appended) |
| `AI-COLLABORATION/renders/m6-spike2/r2-5/EVIDENCE-INDEX.md` | This milestone's evidence, metadata, reproduction |
| `AI-COLLABORATION/renders/m6-spike2/r3/EVIDENCE-INDEX.md` | Revision 3 evidence indexed retroactively, with the recovery table |

## Evidence

`AI-COLLABORATION/renders/m6-spike2/r2-5/` — three corrected captures, the sampling bench, five test transcripts, module
and screenshot SHA-256 sums, environment record. `AI-COLLABORATION/renders/m6-spike2/r3/benchmarks/` — the R3 page and
Node benches copied to the new evidence tree.

## Not changed

Simulation (`sim.js`, `cells.js`), saves, reference hashes, the canonical renderer (`vis3d-*`), production entry points,
`main`. No merge, no deployment, no threshold change, no self-acceptance.

---

## Continuation (after the contract review) — Track D–G implementation

| File | State | What it does |
| --- | --- | --- |
| `spike2/stream.js` | **new** | Observer-relative, distance-based streaming: metre bands, target-size subdivision pruned to the disc, origin rebasing, geographic keys independent of the origin, LRU disposal with reported evictions, antimeridian and pole handling. Pure. |
| `spike2/distribute.js` | **new** | Habitat-constrained, deterministic clustering of a recorded count: 2–5 grove centres, water/outside rejection, `placed + residual == count`, `doubleCounted == 0`. Pure. |
| `spike2/radius-study.js` | **new** | Five experimental radii priced on the same arithmetic (cell footprint, relief/cell, walking time, implied vegetation spacing, band composition, float32 spacing). |
| `spike2/fidelity-report.js` | **new** | Three seeds × four difficult regions: between-centre field error, chord sag, ground intersection, camera separation. |
| `spike2/bench-radii.json` | **new** | Output of the radius study. |
| `spike2/bench-fidelity.json` | **new** | Output of the fidelity harness. |
| `tests/t_m6_spike2_5_stream.js` | **new** | 38 checks: bands, bounds, continuous walking, rebasing, deterministic return, disposal, antimeridian, poles, purity. |
| `tests/t_m6_spike2_5_distribute.js` | **new** | 23 checks: determinism, habitat, accounting identity, clustering, no fabricated population, purity. |
| `AI-COLLABORATION/reference/VISUAL-008-M6-SPIKE2-5-SCALE.md` | appended | The continuation: radius table, fidelity table, distribution and streaming measurements, honest visual status, open items. |
| `AI-COLLABORATION/reference/M6-SPIKE2-5-RECONCILIATION.md` | corrected | `tests/cal/`: 6 → 94 (+88) → 6 (−88); the earlier "82" replaced with `git ls-tree`/`--diff-filter` counts. |
| `AI-COLLABORATION/reference/VISUAL-ACCEPTANCE-REGISTER.md` | appended | Continuation row for the register. |
| `AI-COLLABORATION/renders/m6-spike2/r2-5/` | extended | New test transcripts, the two new benches, refreshed module checksums, index rows. |

**Unchanged:** the renderer (`scene.js`, `terrain.js`, `crowns.js`, `pop3d.js`, `index.html`) — the streaming and
distribution models are not wired into the page in this delivery, and no capture is claimed for them. The scale contract,
the sampling fix and `planet.js` from the previous delivery are unchanged except for checksum re-recording.

---

## Correctness hardening (Tracks A–D, after `24e2a39`)

| File | State | What it does |
| --- | --- | --- |
| `spike2/distribute.js` | corrected | `elevAt` routes through the cell-centred sampling contract instead of a half-shifted `heightAtCell`. |
| `spike2/stream.js` | extended | `resolve` (parent-child replacement with hole rectangles), `covers`, `duplicateProbe`, `coverageLeaves`, `coverageFraction`, `planBudgeted` (nearest-first), `planStable` (hysteresis), band-edge admission within half a subcell diagonal. |
| `spike2/representative.js` | **new** | Representative vegetation layer: recorded abundance, habitat distribution, representative density, materialized geometry kept separate; presentation-labelled; largest-remainder species allocation; duplicate ownership measured. |
| `spike2/scale.js` | extended | `cellAreaMetres2At(j, radiusMetres)` — exact spherical cell area for an experimental radius. |
| `spike2/ownership-report.js` | **new** | Reproducible benchmark entry point for Tracks B/C/D. |
| `spike2/bench-ownership.json`, `spike2/bench-representative.json` | **new** | Outputs of the above. |
| `tests/t_m6_spike2_5_habitat.js` | **new** | 8 checks, Track A, with a test-local independent bilinear reference. |
| `tests/t_m6_spike2_5_ownership.js` | **new** | 28 checks, Tracks B and C. |
| `tests/t_m6_spike2_5_representative.js` | **new** | 22 checks, Track D. |
| `tests/t_m6_spike2_5_stream.js` | amended | Band-edge expectation now allows the half-diagonal admission rule; 39 checks. |
| `AI-COLLABORATION/reference/EMERGENT-COSMOS-001.md` | **new** | Track H: the supplied design document, published unchanged as a documentation-only addition. |
| `AI-COLLABORATION/reference/VISUAL-008-M6-SPIKE2-5-SCALE.md` | appended | Tracks A–D results and the explicit non-delivery of E–G. |
| `AI-COLLABORATION/reference/VISUAL-ACCEPTANCE-REGISTER.md` | appended | Correctness-hardening rows. |
| `AI-COLLABORATION/renders/m6-spike2/r2-5/` | extended | Seven test transcripts, two benchmarks, index rows. |

**Suites (Node):** scale 60, sampling 39, stream 39, distribute 23, habitat 8, ownership 28, representative 22 — all
passing. **Not delivered:** Tracks E, F, G — no live prototype, no capture, no integrated performance claim.

**Status of `EMERGENT-COSMOS-001.md`:** a long-term design proposal authored by the independent auditor, published as
documentation only. Nothing in it is implemented, and its content is unchanged.

---

## Live slice, ownership corrections and Design Bible

| File | State | What it does |
| --- | --- | --- |
| `spike2/live/index.html`, `spike2/live/main.js` | **new** | Experimental metre-scale renderer: recorded geography through the Track A contract, streamed tiles, hole-aware meshes, generated sub-cell relief, representative vegetation, walking, origin rebasing, disposal, deterministic return. `?bench` and `?pace` are capture parameters. |
| `spike2/stream.js` | corrected | Band admission is now a conservative rectangle/disc intersection instead of a centre test; `distanceMetres` is the nearest point of the subcell. |
| `tests/t_m6_spike2_5_ownership.js` | extended | 31 checks: adds polar coverage (measured 12.7 %, pinned below 50 %) and the 573:1 polar aspect. |
| `AI-COLLABORATION/reference/LIFE-001.md` | **new** | Supplied design document, 31,190 bytes, SHA-256 `a2cfb2cb…3e827d`. |
| `AI-COLLABORATION/reference/CIV-001.md` | **new** | Supplied design document, 32,789 bytes, SHA-256 `4172c7cf…f661d3ad2`. |
| `AI-COLLABORATION/reference/EMERGENT-COSMOS-001.md` | verified | 21,337 bytes, SHA-256 `673cb119…5a6474`, matching the supplied digest. |
| `AI-COLLABORATION/reference/DESIGN-BIBLE-INDEX.md` | **new** | Index and status of the three proposals. |
| `AI-COLLABORATION/renders/m6-spike2/r2-5/live/` | **new** | Five captures, three rejected attempts, walk evidence, integrated benchmark, README. |

**Published:** `m6-spike-2-5-scale` — `9bfe28d` (design document), `c773f96` (Tracks A–D).

**Open defect:** polar near-band coverage is 12.7 % at 89.9° (573:1 subcells). A polar-aware subdivision is required.

**Not delivered:** native-rig performance, other biomes, and any claim of hardware smoothness.

---

## Revision 2 — correctness, polar and Design Bible continuation

| File | State | What it does |
| --- | --- | --- |
| `spike2/live/main.js` | reworked | Tile-owned vs shared resources, non-indexed merge sizing, hole-aligned grids, mask-signature rebuilds, transform-only rebasing, single-shot benchmark, test hooks (`advance`, `selfTest`, `rebaseLog`). |
| `spike2/stream.js` | corrected | Anisotropic per-axis subdivision, observer-width cell sizing, duplicate-free wrapped columns, axial containment/holes/leaf expansion. |
| `tests/t_m6_spike2_5_ownership.js` | rewritten | 33 checks; coverage from independent point sampling at seven fixtures including both poles; polar known-defect gate replaced by a positive one. |
| `tests/t_m6_spike2_5_stream.js` | amended | Key format accepts axial levels. |
| `AI-COLLABORATION/reference/COSMOS-001.md`, `MYSTERY-001.md`, `COSMOS-002.md` | **new** | Supplied documents, byte-identical to the supplied SHA-256 digests. |
| `AI-COLLABORATION/reference/PLAYER-001.md` | **new** | Copied from the existing `docs/player-001` blob `13748c89…`, not reconstructed. |
| `AI-COLLABORATION/reference/DESIGN-BIBLE-INDEX.md` | extended | Six documents with digests and status. |

**Open:** Track C (ecological integration — `representative.js` still does not drive placement) and Track F (other biomes).
**Not claimed:** hardware performance; the native Intel UHD 630 rig was not used.

---

## Revision 3 — ecology, anisotropic rendering, exact ownership, lifecycle

| File | State | What it does |
| --- | --- | --- |
| `spike2/live/main.js` | reworked | Runs 3 simulated years, reads recorded covers, per-tile ecology, anchored geometry with one transform, dyadic hole-aligned grids, instanced-buffer disposal, extents probe, separate recorded/estimated/presented reporting. |
| `spike2/representative.js` | extended | `localRepresentatives` — tile-scoped extension of `planCell` with the same allocation and presentation labels. |
| `spike2/stream.js` | corrected | Both axes compared for ownership; exact union area replaces 8×8 sampling. |
| `AI-COLLABORATION/reference/MORPH-001.md`, `MASTER-001.md` | **new** | Byte-identical to supplied digests and Git blobs. |
| `AI-COLLABORATION/reference/DESIGN-BIBLE-INDEX.md` | consolidated | All nine documents, digests, status. |
| `AI-COLLABORATION/renders/m6-spike2/r2-5/live/r3-*.png`, `r3-ecology.json` | **new** | Two ecology fixtures plus high-latitude and antimeridian captures and measurements. |

**Open:** fungal, coastline and mountain environments; grass-blade geometry; context-loss restore; native performance.

---

## Revision 4 — allocation contract, kingdoms, geography, lifecycle

| File | State | What it does |
| --- | --- | --- |
| `spike2/representative.js` | corrected | Normalised weights, budget cap, zero/invalid cover handling, full-key hash, lineage separate from model, status counts. |
| `spike2/live/main.js` | corrected | Two-kingdom catalogue, grass model, anchor-frame extents, wrapped `toLocal`, vertex probe, split plan/resolve timings, five habitat fixtures. |
| `tests/t_m6_spike2_5_representative_r4.js` | **new** | 13 independent arithmetic checks for the allocation contract. |
| `AI-COLLABORATION/reference/{ART-001,EMERGENCE-001,AUDIO-001}.md`, `AI-COLLABORATION/BUILD-PROCESS-001.md`, `AGENTS.md` | **new** | Supplied documents, byte-identical to supplied digests and blobs. |

**Open:** context-loss restore, 64-subdivision ownership cap, walk-back return, triangle-intersection continuity.
