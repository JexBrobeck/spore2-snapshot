# VISUAL-007 M6 — Continuous World: proposed architecture

> **Archive record**
> Revision: 1 · 2026-12-01 · basis `visual-006-m5-living-planet` at `0b5b950` (M5 R2 delivered)
> Status: **proposal submitted for independent audit.** Authorises no implementation. No code accompanies it.
> Companion: `ROADMAP-M6-M10.md` (the directive, the milestone set, the system inventory).
> Nothing below is implemented. The surface today is one focus cell; this document says how it would become
> continuous, and what has to be measured before any of it is built.

---

## 1. What the surface is today

Read from the code at `0b5b950`, not from memory:

| Fact | Where | Value |
|---|---|---|
| Planet grid | `sim.js` `this.W = W \|\| 144`, `this.H = H \|\| 72` | 144 × 72 = **10,368 cells**, 2.5° each |
| Cell semantics | `cells.js` `P.lat[j]`, `P.elev[k]` | Row-major, equirectangular; `k = j*W + i` |
| Sampling | `vis3d-surface-core.js` `elevAt`/`heightAtCell` | Longitude **wraps** (`wrapI`), latitude **clamps**, bilinear between cells |
| Window | `WINDOW_CELLS = 9` | 9 × 9 cells of *height* around the focus cell, 10 × 10 samples |
| World size | `SIZE = 44` scene units | the whole 9-cell window; one cell ≈ 4.89 units |
| Patch | `PATCH_W = 600`, `PATCH_H = 300`, `CROP = 0.8` | **one** cell's patch drawn across the entire 9-cell window; the outer 20 % is hidden so the wrap seam never shows |
| Focus | `vis3d-surface.js` `k = sn.focus` | set by the view (`setStructural`), **never** by movement |
| Ecology | `surfaceEcologyKey(P, k)` | vegetation, organisms, shoreline features are all keyed to the single focus cell |
| Rebuild key | `surfaceStructureKey(P, k, tier)` | changing `k` rebuilds the whole structural scene |

Two consequences that shape M6:

1. **The heights are already continuous across cells; the content is not.** The terrain mesh samples a
   9 × 9-cell neighbourhood through one wrapping, clamping interpolator, so a chunk built from the same sampler
   matches its neighbour *by construction*. But vegetation, organisms and shoreline treatment are generated for
   one cell and would visibly restart at every boundary if each chunk generated them independently.
2. **The visible world is one cell's content stretched over nine cells' relief.** Patch density today is
   600 px / 22.5° ≈ 26.7 px per degree of longitude. That is the fidelity baseline M6 must decide against.

The 217 ms build measured in M5 R2 is the *planet-wide* 768 × 384 raster for the globe, not per chunk. It is
context for the worker design, not the streaming budget.

## 2. Gap table

| Directive capability | Today | M6 must add |
|---|---|---|
| Stable planetary surface coordinates | cell index `k` only; no in-cell coordinate, no lon/lat contract | a `(lon, lat)` ↔ cell ↔ world-units conversion that is documented and tested at the wrap seam |
| Neighbour discovery | none — the window is fixed around `k` | chunk grid addressing with longitude wrap and latitude clamp |
| Camera translation across boundaries | camera is clamped inside one window; `k` never changes | a focus change that does not rebuild the visible world |
| Deterministic presentation | yes, within one cell | determinism must survive *which* chunks happen to be resident |
| Continuous terrain edges | yes numerically, untested at a chunk seam | a seam test: neighbouring chunks at equal LOD share edge samples exactly |
| Neighbouring vegetation/organisms | no | content keys derived from world position, not chunk index |
| Distance LOD | one tier per view | per-chunk LOD ring with crack-free transitions |
| View-dependent streaming | none | residency set driven by focus + velocity |
| Bounded allocation | one cell, bounded by construction | explicit caps: resident chunks, instances, textures, generation ms/frame |
| Safe unload/disposal | scene dispose on view change | per-chunk ownership + deterministic disposal, verified by leak count |
| Longitude wrap | heights wrap; patch hides the seam | walk across the antimeridian with no seam and no duplicate world |
| Polar behaviour | latitude clamps | a defined experience at the limit |
| Orbit↔surface selection | `cellFromSpherePoint` exists for globe → cell | the reverse: surface position → globe focus on exit |
| World identity across save/load | structural key includes the data fingerprint (M5 R2) | chunk keys must include world identity + fingerprint too |

## 3. Coordinates

One canonical coordinate, three representations, one conversion module:

```
SurfaceCoord = { lon: degrees in [0,360), lat: degrees in [-90,90] }
Cell         = { i = floor(lon/2.5) mod 144, j = clamp(floor((90-lat)/2.5), 0, 71) }
WorldUnits   = presentation space, origin at the chunk grid, 1 unit = SIZE/9 cells ≈ 4.89 units per cell
```

Rules, all testable:

- **Longitude is circular, latitude is bounded.** Every conversion normalises longitude modulo 360 and clamps
  latitude; no code path may produce `i = -1` or `i = 144`.
- **`k` is a storage detail, not an identity.** It addresses a cell in the recorded arrays; it must never be
  used as a building or feature identifier.
- **World units never leave the presentation layer.** They are stylised and are not reported as metres
  (the existing comment on `SIZE` already says this); converting them to geography happens only at the boundary.
- Conversion lives in one module (`vis3d-world.js` proposed) with property tests: `cell→coord→cell` is identity
  for all 10,368 cells, and `coord→cell` is stable at `lon = 0`, `359.99` and both poles.

## 4. Cell versus chunk — the directed design question

A cell is 2.5° of geography; a chunk is a unit of presentation. They are not the same thing, and the proposal is
that **one chunk holds 3 × 3 cells**, giving:

- **1,152 chunks** on the planet (48 × 24), of which a bounded ring is ever resident;
- **600 × 300 px per chunk at today's density** (26.7 px/degree), so M6 keeps the current look as its floor
  rather than its ceiling; a later quality tier can raise the patch to 1200 × 600 without changing the grid;
- **9 near chunks cover 9 × 9 cells** — exactly today's visible footprint — so the near ring is a like-for-like
  replacement, and the halo beyond it is what makes the world continuous.

Decision rule, stated so it can be audited rather than argued: the chunk must be large enough that
`crossing time > build time × ring depth` at the fastest supported movement, and small enough that a resident
ring fits the memory cap in §8. Both sides are measurable in spike 0 (§14); if the measured build time makes a
3 × 3 chunk too slow, the chunk shrinks to 1 cell and the resident ring grows — the architecture does not
change, only two constants.

**Why not one cell per chunk by default:** it multiplies generation and draw calls by nine for the same
visible area, and the current content density is about two plants per cell (168 plants across 81 cells in the
M5 R2 measurement). The expensive part of a chunk is not the height mesh — 100 samples today — it is content
placement, and its cost per cell is **unknown**; that is the first thing spike 0 measures.

## 5. Streaming

A focus-driven ring with explicit bounds:

- **Residency:** `R0` 3 × 3 chunks at full detail; `R1` the ring out to 5 × 5 at half detail (no small
  organisms); `R2` out to 7 × 7 as heightfield and water only. Total **49 chunks** resident, 4 % of the planet.
- **Build order:** nearest-first, one chunk per frame, hard time box (`≤ 4 ms` per frame for generation, unused
  budget carried forward). A chunk that cannot finish in its box is finished across frames rather than
  blocking.
- **Prefetch:** the frustum and the velocity vector bias the next chunk, so turning and walking both prefetch.
- **Cancellation:** a chunk whose key changes (planet switch, save load, fingerprint change) is abandoned before
  it is installed — the same rule M5 R2 already applies to the planet raster: *a field is installed only under
  the key it was asked for.*
- **No blocking on residency:** the player may enter an unloaded chunk; it renders as terrain-only until its
  content arrives. The alternative — freezing the camera at a boundary — is rejected because the directive
  requires camera translation across boundaries.

## 6. Continuity rules

Four rules, each of which prevents a specific visible defect:

1. **Geometry samples the authoritative arrays through one interpolator.** Chunks must call the same
   `heightAtCell` (wrapping, clamping, bilinear). A chunk must not sample its own cell range with edge
   clamping, or the seam becomes a ridge.
2. **Content keys are world coordinates, not chunk indices.** A plant's presence, species and jitter derive from
   a hash of `(worldId, lon, lat, kind)`. If generation is seeded per chunk, every boundary shows a density step
   and a repeated pattern — the classic streaming artefact.
3. **Features that straddle a boundary are generated by a sampler, not by a chunk.** Shorelines, rivers and
   reed bands follow the recorded fields (`P.elev`, `P.flow`), so they must be evaluated on a halo that extends
   into the neighbour, then clipped. M5 R2's shoreline rule is already a predicate over recorded leaf and stem
   traits; it can be evaluated per position instead of per cell.
4. **LOD transitions use skirts, not matched resolutions.** Adjacent chunks at different LOD produce cracks.
   Matching edge resolutions per pair is combinatorial; a downward skirt of one cell of height under each chunk
   edge is bounded, cheap and invisible at the fog distance.

## 7. Level of detail

| Ring | Extent | Heights | Content | Water | Notes |
|---|---|---|---|---|---|
| R0 | 3 × 3 chunks | full grid | full density, organisms, shoreline detail | full | today's look |
| R1 | 5 × 5 minus R0 | half grid + skirt | plants only, reduced density; no small animals | full | fog begins |
| R2 | 7 × 7 minus R1 | heightfield + skirt | none | flat | silhouette only, beyond fog far |

Organisms are **not** streamed as individuals beyond R1: they are presentation driven by authoritative
population records, and duplicating them at distance would both cost and imply facts the simulation has not
stated.

## 8. Bounded resources and disposal

- **Resident cap:** 49 chunks (9 full, 16 half, 24 silhouette). Hard cap, enforced by eviction, not by hope.
- **Per-chunk memory:** heights (100 floats), plant instances (tens), one shared patch texture *family* rather
  than one texture per chunk (a 600 × 300 RGBA patch is 720 KB; 25 of them would be 18 MB of duplication for
  content that is already in the planet arrays). Textures are generated on demand from the arrays and cached by
  content key with an LRU of 8.
- **Disposal:** each chunk owns a record of what it created (geometries, materials, instance buffers, texture
  handles). Eviction disposes exactly that record, in that order (M2's disposal-order lesson), and increments a
  counter the evidence reports. A test walks 40 chunks in a loop and asserts the resident count and the
  disposal count return to their starting values — the memory lifecycle Codex is asked to test independently.
- **Generation budget** is reported per frame (`built`, `skipped`, `ms`) so a regression is visible rather than
  felt.

## 9. Wrapping and poles

- **Longitude:** chunk `i` indexes modulo 48; the focus chunk walks across the antimeridian without a break.
  A chunk may be resident at `i = -1` mapped to `47`, and there must be exactly one instance of any world
  position on screen — the "duplicate world" failure is tested by walking a full circle and asserting the
  visited chunk set has 48 distinct entries.
- **Latitude:** the recorded grid clamps. The proposal is a **hard stop with a visible cap**: the camera may
  approach the limit, the terrain continues to the last row, and beyond it the horizon shows the polar cap
  rather than an open seam. This is the least inventive behaviour that does not require polar projection
  geometry, and it is reversible if the Director prefers a different treatment (roadmap question 2).

## 10. Orbit ↔ surface selection

`cellFromSpherePoint(point, W, H, 1)` already converts a globe point to a cell (used at `vis3d.js:845`), and
`spherePointFromCell` gives the inverse. M6 uses both as the single conversion pair:

- **Descent** starts at the selected cell's centre, expressed as a `SurfaceCoord` and then as a camera pose in
  the chunk containing it, so the descent's landing point is the point the player selected — the wash and
  heading work from M5 R2 then applies unchanged.
- **Ascent** converts the player's `SurfaceCoord` to a sphere point and focuses the globe there, so returning to
  orbit lands the player where they were standing rather than at a remembered camera.
- A test asserts round-trip consistency for 200 sampled coordinates: `sphere→cell→coord→sphere` is within one
  cell's angular size.

## 11. World identity

A chunk key must be at least as strict as what M5 R2 already does for the planet raster:

```
chunkKey = worldId | fingerprint(P) | chunk(i,j) | lod
worldId   = planet ordinal in the save + planet seed + save generation counter
```

- `fingerprint(P)` is the existing five-array data hash from `vis3d-geo.js`; it changes when a save is loaded
  over a world or when a planet is replaced, which is precisely when stale geography must be discarded.
- A save/load must reproduce the same `worldId` for the same planet, so the player's position survives without
  re-deriving it from the camera.
- **Nothing in the chunk key may be a cache of the previous world** — the M5 R2 defect (a field installed under
  a key that no longer described it) is the exact failure this section exists to prevent.

## 12. The simulation boundary

The directive's hard rule — loading, unloading, observing or moving must not advance or mutate the simulation —
is enforced structurally, not by convention:

- The streaming controller reads the planet arrays and never writes them; it holds no reference to the
  simulation's `rand()`.
- A focus change updates presentation state only (`k` in the view snapshot), never `P.year`, `P.geoYears`, or
  any settlement record.
- **Acceptance test:** hash the planet (`Saves.hash`) before and after a scripted traversal of 40 chunks
  including a wrap and a save/load, and assert equality. This is the mechanism that makes "no unauthorised
  mutation" checkable rather than asserted.

## 13. Seam to M7 — buildings

M6 makes the ground continuous; M7 must make the buildings on it persistent. The architecture for M7 is
deliberately **not** specified here beyond the seam, because the directive requires its own audit, but three
findings from §3 of the roadmap constrain it and are worth recording now:

- **Placement can stay derived.** `town.js` already computes house and public-building placement
  deterministically from `(st.id, P.p.seed)` and record order. In 3D that becomes a town-local frame anchored at
  the settlement's `SurfaceCoord`, quantised to the chunk grid. Stability then depends on the layout function
  being a pure function of its inputs — a property that can be tested today, before any M7 code exists.
- **Identity needs a decision.** Index identity is stable only because nothing splices the arrays. The proposal
  will be: pin it with an explicit contract and a test (cheap, no schema change), and raise an explicit
  identifier as a schema change for authorisation only if a later milestone needs to reorder records.
- **Geometry is not state.** A building's mesh is reconstructed; its state (`st.homes[].s`, `d`, `v`, `y`;
  `st.parts[].ruin`) is authoritative and already saved. M7 should therefore be able to reach persistent
  buildings **without touching the save format at all** — which is the single most important constraint the
  Director set.

## 14. Spike 0 — what must be measured first

No streaming code before these numbers exist:

1. **Content generation cost per cell** (`placeVegetation` and shoreline rules over one cell), so the chunk size
   in §4 is decided by measurement rather than by this document.
2. **Mesh cost per chunk** at the proposed resolutions, and the draw-call count for 9 / 25 / 49 chunks.
3. **Patch generation cost** at 600 × 300 and at a candidate higher tier, including upload stalls (the M5 R2
   texture-stall question, now per chunk rather than per planet).
4. **Frame time** at 9, 25 and 49 chunks on the cloud host, reported as medians with the harness's own
   limitations stated — the cloud browser is not player hardware.
5. **Memory after 40 walk-and-evict cycles**, from the counters in §8.

## 15. Test matrix proposed for Codex

| Area | Test | Pass condition |
|---|---|---|
| Coordinates | `sphere→cell→coord→sphere` over 200 samples | within one cell's angular size |
| Seam continuity | adjacent chunks at equal LOD | shared edge samples equal to the bit |
| Seam continuity | LOD step across a boundary | no gap visible in a rendered capture; skirt covers |
| Cross-tile navigation | scripted walk across 40 chunks incl. wrap | no rebuild of the visible world; no duplicate instance |
| Antimeridian | walk a full circle | 48 distinct chunk columns, one world |
| Poles | walk to the latitude limit | defined stop, no seam, camera recoverable |
| Streaming performance | 9/25/49 chunk rings | frame medians reported; budget respected |
| Memory lifecycle | 40 load/unload cycles | resident and disposal counters return to baseline |
| Simulation boundary | planet hash before/after traversal | identical |
| World identity | save, load over a different planet, return | chunks rebuilt under new worldId; no stale geography |
| Orbit↔surface | select cell A, descend, ascend | globe focused on A; position preserved |
| Determinism | same world, two sessions, same chunk | identical heights, plant count, species histogram |

## 16. Acceptance mapping (directive §8)

| Requirement | Where this architecture answers it |
|---|---|
| Stable geographic coordinates | §3 |
| Seamless neighbouring terrain | §6 rules 1 and 4, §15 seam tests |
| Stable building identities | §13 (M7 decides; seam constrained now) |
| Persistent building placement | §13 (derived, deterministic, anchored at a `SurfaceCoord`) |
| Correct save/load restoration | §11 |
| Correct settlement ownership | out of scope here; M7 reuses `st.sp`/`realm` |
| Correct world identity | §11 |
| Deterministic presentation | §6 rule 2, §15 determinism test |
| No unauthorised simulation mutation | §12 |
| Bounded memory and rendering costs | §5, §8 |
| Reliable resource disposal | §8 |
| Responsive desktop and mobile interaction | §5 time box, §14 measurements; mobile ring reduced to R0+R1 |

## 17. Risks

1. **Content generation is the real cost, and it is unmeasured.** If a 3 × 3 chunk takes 30 ms, the design must
   shrink chunks *and* the ring; the document is written so that this changes constants, not structure.
2. **The patched-texture approach may not survive streaming.** One texture per chunk is 720 KB; 25 is
   duplication. If sharing by content key proves complex, the fallback is vertex-colour terrain plus decals —
   a look change that needs the Director's eye, not an engineering decision.
3. **Fog is load-bearing.** The ring design leans on fog to hide R2; if the artistic direction wants long views,
   the ring must grow and the budget with it.
4. **A second world representation is the classic way continuity is faked.** The player must never see a
   repeated cell or a stitched seam; §9's one-world tests exist to catch exactly that.
5. **Chunk keys are where stale geography hides.** M5 R2 found and fixed one instance of this at planet scale;
   at chunk scale there will be more opportunities, so the fingerprint is mandatory in the key.

## 18. Decisions requested before implementation

1. Exploration extent: bounded ring (recommended) or full circumnavigation.
2. Polar treatment: hard stop with cap (recommended) or something else.
3. Chunk size: accept the §4 decision rule and let spike 0 set the constant, or fix 3 × 3 cells now.
4. Whether a distance LOD of a settlement (blockout) is acceptable for M7, or every settlement must be fully
   built in 3D from the start.

## 19. What this document does not claim

- No part of M6 is implemented. The surface remains one focus cell with one cell's content stretched over nine
  cells' relief.
- The numbers quoted from the code are facts about `0b5b950`; the numbers in §4, §5 and §8 are proposed bounds,
  not measurements, and §14 says how each becomes one.
- No save-format change, no acceptance-threshold change, and no claim that the biological observation
  experience and the exploration experience already share a camera contract.
