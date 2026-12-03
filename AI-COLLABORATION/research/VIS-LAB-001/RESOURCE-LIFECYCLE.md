# Resource ownership, cancellation and disposal

**Status:** specification only. Assignment item 6.

The laboratory builds many variants of the same fixture (three representations × several phases × several
quality tiers), repeatedly, in one page. Without an explicit ownership rule it will either leak GPU memory or
dispose something it borrowed from R5. R5 already shows both hazards in miniature: a cache of 24 anatomy records
that evicted live residents under diagnostic pressure, and shared geometry marked `userData.owned = false` so a
tile teardown does not free it.

---

## 1. Ownership rules

| Resource | Owner | A representation may | Must never |
|---|---|---|---|
| Descriptor, anatomy, rig, parts list | Lab manifest / R5 module | read | mutate, dispose, cache-copy |
| Pose object | Lab anchor | read | keep a reference past its anchor, mutate |
| Surface/geometry buffers | Representation instance | create, update in place, dispose | register in a shared cache it does not own |
| Materials | Representation instance (or the arena if shared by declaration) | create, dispose if owned | dispose a shared material |
| Textures | Nobody in this lab | — | create one |
| Renderer, canvas, camera, lights | Lab page | read | dispose from a representation |
| Capture sidecars | Lab capture runner | write | — |

**Rule 1 — a representation owns exactly what it creates.** `dispose()` frees the geometry and materials that
`build()` created. It does not free the descriptor, the anatomy, the rig, the pose, the anchor, the renderer or a
shared material, even when it holds a reference to them.

**Rule 2 — borrowed references are marked.** Every instance records `borrowed: { descriptor, anatomy, rig, posed }`
and `owned: { geometries, materials }`. `dispose()` walks only `owned`. A test asserts that `borrowed` entries are
still alive (not `isDisposed`) immediately after a representation is disposed.

**Rule 3 — shared means declared.** A material shared across representations (for a material-neutral grey study)
lives in the arena, is created once, and is disposed once by the arena. A representation that wants species colour
creates its own.

---

## 2. Arena and ledger

```js
// spike2/player-002-lab/lifecycle.js — pure; no three.js
export function createArena()   // → { register, release, disposeAll, report }
export function createLedger()  // → { created, disposed, live, leaks, byKind }
export function createToken()   // → { cancelled, cancel(reason), throwIfCancelled }
```

`report()` returns:

```json
{
  "geometries": { "created": 12, "disposed": 12, "live": 0 },
  "materials":  { "created": 4,  "disposed": 4,  "live": 0 },
  "meshes":     { "created": 6,  "disposed": 6,  "live": 0 },
  "borrowedAlive": true,
  "rendererGeometriesBefore": 3,
  "rendererGeometriesAfter": 3,
  "leaks": []
}
```

A run is **clean** only when every `live` count is zero, `borrowedAlive` is true, and the renderer's
`info.memory.geometries` is back to its pre-run value. The second condition catches the failure R5 already saw:
an object that remains referenced after teardown, which no dispose call would reveal.

---

## 3. Variant cache

Per-variant loft geometry is the expensive object, and there is one per `(representation, descriptor.hash,
quality.id)`. The control has none — it is instanced from a shared sphere.

| Property | Proposed value | Rationale |
|---|---|---|
| Key | `repId + '|' + descriptor.hash + '|' + quality.id` | identity of the emitted mesh, nothing else |
| Capacity | 8 entries | four fixtures × two tiers for the first run; a capture run that needs more is a larger finding |
| Eviction | LRU by last `apply`, **never** evict an instance currently referenced by an active capture row | R5's eviction of a resident is the failure to avoid |
| Ownership | cache owns the geometry; an evicted entry is disposed exactly once | prevents both leak and double-free |
| Residency report | `cached`, `resident`, `evicted`, `rebuilt` counted separately | R5's `faunaCacheReport` distinguishes these; reuse the discipline |

An eviction is not an error, but it is reported with its key and the row that caused it. If the cache cannot hold
the working set, the lab says so rather than silently rebuilding mid-capture and changing the cost being measured.

---

## 4. Cancellation

A capture run is long (96–162 rows) and a build can take tens of milliseconds × thousands of vertices. The lab must
be able to stop without leaving half-built geometry registered.

### 4.1 Token

A build checks the token at declared yield points only — never mid-buffer, so a partial buffer is never written
into an attribute:

| Representation | Yield points |
|---|---|
| A `capsule` | never (build is a matrix list; it completes) |
| B `loft` | after each station's ring batch, and after the axial surface before limbs |
| C `hybrid` | same as B, plus between the body and the head shell |

### 4.2 Abort semantics

```
build() → allocate local buffers (not yet registered)
        → token.throwIfCancelled() at each yield point
        → on abort: free locals, return { ok: false, reason: 'cancelled' }
        → on success: register with the arena as ONE transaction, then return the instance
```

- Nothing is registered before the build completes, so an abort cannot leave an entry behind.
- `apply()` is not cancellable: it updates an existing instance in place and either finishes or throws. A partially
  applied pose would be a corrupt frame, which is worse than a slow one.
- A cancelled row is written to the run manifest with `status: "cancelled"` and its reason. It is not written as a
  failure and not omitted.

### 4.3 Cancellation and determinism

Cancelling must not change any shared state: no cache write, no counter that feeds the descriptor hash, no
mutation of the frozen anatomy or rig. The test is: run a capture with a cancel at row 5, then a full capture; the
remaining rows' geometry signatures must be identical to the full run.

---

## 5. Disposal order and verification

```
instance.apply stops
→ scene.remove(instance.meshes)
→ instance.dispose()          // geometries, then materials, exactly once
→ arena.release(instance)     // removes registration
→ cache evict (if this was the last reference)
→ page teardown: meshes → geometries → materials → renderer.dispose()
```

Verification, in the same session:

1. Ledger counts before build and after dispose are equal for every kind.
2. `borrowedAlive` is true.
3. `renderer.info.memory.geometries` returns to baseline.
4. A second `dispose()` returns `{ alreadyDisposed: true }` and throws nothing.
5. Disposing a representation does not dispose a shared material: the shared grey material is still usable and a
   second representation can be built with it.

A teardown test must run at least once per session, after the full matrix, and its ledger is part of the run
manifest. A clean ledger is evidence; "it did not crash" is not.

---

## 6. Failure handling

| Situation | Behaviour |
|---|---|
| A geometry allocation throws | free locals, return `{ ok:false, reason:'alloc-failed', error }`, no registration |
| A build refuses the descriptor | `refuse()` returns a named reason; no allocation is attempted |
| A cache entry is corrupt (NaN vertex) | report `corrupt-geometry`, evict and dispose, rebuild once, then fail the row |
| Two rows request the same key with different descriptor hashes | impossible by construction; if observed, `void-input-mismatch` |
| Teardown finds live entries | report leaks with kinds and keys; do not silently dispose again |

No path falls back to another representation, a lower quality tier or a default descriptor. A missing row is
always explained by a named refusal, an abort or a failure.

---

## 7. Tests proposed for Stage 1

| Test | Asserts |
|---|---|
| ledger round-trip | create/dispose N instances → all counts zero, borrowed alive |
| double dispose | second call is a no-op with `alreadyDisposed` |
| abort leaves nothing | cancel mid-loft → no cache entry, no registration, ledger unchanged |
| cancel determinism | rows after a cancelled row match a full run's signatures |
| cache eviction | 9 distinct keys with capacity 8 → one eviction, refcounted geometry disposed once |
| no resident eviction | an active instance's key is not evicted |
| shared material survives | disposing representation B leaves the arena's grey material usable |
| teardown returns to baseline | renderer geometry count restored (browser stage only) |

---

## 8. Open questions

1. Should the cache key include the quality tier? If it does, a tier sweep doubles memory; if it does not, a
   quality change must invalidate, which is a rebuild anyway. This package includes it, for honesty.
2. Should the lab hold a single renderer across runs (fast, stateful) or create one per run (cleaner, slower)? A
   single renderer is proposed, with an explicit teardown test between runs.
3. Is `renderer.info.memory.geometries` trustworthy enough as a leak oracle in the lab's three.js version, or is the
   ledger the only authority? The proposal treats the ledger as authoritative and the renderer count as a
   corroborating signal.
4. Should a cancelled row be retried automatically? No — a retry that succeeds after a cancel hides why the cancel
   happened. The runner records it and the operator decides.
