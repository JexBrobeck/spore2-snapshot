import hashlib, re

def edit(path, pairs):
    d = open(path, encoding='utf-8').read()
    for old, new, label in pairs:
        if old not in d:
            print('skip (absent or applied):', label)
            continue
        d = d.replace(old, new, 1)
        print('applied:', label)
    open(path, 'w', encoding='utf-8').write(d)

A = 'AI-COLLABORATION/UI-001-P2-ADDENDUM-DATA-INTEGRITY.md'
S = 'AI-COLLABORATION/UI-001-P2-SPEC-FINAL.md'
P = 'AI-COLLABORATION/UI-001-P2-DATA-PROPOSAL.md'

# ---------- addendum: the first row is the year in progress, not the one after ----------
edit(A, [(
"- `hist[0].y` is the oldest retained year and must not be earlier than `firstYear` — the alignment check, not a\n  definition;",
"- `hist[0].y` is the oldest retained year, and it is **not** strictly later than `firstYear`: a record is labelled with\n"
"  the year just lived (`y = this.year - yearStep()`, `sim.js:1721`, after the clock advances at `1747`), so the first row\n"
"  after a migration between years is written with `y === firstYear`. The window, not an inequality, is the rule;", 'first-row bullet')])

edit(A, [(
"`checkGame` never mentions `hist` (see below). The start marker binds the ring to the world's history — no row may\npredate `firstYear`, and no column may outrun the rows — but the binding is only as trustworthy as the validation of\n`hist` itself.",
"`checkGame` never mentions `hist` (see below). The start marker binds the ring to the world's history — the oldest row\nmust fall inside the window the writer can produce, and no column may outrun the rows — but the binding is only as\ntrustworthy as the validation of `hist` itself.", 'binding wording')])

# ---------- addendum: item 6, and item 1's parenthesis ----------
edit(A, [(
"6. **The start marker.** `firstYear` is an integer year, not later than the planet's own year, and not later than the\n   oldest retained row (`hist[0].y ≥ firstYear` — equal only while fewer than 40 rows exist). `firstGeo` is an\n   integer, `≥ 0` and `≤` the planet's `geoYears`. `firstGeo` is `null` **exactly when** `firstYear` is `null`. Neither\n   is ever defaulted, and neither is recomputed from `hist`.",
"6. **The start marker.** `firstYear` is an integer year and `firstGeo` an integer in `0 … geoYears`; both are set only by\n"
"   the migration, never defaulted, never recomputed from `hist`, and never `null` — **no valid save contains a null\n"
"   marker** (see the empty-history rule). `firstYear` is not later than the planet's year.\n"
"7. **The first row is the year in progress at migration.** A record is labelled with the year that has just been lived,\n"
"   so the first row written after the migration carries `y === firstYear` when the step sits between years, and\n"
"   `y === firstYear − yearStep()` when the load resumed a year that was already in progress (the clock advances at\n"
"   `sim.js:1747` before the stages that end in `recordYear`, and `1721` subtracts one step). The validator therefore\n"
"   requires `firstYear − yearStep() ≤ hist[0].y ≤ firstYear`, **not** `hist[0].y > firstYear`.", 'start marker items')])

edit(A, [(
"1. **Presence and type.** `hist` is an array of objects. A save with no `hist` field is accepted **only** when there is no\n   `histShape` either (a world saved before its first recorded year); it normalises to `[]`, and nothing is invented.",
"1. **Presence and type.** `hist` is an array of objects. A planet with no `hist` is a planet that has never simulated, and\n"
"   it is accepted **only** when it has no `histShape` either — no recorder, no ring. It normalises to `[]`, and nothing is\n"
"   invented. A planet with `histShape` but no `hist` is malformed.", 'presence parenthesis')])

# ---------- addendum: empty history, third and final form ----------
old_empty = """**The empty-history rule, exactly.** `hist.length === 0` has **two** legitimate shapes, and the earlier draft of this
addendum conflated them by calling a numeric `firstYear` with no rows malformed. That was wrong once `firstYear` is the
permanent start marker rather than the oldest row: a world migrated in year 100 and saved before year 100's record is
written has a numeric `firstYear` and no rows at all.

- **Recording has not begun.** `firstYear === null` **and** `firstGeo === null`; `cols` is empty. `histShape` may be
  absent entirely, and the v3 migration writes `{ v: 1, firstYear: null, firstGeo: null, cols: {} }`.
- **Recording has begun, and no year has completed since.** `firstYear` and `firstGeo` are finite integers, exactly as the
  migration stamped them; `hist` is empty; `cols` is empty. Nothing is invented — the start marker records a moment, not a
  row.

Malformed in either shape: any `cols` entry with no rows (a shape with no year to hang on); a non-empty `hist` beside
`firstYear === null`; `firstGeo` null while `firstYear` is an integer, or the reverse; `firstYear` later than the planet's
year; `firstGeo` greater than the planet's `geoYears`. No year is invented and no row is fabricated to fill a gap."""

new_empty = """**The empty-history rule, exactly.** Two earlier drafts of this paragraph were wrong and are superseded here, not
edited away. The first called a numeric `firstYear` with no rows malformed; the second invented a null-marker state and
claimed the migration writes it. Neither survives contact with proposal §13.2, which stamps the markers from the planet's
own clock — so a migrated world always has **integers**, even with an empty ring.

- **The only empty-history state after migration.** `hist` is empty; `firstYear` and `firstGeo` are the integers the
  migration stamped (`firstYear = P.year`, `firstGeo = P.geoYears || 0`); `cols` is empty. This is a world saved between
  its migration and its first completed year. Nothing is invented: the marker records a moment, not a row.
- **The no-recorder state is absence, not null.** A planet that has never simulated has no `hist` and no `histShape` at
  all — that is the genuine uninitialised case, and it is the only one. A present `histShape` must carry integer markers.

Malformed: any `cols` entry with no rows; `histShape` present with a null `firstYear` or `firstGeo` (**no valid save
produces a null marker**); a non-empty `hist` with no `histShape`; `firstYear` later than the planet's year; `firstGeo`
greater than `geoYears`. `cols` empty with a non-empty `hist` stays valid — years but no lineages."""
edit(A, [(old_empty, new_empty, 'empty-history rule, third form')])

# ---------- addendum §C: the marker tests ----------
edit(A, [(
"| `t_hist_start_marker` | 41 rows written so the first ages out, `firstYear` unchanged | **accepted** — the start marker does not move |\n"
"| `t_hist_start_late` | `firstYear` later than `hist[0].y` | refused |\n"
"| `t_hist_first_geo` | `firstGeo` beyond `geoYears`, or null beside a numeric `firstYear` | refused |",
"| `t_hist_start_marker` | 41 rows written so the first ages out, `firstYear` unchanged | **accepted** — the start marker does not move |\n"
"| `t_hist_first_row` | migration between years, one year completed: `hist[0].y === firstYear` | **accepted** |\n"
"| `t_hist_first_row_resumed` | migration mid-year, the resumed year completes: `hist[0].y === firstYear − yearStep()` | **accepted** |\n"
"| `t_hist_first_row_early` | `hist[0].y` more than one step before `firstYear` | refused |\n"
"| `t_hist_first_geo` | `firstGeo` beyond `geoYears`, or null | refused |", 'marker tests')])

# ---------- spec ----------
edit(S, [("histShape = { v: 1, firstYear: <year | null>, firstGeo: <geoYears>, cols: { '<kind><id>': { <10 fields> } } }",
          "histShape = { v: 1, firstYear: <year>, firstGeo: <geoYears>, cols: { '<kind><id>': { <10 fields> } } }",
          'canonical block: no null marker')])

edit(S, [(
"checked. `rows := hist.length`, and every column must be exactly `rows` long. `histShape.firstYear` is the\n**permanent recording-start year** (proposal §13.2), not the oldest retained row: `hist[0].y` is the oldest row still\nheld and must not be earlier than `firstYear`, which it equals only while fewer than 40 rows exist.",
"checked. `rows := hist.length`, and every column must be exactly `rows` long. `histShape.firstYear` is the\n**permanent recording-start year** (proposal §13.2), not the oldest retained row. The oldest retained row is the year in\nprogress at migration: `recordYear` labels a row with the year just lived (`y = this.year - yearStep()`, `sim.js:1721`,\nwith the clock advanced at `1747` first), so `hist[0].y === firstYear` for a migration between years and\n`firstYear − yearStep()` for a migration that resumed a year already in progress. The rule is that window, not `>`.",
'first-row window')])

edit(S, [(
"`firstGeo` an integer in `0 … geoYears`, `null` exactly when `firstYear` is `null`; and column index *i* aligned with\n`hist[i]`.",
"`firstGeo` an integer in `0 … geoYears`; neither marker ever null; `hist[0].y` inside\n`firstYear − yearStep() … firstYear`; and column index *i* aligned with `hist[i]`.",
'marker validation: no nulls')])

old_sp_empty = """**Empty history, exactly.** `hist.length === 0` has two valid shapes. **Not yet begun:** `firstYear === null` and
`firstGeo === null`, with `cols` empty; `histShape` may be absent and the migration writes
`{ v: 1, firstYear: null, firstGeo: null, cols: {} }`. **Begun with no completed year since:** `firstYear` and `firstGeo`
are the integers the migration stamped, `hist` is empty and `cols` is empty. Refused in either shape: any column with no
rows, a non-empty `hist` beside `firstYear === null`, `firstGeo` null while `firstYear` is numeric (or the reverse),
`firstYear` later than the planet's year, and `firstGeo` beyond `geoYears`. No year is invented and no row is fabricated.
An empty `cols` with a non-empty `hist` is valid — a world with years and no lineages (`frozen` is the fixture) — and the
validator must not confuse "no years" with "no life"."""

new_sp_empty = """**Empty history, exactly.** The migration stamps integers, so the only empty-history state after it is: `hist` empty,
`firstYear = P.year`, `firstGeo = P.geoYears || 0`, `cols` empty — a world saved between migration and its first completed
year. The genuine uninitialised case is **absence**: a planet that has never simulated has neither `hist` nor `histShape`.
A present `histShape` with a null marker is refused; no valid save produces one. Also refused: any column with no rows, a
non-empty `hist` without `histShape`, `firstYear` later than the planet's year, and `firstGeo` beyond `geoYears`. No year
is invented and no row is fabricated. An empty `cols` with a non-empty `hist` is valid — years but no lineages (`frozen`
is the fixture) — and the validator must not confuse "no years" with "no life"."""
edit(S, [(old_sp_empty, new_sp_empty, 'spec empty history, third form')])

# ---------- proposal §13.2 ----------
edit(P, [(
"**Version 3 adds no row and names no year.** The step sets `firstYear` and `firstGeo` to the planet's own clock, `cols` =\n`[]`, `shape` = `[]`, every counter = 0, `v` = 1, and touches nothing else.",
"**Version 3 adds no row and names no year.** The step sets `firstYear` and `firstGeo` to the planet's own clock, `cols` =\n`{}`, `shape` = `[]`, every counter = 0, `v` = 1, and touches nothing else. Both markers are integers in every migrated\nworld, empty ring or not; `null` is never written, because the uninitialised case is the absence of `histShape`.",
'migration sentence: cols is an object')])

edit(P, [(
"- **No pre-upgrade year can ever acquire a record.** The first row written is the first year after `firstYear`; there is\n  no code path that writes a row for an earlier `y`, and a test asserts it.",
"- **No pre-upgrade year can ever acquire a record.** A row is labelled with the year just lived (`y = this.year −\n  yearStep()`, `sim.js:1721`, with the clock advanced at `1747` first), so the first row after the step is the year in\n  progress when the step ran — `firstYear` between years, `firstYear − yearStep()` if a resumed year was mid-flight — and\n  never a year before the step. A test asserts it.",
'first row is the year in progress')])

edit(P, [(
"- **`firstYear` never moves.** It is the permanent beginning of record (proposal §13.2), not the oldest retained row:\n  the 40-row window ages out beneath it, so `hist[0].y ≥ firstYear` with equality only while fewer than 40 rows exist.\n  The validation refuses a `hist[0].y` earlier than `firstYear`, a `firstYear` later than the planet's year, a\n  `firstGeo` outside `0 … geoYears`, and `firstGeo` null beside a numeric `firstYear` (or the reverse). Neither field\n  is ever defaulted.",
"- **`firstYear` never moves.** It is the permanent beginning of record, not the oldest retained row: the 40-row window\n  ages out beneath it. The validation requires `firstYear − yearStep() ≤ hist[0].y ≤ firstYear` — equality with\n  `firstYear` is the normal case, not an error, because the first row is the year in progress at the step — and refuses a\n  `hist[0].y` more than one step before it, a `firstYear` later than the planet's year, a `firstGeo` outside\n  `0 … geoYears`, and any null marker. Neither field is ever defaulted.",
'marker window in the proposal')])

# ---------- AUD-025 ----------
aud = """## AUD-025 — migration and history-validation consistency (relayed)

*Relayed by the project director on 2026-11-29, answering `869f447`. Documentation only.*

> The central correction is right: `firstYear` and `firstGeo` are permanent migration markers, while `hist[0].y` moves as
> the window advances. Three inconsistencies remain, two of which affect the migration and validation contract.
>
> **1. The empty-history migration rule still contradicts the migration design.** §13.2 says the v3 step stamps
> `firstYear` from the planet's current year, `firstGeo` from its geological time, and an empty ring. A migrated v2 world
> therefore has numeric markers before its first recorded year. But the addendum describes a second valid state with both
> markers null and says the migration writes that representation. Those cannot both describe the same migration. Please
> preserve the original contract: every v2-to-v3 migration stamps numeric markers, even though the ring is empty. If null
> markers are still needed for a genuinely uninitialised state, define exactly which valid save state produces them, and
> do not describe them as the migration's default.
>
> **2. The equality rule is still mathematically wrong.** §13.2 says `hist[0].y ≥ firstYear` with equality only while
> fewer than 40 rows exist, and also says the first row is written in the first year after `firstYear`. Therefore, whenever
> `hist` is non-empty, `hist[0].y > firstYear`. The 40-row cap does not change this; it only determines whether earlier
> rows have aged out. Please correct the validation rule and the explanatory text, and add a test for a newly migrated
> world after its first recorded year as well as the existing wraparound test.
>
> **3. The canonical migration schema still contains an obsolete array.** §13.2's migration sentence still says
> `cols = []`, while the canonical schema defines `cols` as an object. Correct the migration sentence so every
> authoritative description uses the same object representation.
>
> Boundaries: documentation only; no implementation or save-version change; no simulation, RNG, identity or rendering
> changes; keep the distinction between measured results and implementation-time requirements; record the correction in
> the protocol, identifying superseded statements rather than rewriting dated history. Report the commit SHA and the exact
> migration and empty-history rules. No implementation authorization is implied.

"""

p5 = 'AI-COLLABORATION/AUDITOR-RESPONSE.md'
a = open(p5, encoding='utf-8').read()
if '## AUD-025 —' not in a:
    a = a.replace('## AUD-024 —', aud + '## AUD-024 —', 1)
    a = a.replace("| AUD-024 | `firstYear` is the start marker;",
      "| AUD-025 | Migration markers, the first-row rule, the `cols` object — **relayed 2026-11-29** | DEV-025 |\n| AUD-024 | `firstYear` is the start marker;", 1)
    open(p5, 'w', encoding='utf-8').write(a)
    print('applied: AUD-025')

lines = a.split('\n')
st = next(i for i, l in enumerate(lines) if l.startswith('## AUD-025'))
en = next(i for i in range(st + 1, len(lines)) if lines[i].startswith('## '))
body = '\n'.join(lines[st + 1:en]).rstrip('\n') + '\n'
raw = hashlib.sha256(body.encode()).hexdigest()
norm = hashlib.sha256(re.sub(r'\s+', ' ', '\n'.join(re.sub(r'^> ?', '', l) for l in body.split('\n'))).strip().encode()).hexdigest()

dev = """## DEV-025 — numeric markers always, and the first row is the year in progress

- **Date:** 2026-11-29
- **Build:** 108
- **Answers:** `AUD-025` §1–§3
- **Status:** **Open** — documentation only; `SAVE_VERSION` still 2; nothing implemented

### The relay, recorded

| Hash | Value |
| --- | --- |
| bytes | `__RAW__` |
| norm (markers stripped, whitespace collapsed) | `__NORM__` |

### §1 — the null markers are withdrawn

Two of the three were mine to fix cleanly; the null state was simply wrong. §13.2 has always stamped numeric markers, so
the migration cannot also write `{ firstYear: null, firstGeo: null, cols: {} }`. The addendum's second draft of that rule
is withdrawn, and `UI-001-P2-SPEC-FINAL.md` no longer types `firstYear` as `<year | null>`.

**The exact migration rule:** the v3 step sets, for each planet it migrates,
`firstYear = P.year`, `firstGeo = P.geoYears || 0`, `cols = {}`, `deadLines` counters zero, `v = 1`, and nothing else.
Both markers are integers in every migrated world, empty ring or not. The genuinely uninitialised case is **absence** —
a planet that has never simulated has no `hist` and no `histShape` — and a present `histShape` with a null marker is
refused as malformed, because no valid save produces one.

**The exact empty-history rule:** `hist` empty, numeric `firstYear`/`firstGeo` as stamped, `cols` empty. That is a world
saved between its migration and its first completed year. No year is invented, no row is fabricated.

### §2 — the direction is wrong, with the code as evidence

The auditor's `hist[0].y > firstYear` does not hold either, and the reason is in the writer. `recordYear` labels a row
with the year **just lived**: `y = this.year - this.yearStep()` (`sim.js:1721`). The clock advances at the top of the step
(`1747`), before the stages whose last member is `recordYear`. So a migration that sits between years writes its first row
with `y === firstYear`, and a migration that resumes a year already in flight writes `firstYear − yearStep()`.

The correct rule is the window the writer can produce:
`firstYear − yearStep() ≤ hist[0].y ≤ firstYear`, with rows strictly increasing and the last not beyond the planet's year.
Equality is the normal case, not an error. The proposal sentence "the first row written is the first year after `firstYear`"
was the imprecise one, and is corrected rather than inherited.

**Test:** `t_hist_first_row` (migration between years, one year completed: `hist[0].y === firstYear`, accepted),
`t_hist_first_row_resumed` (mid-year migration: `firstYear − yearStep()`, accepted), `t_hist_first_row_early` (more than
one step early, refused) — alongside the existing `t_hist_start_marker` wraparound test.

### §3 — `cols` is an object everywhere

The §13.2 migration sentence still wrote `cols = []`. It now writes `cols = {}`, matching the canonical block, the
addendum and the schema.

### Superseded, not rewritten

`DEV-024` asserted `hist[0].y ≥ firstYear` and introduced the null-marker state; `DEV-023` asserted
`firstYear === hist[0].y`. Both keep their text and are named here as superseded on those points. The three successive
drafts of the empty-history rule are recorded in the addendum itself rather than silently replaced, because the fact that
it took three attempts is the useful part.

### Decisions

Unchanged: tombstone cap 256, the final wording of the two `unknown` sentences, and implementation authorisation, which
has not been requested.
"""

dev = dev.replace('__RAW__', raw).replace('__NORM__', norm)
p6 = 'AI-COLLABORATION/DEV-RESPONSE.md'
d6 = open(p6, encoding='utf-8').read()
if '## DEV-025 —' not in d6:
    d6 = d6.replace('## DEV-024 —', dev + '## DEV-024 —', 1)
    open(p6, 'w', encoding='utf-8').write(d6)
    print('applied: DEV-025')
print('hashes', raw[:10], norm[:10])
