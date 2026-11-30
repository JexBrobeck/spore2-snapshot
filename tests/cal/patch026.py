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

# ---------- addendum: the oldest retained row is not the first record ----------
edit(A, [(
"- `hist[0].y` is the oldest retained year, and it is **not** strictly later than `firstYear`: a record is labelled with\n"
"  the year just lived (`y = this.year - yearStep()`, `sim.js:1721`, after the clock advances at `1747`), so the first row\n"
"  after a migration between years is written with `y === firstYear`. The window, not an inequality, is the rule;",
"- `hist[0].y` is the oldest year **still recorded**, and it is neither the first record after migration nor bounded by it:\n"
"  `hist` predates v3 (build 58) and is carried through the migration, so straight after upgrading it holds rows from\n"
"  *before* `firstYear`. The shape ring's rows are the **last `n`** of `hist`, where `n` is the ring's own count;\n"
"- the first record ever written does have a special relation to `firstYear`, and it is a **writer property** measured where\n"
"  it lives, not a load-time rule about `hist[0]` — see item 7;", 'oldest row is not the first record')])

# ---------- addendum: items 6-7, step-independent ----------
edit(A, [(
"6. **The start marker.** `firstYear` is an integer year and `firstGeo` an integer in `0 … geoYears`; both are set only by\n"
"   the migration, never defaulted, never recomputed from `hist`, and never `null` — **no valid save contains a null\n"
"   marker** (see the empty-history rule). `firstYear` is not later than the planet's year.\n"
"7. **The first row is the year in progress at migration.** A record is labelled with the year that has just been lived,\n"
"   so the first row written after the migration carries `y === firstYear` when the step sits between years, and\n"
"   `y === firstYear − yearStep()` when the load resumed a year that was already in progress (the clock advances at\n"
"   `sim.js:1747` before the stages that end in `recordYear`, and `1721` subtracts one step). The validator therefore\n"
"   requires `firstYear − yearStep() ≤ hist[0].y ≤ firstYear`, **not** `hist[0].y > firstYear`.",
"6. **The start marker.** `firstYear` is an integer year not later than the planet's year, and `firstGeo` an integer in\n"
"   `0 … geoYears`. Both are set only by the migration, never defaulted, never recomputed from `hist`, and never `null` —\n"
"   **no valid save contains a null marker** (see the empty-history rule). Nothing ties `hist[0].y` to `firstYear`, because\n"
"   `hist[0]` may be a pre-migration row.\n"
"7. **The count, and the invariants that survive wrapping.** `n` is the ring's own row count: `0 ≤ n ≤ 40` and\n"
"   `n ≤ hist.length`, because the ring's rows are the last `n` of `hist`. Each column is exactly `n` long. What may be\n"
"   asserted about rows without knowing any historical pace is: every `y` an integer, strictly increasing, the last not\n"
"   beyond the planet's year, and consecutive gaps no greater than **30** — the largest value `yearStep()` can return\n"
"   (`sim.js:3501`). That bound comes from the pace rule, not from a stored step, so it holds after `p.geo` changes.\n"
"   **`hist[0].y` is not validated against `firstYear` at all.** A wrapped ring's oldest row is simply a later record, and\n"
"   a pre-migration row is an earlier one; both are legitimate.", 'items 6-7 step-independent')])

# ---------- addendum: new §B.1 on the count ----------
anchor = "No new scalar is introduced: the design gains a validation rule, not a field, and the ring header stays as specified."
edit(A, [(anchor,
"### B.1 The count cannot be `hist.length` — this retires an earlier claim\n\n"
"`hist` is the world's record, not the ring's. It exists in every v2 save, it survives the migration untouched, and at the\n"
"moment of upgrading it can already hold 40 rows from **before** `firstYear`, while the shape ring holds none. So\n"
"`rows := hist.length` — the rule this addendum argued for in its first version — is wrong at exactly the moment it matters,\n"
"and it would refuse every freshly migrated world. That claim is withdrawn.\n\n"
"What is needed is the ring's own count. Two ways exist and only one of them is honest:\n\n"
"- **Derive it** by counting `hist` rows at or after `firstYear`. This fails in the resumed case, where the ring's first row\n"
"  is labelled `firstYear − yearStep()` and would be excluded — an off-by-one that silently shifts every column by a row.\n"
"- **Store it**: `histShape.n`, one byte, `0 … 40`. The ring counts its own rows, the validator compares every column to\n"
"  `n`, and `hist` supplies the clock for the last `n` rows. One byte, no invented history, and no inference that depends\n"
"  on a pace that was in force years ago.\n\n"
"`n` is a schema addition and therefore a **director decision**, not something this pass may adopt silently. Until it is\n"
"decided, the field is written `pending` in the canonical block and the validation requirement is stated in terms of `n`\n"
"rather than of `hist.length`.\n\n"
"The first-record relation is still true and still worth testing — `y === firstYear` for a migration between years and\n"
"`firstYear − yearStep()` for a resumed year — but it is a property of the writer, provable only while nothing has aged\n"
"out, so it belongs in a writer test and never in `checkGame`.", 'count cannot be hist.length')])

# ---------- addendum §C: tests ----------
edit(A, [(
"| `t_hist_start_marker` | 41 rows written so the first ages out, `firstYear` unchanged | **accepted** — the start marker does not move |\n"
"| `t_hist_first_row` | migration between years, one year completed: `hist[0].y === firstYear` | **accepted** |\n"
"| `t_hist_first_row_resumed` | migration mid-year, the resumed year completes: `hist[0].y === firstYear − yearStep()` | **accepted** |\n"
"| `t_hist_first_row_early` | `hist[0].y` more than one step before `firstYear` | refused |\n"
"| `t_hist_first_geo` | `firstGeo` beyond `geoYears`, or null | refused |",
"| `t_hist_wrap41` | 41 rows written so the first ages out; `firstYear` unchanged | **accepted** — a wrapped oldest row is not compared with `firstYear` |\n"
"| `t_hist_resumed` | migration mid-year, the resumed year completes: first row `y === firstYear − yearStep()` | **accepted** |\n"
"| `t_hist_first_record` | fresh migration, first record written (writer test, not `checkGame`) | `y` is `firstYear` or `firstYear − yearStep()` |\n"
"| `t_hist_count` | `n` greater than `hist.length`, or a column longer than `n` | refused |\n"
"| `t_hist_count_after_upgrade` | a v2 save with 40 pre-migration rows, migrated | **accepted** with `n = 0` |\n"
"| `t_hist_gap` | two rows 31 years apart | refused (the pace caps at 30) |\n"
"| `t_hist_first_geo` | `firstGeo` beyond `geoYears`, or null | refused |", 'tests for the corrected invariant')])

# ---------- spec ----------
edit(S, [("histShape = { v: 1, firstYear: <year>, firstGeo: <geoYears>, cols: { '<kind><id>': { <10 fields> } } }",
          "histShape = { v: 1, firstYear: <year>, firstGeo: <geoYears>, n: <pending>, cols: { '<kind><id>': { <10 fields> } } }",
          'canonical block: n pending')])

edit(S, [(
"checked. `rows := hist.length`, and every column must be exactly `rows` long. `histShape.firstYear` is the\n"
"**permanent recording-start year** (proposal §13.2), not the oldest retained row. The oldest retained row is the year in\n"
"progress at migration: `recordYear` labels a row with the year just lived (`y = this.year - yearStep()`, `sim.js:1721`,\nwith the clock advanced at `1747` first), so `hist[0].y === firstYear` for a migration between years and\n`firstYear − yearStep()` for a migration that resumed a year already in progress. The rule is that window, not `>`.",
"checked. The count is the ring's **own** `n` (`0 ≤ n ≤ 40`, `n ≤ hist.length`), and every column is exactly `n` long —\n"
"**not** `hist.length`, which at migration can already hold 40 rows from before `firstYear` while the ring holds none.\n"
"`firstYear` is the permanent recording-start year (proposal §13.2), and it is not compared with `hist[0].y` at all: a\n"
"wrapped ring's oldest row is a later record, and a pre-migration row is an earlier one. The first record ever written does\n"
"relate to the marker — `y === firstYear` for a migration between years, `firstYear − yearStep()` for a resumed year\n"
"(`sim.js:1721`, clock advanced at `1747`) — but that is a writer property, tested there, never asserted at load.", 'spec: count and no firstYear/hist[0] link')])

edit(S, [(
"`hist.length ≤ 40`; every column has exactly `hist.length` entries with the ten fields\n"
"each of its declared type; `firstYear` an integer no later than the planet's year and no later than `hist[0].y`;\n"
"`firstGeo` an integer in `0 … geoYears`; neither marker ever null; `hist[0].y` inside\n"
"`firstYear − yearStep() … firstYear`; and column index *i* aligned with `hist[i]`.",
"`hist.length ≤ 40`; consecutive `y` gaps no greater than 30, the pace's ceiling (`sim.js:3501`);\n"
"every column has exactly `n` entries with the ten fields, each of its declared type; `n ≤ hist.length`; `firstYear` an\n"
"integer no later than the planet's year; `firstGeo` an integer in `0 … geoYears`; neither marker ever null; and the ring's\n"
"row *i* is `hist[hist.length − n + i]`.", 'spec list: n and gap bound')])

# ---------- proposal §13.2 ----------
edit(P, [(
"- **No pre-upgrade year can ever acquire a record.**",
"- **`hist` is inherited, not cleared.** The 40-row year record predates v3, so at migration it can already hold rows from\n"
"  before `firstYear` while the shape ring is empty; the ring therefore carries its own count, `n` (one byte). The\n"
"  alternative — counting rows at or after `firstYear` — drops the resumed year's first record, which is labelled one step\n"
"  earlier, and would shift every column. `n` is a schema addition and needs the director's approval.\n"
"- **No pre-upgrade year can ever acquire a record.**", 'proposal: inherited hist and n')])

# ---------- AUD-026 ----------
aud = """## AUD-026 — the first-record invariant must not be applied to a wrapped ring (relayed)

*Relayed by the project director on 2026-11-29, answering `1945c54`. Documentation and specification only.*

> Your correction to the original strict-`>` rule is justified: `recordYear()` writes `this.year - this.yearStep()`, and the
> year counter advances before the recording stages, so a migration between years can produce `y === firstYear` and a
> resumed in-progress year can produce a label one step earlier. But the new validation rule has three problems.
>
> **1. The window cannot be applied to the oldest retained row indefinitely.** `hist` retains only the last 40 rows, so
> after 41 records the original first row has aged out and `hist[0].y` must be greater than `firstYear`. This conflicts with
> `t_hist_start_marker`, which requires a 41-row wraparound to be accepted. Please distinguish the first record ever written
> after migration from the oldest record currently retained, and do not apply the first-record invariant to a later row.
>
> **2. Resolve the contradictory lower bound.** The final specification requires `firstYear` to be no later than
> `hist[0].y` while also allowing `hist[0].y = firstYear − yearStep()`. Both cannot hold. Correct the description so every
> permitted state is accepted by the stated rules.
>
> **3. Do not assume the current `yearStep()` is historical.** `yearStep()` reads the current `this.p.geo`
> (`sim.js:3501`); the writer evaluates it when recording and the validator would evaluate it at load. Establish whether
> `p.geo` is guaranteed immutable across the relevant history. If it can change, the current value cannot establish the
> step used for the first recorded row. State what can be validated from persisted information without inventing a
> historical value.
>
> Required outcome: reconcile the rule with the 40-row cap and the wraparound test; add or amend tests so a resumed first
> record and a wrapped ring are both accepted; ensure the prose does not claim a completed pre-migration record was created
> when describing a resumed in-progress year; keep `firstYear` permanent; preserve the numeric markers and `cols: {}`;
> keep dated AUD/DEV history and identify superseded wording. No implementation, no save-version change, no simulation, RNG,
> identity or rendering changes. Not implementation authorization. Report the commit SHA, the final invariant, and the test
> results.

"""

p5 = 'AI-COLLABORATION/AUDITOR-RESPONSE.md'
a = open(p5, encoding='utf-8').read()
if '## AUD-026 —' not in a:
    a = a.replace('## AUD-025 —', aud + '## AUD-025 —', 1)
    a = a.replace("| AUD-025 | Migration markers,",
      "| AUD-026 | The first-record invariant must not apply to a wrapped ring — **relayed 2026-11-29** | DEV-026 |\n| AUD-025 | Migration markers,", 1)
    open(p5, 'w', encoding='utf-8').write(a)
    print('applied: AUD-026')

lines = a.split('\n')
st = next(i for i, l in enumerate(lines) if l.startswith('## AUD-026'))
en = next(i for i in range(st + 1, len(lines)) if lines[i].startswith('## '))
body = '\n'.join(lines[st + 1:en]).rstrip('\n') + '\n'
raw = hashlib.sha256(body.encode()).hexdigest()
norm = hashlib.sha256(re.sub(r'\s+', ' ', '\n'.join(re.sub(r'^> ?', '', l) for l in body.split('\n'))).strip().encode()).hexdigest()

dev = """## DEV-026 — the invariant that survives wrapping, and the count I got wrong

- **Date:** 2026-11-29
- **Build:** 108
- **Answers:** `AUD-026` §1–§3
- **Status:** **Open** — documentation only; `SAVE_VERSION` still 2; nothing implemented

### The relay, recorded

| Hash | Value |
| --- | --- |
| bytes | `__RAW__` |
| norm (markers stripped, whitespace collapsed) | `__NORM__` |

### Where the window came from, and why it had to go

The one-step window described the **first record ever written**, and it was true. Applying it to `hist[0]` was the error:
`hist` keeps only the last 40 rows, so once the ring wraps, `hist[0]` is a later record, and my own `t_hist_start_marker`
required exactly that save to be accepted. The two rules could not both hold, and the test was right.

### The final invariant, precisely

At load, `checkGame` asserts only what persisted information supports:

1. `n` is the ring's own row count: `0 ≤ n ≤ 40`, `n ≤ hist.length`; the ring's row *i* is `hist[hist.length − n + i]`.
2. Every column is exactly `n` long, with the ten declared fields of their declared types.
3. Every `hist` row has an integer `y`, strictly increasing, the last not beyond the planet's year, and **consecutive gaps
   no greater than 30** — the ceiling `yearStep()` can return (`sim.js:3501`), so the bound holds without knowing any
   historical pace.
4. `firstYear` is an integer no later than the planet's year; `firstGeo` an integer in `0 … geoYears`; neither is ever
   null; neither is compared with `hist[0].y`.
5. Nothing else.

The first-record relation is a **writer** property, tested where it is observable: `y === firstYear` for a migration
between years, `firstYear − yearStep()` for a resumed year. It is never asserted at load, because after wrapping the row
is gone.

### The count was wrong, and the audit exposed it

`rows := hist.length` cannot work. `hist` predates v3, survives the migration untouched, and at that moment can hold 40
rows from before `firstYear` while the shape ring holds none — so the rule would refuse every freshly migrated world. The
addendum's original claim that "no new scalar is introduced" is withdrawn.

Deriving the count from `hist` instead is also unsafe: the resumed year's first row is labelled `firstYear − yearStep()`
and would be excluded by a `y ≥ firstYear` filter, shifting every column by one. The honest fix is the ring's own count,
**`histShape.n`, one byte, `0 … 40`**. It is marked `pending` in the canonical block because it is a schema addition and
therefore the director's decision, not this pass's.

### Tests

`t_hist_wrap41` (wrapped ring accepted, `firstYear` unchanged), `t_hist_resumed` (first row one step early, accepted),
`t_hist_count` (`n > hist.length`, or a long column, refused), `t_hist_count_after_upgrade` (a v2 save with 40
pre-migration rows migrates to `n = 0`, accepted), `t_hist_gap` (31-year gap refused), `t_hist_first_record` (writer test
for the first label). The prose no longer claims a pre-migration record is created by the migration.

### Superseded

`DEV-025`'s window (`firstYear − yearStep() ≤ hist[0].y ≤ firstYear`), its "`hist.length` is the count" inheritance from
`DEV-022`/`DEV-023`, and the addendum's "no new scalar" sentence all keep their text and are named here as superseded.

### Decisions

New and open: **`histShape.n`** (1 byte, `0 … 40`). Unchanged: tombstone cap 256, the two `unknown` sentences, and
implementation authorisation, still not requested.
"""

dev = dev.replace('__RAW__', raw).replace('__NORM__', norm)
p6 = 'AI-COLLABORATION/DEV-RESPONSE.md'
d6 = open(p6, encoding='utf-8').read()
if '## DEV-026 —' not in d6:
    d6 = d6.replace('## DEV-025 —', dev + '## DEV-025 —', 1)
    open(p6, 'w', encoding='utf-8').write(d6)
    print('applied: DEV-026')
print('hashes', raw[:10], norm[:10])
