# UI-001-P2 — corrective addendum: data integrity

Answers the three items in `AUD-022` §A–§C and confirms §D. Nothing here is implemented; `SAVE_VERSION` is still `2`.
Every decoder behaviour below was measured against `saves.js` as committed, not assumed.

---

## A. Classification after `nameLost` overflows

**The defect in the current specification.** §1 of `UI-001-P2-SPEC-FINAL.md` says a lineage is `never recorded` when it
has "no `histNames` entry, and is not in `nameLost`". That is only sound while `namesDropped === 0`. Once `nameLost` has
overflowed, an id that *did* have a name can be absent from both collections, and a global counter cannot say which id it
was — so the rule would print "never recorded" for a lineage whose name was dropped. The auditor is right, and the fix
must be structural rather than a footnote.

**The corrected rule.** Absence proves nothing when a collection that could have held the evidence has lost entries.
`never recorded` therefore requires **every** loss counter to be zero:

| # | Condition (first match wins) | State | What the lens may say |
| --- | --- | --- | --- |
| 1 | an archive entry exists for the id | `recorded` | its name and its end |
| 2 | **in `chain`, and has a shape** | `held` | the name, the dates, its last range drawn |
| 3 | **in `chain`, and has no shape** | `chain only` | the name and dates, "its last range was not kept" |
| 4 | **in `tomb`, and not in `chain`** | `evicted` | the name, "its record was evicted" |
| 5 | in `histNames` | `unknown` | the name, "there was a record; what became of it is no longer known" |
| 6 | absent from every collection, **and** `namesDropped === 0` **and** `tombDropped === 0` | `never recorded` | "never recorded" |
| 7 | absent from every collection, and either counter is `> 0` | `unknown` | "whether it was ever recorded cannot be determined" |

**The order is the whole rule.** A retained lineage is never `evicted`: `chain` is tested **before** `tomb`, and an id in
both is `held` or `chain only`, because being kept is the stronger and more recent fact. `shape` never classifies anything
on its own — it only separates `held` from `chain only` — so an id in `shape` without `chain` cannot be promoted or
demoted by it. Row 4's "and not in `chain`" is therefore not redundant with the row order: it is the condition that makes
*evicted* mean "the record is gone", which was the original point of the tombstone.

Two consequences worth stating plainly:

- **`tombDropped` matters as much as `namesDropped`.** A dropped tombstone could have been this id's eviction, so an
  absent id is not provably unrecorded while tombstones have been lost. Both counters must be zero, not one.
- **`unknown` carries two sentences, not one.** Case 3 knows a record existed and has lost it; case 5 does not know whether
  a record existed at all. Printing case 3's sentence for case 5 would overclaim in the opposite direction — asserting a
  record that may never have existed. One state code, two renderings, each tied to the evidence that justifies it, and a
  test that asserts the pairing (`t_hist_unknown_voice`).

The recovery path is unchanged and needs no new storage: when `namesDropped === 0` and `tombDropped === 0`, absence is
genuine proof; the counters are what licence the strong claim. No per-id record is added.

## B. An independent expected length for the columns

**Where the number comes from.** From the save's existing year record, not from the arrays being checked. `recordYear()`
runs **once per simulated year** and keeps the last 40 entries (`sim.js:1703`, `1712`; `H.length > 40` splices from the
front), and every entry carries its own `y`. So `hist` is already an independent per-row index *and* an independent
per-row time stamp, saved in every world since build 58:

- `rows := hist.length` — a count the packed columns cannot influence;
- `histShape.firstYear` is the **permanent recording-start year**, stamped once by the migration (proposal §13.2) —
  *not* `hist[0].y`. It never moves: the 40-row window ages out beneath it, so `hist[0].y` is the oldest row still
  retained and changes as rows drop off;
- `hist[0].y` is the oldest retained year, and it is **not** strictly later than `firstYear`: a record is labelled with
  the year just lived (`y = this.year - yearStep()`, `sim.js:1721`, after the clock advances at `1747`), so the first row
  after a migration between years is written with `y === firstYear`. The window, not an inequality, is the rule;
- every column array's length must equal `rows` **exactly** — `===`, so a trailing value is refused as well as a short one;
- the ten fields must be present exactly, each of its declared `$ta` type.

A payload that shortens every column to the same length fails on the first comparison, because `hist` did not shrink with
it. A payload that also rewrites `hist` is a different and larger corruption — but it is **not** one the code catches today:
`checkGame` never mentions `hist` (see below). The start marker binds the ring to the world's history — the oldest row
must fall inside the window the writer can produce, and no column may outrun the rows — but the binding is only as
trustworthy as the validation of `hist` itself.

No new scalar is introduced: the design gains a validation rule, not a field, and the ring header stays as specified.

**`hist` must earn that independence.** `checkGame` in the committed `saves.js` does not mention `hist` or `histShape` at
all. It validates map arrays, map sizes, lineage lists, cover values and the year's waiting work — including a sweep for
non-finite values over **every typed array** on the planet (`saves.js:194–195`) — but `hist` is a plain array of objects
and `histNames` a plain object, so that sweep passes over both without looking. `hist.length` is independent of the packed
columns; it is not thereby trustworthy, and the auditor is right that this had to be said.

Before `hist.length` may be used as the expected count, the implementation must validate, in `checkGame`, and **refuse the
load** (`bad(...)`, the fatal path, not a warning) when any of these fails:

1. **Presence and type.** `hist` is an array of objects. A planet with no `hist` is a planet that has never simulated, and
   it is accepted **only** when it has no `histShape` either — no recorder, no ring. It normalises to `[]`, and nothing is
   invented. A planet with `histShape` but no `hist` is malformed.
2. **Row shape.** Every row has an integer, finite `y`, and a finite `geo`. A row that is not an object, or whose `y` is
   missing, fractional or not finite, is refused.
3. **Order and cadence.** `y` increases strictly down the ring, and the last `y` is not greater than the planet's year.
   The step is not required to be constant: `yearStep()` changes as geological time does, so only strict increase and the
   upper bound are checked.
4. **Length.** `hist.length ≤ 40`. The `H.length > 40` splice is the writer's guarantee; the reader does not assume it.
5. **Every column matches.** Each `histShape` column has exactly `hist.length` entries — `===`, so a trailing value fails
   as a short one does — with the ten declared fields, each of its declared type.
6. **The start marker.** `firstYear` is an integer year and `firstGeo` an integer in `0 … geoYears`; both are set only by
   the migration, never defaulted, never recomputed from `hist`, and never `null` — **no valid save contains a null
   marker** (see the empty-history rule). `firstYear` is not later than the planet's year.
7. **The first row is the year in progress at migration.** A record is labelled with the year that has just been lived,
   so the first row written after the migration carries `y === firstYear` when the step sits between years, and
   `y === firstYear − yearStep()` when the load resumed a year that was already in progress (the clock advances at
   `sim.js:1747` before the stages that end in `recordYear`, and `1721` subtracts one step). The validator therefore
   requires `firstYear − yearStep() ≤ hist[0].y ≤ firstYear`, **not** `hist[0].y > firstYear`.
7. **The alignment.** Column index *i* corresponds to `hist[i]`, so with `hist.length` rows the window is exactly
   `hist`. This is what makes a shortened column detectable; it is not a claim that `hist[0].y` is the start.
8. **Nothing silently defaults.** Missing, malformed or inconsistent history is a clear validation error naming the
   planet and the field, never a zero, never an empty ring, never a repaired year.

**The empty-history rule, exactly.** Two earlier drafts of this paragraph were wrong and are superseded here, not
edited away. The first called a numeric `firstYear` with no rows malformed; the second invented a null-marker state and
claimed the migration writes it. Neither survives contact with proposal §13.2, which stamps the markers from the planet's
own clock — so a migrated world always has **integers**, even with an empty ring.

- **The only empty-history state after migration.** `hist` is empty; `firstYear` and `firstGeo` are the integers the
  migration stamped (`firstYear = P.year`, `firstGeo = P.geoYears || 0`); `cols` is empty. This is a world saved between
  its migration and its first completed year. Nothing is invented: the marker records a moment, not a row. No year is
  invented to fill the gap and no row is fabricated to justify one.
- **The no-recorder state is absence, not null.** A planet that has never simulated has no `hist` and no `histShape` at
  all — that is the genuine uninitialised case, and it is the only one. A present `histShape` must carry integer markers.

Malformed: any `cols` entry with no rows; `histShape` present with a null `firstYear` or `firstGeo` (**no valid save
produces a null marker**); a non-empty `hist` with no `histShape`; `firstYear` later than the planet's year; `firstGeo`
greater than `geoYears`. `cols` empty with a non-empty `hist` stays valid — years but no lineages.

An empty `cols` with a non-empty `hist` is **valid and different**: it is a world that has recorded years but no lineages
at all (`frozen` is the fixture), and the validator must not confuse "no years" with "no life".

**Measured against the codec as committed** (small reproduction, `saves.js:71–72`):

| Payload | Today | Required |
| --- | --- | --- |
| one column shortened to an even byte count | **ACCEPTED**, 2 zeros, no error | refuse |
| several columns shortened | **ACCEPTED** | refuse |
| **all** columns shortened together | **ACCEPTED** | refuse |
| trailing extra values (6 in a 4-row ring) | **ACCEPTED** | refuse |
| a field missing entirely | **ACCEPTED**, reads `undefined` | refuse |
| odd byte count | refused ("a number list is cut short") | refuse (already) |
| unknown element type | refused ("an unknown kind of number list") | refuse (already) |

Only two of the seven are caught today. The even-byte truncation is caught by nothing: 6 base64 characters decode to 4
bytes, which is a whole multiple of the element size, so the length test passes and a short array is returned.

## C. The malformed-payload tests

All are `t_hist_*`, run at implementation time. Each must assert a **refusal with a message**, never a silent default.

| Test | Constructs | Asserts |
| --- | --- | --- |
| `t_hist_trunc_single` | one column cut to 4 bytes | refused; the defect of §B reproduced |
| `t_hist_trunc_several` | three of ten columns shortened | refused |
| `t_hist_trunc_all` | every column shortened to the same length | refused — the case a self-referential count would miss |
| `t_hist_trailing` | one column one value too long | refused (`===`, not `>=`) |
| `t_hist_missing_field` | a field deleted from one entry | refused, naming the field |
| `t_hist_odd_bytes` | a 5-byte payload | refused by the codec (regression guard) |
| `t_hist_bad_type` | `$ta: "u24"` | refused by the codec (regression guard) |
| `t_hist_rows_mismatch` | `hist` shortened by one, columns untouched | refused on the row count |
| `t_hist_alignment` | one column shifted a row against `hist` | refused; index *i* is `hist[i]` |
| `t_hist_start_marker` | 41 rows written so the first ages out, `firstYear` unchanged | **accepted** — the start marker does not move |
| `t_hist_first_row` | migration between years, one year completed: `hist[0].y === firstYear` | **accepted** |
| `t_hist_first_row_resumed` | migration mid-year, the resumed year completes: `hist[0].y === firstYear − yearStep()` | **accepted** |
| `t_hist_first_row_early` | `hist[0].y` more than one step before `firstYear` | refused |
| `t_hist_first_geo` | `firstGeo` beyond `geoYears`, or null | refused |

The first four are the ones that matter: they are accepted by today's codec, and they are the reason `checkGame` gains
the rule before the version bump rather than after it.

## D. Test status: what is proven and what is promised

The reference-model tests in `UI-001-P2-FINAL-VALIDATION.md` §2 prove the *specification*, not the implementation. That
distinction is now recorded where the tests are named:

| Test | Status |
| --- | --- |
| `t_hist_states` (insert, evict, wraparound, lookup after overflow) | **implementation-time requirement** — reference model only today |
| `t_hist_unknown_voice` | implementation-time requirement |
| `t_hist_exactly_once` | implementation-time requirement — no recorder exists |
| `t_hist_schema` and the nine `t_hist_trunc_*`/anchor tests above | implementation-time requirement — the failure is measured, the fix is not written |
| nine-fixture calibration (§1), 33 = 10 + 11 + 12 (§4), 240/240 round trip (§6) | **measured now**, reproducible from this commit |

The implementation must run these against the real storage and lookup functions, and every animal and plant removal path
must be exercised, not just the one the diagnostic happened to hit.

---

## What this changes in the specification

1. `UI-001-P2-SPEC-FINAL.md` §1: the `never recorded` row, plus the conservative-classification paragraph (§A above).
2. `UI-001-P2-SPEC-FINAL.md` §2: the validation rule tied to `hist`, with the measured decoder table.
3. `UI-001-P2-SPEC-FINAL.md` §5: tests split into measured now and implementation-time requirements.
4. `UI-001-P2-DATA-PROPOSAL.md`: the ring's validation requirement, and a note that no field is added.

Nothing else changes. No implementation, no `SAVE_VERSION` change, no simulation, RNG, identity-hash or rendering change.

## Decisions, after the audit

The auditor accepted in prose: **four-connected** as the range definition (with the label), **`OCC = 0.001`** as the
initial threshold, **the 19-byte packed representation** provisionally, **animal history population-only**, and
**`checkGame` validation as a prerequisite** for any version bump. The decision table in `AUD-022` arrived with its value
cells empty, so nothing is inferred from it — the prose is the record.

Still open for the director: the **tombstone cap of 256**, the **`unknown`-state wording pair** in §A, and
**implementation authorisation**, which has not been requested.
