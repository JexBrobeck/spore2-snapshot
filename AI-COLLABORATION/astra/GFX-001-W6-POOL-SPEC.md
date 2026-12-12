# GFX-001 W6 | Conditional pool prototype for Q6

Candidate at base 96621343a88f606a15ce3c67a7aba253ddcc6926. No renderer integration.
R2 §§5.1–5.4 supply the high envelope. R3 §§4.1–4.4 and disposition Q4 make reservations
conditional, forbid transition overruns and protect placement. Coefficients below are
proposals for Freebuff and auditor review under D-J. No policy approval is implied.

## Ledger

One ordered row per candidate, grouped by stable id outside the allocator. Pass a selected
row index or -1. Represent an inspected individual by a distinct row within its animal
batch class, keeping all other rows and the same partition for the baseline comparison.
Zero instances means absent. Allocate capacity only. The renderer may spend less, must
log actual triangles and calls beside allocations, and must never invent geometry to fill
a reservation. An effects-only reservation cannot expand beyond 1000.

| Kind | Triangle reservation | Draw reservation |
|---|---:|---:|
| 0 terrain | 10000 | 1 |
| 1 water | 1000 | 1 |
| 2 plants | 6000 per lineage up to 18000 | one per lineage |
| 3 fungi | 2000 per form up to 4000 | one per form |
| 4 animals | 22000 shared | 13 shared categories |
| 5 effects | 1000 | 1 |
| 6 settlement | no identity floor | one per merged candidate |

With 3 plants, 2 fungi and all core classes, reserve 56000/21. High leaves 79000/27
of 135000/48. Low conservatively retains the same identity reservations and has 32000/19
of 88000/40. Mid policy is unresolved (W1 F2). The class floor is shared equally within
each present class, indivisible units going to earlier ids. Missing reservations return
to the pool. Extra lineages require extra calls. Infeasible inputs return false, in which
case discard the entire output. Never silently drop a present species. The caller must
submit a single combined row set for transitions, never independently spend both budgets.

## Distribution

All coefficients are in vis3d-pool.js policy. For each eligible row compute
distance weight × sqrt(max(.0001, projected area fraction)) × importance / sqrt(instances).
Area is clipped projected silhouette area divided by viewport area. Distance in tile units
to the candidate centre is near through 10 (2), mid through 22 (1), far beyond (0.4).
Importance is selected 4, followed 2, inspected 1.5, ambient 1, first match wins.
Density discounts large groups at equal footprint. Normalize by the sum, round each
share down to 100 triangles and hold the residue unused. Spare calls remain unspent
unless needed by the submitted batch list. No adjustment to force a test result.

Use the previous band vector for the same ids, null on reset. Moving outward changes
bands above 11 and 24.2, inward at or below 9 and 19.8. Camera controller should wait
six stable frames after movement, except selection applies next frame. Stable means
no input and under 0.01 tile units of camera motion and 0.1 degrees of angular motion
per frame. These scheduling rules belong to the future caller. No instance reductions
for near, followed or selected rows. Far-only labelled billboards. Keep placement fixed
and record submitted/planned per lineage per frame. This prototype changes no instances.

## Verification and limits

Run node tests/t_vis3d_pool.js. Two independent output buffers from storage(n) are
required when carrying band history. Input rows, stable order, selected index, tier and
history define determinism. Full fixtures exercise three organism selections at both
tiers. The high animal row rises from 12600 to 28000 and low from 8400 to 14600.
These are capacities. Actual mesh spending and end-to-end benefit remain unmeasured.
A single unconstrained bidder already receiving the entire remainder cannot gain 25%.
Treat saturated or unsupported selections as unresolved for integration. Do not multiply
a result after allocation or claim a universal guarantee from the six fixture comparisons.

The Node probe warms the allocator, forces GC before measurement, rejects subsequent
collection and checks two 500000-call windows with a 16 KiB noise bound each. The
source guard checks both hot functions for allocation syntax. The Windows Node 26.15
sample showed 14000 and 2872 bytes of heap movement. No explicit per-call object or
array creation was found. Heap deltas include harness and engine activity and cannot
prove zero bytes per call. No runtime admission or browser allocation claim.
