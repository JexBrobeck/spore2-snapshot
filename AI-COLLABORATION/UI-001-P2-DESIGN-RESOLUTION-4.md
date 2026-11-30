# UI-001-P2 — design resolution, fourth pass: the tombstone counter has no consumer

Answers `AUD-032`, follow-up to `2ecc127`. Investigation and recommendation only: nothing implemented, `SAVE_VERSION` is
`2`, the live specification is unchanged.

Labels unchanged: **measured**, **verified**, **proved**, **closed-form**, **inferred**, **unmeasured**. New measurements in
this pass come from `tests/cal/seq032.js` on `realms` (960 shape rows, 26 lineages, 144 × 72 map, 1,670,219 B baseline gzip).

---

## 1. The contradiction was real, and `seq` should go entirely

`DEV-031` said `seq` increases on every write, that positions are in ascending `seq`, and that a save could be refused for
violating that order — while `seq` is a `Uint16Array`. The values `… 65534, 65535, 0, 1 …` are physically correct and
numerically decreasing. The appeal to "within the ring generation" was empty: no generation boundary is persisted, defined
or validated, so the condition could never be checked. **The numeric monotonicity claim is withdrawn.**

### Recommendation: option A — remove `seq` from the ring

Not because the invariant was inconvenient, but because **nothing consumes the counter**. Verified by search: `seq` appears
only in the schema sketches (`UI-001-P2-SPEC-FINAL.md:14`, `UI-001-P2-DATA-PROPOSAL.md`) and in the diagnostic harness
`tests/cal/final_validate.js:266`, which fabricates it to size a worst-case block. No classification path, no lens, no
renderer and no save code reads it. (The other `.seq` hits in the tree are `P.seq` RNG stubs in `tests/t_wars.js`
and `tests/t_diplomacy2.js` — a different field with an unrelated purpose.) Everything the ring must answer is positional or boolean:

| Question the ring answers | Source |
| --- | --- |
| was this id evicted? | is it in the ring |
| which record is stronger? | `why` (1 beats 2) |
| which entry is oldest? | slot 0 |
| did anything overflow? | `tombDropped > 0` |
| how many entries? | `len` |

`seq` was introduced to disambiguate "which eviction was later", a question the array's own order already answers. A
persisted wrapping counter that no consumer reads is strictly a liability: one more field to encode, one more thing to
validate, and one more way for a corrupt save to be *accepted* on grounds that do not matter.

### The two alternatives, rejected on their merits

**B, retain as a diagnostic.** There is no diagnostic to serve: an entry's recency is its index, and any debugging question
("was this replaced or inserted?") is answered by comparing the ring with the previous frame, not by a stored number. If
provenance is ever needed, a build-time counter that is **not persisted** gives the same debugging value with no format
cost. Defining "permitted duplicate/wrapped values" would mean specifying a field whose only correctness requirement is that
nothing depends on it — the definition of dead weight.

**C, widen to `u32`.** 1,024 B raw for the ring, and it merely postpones the wrap to 4.29 × 10⁹ writes (≈ 4 × 10⁹ years at
the fastest measured death rate). It buys nothing, because the field still has no reader.

### Consequence for the schema

`deadLines.tomb = { id: Uint32Array(256), why: Uint8Array(256), len: <u16 or derived from array length> }` plus
`tombDropped`. **Packed row shrinks 7 B → 5 B**; the 256-entry block shrinks 1,792 → 1,280 B raw.

---

## 2. The ring's invariants, stated without any sequence value

These are the **minimum sufficient** invariants. None mentions a counter, a generation, or numeric order.

| # | Invariant | Established by | Checkable in a save |
| --- | --- | --- | --- |
| R1 | `len ≤ 256` | append refuses beyond capacity | yes |
| R2 | ids are unique within the ring | replace = remove-then-append; `find` precedes every append | yes |
| R3 | slot order is write-recency order, oldest at slot 0 | append writes at `len`; every other operation preserves relative order | **not checkable, and not needed**: it is a property of the operations, not of the stored values |
| R4 | oldest-first overwrite discards slot 0 | overwrite path only ever touches slot 0 | yes, by rule |
| R5 | replacement lands at the newest position | remove slot *i* (shift left), then append | yes, by rule |
| R6 | `why ∈ {1, 2}`, and `why` never decreases | `why = max(old, new)`; 1 is terminal | yes |
| R7 | an evicted id whose tombstone was dropped and later re-evicted appends again, leaving one active entry | `find` misses → append (dropping slot 0) | yes |
| R8 | `len + tombDropped = appends` while `tombDropped` has not saturated | every append either survives in the ring or was dropped exactly once | yes |
| R9 | after saturation, `len + tombDropped ≥ appends` | see §4 | yes |

R3 is the interesting one: earlier I tried to turn a property of the algorithm into a property of the data, and it became
false at 65,536 writes. A save cannot verify recency order, and it does not need to — a decoder only needs R1, R2, R6 and
the `len`/`tombDropped` relation. **No sequence-wrap test is needed, because there is no sequence.** The test that replaces
it, `t_hist_tomb_move_no_counter`, asserts that a replacement at slot 0, at the last slot, and at capacity each leaves the
entry last and no other field changed.

### A state transition, in full, without a counter

| Step | Event | Ring (ids, oldest → newest) | `tombDropped` |
| --- | --- | --- | --- |
| 0 | — | `[]`, len 0 | 0 |
| 1 | A evicted (shape) | `[A2]` | 0 |
| 2 | B evicted (shape) | `[A2, B2]` | 0 |
| 3 | A evicted (chain) | `[B2, A1]` | 0 |
| 4 | … 255 more ids | `[…, A1]` at slot 255 | 0 |
| 5 | C evicted (shape), full | slot 0 (B2) dropped, `[…, A1, C2]` | 1 |
| 6 | A evicted again (chain) — already present | removed from slot 254, appended: `[…, C2, A1]` | 1 |

At step 4 the ring is **full**; the first **overwrite** is step 5, the 257th append. That restates `DEV-031`'s arithmetic in
operations rather than deaths: `appends = 257` occurs at the 321st death, and nothing needs a counter to know it.

---

## 3. Storage: measured, and labelled

`seq032.js` builds the packed ring for `realms`, encodes both widths, and gzips the **whole save** with the real encoder
path, plus each block alone:

| Quantity | Value |
| --- | --- |
| baseline save gzip | 1,670,219 B |
| `cells` u16, whole save | 1,680,272 B |
| `cells` u32, whole save | 1,680,772 B |
| **compressed delta of `u32`** | **+500 B = +0.0299% of baseline** |
| raw text delta | 2,588 chars (1,920 B of counts + base64 expansion) |
| ring block alone, u16 → u32 | 9,549 → 10,053 B (**+504**) |
| tombstone block, with `seq` → without | 1,038 → 569 B (**−469**) |

Three corrections to my earlier numbers:

1. **The 0.19% figure was a raw-size comparison, not a compressed bound.** Measured, it is **0.030%** on this world. A
   compressed delta is not bounded by the raw delta, because changing the payload changes the match structure; the honest
   statement is the measurement, per fixture, with the label attached.
2. **The +2,800 B figure came from a hypothetical 35 × 40 = 1,400-row world.** This fixture produces 26 lineages × 40 rows =
   960 rows, hence 1,920 raw bytes. Both numbers are correct for their own shape; only one is measured.
3. **Removing `seq` (−469 B compressed) very nearly pays for widening `cells` (+500 B)** — a net **+31 B** on this world,
   before the 512 B of raw ring bytes are counted. The smallest correct structure is also, within noise, the smallest.

An upper bound that *is* safe: the compressed delta cannot exceed the compressed size of the added bytes encoded alone, so
`≤ 504 B` for this ring and scaling linearly with rows. Stated as a bound, not as a measurement.

---

## 4. A new defect found while checking R8: `tombDropped` wraps

`tombDropped` is specified as `u16`. Classification uses it only as `> 0`, but R8 compares it to `appends`, and — worse —
the sentence depends on it: an id found in no collection with `tombDropped === 0` renders **"never recorded"**, while
`> 0` renders the weaker **"no surviving evidence"**. At 65,536 drops a `u16` returns to **0**, and the lens would start
claiming to know that a lineage never existed — the exact false certainty the tombstone design exists to prevent.

**Recommendation:** saturate `tombDropped` at `0xFFFF` rather than wrapping, and do the same for `namesDropped` (identical
hazard, `UI-001-P2-SPEC-FINAL.md:45`). Both are one-way latches: once anything has been dropped, "something was dropped" is
true forever, so saturation is lossless for every consumer. R8 then becomes `≥` after saturation (R9), and the test
`t_hist_dropped_saturates` asserts that a saturated counter still renders the weaker sentence.

### Tests added or changed in this pass

| Test | Asserts |
| --- | --- |
| `t_hist_tomb_move_no_counter` | replacement moves to newest; no counter field exists to compare |
| `t_hist_tomb_state_machine` | the six-step table above, step by step |
| `t_hist_ring_schema` | ring is exactly `{id, why, len}` plus `tombDropped`; a save carrying `seq` is accepted and ignored, not trusted |
| `t_hist_dropped_saturates` | `tombDropped` and `namesDropped` latch at 65,535 and still produce the weaker sentence |
| `t_hist_appends_accounting` | `len + tombDropped = appends` before saturation, `≥` after |
| ~~`t_hist_tomb_order_invariant`~~ | **withdrawn** — it tested a claim that is false across wrap |
| ~~`t_hist_tomb_replace_after_wrap`~~ | **withdrawn** — no counter, no wrap; replaced by `_no_counter` |

---

## 5. Summary and remaining uncertainties

1. **`seq` removed.** No consumer; recency is position; the strict-increase claim is withdrawn. Ring is `{id, why, len}` +
   `tombDropped`, 5 B a row.
2. **Invariants R1–R9** are stated without any counter, and only R1, R2, R6, R8/R9 are checkable in a save — which is all a
   decoder needs.
3. **Storage measured:** `u32` cells costs +500 B compressed (0.030%), `seq` removal saves 469 B; net ≈ +31 B.
4. **`tombDropped` / `namesDropped` must saturate**, or a long-lived world eventually renders false certainty.
5. **The 256 cap** is untouched and still provisional: its horizon inherits the *inferred* shape lifecycle from §1 of the
   previous resolution.

**Uncertainties unchanged, plus one:** the compressed figures are one fixture, not ten — `realms` is the deepest measured
world, and the delta scales with row count, so other fixtures will differ in absolute terms while the ratio holds to within
rounding (inferred, not measured); the shape lifecycle remains specified rather than observed; `wartorn`'s 41 rows remain
unexplained; and whether any renderer would *want* per-tombstone provenance for a debug overlay is a product question I
cannot settle from the code.

**Nothing here authorises implementation.** The live specification still carries `seq` in its schema sketch and `n:
<proposed>`; both are recommendations for the director, not changes.
