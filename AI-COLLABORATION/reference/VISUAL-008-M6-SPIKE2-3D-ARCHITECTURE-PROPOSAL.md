# VISUAL-008 — M6 Spike 2: proposed 3D architecture (prepared, not implemented)

**Status:** **proposal, implemented as an experimental spike on `m6-spike-2`** (implementation `94717e5`; results in `VISUAL-008-M6-SPIKE2-3D-LANDSCAPES.md`). The proposal text below is left as written for review; §7 records where the delivered spike departs from it and why. No production file, no threshold and no budget was changed to produce this
document. It states how Spike 1's measured streaming and presentation rules map onto the existing 3D production biological
models, what would have to be measured, and in what order, if the Director authorises Spike 2.
**Inputs:** Spike 1 Revision 2 (`m6-spike-1`, this branch) for LOD, residency and representation rules; Spike 0
(`spike0/world.js`, `spike0/residency.js`) for the coordinate, chunk and pool contracts; the production surface
(`vis3d-surface-core.js`, `vis3d-surface.js`, `vis3d-models.js`) for every biological form that would be drawn.
**Canonical `main`:** `be6c610`, untouched. Nothing here is merged or deployed.

---

## 0. What Spike 1 established that Spike 2 can rely on

| Property | Where it is measured |
|---|---|
| LOD hysteresis with `coarser 0`, `maxSlack 1`, oscillation rebuilds 15.6 → 0.2 per step | `VISUAL-008-M6-SPIKE1-LIVING-LANDSCAPES.md` §3, bench `A` |
| Ring residency bounded at the wanted count in every traversal, at the antimeridian and under restricted caps | §3, §11.5, bench `A2` |
| Incremental, interruptible, deterministic content per cell from the **production** placement functions | §4, suite |
| Two independent residency bounds (full records vs individuals), with compact per-cell summaries | §11.1 |
| Coverage-preserving presentation: individuals + residual stands + stands + impostors, `doubleCounted 0`, `represented = authoritative` | §11.3 |
| Replacement-safe source lifecycle and local `revise` | §11.4 |
| Dirty-driven rebuilds; stage-separated costs; worst cases recorded and **no** frame-budget claim | §11.6 |

Those are the rules. Spike 2's new problem is geometric: **what each of those rules draws in 3D**, at what triangle and
draw-call cost, and whether the result is still a landscape rather than a point cloud.

## 1. Constraints carried into the proposal

- Target quality is a **beautiful, continuous, inhabitable alien landscape**, not an instance count. Acceptance is visual
  continuity and biological fidelity first, count second.
- **Every biological form must come from the existing models**: `S.placeVegetation(P, k, tier)` and `S.placeFungi(P, k,
  tier)` for placement, `plantGeometry` / `fungusGeometry` / `animalGeometries` for shape, `S.modelSpec` and the species
  descriptors for identity. No new art direction, no substitute flora.
- The **authoritative simulation is never written to**. Presentation reads `P` and cell content; placement is a pure
  function of (seed, cell, tier). Camera position, budget and level never enter it.
- No save-format change, no production streaming integration, no threshold change, no permanent budget selection. All
  numbers below are experiments.
- Spike 1's measured CPU costs are the reference ceiling for per-rebuild work, and they are **not** frame times.

## 2. Proposed architecture

```
camera (walker, wrapped lon/lat)
  └─ cell ring, per-cell LOD band with hysteresis            ← Spike 1 lod.js, unchanged rules
       └─ content generator per cell                          ← Spike 1 content.js, unchanged lifecycle
            ├─ full placement records (bounded: candidateBudget)
            └─ per-cell summary (always resident)
                 └─ presentation, per cell and band           ← Spike 1 present.js rules
                      ├─ near  : individual instanced meshes  ← plantGeometry / fungusGeometry, production geometry
                      ├─ mid   : stand geometry (merged, low-detail)  ← same geometry, `leaf` low, instanced per stand
                      └─ far   : impostor cards               ← silhouette() rendered once per species
                           └─ scene assembly, fog and occlusion blend
```

Five modules, each with a single responsibility. The first three are Spike 1 code with 3D draw calls in place of 2D marks;
the fourth is new and is where the risk lives; the fifth is existing production surface code, reused.

### 2.1 Cell ring and residency (reuse, no new rule)

Spike 1's walker is reused as-is: chunk grid, ring radius, wrapped longitude, latitude clamp, hysteresis margin, dirty
signature, `settle()`. Spike 2 does **not** re-litigate LOD; it consumes per-cell bands.

### 2.2 Content (reuse, no new rule)

`content.js` stays the only place that calls the production placement functions. Spike 2 changes one thing: the descriptor
it retains also carries the **geometry key** the renderer needs (species id plus the form key production already computes:
`sp.id + JSON.stringify(sp.L) + leafType + mode + diet`), so a cell's instances can be grouped into draw calls without
re-deriving species identity per frame.

### 2.3 Presentation levels in 3D

The three levels stay exactly the levels the Director approved; only their geometry changes.

| Level | 2D prototype (Spike 1) | Proposed 3D (Spike 2) | Cost driver |
|---|---|---|---|
| near | one mark per plant/fungus | **one `InstancedMesh` per (cell, species)** using the production `plantGeometry`/`fungusGeometry`, exactly as `vis3d-surface.js` already does for a single patch | instances × triangles per instance |
| mid | stand with count and centre | **one merged stand geometry per (cell, species)**: the species' own geometry at reduced `leaf` detail, instanced `n` times inside the stand radius, or a single baked clump mesh when `n` is small | stands × instances inside each |
| far | impostor patch | **`silhouette()` of the species, rendered once into an atlas, drawn as crossed cards per (cell, kind)**; colour from the species record | cards × 2 quads |
| residual | residual stand per excluded group | the same stand geometry, carrying the exact excluded population, so a budget-starved near cell still shows a forest of smaller trees rather than a hole | stands |

**Continuity between levels is the acceptance question.** The proposed rule: a cell's level change may not change the
*population* it shows (Spike 1 guarantees this numerically), and the mid and far forms must be derived from the same
geometry as the near form (decimated or silhouetted, never a different plant). Blend window at each threshold edges with the
existing `POP_MARGIN` hysteresis; foliage colour, height class and dominant species must match across the switch.

### 2.4 Triangle and draw-call model (arithmetic, not measured)

Production already declares per-patch ceilings in `vis3d-surface-core.js` `BUDGETS`, for one patch at the high tier:
vegetation 52,000 triangles / 6 calls, fungi 12,000 / 3, terrain 10,000 / 1, total 135,000 / 48. Spike 2 does not invent new
ceilings; it asks what a **ring of cells** costs under them:

| Cells in ring | Source | Vegetation triangle ceiling (arithmetic) | Draw calls (vegetation + fungi) |
|---:|---|---:|---:|
| 49 (radius 3, 1 cell per chunk) | 49 × 52,000 | 2.55 M | ≤ 441 |
| 441 (Spike 1's radius-3 ring, 3 cells per chunk) | 441 × 52,000 | 22.9 M | ≤ 3,969 |

Both are far beyond any real frame budget, which is exactly why the LOD bands — not the ring size — are the load-bearing
mechanism: only the nearest cells may be at the high tier, and the ring's outer half is mid or far. **These numbers are an
argument for measuring, not a proposal**: no triangle count in this document is a measurement, and Spike 2's first
deliverable must be real per-band triangle counts from the production geometry.

## 3. What Spike 2 would have to measure (and does not yet)

| Quantity | Why it decides the design | First instrument |
|---|---|---|
| Triangles per band, per cell, per species | the whole LOD argument | count from `geometry.index.count / 3` × instances at build time |
| Draw calls per band and per cell | instancing grouping is the only lever | count of `InstancedMesh` per rebuild |
| CPU build cost of a 3D cell (geometry merge, instance matrices) | Spike 1 measured placement only (0.007–0.019 ms/cell); 3D assembly is new | `performance.now()` around the per-cell builder |
| Upload cost of instance and atlas buffers | the cost that does not appear in CPU totals | per-frame `renderer.info` deltas |
| Frame time on target hardware | the only frame claim that matters | external profiling, Windows and integrated GPU |
| Visual continuity across each level switch | the acceptance criterion | captures at each threshold, before/after |

Until those exist, **no frame budget, no triangle budget and no mobile claim can be made**, and Spike 2 must not be
described as fast.

## 4. Proposed work order (each step gated on its own measurement)

1. **Single-cell faithfulness.** Draw one cell's plants and fungi with the production geometry through the Spike 1 content
   pipeline; capture it; assert population identity against `authoritativeCounts()`. Exit: the 3D cell shows exactly the
   recorded population, at the recorded positions.
2. **Ring of near cells.** Draw a radius-3 ring all at the individual level, deliberately over budget; measure triangles and
   calls. Exit: a measured triangle/call figure per cell and per species, and a measured frame cost with the overrun visible.
3. **Bands.** Introduce mid stands and far impostors, with hysteresis, and measure the triangle/call curve per band.
   Exit: the same landscape at each band choice, with the cost curve, and captures showing whether the switch reads as a
   change of detail rather than a change of place.
4. **Residency under pressure.** Apply both Spike 1 budgets to the 3D representation; verify `represented = authoritative`
   still holds and that a starved near cell shows residual stands instead of a hole. Exit: the Spike 1 coverage counters
   reproduced in 3D, with captures.
5. **Traversal.** Walk, oscillate at a boundary, cross the antimeridian. Exit: the Spike 1 resident/reband/settle invariants
   hold in 3D, with captures at each stop, plus measured per-step CPU.

Only after step 5 does "is this a landscape a player could inhabit" become an answerable question, and it is answered by
looking, not by counting.

## 5. Risks and open questions for the Director

| Risk | Why it matters | Proposed handling |
|---|---|---|
| Ring × per-cell ceiling is enormous (§2.4) | the naive ring is impossible | bands must carry the design; step 2 measures the overrun before anything is tuned |
| Mid-level stands can look like a different forest | this is the failure the audit named for 2D, and 3D makes it more visible | stands derived from the species' own geometry, same palette, same height class; captured at each threshold |
| Impostor art is a placeholder today | the far horizon is most of the screen | silhouette from real geometry, per species; reviewed by the Director as art, not as a counter |
| Polar clamp inherited from Spike 0 | a planet you can walk around must not have a wall | unchanged limitation; spherical navigation is a separate decision |
| Geometry cache growth across a circumnavigation | instanced meshes and merged stands accumulate | same eviction discipline as Spike 1 cells, measured in step 4 |
| Triangle budget selection is the Director's number | no permanent budget may be picked here | steps 2–3 produce the curve; the choice is made from it |

## 6. Explicit non-goals for Spike 2 as proposed

- No production integration, no `main` merge, no save-format change, no threshold or budget selection.
- No new biological art: only the existing models, decimated or silhouetted.
- No animals, water transitions, settlements or weather in the spike's first five steps (all are existing systems with their
  own contracts; adding them would blur the measurement).
- No frame-budget claim of any kind until step 2's measurement exists.
- No change to `spike0/world.js` or `spike0/residency.js`; the geographic and simulation non-mutation contracts stay as
  delivered.

---

*Prepared as the Spike 2 deliverable required by the Revision 2 directive ("prepare — but do not implement"). It contains no
implementation, no measurement of 3D rendering, and no production change.*

---

## 7. Implementation status (added when the spike was delivered)

The proposal above was written before the spike; this section says what actually happened, without rewriting the plan.

**Implemented.** The navigable page (`spike2/index.html`), the geography frame (`planet.js`), the ground, the population placement (`pop3d.js`), the scene and its resource accounting (`scene.js`), the tree crown builder (`crowns.js`), and the eight captures plus the bench are on `m6-spike-2` at `94717e5`. 62 new checks and the 202 Spike 1 checks pass.

**Departed from the proposal.**

1. **The ground is a single camera-centred geodesic disc, not chunked LOD with skirts.** Measured on the real planet, a coarse chunk edge beside a fine one separated by up to 1.46 scene units; a skirt deep enough to cover that is a visible wall at every boundary. One indexed mesh removes the boundary instead of covering it, and its ring spacing (0.015 → 0.753 cell) provides the camera-relative detail the chunk ring was for.
2. **Detail is camera-relative by ring spacing at fixed topology, not by triangle-count LOD.** 4,416 terrain triangles are cheap next to 300–600k population triangles; the topology change bought nothing that the seam cost did not spend twice.
3. **Tree geometry is a spike-local opt-in (`crowns.js`).** The production flat crown disc does not read at eye height. Species, parts, colours and placement are unchanged.
4. **`spike1/present.js` gained optional `nearMax`/`midMax` bands** (2.5 / 5.5 cells) so an eye-level camera sees individuals near it. Defaults are untouched and the Spike 1 suite re-verifies them.
5. **Packed candidate storage was not investigated.** It remains an open question; this spike claims nothing about it.

**Still not answered by the spike.** Real-hardware frame pacing, GPU memory, automated page gates, video motion evidence, player collision, responsive mobile HUD, and a lighting decision for canopy interiors. The report's §6 and §7 enumerate them rather than closing them.

---

## 8. Revision 2 status (geographic integrity, fidelity, exploration)

Revision 2 of Spike 2 is on `m6-spike-2`. It is still an isolated experiment; acceptance is withheld and no production
integration is proposed.

**What Revision 2 did that this proposal did not plan for.**

1. **The terrain is no longer rebuilt on a cell crossing.** The proposal's disc was re-anchored when the focus cell changed,
   which resampled the whole surface and could shimmer. Revision 2 keeps one persistent disc and re-anchors it every frame on
   the *continuous* focus, using the exact rotation `dir = cosδ·up + sinδ·(cosθ·north + sinθ·east)`. 200 consecutive
   re-anchors rebuild nothing, and the re-anchored disc equals a fresh build at the same focus.
2. **Placement is on the rendered triangle, not the analytic field.** `terrain.renderedRadiusAt` is now the single ground
   query for vegetation, animals and the observer, which removes the hover/sink between what is drawn and what is stood on.
3. **The geographic frame is exact.** The direct geodesic is solved in 3D, and heading is transported along it, so the
   antimeridian and a full circumnavigation are continuous in the frame rather than in a clamped bearing.
4. **Packed candidate storage was investigated and not adopted.** Object 207.9 B/record retained, packed 31 B, hybrid 9.95 B
   over 11,913 real records with `heapUsed + arrayBuffers` measured under `--expose-gc`; read-back is identical and packed
   regeneration byte-identical. The ranking, eviction and replacement behaviour — not the byte count — is why the object
   layout stays in the page.
5. **Animal residency is an architecture, not an implementation.** `patchres.js` defines disjoint 9-cell tiles with one
   deterministic anchor each and a 9-cell residency window; identity, migration and CloseUp behaviour remain open.

**What this proposal got wrong.**

- It treated the crown disc as an art problem ("decimated or silhouetted"). At eye level the disc is a *geometry* problem:
  a crown whose thickness comes from its width hangs into the walker. Revision 2 derives thickness from the plate's own
  height and adds skeleton, twigs and leaf cards, at three detail levels.
- It assumed a rebuilt terrain disc was cheap enough to ignore. It was 3–17 ms per crossing and visible on steep ground;
  continuous re-anchoring is 0.4 ms p50.
- It left the mobile HUD as "responsive CSS". At 390 px a stats panel covers the scene; Revision 2 hides it behind a chip and
  a Places dock, and the dock hides the pad while open.

**Still not answered.** Dense forest interiors are not readable at 1.35 or 5.6 u; a dark water band at a coastal pose is
undiagnosed; distant vegetation is a density mass rather than trees; repeated traversal does not reproduce the same mesh
signature; GPU timing and hardware frame pacing are unmeasured; the polar clamp remains. The report's §18 lists all of them.
