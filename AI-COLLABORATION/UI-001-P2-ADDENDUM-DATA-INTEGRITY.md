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
| 2 | the id is in `tomb`, `chain` or `shape` | `evicted` | the name, "its record was evicted" |
| 3 | the id is in `histNames` | `unknown` | the name, "there was a record; what became of it is no longer known" |
| 4 | absent from all of the above, **and** `namesDropped === 0` **and** `tombDropped === 0` | `never recorded` | "never recorded" |
| 5 | absent from all of the above, and either counter is `> 0` | `unknown` | "whether it was ever recorded cannot be determined" |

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
- `histShape.firstYear` must equal `hist[0].y` — an independent check that the ring is anchored to the same years;
- every column array's length must equal `rows` **exactly** — `===`, so a trailing value is refused as well as a short one;
- the ten fields must be present exactly, each of its declared `$ta` type.

A payload that shortens every column to the same length fails on the first comparison, because `hist` did not shrink with
it. A payload that also rewrites `hist` is a different and larger corruption — `hist` is validated by `checkGame`'s
existing checks, and the `firstYear` comparison binds the two structures together so they cannot drift independently.

No new scalar is introduced: the design gains a validation rule, not a field, and the ring header stays as specified.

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
| `t_hist_rows_mismatch` | `hist` shortened by one, columns untouched | refused on `firstYear`/`rows` |
| `t_hist_anchor` | `firstYear` shifted by one | refused |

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
