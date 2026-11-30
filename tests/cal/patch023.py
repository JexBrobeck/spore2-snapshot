import hashlib, re

def edit(path, pairs):
    d = open(path, encoding='utf-8').read()
    for old, new, label in pairs:
        if old not in d:
            print('skip (absent or already applied):', label)
            continue
        d = d.replace(old, new, 1)
        print('applied:', label)
    open(path, 'w', encoding='utf-8').write(d)

A = 'AI-COLLABORATION/UI-001-P2-ADDENDUM-DATA-INTEGRITY.md'
S = 'AI-COLLABORATION/UI-001-P2-SPEC-FINAL.md'

# ---------- 1. the classification table: precedence, chain before tomb ----------
old_tbl = """| # | Condition (first match wins) | State | What the lens may say |
| --- | --- | --- | --- |
| 1 | an archive entry exists for the id | `recorded` | its name and its end |
| 2 | the id is in `tomb`, `chain` or `shape` | `evicted` | the name, "its record was evicted" |
| 3 | the id is in `histNames` | `unknown` | the name, "there was a record; what became of it is no longer known" |
| 4 | absent from all of the above, **and** `namesDropped === 0` **and** `tombDropped === 0` | `never recorded` | "never recorded" |
| 5 | absent from all of the above, and either counter is `> 0` | `unknown` | "whether it was ever recorded cannot be determined" |"""

new_tbl = """| # | Condition (first match wins) | State | What the lens may say |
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
*evicted* mean "the record is gone", which was the original point of the tombstone."""

edit(A, [(old_tbl, new_tbl, 'classification table with precedence')])

# ---------- 2. the false claim about existing validation ----------
old_claim = ("A payload that also rewrites `hist` is a different and larger corruption — `hist` is validated by `checkGame`'s\n"
             "existing checks, and the `firstYear` comparison binds the two structures together so they cannot drift independently.")
new_claim = ("A payload that also rewrites `hist` is a different and larger corruption — but it is **not** one the code catches today:\n"
             "`checkGame` never mentions `hist` (see below). The `firstYear` comparison binds the two structures together, so they\n"
             "cannot drift independently, but the binding is only as trustworthy as the validation of `hist` itself.")
edit(A, [(old_claim, new_claim, 'retract the checkGame claim')])

# ---------- 3. what must be validated before hist.length is trusted ----------
anchor = "No new scalar is introduced: the design gains a validation rule, not a field, and the ring header stays as specified."
hist_val = anchor + """

**`hist` must earn that independence.** `checkGame` in the committed `saves.js` does not mention `hist` or `histShape` at
all. It validates map arrays, map sizes, lineage lists, cover values and the year's waiting work — including a sweep for
non-finite values over **every typed array** on the planet (`saves.js:194–195`) — but `hist` is a plain array of objects
and `histNames` a plain object, so that sweep passes over both without looking. `hist.length` is independent of the packed
columns; it is not thereby trustworthy, and the auditor is right that this had to be said.

Before `hist.length` may be used as the expected count, the implementation must validate, in `checkGame`, and **refuse the
load** (`bad(...)`, the fatal path, not a warning) when any of these fails:

1. **Presence and type.** `hist` is an array of objects. A save with no `hist` field is accepted **only** when there is no
   `histShape` either (a world saved before its first recorded year); it normalises to `[]`, and nothing is invented.
2. **Row shape.** Every row has an integer, finite `y`, and a finite `geo`. A row that is not an object, or whose `y` is
   missing, fractional or not finite, is refused.
3. **Order and cadence.** `y` increases strictly down the ring, and the last `y` is not greater than the planet's year.
   The step is not required to be constant: `yearStep()` changes as geological time does, so only strict increase and the
   upper bound are checked.
4. **Length.** `hist.length ≤ 40`. The `H.length > 40` splice is the writer's guarantee; the reader does not assume it.
5. **Every column matches.** Each `histShape` column has exactly `hist.length` entries — `===`, so a trailing value fails
   as a short one does — with the ten declared fields, each of its declared type.
6. **The anchor agrees.** `histShape.firstYear === hist[0].y`, as an integer, whenever there is at least one row.
7. **Nothing silently defaults.** Missing, malformed or inconsistent history is a clear validation error naming the
   planet and the field, never a zero, never an empty ring, never a repaired year.

**The empty-history rule, exactly.** When `hist.length === 0` — a world saved before its first year completed, since
`recordYear()` runs at the end of a year — the only valid representation is `histShape.firstYear === null` with an empty
`cols`, and `histShape` itself may be absent, in which case the v3 migration writes `{ v: 1, firstYear: null, cols: {} }`.
Rejected as malformed: a numeric `firstYear` with no rows (a year the record cannot show), any `cols` entry with no rows
(a shape with no year to hang on), and a present-but-null `histShape` alongside a non-empty `hist`. No year is invented to
fill the gap and no row is fabricated to justify one.

An empty `cols` with a non-empty `hist` is **valid and different**: it is a world that has recorded years but no lineages
at all (`frozen` is the fixture), and the validator must not confuse "no years" with "no life"."""
edit(A, [(anchor, hist_val, 'history validation requirements')])

# ---------- 4. the canonical specification gets the same list ----------
sp_anchor = "schema, and the ring header is unchanged."
sp_ins = sp_anchor + """

**`hist` must be validated before it is trusted as the count.** `checkGame` as committed never mentions `hist` or
`histShape`: its non-finite sweep covers typed arrays (`saves.js:194–195`), and `hist` is a plain array of objects. So the
v3 migration adds, as **fatal** checks: `hist` is an array of objects (absent is allowed only when `histShape` is absent
too, normalising to `[]`); every row has an integer finite `y` and finite `geo`; `y` strictly increases and its last value
does not exceed the planet's year; `hist.length ≤ 40`; every column has exactly `hist.length` entries with the ten fields
each of its declared type; and `histShape.firstYear === hist[0].y`.

**Empty history, exactly.** `hist.length === 0` requires `histShape.firstYear === null` and an empty `cols`; `histShape`
may be absent, and the migration writes `{ v: 1, firstYear: null, cols: {} }`. A numeric `firstYear` with no rows, any
column with no rows, or a null `histShape` beside a non-empty `hist` is refused. No year is invented and no row is
fabricated. An empty `cols` with a non-empty `hist` is valid — a world with years and no lineages."""
edit(S, [(sp_anchor, sp_ins, 'spec history validation')])

# ---------- 5. AUD-023 ----------
aud = """## AUD-023 — final addendum corrections (relayed)

*Relayed by the project director on 2026-11-29, answering `75c372b`. Documentation only.*

> The `75c372b` addendum resolves the two major data-integrity concerns. Before treating the specification as closed,
> please make the following narrowly scoped corrections.
>
> **1. Correct the lineage-state classification table.** The current §A rule groups IDs found in `tomb`, `chain`, or
> `shape` under `evicted`. This is incorrect because retained chain entries must preserve their existing states: `held`
> (in `chain`, with a shape); `chain only` (in `chain`, without a shape); `evicted` (in `tomb`, but not in `chain`);
> `unknown` (evidence insufficient). Please make the classification order consistent with those definitions. An ID retained
> in the chain must never be classified as evicted merely because it appears in `chain` or `shape`.
>
> **2. Correct and complete the history validation requirement.** The addendum currently implies that existing
> `checkGame()` validation already validates `hist`. That is not accurate: the committed `saves.js` does not currently
> validate the history ring or `histShape`. Please correct the documentation to specify that implementation must explicitly
> validate: `hist` exists and has the expected array structure; every row has a valid, finite year value (`y`); years are
> ordered and consistent with the one-record-per-simulated-year rule; the history ring does not exceed its 40-record limit;
> every packed history column has exactly `hist.length` entries; `histShape.firstYear` agrees with the oldest retained
> history row; and missing, malformed or inconsistent history data is rejected with a clear validation error rather than
> silently defaulted. **Empty-history case:** define this explicitly — when `hist.length === 0`, specify the valid
> `histShape.firstYear` representation and how the validator distinguishes a legitimate empty history from malformed or
> incomplete data. Do not invent a year or fabricate a history row. The independent expected column count remains
> `hist.length`; no additional scalar is requested. However, `hist` itself must be validated before it is trusted as the
> independent count.
>
> **Boundaries.** Documentation only; no implementation; no save-version change; no simulation or RNG changes; no
> additional feature proposals; preserve the distinction between measured results, specification/reference-model tests, and
> implementation-time requirements. Update the addendum and canonical specification, record the correction in
> `AUDITOR-RESPONSE.md` and `DEV-RESPONSE.md`, and report the commit SHA plus the exact empty-history rule.
>
> Once these corrections are made, the specification is closed pending the director's remaining decisions and explicit
> implementation authorization.

"""

p5 = 'AI-COLLABORATION/AUDITOR-RESPONSE.md'
a = open(p5, encoding='utf-8').read()
if '## AUD-023 —' not in a:
    a = a.replace('## AUD-022 —', aud + '## AUD-022 —', 1)
    a = a.replace("| AUD-022 | The final audit:",
      "| AUD-023 | Two corrections: the chain/tomb precedence, and history validation — **relayed 2026-11-29** | DEV-023 |\n| AUD-022 | The final audit:", 1)
    open(p5, 'w', encoding='utf-8').write(a)
    print('applied: AUD-023')

lines = a.split('\n')
st = next(i for i, l in enumerate(lines) if l.startswith('## AUD-023'))
en = next(i for i in range(st + 1, len(lines)) if lines[i].startswith('## '))
body = '\n'.join(lines[st + 1:en]).rstrip('\n') + '\n'
raw = hashlib.sha256(body.encode()).hexdigest()
norm = hashlib.sha256(re.sub(r'\s+', ' ', '\n'.join(re.sub(r'^> ?', '', l) for l in body.split('\n'))).strip().encode()).hexdigest()

dev = """## DEV-023 — chain before tomb, and `hist` earns its independence

- **Date:** 2026-11-29
- **Build:** 108
- **Answers:** `AUD-023` §1–§2
- **Status:** **Open** — documentation only; `SAVE_VERSION` still 2; nothing implemented

### The relay, recorded

| Hash | Value |
| --- | --- |
| bytes | `__RAW__` |
| norm (markers stripped, whitespace collapsed) | `__NORM__` |

### §1 — both wrong, and one of them was mine

The addendum's row 2 put any id in `tomb`, `chain` or `shape` at `evicted`. The canonical specification never said that:
it distinguishes `held` (in `chain`, with a shape) from `chain only` (in `chain`, without one) and `evicted` (in `tomb`,
and not in `chain`). The addendum contradicted the document it was summarising, and the auditor read both and caught it.
That is the failure mode the relay exists to catch, so it is recorded rather than quietly corrected.

The table now has seven rows in precedence order: `recorded`, `held`, `chain only`, `evicted`, named `unknown`,
`never recorded`, lost `unknown`. `chain` is tested before `tomb`, so an id in both stays retained and can never be
described as evicted; `shape` separates `held` from `chain only` and classifies nothing by itself.

### §2 — a claim I could not support

I wrote that "`hist` is validated by `checkGame`'s existing checks". Checked: `checkGame` does not contain the string
`hist` at all. Its non-finite sweep (`saves.js:194–195`) covers **typed arrays** on the planet, and `hist` is a plain
array of objects — as is `histNames`. The claim is retracted in the addendum, and the requirement is written out: seven
fatal checks (presence and type, row shape, order and cadence, 40-row cap, per-column length `===`, the `firstYear`
anchor, and no silent defaulting), each refusing the load through `bad(...)`.

### The empty-history rule, exactly

`recordYear()` runs at the end of a year, so a world saved before its first completed year has `hist.length === 0`. The
valid representation is **`histShape.firstYear === null` with an empty `cols`**; `histShape` may be absent, and the v3
migration writes `{ v: 1, firstYear: null, cols: {} }`. Refused as malformed: a numeric `firstYear` with no rows, any
column with no rows, and a null `histShape` beside a non-empty `hist`. No year is invented and no row is fabricated.

An empty `cols` with a non-empty `hist` is valid and must not be confused with it: that is a world with years and no
lineages, which is what the `frozen` fixture is.

### Decisions

Unchanged and still open: tombstone cap 256, the final wording distinction for `unknown`, and implementation
authorisation, which has not been requested.
"""

dev = dev.replace('__RAW__', raw).replace('__NORM__', norm)
p6 = 'AI-COLLABORATION/DEV-RESPONSE.md'
d6 = open(p6, encoding='utf-8').read()
if '## DEV-023 —' not in d6:
    d6 = d6.replace('## DEV-022 —', dev + '## DEV-022 —', 1)
    open(p6, 'w', encoding='utf-8').write(d6)
    print('applied: DEV-023')
print('hashes', raw[:10], norm[:10])
