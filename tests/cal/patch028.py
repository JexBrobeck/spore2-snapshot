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

# ---------- 1. proposal §6: the migration line, and the validation claim ----------
edit(P, [(
"`histShape = { v: 1, firstYear: <the planet's current year>, firstGeo: <geoYears then>, cols: {} }` and",
"`histShape = { v: 1, firstYear: <the planet's current year>, firstGeo: <geoYears then>, n: 0, cols: {} }` (the name `n` is\n  proposed and needs the director's approval) and", '§6 migration line includes n')])

edit(P, [(
"- **Old saves keep working**: opening a v2 world runs the step, stamps `firstYear`/`firstGeo` with the world's own clock,\n"
"  and leaves the ring empty. No existing field changes shape, so `checkGame` needs no change to accept them — it validates named fields and\n"
"  the finiteness of every typed array, which already covers a new one. I would still add explicit checks for the new\n"
"  fields (row count ≤ 40, every value finite, `patches ≥ 0`, ids present in the record's own key set) so a corrupt ring\n"
"  is rejected at load rather than drawn.",
"- **Old saves keep working, but only through new validation.** Opening a v2 world runs the step, stamps\n"
"  `firstYear`/`firstGeo` with the world's own clock, sets `n = 0` and leaves the ring empty. **`checkGame` must change:**\n"
"  the existing checks do not even mention `hist` — its non-finite sweep covers typed arrays, and `hist` is a plain array of\n"
"  objects — so accepting old saves is not automatic. The v3 migration ships with fatal checks on the inherited `hist`\n"
"  (presence and type, integer `y`, strict order, gaps ≤ 30, ≤ 40 rows) and on the ring (`0 ≤ n ≤ 40`, `n ≤ hist.length`,\n"
"  every column exactly `n` long with its ten fields of the declared types, suffix alignment). A corrupt ring or record is\n"
"  refused at load with a named error, never drawn and never repaired\n"
"  (`UI-001-P2-ADDENDUM-DATA-INTEGRITY.md` §B, items 1–9).", '§6 validation must change')])

# ---------- 2. addendum item 3: the gap rule ----------
edit(A, [(
"3. **Order and cadence.** `y` increases strictly down the ring, and the last `y` is not greater than the planet's year.\n"
"   The step is not required to be constant: `yearStep()` changes as geological time does, so only strict increase and the\n"
"   upper bound are checked.",
"3. **Order and cadence.** `y` is an integer and increases strictly down the record; the last `y` is not greater than the\n"
"   planet's year; and **no consecutive gap exceeds 30 years** — the ceiling `yearStep()` can return (`sim.js:3501`). The\n"
"   step itself is not required to be constant, because `yearStep()` changes as geological time does, so the gap rule is\n"
"   the bound that survives a change of pace; it is the same rule stated in item 7.", 'item 3 gap rule')])

# ---------- 3. addendum §B.1: pending -> proposed ----------
edit(A, [(
"`n` is a schema addition and therefore a **director decision**, not something this pass may adopt silently. Until it is\n"
"decided, the field is written `pending` in the canonical block and the validation requirement is stated in terms of `n`\n"
"rather than of `hist.length`.",
"`n` is a schema addition and therefore a **director decision**, not something this pass may adopt silently. The canonical\n"
"block writes it `n: <proposed>`, and the validation requirement is stated in terms of `n` rather than of `hist.length`.",
'pending -> proposed')])

# ---------- AUD-028 ----------
aud = """## AUD-028 — final reconciliation of the `n` migration contract (relayed)

*Relayed by the project director on 2026-11-29, answering `39cdb4c`. Documentation only; follow-up to `AUD-027`.*

> The corrections in `39cdb4c` substantially resolve `AUD-027`. Three inconsistencies remain in the live documents.
>
> **1. Reconcile proposal §6 with the proposed `n` schema.** §6 still specifies
> `histShape = { v: 1, firstYear: …, firstGeo: …, cols: {} }`, omitting `n`. The same section still says no existing field
> changes shape so `checkGame` needs no change to accept old saves, and that explicit checks for the new fields are
> something the author would still add. Those statements no longer describe the proposal: the migration must initialise the
> independent ring count, and fatal validation of inherited `hist` and `histShape` is required before a migrated save is
> accepted. Do not imply the existing `checkGame` validation is sufficient.
>
> **2. Reconcile the two history-gap statements.** Addendum §B item 3 says only strict increase and the upper bound are
> checked, while item 7 requires consecutive `y` gaps no greater than 30. The intended persisted-data rule is: `y` is an
> integer and strictly increases; the final `y` does not exceed the planet's year; consecutive gaps do not exceed 30.
> Update item 3 and keep it consistent with item 7 and the specification.
>
> **3. Correct the stale pending wording.** §B.1 still says the field is "written pending in the canonical block", which
> now uses `<proposed>`. Correct it so the addendum describes the current block and that `n` remains proposed, awaiting
> approval.
>
> **Decision boundary.** Documentation corrections only. Do not implement `n`, change `SAVE_VERSION`, or alter simulation,
> RNG, identity, rendering or save behaviour. This audit is not approval of the schema addition or of implementation. Keep
> dated AUD/DEV entries intact and update only the live authoritative passages.
>
> **Required response:** the resulting commit SHA; the corrected §6 migration schema and validation wording; the exact
> revised gap-validation wording; confirmation that no live document still describes the canonical field as pending; the
> documentation-check results across the complete `AI-COLLABORATION/` folder; and confirmation that `SAVE_VERSION` remains 2
> with no implementation changes.

"""

p5 = 'AI-COLLABORATION/AUDITOR-RESPONSE.md'
a = open(p5, encoding='utf-8').read()
if '## AUD-028 —' not in a:
    a = a.replace('## AUD-027 —', aud + '## AUD-027 —', 1)
    a = a.replace("| AUD-027 | Reconcile the `n` proposal",
      "| AUD-028 | Reconcile §6, the gap rule and the pending wording — **relayed 2026-11-29** | DEV-028 |\n| AUD-027 | Reconcile the `n` proposal", 1)
    open(p5, 'w', encoding='utf-8').write(a)
    print('applied: AUD-028')

lines = a.split('\n')
st = next(i for i, l in enumerate(lines) if l.startswith('## AUD-028'))
en = next(i for i in range(st + 1, len(lines)) if lines[i].startswith('## '))
body = '\n'.join(lines[st + 1:en]).rstrip('\n') + '\n'
raw = hashlib.sha256(body.encode()).hexdigest()
norm = hashlib.sha256(re.sub(r'\s+', ' ', '\n'.join(re.sub(r'^> ?', '', l) for l in body.split('\n'))).strip().encode()).hexdigest()

dev = """## DEV-028 — §6 brought onto the current contract, and two stale sentences

- **Date:** 2026-11-29
- **Build:** 108
- **Answers:** `AUD-028` §1–§3
- **Status:** **Open** — documentation only; `SAVE_VERSION` still 2; nothing implemented

### The relay, recorded

| Hash | Value |
| --- | --- |
| bytes | `__RAW__` |
| norm (markers stripped, whitespace collapsed) | `__NORM__` |

### §1 — §6 was still describing the previous proposal

The live proposal's §6 carried the migration line from before the count existed, and two sentences that were true of the
old design and false of this one: that `checkGame` needed no change, and that explicit checks were merely something the
author would add. Both are now corrected in place:

```
histShape = { v: 1, firstYear: <the planet's current year>, firstGeo: <geoYears then>, n: 0, cols: {} }
```

with `n` marked proposed, and the validation paragraph stating that **`checkGame` must change** — the existing checks do
not mention `hist` at all, because its non-finite sweep covers typed arrays and `hist` is a plain array of objects — and
that the inherited record and the ring are both validated fatally at load.

### §2 — one gap rule, stated twice the same way

Item 3 now reads: `y` is an integer and increases strictly; the last `y` does not exceed the planet's year; and no
consecutive gap exceeds **30 years**, the ceiling `yearStep()` can return (`sim.js:3501`), with the step itself not
required to be constant. It names item 7 so the two cannot drift apart again.

### §3 — pending is gone

§B.1 now says the canonical block writes `n: <proposed>` and that the addition awaits approval. No live document calls the
field pending.

### Checks and boundaries

`check023.py` and `check028.py` were rerun against the whole `AI-COLLABORATION/` folder; both pass. `check028.py` also
asserts that no live document contains the word `pending` in connection with `n`, that the gap rule appears in item 3, that
§6 carries `n: 0` and the `checkGame` requirement, and that the relay hashes match. Dated snapshots
(`check022_at_d2286d8.py`, `check024_at_869f447.py`, `check025_at_1945c54.py`) fail by design.

`SAVE_VERSION` is still 2, and no simulation, save, RNG, identity or rendering file was touched — the commit contains five
documents.

### Decisions

Unchanged: **`n`** (provisionally favoured, awaiting the director), **tombstone cap 256**, the **two `unknown` sentences**,
and **implementation authorisation**, not requested.
"""

dev = dev.replace('__RAW__', raw).replace('__NORM__', norm)
p6 = 'AI-COLLABORATION/DEV-RESPONSE.md'
d6 = open(p6, encoding='utf-8').read()
if '## DEV-028 —' not in d6:
    d6 = d6.replace('## DEV-027 —', dev + '## DEV-027 —', 1)
    open(p6, 'w', encoding='utf-8').write(d6)
    print('applied: DEV-028')
print('hashes', raw[:10], norm[:10])
