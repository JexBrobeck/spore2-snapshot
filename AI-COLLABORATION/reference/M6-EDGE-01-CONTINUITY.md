# M6-EDGE-01 — mixed-resolution terrain continuity

**Branch:** `m6-edge-01-continuity`, from the exact diagnostic implementation `b27450c`. Codex's independent evidence `1da38bd` was not modified. Not merged, not accepted.

## Reproduction

Codex's pair exists in the deterministic zero-life plan: `c76:10:L7x9:64:255` (727.6 × 213.1 m, 8×8) against `c76:10:L10x11:513:1021` (90.9 × 53.3 m, 8×8). The seam is the coarse tile's hole boundary, which is exactly the fine tile's rectangle (hole a0=1,a1=2,b0=2,b1=4). Unconstrained disagreement per side: west 0.682 m, east 1.074 m, south 2.149 m, **north 7.0463 m** — Codex's 7.046 m.

**Discrepancy:** the two interpolated heights they recorded (227.540714 / 234.587036 m at cell axis 76.5015869140625) were not reproduced; sampling that cell axis here gives ≈231.89 / 230.14 m. The maximum disagreement matches, the sample line does not. No baseline was adjusted.

## Construction

`spike2/edge-continuity.js`: where two tiles meet with unequal metres-per-segment, the finer tile resamples the field at the coarser tile's grid positions along the shared line and interpolates, so its boundary polyline lies on the coarse piecewise-linear edge. A tile is constrained only where the line actually coincides with the neighbour's outer edge or one of its hole boundaries — without that test a coarse tile behind equal neighbours pulled a correct equal seam apart by 1.16 m during development. Equal-resolution pairs are untouched (8.6e-10 m). The plan is enumerated forwards and backwards with identical results, so the construction does not depend on tile order.

## Measured result

`tests/t_m6_edge01_continuity.js`: **10 passed, 0 failed**; worst seam after the fix 8.8e-11 m. The test asserts the defect on the unconstrained path and its removal on the constrained one, so the correction is demonstrated rather than claimed. 26 of 36 boundary vertices moved, maximum adjustment 7.046 m.

## Fidelity and secondary effects

Recorded terrain, declared field and rendered approximation stay separate: `constrainGrid` returns every adjustment and each tile records `edge{constrained,maxAdjust,perLine}`; `__live.edgeReport()` summarises. Normals and colours still come from the field, so shading at a snapped vertex is not recomputed from the adjusted surface. Vegetation placement, grounding and collisions still sample `gAt` (the field), so plants can sit up to ~7 m off the adjusted mesh on a constrained edge. Changing that would touch ecology and representative allocation, which this assignment excludes; it needs a decision.

## Not verified

No browser run: residency changes, ownership-mask changes, rebases and antimeridian wrap are reasoned from plan independence, not measured. No native performance measurement. Terrain fidelity at the seam is measured against the field, not against the recorded reference fingerprint.

## Revision 2

Retention now also depends on a deterministic boundary signature (neighbour identity, its subdivision, the shared span quantised, hole counts, wrap and corner participation), so a retained tile rebuilds when its boundary contract changes and not when it does not. Corner constraints shared by two lines take a deterministic mean and any spread above 1e-9 m is reported. Grounding uses the owned rendered triangle surface (`surfaceAt`, with holes returning no surface) for camera height and instance translation Y only; X/Z, rotation, scale, lineage and allocation are unchanged. `tests/t_m6_edge01_continuity_r2.js`: 18 passed, 0 failed, 32 constrained seams compared with worst 5.53e-10 m. 675 of 1,600 sampled positions (42.2%) differ from the unconstrained grid, mean 0.628 m, max 6.43 m. Still unexecuted: browser residency, rebase and mask changes, the five stationary fixtures, collision, and native performance.

## Revision 3

**Enumeration (A).** `sidesFor`'s single midpoint probe is gone. `intervalsFor` enumerates every shared interval per side: outer sides, hole edges that coincide with a neighbour's grid line, several neighbours on one side over different spans, and cell coordinates compared modulo W so a west side at `u = 0` meets an east side at `u = W`. Intervals are deduplicated and sorted, so nothing downstream depends on plan order. Of 484 intervals over 56 resident tiles, 256 are hole edges and 36 tiles have a side shared with more than one neighbour.

**Corners (B).** Averaging is removed. A vertex reached by two lines keeps one value only when the proposals agree within 1e-9 m; otherwise the configuration is reported in `unsupportedCorners` with every proposed value, and the coarser reference wins (ties by line name). The report never claims such a corner is continuous.

**Harness (C).** `tests/t_m6_edge01_continuity_r3.js` — 23 passed, 0 failed. It removes the per-tile break: **256 of 256 constrainable intervals** are compared, each against the neighbour's **emitted Float32 geometry** rebuilt here (own index diagonal, own hole skipping), worst residual 0.00 m. Negative controls: a 1 m perturbation of a second, previously untested boundary is caught (2.260 → 3.260 m); a neighbour level change with identical holes changes the signature; conflicting corners are reported and order-independent; a non-finite field value produces no silent adjustment; a synthetic coarse/fine pair straddling `u = 0 / u = W` is constrained across the seam.

**Grounding (D).** `surfaceAt` continues to interpolate the owned triangles; `surfaceFromPositions` now queries the emitted position/index arrays directly and the two agree to 1e-3 m at a triangle interior, with a hole returning null. The page's query is wrap-aware, returns the identity of the tile actually sampled, and diagnostics use a `probe` path that leaves the operational hit/miss counters untouched (`surfaceAt` probes; `surfaceAtMetered` counts; `surfaceStats()` reports). Per-line statistics now accumulate (they were previously always zero) and separate `proposedMax` from `appliedMax`.

**Changed expectation.** Revision 2's test asserted a conflicting corner resolved to the mean (10/20 → 15). That behaviour is precisely what the auditor rejected, so the test now asserts the unsupported report and the coarser value; the rest of that suite is unchanged (18 passed).

**Not verified.** No browser run: residency, rebases and mask changes are argued from signature and test evidence, not observed. The five stationary fixtures are not executed in Node. Collision is untouched. Instance X/Z, rotation, scale, lineage and allocation are unchanged; only translation Y follows the rendered surface. The chain check flags a directly constrained neighbour but does not propagate a full multi-level solution.
