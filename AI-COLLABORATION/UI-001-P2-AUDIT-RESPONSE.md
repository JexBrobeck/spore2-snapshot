# UI-001-P2 — the audit response

Answers to the nine questions in `AUD-017`, one section each, in the auditor's order. Written for review, not for
approval: **nothing here is implemented**, and no audit item is closed. The proposal being answered is
`UI-001-P2-DATA-PROPOSAL.md`; its §13 settled four earlier questions and does not stand in for these nine.

Each answer has the same five parts:

- **Proposed behaviour** — what the code would do, including the edges.
- **Code and data** — the functions and fields it touches, with line numbers as of `1fffe39`.
- **The test that would falsify it** — named, and stated so that a wrong implementation fails it.
- **Measured or proposed** — which parts are numbers I ran, and which are design.
- **Unresolved risk** — what I have not settled, rather than a claim that nothing is left.

---

## The one finding that shapes all nine answers

**Today the ledger records plant and fungus deaths not at all, and animal deaths only sometimes.**

| Death path | Code | `extinct` ledger entry? |
| --- | --- | --- |
| Animal starves out (`sp.low >= 4`) | `sim.js:3765–3778` | **yes** — the only writer |
| Plant starves out (`sp.low >= 4`) | `sim.js:4284–4292` | no — counter only |
| Plant displaced at `MAX_SPECIES` | `sim.js:≈4408–4416` | no |
| Fungus displaced at `MAX_FUNGI` | `sim.js:≈4268–4272` | no |
| `killLineageAt` wipes a lineage and its descendants | `sim.js:≈4577–4590` | no — a `note()`, not an entry |
| `designAt` displaces the rarest lineage | `sim.js:≈4720–4734` | no |

On the saved world I measured (`ancient.s2w.txt`), the ledger holds **7 `extinct` entries against 33 deaths — 10 plants,
11 fungi, 12 animals** (the order here was wrong in an earlier draft; measured again and corrected in
`UI-001-P2-FINAL-VALIDATION.md` §4). So it names 7 of 11 animal deaths and none of the other 22. The number of deaths is a counter
(`this.extinct`, `this.fExtinct`, `this.aExtinct`), not a record: it cannot be decomposed afterwards, which is the whole
reason for recording shapes.

Two consequences, both of which the answers below depend on:

1. **"Exactly once" is not a property the current code has, for any kind.** It has to be built, and its test has to cover
   every path in that table, not just the one that writes an entry today.
2. **A death and the year's record are ordered.** Deaths happen inside `evolvePlants` / `evolveAnimals` / the design
   paths, which all run *before* `recordYear()` in the year's stages (`sim.js:1640–1670`). So a lineage that dies in year
   *Y* has **no row for year Y**: its last recorded row is year *Y−1*.

---

## 1. Archive eviction and ancestry references

**Proposed behaviour.** Two rings, both bounded, both saved:

| Ring | Entry | Cap | Eviction order |
| --- | --- | --- | --- |
| `deadLines.chain` | `id, parent, name, born, bornGeo, died, diedGeo` | 256 | oldest death first, among entries **no living lineage descends from** |
| `deadLines.shape` | the ten numbers of answer 4, for one year | 64 | same rule, same order |

- **Protected while referenced.** Before an eviction, walk every living lineage's `parent` chain (`parent` is an id,
  `sim.js:1850–1853`). An entry on any such chain is not evictable, so an ancestor of a living lineage always survives,
  however old. The protection is recomputed when an eviction is needed, not stored.
- **Unprotected, oldest death first.** Ties broken by id, so the order is deterministic.
- **A reference to an evicted entry renders as `gone`**, and the rule is *stored fact versus inference*, not *present
  versus absent*: a name written down at the time — the child's `parentName` at birth, or `histNames[id]` while the
  lineage was alive — is historical data and may be shown; a name derived from another id, from a pattern, or by
  inference may not, ever. So `gone` shows a name **and nothing else**: no shape, no dates, no parent link, plus which
  of the two reasons applies (evicted, or never recorded). Nothing is joined by a dashed line that the data does not
  contain. (`Ledger.chain()` already models the same thing for trimmed causes: `{missing: id}`.)
- **Eviction is announced in the data**, not silent: `deadLines.dropped` counts it, and the lens says "N older lineages
  were dropped from the record" when it is non-zero.
- **Names are the real growth problem.** `recordYear` writes `histNames['p'+id]` and friends every year and never trims
  it (`sim.js:1713–1719`); `histDiet` *is* trimmed, to 200 ids still in the ring (`sim.js:1723`). 79 keys / 1,282 B today
  is small, but it is unbounded and includes towns (`'t'+id`). Proposal: trim names by the same rule as `chain` —
  reachable from a living lineage, or present in `chain`, `shape`, `hist`, or the ledger — and record the eviction count.

**Falsifying test — `t_hist_evict`.** Build a world, let one lineage outlive its parent and grandparent, then force
eviction by lowering both caps to 2. Assert: (a) the living lineage's parent chain still resolves; (b) every parent edge
rendered is either a `chain` entry or labelled `gone`; (c) no name is rendered for a `gone` id; (d) `dropped` equals the
number of evicted entries; (e) running the eviction twice gives the same survivors (determinism). A single invented name
fails (c) — that is the point of the test.

**Measured or proposed.** Measured: 79 name keys / 1,282 B; 145.6 B per chain entry → 9,315 B for 64; the ledger's own
trimming behaviour. Proposed: protection, caps, `dropped`, name trimming.

**Protection is a priority, not an immunity** (the rule proposal §13.1 already had, which the first draft of this
answer contradicted): unprotected entries are evicted first; when none is left and the cap is still exceeded, the
**oldest protected** entry goes, `droppedProtected` counts it, and the lens shows `gone` plus "M of the dropped were
ancestors of living lineages". The decision is taken, not deferred: a bounded record that admits a gap is the design; an
unbounded one cannot be saved.

**Unresolved risk.** None left in the policy itself. What remains is a measurement: how often `droppedProtected` would
be non-zero at the real caps in a long world. That is worth knowing before the numbers 256 and 64 are fixed.

## 2. Meaning and timing of the last recorded shape at extinction

**Proposed behaviour.** At the moment of removal, before the splice:

- stamp `died = this.year`, `diedGeo = this.geoYears` on the lineage being removed;
- compute its nine numbers **from the live `cover` as it stands at that instant**, and store them in
  `deadLines.shape` with `year = this.year`;
- then remove it.

That shape is "the state that caused the death", captured where the death is decided, which is what D-003 asks for. It
is not the last ring row, and that distinction matters:

- the last ring row for a lineage that died in year *Y* is **year Y−1** (ordering, above);
- at the 1-million-year pace, one ring row is **1,000,000 years** — so "the last row before extinction" can be a million
  years stale, and calling it "its range when it died" would be false;
- the captured shape is exact, and is labelled with its own year, so the lens can say "last range recorded in year Y
  (geo G)" rather than implying it is the pre-death state by accident.

**Code and data.** Removal sites: `sim.js:3765–3778` (animal), `4284–4292` and `≈4408–4416` (plant), `≈4268–4272`
(fungus), `≈4577–4590` (`killLineageAt`, which removes a whole subtree and must therefore capture one shape per removed
lineage, in the same tick), `≈4720–4734` (`designAt`). `cover` is a per-tile array of shares, overwritten in place each
year (`growPlants`, `sim.js:≈2450–2470`).

**Falsifying test — `t_hist_lastshape`.** Kill a lineage deliberately in year *Y*. Assert: `died === Y`; the stored shape
equals a shape recomputed from a `cover` snapshot taken in the same tick; the ring's last row for that id is year *Y−1*
or absent (never year *Y*); and the renderer prints the captured year, not "when it died".

**Measured or proposed.** Proposed entirely — no capture exists yet. Measured: the stage order that makes the ring one
year stale, and the 40-record / variable-interval arithmetic.

**Unresolved risk.** `killLineageAt` removes up to 20 generations of descendants in one call. Capturing 20 shapes at one
instant is fine, but they will all share a death year and the same cause, and the lens must not present that as 20
independent extinctions. I would store the cause as one event with N members, and say "N lineages wiped out together".

## 3. Circular centroid validity and the concentration threshold

**Proposed behaviour.** The centroid is a mean of unit vectors, weighted by each tile's cover:

- `cos = Σ(w·cos λ)/Σw`, `sin = Σ(w·sin λ)/Σw`, where λ is longitude in radians and `w = cover × cos φ` (φ = latitude),
  so a tile near the pole does not count as much as one at the equator;
- **concentration** `R = √(cos² + sin²)` ∈ [0, 1] — how far the weighted mass sits from being spread evenly round the
  globe;
- **circular spread** `σλ = √(−2 ln R)` radians, capped at π (a full turn), reported in degrees;
- mean latitude uses **the same weight and the same denominator as 4 and 5** — `lat = Σ(w·φ)/Σw` with `w = cover × cos φ`
  — reported in degrees. It is not an arithmetic mean of φ; an unweighted mean would let one polar tile outweigh a
  tropical range. `latMin`/`latMax` are the only unweighted numbers here, because "how far it reaches" is a question
  about extent, not mass.

Thresholds, and what the renderer is allowed to do:

| `R` | Meaning | Drawn |
| --- | --- | --- |
| ≥ 0.5 | concentrated | a **point** mark at the centroid, with the range drawn as its patch |
| 0.15 – 0.5 | partly spread | an **arc** of ±σλ about the centroid, with σλ printed |
| < 0.15 | worldwide / no centre | **no point at all**: "spread around the world; no single centre" (σλ is meaningless here) |

`R` is also a validity check on the *mark*, not just a display toggle: a centroid with `R < 0.15` is a number that would
be actively misleading if plotted, which is why it is suppressed rather than drawn dimly.

**Code and data.** Nothing computes this today: `sp.share` is a single fraction (`sim.js:≈3745` sets it against
`landA`/`seaA`), and `cover` is per tile. New pure function `shapeOf(cover, W, H)` over the existing arrays; no change to
how `cover` is grown.

**Note on the denominator.** `share` is a fraction of *its habitat* — land for land plants, sea for sea plants
(`sim.js:≈3746`, `sp.share = A ? sp.share / A : 0`) — which is not the same denominator as the planet. The shape must
therefore store the habitat's tile count for that row (`habCells`) or the number is uninterpretable. The nine numbers
include it for this reason.

**Falsifying test — `t_hist_shape`.** Synthetic covers, asserted exactly:

1. two equal patches at opposite longitudes, one latitude → `R ≈ 0`; renderer must print "no single centre" and draw no
   point;
2. a band covering every longitude at one latitude → `R ≈ 0`, `lonSpread ≈ 360`, `latMin = latMax`;
3. one small patch → `R ≈ 1`, `lonSpread` near 0, `cells` exact;
4. a band crossing the seam (longitude 143 → 0) → `patches === 1`, `lonSpread` small; a naive non-wrapping count gives 2
   and fails;
5. the polar case: a cap around the pole → weighted centroid stays finite, and `R` does not exceed 1.

A test that only checks "a point appears" would pass on a broken implementation; these assert the numbers.

**Measured or proposed.** Proposed formulas (standard circular statistics). Measured: longitude genuinely wraps in this
grid (`((ki+di+W)%W)`), and **26 of 35 lineages touch both edges** of a 144 × 72 map — so case 4 is the common case, not
an edge case.

**Unresolved risk.** The 0.5 / 0.15 thresholds are a judgement, not a measurement: they are chosen so the three states
are visibly different, and they should be checked against real worlds before being fixed. Also `σλ` from `R` assumes a
roughly circular (von Mises) distribution; for a lineage split across two opposite patches, `R ≈ 0` and `σλ` saturates at
180° — the cap makes it honest but uninformative, which is why that case says "no single centre" instead.

## 4. The nine-field schema, units, and calculation semantics

One shape row, per lineage, per recorded year. Integers only, so a save writes bytes and not JSON numbers — this is the
storage decision that makes 40 rows affordable.

| # | Field | Type | Unit / scale | Meaning |
| --- | --- | --- | --- | --- |
| 1 | `cells` | `Uint16` | tiles | tiles with `cover ≥ OCC` (`OCC = 0.001`): the **occupied range** |
| 2 | `shareBp` | `Uint16` | 1/10,000 of habitat | `Σcover / habCells × 10,000`: the **coverage** — what `sp.share` means |
| 3 | `habCells` | `Uint16` | tiles | the denominator: land, sea, or all tiles |
| 4 | `cos` | `Int16` | ×10,000 | `Σ(w·cos λ)/Σw`, `w = cover × cos φ` |
| 5 | `sin` | `Int16` | ×10,000 | `Σ(w·sin λ)/Σw`, same `w` |
| 6 | `lat` | `Int16` | ×100 (0.01°) | `Σ(w·φ)/Σw`, same `w` and the same `Σw` as 4 and 5 |
| 7 | `latMin` | `Int16` | ×100 | southernmost occupied tile — unweighted extreme |
| 8 | `latMax` | `Int16` | ×100 | northernmost occupied tile — unweighted extreme |
| 9 | `lonSpread` | `Uint16` | ×10 (0.1°) | circular spread, 0–3600, from `R` |
| 10 | `patches` | `Uint8` | count | **4-connected**, longitude-wrapped, 255 = "255 or more" |

**19 bytes a row** (2 + 2 + 2 + 2 + 2 + 2 + 2 + 2 + 2 + 1). Twenty-four cover-bearing lineages (14 plants, 10 fungi) ×
40 records × 19 B = **18,240 B raw**. The earlier version of this section said 28 B and 26,880 B: both were wrong — nine
16-bit fields are 18 B, and the 12 B of year fields I had added belong to the ring row, not to each shape.

Three separate costs, which must not be quoted as one:

| Cost | Figure | How known |
| --- | --- | --- |
| raw typed arrays | **18,240 B** | arithmetic on the declared types |
| in the save's JSON tree | **≈24,300 B** + ~24 array headers | base64 is 4/3 (`$ta`/`d`, `saves.js`); derived, not measured |
| compressed in the file | **unmeasured** | the summary-ring precedent is +12 %, suggesting 21–24 KB — an estimate, not a figure |

Semantics that the numbers depend on, stated so a test can disagree with them:

- **`cells` counts tiles, not area.** A tile is a tile whatever its latitude; reporting it as area would need the cosine
  weight, and that is a rendering choice, not a stored fact.
- **Coverage is not occupancy, and neither stands in for the other.** `cells` says *where*; `shareBp` says *how much*.
  A lineage can hold its `cells` steady while `shareBp` falls — that is thinning, and it must render as thinning. The
  previous draft defined `share = cells / habCells`, which would have made a tile with 0.001 cover indistinguishable
  from one with 1.0 and redefined the game's own `sp.share` without saying so.
- **Zero-cover lineages do not exist in a row.** A lineage present in the ring with no tiles would have `cells = 0`,
  which is indistinguishable from "not recorded"; so a row is only written for a lineage that was alive at that record,
  and absence means absent.
- **Fixed point, round-half-away-from-zero**, and `-0` is normalised to `0` — the same rule `recordYear` already applies
  for the same reason: a save writes `0` for `-0`, so a loaded world would otherwise hash differently (`sim.js:1714`).
- **Saturation, not overflow**: `share` clamps to 10,000; `patches` (below) clamps to 255 and sets `patchesCapped`.

`patches` **is stored**, and the earlier claim that it could be derived from the other nine was simply false: a cell
count, a centroid, two bounds and one spread do not determine connected components, and two distributions with identical
aggregates can have different counts. Its rule is written down because the rule changes the number — **4-connected**, on
the map's own wrap `((ki+di+W)%W)`, saturating at 255. Measured on the saved world, 4- and 8-connectivity disagree for
**12 of 24 cover-bearing lineages** (36 patches in all), so this is not a cosmetic choice: two ranges that touch only at a
corner are two ranges. The correction pass chose 8-connected without evidence; the measurement reversed it
(`UI-001-P2-SPEC-FINAL.md` §6).

**Falsifying test — `t_hist_schema`.** For a world run 100 years: every row's `cells` equals a fresh count of tiles with
`cover ≥ OCC`; `shareBp` equals `Σcover / habCells × 10000` independently recomputed; a cover-halving test keeps `cells`
and halves `shareBp` (this is the one that fails if the two are conflated); every value is within its type's range (no
wrap); the serialised length is 19 × rows exactly; a reloaded row is byte-identical; no row is written for a dead
lineage. Type-range checks catch the classic bug — `Uint16` wrapping at 65,536 would be invisible in a visual check.

**Measured or proposed.** Proposed: the fields, types and semantics. Measured: 33,306 non-zero cover cells (9.2 % of
362,880) on the saved world, so `cells` is far below `Uint16`'s limit today; packed cover is 199,836 B, which is the
number the schema is trying to avoid re-saving every year.

**Unresolved risk.** **The gzip gain is not measured.** Typed arrays of coordinates compress poorly, and the earlier
summary ring measurement gives a warning: 50,400 B typed became only **+5,891 B gzipped** over the existing save — about
12 %, not the 4× one might hope. If the shape ring behaves like that, 18,240 B raw — ≈24,300 B once base64 — may cost ~21–24 KB in
the file. That is
acceptable, but it should be measured before the recommendation quotes a saving.

## 5. Sampling alignment with births, deaths, and record years

**Proposed behaviour.** One row per completed year, written by the existing `recordYear()`, at the instant it already
writes the ring:

- `y = this.year − this.yearStep()` — the year just lived (`sim.js:1721`), not the calendar's new year;
- `geo` = the row's own `this.geoYears` (cumulative geological years at that record, `sim.js:1721`), so **the interval
  between rows is the difference of two `geo` values**, and it is not assumed constant: changing the pace mid-run
  changes it, and the UI must read each row's own delta;
- **births** appear in the row of the year they were born in, if they survive to `recordYear` — `born` is `this.year` at
  creation (`sim.js:1852`), and `makeSpecies` runs inside the year's growth stages, before `recordYear`;
- **deaths** are stamped in the same year they happen, and that year has no row for the dead lineage (answer 2), so
  `died > lastRow.y` always, by exactly one record.

The consequence to state plainly: **a lineage born and displaced within one year never appears in any row.** At the
1-million-year pace that is a lineage existing for a million years and leaving no trace in the series. The lens must say
"lineages can be born and lost between records" — which is why the death record is separate from the series and why
counted deaths are shown beside named ones.

**Falsifying test — `t_hist_align`.** Over 200 years at each of the six paces, assert: every id in a row was alive at
that record; `died` for every death is a year with no row for that id; consecutive `y` deltas equal the pace's step and
consecutive `geo` deltas equal `p.geo` **or**, where the pace changed, the delta equals the new pace from the change
onward; and a forced mid-year save/load produces no duplicate and no missing row. The last clause is the one that catches
resume bugs, and it must be run, not reasoned about.

**Measured or proposed.** Measured: the stage order and the `y`/`geo` expressions; the pace ladder (1 / 2–30 / 1 million)
and that 40 records span 40 years at Off and 40 million years at the deepest pace. Proposed: the alignment invariants.

**Unresolved risk.** `recordYear` is called from two different stage lists (`_yearStages` and `_yearStages60`), and a
save resumed mid-year finishes its work through `_resumeJob` (`sim.js:≈1730`). If a row is added at a third call site by
mistake, the series silently doubles. The test must assert **one row per year id**, not just "rows in order".

## 6. v2 → v3 migration guarantees

**Proposed behaviour.** `SAVE_VERSION` 3, with one migration step `MIGRATIONS[2]` (the existing loop requires each step
to advance exactly one version, `saves.js:migrate`):

- add `histShape = { v: 1, firstYear, firstGeo, cols }` — **the planet's own clock**, in both clocks it keeps. There is
  no index anywhere: a year and an array position cannot be confused, and `firstYear = null` says "no shape yet";
- add `deadLines = { chain: [], shape: [], dropped: 0, droppedProtected: 0, deathsTotal: 0, deathsRecorded: 0,
  deathsRetained: 0, deathsEvicted: 0 }`;
- **a name clash retired.** `Saves.open()` already returns `from` = the save version the world was upgraded from
  (`saves.js:migrate` returns `{ g, from: v0 }`). That `from` stays as it is; the shape record uses `firstYear`/`firstGeo`
  so the two can never be read as one thing;
- the lens prints "history begins in year *firstYear* (geo *firstGeo*)" rather than drawing an empty band as if the world
  had no life;
- **nothing is invented**: an ancestry edge exists only where `parent` was saved; a shape exists only from the year of
  migration onward; no death is back-dated from the counters;
- `checkGame` gains range and length validation for the new fields, in the same style as the existing lineage checks
  (`saves.js:checkGame`), because a corrupt shape ring must be refused at load, not halfway through a frame. **This is not optional:** the codec accepts an even-length truncated base64
  payload and yields a silently short array (`UI-001-P2-FINAL-VALIDATION.md` §6), so the length check is the only thing
  between a damaged file and a ring with missing rows.

**The identity hash.** `Saves.hash` walks every nested field (`saves.js:hash`), and `SKIP_TOP` excludes only `when`,
`settings` and `meta` at the top level — so **new planet fields change every fingerprint**. That is intended (a v3 world
is not a v2 world) but it must be its own commit with before/after hashes recorded, as in `ec3cc4e`, and the tests that
pin hashes must be re-cut deliberately, never loosened.

**Falsifying test — `t_save_v3`.** Three parts:

1. a v2 fixture migrates with `opened.from === 2` (the **save version**, not a row) and `histShape.firstYear === P.year`,
   plays 50 years, saves, reloads, and resumes with the same `fp` (D-004);
2. a native v3 world and a migrated v2 world, from the same seed, produce the **same summary and the same `fp`** after
   50 years — this is the test that proves migration did not change the future;
3. a hand-built ring with a value out of range is refused by `checkGame` with a readable reason.

**Measured or proposed.** Measured: `SAVE_VERSION = 2`, the single 1→2 step, the +1 requirement, `SKIP_TOP`, and that
`hash` visits nested fields. Proposed: the v3 step and its validation.

**Unresolved risk.** A v2 save's 40-row ring cannot be back-filled with shapes, and its dead lineages are gone. The
migration therefore starts a **partial** history, and the lens must be honest about the boundary ("recorded from year Y
onward"). A world upgraded after 10,000 years will look emptier than a world recorded from birth, through no fault of
the world. I do not think that is fixable; I think it must be *visible*.

## 7. Determinism and recording-on/off equivalence

**Proposed behaviour.** Recording draws no random numbers and changes no call order:

- `shapeOf` is pure arithmetic over `cover`; it calls nothing and mutates nothing;
- it runs **after** `computeStats()` and **before** the ring push, inside the existing `recordYear`, so no stage is added
  and no stage order changes;
- iteration is by array index and numeric id, never by object key order, so a save's field order cannot change a
  result (`Saves.hash` already sorts keys, `saves.js:hash`);
- `OFF.all` gates the whole recorder, and with it off the world must be **identical**, not merely similar.

**The one arithmetic hazard.** Use `Math.sqrt(c² + s²)`, not `Math.hypot`: `sqrt` is required to be correctly rounded by
IEEE 754, `hypot` is not, and implementations differ in the last bits. A last-bit difference in `R` can flip
`lonSpread`, and at a threshold boundary that flips a rendered mark — a cosmetic difference with a determinism smell.
Similarly, `Math.log` is not specified to be correctly rounded; the `−2 ln R` spread must be computed the same way on
every engine or accepted as a display-only value that never affects the world. It is display-only — but then say so.

**Falsifying test — `t_hist_det`.** Three assertions:

1. **on/off equivalence**: 300 years from one seed with recording on, and again with it off, with the new fields deleted
   from both before hashing — identical `fp` at 50 / 100 / 300 years;
2. **save/resume**: the same world saved and resumed at a random year matches the uninterrupted run's `fp`;
3. **repeat**: recording the same world twice gives byte-identical rings (catches `-0`, key order, and any accidental
   `rand`).

**Measured or proposed.** Measured: `recordYear` draws nothing; the stage list order; `hash` sorts top-level keys and
skips only three names. Proposed: the recorder's purity and the `sqrt` rule.

**Unresolved risk.** `Math.log` and `Math.cos/sin` in the centroid are engine-dependent in their last bits. If the
stored integer is the rounded value at ×10,000, a last-bit difference almost never crosses a rounding boundary — but
"almost never" over millions of years and thousands of lineages is not "never". The honest options are (a) accept
display-only divergence and never let a shape value feed the world, or (b) store the value computed by one canonical
routine and compare across engines in CI. I recommend (a) plus a test that a shape never enters `hash` semantics beyond
its own storage.

## 8. Exactly-once plant and fungus extinction ledger semantics

**Proposed behaviour.** Exactly-once is made structural, not promised:

1. **One removal helper per kind** — `removeLineage(P, kind, id, cause)` — which is the only code that splices a lineage
   out of `species`, `fungi` or `animals`. It (a) stamps `sp.death = { y, geo, event, recorded: true }` once and refuses
   to stamp twice (`if (sp.death !== undefined) return` — **presence, not truthiness**: year 0 is a real year and `0` is
   falsy), (b) captures the shape, (c) writes **one** ledger entry with a `cause` from a closed set, (d) then splices.
2. **Every path in the table above routes through it** — starvation, `MAX_SPECIES`/`MAX_FUNGI` displacement, `designAt`,
   and `killLineageAt` (once per removed id, with one shared event id).
3. **The entry names the cause precisely**: starvation, displaced by a newcomer, designed away, wiped out by the player.
   Today's single sentence — "fewer than 1 in 10,000 of the planet for four years running" (`sim.js:3772`) — is true of
   one path and would be a lie for the others.
4. **`passOn` keeps its meaning.** A lineage that dies leaves descendants carrying its numbers; the death entry is about
   the lineage id, not the name, so a name appearing in two entries is possible and must be rendered with ids.

**Falsifying test — `t_hist_exactly_once`.** Two parts, and both are needed:

1. **At the event**: every removal stamps exactly one `death` with an **event id**, writes exactly one `extinct` entry
   carrying that event id, and never writes a second for it — checked at the moment of the event, not by a total. Plants
   and fungi must appear (today they never would, and that alone fails this test on the current code), and a death in
   year 0 must be recorded (the case the falsy guard would have missed).
2. **Over time**: four counters that reconcile at every checkpoint — `deathsTotal` (monotonic), `deathsRecorded`
   (≤ total; the gap is the defect), `deathsRetained` (≤ recorded), `deathsEvicted`, with
   `retained + evicted == recorded`. Eviction is normal and expected; **the test does not require the archive to keep every
   event**, which is where the previous version of this test contradicted answer 1.
2. **Source**: a static check that the set of `.splice(` call sites on `species|fungi|animals` in `sim.js` equals the
   helper's, so a future path cannot bypass it. This is a lint-style test, and it must be described as such — it proves
   the *code shape*, not the behaviour.

**Measured or proposed.** Measured: 7 `extinct` entries against **12** animal deaths (reconciled exactly, see
`UI-001-P2-VALIDATION.md` §5), 0 entries for any plant or fungus death, and the four removal paths that write nothing.
Proposed: the helper, the cause set, the guards.

**Unresolved risk.** **Five of the twelve** animal deaths in that world are unrecorded — corrected from "four of eleven"
by measurement, and the counter now reconciles exactly (12 dead, 12 `aExtinct`). Retention is ruled out (the ledger
added 20 entries and holds 20), so the five are the two silent displacement paths (`sim.js:3905`, `3939`), which write
nothing at all. Which of the two took each one is **not recoverable from the saved data**, because neither leaves a
trace — which is the defect the recorder exists to fix. What remains open is therefore narrower than before: not "an
unknown path" but "two known silent paths, five events, undatable".

## 9. Honest rendering of incomplete history and variable geological intervals

**Proposed behaviour.** The lens states what it does not know, in the reader's own units:

- **Records, not years.** "40 records, one every 1 year" or "one every 1,000,000 years", plus the span in years and the
  geological span. Never "40 years" — the existing ring is 40 *records*, and the pace decides what one is.
- **Interval changes are marked.** If the pace changed inside the window, the axis shows it at the row where the `geo`
  delta changes: "these two records are 1,000,000 years apart; the ones after are 1 year apart". The delta comes from
  the rows, never from the current pace setting.
- **Marks, not curves; no interpolation.** Already proposal §9, and it now has a second reason: a gap is not a trend.
- **Gaps are drawn as gaps.** A missing row (resume, or a year that did not record) is detected by the `y` delta and
  drawn as a break with the reason, not bridged.
- **Absence has three distinct statements**, and they must not be collapsed:
  1. *before the record began* — "history begins at year Y" (migration, answer 6);
  2. *during the record, nothing recorded for this lineage* — "not recorded in these years" (the shape ring is 64
     entries, the chain 256; a lineage with no shape is not a lineage with no range);
  3. *recorded and gone* — the `gone` chip of answer 1, which names the lineage but not its shape.
- **Deaths between records are counted and said.** "N lineages died in this span; this record names M of them" — the
  existing counted-vs-named distinction, kept.

**Falsifying test — `t_hist_honesty`.** Synthetic rings, asserting the rendered text: a ring with a missing year must
produce a gap and no segment across it; a ring whose `geo` deltas change must produce an interval-change annotation at
the right row; a migrated world must print "history begins at year Y"; a lineage in `chain` but not `shape` must print
"chain only", not an empty map. A renderer that draws a smooth line through a gap fails, and that is the failure this
test exists to catch — it is the one that looks *better* and is wrong.

**Measured or proposed.** Measured: the prototype already renders "range over time: not recorded", `gone` chips, and
stronghold-not-origin (P1 study §10); 26 of 35 lineages straddle the seam. Proposed: the interval annotations and the
three-way absence vocabulary.

**Unresolved risk.** At the deepest pace, a lineage can be born and die between two records and appear in neither, while
its death is counted. "Counted but never named" is honest but unsatisfying; the alternative — sampling at every pace —
costs more than the whole ring. I would keep the honesty and not the cost, but the director should know the trade.

---

## 10. The rendering follow-up: View C first, and the narrow screen

Measured on the P1 prototype in cloud Chrome (desktop 1,600 × 1,000 and phone 390 × 844; full-page capture):

| Finding | Number |
| --- | --- |
| Four-view redraw | **11.9 – 32.7 ms** — no case near a frame budget |
| View B distinct colours | **30,839**, top-5 colours = **20.6 %** of pixels — reads as two broad bands, not 35 lineages |
| Phone: View C map begins | **911 px** down a **4,347 px** page |
| Desktop: lower half | about **60 %** of the width unused |

So the auditor's three observations are supported by the numbers, and the plan follows from them rather than from taste:

1. **C is the primary lens.** On wide screens C takes the main map area; A and B become secondary panels beside it, and
   D (the narrative) becomes a strip. The Evolution tab opens on C.
2. **B is demoted, not deleted.** A view that cannot separate 35 lineages at this resolution is not a comparison tool at
   this resolution. If it is kept, it needs categorical hues plus per-lineage outline or label — area fills will not do —
   and that is a separate piece of work with its own test ("can a reader name any two lineages?"), not a colour tweak
   made blind.
3. **The phone opens on C.** C must begin inside the first viewport: the measured 911 px is the defect. That means a
   compact header (year, pace, subject), the C map, then everything else. The audit table moves behind a disclosure
   ("evidence") or below the series, and its columns collapse to one line per claim.
4. **The unused desktop width goes to C**, not to more panels: a wider map plus the lineage list is what makes the
   selected subject readable.

The one thing I will not claim: **the redesign is not measured**, because it does not exist. Any latency or readability
number for it would be invented. The P1 numbers above are the baseline it must beat, and the phone's first-viewport
requirement is the specific thing to check when it is built.

---

## 11. What I am not claiming

- **No implementation.** No simulation, save, RNG, identity-hash or rendering code is changed by this document.
- **No audit item is closed.** Not one of the nine is `Fixed` or `Verified`; the status is in §12 and stays there until
  the auditor says otherwise.
- **Measured means run.** Every number quoted was produced by `tests/cal/record_cost.js` or `record_seam.js` on
  `ancient.s2w.txt`, or by the P1 prototype in the cloud browser. Everything else is a proposal, labelled as one.
- **One world.** The 33 deaths / 7 entries / 26-of-35 figures come from a single saved world. They are not a survey.

## 12. Status of the nine

| # | Question | Status | Where the risk is |
| --- | --- | --- | --- |
| 1 | Archive eviction and ancestry references | Answered — awaiting review | cap-vs-protection conflict needs a decision |
| 2 | Last shape at extinction | Answered — awaiting review | `killLineageAt` presents N deaths as one event |
| 3 | Circular centroid and threshold | Answered — awaits calibration on real worlds | thresholds are judgement, not measurement |
| 4 | Nine-field schema and units | Answered — awaiting review | gzip gain for the ring is unmeasured |
| 5 | Sampling alignment | Answered — awaiting review | two call sites for `recordYear` |
| 6 | v2 → v3 migration | Answered — awaiting review | migrated worlds start a partial history |
| 7 | Determinism, recording on/off | Answered — awaiting review | engine-dependent last bits in `cos/log` |
| 8 | Exact-once extinction ledger | **Partly answered** — the current code does not have the property | 4 of 11 animal deaths unexplained today |
| 9 | Honest rendering of incomplete history | Answered — awaiting review | counted-but-unnamed at deep pace |

**The one I would not call answered** is 8: the invariant is specified and testable, but the existing code fails it for
**26 of 33 deaths** — every plant and fungus death, plus five animal deaths that the ledger never named. The cause is now
identified (silent displacement paths, not lost entries), and the five cannot be dated from the saved data. That is a
narrower problem than it was, and still not a solved one.

**Revised after `AUD-018`.** Nine corrections (storage arithmetic, the `from` name clash, ancestry names, patch count,
coverage versus occupancy, latitude, exactly-once against a bounded archive, the death guard, eviction protection) are
recorded in `UI-001-P2-CORRECTIONS.md` and applied to this document and the proposal. **No status changed:** correcting a
sentence is not evidence, and nothing here is `Fixed` or `Verified` because of it.
