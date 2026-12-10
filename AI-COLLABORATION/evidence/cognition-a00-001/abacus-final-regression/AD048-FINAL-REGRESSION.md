# AD-D048 — FINAL A00 INDEPENDENT REGRESSION

Bounded execution of `AD046-FINAL-REGRESSION-SUBSET.md` against the AD-D045 closure delivery.
Evidence only. Windows cross-check. **No qualification claim.**

| | |
|---|---|
| directive | AD-D048 / final A00 independent regression authorized |
| branch | `research/cognition-a00-closure-002` |
| base | `f7ef9f6c115ab7665bfc2e2fbd82c3f7b8946676` |
| **implementation execution pin** | **`1bf9f90690c52acaaff231ed472aaa2c6a53e00c`** |
| evidence publication pin | `f581348a1ad9fe82b6783991f3dc8956a3dc8439` |
| execution | clean worktree of `1bf9f906` (`git status --porcelain` = 0), plus fresh copies and a no-`.git` export |
| runtime | Node **v24.23.0**, win32 x64, acorn absent → `runtimeQualified: false` |
| checklist executed | `AD046-FINAL-REGRESSION-SUBSET.md` R1–R8, P1–P8 |

> The delivery reports **Node 22.13.0**. My measurements are Node **v24.23.0**, the only runtime on this
> machine. That is a second, unqualified identity — not the one the packet was produced on. Nothing
> below depends on the difference, and no qualified claim is made for either.

---

# 1. R1–R8 VERDICTS

| # | Requirement | Verdict |
|---|---|---|
| **R1** | strict integrity entry validation | **PASS** |
| **R2** | evaluator single-capture | **PASS** |
| **R3** | complete descriptor reconstruction + continuation | **PASS** |
| **R4** | actual defective layout / arithmetic / randomness variants | **PARTIAL** — the gate-exercised mutants are real source edits, but the arithmetic mutants are not. *(Corrected in §6.3 by AD-D052: the numerical comparison is valid; the defect is narrower)* |
| **R5** | candidate-to-production signed-zero **output** discrimination | **PASS** |
| **R6** | actual normal-runner failing-child regression | **PASS** |
| **R7** | existing-packet checksum verification | **PASS (with one named limitation)** |
| **R8** | ten-gate disposable execution + source provenance | **PASS** |

---

# 2. P1–P8 PRESERVATION VERDICTS

| # | Obligation | Verdict |
|---|---|---|
| **P1** | B1-Z frozen block on every path | **PASS** |
| **P2** | comparison semantics (matched / no-information / contradiction) | **PASS** |
| **P3** | development-record validation | **PASS** |
| **P4** | plant variants and the no-op control | **PARTIAL** — the `compareRun('noop')` pathway does not load an unchanged source through the mutation mechanism *(restated in §11 by AD-D052)* |
| **P5** | distinct-locus accounting | **PASS** |
| **P6** | runner verdict, destination refusal, source binding | **PASS** |
| **P7** | no in-tree results | **PASS** |
| **P8** | the 186-obligation regression body | **PASS** — 207 subcases, 0 failures |

**No closed finding regressed.** Two items are carried forward at PARTIAL, both in the plant layer.

---

# 3. R1 — strict integrity entry validation — **PASS**

`persistence.captureIntegrity` validates each entry **before** any typed-array conversion.

| Supplied | Result |
|---|---|
| `[null × 8]` | refused `COG-A00-MASK: integrity[0] is null, not a number` |
| `['1' × 8]` | refused `… integrity[0] is string, not a number` |
| `[true × 8]` | refused `… integrity[0] is boolean, not a number` |
| `[1,'1',true,1,null,1,1,1]` | refused at index 1 |
| `[2,1,…]` | refused `… outside 0..1 (2)` |
| `NaN`, `Infinity` | refused `… is not finite` |
| `[1,1,1]` | refused `integrity has 3 entries, expected 8` |
| `8` (a number) | refused `integrity is not an array-like value` |
| `Float64Array(8).fill(0.5)` | **accepted**, stored `[0.5 × 8]` |
| plain `[0,1,0.5,1,1,1,1,1]` | **accepted** verbatim |

**The `null → 0` meaning change is gone.** A hand-written record carrying `[null × 8]` or `['1' × 8]` is
refused on **load**, not coerced to a fully disabled mask. The evaluator refuses the same inputs
(`integrity 0 is not finite`), so persistence and evaluation now agree in both directions.
A valid mask round-trips `Object.is`-equal; a `−0` entry canonicalises to `+0` with no other entry
touched and no `-0` in the text.

---

# 4. R2 — evaluator single-capture — **PASS**

Getter instrumented to count reads, returning `1` on the first read and `2` on the second:

```
R2a.evaluate  reads = 8, one per entry
R2a.persist   reads = 8
R2b           output = −0.15254891976527948 = the all-1 captured-mask output
              second read (2) refused: COG-A00-MASK: integrity 0 is outside 0..1 (2)
```

The AD-D042 reading — getter returning `1` then `2` → `−0.16143830771202794` — is **no longer
reachable**. `checkIntegrity` returns the captured `Float64Array`; the arithmetic reads only that copy.

---

# 5. R3 — descriptor reconstruction and continuation — **PASS**

`R3a`: every descriptor field survives `build → toJSON → fromJSON` equal — `contractId`,
`contractVersion`, `allowedSensors`, `traceSpanSeconds`, `social` — and the **record-root**
`activeHidden` round-trips equal. Per the AD-D046 ruling, `development.activeHidden` is **not**
required; the record reconstructs completely either way.

`R3b` — 64 steps, widths `3 → 6 → 4 → 8`, original versus restored: `exact: true, firstDiff: null`.

**My measurement error, retained.** My first R3b run reported `exact: false` with a step-0 divergence
of ~9e−9. The cause was mine: the original side was driven with raw `Float64Array` weights while the
record stores f32, so I compared f64 arithmetic against f32 arithmetic. Re-run with
`Float32Array.from(params)` on both sides, the continuation is exact over all 64 steps and all 8 slots.
The incorrect first reading is kept rather than erased.

---

# 6. R4 — defective layout, arithmetic and randomness variants — **PARTIAL**

AD-D046 ruled that a malformed vector rejected by a *correct* evaluator is an **input-validation test,
not an implementation mutation**, and AD-D042's F04 asked for real executable alterations. The closure
answers that in two layers. **One layer is real; one is not.**

> **AD-D052 correction, appended, original text retained.** The sentence in §6.2 that called the
> no-op control "the reference itself" was wrong about the reference. `mismatches()` compares the
> candidate evaluator against **production `brainRun`** via `oracles.run(…)` — an independent oracle, not
> the candidate compared with itself. **The positive numerical comparison is valid and I withdraw that
> part.** What does not hold is narrower: the `compareRun('noop')` pathway never loads an unchanged
> source **through the mutation mechanism**, so it demonstrates agreement, not that `loadAltered` leaves
> a real file behaving identically. See §6.3.

## 6.1 The real layer — `tests/plant-source.js` `loadAltered(file, edits)`

Compiles the **actual module** with anchored, exactly-once edits (`parts.length !== 2` throws), hashes
the edited source, and runs the unchanged positive predicate against the compiled result. A no-op load
of the same file is the control, and it asserts `edits === 0 && sourceSha256 === originalSha256`.

**A00-03 layout** — three real mutations of `lib/layout.js`, each with the no-op control:

| Mutation | Edit | Control |
|---|---|---|
| feed-forward stride `17H+1` | `const ff = 17 * H + 2;` → `17 * H + 1` | `loadAltered(LAYOUT, [])` → `edits 0`, source unchanged, predicate passes 5/5 |
| output-bias offset shifted | `BO: (NI + 3) * H,` → `+ 1` | as above |
| input-to-hidden stride `14H+1` | `return o.IH + h * NI + i;` → `h * (NI + 1) + i` | as above |

Gate result: `layoutPredicateRuns: 5`, `layoutNoopRuns: 5`, `layoutImplementationMutations: 3`.
**AD-D042 F04c is closed** — the literal `{stride:15}` compared against `14` is gone.

**A00-07 randomness** — real mutations of `lib/locus-rng.js` (sequential cursor, proposal-key reuse),
each with a no-op control asserting `edits 0` and the same source hash. **AD-D042 F04e is closed** — the
private LCG compared against itself is gone.

**A00-01 zero-sign collapse** — one real edit of `lib/evaluator.js`:

```js
before: 'const outputs = [Math.tanh(turn), 1 / (1 + Math.exp(-thrust))];'
after:  'const outputs = [Math.tanh(turn) || 0, 1 / (1 + Math.exp(-thrust))];'
```

The gate asserts `Math.abs(got[0] − exact[0]) === 0`, `!Object.is(got[0], exact[0])`, and that the
collapsed zero is rejected against **all three production paths**. `signedZeroMutations: 1`.

I reproduced this edit independently with `loadAltered`: `edits: 1`, `sameSource: false` — a genuine
one-edit mutation of the real file.

## 6.2 The defective layer — `lib/plants.js` `VARIANTS`

The ten arithmetic/state variants used by **A00-06** are **not** source edits. Each is a private
function in `lib/plants.js` that reimplements the evaluator's arithmetic and then perturbs it — the
exact construction AD-D042 classified as a fabricated reimplementation (F04). `scale`, `bias` and
`order` each carry their own copy of the hidden loop; `resurrect`, `alias`, `clearAll`,
`retainInactive`, `disabledLeak`, `inactiveLeak` and `doubleScale` are hand-written state models.

Measured on nine frames: `noop` 0/9, and all ten detected —

```
scale 9  bias 9  order 9  disabledLeak 4  inactiveLeak 1
clearAll 9  retainInactive 1  resurrect 2  doubleScale 2  alias 9
```

A private reimplementation *can* still detect a change — a perturbation of a copy will differ from the
reference — so these are not vacuous. But they do not exercise the shipped `evaluate()`; they exercise
a second copy of it. **AD-D042 F04d ("`altered()` shadows the evaluator") is re-expressed, not closed:**
the shadow moved from `t_a00_06_controls.js` into `lib/plants.js`, and the source-level technique that
would close it is used everywhere **except** A00-06.

**Smallest source-specific correction.** Rebuild the ten `VARIANTS` through `loadAltered(EVALUATOR, …)`
with anchored edits, one per behaviour — e.g. `x += p[h * 14 + i] * vals[i]` reversed for `order`,
`a * integ[h]` → `a` for `disabledLeak`, the recurrence gate term dropped for `inactiveLeak`,
`next[h] = a` → `0` for `clearAll`. The A00-06 predicates, the frame list and the no-op control need no
change. **Distinguishing probe:** run A00-06 with `lib/evaluator.js` mutated and confirm the variant
still detects it — the current variants would not, because they never load that file.

**Verdict for R4:** the layout and randomness requirements — the two the checklist names explicitly —
**PASS with real source mutations and real no-op controls**. The arithmetic requirement is met only by
private reimplementations. R4 is therefore **PARTIAL**, and the deficiency is F04d re-expressed.

## 6.3 AD-D052 correction and restatement

**What I withdraw.** I described the A00-06 no-op as "the reference itself compared against the
reference". That was wrong about the oracle. `mismatches()` reads:

```js
const prod = oracles.run(c.w, c.values, 6).brainRun;
const got  = fn('B0-8', c.w, null, c.values, { A: 6, integrity }).outputs;
```

`oracles.run(…)` is the **production** `brainRun` extracted from `sim.js` — an independent implementation,
not the candidate. **The positive numerical comparison is valid:** the unaltered candidate agreeing with
production `brainRun` on all 50 frames is a real result, and the ten variants disagreeing with it is a
real detection. That part of A00-06 stands.

**What I retain, narrowed.** `compareRun('noop')` returns `evaluate(…)` directly, so the "no-op" is never
loaded **through the mutation mechanism**. It shows the candidate agrees with the oracle; it does not show
that `loadAltered` leaves a real file behaving identically. Those are different claims, and only the
second is a control for the mutation technique. A00-03 and A00-07 do have that control
(`loadAltered(LAYOUT, [])`, `loadAltered(RNG, [])`, each asserting `edits === 0 &&
sourceSha256 === originalSha256`); A00-06 does not.

The two surviving defects are therefore:

1. **Origin** — the ten variants are functions in `lib/plants.js`, not anchored edits of
   `lib/evaluator.js`, so the shipped evaluator is never exercised by A00-06's mutants.
2. **Control** — no zero-edit `loadAltered(EVALUATOR, [])` companion.

Both are what AD-D051 now authorizes Freebuff to replace. **R4 and P4 stay PARTIAL until that pin
arrives;** this review's verdict is unchanged, its reasoning is corrected.

---

# 7. R5 — candidate-to-production signed-zero output discrimination — **PASS**

Constructed cell: `p[BO] = −0`, all `p[HO+h] = −0`, zero inputs.

| Path | turn | `Object.is(−0)` | thrust |
|---|---|---|---|
| candidate `evaluate('B0-8', …)` | `0` | **true** | 0.5 |
| production `brainRun` | `0` | **true** | 0.5 |
| production `think` | `0` | **true** | 0.5 |
| production `forward` | `0` | **true** | 0.5 |

`absDiff(candidate, production) = 0`; `Math.abs(0 − (−0)) === 0` → **the tolerance comparator is blind**
while `Object.is` separates them. All three production paths are exercised, as AD-D048 requires.

**Zero-sign collapse** (`Math.tanh(turn) || 0`, one real edit): `absDiff = 0`, `Object.is` distinguishes
**true**, tolerance distinguishes **false** — the discriminator is real and it is the only one that works.

Persistence canonicalises `−0` as declared (`textHasMinusZero: false`) with every other parameter
`Object.is`-equal. **AD-D042 F08 is closed:** a `−0` **output** reaches the production comparison.

---

# 8. R6 — actual normal-runner failing-child regression — **PASS**

**R6a — the permanent regression, real child process:**

```json
{"mode":"regress-false-green","basis":"real child process","childExit":0,"signal":null,
 "gateIdentity":"A00-FALSE-GREEN","assertionInventory":["A00-FALSE-GREEN/planted"],
 "gateStatus":"FAIL","accepted":false,
 "reasons":["false-green: COG-A00-EXIT: step false-green logged 1 mismatches but exited 0"],
 "statusOk":true,"identityOk":true,"inventoryOk":true,"rejected":true}
```

**It does not recurse.** `false-green-child.js` contains **0** references to `run-a00.js`; the child
only writes a gate record and exits 0. A depth guard is present and exercised —
`A00_REGRESSION_DEPTH=1` → `refusing a recursive false-green regression`, exit 1. Gate identity and
assertion inventory are part of acceptance, not decoration.

**R6b — a real gate made to exit 0 with a failing record, through the normal runner.** I committed an
injection into `t_a00_05_reuse.js` in a scratch clone (replacing its final `finish(...)` call) and ran
the **unmodified** runner from that clean commit:

```
"overall": "FAIL",  "gates": 10,  "subcases": 207,
"acceptance": { "accepted": false,
  "reasons": [ "05_reuse: COG-A00-EXIT: step 05_reuse logged 1 mismatches but exited 0" ] }
```

The AD-D048 binding holds: the permanent regression exercises **real subprocess collection and
acceptance**, and it cannot launch itself.

**My own injection errors, retained.** Two earlier attempts were invalid and produced no measurement:
the first appended the injection *after* the file's `finish(...)` call, so the real gate record
overwrote it and the run was legitimately green; the second `git commit -a` left the change
uncommitted, so the runner refused with `not a clean commit (runKind prepublication, 1 dirty lines)`
and executed nothing. Neither was a defect in the candidate. The third attempt is the one quoted.

---

# 9. R7 — existing-packet checksum verification — **PASS, with one named limitation**

`lib/verify.js` + `tests/verify-evidence.js`: read-only, never repairs, never rewrites.

**The original publication, verified unmodified.** `f581348a` checked out clean; the committed packet
is `AI-COLLABORATION/evidence/cognition-a00-closure-002/results/` (33 files).

```
verify-evidence.js <packet>/results → exit 0
ok: true, declared 32, actual 32, changed 0, missing 0, unexpected 0,
lineEndingsNormalised 0, manifestProblems 0
```

On a copy of that packet:

| Probe | Construction | Result |
|---|---|---|
| **R7d** control | untouched | exit 0, `ok: true`, 32/32 |
| **R7a** changed artifact | `a00-03.json` `status` → `FAIL` | exit 1, `changed: ["a00-03.json"]`, manifest `03_layout: gate status differs from a00-03.json` |
| **R7b** missing file | delete `03_layout.stdout.log` | exit 1, `missing: [...]`, actual 31, manifest `… is not in the packet` |
| **R7c** unlisted file | add `a00-99-planted.json` | exit 1, `unexpected: [...]`, actual 33 |
| **R7f** subcase mismatch | `a00-06.json` `subcases + 1` | exit 1, `subcase count differs`, `207 vs 208` |
| **R7g** gate identity | `a00-02.json` `gate = "A00-99"` | exit 1, `gate identity differs from a00-02.json` |
| **R7e** line endings | rewrite `a00-04.json` with CRLF | exit 0, `changed: []`, **`lineEndingsNormalised: ["a00-04.json"]`** |

**The AD-D048 distinction is honoured.** A CRLF-normalised match is reported in its own field and is
**never** presented as unchanged raw bytes; `changed` stays empty only because the canonical text
matched, and the report says so explicitly. Raw-byte and canonical-text verification are separate
verdicts, both visible.

**Named limitation (L-1).** `verifyDirectory` returns `ok: true` when the **only** difference is a
line-ending normalisation. That is the intended reading of "a declared hash matches raw **or**
canonical", and the caller can see it — but a consumer reading only `ok` cannot distinguish a
byte-identical packet from a normalised one. A strict raw-byte mode (`{strict: true}` refusing any
`lineEndingsNormalised` entry) would close it in three lines. **Not a blocker:** no packet in this chain
is claimed byte-identical on the strength of `ok` alone, and every normalisation is named.

**L-2, operational only.** The verifier expects `PUBLISHED.sha256` **inside** the directory it is
given; the committed packet keeps it at `…/cognition-a00-closure-002/results/PUBLISHED.sha256`. Verifying
`…/cognition-a00-closure-002` therefore reports `missing PUBLISHED.sha256`, and the packet verifies when
pointed at `…/results`. Documented, not a defect.

---

# 10. R8 — ten-gate disposable execution and source provenance — **PASS**

**R8a — the real ten-gate run, clean commit:**

```
overall: PASS   runKind: commit   commit: 1bf9f90690c52acaaff231ed472aaa2c6a53e00c
execution: disposable-copy   gitPresent: false   files: 36
bytesFrom: git show 1bf9f906…:<path>
copyVerifiedBefore: true   copyVerifiedAfter: true
sourcesUnchanged: true     evidenceUnchanged: true
pinnedObjectIds: 36 recorded
gates: 10   subcases: 207   exit codes: 0,0,0,0,0,0,0,0,0,0
gate identities: A00-01 … A00-10
assertion inventory sizes: 5,7,7,4,2,4,10,10,4,10
receiptSha256: 772f985cd453fd94e8041ee13c7f12546907973b201ce67092662da4a91449b3
runtimeQualified: false (platform win32, glibc absent, acorn null)
```

This is the **complete** suite in a no-`.git` export of 36 committed source files — not one evaluator
call on three files. The AD-D042 residual is closed.

**R8b — where the computational reads come from.** AD-D048 asks specifically whether `recordStep`'s
`cwd: root` lets a gate read from the source checkout.

- `cwd: root` is still the checkout. `A00_EXEC_ROOT` is **exported but read by no gate**.
- `A00_SOURCE_ROOT` **is** read, by exactly one file: `t_a00_10_evidence.js`, which uses it to read the
  source checkout's provenance deliberately — a declared source-provenance read, not a computational one.
- The script **path** passed to `spawnSync` is inside the export, and Node resolves that script's own
  `require` chain relative to it.

Measured directly, gates executed from a no-`.git` export with `cwd` = the export:

| Probe | Result |
|---|---|
| `t_a00_03_layout.js` from the export | exit 0, `A00-03 PASS`, 24 subcases |
| `t_a00_07_rng.js` from the export | exit 0, `A00-07 PASS`, 35 subcases, `sharedFeedForwardComparisons: 9952` |
| **mutate the export's `layout.js` only** | gate **exit 1**, `A00-03 FAIL`, 8 failures |
| **mutate the source checkout's `layout.js` only** | gate **exit 0**, `A00-03 PASS` |

The last two are the discriminating pair: computational reads resolve **exclusively** from the export.
The checkout cannot influence a gate's computation; only the one declared provenance read touches it.

**R8c — source binding.** `SOURCES` = **36**, now including `lib/verify.js`, `tests/plant-source.js`,
`tests/verify-evidence.js`, `tests/fixtures/false-green-child.js`, `research/cognition-001/lib/dims.js`
and `research/cognition-001/lib/validate.js`. Every entry carries a pinned object id.

**AD-D048 binding 5 honoured:** the run reports `runKind: "commit"` on a clean-commit export whose
provenance is established from the verified checkout. That is correct; `prepublication` is not required
merely because the execution directory lacks `.git`.

---

# 11. Preservation P1–P8

| # | Evidence |
|---|---|
| **P1** | `evaluate` **and** `persist.build` refuse `0.25`, `0.5`, `−1e−12`, `1e−30`, `−0` with `COG-A00-FROZEN`; `A = 3` partial prefix refuses all four; zeroed `B1-Z` still identical to `B1-8` |
| **P2** | matched comparison with opposite truths refused; matched comparison diverging at row 2 refused by the full-sequence predicate; no-information control with opposite truths accepted and balanced; unbalanced `2/3` refused; `sequenceHash` distinguishes |
| **P3** | unregistered `contractId`, `allowedSensors 0.5`, `social 2/−1/"yes"/"no"`, `traceSpan −5/3601` all refused with their named codes |
| **P4** | **PARTIAL** — `plants.noop = (…) => evaluate(…)` compared against `oracles.run(…).brainRun`. **Original reading retained; AD-D052 correction appended.** The oracle is production `brainRun`, so the comparison is candidate-to-oracle and **valid** — it is not reference-versus-itself, and I withdraw that characterisation. The residual defect is the narrower one: `compareRun('noop')` does not load an unchanged source through `loadAltered`, so it does not demonstrate that the mutation mechanism itself is behaviour-preserving. A zero-edit `loadAltered(EVALUATOR, [])` control would. All ten variants still detected (9/9, 9/9, 9/9, 4, 1, 9, 1, 2, 2, 9) |
| **P5** | B0-8 2,208 decisions / 2,208 unique keys; B1-Z same; loci 138 / 202 (202 stored, 138 eligible) / 140 / 206 |
| **P6** | runner verdict from gate records (R6b); non-empty destination refused; `SOURCES` 36 |
| **P7** | `research/cognition-a00-001/results/` does not exist — 0 in-tree results |
| **P8** | 10 gates, 207 subcases, 0 failures, `overall: PASS` on the clean pin |

---

# 12. Classification ledger

The AD-D046 separation is kept, with five distinct quantities.

| Category | Count | Where |
|---|---|---|
| **unique implementation mutations** | **6** | 3 layout (A00-03), 2 randomness (A00-07), 1 zero-sign collapse (A00-01) — all `loadAltered` source edits |
| **private reimplementations** | **10** | `lib/plants.js` `VARIANTS`, used by A00-06 |
| **detections** | **16** | 6 mutations + 10 reimplementations, each firing its own predicate |
| **frame mismatches** | 48 (A00-06) + 3×5 (A00-03) + order-stability (A00-07) | frames, not defects |
| **ordinary rejection tests** | 12 integrity inputs (R1), 3 evaluator mask inputs (R1c), 6 development inputs (P3), 5 frozen weights (P1), 2 comparison shapes (P2) | input validation, **not** mutations |
| **runner faults** | 2 | `--regress-false-green` child; injected false-green gate (R6b) |
| **manifest-guard plants** | 3 | A00-10 false-green / lost artifact / unqualified substitution |

The delivery's "nine new executable mutations, nine detections" is **not** the number I can confirm.
Six source-level mutations are demonstrably executable against the shipped modules. The other ten
detections come from private reimplementations and must not be counted as implementation mutations.

---

# 13. Final F01–F06 disposition

| # | Finding | AD-D042 | **AD-D048** |
|---|---|---|---|
| **F01** | frozen block unenforced on the evaluation path | CLOSED | **CLOSED — preserved** |
| **F02** | comparison predicate conflated two valid relationships; row-0-only check | CLOSED | **CLOSED — preserved** |
| **F03** | development-record validation | PARTIAL | **CLOSED** — `captureIntegrity` refuses malformed types on build **and** load; the `null → 0` collapse is gone; the getter is read once; `activeHidden` at the record root is accepted by AD-D046 ruling |
| **F04** | fabricated / inverted / vacuous plants | PARTIAL | **PARTIAL** *(AD-D052: the numerical comparison is valid; the defect is the private copies and the missing zero-edit source-loaded control, not a self-comparison)* — F04c **closed** (A00-03 real layout edits + real no-op control); F04e **closed** (A00-07 real randomness edits + real no-op control); F04f **closed** (A00-01 zero-sign collapse is a real one-edit mutation). **F04d re-expressed, not closed:** the ten A00-06 arithmetic variants moved from a shadowing `altered()` into `lib/plants.js` and remain private reimplementations, and the no-op control is the reference itself |
| **F05** | one locus key drawn 138 times | CLOSED | **CLOSED — preserved** |
| **F06** | runner verdict, checksums, publish destination, source binding | PARTIAL | **CLOSED** — verdict from gate records on the normal runner; `--regress-false-green` is a real child; read-side verification with raw/canonical distinction; 36 bound sources |
| **F08** | no candidate-to-oracle `−0` **output** discriminator | PARTIAL | **CLOSED** — `−0` output reaches all three production paths and the zero-sign collapse is distinguished only by `Object.is` |
| **F09** | stale in-tree evidence | CLOSED | **CLOSED — preserved** |

**Final: F01, F02, F03, F05, F06, F08, F09 CLOSED. F04 PARTIAL** — the plant layer's arithmetic
variants and its no-op control.

---

# 14. Exact executed implementation identity

```
commit           1bf9f90690c52acaaff231ed472aaa2c6a53e00c
subject          cognition: match a declared hash on raw bytes or canonical text
branch           research/cognition-a00-closure-002
runKind          commit
worktree         clean, git status --porcelain = 0 lines
execution        disposable-copy, 36 files, gitPresent false
bytesFrom        git show 1bf9f906…:<path>
copy receipt     772f985cd453fd94e8041ee13c7f12546907973b201ce67092662da4a91449b3
runtime          Node v24.23.0, win32 x64, acorn null, glibc absent
runtimeQualified false
reasons          platform win32 is not linux; glibc identity absent; acorn null is not 8.19.0
```

**Not the delivery's runtime.** The packet reports Node 22.13.0; this review ran on Node 24.23.0.
Neither is qualified, and no qualified claim is made.

---

# 15. Publication verification

| | |
|---|---|
| branch on origin | `refs/heads/research/cognition-a00-closure-002` = `f581348a1ad9fe82b6783991f3dc8956a3dc8439` |
| ancestry | `f7ef9f6 → 1bf9f906 → f581348a`, both verified by `merge-base --is-ancestor` |
| implementation → publication | evidence and the closure report only; **zero** source or test changes between the two pins |
| published packet | `AI-COLLABORATION/evidence/cognition-a00-closure-002/results/`, 33 files, 32 listed |
| verified unmodified | **exit 0**, `ok: true`, 0 changed / 0 missing / 0 unexpected / 0 normalised / 0 manifest problems |

The committed packet verifies **without modification** — no republishing, no repair, no rewrite.

---

# 16. Remaining blockers

**One genuine blocker, in the plant layer; two informational items.**

| # | Item | Severity | Note |
|---|---|---|---|
| **B-1** | the ten A00-06 arithmetic/state variants are private reimplementations of the evaluator, and the `compareRun('noop')` pathway does not load an unchanged source through the mutation mechanism | **P2, blocking** | A00-06 demonstrates that perturbed copies differ from production `brainRun` — a valid comparison — but not that the shipped `evaluate()` is exercised through the plant mechanism. Correction, restatement and distinguishing probe in §6.2 and §6.3. No architecture change, no redesign: one file, ten edit lists, existing predicates unchanged |
| **L-1** | `verifyDirectory` reports `ok: true` when the only difference is line-ending normalisation | **P3, informational** | Intended and visible in `lineEndingsNormalised`; a strict raw-byte mode would close it in three lines. No packet here relies on `ok` alone |
| **L-2** | the verifier expects `PUBLISHED.sha256` inside the directory given; the packet keeps it at `…/results/` | **P3, operational** | Point the verifier at `…/results`. Documented so a later reviewer does not read `missing PUBLISHED.sha256` as packet damage |
| **N-1** | the reported subcase baseline moved 186 → **207** | **none** | Confirmed: 207 measured on a clean copy of the pin. The 186 baseline is historical evidence, not a required count (AD-D048 binding 1) |

**My own measurements in this review that were wrong first, retained:** the R3b f64-vs-f32 comparison
(§5), two invalid R6b injections (§8), and three malformed `loadAltered` anchors while re-deriving the
mutation table (§6.1). None was a defect in the candidate.

---

# 17. Recommendation

## **HOLD**

Everything the checklist names for execution, provenance, verification and preservation is in place:
R1, R2, R3, R5, R6, R7, R8 pass on the exact implementation pin; P1–P3 and P5–P8 hold; the publication
verifies unmodified; the ten-gate suite runs in a verified disposable export with computational reads
provably confined to it. **F04 is the single reason for HOLD.** The closure built the right instrument —
`loadAltered` — and used it for layout, randomness and zero-sign, but not for the arithmetic mutants that
carry most of the A00-06 detection claim, whose no-op control is the reference itself. That is a
one-file correction, not an architecture problem, and the distinguishing probe is stated.

**Windows remains cross-check only.** Qualified Linux x64 — Node v24.23.0, acorn 8.19.0, resolved
glibc — is the outstanding runtime, and `runtimeQualified: false` on every run here is the correct and
honest verdict for this host.

No implementation repair, R2, G0, training, Worker change, CI dispatch, qualification substitution,
production change or main write was made.

---

# 18. AD-D052 delta check — prepared, not yet executed

AD-D052 authorizes Freebuff under AD-D051 to replace the ten A00-06 evaluator variants with anchored
alterations of `lib/evaluator.js` through the existing `loadAltered` helper. This is the minimal
verification I will run on the relayed AD-D051 implementation pin. **Nothing here has been executed
against a new pin** — no pin has been relayed.

## 18.1 The seven checks

| # | Check | How it is measured | Pass condition |
|---|---|---|---|
| **D-1** | **actual source origin of each variant** | for each of the ten names, record the file the mutant was compiled from and its resolved absolute path | all ten compile from `research/cognition-a00-001/lib/evaluator.js`; none from `lib/plants.js` or any private copy |
| **D-2** | **exactly-once edits and source digests** | `loadAltered` returns `edits`, `editSha256[]`, `sourceSha256`, `originalSha256` | every variant has `edits >= 1`; `sourceSha256 !== originalSha256`; `editSha256.length === edits`; no anchor matched 0 or 2+ times (the helper throws) |
| **D-3** | **loaded zero-edit no-op** | `loadAltered(EVALUATOR, [])` run through the same acceptance path | `edits === 0`, `sourceSha256 === originalSha256`, 0 mismatches against production `brainRun`, **and it is not credited as a detection** |
| **D-4** | **same acceptance predicates, equivalent inputs** | compare the frame list, the `mismatches()` predicate, the kind `B0-8`, `A = 6`, the integrity mask and the `Object.is` pair test against `1bf9f906` | identical inputs and predicate; only the mutant construction changed |
| **D-5** | **intended defect detection** | per variant, the named predicate fires for its own named reason | ten detections, one per variant, each with the variant's own code |
| **D-6** | **no credit for unrelated errors** | check that a variant's detection is not a throw from loading, a missing anchor, a malformed edit, or a `COG-A00-PLANT` control failure | no detection counted from a loader error; the no-op earns nothing; a detection must carry the defect's own predicate code |
| **D-7** | **complete ten-gate preservation run** | clean-commit export of the new pin, full suite | `overall: PASS`, `gates: 10`, `subcases` **207** preserved, 0 failures, `runKind: commit`, `copyVerifiedBefore/After: true`, `sourcesUnchanged: true`, `evidenceUnchanged: true`, all closed findings still closed |

## 18.2 Preconditions already fixed by this review

- The **frame list and predicate are the reference**: 9 frames, `Object.is` on both outputs, production
  `brainRun` as the oracle. D-4 needs no re-derivation; the closure must not change them.
- The **expected detection counts are the `1bf9f906` measurement**, not new ones:
  `scale 9, bias 9, order 9, disabledLeak 4, inactiveLeak 1, clearAll 9, retainInactive 1,
  resurrect 2, doubleScale 2, alias 9`. A replacement that detects a *different* number of frames on
  the same inputs is a behaviour change and must be reported as such, not accepted.
- **What may legitimately move:** the frame counts if a source-anchored edit cannot reproduce a
  private variant's exact perturbation. If so, the closure must say which variant changed and why,
  and the detection claim is restated rather than inherited.
- The classification ledger in §12 changes: **unique implementation mutations** should rise from 6 to
  16 and **private reimplementations** should fall from 10 to 0. If either does not, the replacement
  is incomplete.

## 18.3 What stays open until the AD-D051 pin arrives

- **R4** — PARTIAL, corrected reasoning in §6.3, unchanged verdict.
- **P4** — PARTIAL, restated in §11.
- **F04** — PARTIAL.

Every other verdict in this review is final and unaffected.

No repair, training, R2, G0, CI dispatch, qualified-runtime substitution, production change or main
write is made by this delta check.

---

# Appendix — artifacts

| File | What |
|---|---|
| `AD048-FINAL-REGRESSION.md` | this review |
| `ad048-probes.json` | raw direct-probe results (R1–R5, P1–P5, P7) |
| `ad048-probes.log` | direct-probe console output + the `loadAltered` re-derivation of the mutation table |
| `ad048-repro.log` | raw subprocess output (R0 baseline, R6, R7, R8, production `−0`) |
| `probes/ad048-probes.js` | probe source; run with cwd = the implementation pin |
| `probes/repro-ad048.sh` | `NODE_EXE=<node> sh repro-ad048.sh <pin> <scratch-base>` |
