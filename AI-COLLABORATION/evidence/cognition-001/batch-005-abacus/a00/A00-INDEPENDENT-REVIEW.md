# A00 independent review — SPEC-COGNITION-A00-001 revision 1

**Scope:** independent audit of the A00 package (`SPEC-COGNITION-A00-001.md`, `LOCUS-RNG-DESIGN.md`, `DESIGN-DISPOSITIONS.md`, `R2-EXPERIMENT-PROTOCOL.md`, `independent_controls.py`, `control-results.json`). **No implementation, no production change, no qualification claim.** A00 gates are **not** closed by anything here — the package says so itself and I agree.

**Runtime:** Python 3.11.9 win32 x64 (cross-check). The saved `control-results.json` was produced on **Python 3.13.5, Linux-6.18.64-x86_64**. That is not the qualified runtime either.

---

## Verdict summary

| area | result |
| --- | --- |
| **A00 §3 layout arithmetic** | **verified exactly** — every offset and every count, H = 6/8/12 |
| **A00 §3 evaluation-order spec** | consistent with source; the "accumulate over **all H**" rule is the subtle and correct one |
| **Locus-RNG arithmetic** | **verified exactly** — 9,952 matched records, 19,904 scalar equalities, 138/104 intersections, 202 loci |
| **Locus-RNG plants** | both fire for their named reason |
| **Control reproducibility** | discrete verdicts identical across runtimes; max float divergence **2.22 × 10⁻¹⁶** |
| **Injury/recovery plants** | **partially discriminating** — two weaknesses, one of them real |
| **A00-01 claim vs control** | **the control does not test what A00-01 requires** (250 cases × 8 cells, `Object.is`) |
| **Fair-comparison assumptions** | one **blocking** issue in the R2 protocol, one in the locus correspondence |

---

## 1. Arithmetic — verified, no defects

### 1.1 Layout (§3) — recomputed independently

`F = 17H + 2`. Offsets `h*14+i`, `14H+h`, `15H+h`, `16H+h`, `17H+o`, `F + h*H + j`.

| H | I→hidden | bias | turn | thrust | out bias | rec | F |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 6 | 0..83 | 84..89 | 90..95 | 96..101 | 102..103 | 104..139 | **104** |
| 8 | 0..111 | 112..119 | 120..127 | 128..135 | 136..137 | 138..201 | **138** |
| 12 | 0..167 | 168..179 | 180..191 | 192..203 | 204..205 | 206..349 | **206** |

Every value in the SPEC table matches my computation. Stored counts B0 138 / B1 202 / R6 140 / F12 206 / B1-Z 202 also verified against `loci()` in the control: 138 / 202 / 140 / 206 / 202.

**One apparent contradiction, resolved in the SPEC's favour.** The §3 table gives F12 a recurrence row `206..349`, while §2 says "F12 has no recurrent block." Both are correct: 206 is F12's **stored** count and the row is a *layout* reference, explicitly marked "(not a registered F12 arm)". The SPEC is consistent; a reader could misread it. **Recommendation: move the rec row's F12 entry into a footnote so a stored-count table cannot be read as an allocation table.**

### 1.2 Locus-RNG — every number checked

| claim | verified |
| --- | --- |
| 9,952 matched locus/proposal records over 5 pairs × 16 proposals | **exact** (138+104+138+138+104 = 622 × 16 = 9,952) |
| 19,904 exact scalar variate equalities | **exact** (9,952 × 2 lanes) |
| B0/B1/B1-Z share 138; R6 shares 104; F12 shares 138 + 68 additional | **exact** |
| R6/F12 shared intersection = 104 | **exact** |
| 202 loci for B1 (138 FF + 64 rec), order-independence over 202 | **exact** |
| P06 changes only shared keys (138 of 138 differ) | **exact** — the plant is specific |
| P07 sequential cursor fails `ORDER_DEPENDENT_RANDOMNESS` | **fires correctly** |

The `(x + 0.5)/2⁵²` midpoint map is strictly inside `(0,1)` and exactly representable in binary64, as claimed. The canonical key uses `separators=(',',':')` with `ensure_ascii=True`, so the bytes are ASCII and locale-independent.

**One observation, not a defect:** the 52-bit extraction takes the **first 7 bytes and shifts right 4**, i.e. the top 52 bits of the SHA-256 digest. That is correct and portable. It is worth stating in the spec that this discards the low 4 bits of byte 6 — a reimplementation reading "first 52 bits big-endian" could plausibly take bytes 0..5 plus the top nibble of byte 6 *in a different order*. The test vectors settle it, but the prose alone does not.

### 1.3 Cross-runtime reproducibility — better than the package claims

Running `independent_controls.py` here (Python 3.11.9 / Windows) against the saved results (Python 3.13.5 / Linux):

- **Discrete verdicts identical** — all 9 positive cases pass, all 7 plants fail for their named reason.
- **Counts identical** — 9 positive, 7 planted.
- **Maximum float divergence: 2.22 × 10⁻¹⁶**, at `C02-recovery` step 5 `state[0]`.

`DESIGN-DISPOSITIONS.md` proposes a **1e-9** cross-runtime tolerance for constructed floats. The observed divergence is seven orders of magnitude smaller. **The proposed tolerance is therefore loose by seven orders of magnitude** — harmless, but it should be tightened to ~1e-12 (matching the package's own `TOL`) so that a genuine implementation difference is not absorbed by a tolerance chosen for portability.

---

## 2. The injury and recovery plants — the discriminating review requested

The dispositions claim DES-F01 and DES-F02 are fixed, with "P01 bypasses retained-source gate only", "P02 global clearing fails separate healthy history check", and P03 failing "named RESURRECTION comparison at release against analytic reference". I tested each claim by executing the plants and by removing their named check.

### 2.1 What works — verified

**P03 (resurrection) is genuinely discriminating.** The recovery sequence is **continuous** (previous mask and snapshot survive the phase boundary), quiet release comes **before** stimulation, and the reference is computed independently in the loop. At release the plant returns `0.75` where the reference is `0.0`, and `QUIET_RELEASE_NOT_ZERO` / `NO_NEW_ACTIVATION` separately assert that a correct implementation actually releases to zero and then re-activates. **DES-F01 is fixed.** The previous 2/2 claim stays withdrawn, correctly.

**P04 (double scale) is genuinely discriminating.** With mask `(0.4, 1, 1)` and `INITIAL[0] = 0.75`:
- correct (no re-attenuation on read): `0.4·tanh(0.9·0.75) = 0.23530370255924216`
- double-scaled: `0.4·tanh(0.9·0.75·0.4) = 0.10544993418888134`

Separation **0.1299** — five orders of magnitude above `TOL`. The check is real.

### 2.2 Weakness 1 — P02's "independent healthy memory" cannot detect a source leak, by construction

The fixture's recurrence matrix is

```
R = ((0.9, 0,   0  ),
     (0.7, 0.5, 0  ),
     (0,   0,   0.8))
```

Node 2 (the "independent healthy memory") has **no incoming edge from the injured node 0** and no edge from node 1. Its only input is its own `0.8` self-retention.

Consequence: **P02 can only detect a global clear.** Any per-node clearing that leaves node 2 alone passes P02 regardless of what happens to node 1 — and node 1 *is* the node that a source leak corrupts (it reads node 0 with weight 0.7). So P02's own predicate is **not** what discriminates "source leak" from "healthy history lost"; that discrimination is carried by the shared `SOURCE_LEAK` check inside `injury()`, which both plants trip:

```
injury('clear_all') → SOURCE_LEAK: ((0.0,), (0.1732...))     ← not HEALTHY_HISTORY_LOST
clear_control()     → HEALTHY_HISTORY_LOST: ((0.0,), (-0.4462...))
```

**The plant accounting is therefore not as independent as the dispositions state.** "P01 bypasses retained-source gate only; P02 global clearing fails separate healthy history check" is true of the *predicates*, but on this graph a global clear is caught by the source check **first**, and the healthy-history check only fires because `clear_control()` calls a *different* assertion on the *same* corrupted state. Two named checks on one fixture is weaker than two fixtures.

**Recommendation:** give node 2 a **weak incoming edge from node 1** (say 0.05) so that its value depends on the healthy recipient's history and *not* on node 0 directly. Then a source-only leak leaves node 2 correct, and a global clear destroys it — and the two plants become independently discriminating. This is a **fixture** change, not a semantic one.

### 2.3 Weakness 2 — the inactive-slot probe tests a network the evaluator never builds

`inactive()` computes a **separate one-step scalar**: `tanh(0.5·prev[0] + 0.7·prev[2])`. But in `step()`'s actual graph, `R[0] = (0.9, 0, 0)` and `W[0] = (1, 0)` — node 0 has **no edge from node 2** and self-retains at 0.9.

So P05 does not exercise an inactive slot in the fixture's network at all. `DESIGN-DISPOSITIONS.md` **does declare this** ("P05 uses a separate one-step scalar formula because the sparse injury graph has no outgoing edge from its inactive node into an active node… not an implementation-wide inactive-slot audit"). **The declaration is honest and I accept it.** But the row is recorded as `C04-inactive` alongside the other controls, and a reader skimming `control-results.json` would reasonably read it as a control on the evaluator. **Recommendation: rename the row `C04-inactive-scalar-probe` so the JSON cannot be misread**, and add a genuine inactive-slot control once a fixture has an inactive→active edge.

### 2.4 The prefix coverage A00-01 requires is absent from the control

A00-01 demands **per-prefix 3/4/6/8**. The control's `step()` has `active=3` by default and **every injury/recovery fixture uses `active=3` only**. `active=2` works mechanically, but nothing exercises it; and no fixture exercises 4, 6 or 8.

The dispositions are careful not to claim otherwise, and the SPEC says "the Python control results here do not close any A00 gate." **Agreed — but the gap is worth naming precisely:** the constructed controls exercise **one** active prefix, so the A00-01 prefix sweep is entirely unimplemented, not partially implemented.

---

## 3. A00-01 is a much stronger gate than the control — and the gap is not just size

A00-01 requires, per cell:

- **3/4/6/8 × F32/F64 = 8 cells**, at least **250 deterministic synthetic cases per cell** → **2,000+ cases**.
- **Exact output pairs using `Object.is`** against each extracted production function.
- Constructed extreme / cancellation / signed-zero cases, and reused buffers.
- Separate H=8 B1 state/output sequences against frozen R1c.
- Mismatches **force a nonzero exit**, not just a log.

The control provides **9 positive cases**, and its comparison is `abs(a−b) ≤ 1e-12` — a **tolerance**, not `Object.is`.

**Three consequences, in order of severity:**

1. **`Object.is` vs `1e-12` is not a detail.** `Object.is` distinguishes `+0` from `−0` and treats `NaN` as equal to itself; `abs(a−b) ≤ 1e-12` does neither. A00-01 explicitly demands signed-zero cases, and the control's own comparator **cannot see a signed-zero difference at all** (`abs(+0 − −0) = 0`). If the A00 harness reuses this comparator, **the signed-zero gate is silently unenforced.** This is the same class of defect as `compare.js`'s missing nonzero exit, which the package already caught elsewhere — and it is in the package's own control.
2. **`1e-12` is an absolute tolerance on values of order 1.** For a Float32 cell, a legitimate Float32 rounding difference is ~1e-7, far above 1e-12 — so the tolerance is *stricter* than Float32 requires, which is fine, but it means the control could not be reused unchanged for the F32 cells without either failing spuriously or being widened to something that no longer detects a real defect. **The A00 harness needs a per-precision comparator, not one global `TOL`.**
3. **"The unmodified plant must fail the plant-test" is not met by the control's structure.** The control's plants are functions that *always* fail; there is no "unmodified plant" — i.e. no case where the unmodified implementation is asserted to fail a deliberately broken *test*. A00-06's requirement ("unmodified plant must fail the plant-test; do not count a different hash or unrelated exception as numeric discrimination") is about **test sensitivity**, and the control does not measure it.

**I agree with the dispositions' own conclusion that none of this closes an A00 gate.** The point of this section is that the distance is larger than "more cases": it is **a different comparator, a per-precision rule, a test-sensitivity control, and the prefix sweep**.

---

## 4. Fair-comparison assumptions — two blocking issues

### 4.1 BLOCKING — R6 and F12 are not information-matched, and A00 fixes the contract but not the arms

A00 §4 correctly *fixes* the sensory contract independently of H/A for **matched research conditions**. But the R2 protocol still lists **R6 (140)** and **F12 (206)** as comparative arms, and `DESIGN-DISPOSITIONS` records "Approximate parameter matches B0/R6 and B1/F12 conditional on A00, not production architecture matches."

**Approximate parameter match is not a matched comparison when the architectures differ in what they can express.** At H = 6 the feed-forward block has 104 shared loci with the H = 8 registry — **34 fewer** — and the locus design is explicit that the missing 34 are *not* unmatched-but-shared; they do not exist. Two arms with different numbers of *expressible* loci, compared on equal *evaluation* budget, are compared under **unequal search space**, and "equal candidate evaluations" does not correct for it.

This is the same defect I raised in BATCH-002 as **B-1**, and adopting A00 as a prerequisite **does not by itself fix it**: A00 makes the *observations* matched, not the *hypothesis spaces*. The protocol needs a declared statement of what R6/F12 are being compared *for*, and — where the answer is "does width matter" — a matched-count sensitivity condition (which LOCUS-RNG mentions but does not implement) alongside the primary.

**Recommendation:** R6/F12 stay **research-only and non-comparative** until either (a) a matched-count condition with declared locus probabilities is executed, or (b) the comparison is explicitly framed as "different search spaces under equal evaluation budget", with the asymmetry stated in the results table.

### 4.2 BLOCKING — "equal expected mutation count" is treated as achievable by construction; it is not

LOCUS-RNG says: "In a matched-count sensitivity condition, choose p_l in advance so expectations match where possible (if infeasible, declare it, do not secretly cap/clip)." Good — but it is not shown that it *is* possible, and it is **not** possible across these arms with a single shared `p`:

- R6 has **104** shared feed-forward loci; B0 has **138**; F12 has **138 + 68**.
- With a uniform per-locus probability `p`, expected mutations are `104p`, `138p`, `206p` — a factor of **2** apart between R6 and F12.
- Matching the *expectation* requires **different `p` per architecture**, which changes the mutation *intensity* per locus and is therefore a different treatment — not a neutral control.

So the sensitivity condition is a **declared factor**, exactly as the document says mutation rates are, and it cannot be presented as removing the asymmetry. **Recommendation: state the infeasibility explicitly in the protocol**, rather than leaving "where possible" to be read as "achievable here."

### 4.3 Not blocking, but worth recording — the shared-locus correspondence is a coordinate device

LOCUS-RNG is explicit that the shared FF identities are "explicit experimental coordinate correspondence; do not reuse it as an inference of biological homology." **I agree and endorse it.** Two cautions:

- **A matched proposal is not a matched starting point.** LOCUS-RNG says this ("a coordinate match does not guarantee comparable initial behavior") but the R2 protocol's "no cross-arm sharing of selected weights" does not say whether *initial* weights are shared. If a fixed H = 8 initialization template is reused, R6 inherits a **sub-block of the H = 8 optimum-shaped template**, which is not a neutral initialization for a 6-wide network. This should be declared per arm.
- **Equal proposals do not imply equal weights once parents diverge.** LOCUS-RNG states this correctly. It follows that a matched-proposal condition measures **proposal-level fairness**, not **trajectory-level fairness**, and the results table should say which of the two it is reporting.

### 4.4 The E01 ceiling — the package has it right, and my earlier concern is resolved

`R2-EXPERIMENT-PROTOCOL` §2 states the ceiling correctly: *"No-feedback E01 uses a deterministic forced-choice ceiling of 50 % for identical decision inputs with balanced opposite truths; abstentions can score below. A stochastic policy independent of truth has expected accuracy at most 50 %, not a strict realized sample ceiling."* This is exactly the distinction I drew in BATCH-003 ("50 % is the deterministic balanced forced-choice ceiling… not a guaranteed floor for abstaining controllers"). **No finding.**

---

## 5. A00-10 (execution and evidence) — consistent with my R1c L-1 finding

A00-10 requires "exact full execution commit (or tree hash + dirty diff if prepublication, **not called a commit run**), pin and object IDs, canonical/raw/executed wrapper hashes, runtime, original exits, unique output path, immutable historical artifacts."

**This closes my L-1 finding at the design level.** L-1 was that R1c's `core-manifest.json` binds a run to paths and a Node version but not to a source commit, and hashes `results/` only. A00-10 requires exactly the missing fields, and adds the distinction I did not make: a tree-hash-plus-dirty-diff run **must not be called a commit run**. That distinction is sharper than my recommendation and I adopt it.

**Residual:** A00-10 says "exact full execution commit" but does not say the manifest must hash the **executed source files**. A commit id binds the tree; it does not prove the *working tree* was that tree. R1c's own driver mitigates this by refusing to run in a working tree — that behaviour should be written into A00-10 rather than left as an implementation habit.

---

## 6. Disposition

| item | disposition |
| --- | --- |
| A00 §3 layout arithmetic | **verified exactly**, no defect |
| Locus-RNG arithmetic and plants | **verified exactly**, no defect |
| Cross-runtime float agreement | **verified**, 2.22 × 10⁻¹⁶; proposed 1e-9 tolerance **loose by 7 orders** |
| DES-F01 (recovery/resurrection) | **fixed** — P03 and P04 genuinely discriminating |
| DES-F02 (source leak vs healthy history) | **partially fixed** — P02 cannot detect a source leak by construction; fixture change recommended |
| P05 inactive probe | **correctly declared** as a scalar discriminator; rename the JSON row |
| A00-01 prefix sweep | **not implemented at all** (one prefix, active = 3) |
| A00-01 `Object.is` requirement | **not met** — the control's comparator cannot see signed zero |
| R6/F12 comparison | **blocking** — unequal expressible locus count under equal evaluation budget |
| Matched mutation-count condition | **blocking as stated** — not achievable across arms with one `p`; declare infeasible |
| A00-10 | **consistent with, and stronger than, my R1c L-1**; add the working-tree refusal |

**No A00 gate is closed by this review, and none is closed by the package.** The arithmetic is sound; the controls are honest about their own limits; the discriminating review finds two fixture weaknesses, one comparator defect, and two blocking comparison assumptions.
