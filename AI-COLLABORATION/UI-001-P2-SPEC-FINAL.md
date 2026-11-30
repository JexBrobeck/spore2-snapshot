# UI-001-P2 — the authoritative specification

**This file is the single implementation specification.** The decision package
(`UI-001-P2-DECISION-PACKAGE.md`) and resolutions 1–7 are the *historical record of how each rule was reached*; where they
disagree with this file, **this file wins**, and the discrepancy is a defect to be corrected here rather than there.

**Status.** Design closed for Q1–Q5 (death-record tombstones, `u32` cells, capacity 256 provisional, global `n` with
`NO_SHAPE`, 41-row compatibility). **Implementation status.** Q6 authorises the **death archive** (§1–§3 and the ring checks in §4), and it is
implemented at `cc8d275` and hardened after audit: `sim.js` (`deadArchive`, `tombWrite`, `recordDeath`), `saves.js`
validation, `tests/t_tomb.js`. **`histShape` (§4's columns, §6, §7's window) and the classifier (§8) are NOT
implemented** — they are specification only. `SAVE_VERSION` is still `2`; the archive is an optional field and a
world written before it has none.

---

## 1. What a tombstone means

A tombstone records exactly one thing: **a lineage's death record was discarded from the retained archive.**

| Event | Tombstone? | Why |
| --- | --- | --- |
| a **chain** entry is evicted (cap 256) | **yes** | the discarded entry *is* a death record |
| a **shape** entry is evicted (cap 64) | **no** | a shape is not a death, and shape rows are written for living lineages every recorded year (`recordYear`, `sim.js:1712–1723`) |
| a row falls outside the `hist` window | **no** | coverage is a property of the window (§6), not of a lineage |

The chain archive holds death records only: an entry carries `id, kind, name, parent, parentName, born, died`
(`UI-001-P2-DATA-PROPOSAL.md` §393), and protection is computed from parent chains of dead lineages. **This is a design
assertion, verified against the proposal text, not against code** — the archive does not exist yet, and `t_hist_chain_only`
is the test that must prove the eviction path discards nothing else before implementation is accepted.

Three states were previously conflated and are now separate: **history lost** (a shape row aged out — says nothing about
fate), **lineage dead** (a chain entry exists), **death record lost** (a tombstone exists).

**`why`.** Under this design there is one tombstone cause, so `why` is **constant `1`**. The field is retained only so the
schema does not change shape twice; it is redundant, its retirement (`why` removed, 5 B → 4 B a row) is a **separate storage
simplification** for a later decision, and it is not part of this specification. **A save carrying `why = 2` is invalid.**

---

## 2. Ring operations and invariants

`tomb` is a **dense array**: `id` (`Uint32Array(256)`), `why` (`Uint8Array(256)`), and **`len`** (`u16`, `0 … 256`), the number
of active entries. `len` is the only field that says how many entries are live, and **every document uses that name**;
no array length, inferred count or `count`/`length` synonym may stand in for it. Entries are ordered oldest
→ newest by physical position. There is no sequence counter: position *is* recency, and a counter that nothing reads is
weight this format does not carry.

| Operation | Rule |
| --- | --- |
| **admission** | an id **not currently in the ring** is appended; it is the only thing that can drop an entry |
| **replacement** | an id **already in the ring** is removed from its slot (shift left) and appended at the newest position; `why` stays `1`; this is **not** an admission and **drops nothing** |
| **drop** | an admission at capacity discards slot 0 and increments `tombDropped` |
| **saturation** | `tombDropped` **latches at 65,535** and never wraps; `namesDropped` likewise |
| ordering | oldest-first means **slot 0**; nothing compares any stored number to choose a victim |

**Order matters:** replacement must be *remove first, then append*. Written the other way round, the append would drop an
unrelated id for an operation that must drop nothing.

Retained invariants, and what can check them:

| # | Invariant | Checkable |
| --- | --- | --- |
| R1 | `len ≤ 256` | single save |
| R2 | active ids unique, each ≥ 1 (id 0 is never allocated: `_spId` starts at 0, every allocation is `++_spId`) | single save |
| R3 | `why === 1` | single save |
| R4 | every slot at or beyond `len` is zero | single save |
| R5 | both arrays are exactly 256 long | single save |
| R6 | `tombDropped`, `namesDropped` ∈ `0 … 65,535`, saturation absorbing | single save |
| R7 | `tombDropped` never decreases unless saturated; `len` never decreases | predecessor |
| R8 | `L = A − D`; `L + T = A` while unsaturated; `L + T < A` after | **test-side only** |

R8 constrains the *algorithm*. It is **not** save validation: no `A` is persisted, and no counter in the save counts
admissions or eviction events. The earlier equation `tomb.length + tombDropped === deathsEvicted` is **withdrawn** —
`deathsEvicted` was never a field in the game, only in a diagnostic harness — and so is the per-frame `len` change bound,
which failed on mechanics, on time between saves, and on verifiability.

---

## 3. The canonical block

```
histShape = { v: 1, firstYear: <year>, firstGeo: <geoYears>, n: <approved>, cols: { '<kind><id>': { <10 fields> } } }
deadLines = { chain: [...], shape: [...], tomb: { id: Uint32Array(256), why: Uint8Array(256), len: <u16, 0 … 256> },
              dropped, droppedProtected, deathsTotal, deathsRecorded, deathsRetained, tombDropped }
```

Changed from the earlier sketch: `len` **added** (the dense ring needs its active count, named `len` everywhere); `seq`
**removed** (no consumer); `deathsEvicted` **removed** (no counter, no bound relies on it); `why` retained at value `1`;
`tombDropped` latches.

The ten shape fields per row are `cells, shareBp, habCells, cos, sin, lat, latMin, latMax, lonSpread, patches`, packed as
`u32, u16, u16, i16, i16, i16, i16, i16, u16, u8` = **21 B a row**.

**`cells` is `u32` with `0xFFFFFFFF` = `NO_SHAPE`.** A `u16` cannot represent a legal map: `saves.js:187` accepts
`W ≤ 1024, H ≤ 512`, i.e. **524,288** tiles, and a legal 255 × 257 map has exactly 65,535 — equal to an all-ones `u16`
sentinel. `cells = 0` stays a **valid** reading: *recorded, nothing occupied*. Validation: `cells ≤ N` for the world's own
tile count.

---

## 4. Validation at load

Fatal, in this order:

- `histShape` present but `hist` absent → refused; both absent → normalised to "never simulated".
- `hist` is an array of objects; every row has an integer finite `y` and finite `geo`; `y` strictly increases; last `y`
  ≤ the planet's year; **`hist.length ≤ 41`**; consecutive `y` gaps ≤ 30 (the pace ceiling, `sim.js:3501`).
- `n ≤ hist.length`; every column has exactly `n` entries with all ten fields, each of its declared type; `cells` a `u32`
  with `0xFFFFFFFF` or a value `≤ N`; `shareBp ≤ 10,000`.
- `firstYear` an integer no later than the planet's year; `firstGeo` an integer in `0 … geoYears`; neither ever null.
- Ring row *i* is `hist[hist.length − n + i]`.
- `tomb`: `len` present, an integer in `0 … 256`, equal to the number of non-zero ids and to the index of the first
  zero slot; then R1–R6 above. A save violating any is refused rather than repaired.

**The 41-row policy.** Accept `hist.length ≤ 41`, refuse above **with the length named**, **never trim**. 41 is an
**observed compatibility ceiling**, not a format maximum: one fixture (`wartorn`) carries 41 rows, written by a build at or
before 107 that the tree cannot identify (its only commit is the baseline zip). The error message and the code comment must
say "observed compatibility ceiling". No other save in the repository exceeds 40.

**Empty history.** Only state: `hist` empty, `firstYear = P.year`, `firstGeo = P.geoYears || 0`, `cols` empty. An empty
`cols` with a non-empty `hist` is valid — years with no lineages (`frozen`). No year is invented and no row fabricated.

**What may be edited.** Live specifications are corrected in place; **dated `AUD-NNN`/`DEV-NNN` entries are never
rewritten**. A later entry names what it supersedes.

---

## 5. Storage, measured

| Item | Value | Grade |
| --- | --- | --- |
| packed row | **21 B** (`u32` cells, 10 fields) | design |
| `u32` cells, whole `realms` save | **+500 B gzipped = 0.030%** of 1,670,219 B | **measured** (`seq032.js`) |
| ring block alone, `u16` → `u32` | 9,549 → 10,053 B (+504) | **measured** |
| `seq` removal, tombstone block | −469 B gzipped | **measured** |
| tombstone ring at cap | 256 × 5 B + 2 B `len` = **1,282 B** raw | design |
| shape ring at 40 rows × 26 lineages | 960 rows × 21 B = 20,160 B raw | design |

The earlier "+2,800 B / 0.19%" figures were **raw-size arithmetic on a hypothetical 1,400-row world** and are not compressed
measurements; the compressed figure above is the one to quote. Compressed cost is not bounded by raw cost — a payload change
alters the match structure — so only measurements, per fixture, are quoted.

---

## 6. Shape-history window semantics

`n` is **global to the planet**: one arrival count for the ring, every column exactly `n` long. It is not per lineage, and
no document may describe it as such.

| Situation | Representation | Reads as |
| --- | --- | --- |
| lineage born after the ring began | `cells = NO_SHAPE` in the earlier rows, other nine fields `0` | not yet existing |
| existed, nothing occupied at that record | `cells = 0` | a zero-width band |
| recorded occupancy | `cells = k` | the band |

**Existence is decided by `hist` membership** (`hist[i].pl`, `.f`, `.a`), which `recordYear` writes for every living lineage
(`sim.js:1713–1719`) — never by a shape field. History that has aged out is a **window** property: `n` and `firstYear` say
which years the ring holds, for every lineage at once, and no per-lineage tombstone is written for it (§1).

---

## 7. Capacity 256 — provisional

Chain cap 256, so admissions begin at the 257th death; with one tombstone per admission the ring is full at 512 deaths and
the **first overwrite is at 513**.

Forward mortality, from the game's own counters (`frame034b.js`), **exact periods**:

| Fixture | Period | Deaths | Rate/yr | Years to 513 deaths |
| --- | --- | --- | --- | --- |
| `mature` | 120 yr | 11 | 0.0917 | 5,594 |
| `wartorn` | 120 yr | 11 | 0.0917 | 5,594 |
| `realms` | 120 yr | 8 | 0.0667 | 7,691 |
| `ancient` | 120 yr | 9 | 0.0750 | 6,840 |
| `living` | 120 yr **and** 150 yr | 9 / 15 | 0.0750 / 0.1000 | 6,840 / **5,130** |
| `frozen` | 150 yr | **0** | 0.0000 | never |

The design figure takes the fastest measured rate: **~5,130 years** to the first overwrite. **256 is provisionally justified
by measured forward mortality and bounded storage cost; long-term retention remains an extrapolation, not a demonstrated
lifespan.** 128 would overflow at 385 deaths (~4,200 years at 0.0917) for 896 B saved — too close.

The recorded-history rates used in resolutions 3–6 are **withdrawn**: `mature` and `wartorn` die about twice as fast as
that table claimed, and `frozen` records 0.1393 a year while producing no death in 150 forward years.

---

## 8. Classification and wording

One state, two evidence-derived sentences, plus the name-only evidence row:

| State | Test | Rendering |
| --- | --- | --- |
| `held` | chain entry with a shape | name, dates, last range |
| `chain only` | chain entry, no shape | name, dates, "its last range was not kept" |
| `evicted` | in `tomb` | name, "its record is lost — what became of it is no longer known" |
| `unknown` (named) | in `histNames` or `nameLost`, in no other collection | name, "there was a record; what became of it is no longer known" |
| `unknown` (evidence lost) | absent everywhere, `namesDropped > 0` or `tombDropped > 0` | "there is no surviving evidence of whether it was ever recorded" |
| `never recorded` | absent everywhere and **both** loss counters `0` | "never recorded" |

`nameLost` is **evidence of existence**: an id reaches it only because a record tried to name it. Precedence is by strength
of evidence: a retained record beats an eviction record beats a name beats absence. *Evicted* is used only when the
tombstone says so; *never recorded* only when absence is itself evidence; everything else is `unknown`, and a global count
is never used to explain an individual.

Name caps: `histNames` 1,024 keys, `nameLost` 512 ids, `namesDropped` latching. Names are never deleted — deletion would
manufacture a false `never recorded`.

---

## 9. Lens rules carried forward

- **Occupancy threshold 0.001**; **4-connected** patches — the model averages the four orthogonal neighbours
  (`sim.js:2034`, `3676`, `4074`), so the lens uses the model's own definition. Measured: 0.001 removes 0.44–3.19% of
  occupied cells across nine worlds; 0.01 would fragment (36 → 77 patches on one world).
- **Animals are population, not range**: no map series, no "where", a separately headed panel, and never merged into a
  single "lineages recorded" count.
- **Event identity is the lineage's own id**; mass removals keep one event each, sharing a `group`.

---

## 10. Tests: required, not passed

No tombstone ring exists, so **no `t_hist_*` test has run against the game.** These are acceptance requirements:

| Test | Proves |
| --- | --- |
| `t_hist_chain_only` | the chain archive evicts death records and nothing else (§1) |
| `t_hist_states`, `t_hist_evict` | the six states, caps forced to 1 and 2 |
| `t_hist_tomb_move_no_counter` | replacement moves to newest; no counter exists |
| `t_hist_tomb_state_machine` | admission → replacement → fill → admission at capacity → drop-then-re-admit |
| `t_hist_admit_*` (seven) | `L = A − D`, `L + T = A`, `L + T < A`, deficit `D − T` — test-side only |
| `t_hist_dropped_saturates` | both counters latch and keep the weaker sentence |
| `t_hist_tail_zeroed`, `t_hist_ids_start_at_one` | zero padding, id 0 refused |
| `t_hist_cells_boundary`, `t_hist_cells_sentinel` | 65,534 / 65,535 / 65,536 / max map; `NO_SHAPE` vs `0` vs real |
| `t_hist_born_late`, `_near_wrap`, `_two_births`, `t_hist_empty_vs_absent` | late births, window alignment |
| `t_hist_voice_matrix`, `t_hist_namelost_voice`, `_aged` | overlaps and the exact sentences |
| `t_hist_41_rows`, `t_hist_42_rows` | accept 41, refuse 42 with the length named, never trim |
| `t_hist_schema`, `t_hist_schema_names` | 21 B a row, round-trip byte-identical, no stale names |
| `t_hist_event_id`, `t_hist_animal_label`, `t_hist_calib` | identity, animal panel, calibration agreement |

**What has actually run, against the implementation (`tests/t_tomb.js`, registered in `tests/run.js`): 43 checks, all
passing.** Admission, replacement (moves to newest, tail cleared), eviction at capacity dropping slot 0, the 65,535 latch,
36 shape evictions writing no tombstone, a chain over its cap writing exactly one tombstone per evicted entry, a full
256-ring passing load validation where `len = 256` has no zero slot, and five refusals: `why = 2`, a non-zero slot past
`len`, a duplicate id, id 0, and `len = 257`. Also passing: save → load → save byte-identical with the archive present, a
v2 world with no archive loading, and 60 years of `realms` recording each lost lineage exactly once
(1 death, `deathsRecorded` 1). A **present** archive must be complete: an empty object, a missing tombstone block, a
missing counter, a chain that is not a list, a chain of 257, a shape list of 65, a record that died before it was born, a
record naming no lineage, two records for one id, a record dated after the world, and a shape past the map are each
refused. Protection holds at any depth: a living lineage's parent chain is evicted last, tested at 200 hops, and an
eviction with protected and unprotected entries present takes the oldest unprotected one. Regression: `t_saves_model` (15), `t_determinism` (5), `t_shape` (13), `t_lineage` (19) all
green.

**Not run, because the code does not exist:** everything in `histShape` (`n`, `cells`, `NO_SHAPE`, the 41-row policy is
validated nowhere), and the classifier/sentences of §8 — the lens is not implemented, so no rendering assertion has been
exercised.

---

## 11. Boundaries and what remains before implementation

**Done under Q6:** the death archive, its ring and its load validation. **Not done, and not authorised by this
relay:** `histShape`, the classifier, any save-format or `SAVE_VERSION` change, and any change to simulation, RNG,
lineage identity or lens rendering.

Readiness, after the authorised implementation of the death archive:

1. **Q1–Q5 approved; Q6 granted** for the archive only (§1–§3, §4's ring checks).
2. **Done: `UI-001-P2-DATA-PROPOSAL.md` reconciled** — `seq` and `deathsEvicted` gone, `why = 1` only, `u32` cells, the
   archive recorded as a version-2 optional field, `histShape` still a separate unimplemented proposal.
3. **Done: the chain path carries death records only** by construction (`recordDeath` is the sole writer), and
   `tests/t_tomb.js` asserts a shape eviction writes no tombstone and a chain eviction writes exactly one.
4. **Open: `histShape`** — `n`, `u32` cells, `NO_SHAPE`, 41-row validation: specified, **not implemented**, and needing its
   own version decision.
5. **Open: the classifier and its sentences** (§8) — the lens does not exist in code, so no rendering test has run.

**Known unmeasured:** long-term retention (extrapolated from ≤ 150-year samples); large-map behaviour (legal, absent from
every fixture); `wartorn`'s 41-row provenance; four of eleven animal deaths unexplained in the sampled world.
