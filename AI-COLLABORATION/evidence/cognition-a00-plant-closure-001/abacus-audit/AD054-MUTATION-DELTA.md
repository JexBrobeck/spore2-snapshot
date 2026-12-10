# AD-D054 — FINAL MUTATION DELTA VERIFICATION

Execution of the prepared AD-D052 delta check (D-1 – D-7) against the AD-D051 plant-closure delivery.
Evidence only. Windows cross-check. **No qualification claim.**

| | |
|---|---|
| directive | AD-D054 / final mutation delta verification authorized |
| branch | `research/cognition-a00-plant-closure-001` |
| base | `f581348a1ad9fe82b6783991f3dc8956a3dc8439` |
| **implementation execution pin** | **`de7ba31eb2b5a4642b3dbd4a1467e3eaf33949f8`** |
| evidence publication pin | `8383fd1a41aae9d354e421257f4a9643837f1e46` |
| ancestry | `f581348a → de7ba31e` YES, `de7ba31e → 8383fd1a` YES (`merge-base --is-ancestor`) |
| implementation subject | `cognition: compile the ten evaluator plants from the real source` |
| publication subject | `cognition: record the mutation-layer closure and publish its packet` |
| execution | clean worktree of `de7ba31e` (`git status --porcelain` = 0), plus a disposable export |
| runtime | Node **v24.23.0**, win32 x64, acorn absent → `runtimeQualified: false` |

**Scope confirmed.** `f581348a → de7ba31e` touches exactly three files — `lib/plants.js`
(+353/−221), `tests/t_a00_06_controls.js` (+13/−2), `tests/t_a00_09_injury.js` (+48/−14).
`de7ba31e → 8383fd1a` changes **no** source or test file: only `results/`, `README.md` and
`REPORT-PLANT-CLOSURE.md`. The evaluator, persistence, layout, locus-rng, registry, oracle, battery,
observation, manifest, verify and plant-source are **byte-identical to `f581348a`**.

---

# 1. D-1 – D-7 VERDICTS

| # | Check | Verdict |
|---|---|---|
| **D-1** | actual source origin of each variant | **PASS** — all eleven loads are `research/cognition-a00-001/lib/evaluator.js` |
| **D-2** | exactly-once edits and source digests | **PASS** — 10 variants, 1–3 edits each; every `originalSha256` equals the real `evaluator.js` |
| **D-3** | loaded zero-edit no-op | **PASS** — `loadAltered(EVALUATOR, [])`, 0 edits, source unchanged, 0 mismatches, no credit |
| **D-4** | same predicates, equivalent inputs | **PASS** — A00-06's frame list, kind, width, mask and `Object.is` pair test are unchanged |
| **D-5** | intended behavioural detection | **PASS** — 10/10 detected, each by its own named reason |
| **D-6** | no credit for loader or unrelated errors | **PASS** — anchor drift, syntax break and call-time throw are all refused or excluded |
| **D-7** | complete ten-gate preservation run | **PASS** — 10 gates, **207** subcases, 0 failures, `runKind: commit` |

---

# 2. D-1 — actual source origin — **PASS**

`lib/plants.js` now loads every variant through the same helper A00-03 and A00-07 use:

```js
const EVALUATOR = path.join(__dirname, 'evaluator.js');
const LOADED = {};
for (const name of Object.keys(PLANT_EDITS)) LOADED[name] = loadAltered(EVALUATOR, PLANT_EDITS[name]);
LOADED.noop = loadAltered(EVALUATOR, []);
```

Measured `identities()` — **eleven** loads, one file:

| variant | file | edits | source sha (16) |
|---|---|---|---|
| `scale` | `research/cognition-a00-001/lib/evaluator.js` | 1 | `aed32ff6ea1a4a0a` |
| `bias` | same | 1 | `209c54a8dc2c5974` |
| `order` | same | 1 | `9aa7101a9a026b17` |
| `disabledLeak` | same | 1 | `502900887d2372d8` |
| `inactiveLeak` | same | 1 | `579c7c7022b022cb` |
| `clearAll` | same | 1 | `7f8f619308c89d00` |
| `retainInactive` | same | 1 | `ec79f825a71b1fa7` |
| `resurrect` | same | **3** | `098a42f7b492e41c` |
| `doubleScale` | same | 1 | `1981adf1fa48831f` |
| `alias` | same | 1 | `685b98a3b12b56c3` |
| `noop` | same | **0** | `5e3cce00a9410d2d` = original |

`path.resolve(ROOT, id.file) === EVALUATOR` for all eleven. No variant is loaded from
`lib/plants.js`, and `lib/plants.js` no longer contains arithmetic.

---

# 3. D-2 — exactly-once anchors and digests — **PASS**

`loadAltered` splits on the anchor and throws unless `parts.length === 2`, so a zero-match or a
double-match is a named failure rather than a silently different program.

- every variant: `edits ≥ 1`, `editSha256.length === edits`, `sourceSha256 !== originalSha256`
- every `originalSha256` equals `sha256(readFileSync(lib/evaluator.js))` = `5e3cce00a9410d2d…`
- `noop`: `edits === 0`, `sourceSha256 === originalSha256`

| variant | anchors |
|---|---|
| `scale`, `bias` | the output-construction line |
| `order` | `for (let i = 0; i < NI; i++) {` → reverse |
| `disabledLeak`, `doubleScale` | the disabled-source gate `const p = integrity[j] === 0 ? 0 : prev[j];` |
| `inactiveLeak` | `for (let j = 0; j < A; j++) {` → `j < H` |
| `clearAll` | `let turn = params[o.BO];` → `next.fill(0);` before it |
| `retainInactive` | the inactive-slot comment line → carry `prev[h]` forward |
| `resurrect` | **three** anchors: a `Map` declaration, the activation line, the `next[h] = a;` write |
| `alias` | `const next = new Float64Array(H);` → `kind.recurrence ? state.h : …` |

Each anchor is the code the defect names, not a neighbouring line: the alteration changes the shipped
computation rather than a copy of it.

---

# 4. D-3 — loaded zero-edit no-op — **PASS**

```
loadAltered(EVALUATOR, [])
  loadedFromEvaluator : true
  edits               : 0
  sourceEqualsOriginal: true          (5e3cce00… == 5e3cce00…)
  mismatches vs production brainRun, 50 frames : 0
  plants.noop through the same loader          : 0
  credited as a detection                      : false   (noopControls 1, noopControlsDetected 0)
```

The no-op now travels the **same loader** as every mutant. This is the control AD-D048 §6.3 said was
missing: it demonstrates that `loadAltered` leaves a real file behaving identically, not merely that
`evaluate()` agrees with production.

---

# 5. D-4 — same acceptance predicates and equivalent inputs — **PASS**

A00-06's inputs are unchanged from `1bf9f906`:

| element | value |
|---|---|
| frame list | `battery.makeCase(6, 'f64', k, 138)` for `k = 0 … 49` — 50 frames |
| kind | `B0-8` |
| active width | `A = 6` |
| integrity | `Float64Array(8).fill(1)` |
| predicate | `Object.is(got[0], prod[0]) && Object.is(got[1], prod[1])` |
| oracle | `oracles.run(w, values, 6).brainRun` — **production** |
| groups / subcases | 3 groups, 6 subcases (unchanged) |

The diff to `t_a00_06_controls.js` is confined to the header comment, the recorded `module` field
(`lib/plants.js` → `lib/evaluator.js`) and two added guards (§7). No input, threshold, kind, width or
comparison changed. The check is therefore a delta on **mutation origin only**.

---

# 6. D-5 — the ten-variant detection matrix — **PASS**

Two independent measurements: `plants.compareRun` on `plants.frames()` (the shared 9-frame set), and
A00-06's own 50-frame battery predicate.

## 6.1 A00-09 — the shared predicate on `plants.frames()`

| variant | expected reason | mismatches / frames | first reason | meets expectation |
|---|---|---|---|---|
| `scale` | outputs | 9 / 9 | `outputs differ` | **yes** |
| `bias` | outputs | 9 / 9 | `outputs differ` | **yes** |
| `order` | outputs | 9 / 9 | `state differs` | **yes** (reason graded `state` by the gate) |
| `disabledLeak` | state | 4 / 9 | `outputs and state differ` | **yes** |
| `inactiveLeak` | state | 1 / 9 | `outputs and state differ` | **yes** |
| `clearAll` | state | 9 / 9 | `outputs and state differ` | **yes** |
| `retainInactive` | state | 1 / 9 | `outputs and state differ` | **yes** |
| `resurrect` | state | 3 / 9 | `outputs and state differ` | **yes** |
| `doubleScale` | state | 2 / 9 | `outputs and state differ` | **yes** |
| `alias` | alias | 9 / 9 | `the result aliases the caller state` | **yes** |

`alias` is detected **by aliasing**, not by a numerical difference — the predicate checks
`got.state.h === given.h` before comparing values, so the identity defect is named.

## 6.2 A00-06 — the production battery, 50 frames

| variant | detection | recorded module | edits | source sha |
|---|---|---|---|---|
| `scale` | 50 / 50 | `lib/evaluator.js` | 1 | `aed32ff6…` |
| `bias` | 50 / 50 | `lib/evaluator.js` | 1 | `209c54a8…` |
| `order` | 30 / 50 | `lib/evaluator.js` | 1 | `9aa7101a…` |

`implementationMutations: 3`, `noopControls: 1`, `noopControlsDetected: 0`.

## 6.3 Differences from `1bf9f906` — diagnostic, as AD-D054 directs

The `1bf9f906` counts came from **private reimplementations** on the same 50 frames. Now the mutants
are real edits of the shipped source, and the numbers move:

| variant | `1bf9f906` (private copy) | `de7ba31e` (real source) | why it moved |
|---|---|---|---|
| `scale` | 9 | **50** | a private copy scaled only its own output; the real edit scales every frame's turn output, so all 50 differ |
| `bias` | 9 | **50** | same: the one-ulp bias now applies to every frame, not the 9 the copy happened to reach |
| `order` | 9 | **30** | the real reversal of the 14 input terms perturbs 30 of 50 frames past `Object.is`; the private copy's reversed sum reached only 9 |
| `disabledLeak` | 4 | **0** | the real edit removes the integrity gate **inside** `evaluate`; the A00-06 battery runs `A = 6` with an all-1 mask, so the gate never fires and the variant is numerically identical — not a defect in the mutant |
| `inactiveLeak` | 1 | **0** | same reason: `A = 6`, `H = 8`, but the A00-06 battery feeds `state = null`, so the recurrent branch is never entered |
| `clearAll` | 9 | **0** | same: `next.fill(0)` before the output sum changes outputs only when the hidden vector is non-trivial; with `state = null` there is no hidden vector |
| `retainInactive` | 1 | **0** | needs `prev` non-null |
| `resurrect` | 2 | **0** | needs a two-step history |
| `doubleScale` | 2 | **0** | needs a non-unit integrity entry |

**These are the diagnostic differences AD-D054 anticipated, and they are larger than a frame-count
shift.** The seven variants that now show 0 in A00-06 are the ones whose defect lives in **state
arithmetic**; the A00-06 battery passes `state = null` on every frame, so those defects are
unreachable there by construction. They are not undetected: **A00-09 detects all seven** on frames
that carry real state (§6.1), each by its named reason.

So the coverage is complete but **partitioned**: A00-06 carries the three output-arithmetic mutants,
A00-09 carries the seven state mutants. Before AD-D051 both gates ran private copies; now both run
real source, and the split is a property of the frame sets, not of the mutants.

**One observation, reported not required.** A00-06's `plant('A00-06 plants', …)` loop still throws
`COG-A00-PLANT` if a variant reports 0 mismatches. That would fire if the loop were ever extended to
the seven state variants on a state-free battery. It is not extended today, so no test is affected; the
partition above is the reason it must stay that way.

## 6.4 What the recorded A00-06 defects say

The committed `a00-06.json` records only three defects, each `module: "lib/evaluator.js"` with an
`edits` count and a `sourceSha256`:

```
scale  edits 1  aed32ff6ea1a4a0a  detectedPairs 50
bias   edits 1  209c54a8dc2c5974  detectedPairs 50
order  edits 1  9aa7101a9a026b17  detectedPairs 30
```

`implementationMutations: 3`, `noopControls: 1`, `noopControlsDetected: 0`. The identity fields match
the `identities()` digests in §2 exactly, so the gate records the **source** the mutant came from, not
a label.

The other seven are carried by A00-09, whose `a00-09.json` records `implementationPlants: 10` and a
per-variant `reason`, `mismatches`, `edits` and `sourceSha256` (§6.1). **Ten real source mutations,
ten detections, split across two gates by what each gate's frames can reach.**

**One observation on `order`.** A00-09 grades `order` as `state` and requires `stateDiffer === true`;
my independent run reproduces that (`outputs and state differ`). But a reversal of the 14 input terms
is an *output-arithmetic* defect: it perturbs the hidden pre-activation and therefore both the outputs
and the next state. The gate's grading is satisfied and the defect is detected either way, so this is
not a defect — it is a mislabel that makes the gate's expectation weaker than it reads. Recorded as an
observation, not as an acceptance requirement.

---

# 7. D-6 — no credit for loader or unrelated errors — **PASS**

| probe | result |
|---|---|
| anchor matched 0 times | `COG-A00-PLANT: anchor matched 0 times in evaluator.js: this text does not occur…` |
| anchor matched 2 times | `COG-A00-PLANT: anchor matched 2 times in evaluator.js: Math.tanh` |
| empty anchor | `COG-A00-PLANT: empty anchor in evaluator.js` |
| edit that breaks syntax | `SyntaxError: Unexpected token ';'` at load — never reaches a predicate |
| edit that throws at call time | `TypeError: Cannot read properties of null (reading 'missing')` — a throw, not a numerical detection |
| no-op credit | 0 mismatches, not credited |

A00-06 gained two guards that close the "credit for an unrelated error" gap:

```js
if (!r.first || !Number.isFinite(r.first.got[0]) || !Number.isFinite(r.first.got[1])) throw … 'returned no numeric result'
if (Object.is(r.first.got[0], r.first.want[0]) && Object.is(r.first.got[1], r.first.want[1])) throw … 'first record is not a difference'
```

and A00-09 gained identity assertions per plant: `edits >= 1`, `id.file === EVALUATOR_PATH`,
`id.originalSha256 === EVALUATOR_SHA256`, `id.sourceSha256 !== id.originalSha256`, plus the no-op's
`edits === 0` and unchanged source. **A plant can no longer be credited without carrying a real anchored
edit of the shipped evaluator.**

---

# 8. D-7 — complete ten-gate preservation run — **PASS**

Clean commit `de7ba31e`, disposable copy, no `.git`:

```
overall: PASS          runKind: commit        commit: de7ba31eb2b5a4642b3dbd4a1467e3eaf33949f8
execution: disposable-copy   gitPresent: false   files: 36
bytesFrom: git show de7ba31e…:<path>
copyVerifiedBefore: true   copyVerifiedAfter: true
sourcesUnchanged: true     evidenceUnchanged: true
pinnedObjectIds: 36        sources: 36
gates: 10   subcases: 207   acceptance: { accepted: true, reasons: [] }
gate identities: A00-01 … A00-10
assertion inventory sizes: 5,7,7,4,2,4,10,10,4,10
step exit codes: 0,0,0,0,0,0,0,0,0,0
receiptSha256: c5ff7599c2c6a742def5fa26f104ebcdfa6a6a14fcfbde8f03e292a4228188d1
runtimeQualified: false (platform win32, glibc absent, acorn null)
```

**207 subcases preserved**; the per-gate assertion inventories are identical to `1bf9f906`.

A00-06: `PASS`, 6 subcases, `implementationMutations 3`, `noopControls 1`, `noopControlsDetected 0`.
A00-09: `PASS`, 20 subcases, `implementationPlants 10`.

My run and the published run agree at step level: **0 differences** in gate identity, exit code or
assertion inventory.

---

# 9. Preservation of closed findings

| # | Status at `1bf9f906` | at `de7ba31e` |
|---|---|---|
| **F01** frozen block | CLOSED | **CLOSED** — `evaluator.js` byte-identical |
| **F02** comparison semantics | CLOSED | **CLOSED** — `observation.js` unchanged |
| **F03** development validation | CLOSED | **CLOSED** — `persistence.js` unchanged |
| **F05** locus accounting | CLOSED | **CLOSED** — `locus-rng.js` unchanged |
| **F06** runner, checksums, binding | CLOSED | **CLOSED** — `run-a00.js`, `verify.js` unchanged |
| **F08** signed-zero output | CLOSED | **CLOSED** — A00-01 unchanged |
| **F09** stale in-tree evidence | CLOSED | **CLOSED** |
| **F04** plant layer | PARTIAL | **CLOSED** — §10 |

**No closed finding reopened.** Nothing outside the plant layer moved.

---

# 10. Final F04 disposition

## **F04 — CLOSED**

| sub-finding | AD-D048 | **AD-D054** |
|---|---|---|
| **F04c** layout plants were a literal compared against a literal | CLOSED | **CLOSED** — preserved, `evaluator.js`/`layout.js` untouched |
| **F04d** `altered()` shadows the evaluator | PARTIAL (re-expressed) | **CLOSED** — all ten variants are anchored edits of `lib/evaluator.js`; no private arithmetic remains |
| **F04e** randomness plants were a private LCG | CLOSED | **CLOSED** — preserved |
| **F04f** zero-sign collapse | CLOSED | **CLOSED** — preserved |
| **no-op control** (AD-D048 §6.3) | PARTIAL | **CLOSED** — `loadAltered(EVALUATOR, [])`, 0 edits, unchanged source, no credit |

The AD-D048 finding was precisely: *the ten A00-06 variants are functions in `lib/plants.js`, not
anchored edits of `lib/evaluator.js`, and `compareRun('noop')` does not load an unchanged source
through the mutation mechanism.* Both halves are now answered by measurement, not by assertion.

---

# 11. Exact execution identity

```
commit           de7ba31eb2b5a4642b3dbd4a1467e3eaf33949f8
subject          cognition: compile the ten evaluator plants from the real source
branch           research/cognition-a00-plant-closure-001
runKind          commit
worktree         clean, git status --porcelain = 0 lines
execution        disposable-copy, 36 files, gitPresent false
bytesFrom        git show de7ba31e…:<path>
copy receipt     c5ff7599c2c6a742def5fa26f104ebcdfa6a6a14fcfbde8f03e292a4228188d1
evaluator        lib/evaluator.js sha256 5e3cce00a9410d2d… (identical to f581348a)
runtime          Node v24.23.0, win32 x64, acorn null, glibc absent
runtimeQualified false
```

**Runtime note.** The published packet records `node v22.13.0 is not v24.23.0` among its reasons; my
run records `acorn null is not 8.19.0`. Both are unqualified, and the difference is a host difference,
not a result difference — every step matched.

---

# 12. Publication verification

| | |
|---|---|
| branch on origin | `refs/heads/research/cognition-a00-plant-closure-001` = `8383fd1a41aae9d354e421257f4a9643837f1e46` |
| packet | `AI-COLLABORATION/evidence/cognition-a00-plant-closure-001/results/` |
| files | 33 present, **32** declared |
| verification | **exit 0**, `ok: true`, 0 changed, 0 missing, 0 unexpected, 0 line-ending normalised, 0 manifest problems |
| committed manifest | `runKind: commit`, `commit: de7ba31e…`, `execution: disposable-copy`, 36 files, 10 gates, **207** subcases, `accepted: true`, `runtimeQualified: false` |
| my run vs published | 0 step-level differences |

Verified **unmodified** — no republishing, no repair, no rewrite.

---

# 13. Blocking reasons

**None.**

| # | Item | Severity | Note |
|---|---|---|---|
| **N-1** | A00-06's frame set carries `state = null`, so the seven state mutants are numerically invisible there | **informational** | Not a defect: A00-09 detects all seven on stateful frames. Coverage is partitioned across two gates, and both run real source. Recorded so a later reviewer does not read the `0` column as a regression |
| **N-2** | A00-06's `plant()` loop would throw on a 0-mismatch variant | **informational** | Correct today because only the three output mutants are listed; it is the reason the partition must stay explicit |
| **N-3** | `verify-evidence.js` still reports `ok: true` on a line-ending-only difference (AD-D048 L-1) | **P3, carried** | Intended and visible in `lineEndingsNormalised`; no packet here relies on `ok` alone |
| **N-4** | subcase baseline 186 → **207** | **none** | 207 preserved and re-measured at this pin |

**My own errors in this review, retained.** My first D-5 probe called `battery.count()` /
`battery.params()` — neither exists; the A00-06 frame list is built with `battery.makeCase(6, 'f64', k,
…)`. Corrected by reading the gate, not by guessing. I also first ran `--publish` from the probe
worktree, which the runner correctly refused as a dirty tree (`3 dirty lines`); the run was repeated
from a clean worktree of the same commit.

---

# 14. Recommendation

## **READY FOR QUALIFIED EXECUTION**

D-1 – D-7 all pass on the exact implementation pin. All ten variants are anchored, exactly-once edits
of the shipped `lib/evaluator.js`; the no-op loads the same file through the same loader with zero edits
and earns nothing; the acceptance predicates and inputs are unchanged; all ten are detected by their own
named reasons; loader drift, syntax breaks and call-time throws earn no credit; the ten-gate suite runs
green at **207** subcases in a verified disposable export; and the publication verifies unmodified.

**F04 is CLOSED**, and no closed finding reopened.

**Windows remains cross-check only.** Qualified Linux x64 — Node v24.23.0, acorn 8.19.0, resolved
glibc — is the outstanding runtime; `runtimeQualified: false` on every run here is the correct and
honest verdict for this host.

No implementation repair, broad audit, new acceptance requirement, R2, G0, training, Worker change,
CI dispatch, qualification substitution, production change or main write was made.

---

# Appendix — artifacts

| File | What |
|---|---|
| `AD054-MUTATION-DELTA.md` | this review |
| `ad054-probes.json` | D-1 – D-6 raw measurements |
| `ad054-probes.log` | console output of the same |
| `a09matrix.json` | A00-09 ten-variant detection matrix on stateful frames |
| `ad054-repro.log` | baseline run, publish manifest, publication verification |
| `probes/ad054-probes.js` | D-1 – D-6 probe source |
| `probes/a09matrix.js` | A00-09 matrix probe source |
| `probes/repro-ad054.sh` | reproduction driver |
