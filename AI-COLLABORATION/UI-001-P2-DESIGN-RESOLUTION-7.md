# UI-001-P2 — design resolution, seventh pass: no eviction-event counter exists

Answers `AUD-035`, follow-up to `ae4c4d7`. Investigation and **specification correction** only: nothing implemented,
`SAVE_VERSION` is `2`, no save-format or code change.

The narrow question was whether `len + tombDropped ≤ eviction events` can replace the false equality in the live
specification. **It cannot, and the reason is decisive: the counter does not exist.** The bound is withdrawn, and the live
specification is corrected to stop asserting a counter reconciliation at all.

---

## 1. The five quantities, defined once

| Quantity | Definition | Where it lives |
| --- | --- | --- |
| **Eviction event** | a record leaves the shape archive (`why = 2`) or the chain archive (`why = 1`), and a tombstone is written | nowhere — no counter |
| **Admission** | a tombstone is written for an id **not currently in the ring** | `len` growth; not persisted as a count |
| **Replacement** | a tombstone is written for an id **already in the ring**; `why` upgrades, entry moves to newest | not counted |
| **Ring drop** | an entry is removed to make room for an admission | `tombDropped` (saturating) |
| **Length** | entries currently in the ring | `len` |

---

## 2. Counter audit: the right-hand side does not exist

**Searched the whole tree.** `deathsEvicted` and `deathsRecorded` appear in exactly one place:

```
tests/cal/final_validate.js:268   dropped: 0, droppedProtected: 0, deathsTotal: 0, deathsRecorded: 0, deathsRetained: 0,
                                  deathsEvicted: 0, tombDropped: 0
```

That is my own diagnostic harness building a worst-case block to size it. **There is no increment site in `sim.js`, none in
`saves.js`, and no persisted field.** `deathsEvicted` is a name in a proposal, not a number in a save.

What the game does persist, verified:

| Counter | Incremented at | Persisted? |
| --- | --- | --- |
| `aExtinct` | `sim.js:3778` (extinction pass), `3906`, `3940` (crowded out by a split or a design) | yes — `snapshot()` copies every non-function field (`sim.js:2905–2909`) |
| `fExtinct` | `sim.js:4144`, `4249` | yes |
| `extinct` | the plant extinction loop | yes |

These count **lineages lost**, and two of the three animal sites (`3906`, `3940`) are crowd-outs that write **no ledger
entry** — so the counters are a superset of recorded deaths, which is the right direction for a bound. They are still not
eviction events.

### Why no existing counter can stand in

An eviction event requires a record insertion that overflows an archive. Records are written on death — **and shape rows are
written for living lineages too**. `AUD-030` §1 asked whether a shape-only eviction can produce a tombstone for a lineage
that is still alive; the proposal never answers it. If it can, then:

- tombstones can name **living** ids, so `len` is **not** bounded by lineages lost;
- admissions can exceed deaths, so no bound on `len` follows from any death counter;
- and the `why = 2` pathway exists precisely to record "a shape was evicted", which is not a death event at all.

Two paths are therefore closed, and both are closed by the same missing fact. Inventing a counter, or assuming the shape
pathway only touches the dead, would be manufacturing the premise the proof needs.

---

## 3. Verdict

**Withdrawn:** `len + tombDropped ≤ eviction events`. It is not provable from persisted data, and no persisted field counts
its right-hand side.

**Withdrawn earlier and still withdrawn:** `tomb.length + tombDropped === deathsEvicted`.

**What survives, and is enough:** structural checks a decoder can evaluate from a single save, and monotonicity checks that
need only a predecessor.

| Check | Layer | Basis |
| --- | --- | --- |
| `len ≤ 256` | single save | capacity |
| active ids unique | single save | one entry per id |
| `why ∈ {1, 2}` | single save | encoding |
| every slot at or beyond `len` is zero | single save | dense ring, ids start at 1 |
| arrays are exactly 256 long | single save | packed shape |
| `tombDropped ≤ 65,535`, saturation absorbing | single save | latch |
| `tombDropped` never decreases unless saturated | predecessor | drops are permanent |
| `len` never decreases | predecessor | entries leave only to be replaced by an admission |

`len + tombDropped` remains a **lower bound on admissions** below saturation and a looser lower bound above it — a property
of the algorithm, useful in tests, and worth nothing to a decoder with no admissions count to compare against.

---

## 4. Correction to the live specification

`UI-001-P2-SPEC-FINAL.md` asserted the false equality in two test descriptions (lines 56 and 61). Both are corrected here,
under `AUD-035` §4's authorisation, to assert **structural state** instead of a counter reconciliation, with the reason
recorded so the equality is not reintroduced:

- `tomb.length + tombDropped === deathsEvicted` → **`tomb.length ≤ 256`, ids unique, `why ∈ {1,2}`, zeroed tail, and
  `tomb.length + tombDropped` reconciles with the harness's own admission count** (a test-side identity).
- A note is added defining the five quantities of §1 and stating plainly that **no persisted counter counts eviction
  events**, so no single-save counter bound is asserted.

No new field, no format change, no version bump.

---

## 5. Transition test (isolated, test-side)

`tests/cal/admit035.py` drives the five transitions — admission, replacement, drop, re-admission after a drop, saturation —
and checks the two identities that remain ours to check:

| Property | Assertion |
| --- | --- |
| conservation | `L = A − D` |
| pre-saturation | `L + T = A` |
| post-saturation | `L + T < A`, deficit `D − T` |
| structural | `L ≤ 256`; active ids unique; `T ≤ 65,535` and absorbing |
| the withdrawn one | **nothing** is asserted about `len` versus any death counter |

The last row is the point: the harness proves what it is entitled to prove and refuses the one thing it cannot.

---

## 6. Status, boundaries and what this closes

**No implementation, no save-format change, no version bump, no simulation, RNG, identity or lens change.** One live
document (`UI-001-P2-SPEC-FINAL.md`) is corrected, and only in the two test descriptions that asserted the false equality.

**A distinction worth recording for the audit:** the `t_hist_*` cases named across resolutions 1–7 are **requirements, not
results**. Nothing in this series has run a tombstone ring inside the game, because the ring is unimplemented. What exists
is source verification, closed-form arithmetic, isolated accounting simulations, and one measurement of the death stream —
the last of which is itself in question (§1 of resolution 6).

**Uncertainties that block only the capacity decision, not the structure:**

1. The death-rate table is unreliable (`frozen`: 0.1393/yr recorded, 0 deaths in 150 forward years). Capacity 256 stays
   **provisional** until the death stream is re-measured.
2. Whether a shape-only eviction can tombstone a **living** lineage is unanswered, and it is what would make any
   len-versus-deaths bound provable.
3. `warorn`'s 41 rows remain unexplained; the compressed-cost figures are one fixture; the shape lifecycle is specified
   rather than observed.
