# COGNITION-001 R1b — research-contract report

Branch: `research/cognition-001-r1`. Parent: `38e1ac2` (R1a). R1 `e3e3c0e` and R1a `0a67d05` are unchanged in history, and their original reports, logs and result JSON files are untouched.
Date: 2026-12-09. Accepted independent review: `f81690684d47995a6e37d5be06dff8c0d73b708d`.

Research only. No production file, save format, qualification harness or layout-shell file changed. R2 was not started. No model was optimised, no fresh held-out seed was spent and no performance sweep was repeated.

## 1. What changed

| file | change |
| --- | --- |
| `lib/validate.js` | counters must be safe integers below the ceiling; the successor is checked; a missing B1 counter is an error |
| `lib/brain-b1.js` | stores `nextCounter(state.t)`, so no unsafe successor can leave a step |
| `lib/genome.js` | architecture identifiers from an explicit `Set`; required record fields; `precision`, `signedZero` and `resumable` declared and checked; genome-only records are non-resumable by type |
| `lib/provenance.js` | line-ending normalisation accepts LF, CRLF and mixed; records the execution fingerprint and the working-tree byte hash separately from the canonical fingerprint |
| `lib/tests-r1b.js` | new: 7 groups, 33 subcases, 38 planted rejections, all exact |
| `run.sh` | runs the R1b suite and the LF/CRLF portability copies |

## 2. R1B-01 — counter validation

| rule | result |
| --- | --- |
| a normal counter | advances by one |
| `MAX_SAFE_INTEGER - 1` | advances exactly once, to `MAX_SAFE_INTEGER` |
| evaluation at `MAX_SAFE_INTEGER` | rejected before any work (`COG-STATE`), so no unsafe successor is produced |
| B1 state with no `t` | rejected, not initialised (`COG-STATE`) |
| `-1`, `1.5`, `'3'`, `NaN`, `1e300` | rejected (`COG-STATE`), each for its own reason |
| B0 | stateless: no state needed, and a supplied state changes nothing |

The ceiling is `MAX_SAFE_INTEGER - 1`, not `MAX_SAFE_INTEGER`: a counter may be *reported* at the ceiling but no step may start there.

## 3. R1B-02 — serialization completeness

Record version 2 now carries `v, kind, precision, dims, params, mask, nh, signedZero, resumable, state`. Every one of those fields is required, and each is checked before anything is converted:

- `kind` must be one of the explicit keys `B0` or `B1`. The support test is a `Set`, so inherited names are refused: `toString`, `constructor`, `hasOwnProperty` and `__proto__` all fail with `COG-ARCH`.
- `precision` must be declared `float32`; missing or `float64` fails.
- `signedZero` must be declared `false`; missing or `true` fails. The declaration matches the format: JSON writes `-0` as `0`, so a round trip may change the sign of an exact zero. That is **numerical canonicalization**, not bitwise identity. A new control shows the round trip changes no output.
- `resumable` must be a boolean.
- A B1 record with `resumable: true` must carry a valid state; with `resumable: false` it must carry none. A genome-only record therefore cannot be read as a fresh state: deserialising it returns `resumable: false`, and passing that state to the evaluator fails with `COG-STATE`.
- An eight-entry mask with `nh < 8` stays legal. Its inactive entries are inert, and a state holding values above `nh` cannot influence the evaluation; both are tested.

## 4. R1B-03 — portable provenance

`canonicalise` now normalises CRLF and bare CR to LF, so the canonical fingerprint does not depend on how Git checked the file out.

| representation | raw fingerprint (reported) | canonical fingerprint (asserted) | verdict |
| --- | --- | --- | --- |
| LF copy | `8e6a5350…` (brainRun) | `8e6a5350…` | pin ok |
| CRLF copy | `d728c1ac…` | `8e6a5350…` | pin ok |

The same pair holds for `think` (`f0e94cf5…`) and `forward` (`44acea0d…`). The execution fingerprint is the hash of the exact string handed to `new Function`, and the working-tree byte hash is recorded beside both. The git blob identity is reported as the blob id of the working-tree bytes; it is not the stored object when the checkout differs, and the report says so.

Both representations were run as isolated scratch copies of the whole tree, not as edits to the research worktree:

| copy | line endings | suite | canonical pins |
| --- | --- | --- | --- |
| `/tmp/p-lf` | LF | 7 groups, 33 subcases, 38 rejections, exit 0 | all three PIN-OK |
| `/tmp/p-crlf` | CRLF | 7 groups, 33 subcases, 38 rejections, exit 0 | all three PIN-OK |

A genuine alteration is rejected under both representations: one inserted space in each of the three sources, in LF and in CRLF form, six rejections, plus the existing tamper control.

## 5. R1B-04 — numerical discrimination

An intentionally altered evaluator is written into a scratch directory, required, and compared on numbers:

- control: an unaltered scratch copy matches the reference on all 16 inputs;
- altered copy: `Math.tanh(x)` becomes `Math.tanh(x * 1.000001)`, and **32 of 32** inputs differ;
- the removed R1 evaluator differs on 32 of 32 post-injury inputs.

So the discrimination rests on outputs, not on hashes. The hash difference is recorded as a secondary fact only.

## 6. R1B-05 — exact accounting

| inventory | exact value |
| --- | --- |
| groups | 7 (2 retained, 5 new) |
| subcases | 33, per group `[4, 3, 6, 10, 5, 3, 2]` |
| planted rejections | 38: 1 retained, 8 counter, 20 serialization, 7 provenance, 2 numerical |

Every number is asserted against a literal, and each rejection records the defect and its reason code. A new subcase without an updated inventory fails the run. The earlier lower-bound checks are gone.

## 7. Retained behaviour

The injury-boundary correction, healthy-state preservation, partial-impairment semantics, individual isolation, B0 exactness and serialization continuation all still pass inside the R1b suite, and the frozen R1a suite still passes unchanged (`13 controls`, `6 groups, 70 subcases, 21 rejections`), which shows the R1b changes did not alter R1a's own results.

## 8. Residual limitations

- Same-runtime only: Node 22.13.0, Windows x64. The qualified Linux runtime is still owed, and Windows is cross-check only.
- The LF/CRLF runs used whole-tree scratch copies made with `tar`, not Git checkouts, so they prove representation independence, not clone behaviour under `core.autocrlf`.
- The provenance pins for `think` and `forward` still come from this work's own extraction; only `brainRun` has an independent figure (Abacus F-8).
- No fresh seeds, no re-training, no timing claim. The R1 and R1a performance numbers stand as recorded and are not compared here.
- The genome-only record type is defined by its flag plus the absence of a state. No stored copy of such a record exists in any result file yet, because nothing writes one.

## 9. Commands

```
node research/cognition-001/lib/tests-r1b.js          # 7 groups, 33 subcases, 38 rejections
node research/cognition-001/lib/tests-r1a.js          # frozen R1a suite, unchanged
bash research/cognition-001/run.sh                    # everything, plus the production-diff check
```
