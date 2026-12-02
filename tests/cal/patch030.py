import hashlib, re

aud = """## AUD-030 — close the measurement and consistency gaps (relayed)

*Relayed by the project director on 2026-11-29, answering `6f37363`. Investigation and recommendation only.*

> The `wartorn` finding is the most important result: it invalidates a proposed fatal rule, and the distinction between a
> writer's trimming convention and a save-format invariant is what this investigation needed to establish. The tombstone
> conclusion is more conditional — death rate alone does not measure eviction rate, and the shape-only pathway may fill the
> ring sooner. And the `n` recommendation contradicts itself: a shared scalar cannot hold different values per lineage.
>
> **1. Tombstone capacity: measure both eviction pathways.** The 64-entry shape archive, shape-only eviction before chain
> eviction, and `why = 2` tombstones can produce insertions before the 256-chain archive begins evicting. Investigate when a
> shape entry is created and evicted; whether every shape-only eviction creates a tombstone; whether one lineage can produce
> a second tombstone later; whether duplicates are permitted and how classification selects among them; the counts of shape
> insertions, shape-only evictions, chain insertions and chain evictions in representative worlds; the age at which the ring
> actually overflows; and whether 64, 128 or 256 is proportionate once both pathways are counted. Do not infer shape
> eviction rate from death rate unless the code or a replay establishes the relationship. Clarify whether `seq` is an
> event id, a lineage id or a counter; whether two tombstones for one lineage can coexist; what makes the active entries
> unambiguous across `Uint16` wrap; and confirm positional ordering.
>
> **2. Resolve the shared `n` versus per-lineage history contradiction.** The schema has one `n` and every column exactly
> `n` long, yet the report says lineages may have different `n`. Confirm whether `n` is the global ring row count; define how
> a lineage born after the ring began is represented for earlier rows; identify how a row with no shape is represented if
> columns stay `n` long; determine whether membership in the `hist` row's `a`/`pl`/`f` map is authoritative for existence;
> distinguish not-yet-existing, existed-without-shape, and recorded-empty; confirm suffix alignment through wrap and
> migration; and specify tests for late births and two lineages born at different times. Do not describe per-lineage `n`
> unless the schema stores one.
>
> **3. Complete the `unknown` classifier for `nameLost`.** Specify what puts an id in `nameLost`, whether membership proves
> the lineage existed at a recorded year, whether such an id gets the known-record rendering, what happens when it ages out
> and `namesDropped` rises, how the collections combine when an id appears in more than one, and whether first-match
> precedence holds in every combination. Produce a complete classification table covering: `histNames` only; `nameLost`
> only; `tomb` only; `histNames` plus a dropped tombstone; `nameLost` plus a tombstone; absent with zero counters; absent
> with positive counters. Recommend the smallest sufficient state model and exact sentence for each, and extend tests so
> each asserts both state and rendering.
>
> **4. Establish the 41-row compatibility rule.** Accepting 41 is necessary if the fixture is valid, but 41 is an observed
> maximum, not a proven one. Investigate the fixture's provenance, whether any other save exceeds 41 rows, whether a prior
> writer used a different cap, whether 41 is a known legacy boundary, and whether a hard limit is safe or a bounded
> compatibility policy is needed. Do not silently trim. Recommend an explicit policy that preserves known valid data
> without accepting unbounded malformed input.
>
> **5. Deliverable.** A dated follow-up reporting the measured or explained-unmeasurable eviction rates, the corrected
> horizon and capacity, the exact global-`n` and per-lineage column invariant, the complete `nameLost` classification and
> wording, the evidence and policy for the 41-row fixture, revised acceptance tests, remaining uncertainties and the
> conditions that would change each recommendation.
>
> **Decision boundary.** Investigation, measurements and written recommendations only. Do not implement `n`, change
> tombstone capacity or sequence handling, change classification or rendering, change `SAVE_VERSION`, or alter simulation,
> RNG, identity, save or lens behaviour. Do not rewrite the live specification as though anything were approved. Preserve
> all existing AUD and DEV entries.

"""

p5 = 'AI-COLLABORATION/AUDITOR-RESPONSE.md'
a = open(p5, encoding='utf-8').read()
if '## AUD-030 —' not in a:
    a = a.replace('## AUD-029 —', aud + '## AUD-029 —', 1)
    a = a.replace("| AUD-029 | Resolve the three remaining design decisions",
      "| AUD-030 | Eviction pathways, shared `n`, `nameLost`, the 41-row rule — **relayed 2026-11-29** | DEV-030 |\n| AUD-029 | Resolve the three remaining design decisions", 1)
    open(p5, 'w', encoding='utf-8').write(a)
    print('applied: AUD-030')

lines = a.split('\n')
st = next(i for i, l in enumerate(lines) if l.startswith('## AUD-030'))
en = next(i for i in range(st + 1, len(lines)) if lines[i].startswith('## '))
body = '\n'.join(lines[st + 1:en]).rstrip('\n') + '\n'
raw = hashlib.sha256(body.encode()).hexdigest()
norm = hashlib.sha256(re.sub(r'\s+', ' ', '\n'.join(re.sub(r'^> ?', '', l) for l in body.split('\n'))).strip().encode()).hexdigest()

dev = """## DEV-030 — the shape pathway halves the horizon, and `n` is global

- **Date:** 2026-11-29
- **Build:** 108
- **Answers:** `AUD-030` §1–§4
- **Status:** **Open** — investigation only; `SAVE_VERSION` still 2; nothing implemented
- **Deliverable:** `UI-001-P2-DESIGN-RESOLUTION-2.md` (§1–§5)

### The relay, recorded

| Hash | Value |
| --- | --- |
| bytes | `__RAW__` |
| norm (markers stripped, whitespace collapsed) | `__NORM__` |

### §1 — my 7,100-year figure was wrong, and the audit was right about why

Shapes evict before chains, at a cap of 64, and every shape eviction stamps a `why = 2` tombstone. So the ring starts filling
after **64** deaths, not 256, and one entry is added per death after that. The corrected closed form, with one tombstone per
id, is `max(0, D − 64)` entries after `D` deaths, overflowing at **D = 320**: about **4,300 years** in `realms` and 2,300 in
`frozen`, against the 7,100 I reported.

The eviction counts themselves **cannot be measured**: the archive does not exist, so nothing evicts. What is measured is the
death stream (0.0082–0.1393 a year across the ten fixtures), and everything else is closed-form from the specified policy.
That distinction is stated in the deliverable rather than blurred.

**256 still stands**, now on the corrected number: 128 would overflow at `D = 192` (~2,600 years in `realms`, 1,380 in
`frozen`), inside a long session, for 896 B saved. The earlier conclusion survived; its arithmetic did not.

**`seq`** is an eviction-event counter, and the active entries are unambiguous only because **one id holds at most one
tombstone** — a rule the proposal lacked, and which the deliverable now recommends. Ordering is positional; comparing `seq`
across its `Uint16` wrap would invert oldest and newest.

### §2 — `n` is global; late births are a sentinel, not a shorter column

`DEV-029` §1.5 was wrong to say lineages may have different `n`. `n` is the ring's row count, one field on `histShape`, and
every column is exactly `n` long. A lineage born later carries `NO_SHAPE` (all ones) in `cells` for the earlier rows, with
the other nine fields zero; `cells = 0` stays a **valid** reading meaning "recorded empty". Existence is settled by
membership in `hist[i].pl`/`f`/`a`, which `recordYear` writes for every living lineage (`sim.js:1713–1719`).

That gap exposed a defect of its own: `cells` is `u16` (max 65,535) while `saves.js:187` accepts maps up to 1024 × 512 =
**524,288** tiles. Every fixture is 10,368 and fits, but a legal large world would saturate `cells` silently. Reported for a
decision; not resolved here.

### §3 — `nameLost` is evidence of existence, and I had omitted it

An id reaches `nameLost` only because a record tried to name it, so membership proves the lineage existed at a record. It now
takes the **known-record** rendering (row 5 of the table), not the existence-unknown one. The full seven-row table covers
every combination the audit listed, including `histNames` + dropped tombstone, `nameLost` + tombstone, and the aged-out case
that moves an id to `namesDropped` and therefore to the weaker sentence.

### §4 — 41 rows is an observed maximum with no provenance

`git log --follow` on the fixture returns one commit, the baseline zip of build 107; the tree holds no earlier history, so the
writing build cannot be identified. No other save in the repository exceeds 40. Recommendation: accept `hist.length ≤ 41`,
refuse above with the length named, **never trim** — a compatibility constant, not a format invariant, revisable when a
larger real save appears.

### Tests added

`t_hist_evict_shape_first`, `t_hist_tomb_one_per_id`, `t_hist_tomb_positional`, `t_hist_born_late` (and `_near_wrap`,
`_two_births`), `t_hist_empty_vs_absent`, `t_hist_map_too_big`, `t_hist_voice_matrix`, `t_hist_namelost_voice` (and `_aged`),
`t_hist_41_rows`, `t_hist_42_rows`.

### Boundary

The live specification is unchanged: `n: <proposed>`, the 256 cap still a proposal, the earlier `unknown` wording intact. No
implementation, no version bump, no simulation, RNG, identity, save or lens change.
"""

dev = dev.replace('__RAW__', raw).replace('__NORM__', norm)
p6 = 'AI-COLLABORATION/DEV-RESPONSE.md'
d6 = open(p6, encoding='utf-8').read()
if '## DEV-030 —' not in d6:
    d6 = d6.replace('## DEV-029 —', dev + '## DEV-029 —', 1)
    open(p6, 'w', encoding='utf-8').write(d6)
    print('applied: DEV-030')
print('hashes', raw[:10], norm[:10])
