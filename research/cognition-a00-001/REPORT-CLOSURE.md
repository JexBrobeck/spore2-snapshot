# A00 final bounded closure — C7 to C12

Branch `research/cognition-a00-closure-002`, base `f7ef9f6c115ab7665bfc2e2fbd82c3f7b8946676`.
All earlier pins and published evidence are unchanged.

## 1. Delivery

| Item | Value |
|---|---|
| Implementation head | `1bf9f90690c52acaaff231ed472aaa2c6a53e00c` |
| Internal commits | `a9bfc56`, `58f49dd`, `fc7a704`, `7049781`, `7ee9c7b`, `1bf9f90` |
| Evidence | `AI-COLLABORATION/evidence/cognition-a00-closure-002/results/` (32 files) |
| Evidence publication | the commit that adds this report and the packet |
| Run kind | `commit` — clean tree at execution |
| Execution | all 10 gates in a disposable copy of the committed bytes, no `.git`, 36 files, hashed before and after |
| Gates | 10 / 10 PASS, **207 subcases**, 0 failures, 0 failed assertions |
| Sources bound | 36 files: raw bytes, canonical text, pinned blob id, execution-copy hash |
| Sources unchanged | yes; execution copy unchanged; `research/cognition-001/results` unchanged |
| Runtime | win32 x64, Node v22.13.0, Acorn absent, glibc absent — **not qualified** |

Subcases per gate: 19, 20, 24, 14, 10, 6, 35, 35, 20, 24 (total 207).

The earlier counts stay as delivered: candidate `bfbb650` 147 subcases, correction `4869136` 186
subcases. The new inventory is reported as it is; it was not forced to equal 186.

## 2. Bounded closure matrix

| ID | Work | Where | Proof in this run |
|---|---|---|---|
| **C7** | Integrity entries are inspected before any conversion; null, numeric strings, booleans, nonfinite and out-of-range values are refused; a plain array of valid numbers is accepted; one capture supplies evaluation | `lib/persistence.js` `captureIntegrity`, `inspect`, `validate`; `lib/evaluator.js` `checkIntegrity` | A00-08: six refusals through both `build` and `validate`; a valid plain array accepted and captured; evaluation reads the mask exactly 8 times and equals the full-mask result; a getter that later returns 0 cannot change the arithmetic |
| **F03b** | `activeHidden` stays at the record root; loading rebuilds the whole descriptor and continuation consumes the restored width | `lib/persistence.js` `inspect`/`build`; A00-08 | A00-08: record and loaded record both carry width 6; `development.activeHidden` is absent; contract id, version, 14-entry sensor contract, span and social capability survive the round trip; four continuation steps equal the original arm; width 6 and width 8 give different outputs |
| **C8** | Executable layout and randomness plants; A00-06 reuses the real variants; no private shadow evaluator earns credit | `tests/plant-source.js`; A00-03, A00-06, A00-07 | A00-03: three altered layout modules (17H+1 stride, shifted output-bias offset, input stride 14H+1) each fail the unchanged predicate as `COG-A00-STRIDE`; the no-op passes on five kinds. A00-06: the scale, bias and order variants from `lib/plants.js` are detected in 50, 50 and 30 of 50 output pairs; the no-op matches all 50. A00-07: a sequential cursor fails order independence, a proposal key reuse fails distinct addressing, the no-op passes both |
| **C9** | One constructed negative-zero case, checked in the candidate and all three production paths, plus a zero-sign-collapse plant | A00-01 | The case yields `-0` in `brainRun`, `think`, `forward` and the candidate; `Object.is` separates the zeros; the collapsed variant differs by exactly 0 in magnitude and is rejected by all three paths |
| **C10** | Real child-process regression for an exit-zero step with a failing record | `tests/run-a00.js --regress-false-green`; `tests/fixtures/false-green-child.js`; A00-10 | The child exits 0, its record says `A00-FALSE-GREEN` / `FAIL`, and the runner records the original status, the gate identity and the assertion inventory before refusing the step; a nested suite is refused from inside an execution copy |
| **C11** | Read-side packet verification, never repairing, with raw log hashes and gate identities persisted | `lib/verify.js`; `tests/verify-evidence.js`; A00-10 | The published packet verifies (32 declared, 32 actual); changed, missing, extra, duplicate and manifest-mismatched copies are refused; the original packet is byte-identical after every probe; the manifest stores each log hash and each gate identity |
| **C12** | Every gate runs from a disposable execution copy of a verified clean commit; complete runtime predicate is usable | `tests/run-a00.js` `exportCleanCommit`, `recordStep`; `lib/manifest.js` `resolveGlibc`, `runtimeQualification`; A00-10 | 36 committed sources exported with `git show <commit>:<path>`, pinned ids recorded, bytes hashed before and after, copy has no `.git`, the same 36 canonical texts as the clean checkout; glibc is resolved from `process.versions.glibc`, the diagnostic report, `getconf` or `ldd`, and the source is named; an absent identity is a named reason |

## 3. Counts, kept apart

| Class | This delivery | Evidence |
|---|---|---|
| Executable implementation mutations | 9 (A00-03: 3 layout, A00-06: 3 evaluator variants, A00-07: 2 randomness modules, A00-01: 1 evaluator) | each altered source hash recorded in the gate record |
| Predicate detections | 9 of 9; no survivor, no wrong-reason failure | `defects` in gates 01, 03, 06, 07 |
| No-op controls | 4 controls, 0 false detections | A00-03 five kinds, A00-06 fifty pairs, A00-07 two arms × two predicates |
| Frame-level mismatches | A00-06: 50 / 50 / 30 of 50 pairs; A00-01: 0 of 6,000 pairs (0 of 12,000 scalar comparisons) | gate metrics |
| Ordinary rejection tests | A00-08: 20; A00-03: 10; A00-07: 1; A00-04: 1 | gate metrics |
| Runner integration faults | 1 real child, 1 recursion refusal, 5 evidence probes (the synthetic `--fault-test` record is reported separately and earns no integration credit) | A00-10 metrics |

Retained controls: 4 prefixes × 2 precisions × 250 cases, 6,000 output-pair comparisons against the
three production paths (12,000 scalar comparisons, now reported apart); the original 12 RNG vectors
read byte-for-byte; 9,952 shared feed-forward comparisons; 10 altered evaluators / 13 detections in
A00-09. No threshold was relaxed and no battery case was removed.

## 4. Reconciliation of 186 to 207

| Gate | Before | After | Change |
|---|---|---|---|
| 01 | 18 | 19 | +1: the constructed negative-zero precondition and collapse replaced the single earlier constructed check |
| 02 | 20 | 20 | unchanged |
| 03 | 21 | 24 | +3: two literal plants replaced by three executable layout defects, plus a positive predicate pass and a no-op control |
| 04 | 14 | 14 | unchanged |
| 05 | 10 | 10 | unchanged |
| 06 | 6 | 6 | contents changed: the private shadow evaluator replaced by the real variants; the counts stay 3 detections and 1 no-op |
| 07 | 32 | 35 | +3: two private computations and one frozen refusal replaced by three predicate cases, one no-op control and two executable defects |
| 08 | 27 | 35 | +8: six integrity-capture cases and two active-width cases |
| 09 | 20 | 20 | unchanged |
| 10 | 18 | 24 | +6: disposable execution, two real-runner regression cases, two evidence-verification cases, one glibc case |

## 5. Historical counts and the 14/15 record

The correction's 186 subcases and its published packet are unchanged. The 14/15 subcase
reconciliation (F06a) stands; the in-tree `results/` copy stays deleted and the runner still writes
only to a fresh temporary directory.

## 6. Limits

- Windows 10 x64, Node v22.13.0. Acorn is absent and glibc is absent; `runtimeQualified` is `false`
  and the run reasons say why. This is a cross-check, not qualified acceptance.
- The glibc probe is exercised with injected probes on this host; it has not run on a Linux host.
- Qualification remains a separate acceptance obligation: Linux x64, Node 24.23.0, Acorn 8.19.0 and
  a glibc identity.
- The read-side verifier accepts a declared hash either on the raw bytes or, for text, after CRLF
  folding; it names which identity matched. It detects differences; it cannot prove that a party
  who rewrites both the packet and its inventory is honest.
- No R1d, R2, G0, training, Worker implementation, production change, CI dispatch, integration or
  `main` write is included.

## 7. Containment

Changed paths: `research/cognition-a00-001/` and
`AI-COLLABORATION/evidence/cognition-a00-closure-002/`. Pinned `main` `dcadbc12`, R1c `e6979ab`,
design `bc3868e9`, plan `da9fccc`, candidate `bfbb650`, closure `b427432`, correction implementation
`4869136` and correction publication `f7ef9f6` are unchanged.
