# A00 correction — F01 to F06

Branch `research/cognition-a00-correction-001`, base `bfbb65066c80c8b81b7077cacca757e89398e24c`.
Frozen candidate `bfbb650` and frozen implementation `5ec4720` are unchanged.

## 1. Delivery

| Item | Value |
|---|---|
| Implementation head | `48691362cee3a10760dd966baf8393dd4aaa47a2` |
| Internal commits | `eda7555` (F01–F06), `83310d7` (plant metric), `6f87105` (C1/C3 locus and contract tests), `4869136` (no in-tree results) |
| Evidence | `AI-COLLABORATION/evidence/cognition-a00-correction-001/results/` |
| Run kind | `commit` (clean tree at execution) |
| Gates | 10 / 10 PASS, **186 subcases**, 0 failures, 0 failed assertions |
| Sources bound | 30 files, raw bytes + canonical text + pinned blob id |
| Sources unchanged during the run | yes |
| Historical evidence unchanged | yes (`research/cognition-001/results`) |
| Runtime | win32 x64, Node v22.13.0, no Acorn, no glibc — **not qualified** |

Subcases per gate: 18, 20, 21, 14, 10, 6, 32, 27, 20, 18.

## 2. Closure matrix

| ID | Correction | Where | Proof in the run |
|---|---|---|---|
| **F01** | B1-Z refuses a nonzero or `-0` recurrent weight at the evaluator boundary, before arithmetic | `lib/evaluator.js` `checkParams`; `lib/persistence.js` `validate` | A00-08: first and last recurrent locus refused; the same weights accepted in B1-8; `-0` refused as non-canonical; zero-block B1-Z equals B1-8 exactly for four steps on identical bytes and state |
| **F02** | A comparison declares its purpose. Matched comparisons need one truth; an opposite-truth no-information control is valid, balanced, scoring-eligible and has ceiling 0.5 | `lib/observation.js` `assertComparison` | A00-04: control accepted and classified; the same construction refused as matched; unbalanced control refused; changed row 1 refused; foreign scenario or condition id refused; empty history refused |
| **F03** | The caller's contract and original numeric types are inspected before coercion, and one captured copy is used for the record and its validation | `lib/persistence.js` `inspect`, `build` | A00-08: unregistered contract, mask entry 2, `social: 'yes'`, version 2 and a plain parameter array refused; a getter that changes its answer is read once; a restored record preserves parameters, integrity, width, contract and observation mask, and continues for 20 steps against the original arm |
| **F04** | Plants are executable altered evaluators driven through the same acceptance predicate, with a no-op control | `lib/plants.js`; A00-05, A00-09 | Ten altered evaluators, thirteen detections: disabled-source leak, inactive-source leak, excessive clear, quiet-release resurrection, shrink/grow resurrection, double scaling, state aliasing, scale, bias, accumulation order; A00-05 re-drives three of them at its own widths. The no-op passes the predicate, so it earns no plant credit |
| **F05** | Distinct eligible loci are enumerated; realized counts are reported apart from expected counts | `lib/locus-rng.js` `eligibleLoci`, `locusCounts`, `proposalCounts`; A00-07 | 138/202/140/206/138 distinct eligible loci with no repeated key; stored, active, sensor-enabled, mutable and eligible counts recorded; one proposal gives 202 decisions over 202 unique keys, expected 4.04, realized 5 |
| **F06** | The runner demands a passing gate record and zero failed assertions, binds all executed sources, uses disposable trees and refuses to overwrite | `tests/run-a00.js`, `lib/manifest.js`, `lib/provenance.js`; A00-10 | `--fault-test` exercises the real runner: exit 0 with a failing gate is refused with a reason. Gate with no subcase or a failed group is refused. Raw, canonical and pinned identities recorded; a disposable copy without `.git` evaluates identically; a non-empty publication directory is refused and its file preserved; the inventory excludes `PUBLISHED.sha256` and re-verifies |

## 3. Counts, kept apart

| Quantity | Value |
|---|---|
| Unique subcases | 186 |
| Scalar comparisons against the three production paths | 6,000 (4 prefixes × 2 precisions × 250 cases × 3 functions) |
| Shared feed-forward comparisons | 9,952 |
| Original RNG vectors reproduced byte-for-byte | 12 |
| Altered implementations / detections | 10 / 13 |
| No-op controls | 2 |
| Ordinary rejection tests, explicitly metered | 6 |
| Mutation decisions / unique keys | 202 / 202 |
| Expected / realized mutations | 4.04 / 5 (a sample, not an equality) |

Ordinary rejection tests that are not metered remain in A00-03, A00-05 and A00-08; they are guard
cases, not implementation plants, and are not added to the plant count.

## 4. Two reconciliation records

**F06a — 14 against 15.** The committed evidence copy of A00-01 holds 15 subcases. A second, stale
copy under `research/cognition-a00-001/results/` held 14, from a run before the signed-zero subcase
existed. The runner used to write its default output into the source tree, so that older file
entered the candidate. Resolution: the stale copy is deleted, a standalone gate now writes to a
fresh temporary directory, and publication refuses a non-empty directory. The published correction
run records 186 subcases from one clean tree.

**F06b — line endings.** Raw file bytes and canonical (LF) text are hashed separately, and a source
that is CRLF in the worktree reports two different digests. A04-10 asserts this for `sim.js`. An
executed wrapper carries its own digest of the exact function text. No normalised digest is
presented as a raw one.

## 5. Limits

- **Qualified Linux is still owed.** This run is a Windows cross-check: `runtimeQualified: false`,
  platform win32, Node v22.13.0, no Acorn, no glibc. No claim of qualification is made.
- The no-information control is validated as a construction only. Its 0.5 ceiling is recorded for
  R2a; no R2a scoring is implemented.
- The plant set covers thirteen named defects. A defect outside those classes is not thereby
  excluded.
- Realized mutation counts come from one proposal at p = 0.02. They show the mechanism, not a rate.
- F01 refuses a frozen block through `evaluate` and `validate`; a caller that bypasses both is out
  of scope for this contract.
- Acceptance stays with the Owner and the independent review. No R2, training, G0, Worker,
  production, CI, integration or main change was made.
