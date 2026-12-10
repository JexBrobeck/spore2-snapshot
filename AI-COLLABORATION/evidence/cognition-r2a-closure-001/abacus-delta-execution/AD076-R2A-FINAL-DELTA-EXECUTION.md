# AD-D076 — FINAL R2a DELTA EXECUTION

Execution of the AD-D072 four-item regression subset against the exact successor, subject to the
AD-D076 binding clarification of C4-f.

| | |
|---|---|
| directive | AD-D076 / final R2a delta execution |
| branch | `research/cognition-r2a-closure-001` |
| implementation | `aacb20dc86065a710979770126ff1fe11f16f776` — *cognition R2a: close four scoring and access contract details* |
| publication | `aaf3fe1dafeb889632ee5d37d674433dc7a2ff8a` — *cognition R2a closure: publish the corrected instrument packet*, parent `aacb20dc` |
| predecessor | implementation `c10076ad`, publication `9bd6b2bd` (AD-D068, accepted) |
| subset | AD-D072 (prepared), §7 clarification appended under AD-D076 |
| execution source receipt | **`4fa8b147f24da249b13377e113627f81363c835edeb584d21e26af60ce6757c4`** — matches the expected value exactly |
| execution identity | Node **v24.23.0**, win32 x64, V8 `13.6.233.17-node.66`, openssl `3.5.9` — **Windows cross-check only** |
| **verdict** | **READY FOR QUALIFIED EXECUTION** |

**Scope held.** No repair, no training, no R2b, no G0, no Worker migration, no production change, no CI
dispatch, no main write. Nothing was written into the tree under review. The fifteen accepted rows were
re-run **only** as preservation regressions and are not reopened.

---

# 1. Pin verification, before anything was executed

| Check | Result |
|---|---|
| `git ls-remote origin refs/heads/research/cognition-r2a-closure-001` | `aaf3fe1dafeb889632ee5d37d674433dc7a2ff8a` |
| fetch-back `FETCH_HEAD` | `aaf3fe1dafeb889632ee5d37d674433dc7a2ff8a` |
| fetch-back `FETCH_HEAD^` | `aacb20dc86065a710979770126ff1fe11f16f776` |
| `git cat-file -t aacb20dc` | `commit` |
| `aacb20dc` is an ancestor of `aaf3fe1d` | **yes** |
| worktree at `aacb20dc` | clean, `dirty = 0` |
| implementation base recorded by the instrument | `de7ba31eb2b5a4642b3dbd4a1467e3eaf33949f8` |

Both commits were confirmed on origin before a single probe ran. No polling was used and no substitute
pin was considered.

---

# 2. Exact implementation identity

## 2.1 The source delta `c10076ad → aacb20dc`

Exactly four source and test files changed, plus documentation and results. The four changed surfaces
are the four corrections, one file each:

| File | Change | Correction |
|---|---|---|
| `lib/score.js` | `accuracyOfAll` added to the summary and to `emptyTally`; `outcomeOf` now requires an integer `trial.decisionStep` and returns `invalid` when `step < trial.decisionStep`; `assertCeiling` refuses `summary.coverage < 1` | **C1, C2, C4** |
| `lib/controllers.js` | `makeProbe` refuses every `step()` for `access === 'none'` with `COG-R2A-VIEW` | **C3** |
| `lib/manifest-r2a.js` | `ALLOWED_PREFIXES` gains `AI-COLLABORATION/evidence/cognition-r2a-closure-001/` | allowlist (explicitly accepted) |
| `tests/t_r2a_02_controls.js` | eight new subcases: partial-coverage refusal, no-access denial, permitted reads, the two denominators, the zero-over-all set, the empty set, the choice window, the premature-choice negative control | gate coverage for C1–C4 |

**The allowlist addition is the only change outside the four corrections**, and it is the one the
directive explicitly accepted. No other runner or experimental redesign is present.

## 2.2 Module digests as executed

| File | sha256 |
|---|---|
| `lib/score.js` | `f906fa2fa34a6a7985fd288c0c6b832339ee044b8a8e38bbfe93f9b03db044dd` |
| `lib/controllers.js` | `f9cb0c57b66a285d0cefaa33d700f5852c440b1977d14fe8f2b7f098eb518d81` |
| `lib/deliver.js` | `ad7fd72b4446c00a265f56420eaf9e8bfd099f73b7466df7c463ce005789924f` (unchanged) |
| `lib/spec.js` | `f2821b00d0a0d372361f8c6ae4475f8b285202705e0bb1a1bdc51ab6e57f30ee` (unchanged) |

## 2.3 Execution-source receipt

The instrument copies its 24 execution files from `git show aacb20dc:<path>` into a disposable
directory, verifies the copy before and after execution, and records a receipt over the copy. Both the
committed packet and my fresh run record:

```
4fa8b147f24da249b13377e113627f81363c835edeb584d21e26af60ce6757c4
```

`files 24`, `verifiedBefore true`, `verifiedAfter true`, `gitPresent false`, `bytesFrom git show aacb20dc86065a710979770126ff1fe11f16f776:<path>`.

**The receipt matches the expected value exactly**, and it is reproducible: two independent executions
of the same commit, in different disposable directories, produced the same receipt. That is the
strongest identity statement available here — the receipt is over the bytes that actually ran.

---

# 3. Four correction verdicts

| Item | Correction | Verdict | Evidence |
|---|---|---|---|
| **C1** | explicit overall accuracy | **PASS** | field `accuracyOfAll`, six hand-derived fixtures all exact |
| **C2** | refuse partial-coverage summaries in the chance-band diagnostic | **PASS** | partial-coverage summaries now refused; full-coverage accept and out-of-band refusals unchanged |
| **C3** | enforce `access:'none'` observation denial | **PASS** | both no-access reads refused with `COG-R2A-VIEW`; metadata and permitted reads intact; the five `none` arms unchanged |
| **C4** | reject choices before `decisionStep` | **PASS** | premature left/right choices now `invalid`; grace step, timeout, negative and non-integer steps unchanged; absent choice is `abstention` per AD-D076 |

## 3.1 C1 — explicit overall accuracy

The field is `accuracyOfAll`, and it was located by name rather than assumed.

| Fixture | counts `(c,i,a,t,v)` | expected overall | measured | attempted | coverage | signed |
|---|---|---|---|---|---|---|
| C1-a | (0,0,3,0,0) | **0** | **0** | `null` ✓ | 0 ✓ | 0 ✓ |
| C1-b | (2,2,0,0,0) | 0.5 | **0.5** | 0.5 ✓ | 1 ✓ | 0 ✓ |
| C1-c | (3,1,4,2,0) | 0.3 | **0.3** | 0.75 ✓ | 0.4 ✓ | 0.2 ✓ |
| C1-d | (0,0,0,0,0) | **`null`** | **`null`** | `null` ✓ | 0 ✓ | 0 ✓ |
| C1-e | (0,2,0,0,0) | 0 | **0** | 0 ✓ | 1 ✓ | −1 ✓ |
| C1-f | (1,0,0,3,0) | 0.25 | **0.25** | 1 ✓ | 0.25 ✓ | 0.25 ✓ |

The pair that matters: **C1-a → 0** (nonempty all-abstain, AD-D068 correction 6) versus
**C1-d → `null`** (empty set). Both are correct and they are different answers.
`accuracy`, `coverage` and `score` are unchanged in all six fixtures — the correction added a field and
moved nothing else.

## 3.2 C2 — partial-coverage summaries refused

Band at n = 256: `0.5 ± 3√(0.25/256)` = `[0.40625, 0.59375]`, σ = 0.03125 — recomputed and unchanged.

| Fixture | coverage | accuracy | expected | measured |
|---|---|---|---|---|
| C2-a | 1 | 0.5 | accept | **accept**, band `[0.40625, 0.59375]` |
| C2-b | 0.5 | 0.5 | refuse | **refuse** `COG-R2A-CEILING` |
| C2-c | 0.25 | 0.5 | refuse | **refuse** `COG-R2A-CEILING` |
| C2-d | 0 | `null` | refuse | **refuse** `COG-R2A-CEILING` |
| C2-e | 1 | 0.30 | refuse | **refuse** `COG-R2A-CEILING` |
| C2-f | 1 | 0.60 | refuse | **refuse** `COG-R2A-CEILING` |

C2-b and C2-c were **accepted on the predecessor** and are now refused. Their accuracy is inside the
band, so coverage is the only possible reason — the correction is real and not a restatement of the
existing out-of-band check. The instrument's own refusal message names coverage explicitly
(`a declared full-coverage diagnostic, and this summary is a partial-coverage summary`).

## 3.3 C3 — `access:'none'` denial enforced

| Case | Expected | Measured |
|---|---|---|
| C3-a `none`, `step(decisionStep)` | refuse | **refuse** `COG-R2A-VIEW` |
| C3-b `none`, `step(0)` | refuse | **refuse** `COG-R2A-VIEW` |
| C3-c `decision`, `step(0)` | refuse | **refuse** `COG-R2A-VIEW` (preserved) |
| C3-d `decision`, `step(decisionStep)` | allow | **allow**, 14-channel row |
| C3-e `full`, `step(0)` / `step(decisionStep)` | allow | **allow** both |
| C3-f metadata (`id`, `delay`, `decisionStep`, `deadline`, `length`) | readable | **all readable** |
| C3-g the five `none` arms | unchanged | `alwaysLeft` 128/128, `alwaysRight` 128/128, `absent` 256 abstention, `invalid` 256 invalid, `random` 128/128 |

The over-correction guards hold: metadata is still readable (so `random`, `alwaysLeft` and the probe's
own step reporting keep working) and the denial **throws** rather than returning a null row — a null row
would have made `signChoice` return `null` and turned `alwaysLeft` into an abstention, which it did not.

## 3.4 C4 — premature choices rejected, absent choices abstained

| Case | `choice`, `step` | Expected | Measured |
|---|---|---|---|
| C4-a | 0, 4 (= `decisionStep`) | correct | **correct** |
| C4-b | 0, 3 | not an answer | **invalid** |
| C4-c | 0, 0 | not an answer | **invalid** |
| C4-d | 0, 5 (= `deadline`) | correct | **correct** (grace step preserved) |
| C4-e | 0, 6 | timeout | **timeout** (preserved) |
| C4-f | `null`, 3 | **abstention** (AD-D076) | **abstention** |
| C4-g | 0, −1 | invalid | **invalid** (preserved) |
| C4-h | 0, 4.5 | invalid | **invalid** (preserved) |

C4-b and C4-c agree with each other (`invalid`), which is the ordering discriminator. The AD-D076
ruling is satisfied: an absent choice is an abstention whatever step accompanies it.

**The ruling did not weaken the item.** On the predecessor, C4-b and C4-c were both scored **correct**
before `decisionStep 4`; that is the discrimination, and it is unaffected.

## 3.5 One tightening the directive did not name, recorded honestly

`outcomeOf` now **requires** `trial.decisionStep` to be an integer and fails with
`COG-R2A-SCORE: trial decision step is not an integer` otherwise. That is broader than "reject choices
before `decisionStep`": a trial record that carries no `decisionStep` is now refused rather than scored.

It is a necessary consequence — the rule cannot compare a step against a window that is not declared —
and it is consistent with the existing deadline requirement. **It is recorded as a measured change, not
as a fifth correction**: it is inside the C4 surface, it was not authorized as a separate item, and it
does not alter any outcome for a well-formed trial. It did surface in my own regression re-run (§5).

---

# 4. Preservation verdicts

| # | Check | Verdict | Evidence |
|---|---|---|---|
| P-1 | runner executes | **PASS** | exit **0** |
| P-2 | four gates green | **PASS** | `overall PASS`, `gates 4`, `R2A-01…R2A-04` all `PASS`, 0 failures each |
| P-3 | subcase inventory | **PASS** | **74** = 16 + 35 + 12 + 11, exactly the expected shape, original 66 preserved, `+8` all in `R2A-02` |
| P-4 | leakage metrics preserved | **PASS** | `auditCells 12`, `detectorRuns 60`, `implementationPlants 5`, `plantDetections 5`, `noopControls 1`, `noopControlsDetected 0` |
| P-5 | each plant trips its own code | **PASS** | gate 03 green with 5/5 detections; no-op earns none |
| P-6 | accepted A00 sources unchanged | **PASS** | six A00 files **and** `sim.js`, `closeup.js`, `persons.js` object-identical to `de7ba31e` |
| P-7 | disposable-copy execution | **PASS** | `execution disposable-copy`, `copyVerifiedBefore true`, `copyVerifiedAfter true`, `gitPresent false` |
| P-8 | read-side verification | **PASS** | fresh packet: `ok true`, declared 13 / actual 13, 0 changed/missing/unexpected, **`lineEndingsNormalised []`**; committed packet: identical result |
| P-9 | fifteen accepted rows | **PASS after one fixture correction** | **15 PASS / 0 FAIL**, see §5 |

`changedPaths` in `R2A-04` rose from 21 to 36 — a consequence of the branch carrying more evidence
directories, not a source change; the gate is green.

---

# 5. P-9 — the fifteen accepted rows, re-run as a regression

On the first re-run, **two rows failed**: R4 and R8, both with
`COG-R2A-SCORE: trial decision step is not an integer`.

**Diagnosis.** The cause was in **my own AD-D068 probe**, not in the successor. R4 and R8 build
hand-written trial records `{truth, deadline}` with no `decisionStep`, which the accepted instrument
scored and the successor refuses under §3.5. The rows are re-derived from the same requirements; only
the hand-built trial records needed the declared window.

**Correction applied to my probe, not to the implementation.** The R4 boundary fixture now declares
`{truth: 0, decisionStep: 4, deadline: 5}` and the R8 records declare `{truth, decisionStep: 1, deadline: 2}`.
The **expected verdicts are unchanged** — at-deadline `correct`, +1 `timeout`, `null` `abstention`,
out-of-range `invalid`, and the all-abstain / all-timeout / mixed denominators.

**Result after the correction: 15 PASS / 0 FAIL.** All fifteen accepted rows hold on the successor.

This is the second time a hand-built record of mine assumed less than the instrument requires. It is
recorded rather than smoothed over, because a regression check that fails for a reason in the checker is
exactly the case where "the implementation broke something" is the wrong conclusion.

---

# 6. Full disposable execution result

```json
{"overall":"PASS","runKind":"commit",
 "commit":"aacb20dc86065a710979770126ff1fe11f16f776","branch":"HEAD",
 "basePin":"de7ba31eb2b5a4642b3dbd4a1467e3eaf33949f8",
 "execution":"disposable-copy","files":24,
 "copyVerifiedBefore":true,"copyVerifiedAfter":true,
 "gates":4,"subcases":74,
 "acceptance":{"accepted":true,"reasons":[]},
 "runtimeQualified":false,
 "runtimeReasons":["platform is win32, not linux","glibc identity is not available"]}
```

| Gate | Status | Subcases | Metrics |
|---|---|---|---|
| R2A-01 | PASS | **16** | `episodes 3072`, `noInformationTwinPairs 16`, `matchedComparisons 96`, `noInformationControls 4` |
| R2A-02 | PASS | **35** | `ceilingChecks 16`, `partialCoverageRefusals 1`, `decisionsScored 4096`, `viewRefusals 2`, `viewPermittedReads 3`, `accuracyDenominatorChecks 1`, `zeroAccuracyOfAllChecks 3`, `windowChecks 7`, `prematureInvalidChecks 1`, `informedLatchChecks 4`, `perfectMemory 1`, `externalTrace 1`, `misleading 1`, `timeout 1` |
| R2A-03 | PASS | **12** | `auditCells 12`, `detectorRuns 60`, `implementationPlants 5`, `plantDetections 5`, `noopControls 1`, `noopControlsDetected 0` |
| R2A-04 | PASS | **11** | `acceptedBasePin 1`, `dependenciesPinned 6`, `containmentChecks 1`, `sourcesPinned 24`, `changedPaths 36`, `gatesDeclared 4` |

---

# 7. Byte-exact publication verification

## 7.1 Read-side verification of the committed packet

`verify-evidence.js` against the committed packet directory at `aaf3fe1d`:

```json
{"ok": true, "declared": 13, "actual": 13, "changed": [], "lineEndingsNormalised": [],
 "missing": [], "unexpected": [], "duplicates": [], "malformed": [], "manifestProblems": [], "reasons": []}
```

`ok` is true **and** `lineEndingsNormalised` is empty, which is the real publication condition.

## 7.2 Fresh run against the committed packet, file by file

| File | Result |
|---|---|
| `01_task.stdout.log`, `01_task.stderr.log` | **SAME** |
| `02_controls.stdout.log`, `02_controls.stderr.log` | **SAME** |
| `03_leakage.stdout.log`, `03_leakage.stderr.log` | **SAME** |
| `04_evidence.stdout.log`, `04_evidence.stderr.log` | **SAME** |
| `r2a-01.json` | differs in **2 leaves**: `startedAt`, `finishedAt` |
| `r2a-02.json` | differs in **2 leaves**: `startedAt`, `finishedAt` |
| `r2a-03.json` | differs in **8 leaves**: `startedAt`, `finishedAt`, and six `plants.<name>.file` paths naming the disposable directory (`r2a-exec-V6kMyI` vs `r2a-exec-rqob4j`) |
| `r2a-04.json` | differs in **6 leaves**: `startedAt`, `finishedAt`, `runtime.node`, `runtime.v8`, `runtime.openssl`, `runtimeQualification.reasons` |
| `manifest.json` | differs in **7 leaves**: `branch`, `runtime.node`, `runtime.v8`, `runtime.openssl`, `runtimeQualification.reasons`, `a00Dependencies`, `sources` |
| `PUBLISHED.sha256` | differs — it is the digest of the files above |

**Every non-timestamp difference is accounted for**, and none is a result:

- `branch` — mine ran detached (`HEAD`), theirs on `research/cognition-r2a-closure-001`;
- the runtime block — committed packet on Node **v22.13.0**, mine on **v24.23.0**; the committed packet
  correctly lists `node is v22.13.0, not v24.23.0` among its unqualified reasons, mine does not;
- the six plant paths — the disposable execution directory name differs between runs;
- `metrics`, `steps` and `acceptance` are **identical** between the two manifests;
- `execution.receiptSha256` is **identical** in both.

**The committed publication is byte-exact in everything it claims, and independently reproducible on
this host apart from runtime stamp, wall-clock timestamps and the disposable directory name.**

## 7.3 The source records: one raw-bytes divergence, no semantic divergence

The manifest records four identities per file. Comparing all **30** records against a clean LF checkout
of `aacb20dc`:

| Class | Count | Detail |
|---|---|---|
| canonical-text disagreements | **0** | every `canonicalTextSha256` matches |
| pinned/worktree object-id disagreements | **0** | every object id matches `git rev-parse HEAD:<path>` |
| raw-bytes or CRLF-flag disagreements | **2** | the same file recorded twice: `research/cognition-a00-001/lib/layout.js` |

The committed manifest records `layout.js` as `bytes 3767`, `rawSha256 9ef6b27b…`, `crlf true`. A clean
checkout of `aacb20dc` holds `bytes 3665`, `rawSha256 b8de6b58…`, `crlf false`. The delta is exactly
**102 bytes for 103 lines** — one CRLF per line — and the committed `canonicalTextSha256`
(`b8de6b58…`) equals the clean checkout's canonical hash **exactly**.

**Reading.** The publishing environment's working tree held `layout.js` with CRLF line endings while the
commit's blob is LF. `git show aacb20dc:research/cognition-a00-001/lib/layout.js` is 3665 bytes at **every**
pin — `de7ba31e`, `1bf9f906`, `c10076ad`, `aacb20dc` — so the CRLF was a local working-tree artifact of the
publishing host, not a committed change, and the executed copy (`git show`) is unaffected.

**Classification: P3 informational, not a defect.** It is exactly the distinction AD-D048 R7 and
AD-D057 established — strict raw-byte identity versus canonical-text equivalence — and it is recorded
here because a future reader comparing the committed `rawSha256` against a fresh checkout would see a
mismatch and might read it as tampering. It is not.

---

# 8. Findings

## N-1 (P3, informational) — `layout.js` raw-bytes record is a publishing-host artifact
Covered in §7.3. Canonical text and object ids agree for all 30 records; only the raw hash and CRLF flag
of one file differ, by exactly one CRLF per line. No action required; recorded so it is not
misread as an integrity problem.

## N-2 (P3, informational) — `decisionStep` is now required on a trial record
Covered in §3.5. A consequence of C4, inside its surface, recorded as a measured change rather than
credited as a fifth correction. Any external consumer that builds trial records must now declare the
choice window.

## N-3 (P3, my own error, retained) — the AD-D068 regression probe assumed the older trial shape
Covered in §5. R4 and R8 failed on the first re-run for a reason in the checker, not the implementation;
the fixture was corrected and the fifteen rows then passed with their original expected verdicts.

---

# 9. Limitations

| # | Limit |
|---|---|
| **L-1** | **Windows cross-check only.** Node v24.23.0, win32 x64. The instrument reports `runtimeQualified: false` with reasons `platform is win32, not linux` and `glibc identity is not available`. No Linux execution and no qualification claim. |
| **L-2** | The four-item subset tests the four corrections and nothing else. It is not a general acceptance framework and does not restate the fifteen rows. |
| **L-3** | The committed packet was produced on Node v22.13.0; my re-execution used v24.23.0. Results agree in every field that is not a runtime stamp or a timestamp. A third runtime was not tested. |
| **L-4** | The AD-D076 clarification is applied as ruled; the original C4-f preparation record is preserved in the AD-D072 document, §7. |
| **L-5** | Nothing here is evidence that a trained controller retains anything. The instrument measures; it does not learn. |

---

# 10. Recommendation

**READY FOR QUALIFIED EXECUTION.**

The exact successor `aacb20dc` and its publication `aaf3fe1d` were confirmed on origin before execution.
The execution-source receipt is **`4fa8b147f24da249b13377e113627f81363c835edeb584d21e26af60ce6757c4`**,
matching the expected value, and reproducible across two independent disposable executions of the same
commit.

All four corrections are present, in one file each, and each is confirmed by a hand-derived known-answer
fixture that the predecessor failed: **C1 PASS, C2 PASS, C3 PASS, C4 PASS.**

All nine preservation checks pass. The full instrument runs green from a disposable copy of a clean
commit: **4 gates, 74 subcases (16/35/12/11), 0 failures**, preserving the original 66 with eight new
subcases in `R2A-02`. The leakage controls are intact — five implementation plants, five detections, a
zero-edit no-op earning none. The accepted A00 sources and the three production evaluator paths are
object-identical to `de7ba31e`. The fifteen accepted rows re-run as preservation regressions all pass.

The publication verifies on the read side with an empty `lineEndingsNormalised`, and a fresh run
reproduces it byte-for-byte apart from the runtime stamp, wall-clock timestamps and a disposable
directory name in six recorded paths.

Three P3 observations are informational: a CRLF raw-bytes record on the publishing host, the newly
required `decisionStep`, and my own regression-probe fixture error.

**Qualification itself requires Linux**, and nothing in this packet supplies it.

---

# Appendix — artifacts

| File | Contents |
|---|---|
| `AD076-R2A-FINAL-DELTA-EXECUTION.md` | this packet |
| `ad076-manifest.json` | identity, verdicts, every measured value |
| `ad076-subset.json` | raw four-item subset output |
| `ad076-probes.json` | raw fifteen-row regression output |
| `ad076-verify-fresh.json` | read-side verification of the fresh packet |
| `ad076-verify-committed.json` | read-side verification of the committed packet |
| `ad076-source-classification.json` | all 30 source records classified |
| `ad076-run.json` | full disposable execution record |
| `ad076-repro.log` | reproduction log |
| `AD072-FINAL-DELTA-SUBSET.md` | the prepared subset, with the AD-D076 clarification appended in §7 |
| `probes/ad072-subset.js` | the four-item probe, C4-f as ruled |
| `probes/ad068-probes.js` | the fifteen-row probe, R4/R8 fixtures corrected |
| `probes/repro-ad072.sh` | the reproduction driver |
