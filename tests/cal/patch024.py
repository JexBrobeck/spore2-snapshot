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

# ---------- 1. addendum: the two markers are different things ----------
old = "- `histShape.firstYear` must equal `hist[0].y` — an independent check that the ring is anchored to the same years;"
new = ("- `histShape.firstYear` is the **permanent recording-start year**, stamped once by the migration (proposal §13.2) —\n"
       "  *not* `hist[0].y`, which is the oldest row still retained and moves as the 40-row window ages out;\n"
       "- `hist[0].y` is the oldest retained year and must not be earlier than `firstYear` — the alignment check, not a\n"
       "  definition;")
edit(A, [(old, new, 'firstYear is the start marker, not the oldest row')])

old2 = ("`checkGame` never mentions `hist` (see below). The `firstYear` comparison binds the two structures together, so they\n"
        "cannot drift independently, but the binding is only as trustworthy as the validation of `hist` itself.")
new2 = ("`checkGame` never mentions `hist` (see below). The start marker binds the ring to the world's history — no row may\n"
        "predate `firstYear`, and no column may outrun the rows — but the binding is only as trustworthy as the validation of\n"
        "`hist` itself.")
edit(A, [(old2, new2, 'binding wording')])

# ---------- 2. addendum: validation list, items 6 and 7 ----------
old3 = "6. **The anchor agrees.** `histShape.firstYear === hist[0].y`, as an integer, whenever there is at least one row.\n7. **Nothing silently defaults.**"
new3 = ("6. **The start marker.** `firstYear` is an integer year, not later than the planet's own year, and not later than the\n"
        "   oldest retained row (`hist[0].y ≥ firstYear` — equal only while fewer than 40 rows exist). `firstGeo` is an\n"
        "   integer, `≥ 0` and `≤` the planet's `geoYears`. `firstGeo` is `null` **exactly when** `firstYear` is `null`. Neither\n"
        "   is ever defaulted, and neither is recomputed from `hist`.\n"
        "7. **The alignment.** Column index *i* corresponds to `hist[i]`, so with `hist.length` rows the window is exactly\n"
        "   `hist`. This is what makes a shortened column detectable; it is not a claim that `hist[0].y` is the start.\n"
        "8. **Nothing silently defaults.**")
edit(A, [(old3, new3, 'start marker and alignment checks')])

# ---------- 3. addendum: the empty-history rule, rewritten ----------
old4 = """**The empty-history rule, exactly.** When `hist.length === 0` — a world saved before its first year completed, since
`recordYear()` runs at the end of a year — the only valid representation is `histShape.firstYear === null` with an empty
`cols`, and `histShape` itself may be absent, in which case the v3 migration writes `{ v: 1, firstYear: null, cols: {} }`.
Rejected as malformed: a numeric `firstYear` with no rows (a year the record cannot show), any `cols` entry with no rows
(a shape with no year to hang on), and a present-but-null `histShape` alongside a non-empty `hist`. No year is invented to
fill the gap and no row is fabricated to justify one."""

new4 = """**The empty-history rule, exactly.** `hist.length === 0` has **two** legitimate shapes, and the earlier draft of this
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
edit(A, [(old4, new4, 'empty-history rule rewritten')])

# ---------- 4. addendum §C: the two tests that name the marker ----------
edit(A, [("| `t_hist_rows_mismatch` | `hist` truncated by one, columns untouched | refused on `firstYear`/`rows` |\n"
          "| `t_hist_anchor` | `firstYear` shifted by one | refused |",
          "| `t_hist_rows_mismatch` | `hist` truncated by one, columns untouched | refused on the row count |\n"
          "| `t_hist_alignment` | a column shifted one row against `hist` | refused; index *i* is `hist[i]` |\n"
          "| `t_hist_start_marker` | 41 rows written so the first ages out, `firstYear` unchanged | **accepted** — the start marker does not move |\n"
          "| `t_hist_start_late` | `firstYear` later than `hist[0].y` | refused |\n"
          "| `t_hist_first_geo` | `firstGeo` beyond `geoYears`, or null beside a numeric `firstYear` | refused |", 'test table for the markers')])

# ---------- 5. spec: same two rules ----------
old5 = ("checked. `rows := hist.length`, and every column must be exactly `rows` long; `histShape.firstYear` must equal\n"
        "`hist[0].y`.")
new5 = ("checked. `rows := hist.length`, and every column must be exactly `rows` long. `histShape.firstYear` is the\n"
        "**permanent recording-start year** (proposal §13.2), not the oldest retained row: `hist[0].y` is the oldest row still\n"
        "held and must not be earlier than `firstYear`, which it equals only while fewer than 40 rows exist.")
edit(S, [(old5, new5, 'spec: firstYear is the start marker')])

old6 = ("each of its declared type; and `histShape.firstYear === hist[0].y`.")
new6 = ("each of its declared type; `firstYear` an integer no later than the planet's year and no later than `hist[0].y`;\n"
        "`firstGeo` an integer in `0 … geoYears`, `null` exactly when `firstYear` is `null`; and column index *i* aligned with\n"
        "`hist[i]`.")
edit(S, [(old6, new6, 'spec: marker validation')])

old7 = """**Empty history, exactly.** `hist.length === 0` requires `histShape.firstYear === null` and an empty `cols`; `histShape`
may be absent, and the migration writes `{ v: 1, firstYear: null, cols: {} }`. A numeric `firstYear` with no rows, any
column with no rows, or a null `histShape` beside a non-empty `hist` is refused. No year is invented and no row is
fabricated. An empty `cols` with a non-empty `hist` is valid — a world with years and no lineages (`frozen` is the
fixture) — and the validator must not confuse "no years" with "no life"."""

new7 = """**Empty history, exactly.** `hist.length === 0` has two valid shapes. **Not yet begun:** `firstYear === null` and
`firstGeo === null`, with `cols` empty; `histShape` may be absent and the migration writes
`{ v: 1, firstYear: null, firstGeo: null, cols: {} }`. **Begun with no completed year since:** `firstYear` and `firstGeo`
are the integers the migration stamped, `hist` is empty and `cols` is empty. Refused in either shape: any column with no
rows, a non-empty `hist` beside `firstYear === null`, `firstGeo` null while `firstYear` is numeric (or the reverse),
`firstYear` later than the planet's year, and `firstGeo` beyond `geoYears`. No year is invented and no row is fabricated.
An empty `cols` with a non-empty `hist` is valid — a world with years and no lineages (`frozen` is the fixture) — and the
validator must not confuse "no years" with "no life"."""
edit(S, [(old7, new7, 'spec: empty history rewritten')])

# ---------- 6. proposal: the empty cols literal, and firstGeo's rule ----------
old8 = "`histShape = { v: 1, firstYear: <the planet's current year>, firstGeo: <geoYears then>, cols: [] }` and"
new8 = "`histShape = { v: 1, firstYear: <the planet's current year>, firstGeo: <geoYears then>, cols: {} }` and"
edit(P, [(old8, new8, 'empty cols is an object')])

old9 = ("- **One writer.** A single `beginRecord(P)` called only from the migration step may set `firstYear`/`firstGeo`; nothing")
new9 = ("- **`firstYear` never moves.** It is the permanent beginning of record (proposal §13.2), not the oldest retained row:\n"
        "  the 40-row window ages out beneath it, so `hist[0].y ≥ firstYear` with equality only while fewer than 40 rows exist.\n"
        "  The validation refuses a `hist[0].y` earlier than `firstYear`, a `firstYear` later than the planet's year, a\n"
        "  `firstGeo` outside `0 … geoYears`, and `firstGeo` null beside a numeric `firstYear` (or the reverse). Neither field\n"
        "  is ever defaulted.\n"
        "- **One writer.** A single `beginRecord(P)` called only from the migration step may set `firstYear`/`firstGeo`; nothing")
edit(P, [(old9, new9, 'proposal: start marker never moves')])

# ---------- 7. AUD-024 ----------
aud = """## AUD-024 — `firstYear` is the start marker, not the oldest row (relayed)

*Relayed by the project director on 2026-11-29, answering `7c9d953`. Documentation only.*

> The two corrections you requested are properly made: the classification table now preserves `held` and `chain only`
> before considering tombstones, the false claim about existing `checkGame()` validation is explicitly retracted, and the
> empty-history case is documented clearly.
>
> However, one substantive inconsistency remains. **The `firstYear` definition has changed.** The new addendum says
> `histShape.firstYear === hist[0].y`, making `firstYear` the year of the oldest row currently retained in the 40-row ring.
> The existing proposal's §13.2 defines it differently: set during migration to the planet's current year; the marker of
> when historical recording began; the permanent beginning-of-record marker; the first recorded row comes after that
> migration point; and only then does the ring retain its latest 40 rows. Those definitions cannot both be true. A world
> migrated in year 100 that has reached year 200 may have retained rows beginning at year 161: permanent start 100, oldest
> retained row 161. The new validation would reject that legitimate history. **Preserve the original meaning of
> `firstYear`: the permanent recording-start marker, not the moving oldest-row marker.** `hist[0].y` remains available for
> validating the oldest retained row and the packed columns' alignment.
>
> **One related omission: `firstGeo`.** The canonical schema contains `histShape.firstGeo`, defined as the geological time
> at the recording-start point. The new validation rules check `firstYear` but do not specify validation of `firstGeo`. That
> field needs an explicit type/finite-value rule and a clear relationship to the migration baseline, and it must not be
> silently defaulted.
>
> Please send one final correction limited to those two related fields, and do not reopen the other settled sections.
> Implementation remains unauthorized.

"""

p5 = 'AI-COLLABORATION/AUDITOR-RESPONSE.md'
a = open(p5, encoding='utf-8').read()
if '## AUD-024 —' not in a:
    a = a.replace('## AUD-023 —', aud + '## AUD-023 —', 1)
    a = a.replace("| AUD-023 | Two corrections:",
      "| AUD-024 | `firstYear` is the start marker; `firstGeo` validation — **relayed 2026-11-29** | DEV-024 |\n| AUD-023 | Two corrections:", 1)
    open(p5, 'w', encoding='utf-8').write(a)
    print('applied: AUD-024')

lines = a.split('\n')
st = next(i for i, l in enumerate(lines) if l.startswith('## AUD-024'))
en = next(i for i in range(st + 1, len(lines)) if lines[i].startswith('## '))
body = '\n'.join(lines[st + 1:en]).rstrip('\n') + '\n'
raw = hashlib.sha256(body.encode()).hexdigest()
norm = hashlib.sha256(re.sub(r'\s+', ' ', '\n'.join(re.sub(r'^> ?', '', l) for l in body.split('\n'))).strip().encode()).hexdigest()

dev = """## DEV-024 — two markers, not one: the start of the record and the oldest row

- **Date:** 2026-11-29
- **Build:** 108
- **Answers:** `AUD-024`
- **Status:** **Open** — documentation only; `SAVE_VERSION` still 2; nothing implemented

### The relay, recorded

| Hash | Value |
| --- | --- |
| bytes | `__RAW__` |
| norm (markers stripped, whitespace collapsed) | `__NORM__` |

### The error, and why it was mine alone

The specification has always said `firstYear` is stamped once, at migration, from the planet's own year (proposal §13.2:
"the step sets `firstYear` and `firstGeo` to the planet's own clock"). In addendum §B I turned it into `hist[0].y` — the
oldest retained row — because it happened to hold on the fixture I was measuring, where the ring had never wrapped. On a
world past 40 recorded years the two diverge, and the rule I wrote would have refused a correct save. That is a rule
invented from one observation, and it is the same mistake the auditor has now caught three times: a claim that outran its
evidence.

### The corrected semantics

| Field | Meaning | Moves? |
| --- | --- | --- |
| `firstYear` | the year recording began, stamped by the v3 migration | **never** |
| `firstGeo` | `geoYears` at that same instant | never |
| `hist[0].y` | the oldest row still retained in the 40-row window | yes, as rows age out |
| column index *i* | the row `hist[i]` | — |

Validation now checks the relationship rather than an identity: `hist[0].y ≥ firstYear` (equal only while fewer than 40
rows exist), column *i* aligned with `hist[i]`, no row later than the planet's year, `firstGeo` an integer in
`0 … geoYears`, and `firstGeo` null exactly when `firstYear` is null. `t_hist_start_marker` is the test that would have
caught this: write 41 rows, let the first age out, and assert the save is **accepted** with `firstYear` unchanged.

### The empty-history rule, corrected again

Once `firstYear` is the start marker, an empty ring no longer implies an unset marker: a world migrated in year 100 and
saved before year 100's record is written has a numeric `firstYear` and no rows. So the earlier rule — "a numeric
`firstYear` with no rows is malformed" — is **withdrawn** in the addendum and the specification. The two valid shapes are
*not yet begun* (`firstYear` and `firstGeo` both null, empty `cols`) and *begun with no completed year since* (both
integers, empty `hist`, empty `cols`). Malformed either way: any column with no rows, a non-empty `hist` beside a null
`firstYear`, the two markers disagreeing about null, a `firstYear` later than the planet's year, and a `firstGeo` beyond
`geoYears`.

### Also fixed while checking

The proposal's migration line wrote `cols: []` where the canonical schema has `cols` as an object; it is now `cols: {}`.
That is the same sentence the `firstYear` correction touches, so it is corrected here rather than left for a later pass.

### Decisions

Unchanged: tombstone cap 256, the final wording of the two `unknown` sentences, and implementation authorisation, which
has not been requested.
"""

dev = dev.replace('__RAW__', raw).replace('__NORM__', norm)
p6 = 'AI-COLLABORATION/DEV-RESPONSE.md'
d6 = open(p6, encoding='utf-8').read()
if '## DEV-024 —' not in d6:
    d6 = d6.replace('## DEV-023 —', dev + '## DEV-023 —', 1)
    open(p6, 'w', encoding='utf-8').write(d6)
    print('applied: DEV-024')
print('hashes', raw[:10], norm[:10])
