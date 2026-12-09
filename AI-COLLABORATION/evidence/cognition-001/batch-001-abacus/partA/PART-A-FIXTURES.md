# BATCH-001-ABACUS / PART A — independent discriminating fixtures

**Pin:** `38e1ac2c78b87981cbcb6fb03f99d1d87c00781e` (frozen). **Runtime:** Node `v24.23.0`, win32 x64 — cross-check only.
**Files:** `fixtures.js` (independently authored, none copied from `tests-r1a.js`), `fixtures-results.json` (machine record), `run.log` (full output).
**Nothing repaired.**

**47 fixtures; 28 detect a defect.** "Detects" means the fixture's assertion fails on the current implementation — the defect is reproduced. Each row records expected, actual, the exact rejection reason (or its absence) and the defect it targets.

---

## D-1 — counter upper bound

`validate.js` declares `RANGES.counter = [0, Number.MAX_SAFE_INTEGER]`.

| id | fixture | expected | actual | detects |
| --- | --- | --- | --- | --- |
| D1-a | `MAX_SAFE_INTEGER − 1` accepted | accept | accept | no |
| D1-b | `MAX_SAFE_INTEGER` accepted | accept | accept | no |
| **D1-c** | `MAX_SAFE_INTEGER + 1` rejected | throw | **accepted** | **yes** |
| **D1-d** | `2**53` rejected | throw | **accepted** | **yes** |
| **D1-e** | `1e21` rejected | throw | **accepted** | **yes** |
| **D1-f** | `checkCounter(MSI+1)` rejected | throw | **accepted** | **yes** |
| **D1-g** | increment from `MAX_SAFE_INTEGER` stays safe | safe | **`t = 9007199254740992`, `Number.isSafeInteger` false** | **yes** |
| **D1-h** | declared range equals enforced range | match | **declared `9007199254740991`, enforced max ≥ `1.152921504606847e18`** | **yes** |

**Exact reason:** none — no error is thrown. `checkCounter` tests finiteness, integrality and `v < 0` only. The upper bound is declared and never consulted; the enforced maximum is bounded only by float64 integrality.

---

## D-2 — missing and null counters

| id | fixture | expected | actual | detects |
| --- | --- | --- | --- | --- |
| **D2-a** | missing `t` rejected | throw | **accepted** | **yes** |
| **D2-b** | `t: undefined` rejected | throw | **accepted** | **yes** |
| D2-c | `t: null` rejected (control) | throw | `COG-STATE: B1 state.t is not a finite number` | no |
| **D2-d** | missing counter not defaulted | no default | **`state.t = 1` after one step, i.e. defaulted to 0 first** | **yes** |
| **D2-e** | deserialized record keeps it absent or rejects | reject or absent | **coerced to 0** | **yes** |

**Exact reason:** `checkState` uses `state.t === undefined ? 0 : state.t`. D2-c proves the inconsistency: `null` is rejected, `undefined` is not.

---

## D-3 — recurrent state at load

| id | fixture | expected | actual | detects |
| --- | --- | --- | --- | --- |
| **D3-a** | `state` deleted → rejected at load | throw | **accepted, `state: null`** | **yes** |
| **D3-b** | `state: null` → rejected at load | throw | **accepted** | **yes** |
| D3-c | `state.h` truncated → rejected at load | throw | `COG-STATE: B1 state.h has 7 values, expected 8` | no (rejected, but as a state error) |
| **D3-d** | loaded B1 without state is usable | usable | **`COG-STATE: B1 needs a state object`** | **yes** |
| D3-e | `NaN` state → a serialization error | `COG-SERIAL` | deferred to `COG-STATE` | no (classified differently) |

D3-a/D3-b/D3-d are one defect seen three ways: a B1 record with no recurrent state **loads successfully and only fails at evaluation**. D3-c is correctly rejected but by the wrong layer.

---

## D-4 — contradictory precision and signed-zero declarations

| id | fixture | expected | actual | detects |
| --- | --- | --- | --- | --- |
| **D4-a** | record claiming `signedZero: true` rejected | throw | **accepted** | **yes** |
| D4-b | record claiming `signedZero: false` accepted (control) | accept | accept | no |
| **D4-c** | record claiming `precision: "float64"` rejected | throw | **accepted** | **yes** |
| **D4-d** | signed-zero policy enforced | enforced | **declared `false`, never checked** | **yes** |
| **D4-e** | `-0` in params round-trips | accept | **canonicalised to `+0`** | **yes (by design, declared)** |

D4-e is the honest case: the canonicalisation is correct and `REPORT-R1A` §11.5 declares it. It is listed as detecting because a record cannot be byte-identical after a round trip — which the report says. The defect is D4-a/D4-c: a record that **contradicts** the declared policy loads without complaint.

---

## D-8 (new) — unsupported architecture identifiers via the prototype chain

`KINDS` is a plain object and membership is tested with `in`, which walks the prototype chain.

| id | fixture | expected | actual | detects |
| --- | --- | --- | --- | --- |
| **ARCH-toString** | kind `"toString"` rejected as unsupported | `COG-ARCH` | **accepted past the identifier check; fails later with `COG-SERIAL: params holds 138 weights, expected function toString()…`** | **yes** |
| **ARCH-constructor** | same | `COG-ARCH` | same shape, `function Object()…` | **yes** |
| **ARCH-__proto__** | same | `COG-ARCH` | same shape, `[object Object]` | **yes** |
| **ARCH-valueOf** | same | `COG-ARCH` | same shape | **yes** |
| **ARCH-hasOwnProperty** | same | `COG-ARCH` | same shape | **yes** |
| ARCH-serialize-toString | `serialize({kind:'toString'})` rejected | throw | `COG-DIM: toString needs function toString()…` | no (rejected, wrong reason) |
| ARCH-proto-of-KINDS | `KINDS` has only own keys | own-only | `B0,B1` | no |
| **ARCH-inherited-resolves** | inherited name does not resolve | no-resolve | **resolves to a function** | **yes** |

**Exact reason:** `rec.kind in KINDS` (deserialize line 133) and `kind in KINDS` (serialize line 104) are true for every `Object.prototype` name. The load does not accept a usable record — the length check catches it — so **this is not a data-integrity break**, but the rejection reason is wrong and the guard is not a whitelist. A record with an unsupported architecture identifier should be refused *as such*. Recommended fix for R2 (not implemented): `Object.prototype.hasOwnProperty.call(KINDS, kind)` or `Object.create(null)` for `KINDS`.

---

## Provenance — LF versus CRLF, and Git object versus working-tree blob

| id | fixture | expected | actual | note |
| --- | --- | --- | --- | --- |
| PROV-a | LF and CRLF forms identical after canonicalisation | identical | **identical** | |
| PROV-b | raw fingerprints differ between forms | differ | **differ** | checkout-dependent, as designed |
| PROV-c | canonical fingerprint equals the pinned constant | pinned | **pinned** | `8e6a5350…` |
| PROV-d | CRLF raw fingerprint equals what R1 recorded | recorded | **recorded** | `d728c1ac…` |
| PROV-e | Git object identity of `sim.js` equals the pinned blob | match | **match** | `01fd4203…` |
| PROV-f | `provenance.audit()`'s blob id is a Git object identity | match | **match** | computed over the same bytes |
| PROV-g | a CRLF working tree yields a different blob id | differ | **differ** | this is what the report's table records |

**Resolution of D-6:** on an LF checkout, `provenance.audit()`'s blob id **is** the Git object identity. The report's table records the CRLF working-tree blob, which is a different value for the same commit. The code is right; the report's column is a working-tree hash presented beside Git identities without saying so.

---

## Numerical discrimination by output equivalence

Five independent alterations of the pinned `brainRun` text, each compared against the pinned evaluator on 200 random genomes and inputs:

| alteration | detected in | note |
| --- | --- | --- |
| output 1 scaled by `0.999999` | **200/200** | |
| hidden `tanh(x)` → `tanh(x + 1e-12)` | **198/200** | 2 cases insensitive — a probe must use enough cases |
| accumulation order reversed (`i = 13 → 0`) | **94/200** | **53% sensitivity** — order matters but often does not change the double result |
| output bias `w[NW-2]` dropped | **200/200** | |
| inactive slots not cleared | **0/200 — UNDETECTED** | see below |
| unaltered copy (control) | **0/200 — no false positive** | |

**Two findings for the discrimination control:**

1. **Sensitivity is alteration-dependent.** A reordering defect is caught in only 94 of 200 cases. Any claim that "output equivalence proves the copy is exact" must state the case count and the alteration classes exercised; 200 cases is adequate for a scale or bias change and marginal for an ordering change.
2. **"Inactive slots not cleared" is not detectable by output equivalence, and cannot be.** When `nh < NH`, slots above `nh` are never written and never read by the output sum with a nonzero weight *from the current step's computation* — but the product's `brainRun` clears them precisely because `_bh` is module scratch that persists between calls. My probe used a fresh `_bh` per evaluator instance, so the difference cannot appear. **This is a limitation of the fixture, not a defect in the product**: detecting it requires reusing one instance across calls with a preceding call at a larger `nh`. Recorded as an open item for the R2 oracle design.

---

## F-5 — the accepted contract (inactive mask entries are inert, not rejected)

Per the AD-D017 clarification, this tests the contract rather than requiring rejection.

| id | fixture | expected | actual |
| --- | --- | --- | --- |
| F5-a | inactive mask entry `0` and `1` give identical output at `nh = 4` | identical | **identical** |
| F5-b | an inactive mask entry is accepted at load | accept | **accept** |
| F5-c | an out-of-range mask value is rejected even when inactive | throw | `COG-RANGE: mask value 6 is outside 0..1 (2)` |

**Contract confirmed as designed.** F-5 is closed: the eight-slot representation with valid inert inactive entries is correct, and malformed inactive entries are still refused.

---

## Summary of defects reproduced

| defect | fixtures detecting | status |
| --- | --- | --- |
| **D-1** counter upper bound unenforced | D1-c, D1-d, D1-e, D1-f, D1-g, D1-h | reproduced |
| **D-2** missing counter coerced | D2-a, D2-b, D2-d, D2-e | reproduced |
| **D-3** B1 record loads without recurrent state | D3-a, D3-b, D3-d | reproduced |
| **D-4** contradictory declarations accepted | D4-a, D4-c, D4-d | reproduced |
| **D-8** architecture identifier resolved through the prototype chain | 5 fixtures + root cause | **new, reproduced** |
| **D-6** report's blob column | resolved: code correct, report ambiguous | **closed** |
| **F-5** inactive mask rejection | contract confirmed | **closed** |

Three fixtures were refined during authoring (recorded as a deviation, not hidden): my first architecture probe adjusted `dims.NW` to a non-numeric value and the length check fired before the identifier check, which hid the prototype issue rather than exposing it. The corrected fixture supplies a well-formed record so that the identifier check is the only thing standing between the record and acceptance, and it shows the guard is `in`-based rather than a whitelist.
