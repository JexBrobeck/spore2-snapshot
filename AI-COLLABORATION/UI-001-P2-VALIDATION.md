# UI-001-P2 — the validation pass

The six checks `AUD-020` asked for, run rather than argued. Two of them corrected claims I had already made: the
unaccounted animal deaths are **five of twelve**, not four of eleven, and a real 40-record ring costs **+8,588 B**
gzipped, not the 15,377 B the synthetic payload suggested.

Scripts (diagnostics, untracked like every other one in `tests/cal/`): `calib2.js` (fixtures and synthetic cases),
`validate.js` (ledger, accounting, allocator, real ring). Both read a fixture, run it in memory, and write nothing.

---

## 1. The calibration across worlds

Nine fixtures with life, plus `frozen` (no lineages at all — an empty case, not a failure). Percentages are against
`OCC = 0`; the last column is how many lineages get a different patch count under the two rules.

| Fixture | Lineages | `OCC=0.001`: cells kept | lineages losing >10% | 4-vs-8 differs | `OCC=0.01`: cells kept | lineages losing >10% |
| --- | --- | --- | --- | --- | --- | --- |
| ancient | 24 | 19,216 (−1.17%) | 1 | 12 of 24 | 17,180 (−11.64%) | 9 |
| hothouse | 21 | 17,162 (−0.44%) | 0 | 11 of 21 | 16,388 (−4.93%) | 3 |
| living | 24 | 13,636 (−0.54%) | 0 | 14 of 24 | 12,787 (−6.73%) | 4 |
| mature | 22 | 12,480 (−3.04%) | 1 | 10 of 22 | 10,841 (−15.77%) | 10 |
| realms | 24 | 28,771 (−1.18%) | 1 | 21 of 24 | 26,409 (−9.30%) | 7 |
| seafaring | 14 | 11,140 (−0.52%) | 1 | 10 of 14 | 10,729 (−4.19%) | 4 |
| settled | 14 | 9,836 (−0.80%) | 0 | 10 of 14 | 9,258 (−6.63%) | 3 |
| wartorn | 24 | 18,937 (−0.82%) | 0 | 14 of 24 | 17,455 (−8.58%) | 6 |
| young | 10 | 8,471 (−3.19%) | 1 | 10 of 10 | 7,611 (−13.02%) | 5 |

**`0.001` holds across all nine worlds**: at most 3.19% of occupied cells removed and at most **one** lineage per world
moving by more than 10%. `0.01` is consistently worse — 4.19% to 15.77% of cells, up to ten lineages moved, and the
patch-count discrepancy rises with it. The threshold is therefore doing what a threshold should: removing strays without
re-describing the range.

**Synthetic cases** (12 × 6 grid), which separate the definitions with no ambiguity:

| Case | cells | patches (4-conn) | patches (8-conn) |
| --- | --- | --- | --- |
| single cell | 1 | 1 | 1 |
| 5 × 5 blob | 25 | 1 | 1 |
| **diagonal-only pair** | 2 | **2** | **1** |
| seam pair (`x=0` and `x=W−1`) | 2 | 1 | 1 |
| full-latitude band | 12 | 1 | 1 |
| two blobs two cells apart | 4 | 2 | 2 |
| strays below threshold | 3 → **1** at 0.001 | 2 → **1** | 2 → **1** |

The diagonal pair is the case that decides between the rules, and the seam pair confirms the wrap is applied in both.

**What this does not establish:** each world was measured at one moment. The trend is consistent across nine of them,
which is far stronger than one, but it is not a proof about sparse or primordial worlds — `young` (10 lineages, −3.19%)
is the closest thing to a sparse case here, and it behaved the same way.

## 2. Connectivity against the simulation's own neighbourhood

`AUD-020` asked for exactly this, and the answer is unambiguous: **the simulation is 4-connected.**

| Where | Code | Neighbourhood |
| --- | --- | --- |
| plant spread | `sim.js:2034` | `(east + west + north + south) / 4` |
| animal spread | `sim.js:3676` | same four |
| fungus spread | `sim.js:4074` | same four |

Diagonal neighbours never enter the growth term. A range the model treats as continuous is a range joined edge to edge;
the historical display using the same rule is not a stricter convention imposed on the data, it is **the model's own
definition**. The 4-vs-8 disagreement (10 to 21 lineages per world, 42–100% of them) is therefore a real design decision
with a principled answer, not a formatting preference.

The lens's wording follows: "pieces joined only at a corner count separately — the same rule the plants grow by".

## 3. Tombstone overflow, the `unknown` state, and the names

**Four states, in the auditor's vocabulary.** The previous draft's five collapse cleanly:

| State | Evidence required | Shown |
| --- | --- | --- |
| `recorded` | in `chain` (with or without a shape) | name, dates, and the range if held |
| `evicted` | a live **tombstone** for that id | name, "its record was evicted" |
| `never recorded` | **no name, no tombstone, not in `nameLost`** | "never recorded" — it never lived through a record |
| `unknown` | named, but no chain entry and no tombstone (the tombstone itself overflowed) | "there was a record; it is no longer known what became of it" |

`never recorded` is only ever said when the *absence of evidence is itself evidence*: `recordYear` names every living
lineage at every record (`sim.js:1713–1719`), so a lineage that lived through one cannot be nameless. Everything else
falls to `unknown` — which is the state the auditor was right to insist on.

**Overflow, stated:** when `tomb` is full, the **oldest tombstone is dropped** and `tombDropped` increments. That id
becomes `unknown` — **never** `never recorded`. The same rule applies to the ledger's own trimming: an entry that the
ledger evicted is `unknown`, not `never recorded`.

**Names.** `histNames` is currently unbounded and includes towns. Proposal:

- cap at **1,024 keys** (79 keys / 1,282 B today, ≈16 B a key, so ≈16 KB at the cap, and names are text, which gzips);
- when the cap is reached, **stop adding new names** rather than deleting old ones — deleting a name is exactly what
  would convert `unknown` into the false `never recorded`;
- the ids that could not be named go to `nameLost` (a ring, 512 ids, 1 KB), and `namesDropped` counts the rest;
- an id in `nameLost` is `unknown`, never `never recorded`.

The invariant this buys, and the reason for the whole construction: **no counter and no eviction can turn a real record
into "there was never anything here".** The worst any of them can do is `unknown`.

**Test — `t_hist_states`:** build one lineage per state, force each overflow (tomb cap 1, name cap 1), and assert that no
id transitions to `never recorded` after having been `evicted` or `unknown`; assert `tomb.length + tombDropped ===
deathsEvicted`, `names = 1,024 + nameLost + namesDropped`.

## 4. The id allocator, proven through a save

Measured on `ancient.s2w.txt`:

| Check | Result |
| --- | --- |
| ids across plants, fungi, animals | 35 lineages, **0 duplicates** |
| allocator vs highest id | `_spId = 68`, highest id `68` — equal, never behind |
| after save → load | `_spId = 68` (unchanged), max id `68`, all 35 ids preserved |
| a lineage created after loading | id **69** = max + 1, above every id ever used |

So the two guarantees the auditor separated are both true and both measured: **each lineage's id is saved**, and
**the allocator's next-id state is saved with it** (`snapshot()` copies every own field, `sim.js:2905–2909`;
`restore()` writes them back). A reloaded world does not restart numbering and cannot reissue a dead lineage's id.

**Test — `t_hist_event_id`,** as specified, plus two cases this measurement did not cover: repeated save/load cycles
(five round trips, ids still increasing), and the `_spId--` undo path (an abandoned split must not consume an id that a
later recorded lineage then reuses).

**What is still not proven:** that the id space stays unique in a world that runs for millions of years. `_spId` is a
JS number and will not wrap; the archive's `Uint32` tombstone would wrap past 4.29 billion lineages, which is not a real
concern but is the kind of thing a boundary test should state rather than assume.

## 5. The unaccounted animal deaths — corrected, and partly explained

My earlier figure was wrong. Measured:

| Quantity | Value |
| --- | --- |
| animal ids ever named | 23 |
| animals alive now | 11 |
| **dead, named** | **12** |
| `aExtinct` counter | **12** — reconciles exactly with the line above |
| `extinct` ledger entries held | 7 (years 64, 77, 87, 198, 208, 289, 390) |
| **deaths with no entry** | **5** |
| ledger entries ever added vs held | 20 vs 20 — **gap 0**, nothing trimmed |

The five are ids 25 (Syljunax), 34 (Yarulax), 46 (Xangalax), 54 (Arulax), 57 (Norverax). All five died **before the
40-record window**, so the ring cannot date them, and the saved data carries no per-event trace to attribute them.

**What can be said, and what cannot:**

- **Retention is ruled out**: the ledger added 20 entries and holds 20, so nothing was trimmed. The earlier hypothesis
  that the ledger had evicted the entries is dead.
- **The paths are enumerable**: exactly three places remove an animal — `sim.js:3777` (starvation, *writes* the entry),
  `3905` (displaced by a new split, silent) and `3939` (`designAt` displaces one, silent). So the five are displacement,
  and "which one" is not recoverable from the data because neither writes anything — which is the defect the recorder
  exists to fix.
- **What it means for completeness:** the ledger's completeness today is **7 of 12 animal endings, and 0 of every plant
  and fungus ending**. A historical record built on it would inherit exactly that: it would name some extinctions and
  silently omit others, with no way for the lens to tell the difference. That is why the archive has to write its own
  events rather than rely on the ledger, and why `deathsTotal` is recorded separately from `deathsRecorded`.

**Not resolved, and not resolvable without implementation:** dating the five, or proving that displacement is the only
silent path in every code path a player can reach. What *is* resolved is the size of the gap and its cause.

## 6. A real 40-record ring, and its boundaries

The earlier cost figure came from a synthetic walk. This one is real: the fixture's planet run forward 40 years, with
each lineage's shape computed from its live `cover` at every record — **939 rows over 28 lineages** — then packed exactly
as specified and appended to the fixture's own save text.

| Quantity | Value |
| --- | --- |
| rows | 939 |
| raw, 19 B a row | 17,841 B |
| **gzipped delta, real histories** | **+8,588 B** |
| gzipped delta, synthetic walk (earlier) | +15,377 B |
| `Float32` equivalent (earlier) | +22,177 B |

So the real ring costs **less than half** the synthetic estimate: real shapes are temporally correlated and full of
structure that the walk did not have. **+8,588 B is the figure to quote**; 15,377 B becomes the pessimistic bound, and
both are labelled by payload so they cannot be confused again.

**Boundary values**, all 939 rows checked against the declared types:

| Check | Violations |
| --- | --- |
| `cells > 10,368` | 0 |
| `shareBp > 10,000` | 0 |
| `patches` saturating at 255 | 0 |
| latitude outside ±90° | 0 |
| `lonSpread > 3,600` | 0 |
| negative counts | 0 |

None saturated, which is reassuring and also uninformative: no world here is fragmented enough to hit 255 patches. The
boundary test that matters is still a synthetic one — 300 disconnected cells must report 255 with the "or more" wording,
and the test must assert the wording, not just the number.

## 7. What remains, and what needs a decision

**Measured, and now on nine worlds and one real ring:** the threshold, the connectivity rule, the allocator, the real
storage cost, and the size and cause of the accounting gap.

**Specified but not measured:** tombstone and name overflow (no world has evicted 256 lineages), and the 255-patch
saturation (no world is that fragmented).

**Decisions for the director:**

1. **`OCC = 0.001`** — nine worlds, ≤3.19% of cells and ≤1 lineage moved; recommend accept.
2. **4-connected patches** — matches the simulation's own four-neighbour spread; recommend accept.
3. **Packed 19-byte rows** — +8,588 B measured on a real ring; recommend accept, quoting that figure.
4. **`unknown` as a first-class state**, tombstones that degrade to `unknown` and never to `never recorded`, names capped
   by refusing new ones — recommend accept; this is the one that protects the principle the director set.
5. **Animal history: population only** — no geography exists; recommend accept.
6. **Implementation authorisation** — not requested here. The remaining unknowns are measured-by-implementation, not
   measurable by document.

**One thing this pass changed about the proposal's own claims:** answer 8 was "four unaccounted of eleven". It is
**five of twelve**, the counter now reconciles exactly, and the cause is the two silent displacement paths rather than an
unknown one. That correction is in the audit response and in `DEV-020`, not only here.
