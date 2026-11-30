# UI-001-P2 — design resolution, fifth pass: admissions are not replacements

Answers `AUD-033`, follow-up to `c98bc6d`. Investigation and recommendation only: nothing implemented, `SAVE_VERSION` is `2`,
the live specification unchanged.

Both errors in `DEV-032` are real. R8 fails on the **second write** of the simplest possible ring, and R9 points the wrong
way once the counter saturates. This pass fixes the vocabulary, restates the accounting, and separates what a decoder can
check from what only a test can.

Labels unchanged: **measured**, **verified**, **proved**, **closed-form**, **inferred**. §5's figures are from an isolated
proposed-logic simulation, not from the game.

---

## 1. `appends` was the wrong word, and the error was mine twice over

`DEV-032` wrote `len + tombDropped = appends` and then relied on it while defining replacement as remove-then-append. Under
that definition a replacement *is* an append, so the equation is already false after two operations:

| Event | `len` | `tombDropped` | appends (wrong) | **admissions** |
| --- | --- | --- | --- | --- |
| insert A | 1 | 0 | 1 | 1 |
| replace A, move to newest | 1 | 0 | 2 | **1** |

The equation should never have been written in terms of appends. The quantity that conserves is the **admission**.

**R8 and R9 as written in `DEV-032` are withdrawn**, and with them that entry's implication that a save can be
validated against admission accounting. So is the sentence in `DEV-030` that equated `tomb.length + tombDropped` with
*distinct ids ever evicted* — a reinserted id breaks that too. The word *appends* is retired as an invariant term.

### Definitions (authoritative for the rest of this document)

- **Admission**: a tombstone is written for an id **not currently in the ring**. Counts once, including an id whose earlier
  tombstone was dropped and that is now evicted again.
- **Replacement**: a tombstone is written for an id **already in the ring**. It updates `why`, moves the entry to newest,
  and **is not an admission**.
- **Drop**: an entry leaves the ring to make room for a new admission. Every admission either survives in the ring or is
  eventually dropped exactly once.
- **`A`** cumulative admissions, **`D`** cumulative drops, **`L`** current length, **`T`** the stored counter.

Replacement can never cause a drop when the ring is full: the entry is removed first, which frees the slot it then refills.
Only an admission at capacity drops an entry — and that is exactly why the two must not be conflated.

---

## 2. The corrected invariants

| # | Invariant | Status |
| --- | --- | --- |
| **R8a** | `L = A − D` — always, saturated or not | **conservation**, test-only (no `A` in the save) |
| **R8b** | while `D ≤ 65,535`: `T = D`, hence `L + T = A` | **test-only**; the equality half of the old R8, now correctly scoped |
| **R9** | while `D > 65,535`: `T = 65,535 ≤ D`, hence **`L + T < A`** | **test-only** |
| R1 | `L ≤ 256` | decodable |
| R2 | ids unique in the ring | decodable |
| R6 | `why ∈ {1, 2}` | decodable |
| R10 | `T ≤ 65,535`; `T` never decreases while `T < 65,535`; `T = 65,535` is absorbing | decodable within a frame for the range, **cross-frame** for monotonicity |

**R9 direction corrected.** `DEV-032` stated `len + tombDropped ≥ appends`. With a saturated counter `T ≤ D`, so
`L + T = A − D + T ≤ A` — a **lower** bound on admissions, not an upper one. The audit's example checks out exactly:

| Quantity | Value |
| --- | --- |
| admissions `A` | 70,000 |
| `L` | 256 |
| implied `D = A − L` | 69,744 |
| stored `T = min(D, 65,535)` | 65,535 |
| `L + T` | 65,791 |
| `L + T` vs `A` | **65,791 < 70,000** ✓ — short by exactly `D − T = 4,209` |

The deficit is not an anomaly; it is `D − T`, the number of drops the saturating counter can no longer report. An invariant
that could distinguish "70,000 admissions" from "65,791" would need the unsaturated count, which the design deliberately does
not store.

---

## 3. What is a save invariant, and what is only a test

`DEV-032` implied a save could be validated against admission accounting. **It cannot.** The schema persists `id`, `why`,
`len` and `tombDropped` — no `A`, and `A` is not reconstructible from those (`D` is not stored either once saturated, and
`A = L + D` needs it). Claiming otherwise is the same class of error as the `seq` monotonicity claim: an invariant that no
reader can evaluate.

| Layer | Contents |
| --- | --- |
| **Persisted** | `id[256]`, `why[256]`, `len`, `tombDropped` |
| **Decoder checks** (independently evaluable) | `len ≤ 256`; ids unique; `why ∈ {1,2}`; `tombDropped ≤ 65,535`; ring arrays at least `len` long; no trailing non-zero entries |
| **Cross-frame checks** (save plus its predecessor) | `tombDropped` never decreases unless already saturated; `len` changes by at most one per frame |
| **Test-only bookkeeping** | `A`, `D`, R8a, R8b, R9, and the admission/replacement distinction itself |

**No `A` field is added.** It exists only in the test harness, which is where an accounting identity belongs: it constrains
the *algorithm*, and the algorithm is what the tests drive.

---

## 4. Transitions, including the one that breaks a naive implementation

| # | Event | Ring (oldest → newest) | `A` | `D` | `L` | `T` |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | — | `[]` | 0 | 0 | 0 | 0 |
| 1 | admit A (shape) | `[A2]` | 1 | 0 | 1 | 0 |
| 2 | admit B (shape) | `[A2, B2]` | 2 | 0 | 2 | 0 |
| 3 | replace A (chain) | `[B2, A1]` | **2** | 0 | 2 | 0 |
| 4 | fill to 256 | `[…, A1]` | 256 | 0 | 256 | 0 |
| 5 | admit C, full | slot 0 dropped → `[…, A1, C2]` | 257 | 1 | 256 | 1 |
| 6 | replace A at full | `[…, C2, A1]`, **B untouched** | 257 | 1 | 256 | 1 |

Step 3 is the audit's minimal case: `A` stays 2 while the ring is rewritten. Step 6 is the implementation trap: the order must be *remove first, then append* — written the other way round, the
append would drop slot 0 and evict an unrelated id — `D` would rise by one for an operation that
must not drop anything. **Remove first, then append**; `t_hist_tomb_replace_at_capacity` exists to catch exactly that.

---

## 5. Verified against a randomised operation sequence

An isolated simulation of the proposed operations only (no game code), 45% replacements, reinsertions after drops, capacity
256, saturation 65,535:

| Seed | Operations | Admissions | Drops | `L` | `T` | Saturated | Conservation, R8b, R9, uniqueness |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 5,000 | 2,695 | 2,439 | 256 | 2,439 | no | held |
| 7 | 200,000 | 109,434 | 109,178 | 256 | 65,535 | **yes** | held |
| 99 | 2,000,000 | 1,099,605 | 1,099,349 | 256 | 65,535 | **yes** | held |

Seed 99 ran ~1.1 million replacements and admissions past saturation without a single violation of `L = A − D` or of the
corrected `L + T < A`. This tests the *arithmetic and the transition rules*; it says nothing about the game's death stream,
which remains §1 of resolution 3.

---

## 6. Tests, and what remains open

| Test | Asserts |
| --- | --- |
| `t_hist_admit_counts` | a fresh id raises `A`; a replacement does not |
| `t_hist_admit_replace_no_drop` | replacement at capacity drops nothing (`D`, `T` unchanged) |
| `t_hist_admit_full_drop_oldest` | an admission at capacity drops slot 0 only, `D` and `T` rise by one |
| `t_hist_admit_reinsert` | an id dropped then re-evicted counts as a new admission; one active entry |
| `t_hist_admit_ledger_pre_sat` | `L + T = A` before saturation |
| `t_hist_admit_ledger_post_sat` | `L + T < A` after, deficit exactly `D − T` |
| `t_hist_admit_replace_repeat` | 1,000 replacements at capacity leave `A` and `D` unchanged |
| `t_hist_tomb_replace_at_capacity` | remove-before-append; a naive append-first order fails this test |
| `t_hist_dropped_saturates` | (from resolution 4) counters latch at 65,535 and the weaker sentence survives |

**Uncertainties.** The `D − T` deficit is unrecoverable by design — any future feature that wants "how many drops ever"
would need the counter widened rather than saturated, and that trade-off is unmeasured because no consumer exists today.
The admission ledger is verified against a synthetic operation mix, not against a real 4,000-year run, which needs the
archive that does not yet exist. `wartorn`'s 41 rows remain unexplained; the shape lifecycle remains specified rather than
observed.

**Nothing here authorises implementation.** The live specification is untouched, its `seq` sketch included; these are
recommendations for the director.
