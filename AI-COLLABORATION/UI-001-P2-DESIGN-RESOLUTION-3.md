# UI-001-P2 — design resolution, third pass: tombstone recency and the packed sentinel

Answers `AUD-031`, follow-up to `0bdb17f`. Investigation and recommendation only: nothing is implemented, `SAVE_VERSION`
is `2`, and the live specification is unchanged.

Labels as before: **measured**, **verified** (read in code), **proved** (follows from the operations defined here),
**closed-form** (derived from measured inputs plus a specified policy), **inferred**, **unmeasured**.

---

## 1. Tombstone recency: move on replacement, and the ring's positions are then its history

### The defect

`DEV-030` recommended insert-or-replace, refresh `seq`, and positional eviction — without saying that replacement must
**move** the entry. With an in-place update, A (shape eviction) then B (shape eviction) then A (chain eviction) leaves A
physically before B while carrying the newest `seq`; the next overflow would evict A, the most recently refreshed entry, and
keep B. The retention policy would silently be "first eviction", not "latest eviction", and the `seq` it stored would
describe an order the ring does not use.

### Recommendation: Option A — move on replacement

The ring is a **dense array of 256 entries in ascending `seq` order**. That is not an extra rule; it is what the operations
below maintain, and it makes position and recency the same thing.

### Exact operations

| Operation | Steps |
| --- | --- |
| `find(id)` | linear scan of the ≤256 ids (256 × 4 B = 1 KB; a scan is cheaper than an index at this size) |
| `insert(id, why)` | if `find` hits at slot *i*: shift slots *i+1…len−1* left by one, decrement `len`, then append. Else: append. |
| `append(id, why)` | if `len === 256`: remove slot 0, `tombDropped += 1`, shift left by one. Then write at slot `len`, `len += 1`. |
| `seq` | `seq = ++tombSeq` on **every write**, insert or replace |
| `why` | `why = max(old, new)`; `1` (chain evicted) is terminal and never downgraded to `2` |
| wraparound | there is none: the array is dense and shifting removes the need for a modulo index |

Worst case a replacement shifts 255 entries of 7 B = 1,785 B — trivial beside a single record's shape computation.

### What that proves

1. **At most one active tombstone per id** — `find` before `append`, and replacement removes the old slot.
2. **Positional order is `seq` order** — by induction: `append` assigns the largest `seq` to the last slot; every other
   operation preserves relative order. This is a **validation invariant**: `seq` must be strictly increasing down the ring,
   and a save that violates it is corrupt rather than merely odd.
3. **"Oldest first" means "smallest `seq`", and the two cannot disagree** — the ordering ambiguity that produced the
   `Uint16`-wrap worry disappears, because nothing compares `seq` numerically to choose a victim; wrap only breaks the
   *appearance* of monotonicity across 65,536 writes, and the invariant is checked within a ring generation.
4. **Replacement never drops an entry** — remove plus append at the same capacity keeps `len` constant.

### Replacement after the original was dropped

If A's shape tombstone was dropped by overflow, `find` misses and A's chain eviction **inserts a new entry** (dropping the
current oldest). So `tombDropped` counts **drop events**, not lost lineages, and an id can be tombstoned, dropped, and
tombstoned again. The invariant must therefore be stated over appends, not over ids:

```
len + tombDropped === appends          (every append either survives or was dropped once)
len ≤ 256
seq strictly increases down the ring   (and each write is +1)
tomb.length + tombDropped === appends
```

`DEV-030`'s `tomb.length + tombDropped === distinct ids ever evicted` is **wrong** under reinsertion and is withdrawn:
a dropped id that is evicted again appends twice. The corrected form counts appends, which is what the ring actually
records.

### The off-by-one the audit caught

With a 64-entry shape archive, `D = 64` deaths fill it exactly and evict nothing; death **65** creates the first tombstone.
With one tombstone per death after that, distinct active ids are `D − 64`, so the ring is **full** at `D = 320` and the
**first overwrite is at `D = 321`**. `DEV-030` used 320 as "overflow", which is wrong by one; being full is not overflowing.

### Corrected horizons (first overwrite, `D = 321`)

| Fixture | Deaths/yr | Years to `D = 321` |
| --- | --- | --- |
| frozen | 0.1393 | **2,304** |
| living | 0.0795 | 4,038 |
| ancient | 0.0745 | 4,309 |
| realms | 0.0720 | 4,458 |
| mature | 0.0473 | 6,786 |
| wartorn | 0.0381 | 8,425 |
| settled | 0.0222 | 14,459 |
| hothouse | 0.0082 | 39,146 |

**256 remains proportionate**: 128 overflows at `D = 193` (~2,680 years in `realms`, 1,386 in `frozen`), 64 at `D = 129`
(~1,790 years in `realms`) — both reachable inside a long session — for 896 B and 1,344 B saved respectively.

### What is still inferred

Every eviction figure assumes **one death → one shape entry → one shape eviction once the archive is full**. That chain is
what the proposal specifies, but the archive does not exist, so it is **not measured**. Specifically unproven: that every
death produces a shape entry; that no lineage is excluded from the shape archive; that shapes are evicted by no cause other
than death; and that chain protection cannot add tombstone writes. §5 lists the test that will settle each one.

---

## 2. The packed sentinel: the collision is real, and there is a free fix that does not survive the bigger problem

### The collision, confirmed

**Verified.** `saves.js:187` accepts `W ≤ 1024`, `H ≤ 512`, so `N = W·H` up to **524,288**. A `u16` `cells` field cannot
count past 65,535 — and **a legal `255 × 257` map has exactly 65,535 tiles**, so `cells = 65,535` is both a real full-map
count and the proposed `NO_SHAPE`. The sentinel collides at the boundary, before any larger map is considered. My §2 in the
previous pass described only the range problem; the collision is the sharper fault and I missed it.

### Three candidate fixes, costed

| Option | Row | Full ring (35 × 40) | Range | Collision | Complexity | Contract |
| --- | --- | --- | --- | --- | --- | --- |
| **A. `cells` → u32, sentinel `0xFFFFFFFF`** | **21 B** | **29,400 B** | 0 … 524,288 | none | one mechanism | keeps the legal map contract |
| B. `u16` + a presence bitmap (`⌈n/8⌉ = 5 B` a lineage) | 19 B + 5 B | 26,600 + 175 = **26,775 B** | 0 … 65,535 | none | two structures to keep aligned | keeps it, but `cells` still cannot count a large map |
| C. restrict ring-bearing worlds to ≤ 65,535 tiles | 19 B | 26,600 B | 0 … 65,535 | none if the sentinel moves | none | **breaks** the save contract for every large world |

A cheaper trick exists and is worth naming: put `NO_SHAPE` in **`shareBp`** as `0xFFFF`, which is unreachable because
`shareBp` is per 10,000 of habitat (max 10,000). That costs nothing and fixes the sentinel — but it does **not** fix `cells`,
which still cannot count a 524,288-tile map at all. The range problem is independent of the sentinel, and only option A
solves both with one mechanism.

### Recommendation: option A

`cells` as **u32**, `0xFFFFFFFF` = `NO_SHAPE`, `cells ≤ N` validated against the map, `0` reserved for *recorded empty*.
Row grows 19 → 21 B (**+10.5%**); a full ring for this world grows 26,600 → 29,400 B (**+2,800 B**). The compressed cost is
**unmeasured**; it cannot exceed +2,800 B, and against the 1,470,340 B gzip baseline it is at most **0.19%**.

Rejected: **B**, because one could still not count a legal large map with a `u16` — it fixes the sentinel and leaves the
range hole, which is the worse of the two; and two structures that must agree are two structures that can disagree.
**C**, because the save system accepts those maps; refusing them for the ring would silently narrow a contract that no audit
authorised narrowing. **The `shareBp` sentinel** is a good free fix for the sentinel alone and is noted as a fallback if the
`u32` decision is deferred, but it must not be mistaken for a complete answer.

### The three values that must never be confused

| Value | Meaning | Rendering |
| --- | --- | --- |
| `cells = 0xFFFFFFFF` | no shape recorded for this row | no band; "no shape for this year" |
| `cells = 0` | recorded, nothing occupied | a zero-width band |
| `cells > 0` | recorded, that many cells | the band |

`hist` membership still decides *whether the lineage existed* at that row (§2 of the previous resolution), so the four
combinations remain distinguishable: absent + sentinel = not yet born; present + sentinel = no shape recorded; present + 0 =
recorded empty; present + count = recorded range.

---

## 3. `nameLost` classifier tests: overlaps, not just rows

The seven-row table stands; what was missing is that the precedence is only exercised by isolated rows. `t_hist_voice_matrix`
must include the combinations the audit listed, each asserting **state and exact sentence**:

| Combination | Expected |
| --- | --- |
| `chain` + `tomb` | `held`/`chain only` — the retained record wins over the eviction record |
| `chain` + `nameLost` | `held`/`chain only` |
| `histNames` + `nameLost` + `tomb` | `evicted` |
| `nameLost` + `tomb` | `evicted` |
| `histNames` + `tombDropped > 0` | `unknown` A (the name is evidence) |
| tombstone dropped, id later re-inserted | `evicted` again, one active entry |
| retained tombstone whose `why` changes 2 → 1 | `evicted`, `why = 1`, moved to newest position |
| `nameLost` only | `unknown` A |
| `nameLost` aged out, `namesDropped = 1` | `unknown` B |

---

## 4. The 41-row policy, with its provenance stated in the validator

Unchanged from `DEV-030`: accept `hist.length ≤ 41`, refuse above with the length named, never trim. Added here: the
error message and the code comment must say **"observed compatibility ceiling"**, not "format maximum", because the
provenance is one fixture from a build at or before 107 and nothing in the tree establishes 41 as a boundary.

---

## 5. Summary, tests and uncertainties

### Selected policies

1. **Tombstones:** one active entry per id; replacement **moves** to the newest position; `why` upgrades 2 → 1 and never
   downgrades; `seq` refreshes on every write; ring positions are in ascending `seq`; `len + tombDropped = appends`.
2. **Capacity:** keep 256; first overwrite at **321** deaths; ~4,460 years in the deepest measured world.
3. **`cells`:** u32 with `0xFFFFFFFF = NO_SHAPE`; row 21 B; +2,800 B raw per full world, ≤ 0.19% compressed.
4. **`n`:** unchanged — global ring count, `NO_SHAPE` for pre-birth rows, `hist` membership decides existence.
5. **`unknown`:** one state, two sentences plus the `nameLost` row; unchanged.

### Tests added or sharpened

| Test | Asserts |
| --- | --- |
| `t_hist_tomb_replace_head` / `_tail` / `_full` | replacement at slot 0, at the last slot, and at capacity keeps one entry and moves it to newest |
| `t_hist_tomb_replace_after_drop` | a dropped id's later eviction inserts again; `appends` rises, `tombDropped` unchanged by the insert |
| `t_hist_tomb_replace_after_wrap` | replacement after a forced `seq` wrap keeps ascending order within the generation |
| `t_hist_tomb_order_invariant` | `seq` strictly increasing down the ring; a save violating it is refused |
| `t_hist_cells_boundary` | 65,534 / 65,535 / 65,536 / max-legal cells all round-trip or are refused for the right reason |
| `t_hist_cells_sentinel` | `0xFFFFFFFF`, `0`, and a real count render as absent / empty / occupied |
| `t_hist_voice_matrix` | the nine overlap combinations above, state and sentence |

### Remaining uncertainties

1. **The shape lifecycle is specified, not measured** — no archive exists to evict from; `t_hist_evict_shape_first` and the
   replacement tests are the first things implementation must run.
2. **Protection's effect on the chain horizon** is unquantified; it can only lengthen chains, never shorten them.
3. **The compressed cost of the 21-byte row** is unmeasured; the raw delta (+2,800 B) bounds it.
4. **Whether a 524,288-tile world is reachable in play** — legal in the format, absent from every fixture.
5. **Why `wartorn` has 41 rows** remains unexplained.

**Nothing here authorises implementation.** The live specification keeps `n: <proposed>`, the 256 cap as a proposal, and
the earlier wording; these are recommendations for the director.
