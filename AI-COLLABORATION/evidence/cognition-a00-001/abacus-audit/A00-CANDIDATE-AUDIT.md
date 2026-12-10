# A00 INDEPENDENT CANDIDATE AUDIT — AD-D036 / AD-D040

**Verdict: A00 ACCEPTANCE — HOLD. Not accepted.**

Evidence only. No implementation repair, no R2, no G0, no training, no production change, no main
write, no CI dispatch, no qualified-runtime substitution. Published on an independent review branch
based on `bfbb65066c80c8b81b7077cacca757e89398e24c`; the candidate tree is not modified by this packet
and no file in it is produced by the candidate's own runner.

| | |
|---|---|
| directive | AD-D036 (audit), AD-D040 (publication) |
| candidate commit | `bfbb65066c80c8b81b7077cacca757e89398e24c` |
| implementation execution pin | `5ec472094c07f71a2ee067d9e2a2a1d7923fe618` |
| candidate ref on origin | `refs/heads/research/cognition-a00-001` |
| base of the A00 work | `e6979ab40eaafd3f9aee947bce54b9ca9004ca59` |
| audit fixtures used | `5ce944deb08cd5dcb92310bd85b3012c5b3889bb` |
| runtime | Node **v24.23.0** win32 x64; Python 3.11.9; git 2.48.1.windows.1 |
| runtime class | **Windows cross-check only.** Qualified Linux x64 **not used, not claimed** |
| execution | direct subprocess execution in detached scratch copies; fresh output directories per run |
| historical evidence overwritten | **no** |

---

## The audit in one page

The candidate's own suite is **green and reproducible**: 10 gates, **147 subcases**, 0 failures,
exit 0, twice, all result files identical after timestamp strip. Its numerics are largely correct —
layout at H=6/8/12, last-node basis, terminal counter, state ownership, 64-step continuation, injury
arithmetic, distinct-locus enumeration, and 6,000 genuine candidate-to-oracle comparisons. Those
positives are stated in full in **§13** and are not withdrawn by anything below.

What fails is the **acceptance machinery**, plus one unguarded evaluation path:

1. **A00-F01 — `evaluate()` never reads `kind.frozenRec`.** A B1-Z genome with `rec[0][1] = 0.25` and
   nonzero retained activation is evaluated normally, separating from the zeroed block by
   **7.703e−3**; `persist.build` refuses the same bytes. **No test evaluates B1-Z at all.**
2. **A00-F04 — two plants are inverted.** The `source-only leak` plant passes iff the evaluator is
   wrong (defective evaluator → plant passes; correct evaluator → plant throws). `double scaling` is
   the same shape. A further 14 of 24 plants never execute the implementation.
3. **A00-F06 — the runner's verdict is the exit code alone.** A gate record reading
   `status: "FAIL", failures: 1` yields `overall: "PASS"`, exit 0; `checkStep` exists and is never
   called; `PUBLISHED.sha256` is written and verified by nothing; a reused publish directory erases a
   tamper and **blesses a fabricated result**.
4. **A00-F02 — paired replay validates row 0 only**, and the one predicate conflates the
   architecture-matched relationship with the intentional no-information episode (§3.0).

**Minimum correction list: §12.** **Regression checklist for AD-D039: `A00-AD039-REGRESSION-CHECKLIST.md`.**

---

## 1. Execution identity

| Field | Value |
|---|---|
| scratch worktree | detached at `bfbb6506`; `git status --porcelain` empty at every measurement |
| full-suite runs | `a00c-run1`, `a00c-run2` — fresh `A00_OUT` each, `--publish` into a fresh directory |
| runner stdout sha256 | run1 `b24070566b25a09f…`, run2 `a05fc25c3f9c1d3f…` |
| published files per run | 33 |
| probe harness | `probes/a00-probes.js`, `probes/a00-plant-substitution.js`, `probes/repro-f06.sh` |
| raw results | `probe-results.json`, `plant-substitution.json` |
| candidate tree after every run | `research/cognition-001/results` hashes identical — `evidenceUnchanged: true` |
| published through the candidate's runner | **no** |

### Cumulative diff, parent → candidate

12 files, 36 insertions / 36 deletions, **all** under `AI-COLLABORATION/evidence/cognition-a00-001/results/`
and `research/cognition-a00-001/results/` — result JSONs, logs, `manifest.json`, `PUBLISHED.sha256`.
**No source, no test, no library file changed between `5ec4720` and `bfbb650`.** Every implementation
finding attaches to `5ec4720`; every evidence finding attaches to the republish.

---

## 2. A00-F01 — B1-Z with a nonzero frozen recurrent weight and nonzero retained activation

**Confirmed implementation defect (P1).**

Direct evaluation, `A = 8`, retained state `h = [0.5, −0.4, 0.3, 0.2, 0.1, −0.1, 0.05, −0.05]`,
`t = 3`, integrity all-ones, all weights `sin(i·0.37)·0.2`, frozen block zero except where stated.

**Control — frozen block zero:**

```
evaluate('B1-Z', p, …) → [−0.15254891849489913, 0.5597039847492867]
```

**Measured output changes against that control:**

| Frozen weight | Stored (f32) | `evaluate` | Separation (turn) | Separation (thrust) | `persist.build` |
|---|---|---|---|---|---|
| `rec[0][1] = 0.25` | `0.25` | **accepted** | **7.703e−3** | **1.122e−3** | `COG-A00-FROZEN` |
| `rec[7][7] = 0.5` | `0.5` | **accepted** | **6.518e−4** | **3.823e−4** | `COG-A00-FROZEN` |
| `rec[3][3] = −1e−12` | `−1e−12` | **accepted** | **3.755e−14** | **9.104e−15** | `COG-A00-FROZEN` |
| `rec[0][1] = 1e−30` | `1.0000000031710769e−30` | accepted | `0` | `0` | `COG-A00-FROZEN` |
| `rec[0][1] = 1e−45` (denormal) | `1.401298464324817e−45` | accepted | `0` | `0` | `COG-A00-FROZEN` |
| `rec[0][1] = −0` | `−0` (`Object.is(−0,−0)` true) | accepted | `0` | `0` | **accepted** (`−0 === 0`) |

Two observations from the table that matter beyond the headline:

- **The small-weight rows separate by exactly zero.** The frozen term is real but below f64
  resolution; they are not evidence of a leak, and are recorded so that the 7.703e−3 figure is not
  mistaken for a magnitude that scales down smoothly.
- **`−0` passes the frozen check.** `persistence.validate` tests `params[i] !== 0`, and `−0 === 0`.
  Mathematically right; but the one value the spec's signed-zero clause is about is the one value the
  frozen check cannot see.

**The path is real.** `evaluate('B1-Z', p, …)` and `evaluate('B1-8', p, …)` on the same bytes with the
same nonzero `rec[0][1] = 0.25` produce **bit-identical outputs** (`b1zEqualsB18OnSameBytes: true`),
because nothing on the evaluation path reads `kind.frozenRec`. `evaluator.js` has no `frozenRec`
branch; `persistence.js:101` is the only enforcement, reached only through `build`/`validate`/`fromJSON`.

**Why the candidate's A00-08 subcase does not cover it.** The subcase *"B1-Z with a nonzero recurrent
weight is rejected"* calls `persist.build` only. Its expectation is met, so it passes — a
persistence-only refusal, exactly what the directive says is insufficient. **No test in the tree calls
`evaluate` on `B1-Z` at all** (grep over `research/cognition-a00-001/tests/` returns zero matches for
`evaluate('B1-Z'`).

**A second, unstated consequence — partial-mask frozen read (P2).** With `A = 3` and retained
activation at slots 0–7:

| Frozen weight | Separation at `A = 3` |
|---|---|
| `rec[0][1] = 0.25` | **−7.867e−3** |
| `rec[2][1] = 0.25` | **−1.718e−2** |
| `rec[7][1] = 0.25` | `0` |
| `rec[5][2] = 0.25` | `0` |

The effect is destination-gated (a destination outside the active prefix contributes nothing) but
source-gated only by the active prefix — a frozen weight whose destination is active still reads
retained activation from an inactive source. That is the same rule `B1-8` follows, so it is not a
divergence from the evaluator's own semantics; it is an undocumented consequence of freezing a block
that the active-prefix rule still governs.

**Also confirmed correct:** with the block zeroed, `B1-Z` is bit-identical to `B1-8`; and
`rng.assertFrozenDraw('B1-Z', ['rec', 0, 1])` refuses.

### 2.1 Correction of this audit's own first pass — retained, not rewritten out

An earlier probe run reported that `rec[0][1] = 1e−45` and `rec[0][1] = −0` *moved the output*. They
do not. The earlier control was a different genome, so the difference came from the other weights, not
from the frozen term. Re-measured against the correct zeroed control both separations are exactly `0`.

The original reading is recorded here rather than deleted because it is part of the audit history: the
first pass compared a mutated genome to a control with a *different* weight vector, which is the same
class of error the audit is criticising in the candidate's plants. It was caught by re-deriving the
control from the same bytes.

---

## 3. A00-F02 — architecture-matched arms versus intentionally indistinguishable episodes

### 3.0 Terminology (AD-D040 clarification, adopted)

An **opposite-truth pair** is *valid* for an **intentional no-information experiment** — an episode
constructed so the observation cannot carry the answer, whose purpose is to show the arm cannot tell
the two truths apart. It is *invalid* when comparing **architectures on the same prescribed
scenario**, where two arms receiving identical prescribed input must reach the same decision because
the scenario, not the architecture, determines it. These are two different relationships:

| Relationship | Arms | Observations | Truths | Valid? | Predicate needed |
|---|---|---|---|---|---|
| **A. Matched architecture comparison** | same or different architectures, same prescribed scenario | must be identical | must be **identical** | yes | `assertPaired` — equality of hash *and* truth |
| **B. Intentional no-information episode** | arms that cannot be told apart | identical **by construction** | **opposite** | yes, when marked as such | `assertIndistinguishable` — equality of hash, **inequality** of truth, episode flagged |
| **C. Matched scenario with opposite truths, unmarked** | any | identical | opposite | **invalid** — an unmarked contradiction | refuse |

The candidate has **one** predicate and it enforces row A. A row-B experiment is therefore refused
(row C is what the code sees), and there is no way to construct row B at all. The gate text
(A00-04: "two paired histories, same decision input when no trace, opposite truth") describes row B
while the implementation enforces row A — **a specification ambiguity with an implementation
consequence**.

**Measured:** two architecture-matched arms with identical observations and opposite truths →
`COG-A00-REPLAY: identical observations carry opposite truths: 1,0`.

### 3.1 Full-sequence versus row-0 discrimination — measured

`assertPaired` hashes `a.values` with `observation.hash`, which assumes a single 14-value row. The
candidate's own A00-04 arms build a 16-row sequence (`arm(rows, truth)` returns `{values: seq}`), then
call `assertPaired([{values: a.values[0], …}])` — **only row 0**.

Measured directly, three-row sequences identical except channel 3 of row 2 moved by `1e−9`:

| Probe | Call | Result |
|---|---|---|
| sequences differ at row 2, compared **row 0 only** | `assertPaired([{values: seqA[0], truth:1}, {values: seqB[0], truth:1}])` | **ACCEPTED** — divergence not seen |
| sequences differ at row 2, compared **whole sequence** | `assertPaired([{values: seqA, truth:1}, {values: seqB, truth:1}])` | **ACCEPTED** — `hash()` reads `values.length * 8` bytes of an array of arrays, i.e. object identity, not contents |
| the two sequences' own digests | `sequenceHash(seqA) !== sequenceHash(seqB)` | **`true`** — the divergence *is* detectable, by a function the predicate never calls |

Both comparisons are blind, for different reasons: row 0 is all that is passed, and a whole sequence is
hashed wrongly. `sequenceHash` exists and is correct; it is used for reporting, never as the
acceptance predicate.

**Consequence.** The A00-04 evidence does not establish that a divergence anywhere after the first step
is caught. Sequence-hash equality across arms is reported but not enforced.

---

## 4. A00-F03 — malformed developmental contract, sensors, trace span, social capability, integrity coercion, and continuation

### 4.1 Developmental contract fields — what the candidate **accepts**

| Probe | Result |
|---|---|
| `contractId: "nonsense-contract"` (unregistered) | **ACCEPTED**; round-trips as `"nonsense-contract"` |
| `allowedSensors[0] = 0.5` | **ACCEPTED**; survives into the record |
| `social = 2` | **ACCEPTED**, stored verbatim |
| `social = −1` | **ACCEPTED**, stored verbatim |
| `social = "yes"` | **ACCEPTED**, stored verbatim |
| `social = "no"` | **ACCEPTED**, stored verbatim |
| `activeHidden: 3` | **ACCEPTED**; record root `3`, `development.activeHidden` absent |

**What it correctly refuses:** `contractId: undefined` and `contractId: 12345` (`COG-A00-CONTRACT`);
`allowedSensors[0] = 2`, `−1`, `NaN` (`COG-A00-MASK`); `traceSpanSeconds = −5` and `Infinity`
(`COG-A00-SPAN`); `contractVersion = 2` (`COG-A00-CONTRACT`).

`persistence.validate` requires `contractId` to be a *string*, never a *registered* id;
`observation.contractMask` rejects an unknown id but is never called on the persistence path. A record
can therefore carry a contract no evaluator, replay or adapter can interpret, and survive
`build → toJSON → fromJSON` unchanged. `allowedSensors` is range-checked as a fraction rather than as a
flag. `social` is copied with no validation and no consumer.

**The `activeHidden` placement (P2).** `build()` reads `development.activeHidden` for its range check
and then writes `activeHidden` to the **top level** of the record only. `validate()` reads
`record.activeHidden`, so it passes. `toJSON` serialises the stored `development` object as given,
which for a record built from the caller's contract has no `activeHidden` of its own. Any consumer
that reads the contract from `record.development` — the natural reading of "the developmental contract
needed for exact continuation" — is one refactor from getting nothing, and the record carries the same
fact twice with no stated precedence.

### 4.2 Integrity coercion (P3)

`checkIntegrity` accepts any array-like of finite numbers in `[0, 1]`:

| Probe | Result |
|---|---|
| plain `Array` of 0/1 | **ACCEPTED** |
| `Int8Array` | **ACCEPTED** |
| `Uint8Array` | **ACCEPTED** |
| `−0` in the mask | **ACCEPTED** (treated as attenuating, not as zero) |
| `1e−300` in the mask | **ACCEPTED** |
| **getter returning 2 on its second read** | **ACCEPTED** |
| array of strings | `COG-A00-MASK` (correct) |
| typed **boolean** array | `COG-A00-MASK: integrity 0 is not finite` (correct) |

The getter case is a real TOCTOU: validation reads `1`, evaluation reads `2`, and the evaluator's
`integrity[h] === 0 ? 0 : a * integrity[h]` scales the hidden activation by an unvalidated `2`. The
output stays finite and inside the activation range (`−0.16143830771202794`, since `tanh` follows the
scaling in the output layer), so this is a validation-integrity gap rather than a demonstrated range
escape: **the stored state can exceed the integrity the record declares.**

### 4.3 Original-versus-restored continuation — **PASS, verified independently**

| Check | Result |
|---|---|
| 64 steps from the original state vs from the restored record, `Object.is` on all 8 slots and both outputs | **exact, no first difference** |
| the same across a width sequence `3 → 6 → 4 → 8` after restore | **exact** |
| caller state after a call | unmodified |
| two calls' state arrays | distinct objects, equal values |

A00-08's own continuation runs 5 steps at full width only — correct, but narrow.

### 4.4 A00-09 injury sequence — arithmetic verified, fixture strength noted

Independently reproduced: injured source emits `0` at steps 0–3; healthy independent memory evolves to
`−0.2107083942017454` (`|h| > 0.05`); release is quiet (`h[0] = 0`, not `0.75`); stimulation activates
(`0.8` input → `h[0] > 0.1`); partial mask attenuates once
(`0.5·tanh(0.9·0.75) = 0.2941296281990527`, exact) and is not re-applied
(`0.5·tanh(0.9·0.2941296281990527) = 0.12935093566858982`, exact; the double-scaled alternative differs
by `6.356e−2`). **The arithmetic is right. The plants are not** — §5.

---

## 5. A00-F04 — which of the 24 plants execute a defective implementation

Method: read each plant's body in `research/cognition-a00-001/tests/`, then substitute a genuinely
defective implementation and observe whether the plant's acceptance predicate can fail. Raw results:
`plant-substitution.json`.

| # | Gate | Plant | What it actually does | Class |
|---|---|---|---|---|
| 1 | A00-02 | width-dependent mask | passes an altered **mask function** to `obs.assertContract`, which is the checker, not the implementation | altered-argument |
| 2 | A00-02 | call leak | passes a mask returning all-ones to the same checker | altered-argument |
| 3 | A00-02 | swapped indices | compares a locally swapped mask to `Sim.senseMask` | fabricated comparison |
| 4 | A00-03 | wrong stride | **`const k = { stride: 15 }; need(k.stride === 14, …)`** — a literal tested against a literal | fabricated; no implementation touched |
| 5 | A00-03 | silent F12 truncation | calls `evaluate('F12', trunc, …)` and expects `COG-A00-LEN` | **executes implementation** |
| 6 | A00-04 | mutated observation | `assertPaired` on a mutated single row | executes the checker |
| 7 | A00-04 | cue leaked via no-trace | builds a leaked row and asserts the trace channels are zero | fabricated |
| 8 | A00-05 | stale inactive influence | **actually runs** a defective in-place evaluator against `evaluate` | **executes implementation** |
| 9 | A00-05 | shared state alias | compares `first.state` to `{state: first.state}` | fabricated (constructs the alias it detects) |
| 10 | A00-05 | wrong active-width default | omits `A` and expects a refusal — an ordinary invalid input | invalid input |
| 11 | A00-06 | scale | `altered('scale')` is a **private reimplementation** compared to the oracle; `evaluate()` is not used inside `altered()` | private reimplementation |
| 12 | A00-06 | bias | same | private reimplementation |
| 13 | A00-06 | sum order | same | private reimplementation |
| 14 | A00-06 | a plant that changes nothing | `altered('none')` → 0 mismatches → throws `COG-A00-PLANT` | **vacuous by construction** |
| 15 | A00-07 | architecture id in a shared key | compares two `rng.draw` calls | fabricated |
| 16 | A00-07 | sequential cursor | a private LCG compared to itself, never to `rng.draws` | fabricated |
| 17 | A00-07 | frozen mutation | one `assertFrozenDraw` call | executes the guard only |
| 18 | A00-08 | unsafe counter | mutates `rec.state.t = 2**53`, expects `validate` to throw | **executes implementation** |
| 19 | A00-08 | terminal advance | one `evaluate` from `MAX_SAFE_INTEGER` | **executes implementation** |
| 20 | A00-09 | **source-only leak** | `got = evaluate(…, MASKED)` then `if (!Object.is(got.state.h[1], leaked)) throw` | **inverted — cannot fail** |
| 21 | A00-09 | **excessive clear** | `const cleared = { state: { h: new Float64Array(H) } }` — a literal zero array compared to a healthy value | **fabricated, always passes** |
| 22 | A00-09 | **restore snapshot** | `healthy = out.rows[4].got[0]` (`0`), `restored = 0.75`, then `if (!Object.is(healthy, restored) && Object.is(restored, 0.75))` | **fabricated, always passes** |
| 23 | A00-09 | **double scaling** | `correct` and `planted` both from literals; `evaluate` called only for a precondition — and **inverted in effect** | **fabricated, anti-discriminating** |
| 24 | A00-10 | false-green runner / lost artifact / unqualified substitution | three `manifest.*` calls | executes the guard only |

**Tally: 4 execute the implementation under test (#5, #8, #18, #19); 1 is vacuous (#14); 5 are ordinary
invalid inputs or guard calls (#7, #10, #17, #24a–c); 14 are fabricated or private reimplementations
(#1–4, #6, #9, #11–13, #15–16, #20–23), of which two (#20, #23) are inverted — they pass exactly when
the implementation is wrong.**

### 5.1 The two inverted predicates, measured

A genuinely defective implementation was written for each plant and substituted into the candidate's
own plant body.

| Plant | Correct evaluator | Defective evaluator | Verdict |
|---|---|---|---|
| **source-only leak** | `got.state.h[1] = 0.17323515783466012`; `leaked = 0.6043677771171636`; `Object.is` **false** → plant **throws** | `got.state.h[1] = 0.6043677771171636`; `Object.is` **true** → plant **passes** | **INVERTED** |
| **double scaling** | plant **throws** `COG-A00-NUM` | plant **passes** | **INVERTED** |
| excessive clear | plant passes | plant **passes** (would pass with any evaluator) | fabricated |
| restore snapshot | plant passes | plant **passes** | fabricated |

The source-leak numbers, verbatim from `plant-substitution.json`:

```
defectiveRecipient : 0.6043677771171636
leakedValue        : 0.6043677771171636
correctRecipient   : 0.17323515783466012
defectiveMatchesLeaked : true
correctMatchesLeaked   : false
separation             : 0.43113261928250346
```

The inversion is exact: **the plant throws only when the evaluator is correct.** A `source-only leak`
defect would ship green.

### 5.2 Growth resurrection and quiet-release resurrection — behaviour right, evidence missing

Neither is planted anywhere in the candidate. Verified by hand that the *implementation* handles both
correctly: after a shrink to `A = 3` the inactive slots are exactly `0,0,0,0,0`, and a subsequent
growth to `A = 6` gives fresh values (`−0.149002, −0.209152, −0.101336`) with no resurrection; release
is quiet (`h[0] = 0`, not `0.75`). **Missing discrimination evidence, not wrong behaviour.**

---

## 6. A00-F05 — repeated single-key mutation accounting and distinct-locus enumeration

**Confirmed, worse than stated.** `t_a00_07_rng.js:104–114` iterates `n = 138` times, and every
iteration calls `rng.draw('ff-shared', 0, 0, 0, ['in', 0, 0], 'decision', null)`.

```
loopIterations        : 138
distinctKeysInLoop    : 1
realizedInLoop        : 0
key                   : "ff-shared|0|0|0|in,0,0|decision|null"
```

**One locus key, 138 times.** The subcase's assertions (`realized >= 0 && realized <= n`,
`Number.isFinite(expected)`) are satisfied by any implementation returning a number; the
"realized vs expected" idea the spec asks for is never exercised.

**Distinct-locus enumeration exists and is correct elsewhere:**

| Quantity | Value |
|---|---|
| `rng.lociOf('B0-8')` | **138** |
| `rng.draws('B0-8', 0).size` | **138** distinct |
| realized over distinct loci at `p = 0.02` | **1 of 138** |
| `rng.draws('B1-Z', 0).size` / `lociOf('B1-Z')` | **138 / 202** (frozen block draws nothing) |
| `lociOf('R6')` / expected at `p = 0.02` | **140 / 2.8** |
| `lociOf('F12')` / expected at `p = 0.02` | **206 / 4.12** |
| R6 : F12 expected ratio | **1.4714** = 206/140 |

**Count evidence the gate asks for is partly present, partly absent.** Stored counts are asserted
(`138 / 202 / 140 / 206 / 202`); `descriptor()` carries `mutableBlock` and `frozenRec`. **Active
(17A+2+A²) and sensor-enabled counts are not computed anywhere**, and **no seed/scenario manifest
exists** (grep for `seed|scenario|manifest` in `t_a00_07_rng.js` returns nothing). The candidate's
report claims "free-vs-expected mutation counts kept apart" — they are kept apart, but only one side is
realized, and over a single key.

---

## 7. A00-F06 — runner verdict integrity

Scratch copies of the pinned tree, direct subprocess execution, fresh output directories.
Reproducible script: `probes/repro-f06.sh`.

### 7.1 Exit 0 with a failing result record — **CONFIRMED GAP (P1)**

```
runner exit=0
  "overall": "PASS",
      "status": "ok",
        "status": "FAIL",
        "failures": 1
```

`run-a00.js` never calls `manifest.checkStep` (grep: zero matches). Its whole verdict is
`const failed = steps.filter(s => s.status !== 'ok')` — the **exit code alone**. The gate record is
carried into the manifest and ignored. The guard that would have caught it (`checkStep` rejects
`assertions.some(a => a.pass !== true)` and a non-empty `mismatches`) exists, is tested by A00-10, and
is **not wired into the runner**.

### 7.2 The converse — a gate that exits 7

```
runner exit=1
  "overall": "FAIL",
      "status": "failed",
        "status": "PASS",
```

The exit code wins and the runner correctly fails — while the gate record still claims `PASS`. The two
directions are asymmetric: an exit-code failure is caught, a record failure is not, and neither path
makes the record agree with the verdict.

### 7.3 Missing or tampered artifacts — **CONFIRMED GAP (P1)**

`PUBLISHED.sha256` is written by the runner and **verified by nothing**:

```
research/cognition-a00-001/tests/run-a00.js:106:  fs.writeFileSync(path.join(publishAt, 'PUBLISHED.sha256'), ...)
```

That is the only reference in the tree. Rewrote `a00-03.json` to `status: "FAIL"`, deleted
`03_layout.stdout.log`, left `PUBLISHED.sha256` untouched — **no process anywhere noticed.**

### 7.4 Reused publication destination — **CONFIRMED GAP (P2), worse than "reused"**

The runner does `mkdirSync(publishAt, {recursive:true})` and `copyFileSync` over the top; it never
empties or refuses a non-empty destination. Planted `a00-11-fake.json` beside the real results and
re-ran:

```
runner exit=0
a00-03 status after re-run: PASS failures: 0
planted a00-11-fake.json survived
  listed in PUBLISHED.sha256: 1
```

Three distinct contaminations in one run: the tamper is **erased** rather than detected, the deleted
artifact is **recreated** rather than reported missing, and a fabricated result that was never produced
by any gate **survives and is blessed by `PUBLISHED.sha256`**.

`uniqueOutput: true` in the manifest is asserted from `mkdtempSync` of the *run* directory only; it says
nothing about the publish destination.

### 7.5 Incomplete source binding — **CONFIRMED GAP (P1)**

```
SOURCES: 13 | run-a00 bound: false | tests/lib bound: false | any t_a00_ bound: false
```

`manifest.SOURCES` = 4 production files + 7 A00 library files + 1 fixture + 1 vector file. It excludes
`tests/run-a00.js`, `tests/lib.js` and **every** `tests/t_a00_*.js` — the code that decides pass/fail
and writes the records is outside the binding. Appending to `t_a00_06_controls.js` and re-running gives
`overall: "PASS"`, `runKind: "prepublication"`, and no record of the modified test file.

`pinnedObjectId` is `git hash-object` of the **worktree bytes**, not the commit's blob. It agrees here
(`sim.js` = `01fd42039dff7ba5…` both ways), but it is not a commit binding: a dirty tree would report
the dirty object id and look pinned. `runKind` correctly degrades to `prepublication` for a dirty tree,
and the candidate's published run is honestly recorded as `commit` at `5ec4720`.

### 7.6 Unqualified Linux runtime claim — **HANDLED, with a note**

`claimRuntime('linux-x64')` refuses on win32 (`COG-A00-RUNTIME`), with an explicit actual platform and
with `process.platform`; the manifest carries
`"qualification": "windows cross-check; qualified Linux x64 Node 24.23.0 / Acorn 8.19.0 not used"`.
The claim is correctly not made. The candidate ran on **Node v22.13.0**, this audit on **v24.23.0**;
the difference is immaterial to every finding (all reproduced on v24.23.0), and the Linux run remains
owed.

---

## 8. The 6,000 comparisons, per-oracle digests, signed-zero discrimination

### 8.1 Candidate-to-oracle, not baseline self-comparison — **CONFIRMED**

`t_a00_01_legacy.js` compares `ours = evaluate('B0-8', …)` against
`prod = oracles.run(w, values, nh)`; `oracle.makeOracles()` slices `brainRun` out of `sim.js`, `think`
out of `closeup.js`, `forward` out of `persons.js` by function-text extraction and runs each in its own
scope with its own buffers. **8 cells (nh 3/4/6/8 × f32/f64) × 250 cases × 3 functions = 6,000**, all
`exact: 250/250`, `mismatches: 0`, `maxDiff: 0` in every cell. Reproduced: **147 subcases, 0 failures,
exit 0, twice**, all 11 result files identical after timestamp strip. `battery-hashes.json` freezes one
hash per cell and A00-01 fails on drift.

### 8.2 Per-oracle digests — **raw worktree versus canonical/executed digest**

`a00-01-cells.json` carries three distinct digests. Measured here:

| path | file | **worktree bytes** (LF, as committed) | **canonical text** (CRLF-converted extracted function) | **published in `a00-01-cells.json`** | **git blob object id** |
|---|---|---|---|---|---|
| `brainRun` | `sim.js` | `8e6a53505e25f355…` | `d728c1ac6df743dd…` | `d728c1ac6df743dd…` | `01fd42039dff7ba5…` |
| `think` | `closeup.js` | `f0e94cf5647735b2…` | `a402841b7ebda1a0…` | `a402841b7ebda1a0…` | `52cda250c68a…` |
| `forward` | `persons.js` | `44acea0d4d8812dc…` | `eac27997b1050693…` | `eac27997b1050693…` | `204162e2f087…` |

Full values:

```
worktree LF : brainRun 8e6a53505e25f3551b95c916eb9bc64fbcb66b2cefbb8d87fd2d793350b2ac41
              think    f0e94cf5647735b298692af9bbf9c221e5434721961c83a8b03d74ed1a202e72
              forward  44acea0d4d8812dc5b2998f3574b52e6f1a692632bab44eff13c6071fd842259
canonical CRLF: brainRun d728c1ac6df743dd995dee0dc973bf9aebf66c5d9ddcfda7a8b5951f1c4ab2e9
              think    a402841b7ebda1a0427e5d3d167f1f1569a5e644e1b29a788417309825c7a220
              forward  eac27997b1050693f90f90890630979637829a51d320c24909c9753949cade9b
```

So the **executed** oracle text and the **published** digest agree (both CRLF), while the **worktree
bytes** and the **git blob object id** are two further, different values. Three of the four are recorded
somewhere in the evidence and no document says which is which.

The committed tree has **LF**, there is **no `.gitattributes`** in the candidate tree, and the oracle
slices function text and hashes the CRLF form. On a clean checkout — including the qualified Linux
runtime — the digest column will differ from the published one while the numerical results do not. Same
class as the R1 F-8 line-ending finding, now on the A00 evidence: it does not weaken the numerical
comparison, but the digest column cannot serve as a cross-runtime pin unless the convention is declared,
and `pinnedObjectId` binds the worktree object, not the text that was actually hashed.

### 8.3 The reported 14-versus-15 subcase discrepancy — **CONFIRMED**

| Field | Committed `a00-01.json` | Fresh run at `bfbb650` |
|---|---|---|
| total subcases | **14** | **15** |
| group `A00-01 three-path equivalence` | **9** | **10** |
| `a00-01-cells.json` `digests` | CRLF values | LF values |
| every other field | identical | identical |

`a00-02…a00-09` match a fresh run exactly apart from `startedAt`/`finishedAt`. Only `a00-01` drifts, and
it drifts in **subcase count** — the committed evidence was produced by a **different version of
`t_a00_01_legacy.js`** than the one in the tree.

The cumulative diff `5ec4720 → bfbb650` is 36 insertions / 36 deletions across 12 files, **all of them
result JSONs, logs, `manifest.json` and `PUBLISHED.sha256` — no test file changed.** The republish at
`bfbb650` **did not re-run** the suite; it copied evidence produced earlier from a tree that no longer
exists at the pin. `runKind: "commit"` at `5ec4720` is honest about when the run happened; `bfbb650` is
a republish of it. The consequence is that **the published A00-01 evidence is not reproducible from the
published commit** — a fresh checkout of `bfbb650` produces 15 subcases where the evidence shows 14.

This does not make the 6,000 numerical comparisons wrong (§8.1 — they reproduce exactly). It makes the
subcase *count* in the published record unattributable to the published tree.

### 8.4 Signed-zero discrimination — **partly confirmed (P2)**

The evaluator **does** preserve `−0`: a constructed `B0-8` with `BO = −0` and all `HO = −0` returns
`Object.is(output[0], −0) === true`. `persist.toJSON` canonicalises it away: the JSON text contains
**no** `-0`, and `fromJSON` restores `+0` — exactly as §5 declares. `Math.abs(0 − (−0)) === 0`, so a
tolerance comparator is blind to it; the candidate does use `Object.is` on the evaluation path, which
is right.

**But the signed-zero battery is weaker than it reads, and this was measured.** `battery.js` seeds `−0`
into *parameters* (`i % 3 === 0`) and *observation* channels (`i % 4 === 0`). Across the **200** cases
in the `signed-zero` category (8 cells × 25):

```
signed-zero category cases: 200 | with -0 params: 200 | with -0 OUTPUT: 0
```

`tanh(x)` is `−0` only for `x = −0`, and no generated case sums to exactly `−0`, so the cell named
"signed-zero" exercises `−0` *inputs* and never requires a `−0` *output* to be compared. The single
subcase that does construct a `−0` turn asserts `Object.is(r.outputs[0], −0)` on the candidate's own
evaluator — a self-check, not a candidate-to-oracle comparison. The 6,000 comparisons therefore do
**not** include a proven `−0`-output discriminator against production.

---

## 9. Independent fixtures applied to the candidate

Recomputed from `SPEC-COGNITION-A00-001` revision 1 with no candidate helper used for the expected
values (fixtures of `5ce944de`, re-applied to the candidate).

| Fixture | Expected (independent) | Candidate | |
|---|---|---|---|
| H=6 layout | `F = 104`, `BH = 84`, `HO = 90`, `BO = 102`, `BO2 = 103`, `REC = 104`, rec 36 | identical | PASS |
| H=8 layout | `F = 138`, `BH = 112`, `HO = 120`, `BO = 136`, `BO2 = 137`, rec 64 | identical | PASS |
| H=12 layout | `F = 206`, `BH = 168`, `HO = 180`, `BO = 204`, `BO2 = 205`, rec 144 | identical | PASS |
| R6 last-node basis (H=6) | `tanh(tanh(0.9)) = 0.614610880037512`, thrust `0.5` | exact | PASS |
| F12 last-node basis (H=12) | same | exact | PASS |
| B1-8 last-node basis (H=8) | same | exact | PASS |
| output bias | `tanh(0.7) = 0.6043677771171636`, `logistic(0.3) = 0.574442516811659` at every width | exact | PASS |
| state ownership | caller unmodified; two calls distinct arrays, equal values | true / true | PASS |
| terminal counter | `MAX_SAFE` refused as a start; `MAX_SAFE+1`, `MAX_SAFE+2`, `−1`, `1.5` refused; `0` accepted; step from `MAX_SAFE−1` lands on `MAX_SAFE` | all as expected | PASS |
| signed zero | evaluator `−0`; JSON no `-0`; restore `+0`; tolerance blind | as declared | PASS as declared |
| B1-Z frozen block | `evaluate` must refuse a nonzero frozen weight | **accepted**; separation `7.703e−3` | **FAIL** |

---

## 10. Classification

### 10.1 Confirmed implementation defects

| ID | Sev | Defect |
|---|---|---|
| A00-F01 | **P1** | `evaluate()` does not enforce `kind.frozenRec`; B1-Z with a nonzero recurrent weight and nonzero retained activation evaluates normally (7.703e−3). Persistence-only refusal. |
| A00-F01b | P2 | With `A < H`, a frozen recurrent weight with an active destination still reads retained activation from an inactive source (`−7.867e−3`, `−1.718e−2`); undocumented and untested. |
| A00-F01c | P2 | `−0` passes the frozen check (`−0 === 0`). |
| A00-F03a | P2 | `persistence.validate` accepts any string `contractId`; an uninterpretable contract survives `build → toJSON → fromJSON`. |
| A00-F03b | P2 | `build()` writes `activeHidden` top-level only; the developmental contract on the record is incomplete. |
| A00-F03c | P3 | `allowedSensors` entries validated as fractions, not flags (`0.5` accepted); `social` copied unvalidated and unconsumed. |
| A00-F03d | P3 | `integrity` accepts a getter returning different values per read; validation and evaluation see different masks. |
| A00-F06a | **P1** | Runner verdict is the exit code alone; a gate record with `status: "FAIL"` and 1 failure yields `overall: "PASS"`, exit 0. `checkStep` exists and is not wired in. |
| A00-F06b | **P1** | `PUBLISHED.sha256` is written and never verified; tampered and deleted artifacts go unnoticed. |
| A00-F06c | P2 | Publish destination is neither emptied nor refused: a re-run erases a tamper and **blesses a planted `a00-11-fake.json`**. |
| A00-F06d | **P1** | Source binding excludes `tests/run-a00.js`, `tests/lib.js` and every `t_a00_*.js`; `pinnedObjectId` is the worktree object, not the commit blob. |

### 10.2 Missing or non-discriminating acceptance evidence

| ID | Sev | Gap |
|---|---|---|
| A00-F04a | **P1** | A00-09 `source-only leak` plant is **inverted**: passes iff the evaluator is correct. A defective evaluator was not detected. |
| A00-F04a′ | **P1** | A00-09 `double scaling` plant is **inverted in effect**: throws with the correct evaluator, passes with a double-scaling one. |
| A00-F04b | **P1** | A00-09 `excessive clear` and `restore snapshot` compare fabricated literals; they pass with any evaluator. |
| A00-F04c | P2 | A00-03 `wrong stride` tests a literal (`{stride:15}`) against a literal. |
| A00-F04d | P2 | A00-06's three altered implementations are a private reimplementation; `evaluate()` is not exercised by them. |
| A00-F04e | P2 | A00-07 `sequential cursor` compares a private LCG to itself; `architecture id in a shared key` is two `draw` calls. |
| A00-F04f | P2 | Growth resurrection and quiet-release resurrection are correct in code but **not planted**. |
| A00-F01d | P2 | No test evaluates `B1-Z` at all. |
| A00-F05 | P2 | The realized-count loop draws **one locus key 138 times**; distinct-locus enumeration exists but is not what the subcase measures. No seed/scenario manifest; active (17A+2+A²) and sensor-enabled counts absent. |
| A00-F02b | P2 | `assertPaired` validates **row 0 only**; whole-sequence hashing is by object identity. |
| A00-F08 | P3 | The signed-zero battery has 200/200 `−0` params and **0** `−0` outputs; no candidate-to-oracle `−0` discriminator exists. |
| A00-F09 | P3 | Committed `a00-01.json`/`a00-01-cells.json` come from a different test-file version (14 vs 15 subcases) and CRLF digests; the republish did not re-run. |

### 10.3 Specification ambiguities

| ID | What the spec does not settle |
|---|---|
| A00-F02a | A00-04 wants "two paired histories … opposite truth", which reads as an intentional no-information episode (row B), while the only defensible predicate for a matched architecture comparison is "same observation ⇒ same truth" (row A). Two predicates are needed; the spec names one gate. |
| A00-F01b | Whether a frozen recurrent weight whose destination is outside the active prefix may be read. |
| A00-F03b | Whether the developmental contract lives on the record root or inside `development`. |
| A00-F05b | Whether "expected/actual mutation counts" must be realized over distinct loci with a declared `p`. |
| A00-F08b | Whether "persist signed zero numerically canonicalized by JSON" binds the *serializer* or the *runtime's* `JSON.stringify` — AD-D031/AD-D034 adopted the former; the candidate implements it correctly under that reading. |

### 10.4 Named operational limitations

| ID | Limitation |
|---|---|
| L-1 | Windows cross-check only (Node v24.23.0 here, v22.13.0 in the candidate's own run). **Qualified Linux x64 bit-exactness remains owed.** No claim in this packet extends to it. |
| L-2 | The candidate's published run was made on a dirty tree before `bfbb650`; `bfbb650` is a **republish, not a re-execution**, and `a00-01` drifted from the committed test file. |
| L-3 | `research/cognition-a00-001/results/` (the in-tree copy) is not listed in `manifest.evidenceHashes`, which covers `research/cognition-001/results` only; the in-tree A00 results are not protected by the "historical evidence unchanged" check. |
| L-4 | The digest column is line-ending dependent with no `.gitattributes`; it cannot serve as a cross-runtime pin as published. |
| L-5 | Both copies of `results/` carry a self-referential `PUBLISHED.sha256` line (`36fa4a8c… *PUBLISHED.sha256`) that can never match the file's own content. |
| L-6 | `−0` in the frozen block is accepted by the frozen check by `===` semantics; harmless in value, but it means the signed-zero clause and the frozen clause interact in a way the spec does not address. |

---

## 11. Minimum correction list

Ranked; each is the smallest change that removes the finding. **No repair is performed here.**

1. **A00-F01 / F01d — enforce `frozenRec` on the evaluation path.** `evaluate()` must refuse a nonzero
   recurrent parameter for a `frozenRec` kind, and a gate must evaluate `B1-Z` with a nonzero frozen
   weight **and a nonzero retained activation** and require rejection with `COG-A00-FROZEN`.
   Persistence refusal alone does not close it.
2. **A00-F04a / F04a′ — invert the two inverted plants.** Each must substitute a defective evaluator
   and require the *plant body* to throw; with the correct evaluator it must not throw.
3. **A00-F04b / F04f — give `excessive clear`, `restore snapshot`, growth resurrection and quiet-release
   resurrection real defective implementations**, each with a control run showing the body passes with
   the correct one.
4. **A00-F06a — wire `checkStep` into the runner.** `overall` must be `FAIL` when any gate record has
   `status !== "PASS"` or any failures, whatever the exit code.
5. **A00-F06b / F06c — verify `PUBLISHED.sha256` on read, and refuse or empty a non-empty publish
   destination**; never let a pre-existing file be blessed by a new `PUBLISHED.sha256`.
6. **A00-F06d — bind the executed test code.** Add `tests/run-a00.js`, `tests/lib.js` and every
   `tests/t_a00_*.js` to `SOURCES`; record the **commit blob** object id as well as the worktree hash.
7. **A00-F02a / F02b — two predicates.** Keep `assertPaired` for row A; add `assertIndistinguishable`
   for row B (identical sequences, opposite truths, episode flagged); keep row C refused. Validate the
   **full sequence** with `sequenceHash`.
8. **A00-F03a / F03b — validate the developmental contract against the registry** and persist
   `activeHidden` inside `development` as well as at the root.
9. **A00-F03c / F03d — validate `allowedSensors` as flags (`0`/`1`), `social` as a declared capability,
   and copy `integrity` into a typed array before validating.**
10. **A00-F05 — realize mutation counts over distinct loci** with a declared `p`, a seed/scenario
    manifest, and the active (17A+2+A²) and sensor-enabled counts reported alongside stored/mutable.
11. **A00-F08 / F09 — add a candidate-to-oracle `−0` output discriminator**, declare the line-ending
    convention for per-oracle digests, and make the committed evidence reproducible from the pin.

---

## 12. Positive findings that remain valid

Stated explicitly so nothing above is read as withdrawing them. Each was measured independently, not
taken from the candidate's report.

| # | Positive finding | How verified |
|---|---|---|
| P-1 | **6,000 comparisons are genuine candidate-to-oracle**, not baseline self-comparison | `evaluate(...)` vs `oracles.run(...)`; three oracle functions from three different production files, three distinct digests; 8 cells × 250 × 3, all exact, `maxDiff: 0` |
| P-2 | **Layout arithmetic exact at H = 6, 8, 12** | `F = 104 / 138 / 206`, `BH`, `HO`, `BO`, `BO2`, `REC`, rec `H²` — recomputed from the spec |
| P-3 | **Last-node basis exact at all three widths** | `tanh(tanh(0.9)) = 0.614610880037512` exact for R6, B1-8, F12 |
| P-4 | **Terminal-counter split correct** | `MAX_SAFE` refused as a start; non-safe values refused; step from `MAX_SAFE−1` lands on `MAX_SAFE` |
| P-5 | **State ownership correct** | caller state unmodified; two calls distinct arrays, equal values; result never the input array |
| P-6 | **Continuation exact** | 64 steps original-vs-restored, no first difference; widths 3→6→4→8 exact |
| P-7 | **Injury arithmetic exact** | `0.2941296281990527` then `0.12935093566858982`; double-scaled alternative differs by `6.356e−2` |
| P-8 | **Injury semantics correct in the implementation** | no source leak; no excessive clear; quiet release; no growth resurrection |
| P-9 | **Distinct-locus enumeration correct** | B0-8 138/138, B1-Z 138/202, R6 140, F12 206, realized 1 of 138 at `p = 0.02` |
| P-10 | **Locus key construction correct** | key stable and shared across architectures where the spec requires it |
| P-11 | **Runtime claim guard works** | `claimRuntime('linux-x64')` on win32 refused; no Linux claim made |
| P-12 | **Signed-zero canonicalization implemented as declared** | evaluator preserves `−0`; `toJSON` collapses; `fromJSON` restores `+0`; `Object.is` on the evaluation path |
| P-13 | **Suite is reproducible** | two full runs, fresh directories: exit 0, `overall: PASS`, 147 subcases, all result files identical after timestamp strip |
| P-14 | **Historical evidence preserved by this audit** | candidate tree results hashes identical before and after every run; no prior packet touched |

**The distinction that matters:** the *numerics* of this candidate are in good order, and several of the
hardest pieces (layout, basis, counter, ownership, continuation, injury arithmetic, locus enumeration)
are right. What fails is the **acceptance machinery** — the predicates that are supposed to prove those
things cannot fail — plus the one unguarded evaluation path (A00-F01) and the runner's verdict binding.
A correction effort should leave P-1…P-14 alone and change only what §11 names.

---

## 13. What this audit did not do

- No implementation repair, no test edit in the candidate tree, no R2, no G0, no training, no
  production change, no main write, no CI dispatch.
- No qualified-runtime substitution: Windows is cross-check only, and **the Linux run is still owed**.
- No new A00 battery, no optimizer, no held-out seeds. Fixtures are analytic references and constructed
  diagnostic inputs built from `SPEC-COGNITION-A00-001` revision 1 and the `5ce944de` fixture set.
- No claim that the candidate's numeric results are wrong: they reproduce exactly on this machine. The
  finding is that the **acceptance machinery does not discriminate**, and that one evaluation path is
  unguarded.
- No publication through the candidate's runner: every file in this packet was written outside the
  candidate tree and committed on a separate evidence-only branch.
- The prior packets (`5ccb6b98`, `f8169068`, `c0dad116`, `4b5172eb`, `6fbc582a`, `5de2b170`, `c12166c8`,
  `5ce944de`) are untouched.

---

## Appendix A — artifacts and how to reproduce

| File | What |
|---|---|
| `A00-CANDIDATE-AUDIT.md` | this audit |
| `A00-AD039-REGRESSION-CHECKLIST.md` | the minimum regression checklist for the AD-D039 correction |
| `probe-results.json` | direct probe output: F01, F02, F03, F05, per-oracle digests (LF and CRLF) |
| `plant-substitution.json` | F04 plant substitution: correct vs defective evaluator for each plant |
| `probes/a00-probes.js` | probe source; run with cwd = the pinned tree |
| `probes/a00-plant-substitution.js` | plant-substitution source; same convention |
| `probes/repro-f06.sh` | F06 reproduction: `NODE_EXE=<node> sh repro-f06.sh <pinned-worktree> <scratch-base>` |
| `a00-candidate-audit-manifest.json` | artifact manifest with sha256 per file, runtime identity, full-suite run hashes |
