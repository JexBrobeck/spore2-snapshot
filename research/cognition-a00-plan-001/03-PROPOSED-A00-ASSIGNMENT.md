# PROPOSED — bounded A00 implementation assignment (for approval)

**Status: proposed, not authorized. Nothing may start until the Owner or Director approves this
text.** The Worker dispositions W-F01–W-F05 are separate and are not part of this assignment.

## 1. Assignment

Implement `SPEC-COGNITION-A00-001` as a research-only evaluator and acceptance package: one
parameterized evaluator with declared architecture, development, genome, individual and observation
records; a versioned persistence record; locus-addressed randomness; and an execution record that
binds the executed source to a declared pin and asserts every numerical expectation.

Base: `e6979ab40eaafd3f9aee947bce54b9ca9004ca59` (R1c candidate; independent closure still owed).
New folder: `research/cognition-a00-001/`. Evidence: `AI-COLLABORATION/evidence/cognition-a00-001/`.
Branch: `research/cognition-a00-001`.

## 2. Deliverables

1. The modules in `01-A00-IMPLEMENTATION-PLAN.md` §2: registry, descriptors, layout, evaluator,
   observation adapter, persistence, locus RNG, oracle adapter, manifest and runner.
2. `fixtures/battery-250.json` (250 cases per cell, frozen), `fixtures/locus-vectors.json` (at least
   12 vectors), `fixtures/replay-sequences.json`.
3. Ten test files, one per spec gate, with about 2,168 subcases and 33 planted defects.
4. `results/` records for A00-01…A00-10, each with its manifest and raw logs.
5. `REPORT-A00.md`: counts, first difference, max difference, hashes, runtime, plant table, and an
   explicit list of what the results do not show.
6. A containment statement: additions under the two allowed paths only.

## 3. Acceptance

Accepted only when all ten gates pass on the qualified runtime:

1. **A00-01** — 4 prefixes × 2 precisions × 250 cases, exact `Object.is` pairs against `brainRun`,
   `think` and `forward`, plus H=8 B1 state/output sequences against frozen R1c; any mismatch exits
   nonzero.
2. **A00-02** — 14 named channels, contracts independent of H, raw and masked streams, call gating.
3. **A00-03** — exact offsets and counts for every registered kind, basis probes including the last
   F12 node, width-aware state and mask.
4. **A00-04** — paired histories with matched decision input and opposite truth; fixed sequence
   hashes; rejection before scoring.
5. **A00-05** — A = 8→3→6→4→8, fresh versus reused, inactive scramble, two independent owners — and
   the grow rule of §8 G1 must be ruled before this gate can pass.
6. **A00-06** — every plant fails, with its named reason, by executing the altered implementation.
7. **A00-07** — test vectors, shared and architecture-specific streams, counts, equal evaluation.
8. **A00-08** — round trip at all widths, counter split, non-resumable record, Float32 overflow.
9. **A00-09** — independent recipient history, quiet release, partial transitions, healthy memory,
   five plants.
10. **A00-10** — commit or prepublication tree hash plus dirty diff, pin and object ids, three hash
    identities per source, original exits, unique output, immutable artifacts, qualified runtime.

A Windows run is a cross-check. It does not satisfy acceptance.

## 4. Rulings needed before implementation starts

| ID | Question | Proposed answer |
|---|---|---|
| G1 | Does a newly active slot read its old stored value when A grows? | Yes: growth reads, it does not reset. Frozen in two fixtures |
| G2 | Is the Float64 cell a production-equivalence claim? | No: a numerical-control cell on the same extracted source |
| G3 | What is "max difference" under exact comparison? | Reported across functions and cells; 0 within a cell |
| G4 | May signed-zero cases be persisted? | No: evaluator-only, and A00-08 says so |
| G5 | Is `think()`'s `nh<=0` default inherited? | No: A00 rejects `A < 1`; the oracle always passes an explicit `nh` |

## 5. Prohibitions

- No change to `research/cognition-001/**`, R1c, R1a or R1b. No R1d.
- No R2a task implementation, no training, no held-out seeds, no optimizer run.
- No G0, no Worker migration, no production file, no save-format change, no new production
  serializer.
- No CI dispatch, no main or integration write.
- No new architecture beyond the closed five-arm registry.
- No `SharedArrayBuffer`, no browser measurement.
- No claim of statistical power, biological homology or measured speed.

## 6. Method rules

1. A separate research evaluator, not a patched R1b.
2. Source-execution binding: each executed source file is tied to the declared commit or an explicit
   content digest, with the pinned object id and three hashes recorded.
3. Original subprocess statuses and raw outputs are preserved; no `| tee`, no status laundering.
4. Unique disposable execution roots and output directories; refusal of a root containing `.git`.
5. Numerical equality is asserted in-process. `compare.js` cannot fail, so its exit status is not
   evidence.

## 7. Effort and stop conditions

- Effort: 5 to 7 working days for one developer, plus one independent review pass. A planning
  figure, not a budget commitment.
- Stop and report, without continuing, if: a source pin drifts; the frozen battery cannot be
  reproduced twice; the qualified runtime is unavailable for acceptance; a gate needs a design
  ruling rather than a fix; or a plant escapes.

## 8. Out of scope

R2a task contracts, the development pilot, confirmatory tranches, the confirmatory seed manifest, the
education package, Worker contract implementation, and any revision of the received package.

## 9. Approval

Approval authorizes only the work in §2, only until the §3 acceptance run, and only after the §4
rulings are recorded.

> A00 implementation authorized as written in this text, on a research-only branch based on
> e6979ab, no R1c revision, acceptance on the qualified runtime, rulings G1–G5 recorded.
