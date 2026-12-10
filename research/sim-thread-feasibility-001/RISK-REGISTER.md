# Risk register — simulation worker feasibility

Research only. Base pin `4dc39a828d4179ed114985a6391d5a3d6cd37180`.
Likelihood and impact are judgements, not measurements. No risk below is mitigated by this document.

| ID | Risk | Likelihood | Impact | Detection | Mitigation |
|---|---|---|---|---|---|
| R01 | Two steppers exist for one world (main thread and Worker), so the RNG stream is advanced twice | Medium | Critical | Fingerprint divergence at the first checkpoint; duplicate `tick` on two frames | One authority per world; expose no step function to presentation; negative control N1 |
| R02 | Command reordering changes outcomes, so a replay of the same actions differs | Medium | High | Negative controls N1, N2; seeded replay of a recorded command log | Per-epoch `seq`, apply only at boundaries, reject `seq <= lastApplied` |
| R03 | Half-step transaction crossing threads: the completing call is applied to the wrong world or twice | High if D2 is ignored | Critical | `system.t` and per-world step counts disagree; the atomicity suite's duplicate-advance arms | Keep the transaction entirely inside the Worker; save only at a completed boundary with `_jd` |
| R04 | Stale frame paints an old world after a load or reset | High | High | Epoch mismatch counters; a frame with an old `epoch` reaching the canvas | Epoch bump on load/reset, discard by epoch before `seq` and `base`; negative control N4 |
| R05 | Save captured mid-transaction produces a record that replays differently | Medium | High | `tests/t_determinism.js` equivalent through the boundary; negative control N3 | Save at a boundary, include `_jd`, compare to a straight run, keep the existing identity hash |
| R06 | Worker failure leaves a partially mutated world that is resumed as if healthy | Medium | Critical | `onerror` with a tick that never completed; mismatch after restore | Never resume: freeze, new Worker, restore from save; no retry of a partially applied step |
| R07 | Message copying dominates and the design is slower than today | High | High | Measurement plan M3 versus M1 | Measure first; deltas and one transferable layer; abandon the split if the net is negative |
| R08 | Input latency grows because commands wait for a boundary at x1 | Medium | Medium | Measurement plan M4 at 4 and 64 steps a second | Apply `pause` immediately; cap command latency; consider a boundary at every step at low speeds |
| R09 | Close-up authority stays on the main thread and diverges from the Worker's lineage state | High if unresolved | High | `feedBack` outcomes differ from the Worker's weights; promotion mismatch | Either move the close-up domain in, or declare it a second authority with a one-way, recorded promotion message |
| R10 | Save size grows because snapshots now carry more copies | Low to medium | Medium | Measurement plan M6, before and after | Keep `snapshot()` packing; send only what the save needs; never store frames |
| R11 | Multi-world instances multiply workers and memory | Medium | Medium | Measurement plan M5 with 1 and N worlds | One worker per world, or one worker with N worlds; measure both; cap the count |
| R12 | Determinism claims are made from a single run or from a warm cache | Medium | High | Missing seeds, runtimes or fixture hashes in a report | Require same runtime, same seed, same fixtures, repeated runs, and the exact commands in the record |
| R13 | Browser requirements break (module loading, COOP/COEP, older desktop) | Low while SharedArrayBuffer is not used | Medium | Loading the Worker in the target browser | Keep classic `sim.js` loadable as a module; no isolation headers; test the declared desktop baseline |
| R14 | Tests become asynchronous and silently stop asserting the old properties | High | High | Test names pass while checkpoints drop | Keep the existing suites runnable headless through a step-count adapter; assert the same fingerprints, not the same call shape |
| R15 | The design is read as a performance claim ("threading makes big populations cheap") | High | Medium | Language in later proposals | State explicitly that threading only moves work; the measurement plan decides |

## Standing constraints for any successor

1. No production change before an accepted spike and an accepted contract.
2. No `SharedArrayBuffer` without a separate decision and its own threat model.
3. No save-format change in the first spike.
4. No claim of measured speed, transfer cost or memory without the numbers, the runtime and the
   fixture hash in the same record.
