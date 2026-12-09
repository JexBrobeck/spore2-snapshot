# COGNITION-001 R1b — evidence note

Branch: `research/cognition-001-r1`. Parent: `38e1ac2` (R1a). R1 `e3e3c0e` and R1a `0a67d05` stay in history and their reports, logs and raw results are untouched. Independent review accepted: `f81690684d47995a6e37d5be06dff8c0d73b708d`.

Research only: no production file, save format, harness or layout-shell change. No R2, no optimisation, no fresh seed, no timing sweep.

## Results

| check | result |
| --- | --- |
| `tests-r1b.js` (this worktree, CRLF) | 7 groups, 33 subcases, 38 planted rejections, exit 0 |
| `tests-r1b.js` (LF scratch copy) | same counts, exit 0, all three pins `PIN-OK` |
| `tests-r1b.js` (CRLF scratch copy) | same counts, exit 0, all three pins `PIN-OK` |
| frozen `tests-r1a.js` | unchanged and still passes: 13 controls, 6 groups, 70 subcases, 21 rejections |

## R1B-01 — counters

Safe nonnegative integers only. The accepted range for a step is `0 .. MAX_SAFE_INTEGER - 1`, so the stored successor is always a safe integer. `MAX_SAFE_INTEGER - 1` advances once; an evaluation at `MAX_SAFE_INTEGER` is rejected before any work; a B1 state without `t` is rejected instead of being initialised at zero. B0 stays explicitly stateless.

## R1B-02 — serialization

Ten required fields, each checked before conversion: `v, kind, precision, dims, params, mask, nh, signedZero, resumable, state`. Architecture identifiers come from an explicit set, so `toString`, `constructor`, `hasOwnProperty` and `__proto__` are refused. A B1 record is resumable only when it carries a valid state; a genome-only record is marked `resumable: false` and cannot be continued. Eight-slot masks with inactive developmental slots stay legal, and both their mask entries and their state slots are proven inert. Signed zero remains a declared numerical canonicalization, never bitwise identity.

## R1B-03 — portable provenance

Line endings are normalised before hashing, so LF and CRLF checkouts of the same source share one canonical fingerprint:

| representation | raw fingerprint (`brainRun`) | canonical | verdict |
| --- | --- | --- | --- |
| LF | `8e6a5350…` | `8e6a5350…` | pin ok |
| CRLF | `d728c1ac…` | `8e6a5350…` | pin ok |

The execution fingerprint and the working-tree byte hash are recorded separately from the canonical one; the git blob id is reported as the blob of the working-tree bytes and is not claimed to be the stored object. Six alterations (three sources, both representations) are rejected.

## R1B-04 — numerical discrimination

An altered evaluator (`Math.tanh(x * 1.000001)`) is written to scratch, required and executed: 32 of 32 inputs differ from the reference, and the unaltered control copy matches on 16 of 16. The frozen R1 evaluator also differs on 32 of 32 post-injury inputs. The test rests on outputs, not on hashes.

## R1B-05 — accounting

Exact, not a lower bound: 7 groups, subcases `[4, 3, 6, 10, 5, 3, 2]` = 33, and 38 planted rejections (1 retained, 8 counter, 20 serialization, 7 provenance, 2 numerical). Each rejection records its defect and its reason code.

## Limitations

Same-runtime only (Node 22.13.0, Windows x64); qualified Linux still owed. The LF/CRLF proof uses whole-tree scratch copies, not Git checkouts, so it shows representation independence rather than clone behaviour under `core.autocrlf`. The `think` and `forward` pins still come from this work's own extraction. No stored genome-only record exists yet, because nothing writes one.
