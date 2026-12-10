# Evidence — COGNITION A00 preparation (review, plan, worker dispositions)

Research only. 2026-12-10. No A00 implementation, no R2, no training, no production change.

| Field | Value |
|---|---|
| base pin | `e6979ab40eaafd3f9aee947bce54b9ca9004ca59` |
| branch | `research/cognition-a00-plan-001` |
| Python | 3.11.9 (CPython, Windows-10-10.0.26300-SP0) |
| Node | v22.13.0 (win32 x64) |
| qualified runtime | **not used and still owed** (Linux Node 24.23.0, Acorn 8.19.0) |

## Files

| File | What it is |
|---|---|
| `controls-python-3.11.9.json` | Raw output of the received `independent_controls.py`, unchanged, on CPython 3.11.9 |
| `locus-and-layout-node-22.13.0.json` | Raw output of the new Node check of the canonical key, variates, layout counts and production prefixes |
| `cross-runtime-float-diff.txt` | Comparison of my run with the claimed CPython 3.13.5 results |
| `legacy-three-paths-node-22.13.0.json` | A00-01 harness shape: 8 cells × 250 cases × 3 production functions |
| `legacy-three-paths.err` | Its stderr (empty) |
| `../../research/cognition-a00-plan-001/tools/verify_locus_and_layout.js` | The Node check (takes the repo root as its only argument) |
| `../../research/cognition-a00-plan-001/tools/verify_legacy_three_paths.js` | The A00-01 harness check (takes the repo root) |
| `../../research/cognition-a00-plan-001/tools/compare_control_results.py` | The comparison tool (takes the claimed file and mine) |

## Commands

```
python independent_controls.py > controls-python-3.11.9.json
node tools/verify_locus_and_layout.js <tree at e6979ab> > locus-and-layout-node-22.13.0.json
node tools/verify_legacy_three_paths.js <tree at e6979ab> > legacy-three-paths-node-22.13.0.json
python tools/compare_control_results.py <claimed control-results.json> controls-python-3.11.9.json
```

## Results

1. **Control program: PASS on a second runtime.** 9 positive cases, 7 plants, 16 rows, every row id
   present, each plant rejected with its named code.
2. **Cross-version floats: 46 differences, largest 2.22e-16, zero verdict changes.** This supports
   the same-runtime rule and shows why "exact" cannot be claimed across runtimes.
3. **Locus key portable.** Example key
   `["spore2-locus-rng-v1","constructed-control-v2","ff-shared",0,0,0,["in",0,0],"decision",null]`,
   SHA-256 `f47012c43df3240f27995c711d7dd6e6304b5bc1f2f028cad68ea97e9e60bfa4`, variate
   `0.9548351029497552`. The two `arch-specific` `["rec",0,0]` values match the package exactly.
4. **Layout counts match** the package for all five arms, and `17H+2` holds at H = 3, 4, 6, 8, 12.
5. **Production prefixes:** senses on 8/10/12/14 at nh 3/4/6/8 (8/8/10/12 with `soc = 0`);
   `traceSpan` 2/2/2/5.
6. **Production `brainRun` at nh=12 does not reject:** finite output `[0, 0.5]` on a zero 206-length
   array. Out-of-range hidden writes are dropped and other blocks are read as inputs.
7. **A00-01 harness shape: 6,000/6,000 exact comparisons.** 8 cells (prefixes 3/4/6/8 × F32/F64) ×
   250 deterministic cases × 3 functions (`brainRun`, `think`, `forward`), max difference 0, with
   extreme, cancellation, signed-zero and reused-buffer cases. Function digests `d728c1ac`,
   `a402841b`, `eac27997` equal the R1 values. This proves the harness shape and the agreement of
   the three production paths; it is not an A00 gate result, and it is on Windows.
8. **`compare.js` has no mismatch-dependent exit** (source reading at the pin, line 88-96): it logs
   only. This confirms the received disposition and is why A00-09 asserts numbers in-process.

## What this evidence does not establish

- It does not show the A00 evaluator works, because no evaluator exists.
- It does not qualify any runtime, browser or platform.
- It does not support any claim about training, held-out performance, statistical power or
  biological homology.
- It does not change or re-open R1, R1a, R1b or R1c.

## Containment

All evidence files are new. No covered evidence changed. `research/cognition-001/**` and
`research/cognition-design-001/**` are unmodified.
