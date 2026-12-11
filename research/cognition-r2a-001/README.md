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

## Bounded closure (AD-D071)

Branch `research/cognition-r2a-closure-001` (base: the accepted R2a publication
`9bd6b2bd5fbe0d358fca6ab532dce6bfed3874fb`) corrects four contract details and changes nothing
else:

| Correction | What changed |
|---|---|
| C1 | two declared accuracies: `accuracy` over decided trials, `accuracyOfAll` over all trials |
| C2 | the chance band is a full-coverage diagnostic for guessing controls; a partial-coverage summary is refused |
| C3 | `access: 'none'` refuses every observation read |
| C4 | the choice window starts at `decisionStep`; a premature choice is invalid |

R2A-02 now has 35 subcases and the total is 74. The environment, the controllers, the leakage
battery, the runner and the statistical protocol are unchanged.

## Successor pin R2A-F05 (DIR-D314)

R2A-04 asserted that the recorded runtime is *unqualified*. That was written for the Windows
cross-check, so a qualified runtime made the subcase fail by construction: it tested the machine,
not the code. This successor keeps the slot, the identity-completeness check and the state
assignments, and replaces the assertion with a consistency check: the verdict must agree with its
own reason list, and every reason must be a non-empty string. It adds one subcase that puts six
synthetic identities straight into `runtimeQualification` and compares them with answers fixed in
advance: one qualified, five unqualified, each wrong in a named way. Those are input controls, not
mutants, and they never replace the recorded actual runtime.

The declared inventory is now R2A-04 12 subcases, 75 in total (16/35/12/12). `REPORT-R2A.md`
records the earlier pin and keeps the counts it measured. The accepted implementation, the
qualification function, the runner's runtime check, the leakage battery and the plants are
unchanged.

## Claims this package does and does not make

It does claim: the environment is deterministic and balanced; the observation histories delivered
to two arms are identical; the five side channels are detectable by exact audits; a zero-edit no-op
passes and a real one-line defect fails the same predicate; the no-information ceiling holds where
it applies; an informed recurrent arm is not held to it.

It does not claim: that any architecture is better, that a trained network finds the latch, that
the task resembles the production ecology, or that a Windows run is a qualified runtime.
