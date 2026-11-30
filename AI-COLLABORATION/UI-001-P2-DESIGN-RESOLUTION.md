# UI-001-P2 — design resolution: `n`, the tombstone cap, and the two unknowns

Answers `AUD-029`. Investigation and recommendation only: nothing is implemented, `SAVE_VERSION` is `2`, and no simulation,
RNG, identity, rendering or save file was touched. Every number below is labelled **measured**, **verified in code**, or
**inferred**; proposed behaviour is marked as proposed and is never described as existing.

The evidence changed one of my own rules, so it is reported first.

---

## 0. Two findings that amend the current specification

### 0.1 A shipped fixture violates the 40-row cap

**Measured.** `wartorn.s2w.txt` carries **41** history rows, first `y = 42`, last `y = 442`, span 400, all gaps 10. The
writer trims at `sim.js:1723` (`if (H.length > 40) H.splice(0, H.length - 40)`). The other fixtures obey it exactly:
`ancient` 40 rows at 1-year gaps, `realms` 40 rows at 1-year gaps.

So `hist.length ≤ 40` is a **writer convention, not a property of saved data** — one of this project's own worlds already
exceeds it. A fatal rule at 40 would refuse a world the game can produce. The **recommended** rule is: accept
`hist.length ≤ 41`, refuse above that, and never trim (trimming is silent repair, which the spec forbids). The cause is not established; the
likely explanation is a save written by a build with a different cap or a different trim point, which cannot be re-derived
without that build's history.

### 0.2 The current pace cannot reconstruct historical ones

**Measured.** `wartorn`'s rows are **10 years apart** while its current `yearStep()` is **1** (`p.geo` is 0). The pace was
10 when those rows were written and is 1 now. This is direct evidence for what `AUD-026` §3 argued: a validator may not use
the current step to explain an old row. The 30-year ceiling survives it (`10 ≤ 30`), which is why that rule is stated as a
ceiling and not as an equality with `yearStep()`.

---

## 1. `histShape.n` — approve as written, with two amendments

### Recommendation

**Approve `n` as a one-byte count, `0 … 40`, with the invariant below.** It is the smallest representation that is not
ambiguous, and every alternative either costs more or is wrong.

### The exact proposed invariant

```
n is an integer, 0 ≤ n ≤ 40                     (u8; the ring never holds more than 40)
n ≤ hist.length                                  (the ring's rows are a suffix of the record)
every column has exactly n entries                (===, so a trailing value fails as a short one does)
column index i is hist[hist.length − n + i]       (suffix alignment)
hist.length ≤ 41                                  (amended per §0.1; >41 refused, never trimmed)
```

### Why no existing field can supply the count — verified

| Candidate | Why it fails |
| --- | --- |
| `hist.length` | **Measured:** `hist` predates v3 and is carried through migration, so a freshly upgraded world can have 40 pre-migration rows and zero ring rows. Already retired in `DEV-026`. |
| count of `hist` rows with `y ≥ firstYear` | **Verified in code:** the resumed-year case writes the first ring row with `y = firstYear − yearStep()` (`sim.js:1721`, clock advanced at `1747`), so that filter drops exactly one row and shifts every column by one. |
| `histNames` | Names are per lineage, not per record, and are capped — a count of keys is unrelated to rows. |
| a year on each ring row | Works, and is the design an earlier draft mentioned, but costs **40 × 2 B = 80 B** a lineage against **1 B**, to derive a number the writer already knows. |
| recomputing from `firstYear` and the pace | **Measured:** the pace changes (`wartorn`: 10 then 1), so no arithmetic reconstructs the count. |

### Why one byte, and not fewer or more

- 41 values need 6 bits; a byte is the smallest addressable unit and `Uint8Array` is what the ring already uses for `patches`.
- `u16` doubles the cost for no range benefit; a bit-packed 6-bit field would save 1 byte per lineage (35 B in this world)
  at the cost of a reader and writer that can silently disagree — the wrong trade for 35 bytes.
- `n = 0` is **correct and necessary** for a migrated world with inherited history: measured `frozen` has `hist.length = 0`
  and `seafaring`/`young` have 1. Zero is a real state, not an absence sentinel, which is why `n` is a count and not
  `n | 0x80`-style flag encoding.

### Interaction with recording, wrap, save/load and validation

| Moment | `n` behaviour | Evidence |
| --- | --- | --- |
| migration (v2 → v3) | set to `0` | verified: `hist` keeps pre-migration rows; ring empty |
| each record | `n += 1`, capped at 40 | proposed; mirrors `H.push` + splice at `sim.js:1721–1723` |
| wrap | `n` stays 40; the suffix slides | **measured:** `ancient` and `realms` are both full at 40 rows |
| save/load | plain integer, no encoding step | verified: `snapshot()` copies own fields; `saves.js` has no special case |
| validation | `n ≤ hist.length`, columns `=== n`, suffix alignment | proposed |

### Uncovered malformed states, now covered

1. `n` present but `histShape` absent, or the reverse — both refused.
2. `n` non-integer, negative, or > 40 — refused (`Uint8` cannot hold 41+, but a hand-edited JSON tree can, and `fromTree`
   accepts any integer in range).
3. `n = 0` with non-empty columns — refused by the `=== n` rule.
4. `n > 0` with `hist.length = 0` — refused by `n ≤ hist.length`.
5. Two lineages with different `n` — **not** an error: a lineage born after migration has shorter history than the world.
   The lens must therefore treat "no shape for this row" as data, not corruption.

### Strongest alternative, and why it is rejected

**Store the ring rows' years instead of a count** (`years: Uint16Array`). It is self-describing and would survive a change of
pace without a count. Rejected: 80 B a lineage for 40 rows (2.4 KB in this world against 35 B), and it duplicates a clock
`hist` already holds. **Change my mind if** the ring ever needs to keep more rows than `hist` (for example if `hist` is
retired), because then the year array becomes the only clock.

---

## 2. Tombstones at 256 — defensible, and the ceiling is ~7,000 years of play

### Recommendation

**Keep 256.** Not because more history sounds better, but because the measured death rates put overflow two to five times
beyond any world this project has produced, and the cost is 1,792 B — **0.12%** of this world's 1.47 MB gzipped save.

### Measured death rates

Deaths are the pool from which evictions come; a tombstone is created only when a **chain** entry is evicted, which cannot
happen until the 256-chain archive is full. So the time to first eviction is `256 ÷ rate`, and the time to 256 tombstones is
twice that.

| Fixture | Year | Deaths | Deaths/yr | Years to fill 256 chains | Years to then fill 256 tombstones |
| --- | --- | --- | --- | --- | --- |
| frozen | 122 | 17 | 0.1393 | 1,837 | **3,674** |
| living | 302 | 24 | 0.0795 | 3,221 | 6,443 |
| ancient | 443 | 33 | 0.0745 | 3,437 | 6,873 |
| realms | 1,542 | 111 | 0.0720 | 3,556 | **7,113** |
| mature | 148 | 7 | 0.0473 | 5,413 | 10,825 |
| wartorn | 446 | 17 | 0.0381 | 6,716 | 13,432 |
| settled | 45 | 1 | 0.0222 | 11,520 | 23,040 |
| hothouse | 122 | 1 | 0.0082 | 31,232 | 62,464 |

The deepest world here is `realms` at **1,542 years** with 111 deaths; the tombstone ring would not overflow until roughly
**7,100 years**. Overflow is therefore a far-future state that must still be honest, not a state a player will reach.

### Is 256 arbitrary? Partly — and the margin is what buys it

- **64** (matching the shape cap) would also survive every measured world: overflow at roughly 3,400 + 860 ≈ 4,300 years in
  `ancient`. It saves 1,344 B — 0.09% of the save — and loses the ability to name the fate of a lineage that died within the
  last 64 evictions instead of 256.
- **1,024** would overflow at ~14,000 years and cost 7,168 B (0.49%). Nothing in the data justifies it.
- **256** is the size at which a lineage's fate survives longer than any plausible session while costing under 2 KB. The
  round number is a coincidence of the binary ring, and the argument is the horizon, not the roundness.

### The sequence field can wrap — and must not be used for order

**Verified:** `deadLines.tomb.seq` is a `Uint16Array`, so it wraps at 65,536. Measured rates put that at **470,000 to
800,000 years** in the living worlds (table: `65536 ÷ rate`) — unreachable, but a wrap is still a defined state.

**Recommended rule:** `seq` is an **identity**, not an ordering. Order is the ring's position: a circular buffer knows which
entry is oldest without comparing numbers. If any code compares `seq` numerically to find "newest", it inverts at the wrap
and would silently mark the oldest tombstone as newest. The specification must say: *ordering is positional; `seq` is
monotone only within a ring generation and is never compared across a wrap.*

### Overflow honesty — measured against the reference model

`UI-001-P2-FINAL-VALIDATION.md` §2 measured 300 insertions into a 256 ring: 44 dropped, **every dropped id resolved to
`unknown`**, the newest still `evicted`, and **0 ids wrongly `never_recorded`**. That is the behaviour the capacity must
have, and it holds at the proposed size. `tombDropped` is sufficient because classification reads it as a boolean licence
("absence is not proof"), never as a count of specific ids.

### Interaction with the other caps

| Collection | Cap | Interaction |
| --- | --- | --- |
| chain | 256 | eviction starts only when full; this is why tombstone overflow is ~2 × the chain horizon |
| shape | 64 | a shape-only eviction sets `why = 2` and still writes a tombstone, so shapes recycle 4× faster than chains |
| `histNames` | 1,024 | **measured:** `realms` already holds 164 names at 1,542 years, 17 of them towns — at ~0.1 names/yr the name cap fills around **9,000–10,000 years**, i.e. *after* the tombstone horizon. Name loss is the later failure, which is the safer order |

`nameLost` (512) is smaller than the tombstone ring, so on a name-cap overflow the classification degrades to `unknown`
(§3 B) before the tombstone ring does anything. Both counters must therefore be checked together — already the rule.

### Strongest alternative, and why it is rejected

**No tombstone ring at all** — rely on `why`/`dropped` counters only. Rejected: that is exactly the defect the whole item
exists to fix (a global count cannot name an individual), and it was measured to be undecidable in `DEV-016`.

**Change my mind if** a world sustains more than ~0.2 deaths a year (halving the horizon to ~3,500 years), if play sessions
are expected to exceed a few thousand simulated years, or if the archive is ever allowed to hold fewer than 256 chains.

---

## 3. The two unknowns — one internal state, two sentences, derived

### Recommendation

Keep **one** state code (`unknown`) and derive which sentence to show from evidence that already exists. Do not add a
field, and do not split the state.

### The exact sentences, and the evidence each earns

| Case | Test (first match wins) | Sentence |
| --- | --- | --- |
| **A. Record known, fate unknown** | id in `histNames`, and in neither `chain`, `shape` nor `tomb` | **"Its record is lost — what became of it is no longer known."** |
| **B. Existence itself unknown** | absent from every collection, and (`namesDropped > 0` or `tombDropped > 0`) | **"There is no surviving evidence of whether it was ever recorded."** |

Both are true statements about the evidence, and neither claims more than the data holds. A knows a record existed (the
name is the record of it); B does not know whether one existed at all.

### Why not two internal states

The distinction is **already computable** from `histNames` membership and the two loss counters, both persisted. A second
state code would be a derived value stored beside its own inputs — two things that can disagree after a bug, a hand-edited
save or a migration, with no way to tell which is right. The smallest sufficient model is: one state, one predicate, two
renderings, and the renderer reads the same fields `checkGame` validates.

### Can either case misclassify? — checked against the rules

- A cannot be produced by `never recorded`, because `histNames` membership is the evidence `never recorded` requires to be
  absent.
- B only exists while a loss counter is positive; the current rules require **both** counters to be zero for
  `never recorded`, so B can never be rendered as a certainty claim.
- The dangerous direction — calling something `never recorded` that was recorded — is blocked by the counters, measured at
  **0** wrong cases in the 300-insertion trial.
- The opposite direction (saying `unknown` when the data could prove `never recorded`) is possible only while a counter is
  positive, which is exactly when certainty is not available.

### Wording, checked for honesty and length

The long forms above are the contract; the lens may use these shorter forms, which say the same thing:

- A: **"record lost; fate unknown"**
- B: **"no evidence either way"**

Rejected wording, with reasons: "never recorded" for A (false — a name proves otherwise); "record missing" (ambiguous
between A and B, and `missing` suggests damage rather than eviction); "unknown" alone (true but unhelpful, and it hides
which of two very different situations the player is in).

### Tests

`t_hist_unknown_voice` must assert **the pair**: given a fixture in case A, the state is `unknown` and the sentence is A's,
character for character; given a fixture in case B (forced by `namesDropped = 1`), the state is `unknown` and the sentence
is B's. A test that asserts only the state would pass with the wrong sentence, which is the failure this decision exists to
prevent.

### Strongest alternative, and why it is rejected

**A single neutral sentence for both** ("nothing is known about this lineage"). It never lies, but it discards evidence the
system actually holds — that a record existed — and the whole design exists to stop discarding exactly that. **Change my mind
if** the two cases turn out to be indistinguishable in the interface anyway (for example if the lens only ever shows a
name, which case B does not have).

---

## 4. Cross-check of the combined design

| Transition | What happens | Status |
| --- | --- | --- |
| `recordYear()` | pushes a row, trims at 41 (measured), writes `histNames` | **verified** (`sim.js:1712–1723`) |
| recording a shape | `n += 1`, append columns, cap 40 | proposed |
| lineage death | chain entry added; archive full → evict oldest → tombstone, `why = 1`, `seq` | proposed |
| shape eviction | `why = 2`, chain kept | proposed |
| tombstone overflow | drop oldest, `tombDropped += 1`, id → `unknown` B? | **no** — a dropped tombstone is not absent from `histNames`, so it renders as A unless the name was also lost. Correct, and worth a test: `t_hist_overflow_voice` |
| name cap reached | new names refused, `nameLost` ring, then `namesDropped` | proposed |
| wrap | `n = 40`, suffix slides, `hist[0]` is a later row | **measured** (`ancient`, `realms`) |
| migration | `n = 0`, markers stamped, `hist` inherited | verified that `hist` survives; the rest proposed |
| save/load | `n` and counters are plain integers | verified for the codec; the fields do not exist yet |
| determinism | recording reads `cover`, draws no random number | **verified** for `recordYear`; the same must hold for the shape step |

**Contradictions found and resolved by this document:**

1. `hist.length ≤ 40` would refuse `wartorn` (41 rows). Amended to ≤ 41, no trimming.
2. Using `yearStep()` to explain old rows is refuted by `wartorn`'s 10-year gaps at pace 1. The rule stays a 30-year ceiling.
3. Comparing `seq` numerically would invert at the wrap. Ordering is positional.
4. A tombstone overflow is **not** the same as case B: the id is still named, so it must render as A. Now an explicit test.

**Untested transitions that remain:** every "proposed" row above. None of them can be tested until the recorder exists,
because they depend on storage that does not yet exist.

---

## 5. Recommendations, in the required form

| Decision | Recommendation | Strongest alternative | Why rejected | Evidence | Change my mind if |
| --- | --- | --- | --- | --- | --- |
| **`n`** | approve: u8, `0 … 40`, `n ≤ hist.length`, columns `=== n`, suffix alignment; accept `hist.length ≤ 41` | per-row year array (80 B) | 80 B a lineage for a number the writer already has | `hist` inherited (measured: 40 pre-migration rows possible); resumed row one step early (code); `wartorn` 41 rows | the ring must outlive `hist`, or a real save shows > 41 rows |
| **Tombstones** | keep **256** (1,792 B, 0.12% of the save); `seq` is identity, order is positional | 64 (match shapes) | saves 1,344 B, cuts the horizon to ~4,300 years for no gain in honesty | death rates 0.008–0.139/yr; overflow at ~7,100 years in the deepest world | sustained > 0.2 deaths/yr, or sessions past a few thousand years |
| **`unknown`** | one state, two derived sentences (A/B above) | a second state code | duplicates a value derivable from persisted fields, and can disagree with them | 0 wrong `never recorded` in 300 insertions; `realms` 164 names at 1,542 years | the interface cannot distinguish the cases anyway |

**Are the three mutually consistent?** Yes, given two amendments: the `hist` cap tolerates 41 rows, and tombstone order is
positional. Both are recorded above with their evidence; neither changes the storage cost by more than a byte.

## 6. What cannot be resolved from the repository

1. **Why `wartorn` has 41 rows.** The build that wrote it is not in the tree; the cause is inference, not fact.
2. **The eviction rate itself.** It is inferred from death rates because no archive exists to evict from. The first
   implementation will measure it directly, and the tombstone horizon above is that inference, not a measurement.
3. **Whether shape-only evictions (`why = 2`) are common enough to matter** — untestable before the archive exists.
4. **Real play lengths.** No telemetry exists; the horizons are computed from fixture ages, and a player who runs a world
   for ten thousand years would change the tombstone analysis.
5. **Migration of a save written by a build whose `hist` cap differed**, which is what `wartorn` may be. The tolerance in
   §0.1 is a mitigation, not an explanation.

**Nothing here authorises implementation.** The three recommendations are design positions for the director to accept,
reject or amend; the specification has been left as it was, not rewritten as though approved.
