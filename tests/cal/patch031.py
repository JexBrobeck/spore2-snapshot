import hashlib, re

aud = """## AUD-031 — tombstone recency and the packed-shape sentinel (relayed)

*Relayed by the project director on 2026-11-29, answering `0bdb17f`. Investigation and recommendation only.*

> `AUD-030` is substantially answered, but the resolution still contains correctness problems, and I would not close the
> design investigation yet.
>
> **1. Tombstone replacement has an ordering defect.** Insert-or-replace refreshes `seq` while leaving the entry in its old
> position, so a lineage whose tombstone was just refreshed can be evicted before one that is older but unrefreshed.
> Choose one explicit policy: **A, move on replacement** (remove the old entry, append the updated one as newest), or **B,
> preserve the original position** and define positional order as first eviction with a reason. For the chosen policy,
> define the exact ring operations for insert, replace, full-capacity overwrite and wraparound; state whether `seq` changes
> on replacement; whether `why` can ever be downgraded; prove a lineage has at most one active tombstone; define what
> happens if the tombstone was already dropped before the later chain eviction; reconcile `tomb.length + tombDropped ===
> distinct ids ever evicted` with replacements, drops and reinsertion; and correct the overflow threshold — with 256 entries
> the 257th distinct active insertion overwrites, and the first overwrite should be checked at death 321, not 320. Add
> tests that force replacement at the beginning and end of the ring, when full, after a sequence wrap, and after the
> original tombstone has been dropped.
>
> **2. The `NO_SHAPE` sentinel collides at a legal boundary.** A legal `255 × 257` map has exactly 65,535 tiles, and a
> lineage occupying every tile has `cells = 65,535` — indistinguishable from an all-ones sentinel in a `u16` field. Evaluate:
> (A) `cells` to `u32` with `0xFFFFFFFF` reserved; (B) keep `u16` and add a presence bit; (C) restrict the shape archive to
> a smaller map size. For each, assess packed row size, total storage at the maximum ring, exact representable range,
> sentinel safety, writer/decoder complexity, migration and validation implications, and whether the restriction
> contradicts the current legal map-size contract. Recommend the smallest robust solution. Do not refuse maps above 65,535
> while the rest of the save system accepts them without a separately approved restriction. Add boundary tests at 65,534,
> 65,535, 65,536, the maximum legal map, `cells = 0`, and `NO_SHAPE`, each distinguishing recorded-empty, real occupancy and
> absence.
>
> **3. Recheck the capacity arithmetic.** Correct the first-overwrite threshold and recalculate the horizons using the actual
> insertion count, distinguishing the first insertion, the ring becoming full, the first overwrite, distinct active ids,
> cumulative evictions and `tombDropped`. Do not call the ring overflowed merely because it is full. Reassess whether 256
> remains proportionate, keeping measured death rates separate from inferred archive behaviour.
>
> **4. Strengthen the classifier tests.** Extend `t_hist_voice_matrix` to overlapping memberships: `chain` + `tomb`,
> `chain` + `nameLost`, `histNames` + `nameLost` + `tomb`, `nameLost` + `tomb`, `histNames` + `tombDropped > 0`, an id whose
> tombstone was dropped and later reinserted, and a retained tombstone whose `why` changes 2 → 1 — asserting both state and
> exact sentence.
>
> **5. Deliverable.** A dated follow-up reporting the selected replacement and recency policy, corrected ring invariants and
> overwrite threshold, corrected horizons, the selected `cells` representation and sentinel, exact storage calculations,
> boundary and overlap tests, and remaining uncertainties. Keep the live specification unchanged. Analysis, measurements
> and tests of proposed logic in isolated experiments only: do not implement tombstone behaviour or `NO_SHAPE`, do not change
> `cells` width, `SAVE_VERSION`, simulation, RNG, identity, save or lens behaviour, and do not rewrite the live
> specification as approved. Preserve all existing AUD and DEV entries.

"""

p5 = 'AI-COLLABORATION/AUDITOR-RESPONSE.md'
a = open(p5, encoding='utf-8').read()
if '## AUD-031 —' not in a:
    a = a.replace('## AUD-030 —', aud + '## AUD-030 —', 1)
    a = a.replace("| AUD-030 | Eviction pathways,",
      "| AUD-031 | Tombstone recency and the packed sentinel — **relayed 2026-11-29** | DEV-031 |\n| AUD-030 | Eviction pathways,", 1)
    open(p5, 'w', encoding='utf-8').write(a)
    print('applied: AUD-031')

lines = a.split('\n')
st = next(i for i, l in enumerate(lines) if l.startswith('## AUD-031'))
en = next(i for i in range(st + 1, len(lines)) if lines[i].startswith('## '))
body = '\n'.join(lines[st + 1:en]).rstrip('\n') + '\n'
raw = hashlib.sha256(body.encode()).hexdigest()
norm = hashlib.sha256(re.sub(r'\s+', ' ', '\n'.join(re.sub(r'^> ?', '', l) for l in body.split('\n'))).strip().encode()).hexdigest()

dev = """## DEV-031 — move on replacement, widen `cells`, and correct the off-by-one

- **Date:** 2026-11-29
- **Build:** 108
- **Answers:** `AUD-031` §1–§4
- **Status:** **Open** — investigation only; `SAVE_VERSION` still 2; nothing implemented
- **Deliverable:** `UI-001-P2-DESIGN-RESOLUTION-3.md` (§1–§5)

### The relay, recorded

| Hash | Value |
| --- | --- |
| bytes | `__RAW__` |
| norm (markers stripped, whitespace collapsed) | `__NORM__` |

### §1 — the ordering defect was real, and moving fixes it provably

Insert-or-replace without moving leaves A physically before B but newer in `seq`, so a positional overflow evicts the
freshest entry. **Option A: move on replacement.** The ring is a dense array; replacement removes the old slot with a left
shift and appends, so positions are in ascending `seq`. That makes three things provable rather than hopeful: one active
entry per id, positional order equal to recency order, and `seq` strictly increasing down the ring — which is now a
validation invariant a corrupt save can be refused for.

`seq` refreshes on every write; `why` upgrades 2 → 1 and never downgrades. A dropped id that is evicted again **appends a
second time**, so `DEV-030`'s `len + tombDropped === distinct ids ever evicted` is wrong and is withdrawn; the correct form
counts appends: `len + tombDropped === appends`.

**Off-by-one confirmed:** 64 deaths fill the shape archive without evicting, death 65 creates the first tombstone, so the
ring is full at 320 and the first overwrite is **321**. Horizons move accordingly: ~4,458 years in `realms` (was 4,444);
256 stays proportionate.

### §2 — the sentinel collides at a legal map size, so `cells` widens

A legal 255 × 257 map has exactly 65,535 tiles, so an all-ones `u16` sentinel is indistinguishable from a full occupancy
count. I had reported the range problem and missed the collision at the boundary.

Three options costed: **u32 `cells` with `0xFFFFFFFF`** (21 B a row, +2,800 B a full ring, ≤ 0.19% compressed); `u16` plus a
5 B presence bitmap (26,775 B — cheaper, but `cells` still cannot count a legal 524,288-tile map); restriction (breaks the
save contract unauthorisedly). **Option A recommended**, because it is the only one that fixes sentinel and range with one
mechanism. A free partial fix is recorded for the record — `NO_SHAPE` in `shareBp` as `0xFFFF`, unreachable because
`shareBp ≤ 10,000` — but it fixes only the sentinel.

### §3 — capacity arithmetic rechecked

The deliverable separates first insertion (death 65), full (320), first overwrite (321), distinct active ids (`D − 64`), and
`tombDropped` (drop events), and keeps measured death rates apart from inferred archive behaviour.

### §4 — overlap tests

`t_hist_voice_matrix` now has nine overlap cases including `chain` + `tomb`, `histNames` + `nameLost` + `tomb`, a dropped
tombstone reinserted, and a `why` upgrade. Plus `t_hist_tomb_replace_head/_tail/_full/_after_drop/_after_wrap`,
`t_hist_tomb_order_invariant`, `t_hist_cells_boundary`, `t_hist_cells_sentinel`.

### Uncertainties

The shape lifecycle remains specified, not measured; protection's effect on chains is unquantified; the compressed cost of
the 21-byte row is unmeasured but bounded by +2,800 B; large maps are legal in the format and absent from every fixture;
`wartorn`'s 41 rows remain unexplained.

### Boundary

Live specification unchanged; no implementation, no version bump, no simulation, RNG, identity, save or lens change.
"""

dev = dev.replace('__RAW__', raw).replace('__NORM__', norm)
p6 = 'AI-COLLABORATION/DEV-RESPONSE.md'
d6 = open(p6, encoding='utf-8').read()
if '## DEV-031 —' not in d6:
    d6 = d6.replace('## DEV-030 —', dev + '## DEV-030 —', 1)
    open(p6, 'w', encoding='utf-8').write(d6)
    print('applied: DEV-031')
print('hashes', raw[:10], norm[:10])
