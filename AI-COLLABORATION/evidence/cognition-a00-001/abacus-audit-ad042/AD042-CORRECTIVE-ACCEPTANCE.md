# AD-D042 — A00 CORRECTIVE ACCEPTANCE REVIEW

Evidence only. No repair, no R2, no G0, no training, no CI dispatch, no production change, no main
write. Windows cross-check only; **qualified Linux x64 remains owed.**

| | |
|---|---|
| directive | AD-D042 / A00 CORRECTIVE ACCEPTANCE REVIEW |
| corrective implementation pin | `48691362cee3a10760dd966baf8393dd4aaa47a2` |
| evidence publication pin | `f7ef9f6c115ab7665bfc2e2fbd82c3f7b8946676` |
| base | `bfbb65066c80c8b81b7077cacca757e89398e24c` |
| audit baseline (my packet) | `bb657749f99710eec48dd3e2067b2948a8197e73` |
| corrective branch on origin | `refs/heads/research/cognition-a00-correction-001` = `f7ef9f6c…` (verified by `git ls-remote`) |
| `4869136` an ancestor of `f7ef9f6` | **yes** (`git merge-base --is-ancestor`) |
| execution | direct subprocess execution in fresh copies of the pin; the pin itself never modified |
| runtime | Node v24.23.0, win32 x64; Python 3.11.9; git 2.48.1.windows.1 |
| checklist executed | `A00-AD039-REGRESSION-CHECKLIST.md` as published at `bb657749` |

## Corrective commit chain, `bfbb650` → `f7ef9f6`

```
f7ef9f6c  cognition: separate plant detections from distinct implementations
d7b29f55  cognition: report the A00 correction and publish its evidence
48691362  cognition: stop writing gate results into the source tree          <- implementation pin
6f871051  cognition: exercise the frozen block at both ends and the restored contract
83310d71  cognition: count distinct plant detections only
eda75554  cognition: close A00 findings F01 to F06
```

`bfbb650 → f7ef9f6`: 54 files, +2112 / −419. Implementation work is in
`lib/{evaluator,persistence,observation,manifest,locus-rng,plants,provenance}.js`,
`tests/{lib,run-a00,t_a00_01,t_a00_04,t_a00_05,t_a00_07,t_a00_08,t_a00_09,t_a00_10}.js`.
`4869136 → f7ef9f6` (implementation pin → publication pin) is **evidence and documentation only**:
36 files, +1246 / −0, all under `AI-COLLABORATION/evidence/…`, `research/cognition-a00-001/results/`,
plus `README.md` and `REPORT-CORRECTION.md`. **Zero source or test changes between the two pins** —
so every implementation verdict below attaches to `4869136`, and the publication pin adds no code.

---

# F01–F06 DISPOSITION MATRIX

| # | Finding (AD-D036) | Disposition | Basis |
|---|---|---|---|
| **F01** | `evaluate()` does not enforce `kind.frozenRec` | **CLOSED** | direct probe: all five frozen-weight cases now refused on **both** paths; persistence-only refusal is gone |
| **F01b** | partial-mask frozen read at `A < H` | **CLOSED** | `A = 3` probes all refuse `COG-A00-FROZEN` before the active-prefix question is reached |
| **F01c** | `−0` passes the frozen check (`−0 === 0`) | **CLOSED** | `Object.is(params[k], 0)` + explicit `signed -0 is not canonical +0` message |
| **F01d** | no test evaluates `B1-Z` at all | **CLOSED** | `t_a00_08_persistence.js` grew 152 lines; the frozen block is now exercised at both ends |
| **F02a** | one predicate conflates matched comparison and no-information episode | **CLOSED** | `assertComparison` with declared `purpose`; both relationships now expressible and distinct |
| **F02b** | `assertPaired` validates row 0 only | **CLOSED** | full-sequence `sequenceHash` equality is the predicate; a row-2 change is refused |
| **F03a** | unregistered `contractId` accepted | **CLOSED** | `CONTRACTS` allow-list on both `inspect` and `validate` |
| **F03b** | `activeHidden` not inside `development` | **PARTIAL** | still written to the record root only; `development.activeHidden` remains absent |
| **F03c** | `allowedSensors` fractions accepted; `social` unvalidated | **CLOSED** | `allowedSensors` must be exactly `0`/`1`; `social` must be `0`/`1` |
| **F03d** | `integrity` accepts a getter returning different values per read | **PARTIAL** | `build`/`load` are now captured and consistent; `evaluate()` still calls `checkIntegrity` and then reads the live array |
| **F04a** | `source-only leak` plant inverted | **CLOSED** | replaced by `disabledLeak`, a real variant, detected on 4 of 9 frames through the same predicate |
| **F04a′** | `double scaling` plant inverted | **CLOSED** | `doubleScale` variant detected on 2 of 9 frames |
| **F04b** | `excessive clear` / `restore snapshot` compare literals | **CLOSED** | `clearAll` (9/9) and `resurrect` (2/9) are real variants |
| **F04c** | A00-03 `wrong stride` tests a literal against a literal | **OPEN** | `t_a00_03_layout.js` unchanged; body still `{stride:15}` vs `14` |
| **F04d** | A00-06's altered implementations are a private reimplementation | **OPEN** | `t_a00_06_controls.js` unchanged; `altered()` still shadows the evaluator |
| **F04e** | A00-07 `sequential cursor` compares a private LCG to itself | **PARTIAL** | `locus-rng.js` gained `proposalCounts`, but the A00-07 plant body is unchanged |
| **F04f** | growth / quiet-release resurrection not planted | **CLOSED** | `retainInactive` (1/9) and `resurrect` (2/9) are now planted and detected |
| **F05** | realized-count loop draws one locus key 138 times | **CLOSED** | `proposalCounts` draws one key per (proposal, locus); 2,208 decisions, 2,208 unique keys |
| **F06a** | runner verdict is the exit code alone | **CLOSED** | normal runner, gate record `FAIL` + exit 0 → runner exit **1**, `overall: FAIL` |
| **F06b** | `PUBLISHED.sha256` never verified | **PARTIAL** | the runner now verifies at publication; **nothing verifies an existing directory on read** |
| **F06c** | reused publish destination blesses a planted artifact | **CLOSED** | non-empty destination refused; planted file survives untouched and is **not** blessed |
| **F06d** | source binding excludes the test code; `pinnedObjectId` is the worktree object | **CLOSED** | `SOURCES` 13 → **30**, incl. `run-a00.js`, `tests/lib.js`, all 10 `t_a00_*.js`; three identities per file |
| **F08** | no candidate-to-oracle `−0` output discriminator | **PARTIAL** | `−0` outputs are constructed and asserted, but still against the candidate's own evaluator, not the oracle |
| **F09** | committed `a00-01` evidence from a different test-file version | **CLOSED** | `outPath` never defaults into the source tree; 14/15 stale copies deleted; evidence regenerated at the pin |

**Tally: 17 CLOSED, 5 PARTIAL, 2 OPEN, 0 NOT REPRODUCED.**

---

# 1. What the checklist measured, block by block

## A-1 — B1-Z frozen block on the evaluation path — **PASS**

Retained activation `[0.5, −0.4, 0.3, 0.2, 0.1, −0.1, 0.05, −0.05]`, `t = 3` — nonzero, as the
directive requires. Control (frozen block zero) still evaluates:

```
evaluate('B1-Z', base, …) → [−0.15254891849489913, 0.5597039847492867]
```

| Frozen weight | `evaluate` | `persist.build` |
|---|---|---|
| `rec[0][1] = 0.25` | `COG-A00-FROZEN: B1-Z recurrent parameter 139: nonzero recurrent weight` | same |
| `rec[7][7] = 0.5` | `COG-A00-FROZEN: … parameter 201: nonzero recurrent weight` | same |
| `rec[3][3] = −1e−12` | `COG-A00-FROZEN: … parameter 165: nonzero recurrent weight` | same |
| `rec[0][1] = −0` | `COG-A00-FROZEN: … parameter 139: signed -0 is not canonical +0` | same |
| `rec[0][1] = 1e−30` | `COG-A00-FROZEN: … parameter 139: nonzero recurrent weight` | same |

The fix is in `checkParams` (`evaluator.js`), which every evaluation path already calls — so the guard
cannot be bypassed by calling `evaluate` directly. With the block zeroed, `B1-Z` is still bit-identical
to `B1-8` (`identical: true`), i.e. the arithmetic was not disturbed to get the refusal.

**Partial prefix (`A = 3`) is now moot:** `rec[0][1]`, `rec[2][1]`, `rec[7][1]`, `rec[5][2]` all refuse
`COG-A00-FROZEN` at `A = 3`, so the "frozen weight whose destination is active but source inactive"
ambiguity can no longer be reached. F01b closed as *unreachable*, not as *resolved by policy* — the
spec question is still unstated, but nothing can depend on the answer.

**This is an implementation correction that works, and it is also demonstrated.** `t_a00_08` grew 152
lines and the gate exercises the block at both ends (`6f871051`: "exercise the frozen block at both
ends and the restored contract"). Distinguishing the two: the *implementation* closure is established
by my probe calling `evaluate` directly; the *demonstration* is established by the gate refusing it in
the candidate's own suite. Both hold here — they do not always.

## A-3 … A-5 — the inverted and fabricated plants — **PASS**

`lib/plants.js` is new (283 lines): **ten real evaluator variants**, each driven through
`compareRun`, which runs `evaluate` as the reference and the variant as the candidate on the same
frame, comparing outputs and state with `Object.is`, and additionally rejecting a result that aliases
the caller state.

Measured on the candidate's own nine frames:

| Variant | Mismatches | Defect it carries |
|---|---|---|
| `scale` | 9 / 9 | output scale |
| `bias` | 9 / 9 | one-ulp turn bias |
| `order` | 9 / 9 | accumulation order reversed |
| `disabledLeak` | 4 / 9 | fully disabled source still contributes |
| `inactiveLeak` | 1 / 9 | reads the whole stored width, not the active prefix |
| `clearAll` | 9 / 9 | excessive healthy-history clearing |
| `retainInactive` | 1 / 9 | shrink/grow resurrection |
| `resurrect` | 2 / 9 | quiet-release resurrection |
| `doubleScale` | 2 / 9 | integrity applied twice |
| `alias` | 9 / 9 | result aliases the caller state |
| **`noop`** | **0 / 9** | — earns no credit |

Ten distinct implementations, ten detections, **and a no-op that cannot earn credit** — which is the
property the old `a plant that changes nothing` fixture tried to get and could not. The two inverted
predicates are gone: `source-only leak` and `double scaling` no longer exist as plant bodies.

## A-6 — runner verdict from the exit code alone — **PASS (the normal runner, not the fault mode)**

```
== 1. exit 0 with a failing gate RECORD (the normal runner, no --fault-test)
runner exit=1
  "overall": "FAIL",
  "acceptance": { "accepted": false,
                  "reasons": [ "05_reuse: COG-A00-EXIT: step 05_reuse logged 1 mismatches but exited 0" ] }
```

`run-a00.js` now builds `mismatches` from the gate record's failures and calls
`manifest.assessSteps(steps)`; `checkStep` calls the new `checkGate`, which requires
`status === 'PASS'`, zero failures, `subcases >= 1`, and every group `PASS`. The converse still
holds (exit 7 → runner exit 1, `overall: FAIL`).

**The special fault mode is not credited as equivalent.** `--fault-test` feeds a constructed
`faultStep()` to `assessSteps` and returns:

```
{"mode":"fault-test","faultAccepted":false,"reasons":["fault: COG-A00-EXIT: gate A00-FAULT status FAIL"]}
```

That proves the *predicate* refuses a false-green record. It does **not** prove the *runner* routes a
real gate's record into that predicate. The two are separate probes, and only the first is in the
suite: the closure above comes from my block-1 subprocess, which mutates a real gate and runs the
real `run-a00.js`. The candidate should make that the A00-10 subcase rather than the synthetic one
(§8, item 3).

## A-7 / A-8 — publication integrity — **PARTIAL / PASS**

```
== 3. non-empty publication destination
runner exit=1
stderr: refusing to publish into a non-empty directory: …\pub
planted file survived
no PUBLISHED.sha256 written
```

The old contamination path is closed: a planted `a00-11-fake.json` **survives** but is **not** blessed,
because no `PUBLISHED.sha256` is written at all. A-8 passes.

```
== 4. publication into a fresh directory, then tamper, then verify
published 32 files to …\pub (checksum file excluded from its own inventory)
inventory lines: 32
self-reference lines: 0
listed: 32  bad hashes: 0  missing: 0  unlisted: 0
```

The inventory is complete and self-consistent at publication, excludes its own checksum file (the
L-5 self-reference is gone), and is re-read and compared before the runner exits 0.

**But nothing verifies an existing directory on read.** After tampering `a00-03.json` and deleting
`03_layout.stdout.log`:

```
publish-check exit=1          (refuses because the directory is non-empty, not because it is corrupt)
plain re-run exit=0, "overall": "PASS"
pub/a00-03.json status after the plain re-run: FAIL
03_layout.stdout.log restored? false
```

A normal run is now correctly **independent** of the publication directory (it no longer writes into
the source tree and no longer overwrites the destination), which is an improvement over
`bfbb650` — but it also means a tampered packet is neither detected nor repaired. The old defect
"the re-run silently restored the tamper" is gone; the residual is "nothing checks the packet", which
is a different and smaller problem. **A-7 stays PARTIAL.**

## A-9 — source binding — **PASS**

```
SOURCES: 30
run-a00 bound: true
tests/lib bound: true
t_a00_* bound: 10
```

Each source now carries four identities (`provenance.sourceIdentity`): `rawSha256` (worktree bytes),
`canonicalTextSha256` (CRLF folded to LF), `pinnedObjectId` (`rev-parse HEAD:<path>`, the **commit
blob**) and `worktreeObjectId` (`hash-object`). The four-way confusion reported in AD-D036 §8.2 is
resolved at the source: the raw worktree hash and the canonical/executed digest are now recorded as
separate fields with declared meanings. `capture` before and `verify` after execution catch a source
that changed mid-run.

## A-10 / B — paired comparison semantics — **PASS**

| Probe | Result |
|---|---|
| architecture-matched, sequences differ at row 2 | **refused** `COG-A00-REPLAY: arm observation sequences differ` |
| architecture-matched, identical sequences, opposite truths | **refused** `an architecture-matched comparison carries opposite truths` |
| **no-information control, identical sequences, opposite truths** | **accepted**, `control: true`, `ceiling: 0.5` |
| no-information control, sequences differ at row 2 | **refused** |
| no-information control, unbalanced (2 of 3 truth 1) | **refused** `must be balanced: 2/3` |
| unknown purpose | **refused** |
| legacy `assertPaired`, row-0 comparison of divergent sequences | **refused** — it now routes through `assertComparison` |
| legacy `assertPaired`, whole divergent sequences | **refused** |
| `sequenceHash` distinguishes the two sequences | `true` |

The AD-D040 terminology is implemented exactly: matched comparison (equal observations, **equal**
truths), marked no-information control (equal observations, **opposite** truths, balanced, ceiling
0.5), and an unmarked contradiction is refused. `checkHistory` additionally requires every row to be
a dense finite 14-vector and every arm to declare the comparison's own `scenarioId`/`conditionId`, so
the ordered-scenario and condition identity are enforced rather than assumed.

---

# 2. C — the independent fixtures that must not move

Every row passed at `bfbb650`; all still pass. **No regression.**

| # | Fixture | Result |
|---|---|---|
| C-1 | Layout H=6 / 8 / 12 | `F = 104 / 138 / 206`, offsets unchanged |
| C-2 | Last-node basis R6 / B1-8 / F12 | `tanh(tanh(0.9)) = 0.614610880037512` exact |
| C-3 | Output bias | `tanh(0.7) = 0.6043677771171636`, `logistic(0.3) = 0.574442516811659` |
| C-4 | Terminal counter | `MAX_SAFE` refused as a start; non-safe values refused; `0` accepted |
| C-5 | State ownership | caller state unmodified; distinct arrays; `alias` variant detected |
| C-6 | Continuation | 64-step original-vs-restored exact; widths 3→6→4→8 exact |
| C-7 | Injury arithmetic | `0.2941296281990527` then `0.12935093566858982`; no double scaling |
| C-8 | Injury semantics | no leak (`0.17323515783466012`), no excessive clear, quiet release, no resurrection |
| C-9 | Locus counts | B0-8 138, B1-Z 202 loci / 138 eligible, R6 140, F12 206 |
| C-10 | 6,000 comparisons | reproduced: 186 subcases, 0 failures, `overall: PASS`, exit 0 |
| C-11 | Suite reproducibility | fresh copy of the pin, `runKind: "prepublication"`, `runtimeQualified: false` |

The baseline run on an untouched copy of the pin:

```
runner exit=0
"overall": "PASS", "runKind": "prepublication", "gates": 10, "subcases": 186, "runtimeQualified": false
stdout sha256: e6685ed1446504f755ab6c69cac8d2116d3066e8419469fbb04d16b0792c6ab9
```

`runKind: "prepublication"` is **correct and expected** for my copy — it has no `.git`, so no commit
identity can be claimed. It is not a defect. The candidate's own published run reports `commit` at
`4869136`.

---

# 3. D — evidence hygiene

## D-1 — subcase counts — **PASS**

Reported 186. Measured **186** on a fresh copy of the pin, 10 gates, 0 failures. No 14-vs-15 drift:
`tests/lib.js` `outPath` no longer defaults to `research/cognition-a00-001/results` and instead makes
a fresh temp directory, so a standalone gate cannot write a stale copy into the source tree. The
stale in-tree `results/a00-05.json` and `results/a00-09.json` were **deleted** in the correction, and
`research/cognition-a00-001/results/` now holds **0** files (verified: 0 before, 0 after a normal run).

**The 14-versus-15 reconciliation, against exact source paths.** The drift was
`AI-COLLABORATION/evidence/cognition-a00-001/results/a00-01.json` (14 subcases, group
`A00-01 three-path equivalence` = 9) versus a fresh run at `bfbb650` (**15**, group 10). Its cause was
that `bfbb650` republished evidence produced from an **earlier `t_a00_01_legacy.js`**; the file itself
did not change between `5ec4720` and `bfbb650`. The correction regenerated the evidence at `4869136`
with the current test file and removed the in-tree stale copies. The historical frozen evidence at
`bfbb650` remains **authoritative for its original execution** and is not reinterpreted here.

## D-2 — digest convention — **PASS**

`provenance.sourceIdentity` records `rawSha256`, `canonicalTextSha256`, `pinnedObjectId` and
`worktreeObjectId` separately, and `t_a00_10` asserts that a CRLF file must not report one digest for
both transformations. The AD-D036 §8.2 four-way ambiguity is closed at the source.

## D-3 — prior packets untouched — **PASS**

All nine prior refs still resolve to their original SHAs, and my audit branch `bb657749` is unchanged.

## D-4 — no implementation outside scope — **note, not a defect**

The correction touches `lib/`, `tests/`, `results/` and evidence — the named scope. It adds
`lib/plants.js` and `lib/provenance.js`, which are new modules rather than edits to existing ones;
both are inside `SOURCES` and both are exercised by A00-09/A00-10.

---

# 4. Residual source observations (the three the directive named)

## Residual 1 — malformed integrity **types** survive `build` and `load` — **CONFIRMED, PARTIAL**

`persistence.inspect` still does `Array.from(integrity)` and then `Float64Array.from(integ)` before
validating entries, so the original types are coerced first. Measured:

| Integrity supplied | `build` | record `integrity` | restored from JSON |
|---|---|---|---|
| `['1', …]` (numeric strings) | **accepted** | `["1","1",…]` | `[1,1,1,1,1,1,1,1]` |
| `[null, …]` | **accepted** | `[null,null,…]` | **`[0,0,0,0,0,0,0,0]`** |
| `[true, …]` (booleans) | **accepted** | `[true,true,…]` | `[1,1,1,1,1,1,1,1]` |
| `[1,'1',true,1,null,1,1,1]` (mixed) | **accepted** | mixed | `[1,1,1,1,0,1,1,1]` |
| `[2, 1, …]` | refused `COG-A00-MASK` | — | — |
| `8` (a number) | refused `COG-A00-MASK` | — | — |
| getter returning `2` on second read | **accepted** | `[1,1,1,1,1,1,1,1]` | `[1,1,1,1,1,1,1,1]` |

So **the record can store a mask that is not a mask** — numeric strings, booleans, and `null` — and
`null` silently becomes a **fully disabled** integrity (`0`) on reload. That is a meaning change, not
a formatting one: a record built with `[null, …]` is accepted and reloads as "every hidden unit
disabled".

**What the correction did fix:** the getter case. `inspect` captures one array, `build` stores that
capture, and `toJSON`/`fromJSON` round-trip the captured values — so validation, storage and reload
now agree (`built` and `restored` both `[1,1,1,1,1,1,1,1]`). The TOCTOU *through persistence* is
closed.

**What remains:** the *types* are never checked, and `evaluate()` still reads the live array.

```
F03.eval-integrityStrings   → COG-A00-MASK: integrity 0 is not finite   (refused)
F03.eval-integrityBooleans  → COG-A00-MASK: integrity 0 is not finite   (refused)
F03.eval-integrityGetter    → ACCEPTED, output −0.16143830771202794
F03.eval-integrityValid     → ACCEPTED, output −0.15254891976527948
```

The evaluator is stricter than persistence on strings and booleans (good) but still accepts a getter
whose second read differs (F03d PARTIAL). The two paths now disagree about what a mask is.

**Smallest source-specific correction** — `persistence.js`, in `inspect`, replace
`const integ = … Array.from(integrity)` with a typed check before any conversion:

```js
const raw = integrity === undefined || integrity === null ? new Array(H).fill(1) : integrity;
if (typeof raw.length !== 'number' || raw.length !== H) fail('COG-A00-MASK', 'integrity has ' + (raw && raw.length) + ' entries, expected ' + H);
const integ = [];
for (let i = 0; i < H; i++) {
  const v = raw[i];                        // one read, captured
  if (typeof v !== 'number' || !Number.isFinite(v)) fail('COG-A00-MASK', 'integrity[' + i + '] is not a finite number (' + String(v) + ')');
  if (v < 0 || v > 1) fail('COG-A00-MASK', 'integrity[' + i + '] is outside 0..1 (' + v + ')');
  integ.push(Object.is(v, -0) ? 0 : v);
}
```

and in `evaluator.js` `checkIntegrity`, read each entry **once** into a local copy and return it, so
the evaluator never re-reads a live array:

```js
function checkIntegrity(kind, values) {
  const out = new Float64Array(kind.H);
  for (let i = 0; i < kind.H; i++) {
    const v = values[i];
    if (typeof v !== 'number' || !Number.isFinite(v)) fail('COG-A00-MASK', 'integrity ' + i + ' is not finite');
    out[i] = v;
  }
  return out;
}
```

**Distinguishing probe** (three assertions, all currently failing for `build`):

1. `persist.build({…, integrity: [null,…]})` must throw `COG-A00-MASK`, not store `null`.
2. `persist.build({…, integrity: ['1',…]})` must throw `COG-A00-MASK`.
3. `evaluate('B0-8', p, null, z, {A: 8, integrity: getterThatReturnsTwoOnSecondRead})` must throw
   `COG-A00-MASK` **or** return the value computed from the captured mask — not the value computed
   from the second read.

The second assertion is the one that matters: it is the difference between "a record describes an
integrity" and "a record contains something that becomes an integrity on load".

## Residual 2 — `disposableCopy` is not the suite — **CONFIRMED, evidence-only limitation**

```
A00-10 subcase "a disposable copy without .git holds the same bytes and still evaluates"
  files = [evaluator.js, registry.js, layout.js]
  copyEval = require(<copy>/…/evaluator.js)
  a = copyEval.evaluate('B0-8', p, null, v, {A:3, integrity:…})
  b = realEval.evaluate('B0-8', p, null, v, {A:3, integrity:…})
  need(Object.is(a.outputs[0], b.outputs[0]) && …)
```

That is **one evaluator call on three files**, compared against the same three files in the real
tree. It demonstrates:

- the same bytes were copied (they are `copyFileSync`d, and `verify` shows the original unchanged);
- an evaluator loaded from a repository-free directory computes the same output for one frame.

It does **not** demonstrate:

- that the ten gates execute in an isolated copy;
- that `run-a00.js` can find its sources without `.git`;
- that `spawnSync(process.execPath, [path.join(__dirname, t)], {cwd: root})` works from a copy —
  `manifest.ROOT` is `path.join(__dirname, '..', '..', '..')`, i.e. derived from the module's own
  location, so a copy *would* resolve its own root, but nothing tests it;
- that `pinnedObjectId` degrades correctly when `.git` is absent (`git rev-parse HEAD:<path>` returns
  `null`, and `sourceIdentity` would record `null` while `t_a00_10` asserts a 40-hex id).

**Demonstrated copy equivalence** and **actual isolated suite execution** are therefore two different
claims, and only the first is evidenced. This is an evidence gap, not a false claim — the subcase's
own text says "holds the same bytes and still evaluates", which is exactly what it shows.

**Smallest correction (evidence, not code):** add one subcase that copies **all 30 `SOURCES`** to a
disposable directory and runs `node <copy>/research/cognition-a00-001/tests/run-a00.js` there with
`A00_OUT` set, requiring `overall: PASS`, 10 gates and 186 subcases, and recording
`runKind: "prepublication"` (no `.git`) and `pinnedObjectId: null` for every source. That is a
single subprocess and it closes the distinction. Until then, no packet should say "the suite runs in
an isolated copy".

## Residual 3 — `--fault-test` is not the normal runner — **CONFIRMED, and A-6 was closed without it**

`--fault-test` calls `manifest.assessSteps([faultStep()])` on a **hand-written** step object:

```js
gate: { gate: 'A00-FAULT', status: 'FAIL', subcases: 1, failures: [{…}], groups: [{…}] }
```

It proves the predicate refuses a false-green record. It says nothing about whether `run-a00.js`
routes a real gate's record into that predicate. My block-1 probe does exactly that, on the **normal**
runner:

```
runner exit=1, "overall": "FAIL",
reasons: ["05_reuse: COG-A00-EXIT: step 05_reuse logged 1 mismatches but exited 0"]
```

so **F06a is genuinely closed** — but closed by my probe, not by the candidate's evidence. The
directive's instruction not to credit the special mode as equivalent to the complete subprocess
integration test is honoured: the disposition above cites block 1 only.

**Smallest correction (evidence):** move the block-1 construction into `t_a00_10` as a subcase — copy
one gate, append an injected `status:'FAIL'` writer, spawn the real `run-a00.js` in the copy, require
exit 1 and `overall: FAIL`. `--fault-test` may stay as a fast predicate check, but it should not be
the only thing A00-10 says about the runner.

---

# 5. Signed-zero discrimination

| Probe | Result |
|---|---|
| evaluator preserves `−0` | `isMinusZero: true`, `absDiffFromPlusZero: 0` |
| JSON text contains `-0` | **false** — canonicalised as declared |
| restored value | `"0"` (i.e. `+0`) |
| battery cases with a `−0` parameter | **200 of 200** |
| battery cases producing a `−0` **output** | **0** |
| `Object.is(−0, +0)` | `false` — the comparator can see it |
| `Math.abs(−0 − 0)` | `0` — a tolerance comparator cannot |

The candidate constructs `−0` outputs directly (`p[o.BO] = −0`, `p[o.HO+h] = −0`) and asserts
`Object.is(r.outputs[0], −0)` plus `Math.abs(r.outputs[0] − 0) === 0` — which is a real
signed-zero-vs-tolerance discriminator. **But it is a self-check on the candidate's own evaluator, not
a candidate-to-oracle comparison**, and the 200-case signed-zero battery still produces **zero** `−0`
outputs, so no `−0` output ever reaches the 6,000 oracle comparisons. **F08 remains PARTIAL.**

**Smallest correction:** add one cell to A00-01 whose case generator is chosen so the turn sums to
exactly `−0` (all contributing products `−0`), compare it with `oracles.run(...).brainRun` under
`Object.is`, and assert the oracle also returns `−0`. Without that, "signed zero is discriminated" is
true of the evaluator in isolation and untested against production.

---

# 6. The ten executable alterations — implementations versus detections

The directive asks to keep **unique mutations**, **detections** and **ordinary input rejections**
apart. Measured:

| Quantity | Value | Where |
|---|---|---|
| distinct altered implementations | **10** | `Object.keys(plants.VARIANTS).length` |
| detections through the shared predicate | **10** | every variant has `mismatches > 0` |
| total frame-level mismatches across variants | **48** of 90 frames | sum of the table in §1 |
| no-op mismatches (credit control) | **0** of 9 | `noop` |
| ordinary input rejections in A00-04/A00-08 | separate metric (`ordinaryRejections`) | not counted as plants |
| ordinary input rejections in A00-09 | none — all ten are implementations | — |

The correction's own report claims "10 altered implementations and 13 detections". The 13 is
`10` A00-09 detections plus `3` A00-10 plants (false-green runner, lost artifact, unqualified
substitution) — but those three are **not evaluator alterations**, they are guard calls. If the 13 is
read as "detections of altered implementations", it is wrong; if it is read as "plants that fire", it
is right. This is exactly the separation the directive asks for, and the packet should say
`10 executable evaluator alterations, 10 detected; 3 manifest-guard plants, 3 detected` rather than
one number. **Not a defect in code; a reporting distinction.**

---

# 7. Distinguishing implementation corrections from acceptance tests

For each closed finding, which of the two is doing the work:

| Finding | Implementation correction | Demonstrated by a test? |
|---|---|---|
| F01 / F01b / F01c | `checkParams` enforces `frozenRec` on every path | **yes** — A00-08 exercises the block at both ends, and my direct `evaluate` probe agrees |
| F02a / F02b | `assertComparison` with declared purpose; `sequenceHash` predicate | **yes** — A00-04 has 12 subcases including the row-2 change and the unbalanced control |
| F03a / F03c | `CONTRACTS` allow-list; `allowedSensors` 0/1; `social` 0/1 | **yes** — but no A00-08 subcase for `social`; my probe is the only evidence |
| F03d | `inspect` captures the integrity array once | **partially** — persistence yes, `evaluate` no |
| F04 | `plants.js` real variants | **yes** — 10 variants, no-op control |
| F05 | `proposalCounts` one key per (proposal, locus) | **yes** — but the A00-07 plant body is unchanged |
| F06a | `assessSteps` + `checkGate` wired into `run-a00` | **no** — only the synthetic `--fault-test`; my block 1 is the demonstration |
| F06b | inventory verified at publication | **yes** for publication, **no** for read |
| F06c | non-empty destination refused | **yes** — `--publish-check` subcase |
| F06d | `SOURCES` 30; four identities | **yes** — A00-10 asserts the identities |
| F09 | `outPath` never defaults into the tree | **yes** — no in-tree results remain |

Two corrections work but are demonstrated only by my probes: **F06a** and **F03c (social)**. Both are
listed in §8.

---

# 8. Residual blockers — smallest source-specific correction and distinguishing probe

Nothing here is architectural. Each is a few lines in one file plus one assertion.

| # | Residual | Severity | Smallest correction | Distinguishing probe |
|---|---|---|---|---|
| 1 | **F03d/F03-residual** — `integrity` types are coerced before validation; `null` becomes a disabled mask; `evaluate` still reads a live array | **P2** | `persistence.inspect`: typed per-entry check, single read, reject non-numbers (§4.1). `evaluator.checkIntegrity`: return a captured copy | `build({integrity:[null,…]})` must throw `COG-A00-MASK`; `evaluate` with a getter returning 2 on second read must not see the 2 |
| 2 | **F03b** — `activeHidden` absent inside `development` | **P3** | one line in `persistence.build`: `development: { …, activeHidden: v.activeHidden }` | `build({development:{activeHidden:3}}).development.activeHidden === 3` |
| 3 | **F06a evidence** — the runner is proven only by a synthetic step | **P2 (evidence)** | move my block-1 construction into `t_a00_10` as a subprocess subcase | real `run-a00.js` in a copy with one injected `FAIL` gate record must exit 1 and print `overall: FAIL` |
| 4 | **F06b read-side** — nothing verifies an existing packet | **P3** | `run-a00.js --verify DIR`: read `PUBLISHED.sha256`, re-hash every listed file, refuse on any mismatch, missing or unlisted file | tamper `a00-03.json`, delete `03_layout.stdout.log`, run `--verify` → exit 1 naming both |
| 5 | **F04c** — A00-03 `wrong stride` tests a literal against a literal | **P2** | replace the body with a real defective layout: `evaluate('F12', truncatedParams, …)` must throw `COG-A00-LEN`; or compare `offsets(12).REC` against a locally mis-strided reader | the plant must fail when `layout.offsets` returns the correct value |
| 6 | **F04d** — A00-06's three altered implementations shadow the evaluator | **P2** | point the three A00-06 plants at `plants.VARIANTS.scale|bias|order`, which already exist | the plant body must throw only when `compareRun` reports `mismatches > 0` |
| 7 | **F04e** — A00-07 `sequential cursor` compares a private LCG to itself | **P3** | use `rng.proposalCounts` and assert `uniqueKeys === decisions` | a variant that reuses one key must give `uniqueKeys < decisions` |
| 8 | **F08** — no `−0` **output** reaches the oracle | **P3** | one A00-01 cell whose turn sums to exactly `−0`, compared to `brainrun` under `Object.is` | the oracle and the evaluator must both return `−0`, and `Math.abs(diff) === 0` must not be the only assertion |
| 9 | **L-7 (new)** — `disposableCopy` demonstrates bytes, not suite isolation | **P3 (evidence)** | copy all 30 `SOURCES` and spawn `run-a00.js` there | `overall: PASS`, 186 subcases, `runKind: "prepublication"` |

**Not a blocker, recorded for accuracy:** the report's "13 detections" should be split into
10 evaluator alterations + 3 manifest-guard plants (§6).

---

# 9. What this review did not do

- No repair, no R2, no G0, no training, no CI dispatch, no production change, no main write.
- No qualified-runtime claim. `runtimeQualified: false` on every run in this review; **Linux still
  owed.**
- No new broad audit: the AD-D039 checklist was executed as published, plus the three residual source
  observations the directive named.
- No historical evidence overwritten: every probe ran in a fresh copy; the pin's working tree was
  never modified (`git status --porcelain` empty throughout).
- No claim that a PARTIAL is a failure. F03b, F03d, F06b, F08 and F04e are narrowed residuals, not
  regressions — each is strictly better than at `bfbb650`, and none of them re-opens a closed finding.

---

# Appendix — artifacts

| File | What |
|---|---|
| `AD042-CORRECTIVE-ACCEPTANCE.md` | this review |
| `ad042-probes.json` | raw direct-probe results (A-1, A-10/B, F03, F05, signed zero, plants) |
| `ad042-repro.log` | raw output of the normal-runner subprocess probes |
| `probes/ad042-probes.js` | probe source; run with cwd = the corrective worktree |
| `probes/repro-ad042.sh` | `NODE_EXE=<node> sh repro-ad042.sh <pin> <scratch-base>` |
