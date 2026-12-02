import hashlib, re

# soften the one sentence in §0.1 that reads as adopted rather than recommended
p = 'AI-COLLABORATION/UI-001-P2-DESIGN-RESOLUTION.md'
d = open(p, encoding='utf-8').read()
old = "A fatal rule at 40 would refuse a world the game can produce. The rule becomes: **accept `hist.length ≤ 41`,\nrefuse above that, and never trim**"
if old in d:
    d = d.replace(old, "A fatal rule at 40 would refuse a world the game can produce. The **recommended** rule is: accept\n`hist.length ≤ 41`, refuse above that, and never trim", 1)
    open(p, 'w', encoding='utf-8').write(d)
    print('softened §0.1 to a recommendation')

aud = """## AUD-029 — resolve the remaining design decisions (relayed)

*Relayed by the project director on 2026-11-29, answering `ed23cef`. Investigation and recommendation only.*

> The documentation consistency work is satisfactory. Three design questions remain unresolved: the independent
> `histShape.n` count; the tombstone capacity of 256; and the two distinct meanings currently represented by the `unknown`
> state. Do not hand these back as unexplored choices. Investigate them against the actual code, data model, expected
> operating conditions and existing project constraints; recommend a coherent design, explain the trade-offs, and identify
> evidence that would change the recommendation.
>
> **1. `histShape.n`.** Assess whether it is the smallest and most reliable solution to the migration problem: confirm no
> existing field can safely supply the count; whether one byte is the right representation and whether an alternative has a
> meaningful advantage; that `n = 0` correctly represents a migrated world with inherited history and no shape samples; the
> interaction between recording, wraparound, save/load and validation; and any invariant or malformed state not covered.
>
> **2. Tombstone capacity 256.** Establish whether 256 is defensible rather than an arbitrary round number: the actual or
> plausible rate of evictions; how many might accumulate over realistic and extreme lifetimes; whether 256 preserves
> ancestry long enough to matter; whether a smaller or larger cap offers a meaningful benefit; whether the `Uint16` sequence
> can wrap and what that affects; whether `tombDropped` remains sufficient after repeated overflow; and whether the capacity
> interacts correctly with the chain, shape and name-loss limits. Do not increase the cap merely because more history sounds
> better.
>
> **3. The two `unknown` renderings.** A: record known, fate unknown. B: unknown whether a record ever existed. Determine
> whether the data structures reliably distinguish them, whether either can produce a false classification, whether one
> state with two renderings is cleaner than distinct internal states, whether the sentences communicate the evidence to an
> ordinary player, whether the wording can be shorter, and whether the tests assert both the classification and the
> sentence. Recommend exact wording and the smallest sufficient state model.
>
> **4. Cross-check.** Do not evaluate these in isolation: trace how they interact across `recordYear()`, eviction and
> tombstone insertion, name loss, ring wraparound, migration and `checkGame`, deterministic behaviour, and the lens's
> displayed claims. Identify contradictions or untested transitions. Distinguish verified, measured, inferred and proposed
> behaviour, and do not describe proposed behaviour as implemented.
>
> **5. Deliverable.** A dated design-resolution entry reporting the recommendation for each decision, the strongest
> alternative and why it is rejected, the supporting evidence, the condition that would change the recommendation, any
> changes to the specification or acceptance criteria, remaining uncertainties, and whether the three decisions are mutually
> consistent.
>
> **Decision boundary.** Investigation, analysis, measurements and a written recommendation only. Do not implement `n`, do
> not change tombstone capacity, do not change the `unknown` state or its rendering, do not change `SAVE_VERSION`, do not
> alter simulation, RNG, identity, rendering or save behaviour, and do not rewrite the live specification as though the
> director had approved the decisions. Keep existing audit and developer entries intact. Implementation authorization
> remains a separate decision.

"""

p5 = 'AI-COLLABORATION/AUDITOR-RESPONSE.md'
a = open(p5, encoding='utf-8').read()
if '## AUD-029 —' not in a:
    a = a.replace('## AUD-028 —', aud + '## AUD-028 —', 1)
    a = a.replace("| AUD-028 | Reconcile §6,",
      "| AUD-029 | Resolve the three remaining design decisions — **relayed 2026-11-29** | DEV-029 |\n| AUD-028 | Reconcile §6,", 1)
    open(p5, 'w', encoding='utf-8').write(a)
    print('applied: AUD-029')

lines = a.split('\n')
st = next(i for i, l in enumerate(lines) if l.startswith('## AUD-029'))
en = next(i for i in range(st + 1, len(lines)) if lines[i].startswith('## '))
body = '\n'.join(lines[st + 1:en]).rstrip('\n') + '\n'
raw = hashlib.sha256(body.encode()).hexdigest()
norm = hashlib.sha256(re.sub(r'\s+', ' ', '\n'.join(re.sub(r'^> ?', '', l) for l in body.split('\n'))).strip().encode()).hexdigest()

dev = """## DEV-029 — three recommendations, and two of my own rules amended by measurement

- **Date:** 2026-11-29
- **Build:** 108
- **Answers:** `AUD-029`
- **Status:** **Open** — investigation only; `SAVE_VERSION` still 2; nothing implemented
- **Deliverable:** `UI-001-P2-DESIGN-RESOLUTION.md` (§0–§6)

### The relay, recorded

| Hash | Value |
| --- | --- |
| bytes | `__RAW__` |
| norm (markers stripped, whitespace collapsed) | `__NORM__` |

### The measurements changed the specification before it changed my mind

Two findings came out of checking the data, and both go against rules I had written:

1. **`wartorn.s2w.txt` has 41 history rows**, though the writer trims at 40 (`sim.js:1723`). A fatal `hist.length ≤ 40` rule
   would refuse a world this project ships as a fixture. The recommendation is to accept ≤ 41 and never trim.
2. **`wartorn`'s rows are 10 years apart while its current pace is 1.** That is direct evidence that the current
   `yearStep()` cannot explain an old row, and that the 30-year ceiling is the right shape for the rule.

### Decision 1 — `n`: approve as written (u8, 0–40, suffix alignment)

No existing field can supply the count: `hist` is inherited (measured: up to 40 pre-migration rows), a `y ≥ firstYear`
filter drops the resumed year's first row (code), names are not rows, and the pace changes (measured above). The
alternative — a per-row year array — costs 80 B a lineage against 1 B. `n = 0` is a real state, not a sentinel, and the
worlds prove it (`frozen` 0 rows, `seafaring` and `young` 1). Five malformed states the current text did not cover are now
listed, including the legitimate case of two lineages with different `n`.

### Decision 2 — tombstones: keep 256, and stop treating `seq` as an order

Measured death rates 0.0082–0.1393 a year put the first eviction at ~1,800–31,000 years and 256 tombstones at ~3,700–62,000;
the deepest world (`realms`, 1,542 years) would overflow around **7,100 years**. 1,792 B is **0.12%** of the save. A cap of
64 would also survive every measured world and save 1,344 B, but buys nothing in honesty; 1,024 costs 0.49% for a horizon
nothing needs.

`seq` is a `Uint16Array` and wraps at 65,536 evictions (~470,000–800,000 years). **Ordering must be positional**, with `seq`
an identity only — a numeric comparison would invert oldest and newest at the wrap. Names are the later failure: `realms`
already holds 164 names at 1,542 years, so the 1,024-name cap fills around 9,000–10,000 years, after the tombstone horizon.

### Decision 3 — `unknown`: one state, two derived sentences

A: **"Its record is lost — what became of it is no longer known."** B: **"There is no surviving evidence of whether it was
ever recorded."** Short forms for the lens: "record lost; fate unknown" and "no evidence either way". The distinction is
computable from `histNames` and the two loss counters, so a second state code would duplicate data that can disagree with
itself. Rejected: one neutral sentence (discards evidence the system holds), "record missing" (ambiguous), "unknown" alone.

### Decision 4 — one contradiction found in the cross-check

A **tombstone overflow is not case B**: the id is still in `histNames`, so it must render as A, and the sentence must not
imply its existence is unknown. `t_hist_overflow_voice` is specified for it. The rest of the transitions are tabulated in
§4 of the deliverable, each marked verified, measured, inferred or proposed.

### What remains uncertain

Why `wartorn` exceeds the cap; the eviction rate itself (inferred, since no archive exists to evict from); whether shape-only
evictions are common; real play lengths; and migration of saves written by a build with a different cap.

### Boundary

The live specification was **not** rewritten: it still says `n: <proposed>`, the tombstone cap is still 256 as a proposal,
and the `unknown` sentences are still the earlier drafts. The recommendations wait for the director. No implementation, no
version bump, no simulation, RNG, identity, rendering or save change.
"""

dev = dev.replace('__RAW__', raw).replace('__NORM__', norm)
p6 = 'AI-COLLABORATION/DEV-RESPONSE.md'
d6 = open(p6, encoding='utf-8').read()
if '## DEV-029 —' not in d6:
    d6 = d6.replace('## DEV-028 —', dev + '## DEV-028 —', 1)
    open(p6, 'w', encoding='utf-8').write(d6)
    print('applied: DEV-029')
print('hashes', raw[:10], norm[:10])
