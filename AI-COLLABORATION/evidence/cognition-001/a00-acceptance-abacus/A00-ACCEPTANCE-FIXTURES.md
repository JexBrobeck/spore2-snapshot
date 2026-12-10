# A00 acceptance fixtures — independent package (AD-D034)

**Base:** `c0dad116f6a5ec07367ed32e73cc3967ffb3eae8` (same base as BATCH-005; evidence-only, separate branch).
**Built from:** `SPEC-COGNITION-A00-001` revision 1 **only**. **No candidate evaluator was read, imported, executed or copied.** The evaluator in `a00_fixtures.py` is an independent model written from the spec's §3 arithmetic and semantics, so every expected value is analytic or a stated closed form.
**Runtime:** Python 3.11.9, Windows-10 win32 x64 (cross-check; not the qualified runtime).
**Scope:** bounded. Eleven controls and seven plants. **Does not reproduce the existing A00 battery and does not build a competing evaluator.**

---

## Result

```
exit 0 — 11 controls passed, 7 plants rejected for their named reason
two consecutive runs byte-identical
```

| plant | named rejection |
| --- | --- |
| `P-resurrection-on-growth` | `RESURRECTION_ON_GROWTH` |
| `P-source-leak` | `SOURCE_LEAK` |
| `P-excessive-clear` | `HEALTHY_HISTORY_LOST` |
| `P-double-scale` | `DOUBLE_SCALE` |
| `P-aliased-state` | `ALIASED_STATE` |
| `P-terminal-advance` | `TERMINAL_ADVANCE` |
| `P-b1z-nonzero` | `B1Z_NONZERO_RECURRENCE` |

Each plant is rejected **only** if the message begins with its own code; a plant that fails for a different reason raises `AssertionError` rather than passing. A plant that survives raises `PLANT SURVIVED`.

---

## The ten priority controls

### 1. Developmental shrink/grow through actual evaluation — `F1`

H=6, recurrent. A bias spike puts slot 5 at |v| > 0.9, then **active 6 → 3 → 6** with a real evaluation at each step.

| step | contract | observed |
| --- | --- | --- |
| shrink to 3 | inactive next state is exactly `+0` for slots 3, 4, 5 | `[0.0, 0.0, 0.0]` |
| shrink to 3 | active slot 0 keeps its history (reads `s1[0..2]` only) | matches closed form |
| grow to 6 | slot 5 is computed **fresh**, not resurrected | **`fresh = 0.07305929731902316`** vs **`resurrected = −0.11339083258938384`** |
| grow to 6 | slot 0 keeps its accumulated history | matches closed form |

The two growth references differ by **0.186**, so the fixture can see a resurrection. `P-resurrection-on-growth` substitutes the pre-shrink `s1[5]` and is rejected.

**A note on my own construction.** Two earlier versions of this check were wrong and are recorded rather than hidden: the first compared the shrink step against `prev = 0` (it actually reads `s1`), and the second omitted the recurrence term for `j = 5` at growth. Both were my fixture errors, not spec ambiguities; the corrected references are the ones above.

### 2. Configuration change without intervening evaluation — `F2`

Shrinking **and evaluating** clears the inactive slots. Shrinking **without** evaluating leaves the stored array populated. A00 §5 says behaviour is defined **at the next evaluation boundary** and does not promise clearing of unobserved storage.

**The fixture therefore asserts the observable, not the stored array:** both paths produce **identical outputs**, because the evaluator reads `prev[j]` only for `j < active`. The fixture also proves it can see the difference — a leaky evaluator that reads all `H` slots gives different results on the two paths.

### 3. Signed zero versus numeric JSON canonicalization — `F3`

| fact | measured |
| --- | --- |
| `Object.is(-0, +0)` | **false** |
| `abs(-0 − 0) ≤ 1e-12` | **true** — a tolerance comparator is blind |
| **Node** `JSON.stringify({v:-0.0})` | **`{"v":0}`** — the sign is **collapsed** |
| **Python** `json.dumps({'v':-0.0})` | **`{"v": -0.0}`** — the sign is **preserved** |

**This is a genuine finding against A00 §5.** The spec says signed zero is "numerically canonicalized by JSON". That is **true on Node and false on Python** — the two runtimes the package itself uses. A00-01's `Object.is` oracle is unaffected, but the persistence claim is **runtime-dependent** and the spec should say so rather than assert one behaviour.

### 4. Independent H=6/8/12 offsets and last-node basis — `F4`

Every offset recomputed from `F = 17H + 2`:

| H | I→hidden | bias | turn | thrust | out bias | rec | B0 | B1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 6 | 0..83 | 84..89 | 90..95 | 96..101 | 102..103 | 104..139 | **no B0 arm** | 140 (R6) |
| 8 | 0..111 | 112..119 | 120..127 | 128..135 | 136..137 | 138..201 | 138 | 202 |
| 12 | 0..167 | 168..179 | 180..191 | 192..203 | 204..205 | 206..349 | 206 (F12) | — |

**A layout fact worth recording:** H=6 has **no B0 or B1 arm**. `count_stored(6, False) = 104` is a layout quantity, not a registered architecture — R6 (140) is the H=6 arm. My first draft asserted a B0 count of 138 at H=6 and failed; the spec's registered-arm table is right and the fixture was wrong.

**Last-node basis:** a bias spike on the final hidden slot only moves both outputs, at H=6 (recurrent), H=8 (recurrent) and H=12 (feed-forward), with the deltas recorded.

### 5. Source-only leakage versus excessive healthy-history clearing — `F5`

**Per AD-D031, two separate predicates on two separate fixtures**, with an independence proof:

- **Source leak** — the injured node's stored activation is still *read* by a healthy recipient. Detected against an analytic reference that treats the injured source as zero. Rejection: `SOURCE_LEAK`.
- **Excessive clearing** — a global clear destroys an **independently self-retaining** node. Detected against its closed form `tanh(0.8·prev[2])`. Rejection: `HEALTHY_HISTORY_LOST`.

**Independence is proven, not assumed:** the independent node has **no edge** from the injured source, so `P-source-leak` cannot move it (asserted directly), and `P-excessive-clear` cannot be caught by the source predicate. The two predicates are structurally disjoint on this graph.

I accept the director's disposition: the independent healthy neuron **detects excessive clearing, not source leakage**, and it is **retained** as the independent-memory control. The connected healthy-history case is **added alongside**, not substituted.

### 6. Partial impairment without double scaling — `F6`

Mask `(0.4, 1, 1)`. Correct: `0.4·tanh(0.9·0.75) = 0.23530370255924216`. Double-scaled: `0.10544993418888134`. **Separation 0.1299**, five orders above the package's `TOL`. Rejection: `DOUBLE_SCALE`.

### 7. Independent individual state ownership — `F7`

Two individuals share one **immutable** genome and hold **separate** state.

- Evaluation does not mutate the caller's state (checked before and after).
- Advancing A does not change B (`ALIASED_STATE` if it does).
- The genome array is unchanged after evaluation.

`P-aliased-state` models an evaluator that writes its output **in place into the caller's buffer** — the realistic aliasing defect — and is rejected.

### 8. Terminal counter storage versus advancement — `F8`

| operation | result |
| --- | --- |
| advance from `MAX_SAFE − 1` | stores `MAX_SAFE` |
| JSON round trip of the terminal state | **allowed** |
| advance from `MAX_SAFE` | **refused before mutation** |
| state after the refusal | **unchanged** |

`P-terminal-advance` is rejected by **exactness and type**, not by an overflow: in Python `MAX_SAFE + 1` silently becomes a float `9007199254740992.0`. **A00-05 should say the check is on representability, not on an exception** — no exception occurs.

### 9. Complete developmental contract persistence and exact continuation — `F9`

A record carrying all fifteen required fields (record version, kind, precision, H, active, developmental contract id + version, allowed sensors, external memory mode, trace span, social, resumable, t, params, integrity, state) round-trips with **no field lost**, and a **four-step continuation from the round-tripped record is bit-identical under `Object.is`** to the uninterrupted run. A genome-only record is explicitly `resumable: false, state: null`.

### 10. B1-Z nonzero recurrent weight rejection — `F10`

The frozen block is `F .. F+H²`. A zeroed block validates; **any nonzero entry is rejected** (`B1Z_NONZERO_RECURRENCE`), and B1-Z with a zeroed block is **arithmetic-identical to B0** on the feed-forward path.

### 11. Expected versus realized mutation counts — `F11`

Using the published locus-RNG construction (canonical JSON, SHA-256, 52-bit midpoint), with `p = 0.3`:

| arm | mutable loci | expected | realized |
| --- | --- | --- | --- |
| B0 | 138 | 41.4 | 39 |
| B1 | 202 | 60.6 | 56 |
| R6 | 140 | 42.0 | 39 |
| F12 | 206 | 61.8 | 58 |
| B1-Z | **138** | 41.4 | 39 |

Mutable counts match A00 §3 exactly. **F12/R6 expected ratio = 1.4714 (= 206/140)**, confirming that a single shared `p` cannot equalise expected counts across unequal mutable locus counts — the director's disposition, verified arithmetically.

---

## Independent verification of the published RNG vectors

All **12** vectors in `rng-test-vectors.json` were recomputed from scratch: canonical JSON bytes, SHA-256, and the 52-bit midpoint map. **Zero mismatches.** The `(x+0.5)/2⁵²` mapping is reproduced exactly.

---

## What this package does NOT do

- It does **not** close any A00 gate. It provides fixtures and expected results for the implementer to run against the candidate; the candidate was not available and was not looked for.
- It does **not** reproduce A00-01's 250 cases × 8 cells. It is a **bounded** package of ten priorities.
- It does **not** execute any Freebuff branch, and I did not poll for one.
- No training, no R2, no genetics implementation, no G0, no production change, no CI dispatch, no qualification claim.
- **The three plants added after the first green run** (`P-resurrection-on-growth`, `P-aliased-state`, `P-terminal-advance`) were added because the first run had **four** plants for eleven controls — a control with no plant cannot be shown to discriminate. The final run has seven plants and is the one recorded.

---

## Fixture provenance and intended discriminator

| fixture | provenance | discriminator |
| --- | --- | --- |
| F1, F2 | A00 §5 injury semantics; §3 inactive-source rule | resurrection vs fresh computation; observable vs stored array |
| F3 | A00-01 `Object.is`; §5 JSON canonicalization | signed zero; runtime JSON behaviour |
| F4 | A00 §3 offset table, recomputed | wrong stride; missing last node; unregistered arm |
| F5 | AD-D031 disposition; R1 lesion semantics | source read vs excessive clear, structurally disjoint |
| F6 | A00 §5 "applied only on emission" | double scaling on read |
| F7 | A00 §2 individual record; §5 ownership | in-place write into caller's state |
| F8 | A00 §5 counter rules | advance past the ceiling; representability |
| F9 | A00 §2 + §5 record fields | lost field; continuation divergence |
| F10 | A00 §2/§5 B1-Z | nonzero frozen recurrence |
| F11 | A00-07; LOCUS-RNG | expected vs realized counts; equal-`p` infeasibility |

All constructed inputs are deterministic closed forms or a fixed arithmetic pattern. **No optimizer seed, no held-out seed, no RNG ambient state.**
