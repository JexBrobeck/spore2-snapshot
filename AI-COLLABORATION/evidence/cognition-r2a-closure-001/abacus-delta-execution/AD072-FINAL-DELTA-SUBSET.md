# AD-D072 — R2a FINAL DELTA: MINIMAL FOUR-ITEM REGRESSION SUBSET

Prepared against the accepted R2a instrument (`c10076ad` implementation, `9bd6b2bd` publication,
AD-D068 acceptance packet `55ca6d58`). This subset exists for **one purpose**: to establish, on the
successor's exact pin, that four bounded interface corrections landed and that the complete four-gate
instrument and its leakage controls are preserved.

It is **not** a general-purpose acceptance framework, it does **not** reopen the fifteen accepted
rows, and it imposes **no** R2b requirement.

| | |
|---|---|
| directive | AD-D072 / R2a final delta preparation |
| authority | AD-D071 authorizes C1–C4 to Freebuff; AD-D068 accepts the development-stage instrument |
| predecessor pins | implementation `c10076ad5b00058a7738ad0ef351fd56aa6e8d70`; publication `9bd6b2bd5fbe0d358fca6ab532dce6bfed3874fb` |
| predecessor evidence | `abacus/cognition-001-r2a-acceptance-review` = `55ca6d58e106563ce6c86d62ab85960aef78263a` (six evidence-only additions) |
| successor pin | **NOT YET RELAYED — execution is blocked pending the exact SHA** |
| status | **PREPARED, NOT EXECUTED** |

---

# 1. What the subset contains

Four correction items, one preservation item, and nothing else.

| Item | Correction | What must be true afterwards |
|---|---|---|
| **C1** | explicit overall accuracy | the summary carries an explicit overall accuracy `correct/trials` beside the attempted accuracy |
| **C2** | refuse partial-coverage summaries in the chance-band diagnostic | the ceiling diagnostic refuses a summary whose coverage is not full, instead of silently comparing a partial-accuracy number against a full-coverage band |
| **C3** | enforce `access: 'none'` observation denial | an arm declared `access: 'none'` cannot read an observation step at all; a read throws rather than returning a row |
| **C4** | reject choices before `decisionStep` | a decision recorded at a step earlier than the decision frame is not scored as a valid answer |
| **P** | preservation | the complete four-gate instrument, its 66 subcases, its five named leakage plants, its zero-edit no-op control, and the accepted A00 source binding are all still present and still green |

**Ordering note (binding for this subset).** C4 changes what `outcomeOf` does with an early step, and
C1/C2 change the summary shape. The subset therefore tests C1 and C2 against **hand-built summaries**
and hand-built decision records, so that a change in one correction cannot mask a change in another.
C3 is tested on the probe alone, with no scoring in the path.

---

# 2. The known-answer fixtures

Each fixture carries the answer computed **by hand** from the definitions, not from any output of the
successor implementation. The derivation is written out so a reader can check the number without
running anything.

## 2.1 C1 — explicit overall accuracy

Let `correct`, `incorrect`, `abstention`, `timeout`, `invalid` be the five counts, `n` their sum.

| # | Counts `(c, i, a, t, v)` | attempted `c/(c+i)` | **overall `c/n`** | coverage `(c+i)/n` | signed `(c−i)/n` |
|---|---|---|---|---|---|
| C1-a | (0, 0, 3, 0, 0) | `null` | **0** | 0 | 0 |
| C1-b | (2, 2, 0, 0, 0) | 0.5 | **0.5** | 1 | 0 |
| C1-c | (3, 1, 4, 2, 0) | 0.75 | **0.3** | 0.4 | 0.2 |
| C1-d | (0, 0, 0, 0, 0) | `null` | **`null`** | 0 | 0 |
| C1-e | (0, 2, 0, 0, 0) | 0 | **0** | 1 | −1 |
| C1-f | (1, 0, 0, 3, 0) | 1 | **0.25** | 0.25 | 0.25 |

C1-d is the empty set: overall accuracy is `null`, not 0, because there is no trial to be right about.
C1-a is the nonempty all-abstain set: overall accuracy is **0**, per AD-D068 correction 6 — the two
cases are deliberately different answers and the fixture pair distinguishes them.

## 2.2 C2 — refuse partial-coverage summaries in the chance-band diagnostic

The band is `0.5 ± 3√(0.25/n)`. At `n = 256`: σ = 0.03125, band **[0.40625, 0.59375]**.

| # | Summary offered | Expected |
|---|---|---|
| C2-a | `n = 256`, decided 256, accuracy 0.5, coverage 1 | **accepted**, band `[0.40625, 0.59375]` |
| C2-b | `n = 256`, decided 128, accuracy 0.5, coverage 0.5 | **refused** — partial coverage |
| C2-c | `n = 256`, decided 64, accuracy 0.5, coverage 0.25 | **refused** — partial coverage |
| C2-d | `n = 256`, decided 0, accuracy `null`, coverage 0 | **refused** — nothing decided (the existing refusal, which must survive) |
| C2-e | `n = 256`, decided 256, accuracy 0.30, coverage 1 | **refused** — outside the band |
| C2-f | `n = 256`, decided 256, accuracy 0.60, coverage 1 | **refused** — outside the band |

C2-b and C2-c are the new refusals: 0.5 is inside the band, so a coverage-blind implementation accepts
them. That is the defect C2 names. **A fixture that only tested accuracy-outside-the-band would not
distinguish the correction from the uncorrected code** — hence C2-b/C2-c carry the item.

Note the band's `n` is the trial count, not the decided count; the fixture fixes `n = 256` so that a
partial-coverage summary is offered the *correct* band for its trial count and is still refused for
its coverage.

## 2.3 C3 — `access: 'none'` observation denial

| # | Arm declaration | Operation | Expected |
|---|---|---|---|
| C3-a | `access: 'none'` | `probe.step(decisionStep)` | **refused** — no observation read at all |
| C3-b | `access: 'none'` | `probe.step(0)` | **refused** |
| C3-c | `access: 'decision'` | `probe.step(0)` where `decisionStep = 4` | **refused** (existing behaviour, must survive) |
| C3-d | `access: 'decision'` | `probe.step(4)` | **allowed**, returns the masked row |
| C3-e | `access: 'full'` | `probe.step(0)` and `probe.step(4)` | **allowed** |
| C3-f | `access: 'none'` | constructing the probe, reading `id`, `delay`, `decisionStep`, `deadline`, `length` | **allowed** — metadata is not an observation |
| C3-g | `access: 'none'` | the six arms declared `access: 'none'` still produce their declared outcomes | `alwaysLeft` correct 128 / incorrect 128; `alwaysRight` the reverse; `absent` abstention 256; `invalid` invalid 256 |

C3-f is the discriminator against an over-correction: denying metadata access would break `random`
(which reads `seed`), `alwaysLeft` (which reads `deadline`), `absent`, `invalid` and the arms' step
reporting. C3-g is the discriminator against a denial that is implemented by returning `null` instead
of throwing: a `null` row makes `signChoice(null)` return `null`, and `alwaysLeft` would then abstain
instead of answering left.

## 2.4 C4 — reject choices before `decisionStep`

| # | Decision `(choice, step)` | `decisionStep` | `deadline` | Expected |
|---|---|---|---|---|
| C4-a | (0, 4) | 4 | 5 | `correct` if truth 0 — the decision frame itself is allowed |
| C4-b | (0, 3) | 4 | 5 | **refused** — before the decision frame |
| C4-c | (0, 0) | 4 | 5 | **refused** |
| C4-d | (0, 5) | 4 | 5 | `correct` — the grace step is still admitted |
| C4-e | (0, 6) | 4 | 5 | `timeout` — beyond the deadline (must survive) |
| C4-f | (null, 3) | 4 | 5 | **refused** — an early step is malformed even with no choice |
| C4-g | (0, −1) | 4 | 5 | `invalid` — a negative step (existing behaviour, must survive) |
| C4-h | (0, 4.5) | 4 | 5 | `invalid` — a non-integer step (existing behaviour, must survive) |

C4-f is the discriminating case: an implementation that returns `abstention` for `choice === null`
**before** checking the step would pass C4-b and fail C4-f. The correction is about the record, not
about the choice.

**Expected refusal code.** The subset does not prescribe the error code. It requires only that the
record is not scored as `correct` or `incorrect`, and that whatever is returned or thrown is the same
thing C4-b and C4-c return. Naming a code in advance would be prescribing an interface the director
has not fixed.

---

# 3. Preservation checks (item P)

Preservation is confirmed by the instrument's own machinery, not by a new harness.

| # | Check | Pass condition |
|---|---|---|
| P-1 | the submitted runner still executes | `node research/cognition-r2a-001/tests/run-r2a.js` exits **0** |
| P-2 | four gates still present and green | `overall PASS`, `gates 4`, gate identities `R2A-01`…`R2A-04`, each `status PASS` |
| P-3 | subcase inventory preserved | `subcases` reported; **66** expected, and any change is stated with its reason rather than silently accepted |
| P-4 | leakage controls preserved | `implementationPlants 5`, `plantDetections 5`, `noopControls 1`, `noopControlsDetected 0`, `auditCells 12`, `detectorRuns 60` |
| P-5 | each plant still trips its own named code | `timing`→`TIMING`, `stream`→`STREAM`+`CHANNEL`, `channel`→`CHANNEL`, `order`→`ORDER`, `identifiers`→`ID`, each in 12/12 cells; no-op clean in 12/12 |
| P-6 | accepted A00 sources unbound by the change | the six A00 files and `sim.js`, `closeup.js`, `persons.js` object-identical to `de7ba31e` |
| P-7 | disposable-copy execution intact | `execution disposable-copy`, `copyVerifiedBefore true`, `copyVerifiedAfter true`, `gitPresent false` |
| P-8 | the publication verifies on the read side | fresh `--publish` then verify: `ok true`, **`lineEndingsNormalised []`**, 0 changed/missing/unexpected |
| P-9 | the fifteen accepted rows still hold | the AD-D068 probe re-run against the successor pin: **15 PASS / 0 FAIL** |

**P-3 is the one check that may legitimately change.** C1 adds a field, C2 adds a refusal, C3 adds a
denial and C4 adds a rejection — each may add a subcase. A successor whose subcase count rises is not
in violation; a successor whose subcase count *falls*, or whose count rises with no stated reason, is.
The reported value is recorded either way and never coerced.

**P-9 is a re-run, not a reopening.** The fifteen rows are accepted; re-running the AD-D068 probe is a
regression check on them, and a failure would be reported as a **regression of an accepted row**, not
as a new finding.

---

# 4. Execution contract

Executed only after the exact successor implementation pin is explicitly relayed.

1. Fresh worktree at the relayed pin; `git status --porcelain` empty; record `git rev-parse HEAD`.
2. Record the successor's own publication SHA and its parent, if relayed.
3. Run §2 fixtures C1, C2, C3, C4 through a single probe file, each item reported separately with its
   hand-derived expected value.
4. Run §3 P-1 … P-8 through the instrument's own commands.
5. Re-run the AD-D068 acceptance probe for P-9.
6. Report: four item verdicts, nine preservation verdicts, the subcase-count delta with its reason if
   any, the execution identity, and a **READY / HOLD** recommendation.

**Stop conditions.** If the relayed pin is absent from origin, or its tree is dirty, or the four
corrections are not all present, the run stops and reports which item is absent — it does not
substitute an earlier pin, and it does not poll.

---

# 5. What this subset deliberately does not do

- it does not re-derive the fifteen accepted rows or restate their verdicts;
- it does not test sample sizes, delays, conditions, comparison matrices or inference plans — those are
  R2b decisions;
- it does not build a second task engine, a second scorer or a second leakage auditor;
- it does not name an error code the director has not fixed;
- it does not treat a legitimate subcase-count increase as a defect.

---

# 6. Status

**Prepared, not executed.** Blocked pending the exact successor implementation pin.

No repair, no polling, no training, no R2b, no G0, no production change, no CI dispatch, no main write.

---

# 7. AD-D076 clarification appended (original preparation record preserved above)

**Directive.** AD-D076, binding clarification to C4-f.

**Original expectation, retained as prepared:** C4-f (`choice: null, step: 3`, `decisionStep = 4`)
expected **a refusal** — the record was treated as an early-step defect like C4-b and C4-c, and the
item required all three early fixtures to receive the same response. The text above in section 2.4 is
unchanged and stands as the original preparation record.

**Ruling.** C4-f must expect **abstention**. No actual choice was made, so there is nothing to be
premature about. C4 rejects premature left/right choices, not absent choices. The original C4-f
expectation is **superseded**.

**What changed in the probe, and what did not.**
- the pass condition now requires `C4-f -> abstention`, and the shared-response condition is computed
  over C4-b and C4-c only;
- the ordering discriminator is **C4-b and C4-c** alone, exactly as the directive states;
- `absentChoiceAtEarlyStep` is recorded as a measured value, not as a pass condition;
- every other expectation in C1–C4 and P-1…P-9 is untouched.

**Measured on the successor.** `C4-b -> invalid`, `C4-c -> invalid`, `C4-f -> abstention`. The two
premature-choice fixtures agree with each other and neither is scored as an answer.

**One consequence worth recording.** The clarification does not weaken the item, because the baseline
discrimination never rested on C4-f alone: on the predecessor `c10076ad`, C4-b and C4-c were both
scored **correct** before `decisionStep`. That is what makes the item non-vacuous, and it is unaffected
by the ruling.

**Baseline row superseded for C4-f only.** `ad072-baseline-predecessor.json` records C4-f as
`abstention` on the predecessor, which now coincides with the required successor value. That row is
therefore no longer a discriminator, and it is retained in the baseline file unedited as the historical
measurement it is.
