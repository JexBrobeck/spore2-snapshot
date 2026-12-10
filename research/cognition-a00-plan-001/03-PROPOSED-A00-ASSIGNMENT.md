# PROPOSED — bounded A00 implementation assignment (for approval)

**Status: proposed, not authorized. Nothing may start until the Owner or Director approves this
text.** The Worker dispositions W-F01–W-F05 in this package are accepted separately or not at all;
they are not part of this assignment.

## 1. Assignment

Implement SPEC-COGNITION-A00-001 as a research-only evaluator and acceptance package: a
parameterized, variable-width brain evaluator with declared sensory and trace contracts,
locus-addressed randomness, and an execution record that binds executed source to a declared pin and
asserts every numerical expectation.

Base: `e6979ab40eaafd3f9aee947bce54b9ca9004ca59` (R1c, frozen). New folder:
`research/cognition-a00-001/`. Evidence: `AI-COLLABORATION/evidence/cognition-a00-001/`.
Branch: `research/cognition-a00-001`.

## 2. Deliverables

1. The modules in `01-A00-IMPLEMENTATION-PLAN.md` §2: registry, layout, sensors, state, evaluator,
   locus RNG, oracle binding, manifest, runner.
2. `fixtures/legacy-battery.json` frozen from the pin, and `fixtures/locus-vectors.json` with at
   least 12 vectors.
3. Ten test files, one per gate, with at least 122 subcases and 18 planted defects.
4. `results/` records for A00-01…A00-10, each with its manifest and raw logs.
5. `REPORT-A00.md`: what passed, what did not, the exact runtime, the digests, the plant table, and
   an explicit list of what the results do not show.
6. A containment statement: additions under the two allowed paths only.

## 3. Acceptance

The assignment is **accepted** only when all of these hold, on the qualified runtime:

1. A00-01 passes at prefixes 3/4/6/8 with Float32 and Float64, `soc` 0 and 1, bit-exact on the same
   runtime, with the product oracle digest recorded.
2. A00-02 rejects every malformed input with its named code, including `nh` 9 and 12 at H=8.
3. A00-03 shows inactive slots inert and not scrubbed, and a partial mask applied once.
4. A00-04 shows 50+50 = 100, no shared state between evaluators, finite state after 10,000 steps.
5. A00-05 shows the `prod-mask` senses-on counts 8/10/12/14 and the declared contract, and refuses a
   paired mismatch.
6. A00-06 shows the span is a scenario constant and is not imported from `sim.js`.
7. A00-07 shows every plant failing with its own reason. A plant that survives, or fails with
   another code, fails the assignment.
8. A00-08 reproduces the 12 vectors in JS and Python exactly, the 9,952 shared feed-forward matches,
   and 202-locus order independence.
9. A00-09 binds every executed source file and preserves every subprocess status and raw output; a
   logged mismatch with exit 0 is a failure of the assignment.
10. A00-10 shows identical committed evidence before and after, a disposable root, and a clean
    containment check.

A Windows run is a cross-check. It does not satisfy acceptance.

## 4. Prohibitions

- No change to `research/cognition-001/**`, to R1c, or to R1a/R1b.
- No R1d.
- No R2a task implementation, no training, no held-out seeds, no optimizer run.
- No G0, no Worker migration, no production file, no save-format change.
- No CI dispatch, no main or integration write.
- No new architecture beyond the five-arm registry.
- No `SharedArrayBuffer`, no browser measurement.
- No claim of statistical power, biological homology or measured speed.

## 5. Method rules (from the Director instruction)

1. A separate research evaluator, not a patched R1b.
2. Source-execution binding: each executed source file is tied to the declared commit or an explicit
   content digest, with the pinned object id recorded.
3. Original subprocess statuses and raw outputs are preserved; no `| tee`, no status laundering.
4. Unique disposable execution roots and output directories; refusal of a root containing `.git`.
5. Numerical equality is asserted in-process. A comparator's exit status is not evidence.

## 6. Effort and stop conditions

- Effort: 4 to 6 working days for one developer, or the same work split across two with the module
  boundaries above. The estimate is a planning figure, not a budget commitment.
- Stop and report, without continuing, if: the product oracle digest changes mid-work; the frozen
  battery cannot be reproduced twice; the qualified runtime is unavailable for acceptance; or a gate
  fails in a way that needs a design decision rather than a fix.

## 7. Out of scope, explicitly

R2a task contracts, the development pilot, confirmatory tranches, the confirmatory seed manifest,
the education package, the worker contract implementation, and the design package's own revision.
The received package stays as delivered.

## 8. Approval

Approval of this text authorizes only the work in §2 and only until the §3 acceptance run. Any scope
increase needs a new assignment.

Proposed approval line:

> A00 implementation authorized as written in PROPOSED-A00-ASSIGNMENT (03), on a research-only
> branch based on e6979ab, no R1c revision, acceptance on the qualified runtime.
