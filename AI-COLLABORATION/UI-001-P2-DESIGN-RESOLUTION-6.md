# UI-001-P2 — design resolution, sixth pass: cross-frame bounds against the real step loop

Answers `AUD-034`, follow-up to `2e05d89`. Investigation only: nothing implemented, `SAVE_VERSION` is `2`, the live
specification unchanged.

The frame bound in resolution 5 is **withdrawn**. It was an assumption about pacing, it is false in the general case, and
even where it holds it cannot be checked. This pass replaces it with a bound that a save can actually carry, and reports a
defect the check exposed **in the live specification**, not in my drafts.

---

## 1. What the simulation actually does

### Verified in the code

- **A step is not a year.** `STEPS_PER_YEAR = 48` (`sim.js:10`), and `yearStep()` returns 1 normally, the pace itself at
  history paces (2–30), 1 in deep time (`sim.js:3501`). A "frame" therefore moves 1–30 years, or a fraction of one.
- **Removal happens inside loops over every lineage.** The animal extinction pass walks `A` and `A.splice(n, 1)` for each
  low-share lineage in the same step (`sim.js:3767–3781`); plants and fungi have the same shape. The split path evicts a
  crowded-out lineage as part of the *same* call that creates a new one (`sim.js:3905`, `sim.js:3939`), and `designAnimalAt`
  can evict one when at capacity (`sim.js:3954` region). So **more than one lineage can leave in one step**, by structure,
  not by luck.
- **Nothing is batched across frames.** There is no queue of pending removals: once `yearStep()` has advanced and
  `flushYear()`/`succession()` have run, the year's work is done. Loading a save does not replay admissions.

### Measured, by running fixtures forward and reading the game's own extinction counters

`tests/cal/frame034b.js`, one step at a time, deaths = `Δ(extinct + fExtinct + aExtinct)`:

| Fixture | Years | Steps | Deaths | Max per step | Max per year | Years with ≥1 death |
| --- | --- | --- | --- | --- | --- | --- |
| `living` | 150 | 7,180 | 15 | **1** | **1** | 15 |
| `frozen` | 150 | 7,180 | **0** | 0 | 0 | 0 |

A separate per-step set-difference run (`frame034.js`, 600 steps on `realms`, `mature`, `wartorn`) found at most one loss
and one gain per step, and 12 years in 600 steps — the step is a fraction of a year at those paces.

**The measurement does not prove the bound, and the code proves the opposite is possible.** Fifteen singleton years in a
quiet stretch is not a maximum; a step in which two low-share lineages both cross the threshold, or a split that evicts a
crowded-out lineage in the same step as an extinction, breaks `≤ 1` without any corruption.

### A measurement inconsistency I must report

`frozen` produced **no deaths in 150 forward years**, while the death-rate table in resolution 3 gives it the highest rate,
**0.1393 a year**. Those cannot both describe the same world. The table was derived from the fixture's **recorded history**
(death entries per year of its recorded span); the forward run is a fresh 150-year window from the saved state. `living`
reconciles (15/150 = 0.10 against the table's 0.0795), `frozen` does not. **The rate table is therefore in question**, and
with it the horizon figures that multiply it — including the ~4,458 years for `realms`. This is not a defect in the ring
design; it is a defect in my evidence, and it needs re-measurement before the capacity decision is settled.

---

## 2. Verdict on the bound

`len(next) − len(previous) ≤ 1` is **withdrawn**, for three independent reasons:

1. **Structurally false.** Multiple removals per step are possible (§1).
2. **Category error.** The comparison is between *two saves*, and saves are not taken every frame. Ten thousand years can
   pass between them; the ring can go from empty to full. A per-frame bound says nothing about a pair of saves.
3. **Unverifiable in principle.** A decoder has no record of how many frames elapsed — only `year`, and a bound in years
   requires a deaths-per-year figure the save does not store.

An invariant that a legitimate save can violate, and that no decoder can evaluate, is worse than no invariant: it turns
correct data into a rejected save.

---

## 3. Checks, sorted by what can actually evaluate them

| Check | Layer | Verdict |
| --- | --- | --- |
| `len ≤ 256` | single save | **keep** |
| ids unique in the ring | single save | **keep** |
| `why ∈ {1, 2}` | single save | **keep** |
| `len` consistent with packed array length | single save | **keep** (arrays are fixed 256) |
| no non-zero entries beyond `len` | single save | **keep** — see §4 |
| `tombDropped ≤ 65,535`; saturated is absorbing | single save / cross-frame | **keep** |
| `tombDropped` never decreases (unless saturated) | predecessor-dependent | **keep** — legitimate only, since drops are permanent |
| `len` change ≤ 1 per frame | — | **withdrawn** |
| `len + tombDropped ≤ ` eviction events | single save | **new**, and only if the counter is defined as §5 requires |
| `L = A − D`, `L + T = A`/`< A` | test-only | keep as tests, never as validation |

The cross-frame checks that survive are exactly those describing **permanent** facts — a latch and a latch — not rates.

---

## 4. The array-tail invariant

**Ids start at 1.** `this._spId = 0` (`sim.js:976`, `1248`) and every allocation is `++this._spId`
(`sim.js:1850`, `2156`, `2584`, `3954`); failed allocations give the number back with `this._spId--`
(`sim.js:3802`, `3878`, `3901`, `3922`, `4167`, `4238`, `4245`, `4403`, `4411`). **`0` is never a lineage id**, so
zero-padding is unambiguous and cannot collide with a valid entry.

The check is sound but it is an **encoder obligation, not a fact about the format**: the ring only stays dense with zeroed
tails if every remove-and-shift explicitly clears the last slot it vacated. Replacement, drop, decode and migration all
leave a stale id in slot `len` if that step is forgotten — and then `len` and the arrays disagree in a way that would
otherwise go unnoticed. That is precisely what makes the check worth keeping: it catches the one bug the dense design makes
easy to write.

---

## 5. A defect in the live specification, found by this check

`UI-001-P2-SPEC-FINAL.md:56,61` asserts:

> `tomb.length + tombDropped === deathsEvicted`

That is the same defect class as the withdrawn R8, and it is in the **specification**, not only in my notes. It fails
whenever one lineage receives two tombstones (a shape eviction, `why = 2`, then a chain eviction, `why = 1` — the replacement
case of `AUD-031`) or when an id is dropped and later re-admitted: in the first case the id appears once while two evictions
occurred; in the second it is admitted twice.

Corrected, this becomes the decodable bound the frame rule should have been:

```
len + tombDropped ≤ eviction events      (single save, no predecessor needed)
```

and it is only evaluable if the persisted counter counts **evictions, not deaths** — i.e. increments for both the shape and
the chain pathway. If `deathsEvicted` keeps counting deaths only, no single-save bound on `len` exists and the check must be
dropped rather than approximated.

**This is a report, not a change.** The specification stays as it is; the correction is a recommendation for the director,
and it is the first item in this series that needs fixing *before* implementation rather than during it.

---

## 6. Tests and uncertainties

| Test | Asserts |
| --- | --- |
| `t_hist_multi_death_frame` | two lineages lost in one step admit two tombstones; the ring is consistent and no `len` delta rule is applied |
| `t_hist_frame_bound_absent` | a validator accepts a save whose `len` grew by 5 since its predecessor |
| `t_hist_tail_zeroed` | after replacement, drop and decode, every slot at or beyond `len` is zero |
| `t_hist_ids_start_at_one` | id 0 is refused as an entry; zero padding is not a valid id |
| `t_hist_len_within_evictions` | `len + tombDropped ≤` eviction events, across shape and chain evictions |
| `t_hist_dropped_latch_cross_frame` | a decreasing unsaturated `tombDropped` is refused |

**Uncertainties.** The `frozen` rate contradiction (§1) must be resolved before any horizon number is relied on — the
capacity decision is only as good as the death stream. The multiple-deaths-per-step case is proved possible from the code
but not observed in 150 years of `living`; a longer run on a crowded world would settle the practical maximum, and I have
not run one. Whether `deathsEvicted` is *intended* to count both eviction pathways is a design question for the director,
not something the current text answers.

**Nothing here authorises implementation.** The live specification keeps its text, its `seq` sketch and its
`tomb.length + tombDropped === deathsEvicted` line; the last of those is now flagged as needing correction before
implementation begins.
