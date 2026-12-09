# COGNITION-001 R1a — corrective revision report

Branch: `research/cognition-001-r1`. Parent: `e3e3c0e740fc258e32e3d2388cb1d456e5b41c49` (R1, frozen and untouched).
Date: 2026-12-09.

Research only. No production file, save format, qualification harness or layout-shell file was changed. R2 was not started. The R1 logs and the R1 results JSON are unchanged; R1a writes its own files beside them.

## 1. What changed

| file | change |
| --- | --- |
| `lib/brain-b1.js` | injury boundary: the recurrence reads a source node only when it is inside the active prefix and not disabled at this evaluation; state validated before use |
| `lib/brain-b1-r1.js` | new: the R1 evaluator frozen verbatim, kept only as the specimen the new control must fail |
| `lib/brain-b0.js` | validates a state if one is supplied (B0 stays stateless) |
| `lib/validate.js` | new: state rules, ranges, architecture-specific requirements, inactive-slot definition |
| `lib/provenance.js` | new: raw, canonical, git-blob and execution fingerprints for all three evaluator paths, with pinned expectations |
| `lib/genome.js` | record version 2, architecture identifier, strict field checks, signed-zero policy, independent part verification |
| `lib/tests-r1a.js` | new: six corrective groups, 70 subcases, 21 recorded defect rejections |
| `lib/lesion-report.js` | new: deltas with improvements and impairments |
| `lib/bench.js` | new: operation accounting, wall clock, validation, allocation and training cost kept apart |
| `lib/provenance-log.js` | new: writes `results/provenance.log` |
| `lib/experiment.js` | lesion sweep widened to all eight single nodes; output name taken from `COG_OUT` |
| `run.sh` | runs the above, leaving the R1 logs alone |

## 2. R1A-01 — recurrent injury boundary

**The defect in R1.** The recurrence read `prev[j]` for every `j`. A node disabled at this evaluation still handed its retained activation to healthy nodes on the first post-injury step. The comment in R1 claimed the opposite.

**The rule now.** For a source node `j`:

| state of `j` | what the next step reads |
| --- | --- |
| `j >= nh` (developmentally inactive) | `0`, always |
| mask `j` = 0 (disabled) | `0`, always, and the returned state slot is `+0` |
| `0 < mask j < 1` (partly impaired) | `prev[j]` unchanged: it was already attenuated when it was computed, so it is not scaled twice |
| mask `j` = 1 | `prev[j]` unchanged |

Healthy nodes keep their own retained activation: the new test proves a healthy node's prior value still changes the step.

**The control** (`R1A-01`, 9 subcases) builds what the directive asks for: a non-zero recurrent edge from a damaged source (node 4) to a healthy recipient (node 3), a non-zero prior activation (0.9), and a zeroed-state reference. The corrected evaluator's first post-injury step equals the reference exactly; the R1 evaluator differs, and that difference is recorded as a rejection. Later steps stay equal to the reference. Incoming row and outgoing column are separated: with node 4 disabled, changing its outgoing column and its incoming row both leave the outputs unchanged; with the node intact the same column change does move the outputs, so the test can tell the two apart.

**Lesion rows in the experiment are unchanged** (0 of 30 common labels moved). The reason is exact: those lesions start at birth with a zero state, so there is no retained activation to leak. The defect affects an injury that happens to a living network, which is what the control constructs.

## 3. R1A-02 — runtime-state validation

| rule | B0 | B1 |
| --- | --- | --- |
| state required | no (stateless) | yes: `{ h, t }` |
| hidden count | `NH` when supplied | exactly `NH` |
| hidden values | finite, in [-1, 1] | finite, in [-1, 1] |
| counter | integer, >= 0 when supplied | integer, >= 0 |
| malformed input | `COG-STATE` error | `COG-STATE` error |

Nothing is clamped. Fourteen subcases cover a missing state, a missing `h`, a wrong length, `NaN`, `Infinity`, a value outside the range, a negative counter, a fractional counter, a string counter and two B0 cases; `-0` is accepted as a number.

## 4. R1A-03 — source provenance

| path | line endings here | raw SHA-256 | canonical (LF) SHA-256 | git blob |
| --- | --- | --- | --- | --- |
| `sim.js` `brainRun` | CRLF | `d728c1ac6df743dd995dee0dc973bf9aebf66c5d9ddcfda7a8b5951f1c4ab2e9` | `8e6a53505e25f3551b95c916eb9bc64fbcb66b2cefbb8d87fd2d793350b2ac41` | `4dea3283464b3d24030a7ef8bb4e9228474ddec2` |
| `closeup.js` `think` | CRLF | `a402841b7ebda1a0427e5d3d167f1f1569a5e644e1b29a788417309825c7a220` | `f0e94cf5647735b298692af9bbf9c221e5434721961c83a8b03d74ed1a202e72` | `a42dce451d2cc6b2087bb273af06c2f97eda533f` |
| `persons.js` `forward` | CRLF | `eac27997b1050693f90f90890630979637829a51d320c24909c9753949cade9b` | `44acea0d4d8812dc5b2998f3574b52e6f1a692632bab44eff13c6071fd842259` | `731998b39441f578b7834470d613a54e5e2957a5` |

- **Abacus F-8 is resolved and confirmed.** The CRLF fingerprint `d728c1ac…` and the LF fingerprint `8e6a5350…` are the same function with different line endings. This checkout holds CRLF (Windows, `core.autocrlf`), so R1 recorded the CRLF value. The canonical LF value is now the asserted one.
- The raw fingerprint, the git blob identity, the execution fingerprint (the exact string handed to `new Function`) and the runtime are recorded separately in `results/provenance.log`.
- The canonical fingerprints of `think` and `forward` are pinned too. They were computed by this audit; there was no independent figure to compare against.
- **Rejection control:** a tampered `brainRun` (one inserted space) does not match the pin. **Discrimination control:** the three sources have three different fingerprints.
- `brainRun` is still not exported by `sim.js`; extraction remains a slice of the source text, which is why the fingerprint exists.

## 5. R1A-04 — serialization

Record version 2, with an explicit architecture identifier.

Validated before use, and rejected when wrong: `v`, `kind` (only `B0`, `B1`), `dims.NI/NH/NO` against the live brain, `dims.NW` against the kind, `params` as an array of finite numbers of the exact length, mask as an array of `NH` numbers in [0, 1] (or null), `nh` an integer 1..8, state as `NH` finite values in range with an integer counter, and the state's own architecture rules. Twenty-seven subcases, nineteen of them malformed records that must throw.

- **Signed zero.** JSON writes `-0` as `0`, so the format does not preserve it. A round trip may turn `-0` into `+0` in weights and state. The effect is defined and tested: outputs are unchanged; only the sign of an exact zero could differ.
- **Inactive slots.** A full eight-entry mask with entries for slots above `nh` is legal. Those entries are inert: setting them to 0 or 1 does not change the output, and a state holding values in slots above `nh` cannot influence the evaluation (R1A-01).
- Continuation is verified for the genome, the mask and the state separately: each part must round-trip on its own, and changing any one of them must change the continuation.

## 6. R1A-05 — individual isolation

Two individuals share one inherited genome object and hold their own state and mask. One is lesioned from step 2. The untreated individual's outputs and final state equal a control run exactly; its mask is intact; the shared genome's bytes are unchanged. The lesioned individual does differ, so the test can tell.

## 7. R1A-06 — evidence accounting

| count | value |
| --- | --- |
| original R1 controls retained and passing | 13 groups |
| new groups | 6 |
| new subcases | 70 |
| planted defects shown to be rejected | 21 |

Rejections recorded: the R1 recurrence leak, a tampered source text, and 19 malformed serialization records.

**Lesion deltas on the eight single nodes** (diagnostic, R1 held-out seeds, no tuning on them): 1 improvement of 54, 36 impairments, 17 with no measurable effect. The improvement is B1 on memory with node 3 disabled: 1.25 → 1.50. Full table in `results/lesions-r1a.json` and `results/lesions-r1a.log`.

## 8. R1A-07 — timing

Operation accounting is analytic and separate from the clock. Wall clock is split into the whole call, the validation and pattern work, and the allocation of the hidden buffer. Training cost is measured on its own.

| | B0 | B1 |
| --- | --- | --- |
| counted operations per call | 284 | 420 |
| whole call | 1298.8 ns (769,915/s) | 1720.2 ns (581,339/s) |
| validation | 459.6 ns | 516.8 ns |
| hidden allocation | 58.3 ns | 47.9 ns |
| one training generation (30 tries × 8 seeds, food) | 258.7 ms (1.078 ms/episode) | 303.4 ms (1.264 ms/episode) |

Repeated runs of the same code on this machine gave 994, 1297, 1775 and 1720 ns for the same pair of calls, so the spread is larger than any difference between the nets. **The benchmark protocol has not been agreed with Abacus.** These numbers are recorded, not compared, and no architecture claim is made from them.

## 9. Residual limitations

- **Runtime.** Everything ran on Node 22.13.0, Windows x64. Bit-exactness with the product is a same-runtime claim. The qualified Linux x64 runtime (Node 24.23.0, Acorn 8.19.0) is still owed.
- **Seeds.** No new training or tuning was done. The held-out seeds 101–108 are shown for diagnosis only and are not reserved for R2; R2 must use fresh seeds.
- **Tasks.** The three tasks are still bounded imitations of the product's trial days: no kin, no calls, no home environment, and the danger task saturates.
- **Search.** One hill-climb per cell, one lineage, no crossing. B1's extra 64 parameters are not budget-matched.
- **Lesion scope.** Hidden nodes only. Injuries that begin at birth and injuries that begin mid-life are now distinguished; only the control exercises the second kind.
- **B1 underperformance.** The R1 observation stands and is limited to its training configuration. An alternate training-seed run reverses the food comparison. **Neither architecture is generally superior.**
- **Isolation.** The isolation control runs inside one process with one shared genome object; it does not test two processes or two saved records.

## 10. Commands

```
node research/cognition-001/lib/tests-r1a.js
node research/cognition-001/lib/provenance-log.js
node research/cognition-001/lib/compare.js
COG_OUT=experiment-results-r1a.json node research/cognition-001/lib/experiment.js
node research/cognition-001/lib/lesion-report.js
node research/cognition-001/lib/bench.js
bash research/cognition-001/run.sh          # all of the above, plus the production-diff check
```

## 11. Publication addendum (AD-D011)

Published commit `0a67d059a9e9e19a478b144c160c9cdda867f813` to `research/cognition-001-r1` as a fast-forward from `e3e3c0e740fc258e32e3d2388cb1d456e5b41c49`; `git ls-remote` showed the old tip `e3e3c0e` before the push and `0a67d05` after it. `main` stays at `dcadbc122452ccc79820f3e8d61e00b80759b4ea`; `candidate/layout-shell-002` stays at `eb938dfd17b99edc6da414988674847b47b82927`. R1a is accepted for independent review, not final qualification. This section is documentation only: no code, result or timing changed, and no timing sweep was repeated.

### 11.1 Both cumulative comparisons

| base | files | insertions | deletions | split |
| --- | --- | --- | --- | --- |
| `e3e3c0e` (R1) | 25 | 3362 | 68 | 24 in `research/cognition-001`, 1 in `AI-COLLABORATION` |
| `4dc39a8` (main) | 38 | 5552 | 0 | 36 in `research/cognition-001`, 2 in `AI-COLLABORATION` |

The 25-file figure in the section above is **against `e3e3c0e`** and measures R1a alone. The `4dc39a8` figure measures R1 plus R1a, and it is the production check: every changed path lies under `research/cognition-001` or `AI-COLLABORATION`, with no deletions.

### 11.2 Operation count, 428 to 420

This is an **accounting correction, not a computational change**. R1 charged the eight recurrent reads twice: two operations in the per-node loop, then `ops += 4 + NH` at the end of the call. R1a charges `ops += 4`. No arithmetic was removed. In the other direction R1a does work the counter does not charge at all: one mask read and one comparison per recurrent edge, the `j < nh` test and the `cut` tally. So 420 is not evidence of less work, and the two counts must not be read as a cost reduction. The only defensible reading: the duplicate charge is gone.

### 11.3 Trained-genome lesions against exploratory lesion measurements

| | R1a sweep | Abacus exploratory run |
| --- | --- | --- |
| genomes | this experiment's hill-climb, one per net | that run's own training seeds |
| lesion set | one hidden node at a time, all eight, plus node 0+5 | that run's own |
| result | 1 improvement of 54, 36 impairments, 17 none | its own count |

Different genomes and different training seeds give different lesion responses, so different improvement counts are expected. Neither result contradicts the other, and neither is a general statement about lesion tolerance. A comparison would need the same genomes and the same pre-registered lesion set, which belongs to R2.

### 11.4 Partial impairment, exactly

- `m = 1`: the node's output is used as computed.
- `0 < m < 1`: the node's own output is multiplied by `m` after `tanh`, and that scaled value is what is stored in the state. The next step reads the stored value unchanged, so attenuation is applied once, when the value is produced.
- `m = 0`: the output is 0 and the stored slot is 0. Returning to `m = 1` starts from zero retained activation; the prior value is gone.
- Recovery from partial impairment: raising `m` toward 1 stops the attenuation of new outputs but does not restore the already scaled retained value. It re-enters behaviour only through the recurrent weights over later steps. Nothing is cached separately, and no inverse scaling is applied.
- The mask always acts on the node's own outgoing column, never on an incoming edge at read time; that is what prevents double scaling.
- The mask is given per evaluation and is not stored in the state, so a sequence such as partial, total, partial, full is legal and each step uses the mask passed to it.

### 11.5 Signed zero: numerical canonicalization, not bitwise identity

`JSON.stringify(-0)` is `"0"`, so a record round trip may turn `-0` into `+0` in weights or state. Outputs and continuation are unchanged, which is tested. This is **numerical canonicalization**: two records that differ only in the sign of an exact zero denote the same state. It is **not universal bitwise state identity**. The byte image, and any hash of the saved record, can differ, so a byte comparison across a round trip must not expect equality.
