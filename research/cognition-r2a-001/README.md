# R2a — experimental task validation

**Research only. This validates the instrument. It does not run R2b.**
Branch `research/cognition-r2a-001`, base `de7ba31eb2b5a4642b3dbd4a1467e3eaf33949f8`
(the accepted A00 implementation). No accepted file is modified.

## What this is

A minimal, deterministic environment for delayed forced-choice decisions, with the controls,
scoring rules and leakage audits that an experiment must have before it may compare architectures.
It answers one question: can this instrument distinguish immediate reactive behaviour, externally
supplied memory and internally retained recurrent state, without fooling itself?

The measured answer is in `REPORT-R2A.md`. The recovered design and its open decisions are in
`RECOVERY.md`.

## Run

    # every gate, from the committed bytes, in a disposable copy
    node research/cognition-r2a-001/tests/run-r2a.js

    # the same, and publish a verified evidence packet
    node research/cognition-r2a-001/tests/run-r2a.js --publish AI-COLLABORATION/evidence/cognition-r2a-001/results

    # verify a published packet on the read side
    node research/cognition-r2a-001/tests/verify-evidence.js AI-COLLABORATION/evidence/cognition-r2a-001/results

The runner refuses a dirty tree. Results go to a fresh temporary directory unless `--publish` is
given; a green run removes its execution copy, a failed run keeps it.

## Files

| File | Contents |
|---|---|
| `lib/spec.js` | frozen specification: seed, delays, trial count, contracts, which channel may carry the cue at which step |
| `lib/env.js` | the environment; the mutation subject of R2a-03 |
| `lib/deliver.js` | observation delivery through the accepted A00 contract |
| `lib/controllers.js` | twelve arms, each with a declared view; two of them run the accepted A00 evaluator |
| `lib/score.js` | five outcomes, their points, and the ceiling guard |
| `lib/leakage.js` | five exact side-channel detectors |
| `lib/plants.js` | five anchored source alterations of `lib/env.js`, plus the zero-edit no-op |
| `lib/manifest-r2a.js` | execution identity, source records, containment |
| `lib/verify.js` | read-side packet verification (adapted from A00 for the `r2a-` gate names) |
| `tests/` | the four gates, the harness, the runner |
| `fixtures/r2a-fixtures.json` | the frozen declaration the gates check |
| `fixtures/r2a-dependencies.json` | the six accepted A00 files, pinned by hash |

## Gates

| Gate | Question |
|---|---|
| R2A-01 | Is the task deterministic, balanced and matched, and does the accepted comparison predicate accept it? |
| R2A-02 | Do the controls separate reactive, external and internal memory, and are the five outcomes scored as declared? |
| R2A-03 | Are the five side channels detectable, and is a clean environment clean? |
| R2A-04 | Are the pins, the containment and the runtime identity recorded? |

## Conditions

| Condition | Cue | External trace | Prefix information |
|---|---|---|---|
| `cue-internal` | step 0 only | no | informative |
| `cue-external` | step 0 only | yes, at every step | informative |
| `cue-absent` | none | no | absent |

Truth is 0 for left and 1 for right. Each cell has 256 trials with exactly 128 left and 128 right.

## Claims this package does and does not make

It does claim: the environment is deterministic and balanced; the observation histories delivered
to two arms are identical; the five side channels are detectable by exact audits; a zero-edit no-op
passes and a real one-line defect fails the same predicate; the no-information ceiling holds where
it applies; an informed recurrent arm is not held to it.

It does not claim: that any architecture is better, that a trained network finds the latch, that
the task resembles the production ecology, or that a Windows run is a qualified runtime.
