# R2a report — validation of the delayed forced-choice instrument

**Status: delivered for independent review. Instrument validation only.**
Branch `research/cognition-r2a-001`, base `de7ba31eb2b5a4642b3dbd4a1467e3eaf33949f8`
(the accepted A00 implementation, unchanged). The exact implementation and publication pins are
recorded in the delivery record and in the published `manifest.json`; this file cannot contain its
own commit hash.

Branch `research/cognition-r2a-closure-001` is the bounded closure (AD-D071). It is based on the
accepted R2a publication `9bd6b2bd5fbe0d358fca6ab532dce6bfed3874fb` and corrects four contract
details (§8). The environment, the controller genomes, the random streams, the evaluator, the
leakage battery, the runner and the statistical protocol are unchanged.

All numbers below were produced by the committed gates on Windows x64 with Node v22.13.0. This is a
cross-check, not a qualified runtime. A qualified Linux run is still owed.

## 1. What was asked, and what measured it

| Requirement | Evidence | Result |
|---|---|---|
| recover the R2 design | `RECOVERY.md`, seven pins | adopted E01, the known-answer controls, the information contracts; eight open decisions declared |
| delayed forced choice at 1, 4, 16, 64 | R2A-01 | 12 cells × 256 trials = 3072 episodes, all shapes and steps checked |
| seven independent controls | R2A-02 | twelve arms, all as declared (table in §3) |
| balanced labels, matched histories | R2A-01 | exactly 128/128 per cell; twin pairs differ only on declared channels; the accepted predicate accepts 96 independently built comparisons |
| the no-information ceiling, and no false imposition | R2A-02 | 16 ceiling checks pass; an informed arm is refused by name; an undecided arm is refused for a different reason |
| scoring for five outcomes, two denominators and the choice window | R2A-02 | correct, incorrect, abstention, timeout, invalid, each counted apart, 256 records each; attempted accuracy and accuracy over all trials are separate; a choice before the decision step is invalid |
| leakage detectable in five channels | R2A-03 | 60 clean detector runs; five one-line plants, five named detections; no-op clean |
| deterministic fixtures, reproducible results | R2A-01, R2A-04, runner | two constructions agree; repeat runs agree; the execution copy is hashed before and after |

Gates: 4. Subcases: 16, 35, 12, 11 — 74 in total. Counts come from the gate records in the
published packet, not from this table. The closure branch adds eight subcases to R2A-02; the
earlier 66 subcases keep their substantive results.

## 2. The task

One trial: a directional cue at step 0, then delay steps with blank and distractor observations,
then a choice. Truth 0 is left, 1 is right. The cue is written to `foodA` at step 0 only, as −1 or
+1. The external trace, where the condition grants it, is written to `traceA` at every step as
`cue × 0.9^step`, so its sign survives 64 steps. The distractors are a declared hash stream that
contains no truth, no identifier and no position.

Three conditions:

| Condition | Cue | Trace | Prefix information | Purpose |
|---|---|---|---|---|
| `cue-internal` | step 0 | none | informative | does retained state carry the cue? |
| `cue-external` | step 0 | every step | informative | is supplied memory sufficient? |
| `cue-absent` | none | none | absent | what happens with no information at all? |

## 3. Measured controls

Every entry is 256 trials. `—` means the arm made no decision, so no accuracy is claimed: abstention
is not a correct answer and is never counted as one. The ceiling band for 256 trials is
0.4063 to 0.5938 (0.5 ± 3 binomial standard errors).

| Arm | `cue-internal` 1 / 4 / 16 / 64 | `cue-external` 1 / 4 / 16 / 64 | `cue-absent` 1 / 4 / 16 / 64 |
|---|---|---|---|
| `recurrentLatch` (A00 B1-8) | 1.0 / 1.0 / 1.0 / 1.0 | 1.0 / 1.0 / 1.0 / 1.0 | — / — / — / — |
| `perfectMemory` (oracle) | 1.0 / 1.0 / 1.0 / 1.0 | 1.0 / 1.0 / 1.0 / 1.0 | — / — / — / — |
| `externalTrace` | — / — / — / — | 1.0 / 1.0 / 1.0 / 1.0 | — / — / — / — |
| `reactive` (left tie-break) | 0.5 / 0.5 / 0.5 / 0.5 | 0.5 / 0.5 / 0.5 / 0.5 | 0.5 / 0.5 / 0.5 / 0.5 |
| `alwaysLeft` | 0.5 / 0.5 / 0.5 / 0.5 | 0.5 / 0.5 / 0.5 / 0.5 | 0.5 / 0.5 / 0.5 / 0.5 |
| `random` | 0.539 / 0.500 / 0.492 / 0.484 | 0.531 / 0.492 / 0.469 / 0.445 | 0.457 / 0.547 / 0.492 / 0.547 |
| `misleading` (inverted trace) | — / — / — / — | 0.0 / 0.0 / 0.0 / 0.0 | — / — / — / — |
| `statelessZero` (A00 B0-8) | — (256 abstentions) | — (256) | — (256) |

Outcome counts, all cells: `absent` 256 abstentions, `late` 256 timeouts in the informed
conditions, `invalid` 256 invalid actions. In `cue-absent` the `late` arm abstains rather than
times out, because a missing choice is classified before the deadline is considered.

Reactive, always-left and always-right are exactly 0.5 because the labels are exactly balanced.
The random draw is deterministic per trial and its twelve values fall inside the band; a single
fixed draw is not a statistical estimate, and none is claimed.

## 4. The no-information ceiling, and where it does not apply

The bound is stated with its assumptions, and it is checked only where they hold.

- Assumption 1: the delivered observation history does not depend on the truth. Measured, not
  assumed: in `cue-absent` the two truths of a twin pair deliver byte-identical histories
  (16 twin pairs × 4 delays), and in the informed conditions they differ only on `foodA` at step 0
  (and `traceA` where granted).
- Assumption 2: the labels are balanced. Measured: exactly 128/128 in every cell.
- Under both, no policy that maps a history to a choice can exceed 0.5 expected accuracy over the
  label assignment. The four uninformed policies fall inside the 0.4063–0.5938 band at every delay.

It does not apply to an arm that saw the cue earlier. The same `B1-8` latch scores 1.0 at all four
delays in `cue-internal`, and the guard refuses to apply the ceiling there: `score.assertCeiling`
throws `COG-R2A-CEILING` with the reason "does not apply", and the gate tests that refusal. Asking
for the ceiling on an arm that decided nothing is refused for a different reason, "nothing was
decided". So the instrument cannot quietly hold an informed agent to a floor it never faced, and it
cannot call an abstention a ceiling result.

## 5. Leakage

Five side channels, one exact audit each. The device is a twin pair: same index, same declared
stream, opposite truths.

| Channel | Audit | Clean | Planted defect | Detected as |
|---|---|---|---|---|
| timing | decision step, deadline and episode length must not depend on the truth | pass, 12 cells | `decisionStep: delay + truth` | `COG-R2A-LEAK-TIMING` |
| stream | the distractor stream must follow its declared derivation, and both twins must share it | pass | stream key includes the truth | `COG-R2A-LEAK-STREAM` |
| channel | a channel the condition does not grant must be equal across twins | pass | `energy` written from the truth | `COG-R2A-LEAK-CHANNEL` (names `energy`) |
| order | a position rule must not predict the truth | pass | trials sorted by truth | `COG-R2A-LEAK-ORDER` |
| identifiers | identifier parity must not predict the truth | pass | `id = position × 2 + truth` | `COG-R2A-LEAK-ID` |

Measured: 60 clean detector runs (12 cells × 5 detectors) and 5 plants. Each plant fails all 12
cells, and in each cell the primary detector is the one the plant targets. The `order` plant also
trips the identifier audit, which is reported rather than hidden: sorting by truth makes the
identifier informative too. The zero-edit no-op loads the same source with the same hash, passes
all 60 runs, and earns no detection credit.

## 6. Acceptance rule applied

The same three-part rule as the accepted A00 work:

1. the original implementation passes: all four gates, zero failures;
2. an actual targeted defect fails the same predicate: each plant is the real `lib/env.js` compiled
   with one anchored, exactly-once edit, and the unchanged audit rejects it with the named code;
   an uncaught plant is a gate failure (`COG-R2A-PLANT`);
3. the loaded no-op passes: zero edits, identical source identity, no detections.

## 7. Limits

- **Instrument only.** No training, no optimizer, no architecture comparison, no superiority
  claim. The latch is hand-set to show that the task is solvable and that its information is
  present; it is not evidence that learning finds a latch.
- **The perfect-memory and trace arms are policies**, not learned behaviour. They bound the task,
  not an agent.
- **The task is new.** The 14 channels are the accepted A00 channel names used as data; this is not
  the production sensor suite and says nothing about the ecology.
- **Single deterministic draw.** Each random control is one fixed draw per cell. Inside the band is
  not the same as an estimated distribution, and none is estimated.
- **Five channels, not all channels.** The audits cover timing, streams, observation channels, order
  and identifiers in the declared 14-vector. A leak outside that vector would be invisible.
- **Windows cross-check.** Node v22.13.0 on win32 x64. Qualified Linux x64 acceptance
  (Node 24.23.0, glibc) is still owed. `runtimeQualified: false` is recorded, with its reasons.
- **R2b is not started.** Seed registration, the budget to equalise, the comparison matrix and the
  statistical plan remain open (D-1 to D-8 in `RECOVERY.md`).

## 8. Bounded closure (AD-D071)

Four contract details were corrected, and nothing else. Each has a direct known-answer test, and
the two boundary rules carry a targeted negative control.

| Correction | Rule now in force | Test |
|---|---|---|
| C1 denominators | `accuracy` = correct / decided, null when nothing was decided. `accuracyOfAll` = correct / trials, and 0 for a nonempty set with no correct answer. Both null for an empty set. The five outcomes, coverage and the net score are unchanged. | known answer over 4 trials: 2/3 attempted and 0.5 over all; all-abstain, all-timeout and all-invalid sets; the empty set |
| C2 chance band | The 256-trial band is a full-coverage diagnostic for uninformed guessing controls, not a universal acceptance interval. `assertCeiling` refuses a partial-coverage summary with its own named reason, after refusing an informed arm and an undecided arm. Every earlier guessing-control result stands. | a summary with 60 of 100 trials decided, whose attempted accuracy lies inside the band, is refused for its coverage |
| C3 observation access | `makeProbe` refuses every `step()` read for `access: 'none'`. `decision` still reads only the decision step; `full` still reads the prefix. | no-access reads at step 0 and at the decision step are refused; the permitted reads are shown for `decision` and `full` |
| C4 decision boundary | The choice window is `decisionStep`..`deadline`. A valid side before `decisionStep` is invalid, never correct. At-choice and grace answers keep their classification; a later answer is still a timeout. | window known answers at the decision step, the grace step, deadline+1 and two premature steps; a set of premature correct answers is 256 invalid and decides nothing |

Measured after the corrections on Windows x64: four gates, 74 subcases, zero failures. The eight
added subcases are all in R2A-02, and the earlier 66 keep their substantive results. The environment
is unchanged, so the five plants still fail all twelve cells and the no-op still passes all sixty
detector runs. The hand-set latch is still a solvability control, not a learning result.
