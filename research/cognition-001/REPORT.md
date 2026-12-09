# COGNITION-001 R1 — feasibility spike report

Branch: `research/cognition-001-r1`
Parent (full SHA): `4dc39a828d4179ed114985a6391d5a3d6cd37180` (main, reviewed)
Date: 2026-12-09

Exploratory research. **Not** authorization to replace the current brain. No production file, no existing test runner, no reference hash, no save format and no layout-shell file was changed.

## 1. What is here

```
research/cognition-001/
  INVENTORY.md                  C0: consumers, duplication, compatibility boundaries
  REPORT.md                     this file
  run.sh                        exact commands
  lib/dims.js                   dimensions and checks (fails loudly)
  lib/brain-b0.js               B0: pure, source-equivalent evaluator
  lib/brain-b1.js               B1: bounded recurrent evaluator
  lib/integrity.js              per-individual mask over the eight hidden nodes
  lib/genome.js                 seeded creation, mutation, copy, serialization
  lib/tasks.js                  three bounded tasks
  lib/oracle.js                 the product's own evaluator, taken from sim.js at run time
  lib/tests.js                  13 controls
  lib/experiment.js             B0/B1, intact and damaged, train and held-out
  results/experiment-results.json
  results/tests.log
  results/experiment.log
```

## 2. Exact commands

```
cd <worktree of research/cognition-001-r1>
node research/cognition-001/lib/tests.js
node research/cognition-001/lib/experiment.js
bash research/cognition-001/run.sh          # both, plus the production-diff check
```

Node 22.13 (no dependencies beyond the repository). The code reads `sim.js` with `require` and with `fs`, and nothing else outside `research/cognition-001/`.

## 3. C1 — the pure brain interface

**B0** is the current network: 14 senses in, 8 hidden slots, 2 outputs, the product's weight layout, `tanh` hidden, `tanh` + logistic outputs, output sums over all eight slots. It adds three things and nothing else: the hidden buffer comes from the caller, a per-node integrity mask scales each node, and every length, dimension and value is checked.

**B1** keeps B0's inherited block and adds an explicit 8 × 8 recurrent matrix (a second, separate parameter block). State is one `Float64Array(8)` returned to the caller; every value is a `tanh` output, so the state is bounded to [-1, 1]. With the recurrent block at zero, B1 equals B0 bit for bit (control C1.3).

| | B0 | B1 |
| --- | --- | --- |
| parameters | 138 | 202 |
| runtime state | 8 floats | 8 floats (+ step counter) |
| multiply-adds per call, `nh = 8` | 284 (counted) | 428 (counted) |
| measured, 50 000 calls | 994.0 ns/call (1,005,998 calls/s) | 1456.1 ns/call (686,782 calls/s) |

Timing is one process, Chromium-free, Node 22 on this machine. Warm-up matters: an earlier run of the same code gave 1291 ns and 1427 ns per call, so treat the ratio (B1 ≈ 1.3–1.5 × B0) as the result and the absolute numbers as indicative.

**Source equivalence.** The product does not export `brainRun`, so the test extracts the function text from `sim.js` at run time and evaluates it with the product's own scratch buffers and `BRAIN` object. A SHA-256 of the extracted text is recorded (`d728c1ac…`); if `sim.js` changes, the oracle changes with it and the test compares against the new source. 500 random genomes and inputs at `nh` 3, 4, 6, 8 give identical outputs (`Object.is`, so `-0` and `NaN` are not hidden).

**Runtime used.** Host: MINGW64 (Windows) x86_64. Node `v22.13.0`. The prescribed qualified runtime (Linux x64, Node 24.23.0, Acorn 8.19.0) is **not available** on this machine and was not imitated: see `INTEGRATION-PREP.md`. Bit-exactness is therefore established **on this runtime, in one process**, which is the case that matters for the claim "B0 is the product evaluator": both sides run the same engine `Math.tanh`. A different engine version may move the last bit of `tanh`; that would move both sides together, and the oracle would report it rather than hide it. A run of these controls on the qualified Linux host is still owed.

**Precision.** Inherited weights are `Float32Array`, as in `sim.js:663-690` and as saved. B0 keeps them `Float32Array` and reads them into double accumulators, and its hidden buffer is `Float64Array`, exactly as the product's `_h`/`_bh`. No `Math.fround` and no float16 anywhere.

### 3.2 The three production evaluators, compared

The product writes the same forward pass three times. Each function was taken from its own file at run time and given that file's own buffers, then compared on 1000 random genomes and inputs at `nh` 3, 4, 6, 8 (`lib/compare.js`, `results/compare.log`).

| pair | Float32 weights (the inherited kind) | Float64 weights |
| --- | --- | --- |
| `sim.js` `brainRun` vs `closeup.js` `think` | 1000/1000 exact | 1000/1000 exact |
| `sim.js` `brainRun` vs `persons.js` `forward` | 1000/1000 exact | 1000/1000 exact |

Largest difference found: 0.0. Function SHA-256: `brainRun` `d728c1ac…`, `think` `a402841b…`, `forward` `eac27997…`.

**No numerical difference exists today.** The three copies differ in style only: `brainRun` writes module scratch and returns nothing; `think` writes a caller buffer and returns the scratch; `forward` allocates a fresh array on every call. The arithmetic order and the activations are the same. Nothing was reconciled or rewritten; the check is here so that a future change to one copy is caught.

## 4. C2 — functional lesions

The mask is one float per hidden node in [0, 1], held beside the genome. `nh` is untouched, no weight is edited, and the mask scales only what a node emits, so a disabled node contributes exactly `+0` including its bias-driven activation. In B1 a disabled node's state slot becomes zero in the same step, so it cannot speak again through the recurrence.

### 4.1 Controls — 13 of 13 pass

| control | result |
| --- | --- |
| C1.1 B0 all-intact equals the product evaluator, 500 cases, nh 3/4/6/8 | pass (exact) |
| C1.2 an all-ones mask equals no mask | pass (exact) |
| C1.3 B1 with zero recurrence equals B0, 200 cases | pass (exact) |
| C1.4 runtime state is returned, never written into the caller's state or genome | pass |
| C2.1 a disabled node emits exactly zero; its bias and weights no longer count; 0.5 halves the emission | pass |
| C2.2 a recurrent lesion clears the node's state, and its weights and recurrent column no longer change any later output | pass |
| C2.3 different lesion locations give different task outcomes | pass (intact 3.750, node0 off 0.000, node3 off 5.125, node6 off 4.625) |
| C2.4 a lesion changes neither the genome nor an independent sibling | pass |
| C2.5 the same seed and state replay identically | pass (exact) |
| C2.6 wrong dimensions, out-of-range masks and non-finite weights or inputs throw `COG-*` | pass (9 cases) |
| C2.7 genome and state round-trip (JSON) preserves continuation, value for value | pass |
| C2.8 B0 and B1 are independently selectable (138 and 202 parameters) | pass |
| C2.9 sensory loss is expressible: a zeroed sense equals a zeroed weight column, and it changes the output | pass |

### 4.2 Lesion results, held-out seeds, trained genomes

Scores are means over 8 held-out seeds. Only the mask changes between rows.

| net | task | intact | node0 off | node2 off | node5 off | node7 off | node0+5 off |
| --- | --- | --- | --- | --- | --- | --- | --- |
| B0 | food | 8.38 | 0.00 | 7.13 | 8.38 | 8.38 | 0.13 |
| B0 | danger | 1.00 | 1.00 | 0.41 | 1.00 | 1.00 | 1.00 |
| B0 | memory | 1.50 | 0.38 | 0.75 | 1.50 | 1.50 | 0.13 |
| B1 | food | 7.63 | 0.00 | 6.13 | 6.50 | 7.63 | 0.00 |
| B1 | danger | 1.00 | 1.00 | 1.00 | 0.50 | 0.91 | 0.61 |
| B1 | memory | 1.25 | 0.50 | 1.13 | 0.88 | 0.13 | 0.50 |

Node 0 carries the food instinct in both nets, so losing it is catastrophic in the food and memory tasks. The two networks do not lose the same amount: B1 loses more to node 7 in memory (0.13) and to node 5 in danger (0.50), and less to node 2 in food.

## 5. B0 against B1

Evolution: one lineage, hill-climb, 12 generations, 30 mutations each, sd 0.35, on training seeds 1–8. Evaluation: seeds 101–108, never used in training. Both networks start from the **same** inherited block (seed 1000), so only the recurrence differs.

| net | task | start (held-out) | trained (held-out) | train mean | accepted |
| --- | --- | --- | --- | --- | --- |
| B0 | food | 5.625 | **8.375** | 8.125 | 14 |
| B1 | food | 5.000 | 7.625 | 7.750 | 11 |
| B0 | danger | 0.290 | **1.000** | 1.000 | 5 |
| B1 | danger | 0.314 | 1.000 | 1.000 | 8 |
| B0 | memory | 0.000 | **1.500** | 1.875 | 5 |
| B1 | memory | 0.000 | 1.250 | 2.000 | 7 |

Paired differences on the held-out seeds (B1 − B0, n = 8):

| task | mean difference | sd | B1 wins |
| --- | --- | --- | --- |
| food | −0.750 | 0.433 | 0 of 8 |
| danger | 0.000 | 0.000 | 0 of 8 |
| memory | −0.250 | 0.661 | 0 of 8 |

**B1 did not outperform B0. It did worse on food, tied on danger and did worse on memory.** The danger task has no headroom left (both reach 1.000), so it cannot separate the two. This is reported as it is.

## 6. Failure cases and limits

- The qualified Linux runtime (Node 24.23.0, Acorn 8.19.0) was not available, so every number here is from Node 22.13.0 on Windows x64. Re-run `run.sh` there before anyone quotes these figures outside this report.

- **Task fidelity.** The three tasks imitate the product's trial days (`sim.js:473`) but are not the product: 7 kinds of day × 3 are replaced by one day kind per task, `env` (home mix, threat and prey speed) is not modelled, and kin and calls are not used. Absolute scores are not comparable with `brainTrial` or `Mind`.
- **Memory task.** The trace span is fixed at 5 s, the food is 60–90 away, and the sky is clear for 4 steps in 24. B0's 1.5 of 4 foods means the task is hard for both, which limits the comparison.
- **Danger task is saturated.** Both networks learn to survive all 160 steps, so the task cannot rank them. A harder hunter or a longer day is needed.
- **Search budget.** One hill-climb per cell, 12 generations, 30 tries. B1 has 64 more parameters and no more tries, so the budget is not parameter-matched.
- **Lesion scope.** Hidden nodes only. The mask does not model a damaged sense as a lesion; sensory loss is shown as a zeroed input (C2.9). Partial values were tested at 0.5 in one control, not across a range.
- **Populations.** One lineage, no crossing, no drift. Nothing here says how B1 behaves under the product's lineage mixing, brain growth (`sim.js:2242`) or the close-up's own child mutation (`closeup.js:281`).
- **Timing** is one machine, one process; use the ratio, not the absolute figure.

## 7. Recommendation for the next experiment

1. **Make the memory task able to separate them.** Increase the unseen interval and reduce sight to a brief glimpse, and score the time to find food after it disappears. A task that B0 already solves at 1.5/4 cannot test memory.
2. **Replace the saturated danger task** with a hunter that closes faster than the agent can flee, so survival is not free.
3. **Match the budget.** Give B0 a 202-parameter variant (wider `nh`, or a second layer) so the comparison is not parameter-count versus parameter-count. Or freeze B0's block and give B1 the same number of *effective* recurrent parameters.
4. **Make lesion robustness the primary axis.** The lesion table is the most interesting result here: the two networks fail differently, and B1 is not more robust. A next round could evolve both under "one node will fail" pressure and measure graceful degradation.
5. **Keep the source-equivalence oracle.** It is cheap (about 20 ms), it is exact, and it is the only thing that keeps a copy of the evaluator honest. Any future brain work should carry it.

No recommendation is made about replacing the current brain. This spike found one candidate weakness worth a second round (state that does not help on static tasks) and no reason to prefer B1 today.
