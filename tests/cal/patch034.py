import hashlib, re

aud = """## AUD-034 — validate cross-frame bounds against real simulation operations (relayed)

*Relayed by the project director on 2026-11-29, answering `2e05d89`. Investigation only.*

> Resolution 5's admission accounting is sound, but §3 introduces a proposed cross-frame invariant — `len` changes by at most
> one per frame — which has not been established against the simulation's event processing.
>
> **1. Establish the actual event frequency.** Can multiple lineages die during one step? Can several new tombstone
> admissions happen in the same frame? Are operations deferred, batched, or processed during migration or load? Can `len`
> grow by more than one in a legitimate frame while below capacity? Use actual code paths and fixtures.
>
> **2. Evaluate the invariant.** If a frame can admit several previously absent tombstones, `len(next) − len(previous) ≤ 1`
> is not universally valid. Determine also whether `len` can legitimately decrease through any operation other than ordinary
> retention, including migration or reset. Do not impose a cross-frame rule because the normal ring operation looks simple.
>
> **3. Separate useful checks.** Evaluate separately: `tombDropped` never decreases unless already saturated; `len` never
> exceeds capacity; `len` is consistent with its packed arrays; any `len` change bound based on measured maximum admissions;
> counter changes compatible with the event rate. Identify which are decoder-checkable from a single save, which are
> predecessor-dependent, which are guaranteed by mechanics, and which are only test-side.
>
> **4. Check the array-tail invariant.** Verify whether "no trailing non-zero entries beyond `len`" is required by the packed
> representation and encoder, whether unused slots are always zeroed, and whether it survives replacement, eviction,
> migration and decoding. If ids can legitimately be zero, ensure padding creates no ambiguity.
>
> **5. Deliverable.** A sixth resolution and developer entry reporting the measured or source-verified maximum admissions per
> frame, a verdict on the `len` bound, the correct cross-frame checks, array-tail verification, tests for multiple admissions
> in one frame, and remaining uncertainties.
>
> **Decision boundary.** Investigation and isolated testing only. No implementation, save-format change, version bump, or
> simulation/lens change. The objective is validation that rejects corrupt saves, not legitimate ones.

"""

p5 = 'AI-COLLABORATION/AUDITOR-RESPONSE.md'
a = open(p5, encoding='utf-8').read()
if '## AUD-034 —' not in a:
    a = a.replace('## AUD-033 —', aud + '## AUD-033 —', 1)
    a = a.replace("| AUD-033 | Correct admission accounting",
      "| AUD-034 | Cross-frame bounds against the real step loop — **relayed 2026-11-29** | DEV-034 |\n| AUD-033 | Correct admission accounting", 1)
    open(p5, 'w', encoding='utf-8').write(a)
    print('applied: AUD-034')

lines = a.split('\n')
st = next(i for i, l in enumerate(lines) if l.startswith('## AUD-034'))
en = next(i for i in range(st + 1, len(lines)) if lines[i].startswith('## '))
body = '\n'.join(lines[st + 1:en]).rstrip('\n') + '\n'
raw = hashlib.sha256(body.encode()).hexdigest()
norm = hashlib.sha256(re.sub(r'\s+', ' ', '\n'.join(re.sub(r'^> ?', '', l) for l in body.split('\n'))).strip().encode()).hexdigest()

dev = """## DEV-034 — the frame bound is withdrawn, and the live spec carries the same defect

- **Date:** 2026-11-29
- **Build:** 108
- **Answers:** `AUD-034` §1–§4
- **Status:** **Open** — investigation only; `SAVE_VERSION` still 2; nothing implemented
- **Deliverable:** `UI-001-P2-DESIGN-RESOLUTION-6.md` (§1–§6)

### The relay, recorded

| Hash | Value |
| --- | --- |
| bytes | `__RAW__` |
| norm (markers stripped, whitespace collapsed) | `__NORM__` |

### Withdrawn in this entry

Resolution 5's cross-frame rule `len(next) − len(previous) ≤ 1` is **withdrawn**. So is any implication that the death-rate
table in resolution 3 is settled evidence: measured forward, `frozen` produced no deaths in 150 years against the 0.1393 a
year I reported, so the horizon figures built on that table are in question.

### §1 — what a step can actually do

`STEPS_PER_YEAR = 48` and `yearStep()` returns 1–30, so a "frame" is a fraction of a year or thirty of them. Removals happen
inside loops over every lineage — the animal extinction pass splices each low-share lineage in one step, a split evicts a
crowded-out lineage in the call that makes a new one — so **several losses in one step are possible by construction**.
Nothing is batched between frames, and loading replays nothing.

Measured (`frame034b.js`): `living`, 150 years, 15 deaths, every one a singleton step and singleton year; `frozen`, 150
years, **zero** deaths. Fifteen quiet years do not establish a maximum, and the code shows the maximum is above one.

### §2 — three independent reasons the bound fails

Structurally false; a category error, because the comparison is between saves taken at unknown intervals rather than
between adjacent frames; and unverifiable, because a decoder knows `year` but not how many frames elapsed or how many deaths
occurred. A rule that rejects legitimate saves is worse than no rule.

### §3 — which checks survive

Kept: `len ≤ 256`, unique ids, `why ∈ {1,2}`, array consistency, zeroed tail, counter range, and `tombDropped`
non-decrease across frames. The cross-frame survivors are the permanent facts — latches — not the rates.

### §4 — the tail invariant

`_spId` starts at 0 and every allocation is `++_spId`, so **0 is never a lineage id** and zero-padding is unambiguous. The
check is sound but it is an encoder obligation: the dense ring only has zeroed tails if every remove-and-shift clears the
slot it vacated, which is exactly the bug the check catches.

### §5 — the live specification has the same defect

`UI-001-P2-SPEC-FINAL.md:56,61` asserts `tomb.length + tombDropped === deathsEvicted`. That fails when a lineage receives a
shape tombstone and later a chain one, and when a dropped id is re-admitted — the same class of error as the withdrawn R8,
but in the specification rather than in my notes. Correction proposed: `len + tombDropped ≤ eviction events`, and only if
the persisted counter counts evictions on both pathways rather than deaths. Reported, not changed.

### Tests

`t_hist_multi_death_frame`, `t_hist_frame_bound_absent`, `t_hist_tail_zeroed`, `t_hist_ids_start_at_one`,
`t_hist_len_within_evictions`, `t_hist_dropped_latch_cross_frame`.

### Boundary

Live specification unchanged, including the assertion now flagged. No implementation, no version bump, no simulation, RNG,
identity, save or lens change.
"""

dev = dev.replace('__RAW__', raw).replace('__NORM__', norm)
p6 = 'AI-COLLABORATION/DEV-RESPONSE.md'
d6 = open(p6, encoding='utf-8').read()
if '## DEV-034 —' not in d6:
    d6 = d6.replace('## DEV-033 —', dev + '## DEV-033 —', 1)
    open(p6, 'w', encoding='utf-8').write(d6)
    print('applied: DEV-034')
print('hashes', raw[:10], norm[:10])
