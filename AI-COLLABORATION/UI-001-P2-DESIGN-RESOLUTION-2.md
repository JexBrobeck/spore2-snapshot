# UI-001-P2 — design resolution, second pass: the eviction pathways, shared `n`, `nameLost`, and 41 rows

Answers `AUD-030`, follow-up to `6f37363`. Investigation and recommendation only: nothing is implemented, `SAVE_VERSION` is
`2`, and the live specification is unchanged. Every value is labelled **measured**, **verified**, **closed-form** (derived
from the specified policy plus measured inputs) or **inferred**.

This pass corrects one of my own numbers by a factor of nearly two, and finds a new defect in the packed row.

---

## 1. Tombstone capacity: the shape path dominates, and my 7,100-year figure was wrong

### Why the earlier number was wrong

`DEV-029` computed the horizon from deaths and the **256-chain** cap, and treated the 64-shape cap as a footnote. But the
specification evicts shapes **first** (`UI-001-P2-DATA-PROPOSAL.md` §13.1: "shapes are evicted before chains"), and every
shape eviction writes a `why = 2` tombstone even though the chain entry survives. The shape ring therefore starts evicting
after **64** deaths, not 256 — and one eviction happens per death thereafter. That is the pathway I acknowledged and then
left out of the arithmetic.

### Lifecycle, verified against the proposal text

| Moment | Event | Tombstone? |
| --- | --- | --- |
| death | chain entry added; shape snapshot added | none |
| shape ring full (64) | oldest shape evicted, **chain kept** | **yes**, `why = 2` |
| chain ring full (256) | oldest unprotected chain evicted | **yes**, `why = 1` |
| shape already evicted, chain later evicted | second tombstone for the same id | **collapses** under the replace rule below |

### Whether the counts can be measured yet

**They cannot be measured.** The archive does not exist: no code inserts shapes or chains, and no run can evict what is not
stored. What *is* measured is the input stream — death counts and world ages from the shipped fixtures:

| Fixture | Year | Deaths | Deaths/yr | Deaths to 64 | Deaths to 256 |
| --- | --- | --- | --- | --- | --- |
| frozen | 122 | 17 | 0.1393 | 460 yr | 1,837 yr |
| living | 302 | 24 | 0.0795 | 805 | 3,221 |
| ancient | 443 | 33 | 0.0745 | 859 | 3,437 |
| realms | 1,542 | 111 | 0.0720 | 889 | 3,556 |
| mature | 148 | 7 | 0.0473 | 1,353 | 5,413 |
| wartorn | 446 | 17 | 0.0381 | 1,680 | 6,716 |
| settled | 45 | 1 | 0.0222 | 2,883 | 11,520 |
| hothouse | 122 | 1 | 0.0082 | 7,805 | 31,232 |

Everything below is **closed-form** from these rates and the specified policy, not a replay.

### The corrected arithmetic, with the replace rule

Under the proposal as written, one lineage can produce **two** tombstones (shape, then chain). That is a defect of its own:
classification would have to choose between two entries for one id, and the ring's slots would no longer correspond to
lineages. **Recommended invariant: at most one tombstone per id — insert-or-replace**, with `why` upgraded to the stronger
reason (`1` beats `2`) and `seq` refreshed. Then:

- shapes fill at **64 deaths**; from then on each death evicts one shape and stamps/replaces one tombstone;
- a later chain eviction of the same id **replaces** its tombstone rather than adding one;
- so the number of distinct tombstones after `D` deaths is `max(0, D − 64)`; the ring overflows when `D ≥ 320`.

| Fixture | Deaths for 320 (overflow) | Years |
| --- | --- | --- |
| frozen | 320 | **2,297** |
| living | 320 | 4,026 |
| ancient | 320 | 4,295 |
| realms | 320 | 4,444 |
| mature | 320 | 6,766 |
| wartorn | 320 | 8,399 |
| settled | 320 | 14,414 |
| hothouse | 320 | 39,024 |

**Corrected horizon: about 4,300 years in the deepest world (realms, 1,542 years), not 7,100.** Without the replace rule
the figure is slightly worse (~3,900 years), because both pathways add entries.

### Recommendation: keep 256, on the corrected number

The margin over `realms` is ~2.9× and over the fastest world (`frozen`, 2,297 years) ~1.5×. A **128**-entry ring would
overflow at `D = 192`, i.e. ~2,600 years in `realms` and ~1,380 in `frozen` — inside the plausible range of a long session —
and would save only 896 B (0.06% of the save). **64** overflows at `D = 128`: ~1,780 years, reachable. So 256 is the smallest
cap that stays clear of every world for more than twice its age; the earlier justification was right, the number behind it
was not.

### The sequence field, stated exactly

- `seq` is an **eviction-event counter**, not a lineage id and not an ordering key. It exists to make an eviction
  identifiable in diagnostics.
- Two tombstones for one id **cannot coexist** under the replace rule; that is what makes the active 256 entries
  unambiguous.
- **Ordering is positional**: the ring is a circular buffer, and oldest-first removal uses the write index. `seq` is
  `Uint16` and wraps at 65,536 evictions (~200,000+ years at measured rates); a numeric comparison across the wrap would
  invert oldest and newest, so the specification forbids comparing `seq` for order.
- Invariant: `tomb.length + tombDropped === distinct ids ever evicted`, and `seq` values within one ring generation are
  strictly increasing.

### Strongest alternative, and the condition that changes my mind

**128 entries** — halves the storage of the ring (896 B saved) and still clears every fixture, but its horizon falls inside a
long session. Rejected on margin, not on cost. **Change my mind if** a world sustains more than ~0.2 deaths a year, or if
play sessions are expected past ~2,000 simulated years, either of which would make even 256 tight.

---

## 2. Shared `n` versus per-lineage history — the schema is global; the absence is per row

### The contradiction, and which side is right

`DEV-029` §1.5 said two lineages "may legitimately have different `n` values". That was wrong: `n` is one shared field on
`histShape`. **`n` is the ring's row count, global to the planet** — the number of records the ring holds, identical for
every column. A lineage born later does not shorten its column; it has **no shape** in the earlier rows, which must be
represented, not omitted.

### The representation: a sentinel in `cells`

Every column is exactly `n` long. A row with no shape for that lineage carries `cells = NO_SHAPE` (all ones), with the other
nine fields zero. `0` remains a **valid** reading: a lineage recorded at that moment with no occupied cell (it died exactly
at the record). The two are different facts and must not share a value.

**`hist` membership is the authority for existence.** `recordYear` writes `pl[id]`, `f[id]` or `a[id]` for every living
lineage at that record (`sim.js:1713–1719`), so for row *i*:

| `hist[i]` map | column value | Meaning | Lens |
| --- | --- | --- | --- |
| id absent | `NO_SHAPE` | **did not exist yet** | no band before its birth |
| id present | `NO_SHAPE` | **existed, no shape recorded** (recorded between records, or a write that failed the guard) | "no shape for this year" |
| id present | `cells = 0` | **existed, recorded empty** | a zero-width band |
| id present | `cells > 0` | **existed with a range** | the band |

Suffix alignment is unchanged: row *i* is `hist[hist.length − n + i]`, and it holds through migration (`n = 0`) and through
wraparound (`n = 40`, the suffix slides). A lineage born before the retained window simply has real values in every row.

### A new defect this exposed: `cells` cannot hold every legal map

**Verified.** `saves.js:187` accepts maps up to **1024 × 512 = 524,288** tiles. `cells` is declared `u16`, whose maximum is
65,535. Every current fixture is 144 × 72 = 10,368 and fits, but a legal large world would **saturate `cells` silently** —
the exact failure mode the packed representation was meant to avoid. This is independent of `n` and needs its own decision:
`cells` to `u32` (row grows 19 → 21 B, +7%) or a hard cap on ring-bearing worlds. Reported, not decided.

### Tests

`t_hist_born_late` (a lineage born at row 3 has `NO_SHAPE` in rows 0–2 and real values after), `t_hist_born_near_wrap` (born
as the ring turns over; suffix alignment holds), `t_hist_two_births` (two late lineages, distinct sentinel prefixes),
`t_hist_empty_vs_absent` (`cells = 0` with id present must not render as "did not exist"), and `t_hist_map_too_big`
(a map above 65,535 cells is refused by the ring, not saturated).

---

## 3. `nameLost` completes the classifier — it is evidence of existence

### What `nameLost` is

**Verified in design.** When `histNames` reaches 1,024 keys, a new name is refused; its id goes to `nameLost` (512 ids) and
then to `namesDropped`. An id can only reach `nameLost` **because a record tried to name it**, so membership is proof the
lineage existed at a record — the same evidence `histNames` carries, minus the name. My earlier classifier omitted it, which
would have rendered such an id with the existence-unknown sentence: a false statement in the cautious direction, but still
false.

### The complete table, first match wins

| # | `chain` | `tomb` | `histNames` | `nameLost` | counters | State | Rendering |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | yes, shape | — | — | — | — | `held` | name, dates, last range |
| 2 | yes, no shape | — | — | — | — | `chain only` | name, dates, "last range not kept" |
| 3 | no | yes (`why` 1 or 2) | — | — | — | `evicted` | name, "its record was evicted" |
| 4 | no | no | yes | — | — | `unknown` A | "Its record is lost — what became of it is no longer known." |
| 5 | no | no | no | **yes** | — | `unknown` A | same sentence: a name was refused, not a record lost |
| 6 | no | no | no | no | both 0 | `never recorded` | "Never recorded." |
| 7 | no | no | no | no | either > 0 | `unknown` B | "There is no surviving evidence of whether it was ever recorded." |

Rows 4 and 5 share a state and a sentence but differ in what was lost — a name or a record — and the sentence is honest for
both: a record existed, its fate is unknown. Row 5 does **not** say the name is unknown, because the lens has no name to
show either way.

### Combinations the audit asked about, resolved

| Situation | Result |
| --- | --- |
| `histNames` + a dropped tombstone | row 4: the name is evidence regardless of `tombDropped` |
| `nameLost` + `tomb` | row 3: eviction is stronger than a refused name |
| `histNames` + `tomb` | row 3: the tombstone names the fate |
| `nameLost` + `histNames` | row 4: the name is present, which is the better case |
| ages out of `nameLost` | moves to `namesDropped` → row 7 (B), unless another collection holds it |
| `tombDropped > 0`, id absent everywhere | row 7 (B) — a dropped tombstone could have been this id's |
| `namesDropped = 0`, `tombDropped = 0`, id absent | row 6: absence is proof |

Precedence holds in every combination because the collections are ordered by **strength of evidence**, not by recency: a
retained record beats an eviction record, which beats a name, which beats absence plus clean counters.

### Tests

`t_hist_voice_matrix` — one fixture per row of the table, asserting **state and exact sentence** for all seven;
`t_hist_namelost_voice` — an id in `nameLost` only must render A, never B; `t_hist_namelost_aged` — after it ages out,
`namesDropped = 1` and the same id must render B; `t_hist_overflow_voice` — a tombstone overflowed out of an unnamed id
renders B, one that was named renders A.

---

## 4. The 41-row rule: observed maximum, and a bounded policy

### Provenance, as far as the repository goes

**Measured.** `git log --follow` on the fixture returns exactly one commit — `404ed23`, "Baseline: Spore 2 build 107, as
delivered in spore2-snapshot.zip". The tree contains no history before that, so the writing build cannot be identified
beyond "at or before 107". The trim `H.length > 40` is present **in** that baseline commit, which means the 41-row world was
written by a build whose code says 40: either an earlier build, or a path where the save was taken with a row still
untrimmed.

**Measured:** the largest `hist` among the ten fixtures is **41** (`wartorn`); every other world is ≤ 40. No archived or
generated save in the repository exceeds 41.

### Recommended policy

**Accept `hist.length ≤ 41`; refuse above; never trim.** The bound is evidence-based (the observed maximum) plus one for the
known writer/trim mismatch, and it is a **compatibility constant**, not a format invariant. A save with 42 rows is refused
with a message naming the length, so the failure is loud and a future build can raise the constant with evidence.

Rejected alternatives: accept ≤ 40 and trim `wartorn` (silently repairs shipped data); accept any length (unbounded input,
and the frame cost of a malicious file is unbounded); accept ≤ 41 only for saves whose `v` is 2 (the migrated world is
rewritten to v3, so the exception would evaporate at the moment it is needed).

**Change my mind if** an archived save shows 42 or more: the constant then moves to that measured value, and this document
records why.

---

## 5. Consistency, tests, and what remains uncertain

### Are the four decisions mutually consistent?

Yes, given three amendments adopted here:

1. **One tombstone per id** (insert-or-replace). Without it, §1's arithmetic is wrong and classification is ambiguous.
2. **`NO_SHAPE` sentinel in `cells`**, with `hist` membership as the authority for existence. Without it, §2's shared `n`
   cannot express a late birth.
3. **`hist.length ≤ 41`** as a compatibility constant, not a format invariant.

Two further items are reported but **not** recommended for adoption in this pass, because they need a director decision:
the `cells` width for maps above 65,535 tiles (§2), and any change to the 64-shape cap (not analysed here).

### Revised acceptance tests

| Test | Asserts |
| --- | --- |
| `t_hist_evict_shape_first` | with 64 dead lineages and a 65th death, a `why = 2` tombstone exists and the chain is untouched |
| `t_hist_tomb_one_per_id` | a shape eviction then a chain eviction of one id leaves exactly one tombstone, `why = 1` |
| `t_hist_tomb_positional` | oldest-first removal follows the write index, not `seq`, including across a forced `seq` wrap |
| `t_hist_born_late` / `_near_wrap` / `_two_births` | `NO_SHAPE` prefixes and suffix alignment |
| `t_hist_empty_vs_absent` | `cells = 0` with the id in `hist[i]` renders as recorded-empty, not as not-yet-existing |
| `t_hist_map_too_big` | a map above 65,535 cells is refused, never saturated |
| `t_hist_voice_matrix` | all seven rows of §3, state and exact sentence |
| `t_hist_namelost_voice` / `_aged` | A while in `nameLost`, B after it ages out |
| `t_hist_41_rows` / `t_hist_42_rows` | the `wartorn` fixture loads; 42 rows is refused with its length named |

### What remains uncertain

1. **The eviction counts are closed-form, not measured.** No archive exists; the moment it does, `t_hist_evict_shape_first`
   measures the real rate and this section's arithmetic should be replaced by it.
2. **Whether protection keeps chains alive longer than shapes** in practice — protection is computed from living
   descendants, and no archive exists to test it. The estimate assumes shapes and chains are evicted at the same death rate,
   which protection can only improve (chains last longer, shapes unchanged).
3. **Why `wartorn` has 41 rows** — unknowable from this repository.
4. **Whether `cells` overflow is reachable in play** — no fixture is near 65,535 tiles; the risk is legal-input, not observed.
5. **The 64-shape cap** was not analysed; if shapes were capped at 16, the tombstone ring would fill after 16 deaths and the
   recommendation above would need revision.

**Nothing here authorises implementation.** The specification keeps `n: <proposed>`, the 256 cap as a proposal, and the
earlier `unknown` wording. These are recommendations for the director.
