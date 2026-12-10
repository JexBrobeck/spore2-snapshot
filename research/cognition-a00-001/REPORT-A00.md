# REPORT-A00 — bounded candidate (stages I1–I3)

Research only. No production change, no R2, no training, no G0, no Worker implementation.
Base `e6979ab40eaafd3f9aee947bce54b9ca9004ca59`. Branch `research/cognition-a00-001`.

**Status: candidate delivered for independent review. A00 acceptance is PENDING the qualified
runtime.** Windows was used for development and cross-checking, as authorized.

## 1. Result

| Gate | Subcases | Result |
|---|---:|---|
| A00-01 legacy numerical oracle | 15 | PASS |
| A00-02 information contract | 20 | PASS |
| A00-03 layout | 21 | PASS |
| A00-04 observation replay | 8 | PASS |
| A00-05 reused instance | 9 | PASS |
| A00-06 numerical controls | 6 | PASS |
| A00-07 randomness and budgets | 30 | PASS |
| A00-08 persistence | 15 | PASS |
| A00-09 injury and isolation | 11 | PASS |
| A00-10 execution and evidence | 12 | PASS |
| **Total** | **147** | **10/10 PASS** |

Runner: `node research/cognition-a00-001/tests/run-a00.js`. Each gate runs as its own subprocess.
Exit codes, signals and raw stdout/stderr are preserved with their hashes in
`manifest.json`. The run is marked `prepublication`, not a commit run.

## 2. What A00-01 actually compared

- 4 prefixes (3, 4, 6, 8) × 2 precisions (F32, F64) × 250 cases = **2,000 cases per function**.
- Three production functions extracted from their own files at run time: `sim.js` `brainRun`,
  `closeup.js` `think`, `persons.js` `forward`. **6,000 exact output-pair comparisons**,
  `Object.is`, zero mismatches, maximum absolute difference 0 in every cell.
- Function digests: `brainRun` `d728c1ac…`, `think` `a402841b…`, `forward` `eac27997…`, equal to the
  values R1 recorded at the pin.
- The battery is frozen: `fixtures/battery-hashes.json` holds one hash per cell, and A00-01 fails if
  the generated battery drifts.
- Signed zero: a constructed case produces a `-0` turn; the discrimination control shows a
  canonicalised `+0` is a mismatch under `Object.is` with zero absolute difference (ruling G3).
- B1 at H=8: three seeded 48-step sequences compared, step by step, against frozen R1c
  `brain-b1.js`, including a partial mask, a disabled mask and a counter check.

## 3. What the other gates show

- **A00-02:** the production sensory adapter is reproduced independently: `prod-mask` equals
  `Sim.senseMask` for all 8 (prefix, social) combinations, with 8/8/10/12 senses without social
  capability and 8/10/12/14 with it. The adapter path through a real raw observation matches the
  production evaluator at every prefix.
- **A00-03:** every registered kind's offsets and counts are checked against `17H+2` and `H²`; the
  last F12 input weight and output bias are probed; short, extra, truncated and inherited-key kinds
  are refused.
- **A00-04:** two arms with byte-equal observations and opposite truths are rejected before any
  score; duplicate runs hash equal; a one-value change changes the hash.
- **A00-05:** A = 8→3→6→4→8 with an evaluation at each transition, against an independent state
  reference; after a shrink the inactive slots are zero, so growth has no old history (G1); two
  results own separate state arrays.
- **A00-07:** all 12 received vectors reproduce exactly; 9,952 shared feed-forward matches across
  five pairs; 138 draws for B1-Z with no recurrent locus; free-vs-expected mutation counts kept
  apart.
- **A00-08:** round trip at all five widths with exact continuation; terminal counter storable but
  not startable; genome-only records refuse continuation; Float32 overflow and false f32
  declaration are separate codes; B1-Z with a nonzero recurrent weight is refused.
- **A00-09:** a constructed three-node injury with an independent recipient history; the released
  node emits zero and only new input activates it; partial masks attenuate once; inactive and fully
  disabled sources are separate cases.

## 4. What this does not show

- It does not qualify any runtime. Windows and Node v22.13.0 only.
- It does not make A00 accepted. The ten gates passed here; acceptance needs the qualified Linux
  run and independent review.
- It does not use the 250-case battery as a statistical claim. It is a design minimum.
- It does not touch, revise or re-open R1, R1a, R1b or R1c.
- It does not implement R2a, training, G0 or any Worker contract.

## 5. Deviations from the plan, and why

| Item | Plan | Delivered | Why |
|---|---|---|---|
| A00-01 cases | 8 cells × 250 | 8 cells × 250 × 3 functions | The spec requires each extracted production function |
| Battery storage | frozen JSON of every case | generator plus frozen per-cell hashes | 2,000 cases × 138 weights would be roughly 10 MB of JSON; the generator is versioned and its hashes are frozen instead |
| A00-05 grow rule | proposed "read the old value" | zero history after a shrink | Ruling G1 rejected the proposal |
| Precision fields | `parameterPrecision` | adds `accumulationPrecision`, `statePrecision` | Without them a record cannot state what it did |
| Plant count | 18 | 24 | Reconciliation added coverage; no count was chased for its own sake |

## 6. Next

Independent review of this candidate, then the qualified Linux run. No automatic transition to R2.
