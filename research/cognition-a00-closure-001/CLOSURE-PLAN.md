# Bounded closure plan — A00-F01 to A00-F06

Plan only. **No corrective implementation starts until the independent review is consolidated.**
No R2, training, G0, Worker migration, production change, CI dispatch, integration or main write.

Frozen pins: implementation `5ec4720`, candidate `bfbb650`. See `PINS.md`.

## 1. Findings, source confirmation and correction

| ID | GPT finding | Source at the candidate | Correction | Proof required |
|---|---|---|---|---|
| **F01** | The evaluator accepts nonzero B1-Z recurrent weights; only persistence and the RNG helper refuse them | `lib/evaluator.js` `checkParams()` checks length, precision and finiteness only; `lib/persistence.js:99` and `lib/locus-rng.js:90` do the frozen check. A B1-Z call with a nonzero `rec` block evaluates | Add a frozen-block refusal to `evaluate()` before any arithmetic: for `kind.frozenRec`, every index in `[17H+2, 17H+2+H²)` must be zero, else `COG-A00-FROZEN`. Keep the persistence check as a second line | Evaluator test: B1-Z with one nonzero recurrent weight is refused; B1-8 with the same weight is accepted; the refusal happens before any output is produced |
| **F02** | `assertPaired()` rejects intentional opposite-truth/no-information controls, which are valid | `lib/observation.js` `assertPaired()` throws `COG-A00-REPLAY` whenever identical observations carry opposite labels | Split the rule by intent. A *matched* comparison requires equal observations and equal labels; a *no-information control* requires equal observations and opposite labels **and is valid**, with its own declared purpose. Only an undeclared mismatch is an error | Two named cases: `architecture-matched` (opposite labels → rejected) and `no-information-control` (opposite labels → accepted, marked `control: true`, excluded from scoring). A test that each case is classified by the same predicate, not by the caller |
| **F03** | The complete developmental contract and the original numeric types are not validated before coercion; original-versus-restored continuation is not demonstrated | `lib/persistence.js` `build()` converts with `Array.from`/`Float32Array.from` and validates the *record*, not the caller's object; `evaluate()` validates `A`, `integrity` and values, not `contractId`, `allowedSensors`, `traceSpanSeconds` or `social` | Validate the caller's development object and the caller's typed arrays **before** any conversion: required fields, versions, 14-entry sensor list, span, social, and the array's own constructor against the declared precision. Reject unknown or missing contract fields with `COG-A00-CONTRACT` | A two-part test: (a) a malformed development object and a mistyped parameter array are refused before conversion; (b) a masked observation and a recurrent state are captured, stored, restored and stepped 20 times, and the restored run equals the original step by step, with `Object.is` |
| **F04** | Several plants construct an obviously wrong result instead of running an altered implementation | A00-06 does run altered evaluators. A00-05, A00-09 and A00-10 mostly build a defective value and assert a predicate | Every plant must be an **executable altered implementation** (a function or module swapped in), driven through the same acceptance predicate as the positive case. A constructed value may support the predicate but may not earn the plant credit | Each plant listed with: the file it alters, the predicate it must fail, and the code it must fail with. A meta-check: a no-op alteration must not fail the predicate |
| **F05** | Realized mutation counts repeat one identical locus key 138 times | `tests/t_a00_07_rng.js`, budget subcase: the same key `['in',0,0]` is drawn 138 times | Enumerate the **distinct eligible loci** of the arm (`ffLoci(H)` plus mutable recurrent loci, minus the frozen block), draw each exactly once per proposal, and report: eligible loci, realized decisions, expected count `Σp`, and the difference. Repeated identical keys are removed | A test that the eligible list has 138 / 202 / 140 / 206 / 138 distinct keys per kind, that every draw key is unique within a proposal, and that realized ≠ expected is reported without failing |
| **F06** | Gate records, assertions, source identity, output uniqueness and runtime identity are not enforced by the runner | `tests/run-a00.js`: `overall` checks step status and step count, not `gate.status === 'PASS'`; `lib/manifest.js` `SOURCES` omits tests, runner, fixtures and `package.json`; publish overwrites the evidence directory; runtime identity is a string | Require `gate.status === 'PASS'`, `gate.failures.length === 0`, and zero failed assertions for every gate before `overall` can pass. Bind every executed file (tests, runner, libs, fixtures, `package.json`, Node/npm identity) by bytes and object id. Refuse to publish into a non-empty directory. Record the full runtime identity (`node -v`, `process.versions`, `uname -m`, `acorn` version) and refuse a mismatch | A test that a passing exit with a failing gate record fails the run; that a missing source record fails; that a second publish into the same directory is refused; that a runtime identity mismatch fails |

## 2. Sequence (each step reviewable alone)

| Step | Work | Closes |
|---|---|---|
| C1 | Evaluator frozen refusal, plus the positive/negative pair | F01 |
| C2 | Paired-history split: matched versus declared no-information control | F02 |
| C3 | Development-contract and original-type validation, then the capture/restore/continue demonstration | F03 |
| C4 | Convert the remaining plants to executable alterations, with the meta-check | F04 |
| C5 | Distinct eligible loci, realized versus expected counts | F05 |
| C6 | Runner and manifest hardening: gate records, assertions, source set, non-overwriting publish, runtime identity | F06 |

C1 and C6 are independent. C3 must land before C4's continuation plant. C2 and C5 touch different
files and can proceed together.

## 3. Exit criteria for the single corrective commit

1. All ten gates pass, and the runner proves it from gate records and assertion ledgers, not from
   exit codes.
2. Each of F01–F06 has a named test that fails on the candidate and passes on the correction.
3. No gate loses a subcase; no plant is replaced by a weaker one.
4. The battery, the 12 received vectors and the frozen pins are unchanged.
5. `research/cognition-001/results` is byte-identical before and after.
6. Qualified Linux evidence is still separate: Windows correction evidence is a cross-check.

## 4. Non-goals

No new architecture, no R2 task, no training, no held-out seed, no production change, no Worker
work, no save-format change, no edit of either frozen pin.

## 5. Open decision

The corrective branch name and the base are open: proposed `research/cognition-a00-correction-001`
from `bfbb650`. Anything else needs a decision before C1 starts.
