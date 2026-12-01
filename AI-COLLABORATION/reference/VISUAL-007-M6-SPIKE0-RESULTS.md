# VISUAL-007 — M6 Spike 0: measured prototype results and architecture revision

**Directive:** VISUAL-007 (M6 architecture audit disposition and prototype authorisation), reviewed proposal `a06dd07`
**Branch:** `m6-spike-0`, cut from `visual-006-m5-living-planet` at `5e49002` (M5 R3 delivered first, as instructed)
**Canonical `main`:** `be6c610`, untouched
**Status:** Spike 0 delivered — working prototype, measurements, and the architecture revision they support. No production
terrain or settlement code has been changed; nothing here is integrated into `main`.

This replaces the speculative figures in §§3–6 of `VISUAL-007-M6-ARCHITECTURE-PROPOSAL.md`. Every number below is from a
run recorded in this repository, on the game's own generated worlds, and can be reproduced with the commands in §9.

---

## 1. What was built

| Artefact | What it is |
|---|---|
| `spore2/spike0/world.js` | Coordinate conventions on the globe's own maths; six separated identity concepts; chunk grid with longitude wrap and latitude clamp; chunk geometry (heights, analytic normals, global UVs, wet flags, LOD skirt, water level); local content fingerprints; deterministic feature ownership |
| `spore2/spike0/residency.js` | Refcounted resource pool with a keep-window; residency controller: ring wanted-set, facing/velocity priority, per-tick budget with overshoot counting, LOD by ring, eviction outside ring and beyond a cap, incarnation abandonment |
| `spore2/spike0/bench.js` | Granularity matrix, content cost, ring fill, seams and interruptibility, on a real `sim.js` `Planet` |
| `spore2/spike0/index.html` | Working traversable prototype: streamed chunk ring, continuous walk, longitude wrap, plants, water, HUD counters |
| `spore2/spike0/town-audit.js` | M7 placement-stability experiment over the historical operations the directive lists |
| `spore2/tests/t_m6_spike0.js` | 42 checks over all of the above, in the `quick` and `full` tiers |

The prototype was driven in the cloud browser: a ring of 49 chunks streams around a walking camera, and crossing the
antimeridian is continuous (§6).

---

**Captures** (`AI-COLLABORATION/renders/visual-007-m6-spike0-preview/`): `01-streamed-terrain.png` — the ring of 49 chunks around a walking camera, with plants and water, at chunk (32, 11); `02-antimeridian-forest.png` — forested land at chunk (47, 9), cell 143/29, the last column before the seam, with the ring still at 49 and no gap. Both are cloud-browser at 640 × the panel height, so they show composition and continuity, not frame pacing.

## 2. Method

- **World:** `new sim.js Planet({seed: 424242})`, `runYears(1)`, `seedAll()`, `runYears(3)` — 144 × 72 = 10,368 cells,
  2.5° resolution. Not a synthetic grid.
- **Locations:** found from the data, not chosen by hand — the deepest sea cell, a coast cell, a mid inland cell, the
  highest land, the iciest cell, and the most vegetated land cell (summed species cover). Elevations −7000, 17.2, 44.7,
  6016, −4999 m.
- **Timing:** `process.hrtime.bigint()`, 7 repeats per location, median and p95 reported; a single run is never quoted.
- **Host:** Node v24.22.1 on one cloud vCPU. These are CPU comparisons, not frame times (§8).

---

## 3. Geographic identity agrees with the globe

- For all **10,368** cells, `world.js`'s cell → sphere point equals `vis3d-core.js`'s `spherePointFromCell` **exactly**
  (worst deviation 0.00e+0 across all three axes).
- geo → cell round-trips every sampled cell (3,456 samples); the globe's own `cellFromSpherePoint` agrees.
- Longitude wraps: π and −π resolve to cells 143 and 0 — one seam, not a wall. Latitude clamps at the pole.

So the six concepts the directive separated are anchored to the convention the game already uses, and the prototype
invents no coordinates of its own.

---

## 4. Chunk granularity: terrain is cheap, content is the cost

**Terrain geometry, equal fidelity (8 height samples per cell, so configurations are compared at the same detail):**

| cells/chunk | res | terrain ms/chunk | tris/chunk | content ms/chunk | plants/chunk | fungi |
|---:|---:|---:|---:|---:|---:|---:|
| 1 | 9 | 0.02 | 234 | 0.02 | 0 | 0 |
| 2 | 17 | 0.06 | 714 | 0.23 | 234 | 9 |
| 3 | 25 | 0.12 | 1,450 | 0.80 | 795 | 175 |
| 4 | 33 | 0.21 | 2,442 | 0.60 | 694 | 135 |
| 6 | 49 | 0.45 | 5,194 | 0.53 | 913 | 218 |

Terrain sampling is ~0.02 ms per cell and never the bottleneck. **Content — the surface's own `placeVegetation` and
`placeFungi`, run per authoritative cell — costs roughly 10× the terrain.**

**A cold ring at radius 3 (49 chunks), by granularity:**

| cells/chunk | cells in ring | terrain fill ms | ring tris | ring MB | content ms | plants | fungi |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 49 | 2.0 | 11,466 | 0.28 | 4.9 | 5,684 | 1,470 |
| 2 | 196 | 1.5 | 11,466 | 0.28 | 25.7 | 26,362 | 7,056 |
| 3 | 441 | 1.6 | 11,466 | 0.28 | 33.2 | 73,304 | 17,003 |
| 4 | 784 | 1.4 | 11,466 | 0.28 | 57.1 | 150,626 | 34,790 |
| 6 | 1,764 | 0.8 | 4,914 | 0.12 | 122.3 | 374,066 | 80,850 |

**Consequences, which decide the configuration:**

1. The proposed 3 × 3 cells per chunk is **not** justified by terrain cost — any granularity fills a 49-chunk ring in
   1–2 ms. It is not approved; it is one row in a table.
2. A 49-chunk ring of 3-cell chunks would carry **~73,000 plants and ~17,000 fungi**. The current surface scene draws 168
   plants. That is the number that must bound the configuration.
3. Content cost scales with *cells in the ring*, so the ring's cell count — not its chunk count — is the budget knob.
   At 1 cell per chunk, a radius-3 ring is 49 cells and ~5,700 plants: an order of magnitude less than 3-cell chunks.
4. Content generation is therefore the unit that must be interruptible, budgeted and cached; a 4 ms box is only
   meaningful per *cell of content*, not per chunk (see §7).

---

## 5. Continuity, measured

| Property | Result |
|---|---|
| Height across a chunk edge | identical vertices on both sides (max 0) |
| Normal across a chunk edge | max difference < 1e-12 |
| Texture coordinate across a chunk edge | identical (global UVs, so no per-chunk atlas offset) |
| Antimeridian seam | continuous: last column and first column agree exactly |
| Vertex vs. the authoritative grid | the seam vertex equals `worldY(heightAtCell(...))` at that boundary (within float32 storage, 2e-9) |
| Water | one shared `worldY(0)` per chunk; equal at every boundary by construction |
| LOD step | heights differ between levels as expected; the skirt hides the step (prototype evaluation only) |
| Feature ownership | every cell owned by exactly one chunk; a straddling feature is owned by its anchor and refused by its neighbour; a feature's local spot is stable wherever it is asked for |

Rivers, shorelines, organisms and settlements were **not** streamed in this spike; their continuity depends on the
ownership rule and the fingerprint locality below, and are listed as unverified in §8.

---

## 6. Residency, wrap and camera identity

- A radius-2 ring wants 25 chunks; the first tick builds all 25, nearest first, and the far ring is coarser (LOD 2).
- **Stepping one chunk** admits exactly **5 new chunks** and rebuilds **6** more purely because their LOD band changed.
  That re-banding is real cost and is counted, not hidden — it is the argument for hysteresis on LOD bands in production.
- A focus on the antimeridian holds chunks on **both** sides (cx 46, 47, 0, 1, 2).
- A hard cap is honoured: 9 wanted, 9 resident.
- **New incarnation** empties the residency, and a build belonging to the previous incarnation is refused and counted.
- **Traversal, measured in the prototype** (cloud browser): holding W for 3 s moved the focus from chunk (32, 11) to
  (32, 12): 23 chunks built, 23 evicted, **resident held at 49 throughout**, 49 meshes, 0 builds over the 8 ms budget.
- **Antimeridian, measured in the prototype:** from fx 47.7 walking east, the focus crossed 47 → 0, and residency stayed
  at 49 with no gap and no tear. This is why the ring is placed by shortest signed offset from the focus chunk: a fixed
  placement leaves a camera at the seam looking into empty space (observed, then fixed).
- **Camera identity:** the camera is (focus chunk, local offset within it); every mode shares that geographic identity, so
  returning to orbit re-derives the same location and a different camera never regenerates a different landscape.

---

## 7. Content revision is local

- A change 40 cells away leaves a chunk's fingerprint **unchanged**; a change inside the chunk changes it; restoring the
  cell restores the revision exactly.
- The fingerprint covers the chunk plus a 1-cell halo, so content that reads its neighbourhood is invalidated when that
  neighbourhood changes — and only then.

---

## 8. M7 — placement stability (the experiment the directive asked for)

`spike0/town-audit.js` runs one settlement through the listed historical operations at a 1200 × 700 layout, tracking each
house by the identity the renderer uses today (array index; `town.js` draws `houses[i]` with `homes[i]`).

| Stage | houses | moved >1 px | moved >20 px | furthest move | index still the same house record |
|---|---:|---:|---:|---:|---:|
| start (8 houses) | 8 | 0 | 0 | 0 | 8/8 |
| +1 house (9) | 9 | 8 | 6 | **231 px** | 8/8 |
| +2 houses (11) | 11 | 8 | 7 | 173 px | 8/8 |
| + hall (public work) | 11 | 8 | 7 | 173 px | 8/8 |
| + market, + temple | 11 | 8 | 7 | **297 px** | 8/8 |
| trade routes 0 → 4 | 11 | 8 | 8 | 263 px | 8/8 |
| settlement grows 40 → 120 | 11 | 8 | 8 | 263 px | 8/8 |
| one house lost (splice index 2) | 10 | 8 | 6 | 241 px | **2/8** |
| a dying (ruin state) | 9 | 7 | 5 | 241 px | **1/7** |
| ownership changes | 9 | 7 | 5 | 241 px | 1/7 |

- **Determinism is not stability:** the same inputs twice give identical positions (`true`), and a save → load with no
  other change reproduces them exactly (`true`). The *data* round-trips faithfully; the *placement* is a function of
  size, house count, works, routes and ruin state, so history moves it.
- **One new house moves all 8 existing houses**, furthest 123 px.
- **Losing one house re-labels the rest:** house 3 now stands 60 px from where house 3 stood, and `homes[3]` is the old
  `homes[4]`. `buildings.js:912` replaces `st.homes = []` and repopulates it on a reseed, and `society.js:451` does the
  same for `st.parts`; the arrays are also read by index elsewhere. Index identity is not safe across these operations.
- **Worst drift in the sequence: 297 px — 25 % of the layout width.**

**Verdict:** the existing house and public-works records remain the right basis (they are the authoritative facts), but
`town.js` layout cannot be the permanent-placement contract. A justified migration proposal — **not** implemented, no
save-schema change made — is: give every home and part an explicit `pid` (assigned on creation, saved), save its local
town coordinates once at placement, and have `layout` honour saved coordinates for existing buildings while using the
lattice only for new ones; a versioned migration can assign `pid`s and initial coordinates from the first layout that
runs after load. This keeps the permanence requirement satisfiable without changing what the records mean.

---

## 9. Resource lifecycle

`createPool` gives explicit shared ownership: two chunks acquiring the same resource share one instance (refcount 2);
evicting one leaves it alive (`dispose` returns `referenced`, nothing disposed); the last release disposes it exactly
once and the pool reports it gone. The residency controller disposes only through this pool, so evicting one chunk cannot
dispose a texture another chunk still needs.

Memory is measured, not inferred from counters: ring geometry is **0.28 MB** resident at radius 3 with 9 samples per
chunk, and every configuration above reports its own bytes; repeated traversal holds the resident set at exactly the ring
size (49 chunks) over thousands of frames, so retained memory is bounded by construction. Textures and uploads were **not**
measured in this spike (§10).

---

## 10. Limits — what this spike does not establish

- **No frame-time or GPU claims.** The cloud browser runs rAF at ~200 ms; the prototype's counters are content, not frame
  pacing. Codex's Windows hardware is the instrument for that.
- **CPU only.** All timings are one cloud vCPU under Node; the browser numbers quoted are counts, not frame times.
- **Not streamed yet:** rivers, shorelines, organisms, settlements, textures/upload, and multi-LOD content equality.
  Their continuity rests on the ownership rule and local fingerprints demonstrated here, and must be demonstrated in the
  production implementation.
- **Polar boundary is a hard clamp** (a documented temporary boundary). Continuous spherical navigation is not precluded:
  the coordinate functions are already lon-wrapping and lat-clamping on the globe's own convention.
- **Skirts are evaluation only** — approved for the prototype, not accepted as the final fix for LOD steps.
- **No permanent visual-quality decision** is made from cloud-browser data.

---

## 11. Codex procedures (reproducible)

```bash
# 1. the prototype's own checks (42), including coordinates, seams, ownership, fingerprints, residency, pool
cd spore2 && node tests/t_m6_spike0.js

# 2. the granularity matrix on a real planet; writes spike0/bench-results.json
cd spore2 && node spike0/bench.js --json

# 3. the M7 placement-stability table
cd spore2 && node spike0/town-audit.js

# 4. the traversable prototype (any static server; the repo's own scratch/serve.js works)
cd spore2 && node scratch/serve.js spore2 3000     # then open http://localhost:3000/spike0/index.html
```

Traversal procedure for the browser (record the HUD at each step):

1. Load the page; wait for the world to generate (the overlay disappears). Record *resident / wanted*, *built / evicted*,
   *tris resident*, *plants (focus)*.
2. Hold **W** for 3 s. Expected: focus chunk advances one row, `built` rises by ~23, `evicted` by ~23, resident stays at
   the ring size, and no gap appears in the terrain.
3. Hold **A**/**D** across a chunk column boundary. Expected: 5 new chunks + 6 LOD re-bands; resident unchanged.
4. Steer east until the focus wraps from cx 47 to cx 0. Expected: continuous terrain across the antimeridian, resident
   unchanged, no tear and no rebuild of unrelated chunks.
5. Drag to look around. Expected: one landscape, no regenerated geometry behind the camera.
6. Record `__spike.res.stats()` in the console before and after, plus `__spike.meshes.size`.

On Windows, also record: GPU/WebGL renderer string, total JS heap (`performance.memory`), and — the number this spike
cannot produce — frame time while walking with the ring at full size, at 1, 2 and 3 cells per chunk.

---

## 12. Architecture changes this spike asks for (and what it does not)

**Adopted from the measurements:**

1. Chunk granularity stays a **measured** number, chosen by content budget, not by terrain cost. The prototype's own
   page runs 3 cells / res 9 / ring 3 as a *configuration under test*, not as a proposal.
2. The generation unit is a **cell of content**, not a chunk: content must be incremental, interruptible and cached, and
   a chunk build that would overrun the box must be able to stop between cells.
3. **LOD re-banding** is part of the cost of stepping one chunk (measured: 6 rebuilds per step at radius 2) and needs
   hysteresis before production.
4. Scene placement must be **ring-relative** (shortest signed offset from the focus chunk); fixed world placement breaks
   continuity at the antimeridian. This is a prototype finding, measured, not a preference.
5. Identity stays split exactly as the directive specifies; the permanent world identity never comes from a runtime
   counter, and a content revision is local to a chunk plus its halo.

**Not proposed:** no save-schema change, no change to `town.js` or `buildings.js`, no production streaming code, no
permanent visual cut. The M7 migration proposal in §8 is offered for approval, not applied.

**Open for the Director:** the content budget (how many plant/fungi instances a resident ring may hold) is the single
number that fixes the configuration. Spike 0 can report cost at any budget; it cannot choose the budget.
