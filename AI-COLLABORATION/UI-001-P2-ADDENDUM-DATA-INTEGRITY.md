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

- `rows := n` — the ring's own count (one byte, `0 … 40`), **not** `hist.length`, which at migration can already
  hold 40 rows the ring never recorded (§B.1);
- `histShape.firstYear` is the **permanent recording-start year**, stamped once by the migration (proposal §13.2) —
  *not* `hist[0].y`. It never moves: the 40-row window ages out beneath it, so `hist[0].y` is the oldest row still
  retained and changes as rows drop off;
- `hist[0].y` is the oldest year **still recorded**, and it is neither the first record after migration nor bounded by it:
  `hist` predates v3 (build 58) and is carried through the migration, so straight after upgrading it holds rows from
  *before* `firstYear`. The shape ring's rows are the **last `n`** of `hist`, where `n` is the ring's own count;
- the first record ever written does have a special relation to `firstYear`, and it is a **writer property** measured where
  it lives, not a load-time rule about `hist[0]` — see item 7;
- every column array's length must equal `rows` **exactly** — `===`, so a trailing value is refused as well as a short one;
- the ten fields must be present exactly, each of its declared `$ta` type.

A payload that shortens every column to the same length fails on the first comparison, because `hist` did not shrink with
it. A payload that also rewrites `hist` is a different and larger corruption — but it is **not** one the code catches today:
`checkGame` never mentions `hist` (see below). The start marker binds the ring to the world's history — the oldest row
must fall inside the window the writer can produce, and no column may outrun the rows — but the binding is only as
trustworthy as the validation of `hist` itself.

### B.1 The count cannot be `hist.length` — this retires an earlier claim

`hist` is the world's record, not the ring's. It exists in every v2 save, it survives the migration untouched, and at the
moment of upgrading it can already hold 40 rows from **before** `firstYear`, while the shape ring holds none. So
`rows := hist.length` — the rule this addendum argued for in its first version — is wrong at exactly the moment it matters,
and it would refuse every freshly migrated world. That claim is withdrawn.

What is needed is the ring's own count. Two ways exist and only one of them is honest:

- **Derive it** by counting `hist` rows at or after `firstYear`. This fails in the resumed case, where the ring's first row
  is labelled `firstYear − yearStep()` and would be excluded — an off-by-one that silently shifts every column by a row.
- **Store it**: `histShape.n`, one byte, `0 … 40`. The ring counts its own rows, the validator compares every column to
  `n`, and `hist` supplies the clock for the last `n` rows. One byte, no invented history, and no inference that depends
  on a pace that was in force years ago.

`n` is a schema addition and therefore a **director decision**, not something this pass may adopt silently. The canonical
block writes it `n: <proposed>`, and the validation requirement is stated in terms of `n` rather than of `hist.length`.

The first-record relation is still true and still worth testing — `y === firstYear` for a migration between years and
`firstYear − yearStep()` for a resumed year — but it is a property of the writer, provable only while nothing has aged
out, so it belongs in a writer test and never in `checkGame`.

**`hist` must earn that independence.** `checkGame` in the committed `saves.js` does not mention `hist` or `histShape` at
all. It validates map arrays, map sizes, lineage lists, cover values and the year's waiting work — including a sweep for
non-finite values over **every typed array** on the planet (`saves.js:194–195`) — but `hist` is a plain array of objects
and `histNames` a plain object, so that sweep passes over both without looking. `hist` is independent of the packed
columns; it is not thereby trustworthy, and the auditor is right that this had to be said.

**Two separate validations, not one.** The whole inherited `hist` array is checked on its own terms (items 1–4), and the
shape ring is checked against its own count `n` (items 5, 7, 8). Neither may stand in for the other: `hist` can be
perfectly formed and still say nothing about how many rows the ring holds.

The implementation must validate, in `checkGame`, and **refuse the load** (`bad(...)`, the fatal path, not a warning)
when any of these fails:

1. **Presence and type.** `hist` is an array of objects. A planet with no `hist` is a planet that has never simulated, and
   it is accepted **only** when it has no `histShape` either — no recorder, no ring. It normalises to `[]`, and nothing is
   invented. A planet with `histShape` but no `hist` is malformed.
2. **Row shape.** Every row has an integer, finite `y`, and a finite `geo`. A row that is not an object, or whose `y` is
   missing, fractional or not finite, is refused.
3. **Order and cadence.** `y` is an integer and increases strictly down the record; the last `y` is not greater than the
   planet's year; and **no consecutive gap exceeds 30 years** — the ceiling `yearStep()` can return (`sim.js:3501`). The
   step itself is not required to be constant, because `yearStep()` changes as geological time does, so the gap rule is
   the bound that survives a change of pace; it is the same rule stated in item 7.
4. **Length.** `hist.length ≤ 40`. The `H.length > 40` splice is the writer's guarantee; the reader does not assume it.
5. **Every column matches the ring.** Each `histShape` column has exactly `n` entries — `===`, so a trailing value fails
   as a short one does — with the ten declared fields, each of its declared type.
6. **The start marker.** `firstYear` is an integer year not later than the planet's year, and `firstGeo` an integer in
   `0 … geoYears`. Both are set only by the migration, never defaulted, never recomputed from `hist`, and never `null` —
   **no valid save contains a null marker** (see the empty-history rule). Nothing ties `hist[0].y` to `firstYear`, because
   `hist[0]` may be a pre-migration row.
7. **The count, and the invariants that survive wrapping.** `n` is the ring's own row count: `0 ≤ n ≤ 40` and
   `n ≤ hist.length`, because the ring's rows are the last `n` of `hist`. Each column is exactly `n` long. What may be
   asserted about rows without knowing any historical pace is: every `y` an integer, strictly increasing, the last not
   beyond the planet's year, and consecutive gaps no greater than **30** — the largest value `yearStep()` can return
   (`sim.js:3501`). That bound comes from the pace rule, not from a stored step, so it holds after `p.geo` changes.
   **`hist[0].y` is not validated against `firstYear` at all.** A wrapped ring's oldest row is simply a later record, and
   a pre-migration row is an earlier one; both are legitimate.
8. **The alignment is a suffix.** Column index *i* corresponds to `hist[hist.length − n + i]`: the ring holds the last
   `n` years of the record, so the same `i` is a different `hist` row before and after a wrap. This is what makes a
   shifted or shortened column detectable; it is not a claim that `hist[0].y` is the start.
9. **Nothing silently defaults.** Missing, malformed or inconsistent history is a clear validation error naming the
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
| `t_hist_hist_corrupt` | `hist` with a non-integer `y`, a 31-year gap, or 41 rows | refused by the inherited-record checks (items 1–4), columns untouched |
| `t_hist_n_over_hist` | `n` greater than `hist.length` | refused |
| `t_hist_column_len` | one column one value shorter or longer than `n` | refused |
| `t_hist_alignment` | one column shifted a row against the suffix | refused; index *i* is `hist[hist.length − n + i]` |
| `t_hist_suffix_advance` | records written past a wrap: `n` and the suffix grow together | accepted; row *i* tracks the last `n` rows |
| `t_hist_wrap41` | 41 rows written so the first ages out; `firstYear` unchanged | **accepted** — a wrapped oldest row is not compared with `firstYear` |
| `t_hist_resumed` | migration mid-year, the resumed year completes: first row `y === firstYear − yearStep()` | **accepted** |
| `t_hist_first_record` | fresh migration, first record written (writer test, not `checkGame`) | `y` is `firstYear` or `firstYear − yearStep()` |
| `t_hist_count` | `n` greater than `hist.length`, or a column longer than `n` | refused |
| `t_hist_count_after_upgrade` | a v2 save with 40 pre-migration rows, migrated | **accepted** with `n = 0` |
| `t_hist_gap` | two rows 31 years apart | refused (the pace caps at 30) |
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
4. `UI-001-P2-DATA-PROPOSAL.md`: the ring's validation requirement, and the note that `n` is proposed, not adopted.

Nothing else changes. No implementation, no `SAVE_VERSION` change, no simulation, RNG, identity-hash or rendering change.

## Decisions, after the audit

The auditor accepted in prose: **four-connected** as the range definition (with the label), **`OCC = 0.001`** as the
initial threshold, **the 19-byte packed representation** provisionally, **animal history population-only**, and
**`checkGame` validation as a prerequisite** for any version bump. The decision table in `AUD-022` arrived with its value
cells empty, so nothing is inferred from it — the prose is the record.

Still open for the director: the **tombstone cap of 256**, the **`unknown`-state wording pair** in §A, and
**implementation authorisation**, which has not been requested.
