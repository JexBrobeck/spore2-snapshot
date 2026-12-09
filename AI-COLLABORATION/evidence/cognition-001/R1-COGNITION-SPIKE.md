# COGNITION-001 R1 — evidence note

Branch: `research/cognition-001-r1`. Parent (full SHA): `4dc39a828d4179ed114985a6391d5a3d6cd37180`.

Research only. No production file changed: `git diff --stat 4dc39a8 -- . ':(exclude)research/cognition-001' ':(exclude)AI-COLLABORATION'` is empty. No existing test runner, reference hash, save format or layout-shell file was touched.

The work lives in `research/cognition-001/`. Read `INVENTORY.md` (C0) and `REPORT.md` (C1, C2, results, limits, recommendation) there; this note records only the facts a reviewer needs to check the run.

## What ran

```
node research/cognition-001/lib/tests.js        # 13 controls, exit 0
node research/cognition-001/lib/experiment.js   # 6 cells, 36 lesion rows, about 20 s
bash research/cognition-001/run.sh              # both, plus the production-diff check
```

Raw output: `results/tests.log`, `results/experiment.log`, `results/experiment-results.json`.

## Result in one line

B0 is source-equivalent to the product evaluator (500 exact cases, oracle taken from `sim.js` at run time, SHA `d728c1ac…`). B1 is the same block plus an explicit 8 × 8 recurrence. **B1 did not outperform B0**: held-out means food 7.63 vs 8.38, danger 1.00 vs 1.00 (saturated), memory 1.25 vs 1.50; B1 won 0 of 8 paired seeds on every task.

## Numbers

| | B0 | B1 |
| --- | --- | --- |
| parameters | 138 | 202 |
| runtime state | 8 floats | 8 floats |
| counted ops per call | 284 | 428 |
| measured | 994 ns/call | 1456 ns/call |

## Runtime

Host: MINGW64 (Windows) x86_64, Node `v22.13.0`. The prescribed qualified runtime (Linux x64, Node 24.23.0, Acorn 8.19.0) is **not available**: see `AI-COLLABORATION/evidence/layout-shell-002/INTEGRATION-PREP.md` §4. Every exactness claim here is therefore a **same-runtime** claim: B0, `brainRun`, `think` and `forward` all run in one Node process, so `Math.tanh` is the same function on every side. A run on the qualified host is still owed.

Inherited weights are `Float32Array` and stay so; hidden sums accumulate in double and the hidden buffer is `Float64Array`, as in the product.

## The three production evaluators

`sim.js` `brainRun`, `closeup.js` `think` and `persons.js` `forward` were each taken from their own file at run time and compared: 1000 cases at nh 3/4/6/8, with Float32 and with Float64 weights. **Every case is exact, in both weight types, largest difference 0.0.** No numerical difference exists today; the copies differ only in style (module scratch, caller buffer, fresh array). Nothing was reconciled. Function SHA-256: `d728c1ac…`, `a402841b…`, `eac27997…`. Log: `results/compare.log`.

## Controls (13 of 13 pass)

All-intact equals B0 exactly; an all-ones mask equals no mask; B1 with no recurrence equals B0 exactly; state is returned, never written into the caller; a disabled node emits `+0` including its bias; a recurrent lesion clears the node state and its later influence; different lesion locations give different outcomes; a lesion edits neither genome nor sibling; replay is exact; nine bad-input cases throw; serialization round-trip preserves continuation; both nets are selectable; sensory loss is expressible and separable.

## Lesions (held-out means)

| net | task | intact | node0 off | node2 off | node5 off | node7 off |
| --- | --- | --- | --- | --- | --- | --- |
| B0 | food | 8.38 | 0.00 | 7.13 | 8.38 | 8.38 |
| B0 | memory | 1.50 | 0.38 | 0.75 | 1.50 | 1.50 |
| B1 | food | 7.63 | 0.00 | 6.13 | 6.50 | 7.63 |
| B1 | memory | 1.25 | 0.50 | 1.13 | 0.88 | 0.13 |

## Limits

Tasks imitate, but are not, the product's trial days (`sim.js:473`); no kin, no calls, no home environment. The danger task is saturated and cannot rank the two nets. One hill-climb per cell, 12 generations, 30 tries, 8 training and 8 held-out seeds; the budget is not parameter-matched. Lesions cover hidden nodes only. Timing is one machine: use the ratio, not the absolute figure.

## Recommendation

Next round: a memory task that B0 cannot nearly solve, a hunter that is not free to escape, a parameter-matched B1 comparison, and lesion robustness as the main axis. Keep the source-equivalence oracle: it costs about 20 ms and it is the only check that keeps a copy of the evaluator honest.
