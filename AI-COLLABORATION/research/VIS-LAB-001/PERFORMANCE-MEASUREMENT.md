# Performance: what must be measured, and what cannot be inferred

**Status:** measurement plan only. No number in this document was measured in this session, and none is a target.

Assignment item 8.

---

## 1. Why this needs its own document

The three representations fail differently, and their costs are not comparable on one axis:

- **A (capsule)** is two instanced draw calls per tile and a small amount of per-frame matrix work. Its cost is
  essentially independent of organism count until matrix budget limits are hit.
- **B (loft)** is roughly one third of A's triangles and one non-instanced draw per organism, with per-frame CPU
  vertex generation when it re-lofts. Its cost scales with organisms and with ring count, and it costs on the CPU
  where A costs on the GPU.
- **C (hybrid)** mixes the two, so its cost depends on how many organisms are near enough to get the coherent
  surface.

A single "cost" number would hide exactly the trade the lab exists to expose. So cost is reported as a set of
separate measurements, each with its own method and its own limitation.

---

## 2. Cost taxonomy

| # | Cost | Unit | Method | Why it matters | Can it be inferred? |
|---|---|---|---|---|---|
| C1 | Build, cold | ms per variant | `performance.now()` around `build()`, first time for a key | first-appearance hitch when an organism enters view | no |
| C2 | Build, warm (cache hit) | ms | time to `apply()` from a cached instance | steady-state cost | no |
| C3 | Pose generation | ms/frame | time around `poseLocomotion` | shared by all representations; must not be attributed to one | no |
| C4 | Surface update | ms/frame | geometry work inside `apply()` (ring generation, buffer upload) | the loft's main risk | no |
| C5 | Matrix/observable submission | ms/frame | time to write instance matrices or update attributes | A vs B comparison | no |
| C6 | Triangles emitted | count | `index.count / 3` summed per visible object | budget, silhouette cost | yes, from geometry — but must be counted, not derived from constants (F6) |
| C7 | Draw calls | count | `renderer.info.render.calls` delta per row | the loft's main structural cost | no |
| C8 | Geometry bytes | bytes | summed attribute buffers for the representation's instances | cache capacity, memory pressure | yes, from buffer sizes |
| C9 | Live geometry objects | count | `renderer.info.memory.geometries` and the arena ledger | leak and eviction pressure | no (ledger) |
| C10 | Frame time at fixed pose | ms | median and p95 over N frames with animation frozen | rendering cost isolated from animation | no |
| C11 | Frame time with motion | ms | median and p95 over a fixed phase loop | total cost | no |
| C12 | Capture overhead | ms | time to render, read pixels, encode, write sidecar | keeps the run bounded; not a product cost | no |

C3 is called out because it is shared. If the lab reports "B costs 4 ms/frame" without separating pose generation,
it will attribute rig cost to the loft.

---

## 3. What cannot be concluded from this lab

| Claim | Status |
|---|---|
| "B runs at 60 fps on the target phone" | **not measurable here.** No native build, no target device, no thermal soak. |
| "B is 2× cheaper than A" | only if C4+C5+C7 are reported with the organism count and the ring count that produced them. |
| "The loft is cheaper because it has fewer triangles" | false as stated: fewer triangles, more draw calls. Both are reported. |
| "Build cost is negligible" | only after C1 is measured cold on the same machine, per fixture. |
| "Caches solve the cost" | only with the hit rate and the capacity that produced it. R5 already shows a 24-entry cache evicting residents under pressure. |

Existing performance numbers in the project are landscape and forest captures, not creature measurements: the M6
capture records `332.1 ms` frame time at `pace=90` with 103 draw calls and 6 098 triangles, and the AOD-001 WP-01
forest pass records `382.2 ms` on desktop with 137 draw calls and 7 536 triangles, and `161.0 ms` on phone
(PLAYER-002 package, `README.md` and `PLANETARY-LANDSCAPE-REVIEW.md`). Those are single diagnostic readings from a
cloud browser and a specific build; they establish an order of magnitude for a *landscape* frame and nothing about a
creature representation. The lab should not compare its numbers to them directly.

---

## 4. Measurement protocol

### 4.1 Environment block (mandatory in every run manifest)

Browser and version, OS, GPU renderer string, WebGL version, device pixel ratio, viewport, power/thermal state if
known, and whether the run was local or remote. A measurement without this block is not reportable.

### 4.2 Sequence

```
page load → compile shaders → build all rows once (warm-up, discarded)
→ for each row: apply pose → render 30 frames → record C10
→ for each row: run 120 frames of the fixed phase loop → record C11
→ capture stills at manifest phases → record C12
→ teardown → ledger report
```

- The warm-up pass is discarded because the first build includes shader compilation and JIT.
- Phase stepping is by index, not wall clock, so two rows see the same sequence of poses.
- `requestAnimationFrame` timestamps are not used as the cost; the runner measures around the work it invokes.
- No other tab, no devtools profiler attached during a timing run, no extension-injected scripts.

### 4.3 Statistics

Report `n`, median, p95 and max. Do not report a mean alone: frame time distributions are skewed by single long
frames, and a mean hides the hitch that matters. C1 (cold build) is reported as a distribution over fixtures, not
averaged across them, because a 4.3 m fish and a 0.56 m flyer do different work.

### 4.4 Isolation rules

| Rule | Reason |
|---|---|
| One representation timed at a time in a fresh scene | avoids cache and batching interactions |
| Same organism count per row | cost per organism is otherwise meaningless |
| Same pose set | C4 depends on how bent the body is |
| Same quality tier per comparison | ring count is the loft's main cost driver |
| Instancing kept as-is for A | changing it would change the control |
| Cache state recorded | a warm row is not a cold row |

### 4.5 The one comparison that must be run twice

A is instanced and B is not. To separate the *representation* cost from the *batching* cost, the lab should also
measure a third variant: A drawn without instancing (one mesh per proxy). If B and un-instanced A are close, the
difference is batching, not surfaces. That result changes the recommendation materially and is cheap to obtain.

---

## 5. Budgets

None are set. This is deliberate: a threshold chosen before a baseline is a guess with authority.

What the lab should produce instead:

1. a measured baseline per representation per fixture;
2. the organism count at which each representation exceeds a *declared* frame budget (the declared budget comes
   from the product, not from the lab);
3. the ring count at which the loft's quality gain stops being visible (a Stage 3 S question, not a T one);
4. the memory per cached variant, so the cache capacity can be chosen with a number.

If a hard cap is later declared, it must be enforced the way `fauna-budget.js` enforces the matrix cap: a named
refusal with a cause, never a silent downgrade. The lab must not adopt that module's units, which count matrices.

---

## 6. Stage gates for cost work

| Stage | Cost work allowed | Not allowed |
|---|---|---|
| 1 (pure modules) | C6, C8 by construction; C1/C4 outside the browser, labelled as indicative only | any frame-time claim |
| 2 (three representations, one page) | C1–C5, C7, C9, C10, C11 on one machine | target-device claims |
| 3 (capture matrix) | C10–C12 per row; ledger per run | cross-device comparison |

Stage 1 numbers are useful for catching a pathological implementation (for example, a loft that allocates per
frame), not for comparing representations.

---

## 7. Threats to validity

| Threat | Effect | Mitigation |
|---|---|---|
| Single machine, cloud browser | absolute numbers are not the product's | report environment block; no target claims |
| Draw-call batching differences | B looks worse than it would merged per tile | measure un-instanced A; state the batching assumption |
| Shader compilation on first build | inflates C1 | warm-up pass, discarded |
| Cache state | warm rows look cheap | record cache hit/miss per row |
| Thermal throttling in long runs | later rows look slower than earlier ones | interleave representations, or run each in a fresh session |
| CPU vs GPU split | A's cost is GPU-side, B's is CPU-side | report both C4/C5 and C10/C11 |
| Reading `renderer.info` mid-frame | counts can be misleading before `render()` | read after render, once per row |
| Attribution of pose cost | C3 inflates a representation's number | measure C3 separately, subtract nothing, report it explicitly |

---

## 8. What the report must contain

1. Environment block.
2. Per representation, per fixture: C1, C2, C4, C5, C6, C7, C8, C10, C11 with n/median/p95/max.
3. The un-instanced A variant, if run.
4. Cache hit rate and cache capacity.
5. Ledger: created/disposed/live, leaks.
6. What the numbers do **not** cover: native builds, target phones, sustained thermal load, gameplay counts,
   streaming, multiple species on screen, flora interaction.
7. The organism count and ring count that each number was measured at, in the same table as the number.

---

## 9. Open questions

1. What organism count should the lab time? 1 (anatomy study) and 24 (R5's tile cap) are both meaningful; they
   answer different questions. The proposal times both and reports them as separate rows.
2. Should the lab measure capture cost at all, or only note the wall-clock duration of the run? C12 is cheap and
   keeps a full matrix from silently taking an hour.
3. Is a WebGPU path in scope? No. It would be a second renderer and a second set of claims.
4. Should the lab attempt a native measurement on one phone by asking the Project Owner to run a capture URL? That
   would be the cheapest way to price the target device, but it introduces a device the lab does not control and a
   run it cannot reproduce. Proposed: not in this increment; state it as the next thing needed.
