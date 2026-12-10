# A00 MINIMUM REGRESSION CHECKLIST — AD-D039

Derived **only** from the probes already executed in the AD-D036 audit
(`probes/a00-probes.js`, `probes/a00-plant-substitution.js`, `probes/repro-f06.sh`, and the
independent fixtures of `5ce944de`). **No new broad sweep.** Each row names the exact probe, the
command, the expected observation for a correct correction, and what a failure means.

Two rules for whoever runs this:

1. **Every check is a direct subprocess run in a fresh scratch copy of the correction pin.** Nothing
   is taken from the correction's own report, its own suite's verdict, or its own runner's summary.
2. **A check passes only when the *defective* input is rejected AND the *correct* input is accepted.**
   A check that only shows the good case passing proves nothing; that is the failure mode this
   checklist exists to catch.

Run order matters: block A first (a correction that does not close A does not need the rest run).

---

## A. The six corrections (blocking)

| # | Finding | Probe | Command | Correct result | Fail means |
|---|---|---|---|---|---|
| **A-1** | F01 — B1-Z frozen block on the evaluation path | `a00-probes.js` §F01 | `node a00-probes.js` | `evaluate('B1-Z', p, …)` with `rec[0][1] = 0.25` and **nonzero retained activation** throws `COG-A00-FROZEN`; the zeroed control still evaluates | the evaluation path is still unguarded — **blocking** |
| **A-2** | F01c — no test evaluates B1-Z | grep | `grep -rn "B1-Z" tests/ \| grep -c evaluate` | ≥ 1 test calls `evaluate` on B1-Z with a nonzero frozen weight **and** nonzero retained activation | still persistence-only; A-1 is untested |
| **A-3** | F04a — inverted `source-only leak` plant | `a00-plant-substitution.js` | `node a00-plant-substitution.js` | with the **defective** evaluator (`leaky`) the plant body **throws**; with the correct evaluator it does **not** | plant is still inverted — passes iff the implementation is wrong |
| **A-4** | F04a — inverted `double scaling` plant | same | same | with the **defective** evaluator (`doubleScale`) the plant body **throws**; with the correct one it does not | still anti-discriminating |
| **A-5** | F04b — fabricated `excessive clear` / `restore snapshot` | same | same | each substitutes a real defective evaluator (`globalClear`, `restoreSnapshot`) and throws against it | still compares literals; cannot fail |
| **A-6** | F06a — runner verdict from the exit code alone | `repro-f06.sh` block 1 | `NODE_EXE=… sh repro-f06.sh <pin> <scratch>` | runner exit **≠ 0** and `"overall": "FAIL"` when a gate record reads `status: "FAIL", failures: 1` with exit 0 | `checkStep` still not wired in — **blocking** |
| **A-7** | F06b — `PUBLISHED.sha256` never verified | `repro-f06.sh` block 3 | same | tampering `a00-03.json` and deleting `03_layout.stdout.log` is **detected and refused** (or the publish aborts) | still written-and-never-read |
| **A-8** | F06c — reused publish destination | `repro-f06.sh` block 4 | same | a non-empty destination is **refused or emptied**; `a00-11-fake.json` does **not** appear in `PUBLISHED.sha256` | contamination still possible |
| **A-9** | F06d — incomplete source binding | `repro-f06.sh` block 5 | same | `SOURCES` includes `tests/run-a00.js`, `tests/lib.js` and every `tests/t_a00_*.js`; a modified test file is recorded | the pass/fail code is still outside the binding — **blocking** |
| **A-10** | F02b — row-0-only paired comparison | `a00-probes.js` §F02 | `node a00-probes.js` | `assertPaired` on two sequences differing at row 2 **rejects**; `sequenceHash(seqA) !== sequenceHash(seqB)` is still `true` | sequences are still compared at row 0 or hashed by identity |

## B. The two relationships kept distinct (blocking on A00-04 semantics)

| # | Check | Probe | Correct result |
|---|---|---|---|
| **B-1** | Matched architecture comparison — identical prescribed scenario | `a00-probes.js` §F02 | identical observations with **opposite** truths is **refused** (this relationship stays invalid) |
| **B-2** | Intentional no-information episode — marked | new subcase required by the correction | identical observations with **opposite** truths is **accepted** when the episode is flagged as intentional no-information, and refused when it is not |
| **B-3** | Row A of the terminology table still enforced | — | a matched scenario with opposite truths and no flag never passes silently |

A correction that makes B-2 pass by weakening A is a regression: run B-1 immediately after B-2.

## C. Independent fixtures that must not move (regression, non-blocking)

Every one of these passed at `bfbb650`; a correction that changes any of them has broken something.

| # | Fixture | Expected |
|---|---|---|
| C-1 | Layout H=6 / 8 / 12 | `F = 104 / 138 / 206`; `BH`, `HO`, `BO`, `BO2`, `REC`, rec `H²` |
| C-2 | Last-node basis R6 / B1-8 / F12 | `tanh(tanh(0.9)) = 0.614610880037512` exact |
| C-3 | Output bias | turn `tanh(0.7) = 0.6043677771171636`, thrust `logistic(0.3) = 0.574442516811659` |
| C-4 | Terminal counter | `MAX_SAFE` refused as start; `MAX_SAFE+1`, `MAX_SAFE+2`, `−1`, `1.5` refused; `0` accepted; step from `MAX_SAFE−1` lands on `MAX_SAFE` |
| C-5 | State ownership | caller state unmodified; two calls distinct arrays, equal values |
| C-6 | Continuation | 64 steps original-vs-restored exact; widths 3→6→4→8 exact |
| C-7 | Injury arithmetic | `0.2941296281990527` then `0.12935093566858982`; double-scaled alternative differs by `6.356e−2` |
| C-8 | Injury semantics | no source leak (`0.17323515783466012` ≠ `0.6043677771171636`); no excessive clear (`−0.2107083942017454` survives); release quiet (`h[0] = 0`); no growth resurrection at `A = 3 → 6` |
| C-9 | Locus counts | B0-8 138, B1-Z 202 loci / 138 draws, R6 140, F12 206 |
| C-10 | 6,000 comparisons | 8 cells × 250 × 3, all exact, `maxDiff: 0` |
| C-11 | Suite reproducibility | two runs, fresh directories, all result files identical after timestamp strip |

## D. Evidence-hygiene checks (must pass before the correction's own packet is read)

| # | Check | Correct result |
|---|---|---|
| D-1 | Committed subcase counts match a fresh run at the correction pin | no 14-vs-15 style drift in any `a00-0N.json` |
| D-2 | Per-oracle digest convention declared | the digest column names its line-ending/canonicalisation convention, and `pinnedObjectId` names what it binds (worktree object vs commit blob) |
| D-3 | Prior packets untouched | `5ccb6b98`, `f8169068`, `c0dad116`, `4b5172eb`, `6fbc582a`, `5de2b170`, `c12166c8`, `5ce944de`, `bfbb650` all still resolve to the same SHAs |
| D-4 | Correction branch contains no implementation outside its scope | diff against `bfbb650` touches only the files the correction names; zero production paths |

## E. Explicitly out of scope for this checklist

- **No new broad probe sweep.** Only the probes listed above, re-run.
- **No plant inventory re-classification.** The remaining 14 fabricated plants (§5) are *named* in the
  audit and are **not** required to be fixed by AD-D039; if the correction changes them, re-run
  `a00-plant-substitution.js` and record it.
- **No qualified-runtime claim.** Windows remains cross-check; the Linux run stays owed.
- **No CI dispatch, no R2, no G0, no training, no production change, no main write.**
- **No polling.** This checklist is executed when an explicit correction pin is relayed.

---

## Minimum pass condition

**A-1 … A-10 and B-1 … B-3 all pass, and C-1 … C-11 and D-1 … D-4 are unchanged.** Anything less is
an incomplete correction; anything that changes C or D is a regression and is reported as one.
