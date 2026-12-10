# R2a closure evidence packet — delivery record

**Research only. Instrument validation. No training, no architecture comparison, no superiority
claim.**

This packet belongs to AD-D071, the bounded closure of the accepted R2a instrument (AD-D062,
reviewed in AD-D068). It corrects four contract details and changes nothing else.

## Pins

| Pin | Value |
|---|---|
| Base: accepted R2a publication | `9bd6b2bd5fbe0d358fca6ab532dce6bfed3874fb` |
| Accepted R2a implementation (unchanged baseline) | `c10076ad5b00058a7738ad0ef351fd56aa6e8d70` |
| Accepted A00 implementation (unchanged) | `de7ba31eb2b5a4642b3dbd4a1467e3eaf33949f8` |
| Closure implementation | `aacb20dc86065a710979770126ff1fe11f16f776` |
| Closure publication | the commit that adds this packet |
| Branch | `research/cognition-r2a-closure-001` |

The accepted A00 implementation is unchanged since its pin. R2a environment, controllers, random
streams, evaluator, leakage battery, runner and statistical protocol are unchanged since the
accepted R2a publication: only `lib/score.js`, `lib/controllers.js`, `lib/manifest-r2a.js`, one
gate and the two documents differ.

## What changed (four corrections)

| Correction | Rule now in force |
|---|---|
| C1 denominators | `accuracy` = correct / decided, null when nothing was decided. `accuracyOfAll` = correct / trials, and 0 for a nonempty set with no correct answer. Both null for an empty set. The five outcomes, coverage and the net score are unchanged. |
| C2 chance band | The 256-trial band is a declared full-coverage diagnostic for uninformed guessing controls, not a universal acceptance interval. `assertCeiling` refuses a partial-coverage summary with its own named reason, after refusing an informed arm and an undecided arm. Every earlier guessing-control result stands. |
| C3 observation access | `makeProbe` refuses every `step()` read when access is `none`. `decision` still reads only the decision step; `full` still reads the prefix. |
| C4 decision boundary | The choice window is `decisionStep`..`deadline`. A valid side before `decisionStep` is invalid, never correct. At-choice and grace answers keep their classification; a later answer is still a timeout. |

## Contents

| File | Contents |
|---|---|
| `results/manifest.json` | execution identity, runtime, 24 source records, per-step records |
| `results/r2a-01.json` … `r2a-04.json` | the four gate records |
| `results/*.stdout.log`, `results/*.stderr.log` | raw output of each gate subprocess |
| `results/PUBLISHED.sha256` | the declared inventory of this packet |

## Execution identity

- Disposable execution copy: 24 files exported with `git show aacb20d:<path>`, no `.git`.
- Copy hashed before and after execution; verified unchanged; removed after the green run.
- Copy receipt: `4fa8b147f24da249b13377e113627f81363c835edeb584d21e26af60ce6757c4`.
- Runtime: Node v22.13.0, win32 x64. `runtimeQualified: false` — platform is win32, not linux;
  node is v22.13.0, not v24.23.0; no glibc identity. **A qualified Linux run is still owed.**

## Result

Four gates, 74 subcases, all PASS.

| Gate | Subcases | Key measured facts |
|---|---|---|
| R2A-01 | 16 (unchanged) | 3072 episodes; exact 128/128 labels per cell; 96 matched comparisons accepted; 4 no-information controls accepted |
| R2A-02 | 35 (27 + 8 new) | 16 ceiling checks; 4096 decisions scored; 1 partial-coverage refusal; 7 window known answers; 1 premature-invalid negative control; 3 zero-`accuracyOfAll` sets |
| R2A-03 | 12 (unchanged) | 12 clean cells, 60 clean detector runs; 5 one-line plants, 5 named detections; 1 zero-edit no-op, 0 detections |
| R2A-04 | 11 (unchanged) | 6 dependency pins, 24 source records with pinned object ids, 36 changed paths, all inside the allowed research and evidence trees |

The eight added subcases are all in R2A-02. Each correction has a direct known-answer test, and the
two boundary rules carry a targeted negative control: a summary whose attempted accuracy is inside
the band but whose coverage is partial is refused, and a set of premature correct answers is scored
256 invalid although a truth-only rule would accept all of them.

## Verify

    node research/cognition-r2a-001/tests/verify-evidence.js AI-COLLABORATION/evidence/cognition-r2a-closure-001/results

Read-only. The run that produced this packet reported `ok: true` with 13 declared and 13 actual
files, no changed, missing or unexpected entries.

## What this packet does not show

It does not show that any architecture is better, that a trained network finds the latch, that the
task resembles the production ecology, or that a Windows run is a qualified runtime. The hand-set
latch shows the task is solvable; it is not a learning result. R2b is not started.
