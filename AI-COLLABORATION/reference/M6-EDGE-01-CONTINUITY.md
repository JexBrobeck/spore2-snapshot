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
