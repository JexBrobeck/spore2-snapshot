# UI-001-P2 — the final validation report

Sections 1–6 of `AUD-021`, run rather than argued. Every figure below came from a named command in §7. **Three
failures were found**: one in the save codec (truncated arrays are accepted), one in my own saturation test, and one in
my own death-counter reading. All three are reported rather than smoothed over.

No implementation, no save-version change, no simulation/RNG/hash/rendering change. `SAVE_VERSION` is still `2`.

---

## 1. Calibration across representative worlds

Nine living fixtures plus `frozen` (no life — an empty case). Percentages are against `OCC = 0`.

| Fixture | Lineages | `0.001`: cells | lineages losing >10% | 4-vs-8 differs | `0.01`: cells | lineages losing >10% |
| --- | --- | --- | --- | --- | --- | --- |
| **ancient** (dense) | 24 | 19,216 (−1.17%) | 1 | 12/24 | 17,180 (−11.64%) | 9 |
| hothouse | 21 | 17,162 (−0.44%) | 0 | 11/21 | 16,388 (−4.93%) | 3 |
| living | 24 | 13,636 (−0.54%) | 0 | 14/24 | 12,787 (−6.73%) | 4 |
| **mature** (mid) | 22 | 12,480 (−3.04%) | 1 | 10/22 | 10,841 (−15.77%) | 10 |
| realms | 24 | 28,771 (−1.18%) | 1 | 21/24 | 26,409 (−9.30%) | 7 |
| seafaring | 14 | 11,140 (−0.52%) | 1 | 10/14 | 10,729 (−4.19%) | 4 |
| settled | 14 | 9,836 (−0.80%) | 0 | 10/14 | 9,258 (−6.63%) | 3 |
| wartorn | 24 | 18,937 (−0.82%) | 0 | 14/24 | 17,455 (−8.58%) | 6 |
| **young** (sparse) | 10 | 8,471 (−3.19%) | 1 | **10/10** | 7,611 (−13.02%) | 5 |

**Does any fixture contradict the saved world's conclusion?** No. `0.001` costs 0.44–3.19% of cells in every world and
moves at most one lineage by >10%; `0.01` costs 4.19–15.77% and moves up to ten. The ordering is the same everywhere.

Two differences worth recording rather than hiding:

- **`young` is the worst case for the threshold** (3.19%, the sparse world the review asked about) — still small, but
  four to seven times the loss of the dense worlds. A sparse world is where a threshold bites hardest.
- **`young` and `realms` are where connectivity matters most**: 10 of 10, and 21 of 24 lineages get a different patch
  count. The 4-vs-8 choice is never cosmetic, and in a young world it is universal.

**Synthetic cases** (12 × 6 grid, `calib2.js`):

| Case | cells | patches 4-conn | patches 8-conn |
| --- | --- | --- | --- |
| single cell | 1 | 1 | 1 |
| 5 × 5 blob | 25 | 1 | 1 |
| **diagonal-only pair** | 2 | **2** | **1** |
| seam pair (`x=0`, `x=W−1`) | 2 | 1 | 1 |
| full-latitude band | 12 | 1 | 1 |
| two blobs two cells apart | 4 | 2 | 2 |
| strays below threshold | 3 → 1 | 2 → 1 | 2 → 1 |
| **checkerboard, 144 × 72** | **5,184** | **5,184** | **1** |

The checkerboard is the extreme: under 4-connectivity every cell is its own patch; under 8-connectivity the whole map is
one. Whichever rule is chosen, the lens must never present "1 patch" and "5,184 patches" as the same claim, which is why
the rule is printed beside the number.

## 2. Tombstone overflow and name retention

Reference model of the specified state machine (not the implementation), run at the real caps:

| Check | Result |
| --- | --- |
| 300 insertions into a 256 ring | **44 dropped**, `tombDropped = 44` |
| a dropped tombstone's id | resolves to **`unknown`** |
| the newest tombstone | still resolves to `evicted` |
| an id that was never named | `never_recorded` |
| ids wrongly reported `never_recorded` after having been `evicted` | **0** |

The four-state requirement holds: **124 of 300** ids in the trial passed from `evicted` to `unknown` and none to
`never_recorded`.

**Names.** Capped at 1,024 by **refusing new names**, not by deleting old ones — deleting is the only mechanism that would
manufacture a false `never_recorded`. Overflow ids go to `nameLost` (512), the rest to `namesDropped`.

**Worst-case storage, measured in the real encoder:** tomb 256 × 7 B = 1,792; `nameLost` 512 × 4 B = 2,048; names
1,024 × 16 B = 16,384; counters 80 B — **20,304 B raw, +1,463 B gzipped**. It is bounded, and the bound is small.

**Tests required** (names fixed now, written with the implementation): `t_hist_states` — insert, evict, wraparound past
256, lookup after overflow, and the assertion that no id ever moves *down* the evidence ladder
(`never_recorded < unknown < evicted < recorded`).

## 3. Lineage ID and allocator guarantees

Measured on `ancient.s2w.txt`:

| Guarantee | Result |
| --- | --- |
| unique across plants, fungi, animals | 35 lineages, **0 duplicates** |
| multi-lineage removal keeps distinct identities | wipe of a 2-lineage subtree: **2 ids removed, 2 distinct** |
| save/load preserves existing ids | 5 consecutive round trips, all ids preserved each time |
| allocator state preserved | `_spId` = 68 = highest id, unchanged by every round trip |
| new lineages cannot reuse a historical id | after 5 loads a new lineage gets **69**, exactly the next |

`_spId` is one counter shared by plants (`sim.js:1850`), animals (`2156`), daughters (`2584`) and fungi (`3954`), and
`snapshot()` copies every own field (`2905–2909`), so the id and the allocator travel together.

**What remains unproven, exactly:**

1. **Duplicate processing of one death.** There is no recorder yet, so the guard (`if (sp.death !== undefined) return`) is
   specified but untested. Only the implementation can prove it.
2. **The `_spId--` undo path.** Nine sites undo an abandoned creation. None joins an array, so no recorded lineage can
   lose its id — but the test that proves it needs the recorder.
3. **A large subtree wipe.** The measured wipe was two lineages; `killLineageAt` supports up to 20 generations. Not
   exercised here.
4. **Repeated save/load with deaths in between.** Five cycles held, but no death occurred between them in this run.

## 4. The unaccounted animal deaths

The review's framing ("33 animal deaths against 7 entries") mixes two sources: 33 is **all** deaths, and the 7 entries
are **animal-only**. Measured decomposition:

| Source | Count |
| --- | --- |
| plants (`P.extinct`) | **10** |
| fungi (`P.fExtinct`) | **11** |
| animals (`P.aExtinct`) | **12** |
| **total deaths** | **33** |
| `extinct` ledger entries held | **7** (years 64, 77, 87, 198, 208, 289, 390) |
| animal ids ever named / alive / dead | 23 / 11 / **12** |
| dead animals with **no** entry | **5** — ids 25, 34, 46, 54, 57 |
| ledger entries ever added vs held | 20 vs 20 — **gap 0** |
| plant or fungus entries | **0** |

So the totals are **10 plants, 11 fungi and 12 animals** — and it is the animal column, not the plant or
fungus column, that holds entries.

**Cause, tested rather than assumed:**

- **Trimming: ruled out.** The ledger added 20 entries and holds 20. Nothing was evicted.
- **Naming: ruled out.** Every dead animal id is in `histNames` (`allDeadAnimalsNamed: true`), so the five were seen by a
  record and could have been named.
- **Missing event generation: confirmed.** Only three code paths remove an animal: `sim.js:3777` (starvation, writes the
  entry), `3905` (split displacement, silent) and `3939` (designAt, silent). With trimming excluded, the five must be
  displacement.

**Which deaths can be matched to ids:** the 7 entries, all animal, all by id. **Which cannot:** the five — they died
before the 40-record window, so even their year is not recoverable; only their existence is (a name, no entry, not
alive).

**Can future animal deaths be recorded reliably?** Yes, if all three removal sites route through one helper — that is a
design requirement, not a current property. Today **2 of the 3** animal paths write nothing, and **3 of 3** plant paths
and **3 of 3** fungus paths write nothing.

**The test that will establish exactly-once:** `t_hist_exactly_once` — one stamp, one entry, same event id, at the moment
of each event, over a run long enough to hit every removal path, with a static check that the splice sites are only in
the helper.

## 5. Connectivity, and the two neighbourhoods

The simulation has **two** adjacency rules, and they do different jobs:

| Process | Code | Neighbourhood | Effect |
| --- | --- | --- | --- |
| plant growth / spread | `sim.js:2034` | **4** (`E + W + N + S`) / 4 | creates and extends `cover` |
| animal growth / spread | `3676` | **4** | creates and extends `cover` |
| fungus growth / spread | `4074` | **4** | creates and extends `cover` |
| territory radius | `3066` | **disc**, `Math.hypot(di,dj) ≤ r` | includes diagonals |
| animal food gathering | `3349` | **disc**, `di² + dj² ≤ r²` | includes diagonals |
| tides / coast | `4837` | **3 × 3 box** | includes diagonals |
| downhill flow | `4928` | **3 × 3 box** | includes diagonals |

So diagonal contact **is** treated as connected — by the *queries* (territory, food, tide, flow), which read a
neighbourhood; and it is **not** treated as connected by the *process that creates the range*, which is what a range's
continuity means. The historical display follows the growth rule: **4-connected**, because a shape is the thing growth
built, not a thing the food calculation looked at.

The lens says which rule it uses, and the checkerboard shows why it must: one map, 5,184 cells, **1 patch or 5,184**
depending on a definition that no player can see.

## 6. The packed representation, validated

Real records: the fixture run 40 years, every lineage's shape computed from live `cover` at each record.

| Check | Result |
| --- | --- |
| rows / raw size | **897 rows, 17,043 B** (19 B a row) |
| **round-trip through `Saves.toTree`/`fromTree`** | **240 of 240 arrays identical, 8,970 values compared, 0 differences** |
| malformed: unknown `$ta` | **refused** — "an unknown kind of number list" |
| malformed: truncated base64 | **accepted** — a defect, see below |
| out-of-range values (cells, share, lat, spread, negatives) | **0** |
| `patches` saturating | not reached by this world (max 38); **checkerboard: 5,184 → stored 255** |
| gzip delta, packed, three runs | **8,341 B / 8,588 B / 9,941 B** |
| gzip delta, Float32, **same** records | **13,461 B** (same run as the 9,941 B) |
| save/load | entry present after decode; every array byte-identical |

**Representable ranges, from the declared types:** `cells` 0–65,535 (world max 1,438 of 10,368); `shareBp` 0–10,000 (max
503); `cos`/`sin` ±10,000 (±9,998); `lat`/`latMin`/`latMax` ±9,000 (max 5,375, min −4,375); `lonSpread` 0–3,600 (max
1,091); `patches` 0–255 with 255 meaning "255 or more".

**The defect.** A base64 payload shortened to 6 characters decodes to 4 bytes, and `saves.js` only rejects a length that
is not a multiple of the element size — so an **even-length truncation is accepted** and produces a silently short
typed array. A corrupt ring would load with fewer rows than the record has. **Required specification change:** the v3 migration adds `checkGame` validation that every `histShape` array's length
equals `hist.length` — a count the payload cannot influence — because the codec cannot catch this class of damage.
The rule, the nine tests and the corrected `never recorded` condition are in
`UI-001-P2-ADDENDUM-DATA-INTEGRITY.md`.

**On the three gzip figures:** the world differs between runs (897–939 rows of a stochastic simulation), so the delta
varies by roughly ±10%. The honest statement is **8.3–9.9 KB**, and the ratio to Float32 on identical records (**1.35×**)
is the stable number.

## 7. Commands and files

```
# calibration across fixtures + synthetic cases
NODE_PATH=<deps> node tests/cal/calib2.js

# ledger, allocator, real ring (earlier pass)
NODE_PATH=<deps> node tests/cal/validate.js ancient.s2w.txt

# tombstones, ids, death sources, packed representation, malformed records
NODE_PATH=<deps> node tests/cal/final_validate.js ancient.s2w.txt

# saturation at the checkerboard (standalone, no 40-year run)
node -e '...'   # see DEV-021 for the exact body
```

Diagnostics are untracked by policy (`tests/cal/`). The commands are reproducible from the repository at this commit.

## 8. Failures and what remains unresolved

1. **Truncated payloads are accepted** by the codec (§6). Design problem, not a display problem: it requires `checkGame`
   length validation before the save version is bumped.
2. **My first saturation test was wrong** — cells every other index created vertical strands, so it measured 72 patches
   and not 255. Corrected with a checkerboard (5,184 → 255).
3. **My first death-counter reading was wrong** — plants read 11 because my own diagnostic kill had already incremented
   it. Corrected by reading the counters before anything in the script removes a lineage: 10 / 11 / 12 = 33.
4. **Five deaths remain undatable**, and only implementation can prove that no player-reachable path still removes a
   lineage silently.
5. **One world** for the ring measurement, three runs of it. The ordering against Float32 is stable; the absolute number
   is a range.

## 9. Decisions still requiring director approval

1. **`OCC = 0.001`** — nine worlds, 0.44–3.19% of cells, ≤1 lineage moved; sparse worlds are the worst case.
2. **4-connected patches** — matches the rule that builds a range (growth), not the rule that queries one (territory,
   food); the checkerboard shows the difference at its extreme.
3. **Packed 19-byte rows** — 8,341–9,941 B gzipped on real records, 1.35× smaller than Float32 on identical data.
4. **`unknown` as a first-class state**, names capped by refusal; worst case 20,304 B raw / +1,463 B gzipped.
5. **Animal history: population only.**
6. **Tombstone cap 256** — overflow semantics now demonstrated; confirm the number.
7. **`checkGame` must validate ring lengths before the version bump** — this is new, and it should be a condition of
   authorisation rather than a detail.
8. **Implementation authorisation** — not requested.
