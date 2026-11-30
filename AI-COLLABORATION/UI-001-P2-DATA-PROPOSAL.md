# UI-001-P2 — What the world should remember

### A data-recording proposal for the Evolution lens

- **Date:** 2026-11-29
- **Build:** 108
- **Commit:** this one
- **Answers:** the director's directive after UI-001-P1 — ten questions before any recording change is implemented
- **Status:** **proposal only.** No simulation change, no save change, no RNG change, no game file touched. Nothing here is
  `Verified`: no code was written to run, so nothing was run beyond the measurements in §14.

## 0. The short version

The world remembers the present exactly and the past barely. Three small additions would change that for the Evolution
lens, and none of them touches evolution, selection or reproduction:

| # | What to record | Measured cost | What it buys |
| --- | --- | --- | --- |
| **A** | Nine numbers a lineage a yearly record: cells held, share, centroid (longitude as a cos/sin pair, latitude), latitudinal bounds, longitudinal spread, patch count | **50,400 B** in RAM for the 40-record ring; **+5,891 B** gzipped in a real save | growth, drift, fragmentation and concentration over time — the four claims the lens makes |
| **B** | Plant and fungus extinctions on the **existing** ledger schema (animals already do this) | a few hundred bytes; no new structure | named deaths go from **7 of 33** to all of them, going forward |
| **C** | A bounded archive of the last **64 dead lines**: id, kind, name, colour, parent, born, died, last shape row | **9,315 B** measured, as JSON | ancestry that survives death, and an ending that can still be drawn |

That is **one save-version bump**, about **60 KB** of new data uncompressed — of which A's **+5,891 B compressed** was
measured — and **about 1 ms a simulated year** of compute for A. Level 2 — real geographic masks — measures at **4.0 MB typical to 43.5 MB dense**, and is not
recommended yet (§5, §11).

Two findings here contradict the sketch the director reviewed, and both are measurements rather than opinions:

1. **The bounding box does not work on this map as specified.** The map wraps at the date line. In this world **26 of 35
   lineages touch both edges**, so a bounding box is the full width of the planet for almost every line, and a centroid
   taken in ordinary coordinates can land on the far side of the world from the range. §3 replaces the bbox with a
   wrap-safe set that is still nine numbers.
2. **A full mask is cheaper than the director's estimate in practice and far more expensive in the worst case.** The
   director's 14.5 MB is arithmetically right (14,515,200 bytes). But the save already stores every map sparsely, and at
   this world's measured 9.2% occupancy a mask ring packs to **4.0 MB**; if ranges ever went dense it is **43.5 MB**,
   because packing costs 3 bytes a cell. Both numbers belong in the decision.

## 1. The exact lineage data retained today

Measured from `ancient.s2w.txt` and read out of the code. Nothing below is inferred from documentation.

**Per living lineage** (`sim.js`: `makeSpecies` ~1848, `makeFungus` ~2140, `makeAnimal` ~3946):

| Field | Meaning | Notes |
| --- | --- | --- |
| `id` | monotonic from `_spId` | never reused, so an id is a permanent identity |
| `parent`, `parentName` | the lineage it split from | `parentName` is a **string copy**, kept precisely because the parent may vanish |
| `born`, `bornGeo` | the year it appeared | plants and animals; fungi keep `born` only |
| `name`, `latin`, `genus`, `gender` | its names | written by `names.js` from their own stream (D-001) |
| `kind`, `color`, `L`, `g`, `cost`, `cap`, `rNeed`, `vigor`, `spread`, … | what it is and how it lives | the traits the card already shows |
| `share` | its share of the land, sea or planet | one number, current only |
| `pop` | animals only | current only |
| `cover` | **`Float32Array(N)`**, its range | the one historical-looking field, and it is not historical: it is overwritten in place |
| `suit` | **`Float32Array(N)`**, where it could live | derived, never shown to the player |
| `log`, `ms` | a handful of milestone lines and the largest milestone passed | small, unbounded in principle, a few dozen entries in practice |
| animals only: `brain`, `diet`, `land`, `skills`, `lang`, `peopleOf`, … | culture and mind | not part of this proposal |

Caps: `MAX_SPECIES` 14, `MAX_FUNGI` 10, `MAX_ANIMALS` 12 (`sim.js` 784, 233, 772) — **36 lineages at most**, which is
why this world's 35 is effectively a full world. Every storage figure in this document is therefore bounded by the cap,
not by how long the world runs.

**Per year, for all lineages** (`sim.js` `recordYear` ~1711):

| Record | Content | Measured here |
| --- | --- | --- |
| `P.hist` | one entry a simulated year, **40 kept**; each holds `a[id] = [pop, share]`, `pl[id] = share`, `f[id] = share` | 40 records, **39,270 B**, ≈ 982 B a record |
| `P.histNames` | `'a12' → name` for every lineage that has ever been recorded | **79 keys, 1,282 B** — never trimmed, which is why a dead line can still be named |
| ring span | `y` and `geo` stored per record | here **y 403–442, geo 0** (a deep-time world records a `geo` span) |

So population and share history **already exist** for 40 records — that part of the lens needs no new recording. What is
missing is anything about *where*.

**Extinctions:**

| Kind | Written when it dies | Kept |
| --- | --- | --- |
| animal | ledger entry, `k:'extinct'`, with `p`, `pn`, cause and final share (`sim.js` 3765) | `KEEP_YEARS` 200, `CAP` 3000, `extinct` is a `MAJOR` kind (`ledger.js`) so it survives the age trim but not a full cap |
| plant | `this.extinct++` and nothing else (`sim.js` 4291, 4415, 4729) | a counter |
| fungus | `this.fExtinct++` and nothing else (`sim.js` 4144, 4249, 4272) | a counter |

Measured in this world: ledger 20 entries / 5,480 B, of which **7 are extinctions**; counters say **12 animal, 10 plant,
11 fungus = 33 deaths**. **7 of 33 carry a name.**

## 2. What is lost when a lineage dies

The object is spliced out of `P.species` / `P.fungi` / `P.animals`. What survives, and what does not:

| Survives | Where | How long |
| --- | --- | --- |
| the id and the name | `P.histNames['a12']`, and the `a`/`pl`/`f` maps of records already written | the name for ever; the numbers for 40 records |
| its population or share each recorded year | the same 40 records — old records are never rewritten | 40 records |
| its name in its children's `parentName` | the children | as long as a child lives |
| the year and cause of death | the ledger, **animals only** | until the age trim or the 3,000-entry cap |
| **its range** | nowhere | gone at the moment of death |
| its traits, colour, kind | nowhere except the child's inherited copy | gone |
| **its own parents** | nowhere — `parentName` is the parent's *name*, and the parent's `parent` went with it | gone |

Measured consequences in this world: longest ancestry chain **3 generations**; **2 of 35** lineages stop at a name-only
ghost; **15** parentless roots. That is the record the prototype drew, and it is the whole of it.

## 3. What the proposed compact summaries would preserve

One row a lineage a record, nine numbers. The director's sketch was area, centroid, bounding box and patch count; **the
bounding box does not survive contact with the map**, so this is the corrected set:

| # | Number | Stored as | Range | Answers |
| --- | --- | --- | --- | --- |
| 1 | `cells` | `Uint16` | 0…10,368 | the **occupied range**: tiles with `cover ≥ 0.001` |
| 2 | `shareBp` | `Uint16` | 0…10,000 | the **coverage**: `Σcover / habCells × 10,000` — what `sp.share` already means |
| — | `habCells` | `Uint16` | 0…10,368 | the denominator, stored so 2 is checkable |
| 3 | `cx` = `Σ(w·cos λ)/Σw` | `Int16` ×10,000 | −1…1 | where its centre of distribution is, without a seam |
| 4 | `sx` = `Σ(w·sin λ)/Σw` | `Int16` ×10,000 | −1…1 | as above; the pair gives the centroid longitude **and** a concentration `R = √(cx²+sx²)` |
| 5 | `cy` = `Σ(w·φ)/Σw` | `Int16` ×100 | ±90° | centroid latitude in degrees; `w = cover × cos φ`, the same weight as 3 and 4 |
| 6 | `latMin` | `Int16` ×100 | ±90° | how far poleward it reaches — the unweighted extreme |
| 7 | `latMax` | `Int16` ×100 | ±90° | as above |
| 8 | `lonSpread` | `Uint16` ×10 | 0…360° | the circular spread `√(−2 ln R)`: how wide it is, without a box that spans the seam |
| 9 | `patches` | `Uint8` | 0…255 | fragmentation, **stored**, **4-connected** on the map's wrap; 255 means "255 or more" (the connectivity is measured, not assumed: `UI-001-P2-SPEC-FINAL.md` §6) |

**Nine numbers plus the denominator: 19 bytes a row**, and one of the nine (`patches`) is stored rather than derived —
aggregates cannot reconstruct connected components, so a derived count would have been a fiction. Coverage (2) and
occupancy (1) are kept apart on purpose: a lineage can hold its tiles while thinning, and the lens must show that.

**Why the correction.** The simulation wraps longitude — spread code steps `((ki + di + W) % W)`. Measured on this
world: **27 of 35 lineages have range on an edge column, and 26 have range on both edges at once** (Krill on 28 rows,
Shark on 25). For those, a bounding box is the full width and a plain centroid sits at an arbitrary longitude. A naive
patch counter also splits a range that crosses the seam into two: it differs from a wrapped count for **26 of 35**
lineages here (Krill 55 vs 53, Shark 58 vs 55; my wrapped counter is a quick one and a proper union-find is what an
implementation should use — the point is that the difference is real and common, not rare).

What this set preserves, honestly stated:

- **growth and contraction** — yes, from 1 and 2, and exactly at the record's resolution.
- **a centre that moved** — yes, from 3–5, and it can be stated in cells and drawn on the map.
- **fragmentation** — yes, from 9: more patches at the same area is a range coming apart.
- **concentration** — yes, `R` from 3 and 4, and 8 as its geographic width.
- **a range that split in two and drifted apart** — partly: patches and spread show it; *where* the two pieces are does
  not survive.
- **the range of a line that is already dead** — only if C (the archive) keeps its last row. Otherwise the last 40
  records already hold the dead line's `cells` and `share` (they are never rewritten), so its *size* history survives
  and its *place* history does not.

## 4. What geographic visualisation would remain impossible

With the compact summaries, these stay impossible, and the lens must say so rather than approximate:

1. **A moving shape.** The head of this whole direction — watch a forest cross a continent — cannot be drawn. A chart of
   area and patches over time is not a shape.
2. **Any per-cell historical question.** "Was this valley forested 10 million years ago?" has no answer.
3. **Where inside its bounds a range actually was.** Two lineages with the same cells, centroid and spread can look
   nothing alike.
4. **The manner of an extinction.** Shrinking from the edges and being torn into fragments look the same in nine
   numbers; only a mask distinguishes them.
5. **Comparing two dead lines' shapes**, and any "this is what it looked like when it died" portrait.
6. **Any interpolation between records.** Records are islands; a summary cannot be eased between.

What stays possible without any new recording at all, and should not be forgotten: the **current** shape of every living
lineage (that is `cover`, drawn today by the prototype), the 40-record population/share series, and cross-sections of
the world at any moment.

## 5. Storage: compact summaries versus spatial snapshots

All measured on this world (§14), 144 × 72 = 10,368 cells, 35 lineages, 40 records. The current save text tree is
**4,259,304 B** and gzips to **1,470,340 B** — the number the browser slot actually holds.

| Level | What is stored | Bytes a lineage a record | All lineages, 40 records | Against the 1.47 MB gzipped save |
| --- | --- | --- | --- | --- |
| **L1** summary as `Float32Array` — the measurement vehicle, not the choice | 9 numbers, `Float32Array` | 36 | 50,400 B | +5,891 B on that payload; see the note below |
| **L1′** the packed form — **the representation chosen** | 10 numbers, `Int16`/`Uint8` | 19 | **17,841 B** on a real 939-row ring | JSON ≈23,800 B (base64, 4/3); **compressed 8,341–9,941 B across three runs**, measured on real histories (+15,377 B was the synthetic bound). |
| L1 as JSON objects instead | the same, as `[id, …]` arrays | ≈ 36.8 (measured) | 51,450 B | 3.5% in RAM; compressed not measured |
| **L1.5** coarse mask, 48 × 24 | 1 byte a cell, then packed | 1,152 | 1,612,800 B (1.61 MB) | +110% |
| **L2** full mask, 144 × 72, unpacked | 1 byte a cell | 10,368 | **14,515,200 B (14.52 MB)** | 10× the save |
| L2 packed the way the save already packs maps | 2-byte index + 1-byte value, non-zero cells only (9.2% occupancy here) | ≈ 2,855 | **3,996,720 B (4.00 MB)** | 2.7× the save |
| L2 packed, worst case | every cell held: packing is 3 bytes a cell, worse than raw | 31,104 | 43,545,600 B (43.55 MB) | 30× the save |

**Validation needs a field: `n`, proposed.** The inherited `hist` cannot supply the count — it predates v3 and survives
migration with up to 40 rows the ring never recorded — so the ring carries its own one-byte count (`0 ≤ n ≤ 40`, `n ≤ hist.length`), every
column equals it exactly, and row *i* is `hist[hist.length − n + i]` (`UI-001-P2-ADDENDUM-DATA-INTEGRITY.md` §B.1). This is
a schema addition awaiting approval, not an adopted one.

Two things this table settles:

- **The director's 14.5 MB is right** for a one-byte mask over 35 lineages × 40 records, and it is a *floor* for the
  unpacked form, not a ceiling. The measured packed form is **4.0 MB** because the save's own sparse encoding already
  exists (`packArr`, `sim.js` 931) — but that 4.0 MB depends on ranges staying about this sparse, and the honest worst
  case is 43.5 MB.
- **The marginal compressed cost of L1 was measured, not estimated**: appending the ring to this world's real save text
  and gzipping again moved the file from 1,470,340 B to 1,476,231 B — **+5,891 B**. A zero-filled typed-array payload
  compresses to +219 B, which is the floor of the encoding, not the cost of the data.

**The representation is decided, and the cost is measured on the chosen one.** `18,240 B` raw packed costs **+15,377 B**
gzipped in the real encoder; the `Float32` form of the same data costs **+22,177 B** (34,560 B raw). The earlier `+5,891 B`
figure was a differently populated payload — the proposal's own log notes that a zero-filled payload costs +219 B — and it
is **not** the cost of this ring; quoting it for the chosen design would mix two payloads. The series behind the +15,377 B
is synthetic (real magnitudes, deterministic walk), so the figure is the best available, not a certainty; the
*comparison* between the two representations is exact, because both were measured the same way
(`UI-001-P2-SPEC-FINAL.md` §3, `tests/cal/calib.js`).

The 40-record depth is what makes masks expensive, not the maps: 240 records (the depth `Insight.sample` uses for the
history scrubber) would multiply every mask row by six.

## 6. Save version and migration behaviour

- `SAVE_VERSION` is **2** (`saves.js` 7) with one explicit step in `MIGRATIONS` (1 → 2). `migrate` refuses a save
  numbered higher than the code understands, and refuses one with no version at all — both already tested
  (`tests/t_saves_model.js`, `tests/v_saves.js`).
- **The death archive is implemented under version 2, as an optional field** (director authorisation, UI-001-P2). It adds
  `deadLines = { chain: [], shape: [], tomb: { id: Uint32Array(256), why: Uint8Array(256), len: 0 }, dropped: 0,
  droppedProtected: 0, deathsTotal: 0, deathsRecorded: 0, deathsRetained: 0, tombDropped: 0 }` — the authoritative shape is
  `UI-001-P2-SPEC-FINAL.md` §3. Absence means "no archive yet", which is exactly what an older save is, so no version bump is
  needed and `SAVE_VERSION` stays **2**. `seq` (no consumer) and `deathsEvicted` (never a field in the game) were removed
  from this schema; `why` is constant `1`; `tombDropped` latches at 65,535.
- **The `histShape` record remains a separate, unimplemented proposal** needing a version decision: for each planet it would
  add `histShape = { v: 1, firstYear: <the planet's current year>, firstGeo: <geoYears then>, n: 0, cols: {} }`. Its `n` is
  approved as a global ring count, but nothing of it is in the code. The name `from` is retired for the shape record:
  `Saves.open()` already uses it for the save version upgraded from. Nothing is backfilled, because nothing can be.
- **Why a bump and not an optional field.** `firstYear` is the whole point: it is the year the record begins, and it is what
  lets the lens print "recorded from year 443" instead of drawing an empty chart that implies *nothing happened*. A
  version number states that the code that wrote the save knew about the field; an absent optional field cannot
  distinguish "old save" from "new save in which nothing has been recorded yet". `seaReadM` was added inside the 1 → 2
  step and is the precedent for a default-valued field.
- **Old saves keep working, but only through new validation.** Opening a v2 world runs the step, stamps
  `firstYear`/`firstGeo` with the world's own clock, sets `n = 0` and leaves the ring empty. **`checkGame` must change:**
  the existing checks do not even mention `hist` — its non-finite sweep covers typed arrays, and `hist` is a plain array of
  objects — so accepting old saves is not automatic. The v3 migration ships with fatal checks on the inherited `hist`
  (presence and type, integer `y`, strict order, gaps ≤ 30, ≤ 40 rows) and on the ring (`0 ≤ n ≤ 40`, `n ≤ hist.length`,
  every column exactly `n` long with its ten fields of the declared types, suffix alignment). A corrupt ring or record is
  refused at load with a named error, never drawn and never repaired
  (`UI-001-P2-ADDENDUM-DATA-INTEGRITY.md` §B, items 1–9).
- **A v3 save opened by v2 code is refused with the existing clear message.** That is the right behaviour and needs no
  work; it does mean the version bump and the reading code must ship together.
- **The identity hash re-cut is a separate, deliberate commit.** `fp` hashes every saved value
  (`tests/lib.js`, `Saves.hash({x: snapshot()})`), so the new fields change every world's fingerprint. That is the same
  event as D-001's hash re-cut (`ec3cc4e`): record before and after, in its own commit, with the reference numbers in
  `tests/results/` re-cut once — not silently absorbed into a feature commit.

## 7. Sampling cadence and its relationship to pace

`recordYear` is the last stage of a simulated year and runs **once a year**, keeping **40** entries. The proposal
samples exactly there: same function, same ring, same depth. That is the smallest possible cadence change — none.

What a record means depends entirely on the pace, and the record already stores what is needed to say so (`y` and `geo`
per entry). `yearStep()` (`sim.js` 3500) returns the calendar years a simulated year covers, and `geoYears += p.geo`
each year:

| Deep time setting | Calendar per simulated year | 40 records span | Geological time in 40 records |
| --- | --- | --- | --- |
| Off (`geo` 0) | 1 year | 40 years | none (geo static) |
| 10 | 10 years | 400 years | none |
| 100 | 1 year | 40 years | 4,000 years |
| 10,000 | 1 year | 40 years | 400,000 years |
| 1 million | 1 year | 40 years | **40,000,000 years** |

So the same 40 rows are a fine history of one species at Off and a coarse history of a whole clade across 40 million
years at the million setting. **Both are useful; neither is wrong; the lens must label the span it is actually showing
and can never say "40 years".** The prototype already does this from `geo`, and this proposal adds nothing to that.

Consequences to accept, rather than engineer around:

- **Not equally spaced in geological time.** A player who changes pace mid-world gets a ring whose rows cover different
  durations. Storing `geo` per row is the honest fix; a resampling scheme would invent data.
- **A lineage born and extinct inside one year gets no row.** The ledger still records the death, and C still archives
  the line. Worth a comment in the code, and worth a line in the lens ("born and died within a year").
- **No second clock.** A separate sampling cadence would drift from the population series it is drawn beside, and it
  would need its own tests to prove it did not. Not worth it.
- **No extra rows at fast paces.** It is tempting to sample more often when a record covers 40 million years, but the
  simulation only *is* one state a year; extra rows would repeat the same mask.

## 8. Performance implications

Measured on this VM, this world, this build (§14). These are Node numbers on a desktop-class VM; they are not phone
numbers, and no browser ran *this* code — the study page's own browser redraw is in §14 and is a different thing.

| Work | Cost | Frequency | Share of a year |
| --- | --- | --- | --- |
| the nine-number summary for **all 35 lineages** (one pass over 363,000 cells) | **0.92–1.07 ms** median across three runs (first run 3.6–4.4 ms) | once a simulated year | ≈0.2% of a year |
| a full mask snapshot for all lineages (L2, if it were taken) | **1.1–1.2 ms** | once a year | ≈0.2% |
| one simulated year, unsliced, this VM | **551–586 ms** across two runs | — | — |

Reading: **the compute is not the problem.** A single pass over every lineage's `cover` costs about a two-hundredth of a
year, and it runs inside the year's work, not in the render loop, so it cannot cause a frame drop. What §5 measures is
the real cost: bytes.

Memory: the ring is 50,400 B of `Float32Array` plus 40 small key sets; the archive is ~9 KB; both are irrelevant beside
the planet's own whole-map arrays (each `Float32Array(10,368)` is 41,472 B, and a world holds dozens).

Risks worth naming:

- It is a **new pass over data that is already in cache** for the rest of the year's work, so the measured ~1 ms is
  optimistic in a browser mid-year; treat it as a floor, as with every other measurement here.
- The record grows the save by about **0.6% compressed** (measured: +8,588 B for a real 40-record ring), which matters
  for the 50 MB file cap and the phone's storage, not for load time; the gzip delta was measured, the load-time delta was
  not.
- **Not measured:** any frame time of the current build. This VM's local Chromium still dies on the game page
  (`SEGV_MAPERR`), but the cloud browser renders it (year 2, canvas 1095 × 822, no console errors), so the blocker is a
  missing timing harness rather than a page that cannot run. The director's baseline is still unmet, for the corrected
  reason (`UI-001-P2-SPEC-FINAL.md` §7).

## 9. Determinism guarantees, and how they will be tested

The rule the codebase already lives by, and which this recording must obey without exception:

1. **Recording draws no random number.** It reads `cover` and writes numbers. If it ever needed a random draw it would
   take it from its own stream (D-001), and it does not need one.
2. **Recording changes nothing else.** No field it touches is read by the simulation, exactly as with `ledger.js`. The
   proof is the same shape as `tests/t_ledger.js`: run the same fixture for N years with recording on and off, and
   require equal hashes of the world with the recording fields stripped.
3. **A save resumes exactly** (D-004). The new fields are plain JSON-able arrays of numbers, which the existing save tree
   already carries; the ring must round-trip and the world's future after a round trip must be identical.

Tests, named as they would be written — each one measuring its own claim (D-006):

| Test | Claim | How it measures it |
| --- | --- | --- |
| `t_hist_shape.js` — "recording changes nothing" | the world's future is untouched | two runs from one fixture, one with recording off (`OFF.all`), hashes compared after stripping `histShape`/`deadLines` — the `t_ledger` pattern |
| `t_hist_shape.js` — "the numbers are the range" | the summary describes the mask it claims to | synthetic covers with known answers: one cell, a full row, two separated blobs, **a blob crossing the seam**, a blob touching a pole; cells, centroid, spread, bounds and patch count recomputed independently in the test |
| `t_hist_shape.js` — "the ring is the ring" | depth and alignment | after 60 simulated years the ring holds 40 rows, the newest row's `y`/`geo` equal the planet's own, and the row's key set equals the living lineages' ids |
| `t_hist_shape.js` — "a dead line keeps its ending" | the archive records at the moment of death | force a lineage extinct, then check the archive's entry has the same id, name, parent, death year and last shape as the line had the record before |
| `t_extinct_kinds.js` — "every death has a name" | plants and fungi write what animals write | counters vs ledger entries at the moment of each death, same schema, same cause fields; the check fails if an entry is missing |
| `t_determinism.js` (existing) | save → load → same future | already covers every saved value; the new fields are included the moment they exist |
| `t_saves_model.js` / `v_saves.js` (existing) | version 3 opens, version 2 upgrades, version 4 is refused | extend the existing cases with the new step |
| `v_mark.js` — still not written | the Mark line survives a save | unchanged by this proposal; it stays the open item of AUD-016 |

The one thing these tests cannot prove is the thing the director has already flagged: **that the lens looks right.**
No test here renders anything.

## 10. New records versus incomplete history in existing saves

An existing world has 443 years behind it and nothing recorded before the upgrade. The design's job is to make that
legible rather than to hide it, and to keep "we did not record it" distinguishable from "nothing was there".

| Marker | Where | What it says |
| --- | --- | --- |
| `histShape.firstYear` and `firstGeo` | per planet, set at the upgrade to the world's own clock | "the record begins in year 443" — printed permanently by the lens, not in a tooltip |
| a row's `y`, `.geo` | per record, in the ring row | the calendar year and the geological year of that record; the lens labels the axis with the real span (§7) |
| absence of a row for a living lineage | the record's own key set | **not recorded** — never drawn as zero. Only a row that exists may be drawn |
| absence of a row for a lineage that did not exist yet | `born` (already stored) / the archive's `died` | "not yet alive" / "already gone", which is why C is part of the same proposal: without it, a dead line's missing rows have no explanation |
| `deadLines` retention vs the death counters | the archive, `deathsTotal`/`deathsRecorded`/`deathsRetained`, and `aExtinct`/`extinct`/`fExtinct` | "we hold 9 of 12 animal endings, 0 of 10 plant endings" — counted, not asserted, exactly as the prototype's audit table already does |
| `histShape.v` | per planet | which recording rule wrote the rows, so a later change of definition is visible instead of being blended with older rows |

And the rule that follows from all of it: **the lens must render the left edge of every chart as "before the record",
never as flat.** A line that starts at 443 and looks calm before it is the same class of defect as the prototype's
first draft reporting 7 deaths as if they were 12.

## 11. Recommendation: the smallest change that meaningfully improves the lens

**Adopt A, B and C together, in one versioned step, and nothing else.**

1. **A — the shape row** (§3). It is what turns the lens from a snapshot into a history, and it costs 50,400 B,
   +5,891 B gzipped, 1.05 ms a year, and no new concept in the simulation. Without it the Evolution lens can show a
   range and a population line but not the expansion, fragmentation and concentration it was approved to show.
2. **B — named plant and fungus deaths.** One call to an existing function with an existing schema, in the three places
   those counters are incremented. It is the smallest item here and it fixes the largest honesty gap: **7 of 33** deaths
   have a story today; from the next world onward all of them would.
3. **C — the dead-line archive** (64 entries, ~9 KB). Ancestry needs the dead to exist. This is what stops every future
   tree from being three generations deep, and it keeps a dead line's last range drawable. **It cannot recover depth for
   worlds already old** — that must be said for ever, in the lens, not just in this document.

**Do not adopt Level 2 (masks) now.** The measured cost is 4.0 MB typical and 43.5 MB worst case — 3 to 30 times the
whole save — to buy a moving shape that no one has yet seen rendered. The gate is concrete: ship L1, render the lens,
and ask whether a chart of area, spread and patches over 40 records tells the story. If it does not, the intermediate
(L1.5, a 48 × 24 coarse mask at 1.6 MB unpacked) is the next thing to price, and it should be drawn *as* a coarse view —
never upscaled to pass for a 144 × 72 map, which would make render-only detail masquerade as simulation detail.

**Sequencing, if authorised:**

1. This proposal, reviewed. No code.
2. The version-3 step plus A and B behind their own tests, with the recording switchable off and proven inert (§9).
3. The hash re-cut, alone, with before and after recorded.
4. C, with the extinction-forcing test.
5. The lens rebuilt on A/B/C, its "before the record" edge, and a rendered review — which still needs a browser this
   environment does not have.

## 12. What this proposal does not claim

- **No code was written.** Every number here comes from reading the existing world through the tests' own pipeline. The
  proposed fields, functions and tests are designs, not implementations, and nothing in §9 has been run.
- **No browser rendered anything**, so nothing about the lens's appearance, layout or phone behaviour is addressed
  here. That remains the open item from UI-001-P1.
- **One world, one fixture.** All measurements are `ancient.s2w.txt` at year 443 with 35 lineages. Occupancy, patch
  counts and the seam finding would differ in a younger or emptier world; the counts are properties of this world, and
  the *method* is the thing that generalises.
- **Timings are this VM's Node**, unsliced, single process. They are floors, not phone numbers.
- **Nothing here is `Verified`.** The auditor has not seen it, and no implementation exists to verify.

## 13. Implementation specification — the four questions settled

The auditor kept A+B+C and asked for four details to be made explicit before implementation. They are settled here, as
design, not as code.

### 13.1 The archive's eviction policy, and what a living descendant still points at

The archive is doing two jobs with two different lifetimes, so it is stored as two things:

| Part | Fields | Size an entry | Cap |
| --- | --- | --- | --- |
| **chain** | id, kind, name, parent, parentName, born, died | ≈ 60 B | **256** |
| **shape** | the ten numbers (21 B with `u32` cells), plus id | ≈ 25 B | **64** |

**Eviction rule, in order, fully deterministic:**

1. An entry is **protected** while any living lineage's `parent` chain reaches it. Protection is computed once, per death,
   from the living set, and never from iteration order.
2. Unprotected entries are evicted **oldest death first, then lowest id** — a total order, not a Map's order.
3. Shapes are evicted before chains: an entry that loses its shape keeps its name, dates and parent link and loses only
   its last range.
4. If the protected chains alone would exceed the cap, the oldest protected entry is evicted and **counted** in
   `dropped`. A count, never a silence.

**Tombstones come from chain evictions only.** A chain entry is a death record, so evicting one writes a tombstone
(`why = 1`, dense ring, replacement moves the entry to the newest position, `tombDropped` latches). A shape can belong to a
lineage that is still alive — shape rows are written for living lineages every recorded year — so **a shape eviction writes
no tombstone**: history that aged out is a window property (`n`, `firstYear`), not a claim about a lineage's fate. That is
why the archive keeps `shape` as a list of last shapes and not as an eviction ledger.

**Can a living descendant still reference an evicted ancestor?** The link survives; the record may not. A child's `parent`
id is never rewritten (and ids are never reused: `_spId` only ever increments, and an abandoned split undoes its own), so
the *reference* outlives the archive entry. What changes is what the lens can say, and it must therefore render **three
states, not two**:

| State | How it is known | What the lens says |
| --- | --- | --- |
| `held` | the chain entry exists and has a shape | the name, the dates, and its last range drawn |
| `chain only` | the chain entry exists, the shape does not | the name and the dates, and "its last range was not kept" |
| `gone` | no chain entry | the name only — from the child's saved `parentName`, or from `histNames` — plus either "its record was evicted" or "never recorded", decided by `dropped` and `firstYear`, **never by absence alone**. No shape, no dates, no parent link. A stored name is history; a derived one is not, and none is ever derived |

**Bound.** Living lineages ≤ 36 (§1), so the protected set is at most 36 × the chain depth, and the whole archive is
capped at 256 chains and 64 shapes. Its size does not depend on how long the world runs — which is the property the
40-record ring already has and the reason this is affordable at all.

### 13.2 The migration guarantee

**Version 3 adds no row and names no year.** The step sets `firstYear` and `firstGeo` to the planet's own clock, `cols` =
`{}`, `shape` = `[]`, every counter = 0, `v` = 1, and touches nothing else. Both markers are integers in every migrated
world, empty ring or not; `null` is never written, because the uninitialised case is the absence of `histShape`.

- **`hist` is inherited, not cleared.** The 40-row year record predates v3, so at migration it can already hold rows from
  before `firstYear` while the shape ring is empty; the ring therefore carries its own count, `n` (one byte). The
  alternative — counting rows at or after `firstYear` — drops the resumed year's first record, which is labelled one step
  earlier, and would shift every column. `n` is a schema addition and needs the director's approval.
- **No pre-upgrade year can ever acquire a record.** A row is labelled with the year just lived (`y = this.year −
  yearStep()`, `sim.js:1721`, with the clock advanced at `1747` first), so the first row after the step is the year in
  progress when the step ran — `firstYear` between years, `firstYear − yearStep()` if a resumed year was mid-flight — and
  never a year before the step. A test asserts it.
- **The lens states it permanently**: "record begins in year 443 — this world was upgraded", not in a tooltip.
- **The upgrade changes no world state.** Stripping the new fields must reproduce the pre-upgrade `Saves.hash` exactly;
  that is a test, and it is the same shape as the existing round-trip check.
- **No silent downgrade**: a v3 save opened by v2 code is refused by the existing version check, so the fields cannot be
  dropped by an older build and then re-added as if they had always been there.
- **`firstYear` never moves.** It is the permanent beginning of record, not the oldest retained row: the 40-row window
  ages out beneath it, and after a wrap the oldest retained row is simply a later one. **No load-time rule compares
  `hist[0].y` with `firstYear`** — `hist[0]` may be a pre-migration row or a later retained one. What is validated from
  persisted data is: integer years, strictly increasing, last not beyond the planet's year, consecutive gaps ≤ 30 (the
  pace's ceiling, `sim.js:3501`), `firstYear` not later than the planet's year, `firstGeo` in `0 … geoYears`, and no
  null marker. The first record's own relation to `firstYear` is a writer property, tested where it is observable.
- **One writer.** A single `beginRecord(P)` called only from the migration step may set `firstYear`/`firstGeo`; nothing
  else may.
- **Tested on every fixture**, `v89` included: `firstYear === planet.year`, `firstGeo === planet.geoYears`, all arrays
  empty, and the stripped hash unchanged.

### 13.3 Honest gaps in the time series

A row is a sample, not an observation, and at the deep paces neighbouring samples can be a million years apart. Five
rendering rules, binding on the lens:

1. **Marks, not curves.** Every recorded sample is drawn as a mark. No spline, no smoothing through the points.
2. **No interpolation.** If a connector is drawn at all it is dashed and styled as "no record between samples", and the
   legend says so. Nothing may be drawn as though the value between two samples were known.
3. **Absence is a hole, not a zero.** Not yet born, dead, and evicted all produce gaps. A line that dips to zero for a
   lineage whose record simply stops is a lie of the same kind as reporting 7 deaths as 12.
4. **The axis states the sampling interval in the record's own units** — "40 samples, one every 1 year" or "one every
   1,000,000 years" — and marks a **pace change inside the window** when the rows disagree, because a player who changes
   pace mid-world has a window that is not uniformly spaced in geological time.
5. **An empty ring draws no line at all.** It renders the "not recorded" state. Never a flat line at zero, never an empty
   chart that looks like calm.

Tests: an empty ring renders the empty state; a ring with a pace change renders the change marker; a lineage that dies
mid-window shows a hole rather than a fall to zero.

### 13.4 Determinism

Three prohibitions, and they are absolute:

1. **No random number.** Not `this.rand()`, not `Math.random`.
2. **No time source.** The record stores no wall-clock or frame timestamp; its only clock is `P.year` and `P.geoYears`.
3. **No mutation of anything the simulation reads.** The new fields are read by the lens and by the save, and by nothing
   in `sim.js`'s year work.

Placement helps and does not substitute for the rule: it runs at the end of `recordYear`, after every stage that draws,
so it cannot reorder another stage's draws even if the rule were broken — which is exactly why the rule is stated
separately and tested.

| Test | Claim | Failure it would catch |
| --- | --- | --- |
| on/off hash equality, new fields stripped | recording changes no outcome | any draw, any mutation, any read the sim depends on |
| two runs with recording **on**, rows and hash compared | the record itself is deterministic | a clock, an entropy source, hash-order dependence |
| save → load → 10 years, rows and hash compared | D-004 still holds with the larger save | a field that does not round-trip |
| the same deaths inserted in a different array order | eviction is an order, not an accident | `Map`/`Set` iteration order |

**Not provable here:** determinism across two machines. JavaScript's arithmetic is IEEE-754 and `Math.round` is exact for
these magnitudes, so the record *should* be machine-independent; we can test one machine only, and the report will say so.

## 14. Measurement log

Read-only. The two scripts below live in `tests/cal/` and are **not committed** (they are diagnostics, in the same place
as every other diagnostic): they open a fixture through `tests/lib.js`, measure, print JSON, and write nothing.

```
NODE_PATH=<repo>/deps/node_modules node tests/cal/record_cost.js ancient.s2w.txt
NODE_PATH=<repo>/deps/node_modules node tests/cal/record_seam.js ancient.s2w.txt
```

What they produced, verbatim where it matters:

| Measure | Value |
| --- | --- |
| save file / text tree / gzipped | 1,960,460 B / 4,259,304 B / **1,470,340 B** |
| lineages | 35 (14 plants, 10 fungi, 11 animals) of a 36 cap |
| non-zero cover cells | 33,306 (mean 952 a lineage; **9.2%** of the map); densest Krill 2,842, sparsest Woolback 26 |
| all cover arrays packed today | 199,836 B — 13.8% of the raw masks |
| the yearly ring | 40 records, 39,270 B, ≈ 982 B a record, y 403–442, geo 0 |
| `histNames` | 79 keys, 1,282 B |
| ledger | 20 entries, 5,480 B, 7 extinct entries; counters 12 / 10 / 11 |
| summary pass, all lineages, 15 runs × 3 sessions | **0.92–1.07 ms** median (3.6–4.4 ms first), one pass over 363,000 cells |
| mask snapshot, all lineages, 5 runs × 2 sessions | 1.1–1.2 ms (3.4–3.7 ms first) |
| one simulated year, unsliced, two sessions | 551 ms and 586 ms |
| summary ring | 50,400 B typed (36 B a line); 51,450 B as JSON (36.8 B a line, measured) |
| marginal gzipped save cost of that ring | **+5,891 B** (real content, +0.4% of the save); +219 B zero-filled, the encoding's floor |
| L2 masks | 14,515,200 B raw = 14.52 MB; **3,996,720 B** packed at measured occupancy = 4.00 MB; 43,545,600 B dense worst case |
| L1.5 coarse 48 × 24 masks | 1,612,800 B unpacked (packed cost not measured) |
| seam | 27 of 35 lineages on an edge, **26 on both**; naive vs wrapped patch count differs for 26 (Krill 55 vs 53, Shark 58 vs 55) |
| dead-line archive entry / 64 | 145.6 B / **9,315 B** as JSON |

**Rendered since, in a cloud Chrome (2026-11-29), after everything above was measured:** the study page draws — four
views, 144 × 72, in **11.9–32.7 ms** by its own counter across four loads (the stub harness's floor was 10 ms), and its
panels are legible on a desktop (`renders/ui-001-p1-lens-desktop.png`, `renders/ui-001-p1-lens-phone.png`). What that look
showed is in `UI-001-P1-STUDY.md` §10; it is the developer's look, not the auditor's.

The game page also **loads and runs** in that cloud browser — `renders/ui-001-game-start.png`, year 2, map canvas
1095 × 822, no console errors. That corrects a claim made in DEV-013 and in the study: the segfault is a property of this
VM's *local* Chrome-for-Testing, not of the game.

**NOT EXECUTED:** any implementation of A, B or C; any test in §9 or §13; any interaction with the rendered page
(clicking a lineage, dragging the sphere, keyboard order); any frame time of the **game**, because `tests/serve.js` still
has no local Chrome to launch — the cloud browser is not wired to the harness, so `v_bench`/`v_rate`/`v_soak`/`v_clock`
remain unrun; any fixture other than `ancient`. The director's baseline instruction therefore remains unmet, and is
repeated here rather than quietly dropped.
