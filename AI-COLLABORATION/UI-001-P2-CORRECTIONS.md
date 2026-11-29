# UI-001-P2 — corrections after the AUD-018 review

Nine corrections. Each one names what was wrong, what it is now, which sections and tests it changes, and what it does
**not** change: no audit item is closed by a wording correction, and no evidence is newer than the last measurement.

The edited documents are `UI-001-P2-DATA-PROPOSAL.md` and `UI-001-P2-AUDIT-RESPONSE.md`. They were edited in place rather
than left as they were and overlaid with a correction, because two documents that disagree is exactly the failure this
addendum exists to fix.

---

## C1 — Storage arithmetic (must fix)

**What was wrong.** The audit response declared nine 16-bit fields and then said 28 bytes a row. Both halves cannot be
true: nine fields of 2 bytes are **18**, and the 12 bytes I had added for a year (`Uint32`) and a geological year
(`Float64`) were never part of the row — they belong to the ring row, not to each shape. 24 × 40 × 28 = 26,880 was
arithmetic on a miscount.

**What it is now.** Ten stored numbers, **19 bytes**: the nine aggregates at 2 bytes each, plus `patches` at one — and
`patches` is stored, not derived (C4). 24 cover-bearing lineages × 40 records × 19 B = **18,240 B raw**.

Three different costs, kept apart because they are different quantities:

| Cost | Figure | How known |
| --- | --- | --- |
| Raw typed arrays | **18,240 B** | arithmetic on the declared types |
| In the save's JSON tree | **≈24,300 B** + ~24 array headers | base64 is 4/3 (`saves.js` writes `$ta`/`d`); derived, not measured |
| Compressed in the file | **unmeasured** | the summary-ring precedent is +12 %, which would suggest 21–24 KB; that is an estimate |

The measured 50,400 B in proposal §5 was a *different* representation — nine numbers as `Float32Array` over 35 lineages —
and it stays in the table as the measured baseline, labelled as such.

**Affected.** `UI-001-P2-AUDIT-RESPONSE.md` §4 (table, byte paragraph, the "Semantics" bullets, the falsifying test);
`UI-001-P2-DATA-PROPOSAL.md` §5 (a packed row added beside the Float32 row). Test `t_hist_schema` now asserts the packed
length (19 × rows) as well as the values.

## C2 — The migration boundary (must fix)

**What was wrong.** Two meanings for one name. Proposal §6 and §13.2 define `from` as **the planet's year**; my answer 6
defined it as **a row index**, said it was `rows.length` after migration, and then wrote a test expecting `from: 2` in a
place where `2` is the **save version** the world was migrated from (`Saves.open()` returns `{g, from: v0}`). Three
different things, one word.

**What it is now.** One meaning per name, and no index anywhere:

- `histShape = { v, firstYear, firstGeo, cols }` — the planet's own clock at the moment the step ran. `firstYear = null`
  means "no shape recorded yet". The word `from` is retired from the shape record.
- `Saves.open()`'s `from` keeps its existing meaning — the save version upgraded from — and the test says
  `opened.from === 2` explicitly, so the two can never be read as one.

**Affected.** Audit response §6 (behaviour and all three tests); proposal §6 (the field list, the "why a bump" paragraph,
the old-saves paragraph) and §13.2 (the step's description and its test). Test `t_save_v3` asserts
`histShape.firstYear === P.year` and `opened.from === 2`.

## C3 — Ancestry names after eviction (must fix)

**What was wrong.** Answer 1 said an evicted reference renders as `gone` "and nothing else — no reconstructed name".
Proposal §13.1 said the `gone` state shows the name from the child's `parentName`. Both were written by me; they cannot
both stand.

**What it is now.** The distinction is **stored fact versus inference**, not present versus absent:

- **Displayable.** A name that was *saved on a surviving record*: the child's `parentName`, written at birth from the
  parent that existed then (D-003's rule, applied to naming), and `histNames[id]`, written by `recordYear` while the
  lineage was alive. These are historical data. The lens may show them.
- **Never derived.** A name inferred from another id, from `histNames` of a different lineage, or from a naming pattern.
  There is no such path and there will not be one.

So `gone` shows **a name and nothing else** — no shape, no dates, no parent — and says which of the two reasons applies
("its record was evicted" or "never recorded"), decided by `dropped` and `firstYear`, never by absence alone.

**Affected.** Audit response §1 (the `gone` rule); proposal §13.1 (the three-state table). Test `t_hist_evict` (c)
becomes: no *shape or date* is rendered for a `gone` id, and every rendered name traces to `parentName` or `histNames`.

## C4 — Patch count (must fix)

**What was wrong.** The audit response said patch count "is computed at render time from the same stored numbers". It
cannot be: a cell count, a centroid, two latitude bounds and one spread do not determine connected components. Two
distributions with identical aggregates can have different patch counts, which means the claim was not merely
expensive — it was impossible, and I wrote it.

**What it is now.** **Stored**, as a tenth number, with the rule written down:

- **4-connected** (a shared edge joins; a corner does not), on the map's own longitude wrap `((i + di + W) % W)`.
  **Superseded choice:** this pass wrote 8-connected, and the measured calibration behind `UI-001-P2-SPEC-FINAL.md` §6
  shows the two rules disagree for 12 of 24 lineages — so the rule was reversed to 4 on evidence, not preference;
- `Uint8`, saturating at **255**, which is read as "255 or more" — a count that large is "fragmented", and the lens says
  so rather than a number it cannot defend;
- the wrap and the connectivity are part of the definition, because both change the count (**26 of 35** lineages here
  straddle the seam).

Proposal §3 already had `patches` as one of its nine; the audit response was the document that went wrong.

**Affected.** Audit response §4 (the table and the paragraph that denied it); proposal §3 (4-connected → 8-connected, and
why). Test `t_hist_shape` case 4 is the one that matters: a band across the seam must count **1**, and a 4-connected
implementation counts 2.

## C5 — Coverage is not occupancy (clarify)

**What was wrong.** I defined `share = cells / habCells`, which silently redefined the game's `sp.share` — a *coverage*
fraction — as the fraction of tiles holding any cover at all. Under that definition a tile with 0.001 cover and a tile
with 1.0 are identical, which would make the lens report colonisation as if it were abundance.

**What it is now.** Both are stored, and neither is allowed to stand in for the other:

| Stored | Meaning | Answers |
| --- | --- | --- |
| `cells` | tiles with `cover ≥ 0.001` | **where** it is — the occupied range |
| `shareBp` | `Σcover / habCells × 10,000` | **how much** of its habitat it covers — the existing `sp.share`, in basis points |

`OCC = 0.001` is a named constant, not a magic number, and it is the threshold `cells` counts at. A lineage can hold its
`cells` steady while `shareBp` falls — that is thinning, and it must be visible as thinning.

**Affected.** Audit response §4 (fields 1–2, the semantics bullets, the test); proposal §3 (row 1 and row 2). Test
`t_hist_schema` gains: a world where cover is halved on every occupied tile keeps `cells` and halves `shareBp`.

## C6 — Latitude (clarify)

**What was wrong.** Answer 3 said the mean latitude is "the arithmetic mean of φ"; answer 4 called it "cover-weighted".
Two formulas, one field.

**What it is now.** One formula, used by the centroid's latitude and by nothing else:

```
w    = cover × cos φ            (area-fair: a polar tile counts less than an equatorial one)
lat  = Σ(w·φ) / Σw              reported in degrees, ×100 stored
latMin, latMax                  the unweighted extremes of occupied tiles
cos, sin, lat                   share the same Σw, so the three cannot be computed against different denominators
```

**Affected.** Audit response §3 (the sentence that said arithmetic) and §4 (field 6); proposal §3 (row 5 previously read
"cell index", now degrees). Test `t_hist_shape` case 5: a cap around the pole must give a latitude between the cap's
extremes and a finite centroid.

## C7 — Exactly-once against a bounded archive (must fix)

**What was wrong.** Answer 8 said "the number of `extinct` entries equals the number of removals" while answer 1 bounded
the archive at 256 chains. Once an entry is evicted the totals cannot stay equal, so the test would fail for the right
reason and be read as the wrong one.

**What it is now.** Two different claims, kept apart:

- **At the event.** A removal is recorded exactly once, keyed by an **event id** stamped on the lineage
  (`sp.death = { y, geo, event, recorded: true }`). The test runs at the moment of each event: one stamp, one ledger
  entry, same event id, and no second entry for that id ever.
- **Over time.** Four counters, each with one meaning:

| Counter | Meaning | Invariant |
| --- | --- | --- |
| `deathsTotal` | every removal, by kind | monotonic, never decreases |
| `deathsRecorded` | events that got a stamp and an entry | ≤ `deathsTotal`; the gap is the bug |
| `deathsRetained` | entries currently in the archive | ≤ `deathsRecorded` |
| `deathsEvicted` | entries dropped from the archive | `retained + evicted == recorded` |

`deathsRecorded < deathsTotal` is a defect, not a normal state; `deathsEvicted > 0` is normal and stated. The ledger's own
trimming (`ledger.js`: 200 years, cap 3,000, major kinds kept) means an *entry* can outlive its *archive row* or vanish
before it — so the exactly-once test is defined on the **event id** and checked inside the ledger's retention window, and
the counters are what the lens reports outside it.

**Affected.** Audit response §8 (behaviour and both halves of the test), §1 (the `gone` explanation now rests on
`deathsEvicted`), §12 (the status note); proposal §13.1 (the archive gains the counters). Tests `t_hist_exactly_once`
(event level) and a new `t_hist_counts` (the four counters reconcile at every checkpoint).

## C8 — The death guard (design detail)

**What was wrong.** `if (sp.died) return` treats year **0** as "not dead", because `0` is falsy. Year 0 is a real year in
this game.

**What it is now.** Presence, not truthiness: `if (sp.death !== undefined) return`. `sp.death` is an object or absent;
`undefined` survives the save round-trip distinctly (`saves.js` encodes it as `$u`), so a loaded world keeps "never died"
and "died in year 0" apart. The stamp is written once, before the splice.

**Affected.** Audit response §8; test `t_hist_exactly_once` gains a death at year 0, which is the case that would have
passed under the wrong guard.

## C9 — Eviction protection (must fix)

**What was wrong.** Answer 1 said an ancestor of a living lineage "is not evictable … however old". Proposal §13.1 says
that if protected chains alone exceed the cap, the oldest protected entry is evicted and counted. My own risk paragraph
then conceded the cap wins — three positions in two documents.

**What it is now.** One rule, and protection is a **priority, not an immunity**:

1. evict unprotected entries first, oldest death then lowest id;
2. when no unprotected entry remains and the cap is still exceeded, evict the **oldest protected** entry, increment
   `droppedProtected`, and show `gone`;
3. `dropped` counts every eviction; `droppedProtected` counts the subset that cost an ancestor of a living lineage.

The lens says "N old lineages were dropped from the record, M of them ancestors of living ones" when `M > 0`. A bounded
record that admits a gap is the design; an unbounded one is not, because it cannot be saved.

**Affected.** Audit response §1 (the rule) and §11 (risk 2 becomes a decision taken, not an open question); proposal
§13.1 (unchanged — it was already right, which is how the contradiction surfaced). Test `t_hist_evict` (d) asserts
`dropped === droppedProtected + droppedUnprotected` and that the survivors are identical on a second run.

---

## What is still a decision, not a correction

1. **`OCC = 0.001`.** The threshold that makes a tile "occupied" is a choice. It is the same order as the simulation's own
   `1e-4` starvation line (`sim.js:3762`), but it is not derived from it.
2. **8-connected.** The alternative is 4-connected, which is stricter about a diagonal join. Both are defensible; only one
   may be in the code, and the counts differ.
3. **Compressed cost is unmeasured.** C1 is arithmetic and a derived base64 factor; the file cost needs the measurement
   that `record_cost.js` already knows how to take.
4. **Animals have no shape.** They carry `pop`/`share`, not `cover`, so the ten numbers describe plants and fungi only.
   Whether the lens should show animal *range* at all is a design question I have not answered, and it is not a storage
   bug — it is a hole in the proposal's coverage of "the Evolution lens".

## What this addendum does not do

- It does not close `AUD-017` or `AUD-018`. Every item above is still open until the auditor says otherwise; a corrected
  sentence is not evidence, and the only evidence that would close anything is a measurement or a passing test.
- It does not implement anything. `SAVE_VERSION` is still 2, no simulation, RNG, hash or rendering code is touched, and
  the identity hash is not re-cut.
- It does not make answer 8 answered. The four unaccounted animal deaths are still unaccounted; C7 makes the invariant
  testable, which is not the same as making it true.
