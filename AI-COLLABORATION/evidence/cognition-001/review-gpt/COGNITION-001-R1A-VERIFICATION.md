# COGNITION-001 R1a — independent verification packet (GPT, acting auditor)

**Directive:** AD-D012 / AD-D014
**Implementation pin:** `0a67d059a9e9e19a478b144c160c9cdda867f813`
**Documentation-inclusive frozen pin (reviewed):** `38e1ac2c78b87981cbcb6fb03f99d1d87c00781e`
**Runtime:** Node `v24.23.0`, win32 x64 — **cross-check only, not qualified**
**Reviewer worktree:** `C:/Users/Brendan/AppData/Local/Temp/cog-r1a` (detached at `38e1ac2`)

The two pins differ by **46 added lines in two documentation files only** (`AI-COLLABORATION/evidence/cognition-001/R1A-COGNITION-REVISION.md`, `research/cognition-001/REPORT-R1A.md`), confirmed by `git diff --stat`. Every substantive check below was run against the frozen `38e1ac2`; the implementation pin `0a67d05` carries the identical code.

Nothing was repaired. No sweep, no new seeds, no R2, no main write.

---

## 1. Original evidence unchanged; no production modification

| check | result |
| --- | --- |
| `sim.js`, `closeup.js`, `persons.js`, `speech.js`, `game.js`, `index.html`, `society.js`, `mind.js` at `e3e3c0e` vs `38e1ac2` | **byte-identical, all eight** |
| Changed paths outside `research/cognition-001/` and `AI-COLLABORATION/` | **0** |
| Product tree hash, `e3e3c0e` vs `38e1ac2` | `aca28e0f…` vs `d568790c…` — **differ, because the evidence folder changed**, not the product |
| R1's 18 files | **13 unchanged**, 5 modified (`brain-b0.js`, `brain-b1.js`, `experiment.js`, `genome.js`, `run.sh`) |
| The 13 original control groups | **retained and still pass** (13/13) |

**Note on the "original R1 evidence unchanged" requirement:** R1's own numeric results are *not* unchanged in R1a, and this is by design — see §11. R1's **evidence files** (`results/experiment.log`, `tests.log`, `compare.log`) are untouched; R1a writes new `*-r1a` files beside them.

---

## 2. Injury boundary — the retained-output fix

**The F-1 defect is genuinely fixed, and the fix is in the right place.**

Fixture: `initB1(21)`, node 4 reads all (`w[NW+4*8+j]=2`), all read node 4 (`w[NW+h*8+4]=3`); `inp[7]=1, inp[0]=0.4`; prior state with `h[4]=0.9`; mask `[4]`.

| evaluator | masked, prior state | masked, zeroed state | verdict |
| --- | --- | --- | --- |
| **R1a B1** | `[-0.278423, 0.741672]` | `[-0.278423, 0.741672]` | **equal — leak suppressed** |
| **R1 (`brain-b1-r1`)** | `[-0.856648, 0.946431]` | `[-0.278423, 0.741672]` | **differs — leak reproduced** |

The mechanism is `retained()`: a source node contributes `0` when `j >= nh` or `mask[j] === 0`, and `prev[j]` otherwise. Healthy historical state stays effective — the control's `effects already in healthy nodes are preserved` subcase passes, and I confirmed independently that a healthy node's retained value still changes the output. **Priority 2: satisfied.**

**The plant fails for its intended reason.** The R1 evaluator is included as a module (`brain-b1-r1.js`) and the subcase asserts the *leak* reproduces (`assert.ok(diff(leaky.outputs, ref.outputs))`). It therefore fails because the leak is present, not because of a signature or import error. I verified the two evaluators differ only in the retained-read path: `ops` 420 (R1a) vs 428 (R1, the double-charge).

---

## 3. Partial impairment, transitions and recovery

| check | result |
| --- | --- |
| stored value is attenuated once, at production | **confirmed** — `retained()` returns `prev[j]` unchanged; node 3 stored `0.483886` after three steps at `m = 0.5` and `retained()` returned the same `0.483886` |
| no double scaling across successive evaluations | **confirmed** — no rescale on read |
| transition partial → disabled | **confirmed** — `mask[j] === 0` cuts the retained contribution to 0 |
| transition disabled → partial → intact | **confirmed** — the mask is per-evaluation and not stored |
| recovery restores the never-damaged trajectory | **no, and correctly not claimed** — after recovery the state is `[-0.754226, 0.806449]` against `[-0.792874, 0.818002]` for a never-damaged run at the same step. `REPORT-R1A` §11.4 states this explicitly ("does not restore the already scaled retained value"). **Not a defect.** |

---

## 4. Inactive developmental slots

| case | result |
| --- | --- |
| nonzero history in an inactive slot, `nh = 4` | **inert** — cannot influence the evaluation |
| `NaN` in an inactive slot | **rejected** (`COG-STATE`), not scrubbed |
| out-of-range value (`5`) in an inactive slot | **rejected** (`COG-STATE`) |

The rule is "inert but validated": a malformed history is refused even where it could never be read. This matches the `validate.js` header and is the stricter of the two defensible readings.

---

## 5. Non-finite state and invalid counters — **two defects**

| case | result |
| --- | --- |
| `NaN`, `Infinity`, out-of-range hidden value | **rejected** |
| negative, fractional, non-numeric counter | **rejected** |
| `t: null` | **rejected** |
| **missing `t`** | **ACCEPTED** — `state.t === undefined ? 0 : state.t`; next `t = 1` |
| **counter above `MAX_SAFE_INTEGER`** | **ACCEPTED** — see **D-1** |

### D-1 — `checkCounter` declares a range it does not enforce

`validate.js` publishes `RANGES.counter = [0, Number.MAX_SAFE_INTEGER]` and is documented as enforcing "an explicit, architecture-specific range". `checkCounter` tests finiteness, integrality and `v < 0` — **it never checks the upper bound**. Measured:

| input | verdict |
| --- | --- |
| `9007199254740991` (`MAX_SAFE_INTEGER`) | accepted |
| `9007199254740992` (unsafe) | **accepted** |
| `1e21` | **accepted** |
| `Infinity` | rejected (by finiteness only) |

Consequence: `B1.evaluate(…, t = MAX_SAFE_INTEGER)` returns `state.t = 9007199254740992`, which `Number.isSafeInteger` reports as **false**. The counter silently leaves the safe-integer range at the first increment and every subsequent increment is a no-op or a rounded step, so step counting becomes unreliable exactly where a long-running lineage would reach. The declared range is decorative.

### D-2 — a missing counter is silently defaulted

`checkState` treats an absent `t` as `0`. The evaluator's own comment says the state "is validated before use … nothing is coerced", and the module header says "Nothing is clamped and nothing is coerced". A missing counter **is** coerced, to zero. For a fresh individual this is harmless; for a deserialized record it means a lost step counter is indistinguishable from step 0 and passes silently. `t: null` is rejected, so the treatment is also inconsistent between two kinds of absence.

---

## 6. Fingerprints — raw, canonical and pinned Git blob identities

All three evaluators, recomputed independently at the frozen pin:

| file | function | raw (working tree, LF here) | canonical | pinned Git blob (from `git rev-parse 38e1ac2:file`) | working-tree blob id | match |
| --- | --- | --- | --- | --- | --- | --- |
| `sim.js` | `brainRun` | `8e6a5350…` | `8e6a5350…` | `01fd42039dff…` | `01fd42039dff…` | **yes** |
| `closeup.js` | `think` | `f0e94cf5…` | `f0e94cf5…` | `52cda250c68a…` | `52cda250c68a…` | **yes** |
| `persons.js` | `forward` | `44acea0d…` | `44acea0d…` | `204162e2f087…` | `204162e2f087…` | **yes** |

CRLF working-tree bytes give the raw values the report records (`d728c1ac…`, `a402841b…`, `eac27997…`); the canonical values are identical under either checkout. The Git blob identities are computed by hashing the working-tree bytes with a `blob <len>\0` prefix, and they **match the pinned objects** — so on this host the working tree is byte-identical to the committed blobs.

**Caveat on the report's blob column.** `REPORT-R1A` §… tabulates blob ids `4dea3283…`, `a42dce45…`, `731998b3…`. Those are **not** the pinned object ids (`01fd4203…`, `52cda250…`, `204162e2…`). They are consistent with hashing a CRLF working-tree file. The report's column is therefore a *working-tree* blob id, not a Git object identity, and is not comparable with `git rev-parse`. The four kinds are correctly distinguished in the code (`provenance.js` records raw, canonical, blob and execution fingerprints separately), but the report's table does not label which blob it means.

**Which one the tests assert:** the canonical fingerprint only, against a pinned constant, for all three. Raw and execution fingerprints are recorded beside it and not asserted — correct, since the raw one depends on checkout.

---

## 7. Provenance rejection and numerical discrimination

| check | result |
| --- | --- |
| a tampered `brainRun` text is rejected by the pinned fingerprint | **yes** — `acceptsTampered` returns `false` |
| two different sources have different fingerprints | **yes** |
| the canonical fingerprint is asserted for all three functions against pinned constants | **yes** |

**Numerical discrimination, executed as directed.** I built a deliberately altered evaluator — the real `brainRun` text with `* 0.999999` on output 1 — and compared it against the pinned text on 200 random genomes and inputs:

| check | result |
| --- | --- |
| altered text differs from original | **yes** |
| `fingerprintsDiffer` | **true** |
| exact output matches | **0 / 200**, largest difference `1.0e-6` |
| the R1a equivalence check (C1.1, B0 vs the altered evaluator) would fail | **200 / 200 cases** |

So the discrimination control does reject a numerically altered evaluator, and it does so for a numerical reason. The supplied subcase itself compares **hashes** rather than outputs; the output-level rejection is demonstrated here, independently, and passes.

---

## 8. Serialization, signed zero, architecture identity, continuation

| check | result |
| --- | --- |
| B0 round-trips as B0; B1 round-trips with state and mask | **pass** |
| continuation step-for-step identical after round trip | **pass** |
| unknown architecture rejected; wrong version, missing/wrong dimension, NW mismatch rejected | **pass** |
| malformed params (string, `NaN`, `null`, short) rejected | **pass** |
| mask wrong length / value above 1 rejected | **pass** |
| `nh = 0` and `nh = 9` rejected on load | **pass** |
| **B1 record with `state` deleted or `null`** | **ACCEPTED — see D-3** |
| signed zero: `-0` in params becomes `+0` after round trip | confirmed, and **declared** |
| a record whose `signedZero` field says `true` while the code cannot preserve it | **accepted without check** |
| evaluation with a `-0` genome vs its round-tripped `+0` twin | **outputs identical** |

### D-3 — B1 deserialization accepts a record with no recurrent state

`G.deserialize` accepts a `B1` record whose `state` is absent or `null` and returns `state: null`. The evaluator then refuses it (`COG-STATE: B1 needs a state object`), so no wrong numbers are produced — but a **damaged or truncated record loads successfully** and only fails later, at evaluation, away from the load site. For an architecture whose defining property is carried state, the load should reject it. Note also that `deserialize` does not apply `checkState` at load for a record that *does* carry state — the state is checked by the evaluator, not by the loader, so a `NaN` state in a record is reported as `COG-STATE` rather than as a serialization error.

### D-4 — the signed-zero declaration is informational, not enforced

`genome.js` exports `SIGNED_ZERO.preserved = false` with a correct explanation, and `serialize` writes that flag into every record. `deserialize` **ignores the field entirely**: a record claiming `signedZero: true` loads without complaint. The numerical behaviour is sound (outputs are unchanged by the flip, and I confirmed `-0` becomes `+0` harmlessly), and `REPORT-R1A` §11.5 describes it honestly as numerical canonicalization rather than bitwise identity. **The declaration is informational and is explicitly identified as such — that requirement is met.** The residual defect is only that a contradicting record is not rejected.

---

## 9. Shared-genome individual isolation

| check | result |
| --- | --- |
| one genome shared by two individuals, one lesioned mid-run, the other intact | **pass** |
| the untreated individual's outputs match a control run exactly, step for step | **pass** |
| the untreated individual's final state matches the control state | **pass** |
| the lesioned individual actually differs (the test can tell) | **pass** |
| the shared genome is byte-for-byte unchanged | **pass** |

This is a genuine improvement on R1's `C2.4`, which compared a clone against itself. Two individuals now share one genome and diverge only through per-individual masks and per-individual state. **F-3: addressed.**

---

## 10. Retained controls, 70 subcases, 21 plants

| claim | verified |
| --- | --- |
| 13 original control groups retained and passing | **yes, 13/13** |
| 6 new groups | **yes** |
| 70 new subcases | **yes** — 9 + 14 + 10 + 27 + 5 + 5 = **70** |
| 21 planted rejections | **yes, 21 recorded** — 1 injury, 1 provenance, 19 serialization |

**Plants fail for their intended reasons — with one qualification.**

- **Injury plant (1):** fails because the leak reproduces. Verified directly (§2).
- **Provenance plant (1):** fails because the tampered text's fingerprint differs from the pinned constant. Verified.
- **Serialization plants (19):** each is a distinct malformed record asserted to throw `COG-(SERIAL|ARCH|STATE|DIM|RANGE|NUM)`. Each throws for a *different* reason and each is a real defect case, not a duplicate. Verified by reading the 19 cases and by re-running the suite.

The qualification: the accounting group's own assertions are weak — `rejections.length >= 20`, "some rejection starts with `injury:`", "some starts with `provenance:`", and "at least 18 serialization rejections". Those would pass even if the wrong 21 rejections were recorded. The count is accurate; the guard on the count is not tight.

**Suite portability defect — D-5.** The suite **fails on a normal LF checkout** (`AssertionError: 'LF' !== 'CRLF'` at the raw-fingerprint subcase) and passes only with CRLF working-tree bytes. I confirmed this by running it twice: in the LF worktree it aborts at `R1A-03`; in a scratch copy with CRLF-converted product files it passes all six groups. A test that asserts a checkout representation is not portable across clones, and it means the suite's result depends on how the reviewer happened to check the code out.

---

## 11. Original numerical results reproduced

| cell | R1 (committed) | R1a re-run | verdict |
| --- | --- | --- | --- |
| B0 food / danger / memory, held-out | 8.375 / 1.000 / 1.500 | **8.375 / 1.000 / 1.500** | identical |
| B1 food / danger / memory, held-out | 7.625 / 1.000 / 1.250 | **7.625 / 1.000 / 1.250** | identical |
| paired food / danger / memory (B1−B0) | −0.750 / 0.000 / −0.250 | **−0.750 / 0.000 / −0.250** | identical |
| B1 wins per task | 0/8, 0/8, 0/8 | **0/8, 0/8, 0/8** | identical |
| accepted counts | 14, 5, 5 / 11, 8, 7 | **identical** | identical |

Reproduced within the stated scope, with no new held-out seeds and no architecture optimization. The R1a lesion sweep is wider (all eight nodes plus 0+5); `REPORT-R1A` §11.3 states correctly that it is not comparable with my exploratory lesion run because the genomes and training seeds differ. No optimization sweep was performed and no seed was selected.

---

## 12. Operation accounting: 284 / 420 versus 284 / 428

**Resolved, and the report's explanation is correct.** The counter model is `nh × (2·NI + 2·nh + 4) + 8·4 + 4`:

| `nh` | computed ops | formula |
| --- | --- | --- |
| 8 | **420** | 8×(28+16+4) + 32 + 4 |
| 7 | 358 | 7×(28+14+4) + 36 |
| 6 | 300 | 6×(28+12+4) + 36 |
| 4 | 196 | 4×(28+8+4) + 36 |

R1 added `ops += 4 + NH` at the end of the loop, charging the eight recurrent reads a second time; R1a adds `4`. The difference is exactly `NH = 8`: **428 − 420 = 8**. No arithmetic was removed. The report's own caveat is right and I confirm it: the counter does **not** charge the per-edge mask read, the `j < nh` test, the `cut` tally, or the new `checkState` validation — so 420 is not a cost figure and must not be read as one. B0 is unchanged at 284.

---

## 13. Findings

| id | severity | finding |
| --- | --- | --- |
| **D-1** | **P2** | `checkCounter` does not enforce its declared upper bound; unsafe and absurd counters are accepted, and `t` leaves the safe-integer range at the first increment. |
| **D-2** | P3 | A missing `t` is silently coerced to `0`, contradicting the module's "nothing is coerced" claim and inconsistent with `t: null` being rejected. |
| **D-3** | P3 | B1 deserialization accepts a record with absent/`null` state; it fails later at evaluation rather than at load. |
| **D-4** | P3 | The `signedZero` record field is written but never checked; a contradicting record loads silently. (The declaration itself is honest and is correctly identified as informational.) |
| **D-5** | **P2** | The R1a suite fails on an LF checkout and passes only with CRLF working-tree bytes — the result depends on the reviewer's checkout, not on the commit. |
| **D-6** | P3 | The report's Git-blob column records working-tree blob ids, not pinned Git object ids; the two are not interchangeable and the column is unlabelled. |
| **D-7** | P3 | The evidence-accounting group's assertions are lower bounds (`>= 20`, `>= 18`), so the 21-plant claim is accurate but not guarded. |

**None of D-1…D-7 is a numerical or correctness defect in the evaluator.** They are validation, portability and reporting defects. D-5 is the most consequential for the evidence chain, because it means the suite's pass/fail depends on checkout configuration rather than on content.

---

## 14. What is resolved from the R1 review

| R1 finding | status in R1a |
| --- | --- |
| **F-1** recurrent injury boundary | **resolved** — leak suppressed, verified against a zeroed reference and against the R1 plant |
| **F-2** C2.2 vacuous | **resolved** — replaced by a fixture with a constructed edge, a prior activation and a zeroed reference, and it can fail |
| **F-3** C2.4 clone not an individual | **resolved** — two individuals, one shared genome, separate masks and state |
| **F-5** mask beyond `nh` loads inert | **partially** — inactive mask entries are now legal and inert *by declaration*, which is defensible; but a mask naming nodes beyond `nh` is still not rejected at load |
| **F-8** stale-hash provenance | **resolved** — canonical fingerprints pinned and asserted; raw and checkout-dependent values recorded separately |
| **F-4** timings | **not addressed, and not required** — R1a reports no new timing claim |
| **F-6, F-7** | **retained as exploratory**, unchanged |

---

## 15. Scope

Windows is cross-check only. **Qualified Linux bit-exactness remains owed.** No production-readiness assertion is made, no R2 implementation was begun, nothing was repaired, and no main write occurred.
