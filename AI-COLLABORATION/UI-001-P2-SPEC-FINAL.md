# UI-001-P2 — the final specification pass

Six points from `AUD-019`, answered as specification. Two of them (occupancy, connectivity) are now **measured** rather
than argued, because the saved world carries real `cover` arrays and the answer was one script away. Nothing here is
implemented; `SAVE_VERSION` stays 2 and no audit item is closed.

---

## 1. Per-lineage eviction identity — a tombstone, and four honest states

**The defect.** `dropped` is a global counter. "One entry was evicted" cannot tell lineage 42 (which never had a shape)
from lineage 57 (whose entry was evicted). The display would have claimed knowledge it does not have.

**The fix.** Eviction leaves a **tombstone**: `deadLines.tomb = { id: Uint32Array, why: Uint8Array, seq: Uint16Array }`,
capped at 256, plus `tombDropped`. `why` is `1` for a chain eviction and `2` for a shape-only eviction; `seq` is the
eviction number, so the order is recordable and deterministic. Cost: **1,792 B** at the cap. When the tombstone ring
itself overflows, `tombDropped` counts it — and that is exactly the case where the lens must stop claiming to know.

Four states, and the lens picks one from data alone:

| State | Test | What the lens says |
| --- | --- | --- |
| `held` | in `chain`, has a shape | the name, the dates, its last range drawn |
| `chain only` | in `chain`, no shape | the name and dates, "its last range was not kept" |
| `evicted` | in `tomb` (and not in `chain`) | the name, "its record was evicted" — **per id**, from the tombstone |
| `unknown` | in `histNames` but neither `chain` nor `tomb` | the name, "there was a record; it is no longer known what became of it" |
| `never recorded` | absent from every collection, **and** `namesDropped === 0`, **and** `tombDropped === 0` | "never recorded" — it never lived through a record |
| `unknown` (evidence lost) | absent from every collection, and either loss counter is `> 0` | "whether it was ever recorded cannot be determined" |

`histNames` is what makes the last two distinguishable: it is written by `recordYear` for every lineage alive at a
record (`sim.js:1713–1719`), so its presence means "this lineage existed at a record" and its absence means "it did not".
Without that, absence would be undecidable — which is the trap the earlier draft fell into.

**Overflow degrades to `unknown`, never to `never recorded`.** When `tomb` is full the oldest tombstone is dropped and
`tombDropped` increments; that id becomes `unknown`. The same applies to the ledger's own trimming: an entry the ledger
evicted is `unknown`, not `never recorded`. This is the whole point of the state — no counter and no eviction may turn a
real record into "there was never anything here".

**Names are bounded by refusing new ones, not by deleting old ones.** `histNames` is capped at **1,024 keys** (≈16 KB at
≈16 B a key, and names are text, so they compress). At the cap, new names are simply not stored; those ids go to
`nameLost` (a ring of 512 ids, 1 KB) and `namesDropped` counts the rest. Deleting a name is exactly what would manufacture
a false `never recorded`, so deletion is prohibited rather than merely discouraged.

**Absence only proves absence when nothing has been lost.** `nameLost` and `tomb` both overflow, and a global counter
cannot name the id it dropped — so once `namesDropped > 0` or `tombDropped > 0`, an id found in no collection is
`unknown`, never `never recorded`. `unknown` then has two sentences: "there was a record; what became of it is no longer
known" when the id was named, and "whether it was ever recorded cannot be determined" when the collection that would
have held the name has lost entries. One state code, two renderings, each tied to its evidence
(`UI-001-P2-ADDENDUM-DATA-INTEGRITY.md` §A).

**The rule that follows:** the word *evicted* is used **only** when the tombstone says so, and *never recorded* **only**
when the absence of a name is itself evidence. Everything else is `unknown`. A global count is never used to explain an
individual.

**Test — `t_hist_states`:** one lineage per state, each overflow forced at a cap of 1; assert no id becomes
`never recorded` after having been `evicted` or `unknown`; assert `tomb.length <= 256`, that the active ids are
unique, that `why` is 1 or 2, and that every slot at or beyond `tomb.length` is zero; and assert
`names + nameLost + namesDropped` reconciles.

**Test — `t_hist_evict` (extended).** Build four lineages that reach the four states, force eviction with caps of 2, then
assert each renders its own state and that no id is labelled `evicted` without a tombstone entry; assert the four
structural facts above. No counter is reconciled here — see the note that follows.

**Note — why no counter is reconciled.** Five quantities must be kept apart: an **eviction event** (a record leaves the
shape archive, `why = 2`, or the chain archive, `why = 1`, and a tombstone is written); an **admission** (a tombstone for an
id not currently in the ring); a **replacement** (a tombstone for an id already present, moved to newest, admitting
nothing); a **ring drop** (`tombDropped`); and the **length**. `tomb.length + tombDropped` equals cumulative admissions only
while the drop counter is unsaturated and is a lower bound after that, so it does not equal an event count in general.

No persisted counter counts eviction events: the earlier assertion `tomb.length + tombDropped === deathsEvicted` is
**withdrawn**, and a shape-only eviction may name a living lineage, so no bound on the ring follows from the death counters
either. The identities `L = A - D`, `L + T = A` (unsaturated) and `L + T < A` (saturated) are **test-side** obligations on
the algorithm, not save validation. Boundaries are unchanged: `SAVE_VERSION` is 2, and this note adds no field and no
format (`UI-001-P2-DESIGN-RESOLUTION-7.md` §1–§4).

## 2. Schema reconciliation — one structure, and the rule for what may be edited

Every stale reference in the live specification, found by searching the whole folder rather than the correction doc:

| Where | Was | Now |
| --- | --- | --- |
| proposal §10 | `histShape.from` | `histShape.firstYear` and `firstGeo` |
| proposal §10 | `histShape.rows[i].y` | the row's own `y` (the ring row carries the clock; the shape columns carry the numbers) |
| proposal §10 | `deadLines.rows` vs the counters | `deadLines` retention vs the death counters |
| audit §1 | "the nine numbers of answer 4" | the ten numbers (§4 there) |
| corrections C1 | "nine … plus `patches`" | consistent with the ten-number row |

**The canonical block**, which every other document now refers to rather than restating:

```
histShape = { v: 1, firstYear: <year>, firstGeo: <geoYears>, n: <proposed>, cols: { '<kind><id>': { <10 fields> } } }
deadLines = { chain: [...], shape: [...], tomb: { id, why, seq }, dropped, droppedProtected,
              deathsTotal, deathsRecorded, deathsRetained, deathsEvicted, tombDropped }
```

**Validation at load, and where the expected count comes from.** The row count is **not** inferred from the arrays being
checked. The count is the ring's **own** `n` (`0 ≤ n ≤ 40`, `n ≤ hist.length`), and every column is exactly `n` long —
**not** `hist.length`, which at migration can already hold 40 rows from before `firstYear` while the ring holds none.
`firstYear` is the permanent recording-start year (proposal §13.2), and it is not compared with `hist[0].y` at all: a
wrapped ring's oldest row is a later record, and a pre-migration row is an earlier one. The first record ever written does
relate to the marker — `y === firstYear` for a migration between years, `firstYear − yearStep()` for a resumed year
(`sim.js:1721`, clock advanced at `1747`) — but that is a writer property, tested there, never asserted at load. `hist` is the world's existing per-year record — `recordYear()` writes once per simulated year and keeps
the last 40 (`sim.js:1703`, `1712`) — so it is both a count and a clock that the packed columns cannot influence. A
payload that shortens all ten columns equally therefore still fails, which a self-referential check would not catch. For
each entry the ten fields must be present exactly, each of its declared `$ta` type.

The codec as committed accepts even-byte truncation, trailing values and missing fields, and refuses only odd byte
counts and unknown types — five of seven malformed payloads pass today. `checkGame` gains these checks at the v3 migration. The nine `t_hist_*` tests in
`UI-001-P2-ADDENDUM-DATA-INTEGRITY.md` §C are the acceptance criteria for the version bump. **`n` is a proposed schema
addition awaiting the director's approval** — one byte, `0 … 40` — and the rest of the ring header is unchanged; it is not
both proposed and absent, and nothing here authorises it.

**`hist` must be validated before it is trusted as the count.** `checkGame` as committed never mentions `hist` or
`histShape`: its non-finite sweep covers typed arrays (`saves.js:194–195`), and `hist` is a plain array of objects. So the
v3 migration adds, as **fatal** checks: `hist` is an array of objects (absent is allowed only when `histShape` is absent
too, normalising to `[]`); every row has an integer finite `y` and finite `geo`; `y` strictly increases and its last value
does not exceed the planet's year; `hist.length ≤ 40`; consecutive `y` gaps no greater than 30, the pace's ceiling (`sim.js:3501`);
every column has exactly `n` entries with the ten fields, each of its declared type; `n ≤ hist.length`; `firstYear` an
integer no later than the planet's year; `firstGeo` an integer in `0 … geoYears`; neither marker ever null; and the ring's
row *i* is `hist[hist.length − n + i]`.

**Empty history, exactly.** The migration stamps integers, so the only empty-history state after it is: `hist` empty,
`firstYear = P.year`, `firstGeo = P.geoYears || 0`, `cols` empty — a world saved between migration and its first completed
year. The genuine uninitialised case is **absence**: a planet that has never simulated has neither `hist` nor `histShape`.
A present `histShape` with a null marker is refused; no valid save produces one. Also refused: any column with no rows, a
non-empty `hist` without `histShape`, `firstYear` later than the planet's year, and `firstGeo` beyond `geoYears`. No year
is invented and no row is fabricated. An empty `cols` with a non-empty `hist` is valid — years but no lineages (`frozen`
is the fixture) — and the validator must not confuse "no years" with "no life".

**What may be edited, and what may not.** Live specifications — the proposal, the audit response, the corrections, the
study's schema mentions — are corrected in place. **Dated message entries (`AUD-NNN`, `DEV-NNN`) are never rewritten**:
they are the record of what was said on that date, and editing them would destroy the only evidence that the
contradiction existed and was admitted. A later entry names what it supersedes; that is what `DEV-018` and this document
do.

**Test — `t_hist_schema_names`** (a documentation check, run like the others): no live document contains `histShape.from`,
`histShape.rows`, or `deadLines.rows`; the canonical block appears once, in the proposal, and every other mention is a
reference to it. It is a source-level check and says so.

## 3. Storage representation — packed, and the cost is now measured

**Decision: the packed 19-byte row.** Reasons, in order: it is what the schema's types already imply; `saves.js` writes
`i16`/`u16`/`u8` typed arrays natively (`TA`), so there is no custom codec; and it is **smaller in the file**, measured,
not projected — on real 40-record rings it costs **8,341–9,941 B** gzipped across three runs, against 13,461 B for Float32 on the
same records (1.35×)
(`UI-001-P2-VALIDATION.md` §6).

Measured with the real save encoder (`tests/cal/calib.js`, the fixture's own text, one ring appended, gzip):

| Representation | Raw | Base64 JSON | **Gzipped delta** |
| --- | --- | --- | --- |
| packed, 19 B, **real 40-record ring** (939 rows) | 17,841 B | ≈23,788 B | **+8,588 B — the figure to quote** |
| packed, 19 B, synthetic walk (pessimistic bound) | 18,240 B | ≈24,320 B | +15,377 B |
| Float32, 36 B, synthetic walk (measurement vehicle) | 34,560 B | ≈46,080 B | +22,177 B |
| the earlier summary-ring figure | 50,400 B | — | +5,891 B — **superseded** |

Three honesty notes, all needed:

- **The +5,891 B is not this ring's cost.** It came from a differently populated payload (the proposal's own log records
  that a zero-filled payload costs +219 B, which is a floor of the encoding, not a measurement of data). Any sentence
  quoting it as the cost of the chosen ring is wrong and has been corrected in the proposal.
- **The real ring is the better figure, and it is lower.** The fixture's planet was run forward 40 years with each
  lineage's shape computed from live `cover` at every record, then packed exactly as specified: **939 rows, 17,841 B raw,
  +8,588 B gzipped**. Real shapes are temporally correlated in a way a synthetic walk is not, so the walk over-estimated
  by about 7 KB. Both are labelled by payload; only one should ever be quoted as the cost.
- **The comparison between representations is the robust part**: packed is 16.3 KB smaller raw and 6.8 KB smaller gzipped
  than Float32 for the same data, and that ordering will not reverse because of entropy.

**Test — `t_hist_schema` (extended):** the serialised ring is exactly `19 × rows` bytes; a saved and reloaded ring is
byte-identical; and the save's gzip delta is recorded in the test's NUMBERS output, so a regression in size is visible
rather than discovered by a player whose slot filled up.

## 4. Event identity — the lineage id, and nothing new

**Definition.** `event` **is the lineage's own id.** No new counter.

- **One counter already spans all three kinds**: `_spId` is used for plants (`sim.js:1850`), animals (`2156`), daughters
  (`2584`) and fungi (`3954`), so an id is unique across `species`, `fungi` and `animals`.
- **It survives save and load**: `snapshot()` copies every own non-function field (`sim.js:2905–2909`), `_spId` included,
  and `restore()` writes them back — so a reloaded world continues the sequence rather than restarting it.
- **It is not reused for a recorded lineage**: `_spId--` appears only on abandoned creations
  (`3802, 3878, 3901, 3922, 4167, 4238, 4245, 4403, 4411`), which never joined an array and were therefore never
  recorded. The number is handed to the next attempt; no death event exists for the attempt that was thrown away.
- **Mass removals keep one event each.** `killLineageAt` removes a subtree: each removed id gets its own `event`, and all
  of them carry the same `group` (the top lineage's id). The lens can say "five wiped out together" without collapsing
  five identities into one, which is the failure mode a shared event id would create.

So `sp.death = { y, geo, event: sp.id, group: <id | 0>, recorded: true }`, and the ledger entry carries `event` too.

**Test — `t_hist_event_id`.** Four assertions: (a) no two death events share an `event`; (b) every `event` equals the id
of a lineage that is absent from all three arrays; (c) after save → load, an already-dead lineage's `event` is unchanged
and a newly dead one gets an id above every previously used one; (d) `killLineageAt` on a five-lineage subtree produces
five distinct events sharing one `group`. (d) is the one that fails if someone shortcuts by using the group id as the
event.

## 5. Animal history — population is not range, and the lens will say so

Animals have `pop` and `share` per record in the ring, plus `histDiet` (diet, land-or-sea). They have **no `cover`
array**, so they have no geography to record. The lens must not blur this.

| Group | What the ring holds | What the lens may show | What it may not |
| --- | --- | --- | --- |
| plants | `cells`, `shareBp`, centroid, bounds, spread, patches | range over time, on the map, with the ten numbers | — |
| fungi | the same | the same | — |
| animals | `pop`, `share`, diet, land/sea | a **population** series, and a share-of-habitat series | any map, any range, any "where", any shared legend with the plants |

Three interface rules follow, and they are binding:

1. **Animal rows are not plotted on the geographic views.** They appear in a separate panel headed "population, not
   range", with the reason in one sentence: animals are counted, not mapped.
2. **The three groups are labelled, never merged** in a single count of "lineages with history". A summary that says
   "35 lineages recorded" while 11 of them have no geography is a claim the data does not support.
3. **The audit table gets a third column**: group, and whether geography exists for it — the same counted-versus-named
   discipline the prototype already applies to deaths.

**Test — `t_hist_animal_label`** (renderer-level, model-checkable): given a ring with plant, fungus and animal ids, the
animal ids produce no map series and do appear in the population panel; no axis label on the animal panel mentions range
or cells.

**Still open, and named rather than solved:** whether the Evolution lens should attempt an animal *range* at all in a
later version (it would need a new recorded field, not a reinterpretation of `pop`). That is a director's decision, not
a specification detail, and nothing here depends on it.

## 6. The two choices, now measured

`tests/cal/calib.js` reads the fixture's live `cover` arrays: 144 × 72, **24 cover-bearing lineages** (14 plants,
10 fungi), union-find components on the wrapped grid.

| Threshold | Occupied cells | vs `OCC=0` | Lineages losing >10% | 4-vs-8 patch difference | Lineages where it differs |
| --- | --- | --- | --- | --- | --- |
| 0 | 19,444 | — | — | 36 patches | 12 of 24 |
| **0.001 (chosen)** | **19,216** | **−1.17%** | **1** | 36 patches | 12 of 24 |
| 0.01 | 17,180 | −11.64% | 9 | 77 patches | 17 of 24 |

**Across nine living fixtures** (`calib2.js`): `0.001` removes 0.44–3.19% of occupied cells with at most **one** lineage
per world moving by more than 10%; `0.01` removes 4.19–15.77% and moves up to ten. That is the same conclusion on every
world, not one.

**Occupancy: 0.001, and the evidence is that the choice barely matters below 0.01.** Between 0 and 0.001 the count moves
1.17% and one lineage moves more than 10% — so 0.001 removes stray single cells without changing the picture. At 0.01 the
count moves 11.64%, nine of 24 lineages shift by more than 10%, and the connectivity sensitivity more than doubles
(36 → 77): a threshold that high does not merely filter noise, it manufactures fragmentation. A threshold nobody can
defend is worse than none; 0.001 is defensible and, more importantly, *insensitive*.

**Connectivity: 4, and now the simulation itself decides it.** Plant, animal and fungus spread all average the four
orthogonal neighbours and never the diagonals (`sim.js:2034`, `3676`, `4074`), so a range the model treats as continuous
is one joined edge to edge. The lens using 4-connected is not imposing a stricter convention on the data — it is using
the model's own definition. Other processes read a neighbourhood *with* diagonals — territory (`3066`), animal food
(`3349`), tides (`4837`), flow (`4928`) — but they query a range rather than build it; a shape is what growth built. The
lens states which rule it uses, because the same map is 1 patch or 5,184 depending on it
(`UI-001-P2-FINAL-VALIDATION.md` §5). The rules disagree for **10 to 21 lineages per world** (42–100% of them), so the decision is
real, and it now has a principled answer rather than a preference. (The correction pass chose 8 without evidence; the
measurement reversed it, and the reversal is recorded rather than quietly applied.)

**Calibration test — `t_hist_calib`.** Runs the same comparison on three fixtures plus five synthetic worlds (one blob,
two blobs, a full-latitude band, a seam-crosser, a diagonal-only pair) and **fails if the implementation's rule differs
from the specified one** — the point is not to re-pick the numbers, it is to make sure the code and the document agree.
The synthetic diagonal pair is the case that separates 4 from 8 with no ambiguity.

**What the numbers cannot say:** one world. 24 lineages, one planet, one moment. Whether 0.001 holds for a primordial
world with a single shore mat is untested, which is why the test runs on three fixtures and reports the per-world figure
instead of asserting a global constant.

## 7. Browser-rendering statements, reconciled

Three different claims were live in the documents, and only one of them was current:

| Claim | Status |
| --- | --- |
| "the game page's renderer segfaults here" | **true of this VM's local Chromium** (`SEGV_MAPERR`, headless shell and full build) — an environment fact |
| "the game page cannot render in the cloud browser" | **false**, and corrected: it loads and runs (year 2, canvas 1095 × 822, no console errors) |
| "no frame time exists for the current build" | **still true** — the cloud browser renders but has no timing harness, so the director's baseline is unmet for a different reason than the one stated |

Fixed in the proposal §8 and in `PLAYTEST-SCENARIOS.md` §2, where the playtester was being told the page segfaults and to
treat a render as surprising. It is not surprising: it renders. What has never happened is a *timed* run.

## 8. Decisions still needing the director

1. **Occupancy 0.001** — measured as insensitive below 0.01; confirm the constant.
2. **4-connected patches** — measured as differing for half the lineages; confirm the rule (it reverses the correction
   pass's choice).
3. **Packed 19-byte representation** — measured at +15,377 B gzipped against +22,177 B for Float32; confirm the choice,
   since it fixes the save's growth.
4. **Animal lens treatment** — population-only panel, no geography. Confirm, or ask for an animal range field (which
   would be a new recording, not a schema tweak).
5. **Tombstone cap 256** (1,792 B) — confirm, or pick a different bound.
6. **Implementation authorisation itself** — not requested here, and not implied.

## 9. What this pass does not do

- No implementation. No save-version change. No simulation, RNG, hash or rendering change.
- **Answer 8 remains unanswered**: four of eleven animal deaths in the sampled world are still unaccounted for, and the
  measurement that would name them has not been taken. C7 and `t_hist_exactly_once` make the invariant testable; they do
  not make it true.
- No audit item is closed. Every row above is a specification awaiting review, and the only thing that closes one is a
  measurement or a passing test on a named commit.
