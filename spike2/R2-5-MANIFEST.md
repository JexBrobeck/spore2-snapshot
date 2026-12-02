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
