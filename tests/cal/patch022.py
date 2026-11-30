import hashlib, re

def edit(path, pairs):
    d = open(path, encoding='utf-8').read()
    for old, new, label in pairs:
        if old not in d:
            print('skip (already applied or absent):', label)
            continue
        d = d.replace(old, new, 1)
        print('applied:', label)
    open(path, 'w', encoding='utf-8').write(d)

# --- §1: the classification rule ---
old_row = "| `never recorded` | no `histNames` entry, and not in `nameLost` | \"never recorded\" — it never lived through a record |"
edit('AI-COLLABORATION/UI-001-P2-SPEC-FINAL.md', [(
old_row,
 "| `never recorded` | absent from every collection, **and** `namesDropped === 0`, **and** `tombDropped === 0` | \"never recorded\" — it never lived through a record |\n"
 "| `unknown` (evidence lost) | absent from every collection, and either loss counter is `> 0` | \"whether it was ever recorded cannot be determined\" |",
 'never-recorded row')])

anchor = "**The rule that follows:** the word *evicted* is used **only** when the tombstone says so"
edit('AI-COLLABORATION/UI-001-P2-SPEC-FINAL.md', [(
anchor,
 "**Absence only proves absence when nothing has been lost.** `nameLost` and `tomb` both overflow, and a global counter\n"
 "cannot name the id it dropped — so once `namesDropped > 0` or `tombDropped > 0`, an id found in no collection is\n"
 "`unknown`, never `never recorded`. `unknown` then has two sentences: \"there was a record; what became of it is no longer\n"
 "known\" when the id was named, and \"whether it was ever recorded cannot be determined\" when the collection that would\n"
 "have held the name has lost entries. One state code, two renderings, each tied to its evidence\n"
 "(`UI-001-P2-ADDENDUM-DATA-INTEGRITY.md` §A).\n\n" + anchor,
 'conservative classification paragraph')])

# --- §2: independent length validation ---
anchor2 = "**What may be edited, and what may not.**"
edit('AI-COLLABORATION/UI-001-P2-SPEC-FINAL.md', [(
anchor2,
 "**Validation at load, and where the expected count comes from.** The row count is **not** inferred from the arrays being\n"
 "checked. `rows := hist.length`, and every column must be exactly `rows` long; `histShape.firstYear` must equal\n"
 "`hist[0].y`. `hist` is the world's existing per-year record — `recordYear()` writes once per simulated year and keeps\n"
 "the last 40 (`sim.js:1703`, `1712`) — so it is both a count and a clock that the packed columns cannot influence. A\n"
 "payload that shortens all ten columns equally therefore still fails, which a self-referential check would not catch. For\n"
 "each entry the ten fields must be present exactly, each of its declared `$ta` type.\n\n"
 "The codec as committed accepts even-byte truncation, trailing values and missing fields, and refuses only odd byte\n"
 "counts and unknown types — five of seven malformed payloads pass today. The nine `t_hist_*` tests in\n"
 "`UI-001-P2-ADDENDUM-DATA-INTEGRITY.md` §C are the acceptance criteria for the version bump; no field is added to the\n"
 "schema, and the ring header is unchanged.\n\n" + anchor2,
 'independent length validation')])

# --- proposal: no field added ---
old3 = "**compressed 8,341–9,941 B across three runs**, measured on real histories (+15,377 B was the synthetic bound)"
edit('AI-COLLABORATION/UI-001-P2-DATA-PROPOSAL.md', [(
old3,
 old3 + ". Validation adds **no field**: the expected row count is `hist.length`, an existing per-year\n"
 "record, and every column must equal it exactly (`UI-001-P2-ADDENDUM-DATA-INTEGRITY.md` §B)",
 'proposal validation note')])

# --- report: point at the addendum ---
p3 = 'AI-COLLABORATION/UI-001-P2-FINAL-VALIDATION.md'
d4 = open(p3, encoding='utf-8').read()
m = re.search(r"\*\*Required specification change:\*\* the v3\nmigration adds `checkGame` validation that every `histShape` array's length equals the record's row count, because the\ncodec cannot catch this class of damage\.", d4)
if m:
    d4 = d4[:m.start()] + ("**Required specification change:** the v3 migration adds `checkGame` validation that every `histShape` array's length\n"
      "equals `hist.length` — a count the payload cannot influence — because the codec cannot catch this class of damage.\n"
      "The rule, the nine tests and the corrected `never recorded` condition are in\n"
      "`UI-001-P2-ADDENDUM-DATA-INTEGRITY.md`.") + d4[m.end():]
    open(p3, 'w', encoding='utf-8').write(d4)
    print('applied: report pointer')
else:
    print('skip: report pointer')

# --- AUD-022 relay ---
aud = """## AUD-022 — final audit: two gaps to close before authorisation (relayed)

*Relayed by the project director on 2026-11-29, answering `d2286d8` / `7480181`. Quoted as supplied, with the decision
table reproduced as it arrived.*

> The most consequential finding is not the choice of threshold or storage format: the validation uncovered a real
> data-integrity defect in the existing codec. A truncated base64 payload can be accepted and produce a short array. That
> must be treated as a release-blocking validation issue, not merely a documentation note.
>
> There is also an important correction to the connectivity conclusion. Four-neighbour growth does not mean every
> simulation process uses four-neighbour adjacency. The proposed display can still use four-connected patches to represent
> the process that builds ranges, but it must label that definition accurately and not imply that diagonal contact is
> universally disconnected in the simulation.
>
> **Established.** Four-connected is the defensible range definition, and it should be labelled in the interface.
> `OCC = 0.001` is supported across nine fixtures and accepted as the initial threshold. Packed storage is supported by
> the identical-records comparison and accepted provisionally. The five animal deaths are properly accounted for as a data
> gap, with no justification for reconstructing them. The codec defect is real, and save validation is a prerequisite for
> the eventual version bump.
>
> **A. `nameLost` overflow still has an ambiguity.** Once `nameLost` overflows, an id that previously had a name can
> disappear from both collections, and a global `namesDropped` counter cannot identify which id was lost. Required
> correction: when `namesDropped > 0`, an absent id not in `nameLost` must not automatically be labelled `never recorded`;
> the safe fallback is `unknown`, unless another per-id record proves otherwise.
>
> **B. The codec validation needs an independent expected length.** Where does the expected row count come from? If it is
> inferred from the arrays being checked, a payload in which all arrays have been truncated to the same shorter length
> might pass. The validation needs an independent expected count, or an independent time/index structure against which
> every packed column can be checked. It should reject one shortened column, several, all of them, extra trailing values,
> and missing or malformed column data. The test should reproduce the exact even-byte truncation defect already discovered.
>
> **C. Tombstone tests are still reference-model tests.** Acceptable at this stage, but not proof that production code
> behaves correctly; the implementation must run the same tests against the real storage and lookup functions. The same
> applies to the exactly-once death recorder.
>
> **Decision table.** Transmitted with the value cells empty; no recommendation is inferred from it.
>
> **Next.** A short corrective addendum covering only: conservative classification after `nameLost` overflow; independent
> expected-length validation for every packed column; exact malformed-payload tests including simultaneous truncation of
> every column; and confirmation that the tombstone and exactly-once tests are implementation-time requirements, not
> completed tests. Then stop expanding the specification.

"""

p5 = 'AI-COLLABORATION/AUDITOR-RESPONSE.md'
a = open(p5, encoding='utf-8').read()
if '## AUD-022 —' not in a:
    a = a.replace('## AUD-021 —', aud + '## AUD-021 —', 1)
    a = a.replace("| AUD-021 | The final validation pass",
      "| AUD-022 | The final audit: `nameLost` classification and an independent column length — **relayed 2026-11-29** | DEV-022 |\n| AUD-021 | The final validation pass", 1)
    open(p5, 'w', encoding='utf-8').write(a)
    print('applied: AUD-022')

lines = a.split('\n')
st = next(i for i, l in enumerate(lines) if l.startswith('## AUD-022'))
en = next(i for i in range(st + 1, len(lines)) if lines[i].startswith('## '))
body = '\n'.join(lines[st + 1:en]).rstrip('\n') + '\n'
raw = hashlib.sha256(body.encode()).hexdigest()
norm = hashlib.sha256(re.sub(r'\s+', ' ', '\n'.join(re.sub(r'^> ?', '', l) for l in body.split('\n'))).strip().encode()).hexdigest()

dev = """## DEV-022 — the corrective addendum: absence only proves absence when nothing was lost

- **Date:** 2026-11-29
- **Build:** 108
- **Answers:** `AUD-022` §A–§D
- **Status:** **Open** — specification only; `SAVE_VERSION` still 2; nothing implemented
- **Deliverable:** `UI-001-P2-ADDENDUM-DATA-INTEGRITY.md`

### The relay, recorded

| Hash | Value |
| --- | --- |
| bytes | `__RAW__` |
| norm (markers stripped, whitespace collapsed) | `__NORM__` |

The auditor's decision table arrived with empty value cells. Nothing is inferred from it; the prose is the record.

### §A — the classification rule, corrected

The finding was right, and the fault was in the specification, not only in the interface: `never recorded` was defined as
"absent from `histNames` and not in `nameLost`", which is unsound the moment `nameLost` overflows.

| Condition (first match) | State |
| --- | --- |
| archive entry exists | `recorded` |
| in `tomb`, `chain` or `shape` | `evicted` |
| in `histNames` | `unknown` |
| absent everywhere, **and** `namesDropped === 0`, **and** `tombDropped === 0` | `never recorded` |
| absent everywhere, any loss counter `> 0` | `unknown` |

Two additions beyond the letter of the request: **`tombDropped` is checked as well as `namesDropped`**, because a dropped
tombstone could have been this id's eviction; and **`unknown` has two sentences**, because case 3 knows a record existed
while case 5 does not. Printing case 3's sentence for case 5 would overclaim in the other direction.

### §B — the independent expected length already exists

`recordYear()` writes once per simulated year and keeps the last 40 entries, each with its own `y` (`sim.js:1703`,
`1712`). So `rows := hist.length`, `histShape.firstYear === hist[0].y`, and every column must equal `rows` **exactly**.
`hist` is a plain per-year record the packed columns cannot influence, so shortening all ten columns equally still fails.
**No field is added.**

Measured against the codec as committed:

| Payload | Today | Required |
| --- | --- | --- |
| one column, even-byte truncation | **accepted**, 2 zeros | refuse |
| several columns shortened | **accepted** | refuse |
| all columns shortened together | **accepted** | refuse |
| trailing extra values | **accepted** | refuse |
| missing field | **accepted**, reads `undefined` | refuse |
| odd byte count | refused | refuse |
| unknown type | refused | refuse |

Five of seven payloads pass today; only odd lengths and unknown types are caught.

### §C–§D — tests, and what they are worth

Nine `t_hist_*` tests are specified, including the four today's codec accepts. All are marked **implementation-time
requirements**; the reference-model results prove the specification, not the code. The same label now sits on
`t_hist_states` and `t_hist_exactly_once`.

### Decisions

Accepted in the auditor's prose: four-connected (labelled), `OCC = 0.001` initial, packed 19 B provisional, animal history
population-only, `checkGame` validation as a prerequisite. Still open: **tombstone cap 256**, the **`unknown` wording
pair**, and **implementation authorisation**, not requested.

The specification is now closed for expansion, as asked.
"""

dev = dev.replace('__RAW__', raw).replace('__NORM__', norm)
p6 = 'AI-COLLABORATION/DEV-RESPONSE.md'
d6 = open(p6, encoding='utf-8').read()
if '## DEV-022 —' not in d6:
    d6 = d6.replace('## DEV-021 —', dev + '## DEV-021 —', 1)
    open(p6, 'w', encoding='utf-8').write(d6)
    print('applied: DEV-022')
print('hashes', raw[:10], norm[:10])
