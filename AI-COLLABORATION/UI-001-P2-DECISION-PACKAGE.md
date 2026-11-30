# UI-001-P2 — decision package

Consolidates resolutions 1–7 into one page for the director. Written after `e16853d`. **Nothing here authorises
implementation**; `SAVE_VERSION` is `2` and no code, format or behaviour has changed.

---

## 0. Where the series stands

| Area | Status |
| --- | --- |
| Ring accounting mathematics (admission / replacement / drop) | **Resolved** |
| `seq` | **Removed** — no consumer |
| Saturation of `tombDropped`, `namesDropped` | **Resolved** — latch at 65,535 |
| Cross-frame `len` bound | **Withdrawn** — invalid on three grounds |
| Eviction-event counter bound | **Withdrawn** — the counter never existed |
| Live specification correction | **Done** (`e16853d`): the false equality is gone twice over |
| Structural save validation | **Stable** — eight checks, §4 |
| Ring implementation tests | **Not run** — the ring does not exist |
| Capacity 256 | **Provisional** — corrected rates in §3 |
| Shape eviction of a living lineage | **Decided here** — §2 |
| `AUD-035` | **Closed**: accepted at `e16853d` |

---

## 1. The decisions, with their evidence grade

| # | Decision | Grade | What would change it |
| --- | --- | --- | --- |
| D1 | **`n` is global** — one ring row count per planet, not per lineage | design | nothing found; the schema only holds one `n` |
| D2 | **`NO_SHAPE` sentinel** in `cells` for rows before a lineage existed; `hist` membership decides existence | design | a cheaper decodable encoding of "no row" |
| D3 | **`cells` widens to `u32`**, `0xFFFFFFFF` = `NO_SHAPE` | **measured**: +500 B compressed (0.030%) on `realms` | a proven bound that large maps cannot occur |
| D4 | **One tombstone per id**; replacement moves to the newest position | proved | — |
| D5 | **`why` upgrades 2 → 1, never downgrades** | proved | retiring `why` entirely (§2) |
| D6 | **No `seq`** | verified: no consumer | a real consumer appearing |
| D7 | **Counters latch** at 65,535 instead of wrapping | proved: wrap would assert false certainty | — |
| D8 | **41 rows accepted, 42 refused, never trimmed** | observed maximum, single fixture, no provenance | a larger legitimate save |
| D9 | **`unknown`** = one state, two evidence-derived sentences; `nameLost` is evidence of existence | design | — |
| D10 | **Capacity 256** | **provisional** — §3 | corrected long-run rates |

---

## 2. Can a living lineage receive a `why = 2` tombstone?

### The facts, verified

- Shape rows are written **per living lineage per recorded year** (`recordYear`, `sim.js:1712–1723`), and `hist[i].pl`,
  `.f`, `.a` membership is the authority for whether a lineage existed at that row.
- The chain archive holds **death records**. A chain eviction destroys a record of a **dead** lineage.
- A shape row can leave the ring for two reasons: the row is older than the ring window (`hist.length ≤ 41`), or a
  shape-only eviction at its own cap. **Neither says anything about the lineage's fate.**

### Why the current `why = 2` is semantically wrong

If a `why = 2` tombstone can name a lineage that is **still alive**, then classification would render *evicted* — a claim
about a death record — for a lineage standing in the current world. The lens would then say "its record was evicted" about
something alive, and the sentence the classifier owns (`evicted`, "its record is lost") describes the *lineage's fate* while
the event described only the *record's fate*. That is the same class of error as the withdrawn equality: a tidy structure
asserting something the data does not support.

### Recommendation

**Tombstones record death-record evictions only.** Shape-row loss is not an eviction and gets no tombstone.

| | Now specified | Recommended |
| --- | --- | --- |
| Tombstone source | shape evictions (`why = 2`) and chain evictions (`why = 1`) | **chain evictions only** |
| What a tombstone means | "a record about this lineage was evicted" | "this lineage's death record was discarded" |
| Shape-row loss | per-lineage tombstone | **a window property**: `n` rows and `firstYear` already say which years the ring holds |
| Living lineage with a tombstone | possible, and ambiguous | **impossible by construction** |
| `why` | 1 or 2 | constant 1 — may be retired in a later simplification (row 5 B → 4 B) |

This removes the ambiguity rather than legislating around it, and it removes a class of UI question (how to show "alive, but
its early shape is gone") that the ring window already answers for every lineage at once.

**Rejected alternatives.** Keep both pathways and add a liveness test (`id` present in the current lineage lists): decodable,
but it makes one tombstone field mean two different things and puts two sentences on one state, for no information the row
window does not already carry. Or emit `why = 2` only for dead lineages: unenforceable — the shape archive has no notion of
who is dead.

---

## 3. Corrected capacity evidence

The old table was derived from each fixture's **recorded history**, not a forward run, and `frozen` disproved it outright.
Re-measured forward, 120 years each, deaths from the game's own counters (`frame034b.js`):

| Fixture | Old rate (recorded history) | Forward, 120 yr | Deaths | Verdict |
| --- | --- | --- | --- | --- |
| `realms` | 0.0720 | **0.0667** | 8 | close |
| `mature` | 0.0473 | **0.0917** | 11 | old figure **~2× low** |
| `wartorn` | 0.0381 | **0.0917** | 11 | old figure **~2.4× low** |
| `living` | 0.0795 | **0.0750** | 9 | close |
| `ancient` | 0.0745 | **0.0750** | 9 | close |
| `frozen` | 0.1393 | **0.0000** | **0** | **contradicted** |

**The old table is withdrawn.** Three fixtures corroborate it, two understated deaths by a factor of two, and one is
contradicted by zero deaths in 150 years.

### Horizons, at the measured rates

Years to the first tombstone overwrite. Pace assumption: the current rate holds; that is an **inference**, not a
measurement.

| Fixture | Rate | Both pathways (as now specified): 321 deaths | **Death records only (recommended): 513 deaths** |
| --- | --- | --- | --- |
| `mature` | 0.0917 | 3,501 yr | **5,594 yr** |
| `wartorn` | 0.0917 | 3,501 | **5,594** |
| `realms` | 0.0667 | 4,813 | **7,691** |
| `living` | 0.0750 | 4,280 | **6,840** |
| `ancient` | 0.0750 | 4,280 | **6,840** |
| `frozen` | 0.0000 | never | **never** |

Two consequences worth the director's attention:

1. **256 is still the right order**, and the recommended semantics make it more comfortable, not less: the shallowest
   measured world reaches the first overwrite at ~5,600 years instead of ~3,500.
2. **128 would overflow at 193 / 385 deaths** (~2,100 / ~4,200 years in the shallowest world) — inside a long session for
   the first pathway, marginal for the second. 256 costs 896 B over 128 and clears both.
3. `frozen` cannot be used as evidence for anything: it records 0.1393 deaths a year in its own history and produces none in
   a fresh 150-year run. Whatever that fixture is, it is not a death-rate witness.

---

## 4. What a decoder may check

Eight checks, all evaluable in one save or against one predecessor:

| Check | Layer |
| --- | --- |
| `len ≤ 256` | single save |
| active ids unique; ids ≥ 1 | single save |
| `why ∈ {1, 2}` (or constant 1 under §2) | single save |
| every slot at or beyond `len` is zero | single save |
| ring arrays exactly 256 long | single save |
| `tombDropped ≤ 65,535`, saturation absorbing | single save |
| `tombDropped` never decreases unless saturated | predecessor |
| `len` never decreases | predecessor |

**Not checkable, and no longer claimed:** any bound relating `len` to deaths, evictions or elapsed time. `L = A − D`,
`L + T = A` and `L + T < A` are **test-side** obligations on the algorithm.

---

## 5. Test requirements — not results

The `t_hist_*` cases named across resolutions 1–7 are **requirements**. No tombstone ring has run inside the game, because
none exists. Evidence actually held: source verification, closed-form arithmetic, isolated accounting simulation
(`admit035.py`: 65,792 admissions, 65,536 drops, deficit exactly `D − T`), one compressed-cost measurement and one forward
death-rate measurement.

---

## 6. What the director must decide

| # | Question | Recommendation | Cost of deciding late |
| --- | --- | --- | --- |
| Q1 | Tombstones from both pathways, or death records only? | **Death records only** (§2) | the UI contract and one `why` code |
| Q2 | `cells` at `u32`? | **yes** | +500 B measured; a rewrite of the packed row and its tests |
| Q3 | Keep 256? | **yes, provisional** | 896 B and a data migration |
| Q4 | Accept `n` as global, `NO_SHAPE` as specified? | **yes** | a rewrite of every history column |
| Q5 | 41-row compatibility constant? | **yes**, labelled observed | rejecting a shipped save |
| Q6 | Authorise implementation? | **not yet** — Q1 first | rework of the archive and the classifier |

**One item genuinely needs the next relay, and only if Q1 goes against the recommendation:** if both pathways stay, the lens
needs a liveness test and a second `why = 2` sentence, which is a design question in its own right.

**Boundaries held:** no implementation, no save-format change, no `SAVE_VERSION` change, no simulation, RNG, identity or lens
change. The only live document touched in this series is `UI-001-P2-SPEC-FINAL.md`, corrected once in `e16853d`.

---

## 7. Addendum — director closure (after `65b73c8`)

**Q1 approved:** tombstones record **death-record evictions only**; `why = 2` is invalid; shape-history loss writes no
tombstone. Q2–Q5 approved as recommended, Q3 staying provisional; Q6 (implementation) remains separate and is **not**
granted.

**Measurement periods, corrected.** §3 said "120 years each" while discussing `frozen` at 150. The exact periods:

| Fixture | Period(s) run | Deaths | Rate |
| --- | --- | --- | --- |
| `realms` | 120 yr | 8 | 0.0667 |
| `mature` | 120 yr | 11 | 0.0917 |
| `wartorn` | 120 yr | 11 | 0.0917 |
| `ancient` | 120 yr | 9 | 0.0750 |
| `living` | 120 yr **and** 150 yr | 9 / 15 | 0.0750 / 0.1000 |
| `frozen` | 150 yr | 0 | 0.0000 |

No rate is recomputed from a different period than the one stated; `living` carries both runs, and the design figure uses
the faster (5,130 years to the first overwrite). No new mortality experiment was run.

**One authoritative specification.** `UI-001-P2-SPEC-FINAL.md` has been rewritten to incorporate resolutions 1–7 and this
package, including the corrected `why` rule. This package stays as the historical decision record; where it and the
specification disagree, **the specification is authoritative** and this file is the defect.
