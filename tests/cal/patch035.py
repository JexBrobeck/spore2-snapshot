import hashlib, re

aud = """## AUD-035 — resolve the eviction-event accounting before correcting the spec (relayed)

*Relayed by the project director on 2026-11-29, answering `ae4c4d7`. Investigation and specification correction only.*

> Resolution 6 correctly identifies the defect, but the proposed replacement needs a precise accounting definition before it
> is approved.
>
> **1. Define the quantities separately:** underlying eviction events in the shape and chain retention pathways;
> admissions (an absent id enters the ring); replacements (an existing id is updated and moved to newest); ring drops
> (entries removed to make room for a new admission); and current length.
>
> **2. Establish the accounting relationship.** Determine whether the persisted `deathsEvicted` field actually counts the
> underlying events that can produce admissions or replacements, **including both pathways**. If it counts a different
> category, do not use it as the right-hand side. Establish whether `len + tombDropped ≤ underlying eviction events` holds
> under every legitimate transition: multiple evictions of one lineage; a shape tombstone followed by a chain tombstone;
> replacement; a drop followed by re-admission; counter saturation; and events that produce replacements rather than
> admissions.
>
> **3. Clarify saturation.** When `tombDropped` saturates, `len + tombDropped` is a lower bound on admissions, and any
> inequality must remain valid under saturation.
>
> **4. Correct the live specification.** If the bound is proven, define its terms explicitly and correct the live
> specification. **If no persisted counter reliably counts the underlying events, withdraw the single-save bound entirely.**
> Do not introduce a new persisted counter or modify the save format to preserve a theoretically attractive invariant.
>
> **5. Deliverable:** the exact definition of the event count; the actual counter increment locations and which pathways
> they cover; a proof or counterexample; corrected live-spec wording if justified; a transition test covering replacement,
> ring drop, reinsertion and saturation; and confirmation that no implementation or save-format change was made.
>
> **Decision boundary.** Documentation and isolated accounting tests only. No implementation, version bump, or
> simulation/lens changes.
>
> **Also recorded:** the `t_hist_*` cases named in earlier entries are specifications, not results — there is source
> verification and isolated measurement, not implementation acceptance. Preserve that distinction in the record.

"""

p5 = 'AI-COLLABORATION/AUDITOR-RESPONSE.md'
a = open(p5, encoding='utf-8').read()
if '## AUD-035 —' not in a:
    a = a.replace('## AUD-034 —', aud + '## AUD-034 —', 1)
    a = a.replace("| AUD-034 | Cross-frame bounds",
      "| AUD-035 | Eviction-event accounting before the spec correction — **relayed 2026-11-29** | DEV-035 |\n| AUD-034 | Cross-frame bounds", 1)
    open(p5, 'w', encoding='utf-8').write(a)
    print('applied: AUD-035')

lines = a.split('\n')
st = next(i for i, l in enumerate(lines) if l.startswith('## AUD-035'))
en = next(i for i in range(st + 1, len(lines)) if lines[i].startswith('## '))
body = '\n'.join(lines[st + 1:en]).rstrip('\n') + '\n'
raw = hashlib.sha256(body.encode()).hexdigest()
norm = hashlib.sha256(re.sub(r'\s+', ' ', '\n'.join(re.sub(r'^> ?', '', l) for l in body.split('\n'))).strip().encode()).hexdigest()

dev = """## DEV-035 — the counter does not exist, so the bound is withdrawn and the spec corrected

- **Date:** 2026-11-29
- **Build:** 108
- **Answers:** `AUD-035` §1–§4
- **Status:** **Open** — investigation only; `SAVE_VERSION` still 2; one live document corrected in two test descriptions
- **Deliverable:** `UI-001-P2-DESIGN-RESOLUTION-7.md` (§1–§6)

### The relay, recorded

| Hash | Value |
| --- | --- |
| bytes | `__RAW__` |
| norm (markers stripped, whitespace collapsed) | `__NORM__` |

### Withdrawn in this entry

`len + tombDropped ≤ eviction events` is **withdrawn**. So is the earlier equality. No single-save counter bound is asserted
in its place.

### §1–2 — the audit was right to demand a definition, and the definition finds nothing

Searching the whole tree, `deathsEvicted` and `deathsRecorded` occur in exactly one place — `tests/cal/final_validate.js:268`,
my own harness sizing a worst-case block. **No increment site exists in `sim.js` or `saves.js`, and no such field is
persisted.** The proposal named a counter the game never had.

The counters the game does persist are `extinct`, `fExtinct` and `aExtinct`, incremented at `sim.js:3778`, `3906`, `3940`,
`4144` and `4249`, and saved because `snapshot()` copies every non-function field (`sim.js:2905–2909`). They count
**lineages lost**, and two animal sites are crowd-outs with no ledger entry — a superset of recorded deaths, but still not
eviction events.

They cannot stand in, because **shape rows are written for living lineages**. `AUD-030` asked whether a shape-only eviction
can tombstone a living lineage and the proposal never answered; if it can, `len` is not bounded by losses at all. Both a
proof route and a stand-in counter are closed by that one unanswered question.

### §3–4 — what replaces it

Structural checks only: `len ≤ 256`, unique ids, `why ∈ {1,2}`, zeroed tail, 256-long arrays, `tombDropped ≤ 65,535` and
absorbing; plus two predecessor checks (`tombDropped` never decreases unless saturated, `len` never decreases).
`len + tombDropped` stays a test-side lower bound on admissions.

`UI-001-P2-SPEC-FINAL.md` lines 56 and 61 are corrected under §4's authorisation: the two assertions of
`tomb.length + tombDropped === deathsEvicted` become structural assertions plus a harness-side reconciliation, with a note
recording why no counter bound is claimed. No field added, no format change.

### §5 — transition test

`tests/cal/admit035.py` covers admission, replacement, drop, re-admission and saturation, asserting conservation,
`L + T = A` before saturation and `L + T < A` after — and asserting **nothing** about any death counter, which is the part
that matters.

### Record

The `t_hist_*` cases named across this series are **requirements, not results**. No tombstone ring has run inside the game,
because none exists. What exists: source verification, closed-form arithmetic, isolated accounting simulation, and one
death-stream measurement that is itself now in doubt.

### Boundary

One live document corrected, in two test descriptions. No implementation, no save-format change, no version bump, no
simulation, RNG, identity or lens change.
"""

dev = dev.replace('__RAW__', raw).replace('__NORM__', norm)
p6 = 'AI-COLLABORATION/DEV-RESPONSE.md'
d6 = open(p6, encoding='utf-8').read()
if '## DEV-035 —' not in d6:
    d6 = d6.replace('## DEV-034 —', dev + '## DEV-034 —', 1)
    open(p6, 'w', encoding='utf-8').write(d6)
    print('applied: DEV-035')
print('hashes', raw[:10], norm[:10])
