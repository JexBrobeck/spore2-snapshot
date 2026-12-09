# A-8 line-by-line justification — `story.js` and `view.js` (DIR-D298)

SPEC-PHONE-LAYOUT-003 line 103 (A-8) asks for a line-by-line justification of any diff to a
mixed-ownership file. `story.js` and `view.js` are named there. This note lists every hunk of both
files between main `4dc39a8` and the frozen candidate `eb938df`, and the decision that authorises it.

The files are unchanged between `547edbc` and `eb938df`: the successor pin changed no product file.

## `story.js` (+34 / −2, five hunks)

| # | hunk | line | what the line does | decision | why it is presentation-safe |
|---|---|---|---|---|---|
| 1 | `@@ -31,6 +31,9 @@` | new `UNRECORDED` const | the wording for a notice with no recorded cause: "cause not recorded for this notice: nothing in the cause ledger was written for it when it happened." | DIR-D269 R05 (wording) | a string constant. It writes no save field and draws no RNG. |
| 2 | `@@ -141,6 +144,16 @@` | `worldSeq`, `worldOf(P)`, `elsewhere(P, sub)` | gives each planet object a private token that says which world wrote a ledger id, and answers whether a subject came from another world. The token is `enumerable: false`, so it never reaches a save. | DIR-D266 D | no state is added to the save or to the simulation. The token lives on the live object only. |
| 3 | `@@ -178,6 +191,7 @@` | `fromLedger` gains `if (elsewhere(P, sub)) return null;` | an id from another world is not treated as this world's event | DIR-D266 D | removes a wrong explanation. It reads the ledger and returns; it writes nothing. |
| 4 | `@@ -201,6 +215,9 @@` | `explainSubject` gains `if (sub.type === 'event' \|\| elsewhere(P, sub)) return { …, none: UNRECORDED };` | an event id with nothing in the ledger, or one from another world, is reported as not recorded instead of being explained by whatever now carries that number | DIR-D266 D | presentation of the Why? card only. No save field, no cost, no RNG. |
| 5 | `@@ -336,6 +353,21 @@` | `whyById(id, lead, w)` and `showUnrecorded(text)` | opens a recorded event by its stable ledger id (never by its words), and shows the "not recorded" card when the id does not resolve in this world | DIR-D262 D, DIR-D269 R05 | reads the ledger by id and paints the overlay. `window.__lastWhy` is a test handle, not save state. |
| 6 | `@@ -368,5 +400,5 @@` | the `window.Story` export list | exports `whyById`, `worldOf`, `showNone`, `showUnrecorded` so the Journal's rows can ask Why? of their own subject | DIR-D262 D | an export list. No behaviour changes for any existing caller. |

Measured effect: with the world settled and paused, the story overlay (`Story.showNone`) was left
open for 5 s on `eb938df` and on `4dc39a8`. World hash, settings hash, RNG digest, energy bank and
year were identical before and after on both builds (DIR-D298 probe). The file draws no RNG and
writes no save field.

## `view.js` (+12 / −5, five hunks)

| # | hunk | line | what the line does | decision | why it is presentation-safe |
|---|---|---|---|---|---|
| 1 | `@@ -101,7 +101,7 @@` | `invalidateTapPair(why)` | the function now takes a reason and, when `window.__lsTapLog` is on, records the tap it drops before blanking it | DIR-D250 §2 | the new work is inside `tapLog`, which returns at once unless a test sets `window.__lsTapLog`. The product never sets it. |
| 2 | `@@ -111,6 +111,11 @@` | `tapLog(e)` | appends `{view, tool, z, cx, cy, cv, rect, …}` to `window.__lsTapLogData`, and only when `window.__lsTapLog` is set | DIR-D250 §2 | a read of existing values into a test array. It does not touch `lastTap`, the camera or the save. |
| 3 | `@@ -123,18 +128,18 @@` | reason arguments at four call sites: `'second-finger'`, `'drag'`, `'cancel'`, `'lostcapture'` | the same four invalidations keep their order and their effect; each now names its reason for the log | DIR-D250 §2 | the call sites are unchanged in condition and order. Only the optional argument is new. |
| 4 | `@@ -142,6 +147,8 @@` | `tapLog({where:'end', …})` in `endDrag` | records the pair decision (client point, pixel point, cell, event time, pairing, age, held tap) before the existing `if (pairsWith(...))` branch | DIR-D250 §2 | a log write placed before an unchanged branch. It reads `pairsWith` and does not call it twice. |
| 5 | `@@ -155,7 +162,7 @@` | `lostpointercapture` passes `'lostcapture'` to `invalidateTapPair` | the handler keeps its comment, its `had` test and its `ptrs.size` reset; only the reason argument is new | DIR-D250 §2 | the invalidation is unchanged. `tapLog` is the only new work, and it is gated on `window.__lsTapLog`. |

Inside the product, `window.__lsTapLog` and `window.__lsTapLogData` appear only in `view.js`. The
only other reader is the preflight: `check-layout-shell.js:1285` sets the flag when `LS_TAPLOG` is
set and `:1476` reads the array back. With the flag off, all five hunks reduce to one falsy test.

## What the two files do not do

- Neither writes a save field: `Saves.snapshot()` covers the same fields before and after.
- Neither draws from the planet's RNG. The wrapper probe recorded 0 draws while the overlay was
  open, and 0 draws while the Journal, Time, Atlas and Experiment trays were open.
- Neither spends energy or changes a cost: the bank stayed 300 in every window.
- Neither changes a settings value: the settings digest stayed `d711c5ce771eb423` in every window.

## The one measured behaviour change that is not in these files

The same relative tap lands on a different tile on `eb938df` than on `4dc39a8`, because the camera
retained after a fixture restore differs (`cx, cy` = 49.5, 52 against 53.66, 50.76). That is the
layout fit, not `story.js` or `view.js`. For the same camera and the same tile the two builds give
byte-identical results (DIR-D298 raise equivalence).
