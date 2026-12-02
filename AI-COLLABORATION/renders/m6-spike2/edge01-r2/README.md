# M6-EDGE-01 revision 2 — evidence

Base: `4cf19e8` (reviewed corrective implementation). Node only; no browser run.

| File | Contents |
| --- | --- |
| `continuity-r1.txt` | Revision 1 test re-run on this tree: 10 passed, 0 failed. Reproduces 7.0463 m north, 0.6821 west, 1.0743 east, 2.1488 south unconstrained; 26 of 36 boundary vertices moved. |
| `continuity-r2.txt` | Revision 2 test: 18 passed, 0 failed. 32 constrained seams compared (worst 5.53e-10 m), multi-neighbour edge, corner conflicts, signature change with unchanged holes, retention stability, antimeridian, rendered-surface queries. |
| `grounding.txt` | Lattice sample of the constrained `c76:10:L10x11:513:1021` surface against the same grid sampled from the unconstrained field: 675 of 1600 positions (42.2%) move, mean 0.628 m, max 6.43 m at sample points; max vertex adjustment 7.0463 m; 0 corner conflicts. |

Reproduce: `node tests/t_m6_edge01_continuity.js` and `node tests/t_m6_edge01_continuity_r2.js`.

Not executed: the five stationary fixtures (ecology only builds in the browser page), residency/rebase/mask changes in a live page, native performance, and any independent comparison against Codex's verifier.
