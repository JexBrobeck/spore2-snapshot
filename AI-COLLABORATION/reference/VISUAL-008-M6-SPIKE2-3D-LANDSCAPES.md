# VISUAL-008 — M6 Spike 2: the 3D living landscape

**Authorization:** M6 Spike 2 Development Authorization, issued by the Independent Auditor. Experimental development only.
**Predecessor:** M6 Spike 1, Revision 2 — `ee3d925` (`m6-spike-1`).
**Branch:** `m6-spike-2`, derived from `ee3d925`. Not merged. `main` untouched, no production renderer integrated.
**Implementation commit:** `94717e5` — *M6 Spike 2: a navigable 3D living landscape on the recorded planet*.
**Delivery commit:** the commit that adds this report, the register entry and the proposal status (see the branch head).
**Status:** delivered for independent review. **Not self-accepted.**

---

## 0. What this spike is, in one paragraph

Spike 1 proved that the planet's population could be ranked, banded and represented in 2D without losing a plant. Spike 2 asks the next question: can the same authoritative population be **stood in**? The answer delivered here is a navigable third-person-scale landscape on the recorded planet — continuous ground under the observer, plants, fungi and animals drawn as 3D geometry at their recorded positions, a camera that walks and rises, and a browser page that measures itself. It is a working prototype with real visual defects, and §7 says what they are.

---

## 1. Requirement matrix

| Requirement | Status | Where it is evidenced |
| --- | --- | --- |
| A. Continuous terrain | **Met** | `spike2/terrain.js`; one indexed disc, 2,305 vertices, 4,416 triangles |
| A. Camera-relative detail | **Met, by ring spacing not triangle budget** | ring spacing 0.015 → 0.753 cell over 12 rings (tested monotonic) |
| A. Hills, valleys, coasts, biome transitions | **Partially met** | visible in `c2`, `c4`, `c5`; the planet's relief near the forested coast is low (±3 units) |
| A. No visible cracks between detail levels | **Met by construction** | one mesh, every interior edge shared by exactly two triangles (tested); no skirts |
| A. Deterministic geographic identity | **Met** | byte-identical rebuilds (tested); no RNG in terrain |
| A. Seam and high-latitude traversal | **Met** | antimeridian and 84°N focuses finite and continuous (tested) |
| B. Recognisable 3D plants, fungi, animals | **Partially met** | plants/fungi from the production model; tree crowns thickened by a spike-local builder (`crowns.js`); animals from the production 13-part kit |
| B. Variation from authoritative records | **Met** | placement, species, scale, colour all from `modelSpec` and the planet's records |
| B. Dense, sparse, mixed | **Met** | presets select cells from recorded cover; `c1`, `c3`, `c5` |
| B. Individual → stand → distant transitions | **Met** | 2,000 / 258 / 107 in the delivery frame, accounting exact (tested) |
| B. Spike 1 accounting invariants | **Met** | represented = authoritative, `doubleCounted 0` (tested and on the HUD) |
| B. No popping, flickering, regeneration | **Partially met** | population is stateless per rebuild and identical on return; the **terrain disc resamples on a cell crossing**, which can shimmer on steep ground; no geo-morph |
| C. Intuitive navigation | **Met** | WASD / arrows, drag-look, Q/E altitude, run modifier, touch pad |
| C. Elevated and ground-level | **Met** | eye 0–7.5 units above ground |
| C. Continuous movement | **Met** | walk-through of 1.5 s at run speed in `c6`; positions continuous, orientation preserved |
| C. Mobile-compatible demo | **Partially met** | `c7`: 390×844, touch pad works; the stats panel is hidden for the capture because at that width it covers the scene |
| C. Orientation preserved | **Met** | heading is geographic, not camera-relative; the frame is rebuilt from the walker each frame |
| D. Instanced rendering | **Met** | one InstancedMesh per (level, species); 20 instanced meshes, 2,355 instances |
| D. Geometry and material reuse | **Met** | geometry cache keyed by species form; six shared materials, one card texture |
| D. Explicit ownership and disposal | **Met** | every geometry/instance mesh counted; replacement disposes 1,118 objects and leaves 2 (tested) |
| D. Packed candidate storage investigation | **Not done in Spike 2** | Spike 1 already holds candidates as full records + aggregates; Spike 2 changed nothing there and did not investigate further packing (honest gap) |
| D. Incremental generation | **Met for population, not terrain** | content generator steps under a 4 ms budget; terrain is rebuilt atomically per cell crossing (measured 3.1 ms p50) |
| D. Avoid synchronous cold entry stalls | **Partially met** | population is incremental; the first terrain disc build is 3–17 ms on this host and the page paints a loading state |
| D. Independent candidate/presentation budgets | **Met** | carried unchanged from Spike 1; both exposed in the HUD and the bench |
| E. CPU generation time | **Measured** | bench `stages.population`, `stages.terrain`, `timing.*` |
| E. Ranking/presentation construction | **Measured** | `timing.rank`, `timing.population` |
| E. Render submission time | **Measured indirectly** | the page times update+`renderer.render` as `cpu`; draw submission is not separable from that on this host |
| E. Frame distribution p50/p95/p99/worst | **Measured, throttled** | §4; the cloud browser caps rAF, so this is not hardware pacing |
| E. Draw calls, triangles | **Measured** | 20–36 calls, 306k–646k triangles depending on the view |
| E. Residency | **Measured** | 2,000 individuals / 258 stands / 107 cards; 289 content cells |
| E. Memory | **Measured where the platform exposes it** | attribute bytes and `performance.memory` JS heap; no GPU memory figure |
| E. Disposal after replacement | **Measured** | 1,118 disposed, 45 → 2 live, epoch advanced |
| E. Environment recorded | **Met** | §4 records UA, ANGLE renderer, viewport, and says plainly it is a shared VM |
| F. Eight captures | **Provided** | `spike2/renders/c1..c8` |
| F. Motion evidence | **Provided, weak** | four consecutive walk frames (`motion-0..3`); no video |
| G. Preserve 202 Spike 1 checks | **Met** | 202/202 |
| G. Targeted Spike 2 tests | **Met** | 62 checks, `tests/t_m6_spike2.js` |
| G. Deterministic regeneration | **Met** | disc byte-identical; population layer identical for identical input |
| G. Stale-generation rejection | **Met for the generator contract** | epoch advance, built and queued state dropped, repopulation from the new source (tested). The defensive `staleRefused` path is unreachable through the public API because every cookie change clears the queue; Spike 1's suite exercises the refusal itself |
| G. Population conservation | **Met** | tested at all three levels |
| G. Resource cleanup | **Met** | tested (disc disposed on clear/replacement; renderer geometries return to 2) |
| G. Unexecuted tests documented | **Met** | §6 |
| G. No simulation/save/hash changes | **Met** | simulation fingerprint identical before/after (tested); no save or hash file touched |

---

## 2. Architecture as built

### 2.1 The ground is one disc, not a chunk ring

The first Spike 2 build was chunked: 6-cell chunks at three resolutions, with skirts across the seams. It was measured and rejected.

`seamBetween` on the real planet found a **1.46 scene-unit separation** between a lod-1 edge and its lod-2 neighbour. The cause is not a bug: a one-cell coastal rise-and-fall disappears between coarse samples, and linear interpolation across it is wrong by up to that amount. A skirt deep enough to cover 1.46 units is a 1.5-unit wall at every chunk boundary — the screenshots showed exactly that, as orange ledges and dark vertical bands. Stitching would remove the crack but not the wall.

The replacement is a **single indexed geodesic disc** centred on the observer's cell:

- 12 rings at 0.45, 0.9, 1.45, 2.15, 3.05, 4.2, 5.7, 7.7, 10.2, 13.4, 17.4 and 23 simulation cells;
- 192 segments on every ring, so the same segment count covers a growing circumference and **spacing grows with distance** — 0.015 cell at the observer's feet, 0.753 cell at the rim (112 scene units, beyond the horizon even at the highest eye);
- 2,305 vertices, 4,416 triangles, **one draw call**, no skirt, no LOD switch;
- each vertex's radius is `R + worldY(heightAtCell(...))` at its own coordinate, so the mesh *is* the record (worst error 5.7 × 10⁻⁶, tested);
- normals from finite differences on the same field, oriented away from the centre;
- colour from the recorded biome, relief, slope and ice — no new biome is invented.

Because every ring shares its vertices with the ring inside and outside it, **there is no internal boundary anywhere in the ground** for a crack to open at. That is a topological property, and it is what the test asserts: every interior edge belongs to exactly two triangles, and only the outer rim is open.

The cost of this choice: the disc is rebuilt **atomically** when the observer crosses a cell boundary (p50 3.1 ms, worst 6.7 ms over three builds in the bench; 17 ms worst in the live HUD). That is a visible hitch if it lands inside a frame, and it resamples the tessellation, which can shimmer on a steep slope. §7 keeps it as a limitation; §8 recommends the fix (a morphing clipmap or a stitched edge ring).

### 2.2 The population is Spike 1's, placed on a sphere

`spike1/content.js`, `budget.js` and `present.js` are reused; nothing about *which* organism stands where was re-derived. `spike2/pop3d.js` does only three things:

1. maps a placement's cell-local `(x, z)` (production's 9-cell scatter window, divided by `SIZE`) into continuous cell coordinates, then onto the sphere;
2. takes `y` from the recorded ground at that coordinate;
3. builds the quaternion that stands a plant on the local normal, then applies the placement's yaw.

Individuals, residual stands, intermediate stands and distant cards come from `present.build`. `present.js` gained **optional** `nearMax`/`midMax` bands (2.5 and 5.5 cells) so an eye-level camera sees individuals near it and stands further out; the defaults are still `NEAR_MAX`/`MID_MAX` (6 / 18), and the Spike 1 suite re-verifies them.

Animals are not part of that accounting. Spike 2 does what the production surface does: one live `CloseUp.Patch` anchored at the observer's cell, re-anchored when the observer moves more than 2.5 cells, and its agents drawn with the production 13-part geometry kit, instanced.

### 2.3 Trees

The production broadleaf crown is a single flat `disc`. From an orbit camera that reads as a canopy; from eye height it reads as a stack of green plates, which is what the first captures showed. `spike2/crowns.js` is a spike-local, opt-in builder that draws a `disc` part as three thinning discs plus five rim clusters. Species, part positions, scales and colours still come from `modelSpec`; only the geometry of that one shape changes. Fungi and non-tree plants keep the production geometry exactly. It is **not** wired into the production renderer.

---

## 3. What was measured, and how

Two instruments, kept apart:

- **Node** (`node tests/t_m6_spike2.js`) — pure geometry and accounting. No browser, no GPU.
- **The page itself** (`window.__spike2.bench()`, saved as `spike2/bench-results.json`) — Three.js build, draw submission, rAF interval and in-page CPU.

### 3.1 Terrain (Node + page)

| Quantity | Value |
| --- | --- |
| Rings / segments | 12 / 192 |
| Vertices / triangles | 2,305 / 4,416 |
| Terrain attribute bytes | 135,972 (0.13 MB) |
| Disc build, 3 rebuilds | p50 3.1 ms, p95 6.7 ms, worst 6.7 ms |
| Live disc build over the session | avg 6.7 ms, worst 17 ms |
| Vertex radius vs recorded field | worst 5.7 × 10⁻⁶ |
| Interior edges shared by two triangles | all of them (6,528); 192 rim edges |

### 3.2 Population and the 3D layer (Node)

| Quantity | Value |
| --- | --- |
| Authoritative candidates | 28,052 records (delivery frame, cell 62,25) |
| Represented | 28,052 — equal, `doubleCounted 0` |
| Individuals / stands / cards | 2,000 / 258 / 107 |
| Near groups / stand groups | 9 / 10 |
| Sampled individual height error | 2.8 × 10⁻¹⁴ over 2,000 items |
| Presentation build | 0.6–3.9 ms depending on the frame |
| Ranking | 0.6–1.0 ms |

### 3.3 Submitted frame (page)

| View | Draw calls | Triangles |
| --- | --- | --- |
| Dense forest edge (desktop) | 23 | 378,377 |
| Mixed, elevated | 34 | 550,035 |
| Coast | 13 | 59,913 |
| Bench pose, terrain only rebuilt | 23 | 486,348 |

Population geometry dominates: terrain is 4,416 of those triangles.

### 3.4 Frame distribution (page, `bench-results.json`)

| Sample | p50 | p95 | p99 | worst |
| --- | --- | --- | --- | --- |
| Idle interval | 133.3 ms | 150.1 ms | 366.6 ms | 366.6 ms |
| Walking interval | 50.1 ms | 133.4 ms | 150.0 ms | 150.0 ms |
| Turning interval | 50.0 ms | 50.1 ms | 66.6 ms | 66.6 ms |
| Idle CPU (update + submit) | 0.40 ms | 0.50 ms | 0.50 ms | 0.50 ms |
| Walking CPU | 0.60 ms | 8.80 ms | 23.60 ms | 23.60 ms |

**Read these as what they are.** The rAF interval is the cloud browser's, and it is visibly throttled (50 ms quantisation, 250–366 ms spikes on an idle scene). The CPU figure is the page's own update-and-submit time. Neither is a hardware frame time, and the walking p95/p99 CPU is the terrain disc rebuilding on cell crossings, not steady-state cost.

**Environment (recorded, not claimed as representative):** Chromium 158 in the Freebuff cloud browser, viewport 1280 × 800, `ANGLE (Apple, ANGLE Metal Renderer: Apple M5 Pro)`, 18 logical cores, 32 GB device memory, Three.js r160. A shared virtual machine. **No GPU or frame-rate claim is made.**

### 3.5 Replacement and disposal (page bench)

| Quantity | Value |
| --- | --- |
| World replacement | 1,190.8 ms |
| Resources created / disposed | 1,118 disposed |
| Live objects before → after | 45 → 2 (sky and sea) |
| Renderer geometries after | 2 |
| Epoch | advanced to 1 |
| JS heap after replacement | 32.1 MB |

The 1,190.8 ms is dominated by *generating the next planet* (`runYears`), not by disposal; it is a spike convenience behind the same `New world` button, not a claim about streaming.

---

## 4. Captures

All in `spike2/renders/`. They are cloud-browser screenshots of this build, judged as a game environment.

| File | Shows | Honest note |
| --- | --- | --- |
| `c1-forest-ground.png` | dense forest at ground level, 1.8 above ground, edge of a stand | the stand is 10–20 units away; standing *inside* it puts the camera under the canopy (see `c1b`, which is worse) |
| `c2-forest-elevated.png` | elevated observation, 5.2 above ground over the forested coast | the forest cell is a low island, so sea occupies much of the frame |
| `c3-mixed-animals.png` | mixed plants, fungi and animals, 10 alive / 5 species / 135 parts, elevated | animals are small at this range; the HUD is the accounting evidence, not the pixels |
| `c4-coast.png` | coastline and a biome transition, 2.4 above a 108 m shore cell | the shore is forested; the waterline reads well, the biome change is subtle |
| `c5-near-to-far.png` | near-to-far: 2,800 px of forest edge into the distance, LOD bands off | the far forest is a canopy mass; individual far crowns are not distinguishable |
| `c6-after-traversal.png` | after 1.5 s at run speed and a settle: 338 individuals, 210 stands, 58 cards, accounting exact | settlement is instantaneous because content for the new ring was already resident |
| `c7-mobile.png` | 390 × 844, touch pad, forested hillside | the stats panel is hidden for this capture; at that width it covers the scene |
| `c8-desktop.png` | 1440 × 900, forest edge with the full panel | — |
| `motion-0..3.png` | four consecutive frames of a continuous walk | still frames, not video; the camera moves, the population is already resident |

Earlier development frames (`v2..v5`, `iso-*`, `land-dev-*`, `layers-*`, `t-desktop`) are left in the working tree but not committed: they document rejected states, not the delivery.

---

## 5. Tests

```
node tests/t_m6_spike2.js   -> 62 passed, 0 failed
node tests/t_m6_spike1.js   -> 202 passed, 0 failed
```

Spike 2's 62 checks cover:

- **Geography:** cell → geo → cell round-trip (exact), unit direction, the walker standing on the field not a mesh, an orthonormal frame (up, forward, east, north), antimeridian wrap, cell indexing.
- **Terrain:** vertex and triangle counts, **no non-manifold edge and no interior boundary** (the crack claim), monotonic segment spacing (the camera-relative claim), near spacing < 0.02 cell, rim reach > 20 cells, every vertex finite, every vertex radius equal to the recorded height (5.7 × 10⁻⁶), outward normals, land and sea in one surface, byte-identical rebuild, topology preserved across focus, finite at the antimeridian and at 84°N.
- **Residency:** rebuild only on a cell crossing, version advance, build/skip counters, measured build time, `clear` releasing the record, `replaceWorld` bumping the epoch and dropping the disc, disposal counted.
- **Population:** represented = authoritative, `doubleCounted 0`, three levels present, > 1 species, the Spike 2 bands honoured, **the Spike 1 defaults unchanged**, omission accounted, near/stand instance counts equal to the group items, sampled individuals on the recorded ground (2.8 × 10⁻¹⁴), stand scale bounds, deterministic 3D layer.
- **Generation contract:** the generator builds, `replaceSource` advances the epoch and drops built and queued work, the stale-work counter exists and starts clean, a rebuilt world repopulates, counts carry their epoch.
- **Isolation:** the simulation fingerprint is identical after terrain, generation, ranking, presentation and 3D placement.

### What is deliberately not asserted

- Frame times, draw-call counts and GPU behaviour (browser-only, environment-dependent).
- That the page renders the same thing twice (screenshot comparison) — the page's `signature()` exists for that, and the captures are evidence, not a gate.
- Mobile touch ergonomics on real hardware.

---

## 6. Verification not executed

1. **Real hardware.** Every frame number is a shared cloud VM, throttled, with an emulated GPU stack. No discrete GPU, no physical phone, no touch device.
2. **Automated page gate.** The local Chromium cannot launch here; the browser evidence is a scripted cloud-browser session, not `tests/run.js --pages`.
3. **GPU memory.** Not exposed by the platform; only attribute bytes and the JS heap are reported.
4. **Video capture.** Motion evidence is four stills.
5. **Save/load.** Untouched by this spike and not re-exercised.
6. **Packed candidate storage.** Authorization asked to *investigate* it; Spike 2 did not, and claims nothing.

---

## 7. Known limitations (the honest list)

1. **Ground-level views inside a dense stand are dark and cluttered.** Canopy undersides get little light; standing under 1,600 individuals at 1.8 units puts the camera inside foliage. The captures use stand edges and clearings for that reason, which is a framing choice, not a fix.
2. **Crowns are stylised.** `crowns.js` gives trees volume, but they are still low-poly discs and clusters, not leaves. They read as a game's foliage at 10+ units and as plates at 2.
3. **Terrain rebuild is atomic and can shimmer.** 3.1 ms typical, 17 ms worst, on every cell crossing, and the tessellation resamples. No geo-morph, no stitching.
4. **The disc's rim is a hard edge** at 23 cells. It is beyond the horizon at every allowed eye height at sea level, but on a high ridge the rim can be seen against the sky as a cut.
5. **Relief is modest where the forest is.** The chosen forest cell sits on a coastal strip with ±3 units of relief, so hills read as gentle folds rather than valleys. The planet has 3–4 unit relief elsewhere; the spike did not select a dramatic location.
6. **Animals are sparse and small.** One patch, 0–15 agents depending on the cell, cropped to ±½ cell around the anchor. Several cells have none; `c3` had to be taken where the patch had 10.
7. **No player collision.** The camera passes through trunks and canopies.
8. **The mobile HUD is not responsive.** At 390 px the stats panel covers the scene; the capture hides it. The touch pad works.
9. **Sea is a sphere at sea level minus 0.06**, with no shoreline treatment beyond the terrain's own colour; on very shallow coasts it still intersects the ground.
10. **Card impostors are 1 × 1 unit scaled up to 4.2 units**, tinted by species colour, alpha-tested from a procedural canopy texture. At distance they read as clumps; up close they are paper.

---

## 8. Architectural recommendations for the next milestone

1. **Keep the single-surface ground; replace the atomic rebuild with a morphing clipmap.** Per-vertex "pulling" toward the coarse representation, computed in the vertex shader from one camera uniform, would keep shared edges identical and remove both the rebuild hitch and the shimmer. The disc's topology already guarantees shared edges; only the height function needs to become continuous in time.
2. **Do not return to chunk skirts.** The 1.46-unit measurement is the reason; any future LOD needs edge stitching (shared edge vertex sets) or a single mesh, not a cover.
3. **Instancing is not the bottleneck at 2,000 individuals; the canopy geometry is.** The next visual gain is cheaper crowns (fewer, larger clusters) and a distance-based geometry level for trees, not more instances.
4. **Under-canopy lighting needs a decision.** Either add a cheap ambient occlusion term or accept that walking through a dense stand is dark. Right now it is dark by accident.
5. **The population budgets are the right knobs and were kept independent.** Any future work should resist coupling the presentation cap to draw calls; the spike shows 2,000 individuals at 600k triangles are one material change away from half the cost.
6. **Animals need a residency story before they matter visually.** One patch is fine for a demo; a landscape needs several patches around the observer with the same accounting discipline the plants have.

---

## 9. Deviations from the proposal, and why

| Proposal | Delivered | Reason |
| --- | --- | --- |
| Chunked LOD with skirts | One camera-centred geodesic disc | skirts were measured to hide 1.46 units, i.e. a visible wall; a single mesh has no seam |
| "Packed candidate storage investigation" | Not investigated | time went to the terrain correction and the visual pass; honesty over a half-check |
| Tree geometry straight from the production model | Spike-local crown builder, opt-in | the production flat disc does not read at eye height |
| Terrain detail by triangle-count LOD | Detail by ring spacing at fixed topology | 4,416 triangles is already cheap; the seam cost of topology changes was not worth it |
| No changes to any shared file | `spike1/present.js` gained optional bands with unchanged defaults | needed to show near/mid/far at eye level on a sphere; the 202 Spike 1 checks re-verify the defaults |

Nothing in `sim.js`, the save format, the canonical hashes, or the production renderer was changed. `present.js`'s change is additive and default-preserving.

---

## 10. Files

**New:** `spike2/planet.js`, `spike2/terrain.js`, `spike2/pop3d.js`, `spike2/scene.js`, `spike2/crowns.js`, `spike2/index.html`, `spike2/bench-results.json`, `spike2/renders/c1..c8`, `spike2/renders/motion-0..3`, `tests/t_m6_spike2.js`.

**Modified:** `spike1/present.js` (optional `nearMax`/`midMax`; defaults unchanged).

**Unchanged and re-verified:** `spike1/content.js`, `spike1/budget.js`, `spike1/lod.js`, `spike0/world.js`, `spike0/residency.js`, `vis3d-surface-core.js`, `vis3d-models.js`, `closeup.js`, `sim.js`.

---

# Revision 2 — geographic integrity, landscape fidelity, exploration

Revision 2 is an appendix to the delivery above, not a rewrite of it: the Revision 1 sections stand as delivered, and where
Revision 2 contradicts them the contradiction is stated here. Everything remains experimental on `m6-spike-2`.

## 11. What changed, by track

| Track | Revision 1 | Revision 2 |
| --- | --- | --- |
| A | Terrain disc built with an approximate rhumb-line destination; cell-snapped rebuild on crossing; population placed on the analytic field | Exact spherical geodesic destination and transport; persistent disc re-anchored continuously on the continuous focus; every organism, animal and the observer placed on the **rendered triangle surface**; rim exposure measured; interpolation error bounded against the authoritative field |
| B | Flat crown disc thickened into two blobs | Branching crown anatomy (skeleton, twigs, leaf cards) plus volumetric crown masses at three detail levels; crown thickness tied to the plate's own height; fungi/non-tree silhouettes rebuilt; exact population accounting at every level |
| C | Dark under-canopy views, flat plates, no atmospheric distance | Recorded sun elevation/declination, biome-qualified fog, weak fill, volumetric crowns, grass prisms, coastline limit; difficult scenes captured |
| D | No collision, HUD covering a 390 px scene | Terrain-following eye with ground separation reported, trunk push-out, run/walk/turn/pitch, responsive chip + Places dock + touch pad; interaction-driven traversal recorded |
| E | Packed storage not investigated; three terrain rebuilds | Object vs packed vs hybrid measured with `--expose-gc` and `arrayBuffers`; 50 terrain rebuilds; 200 anchors; 1,000-step traversal; 12 world replacements; geometry levels and overdraw measured separately |
| F | Not addressed | Patch ownership/anchor/residency prototype (`patchres.js`); 9-cell tiles, 144/9 and 72/9 exact, disjoint; identity and CloseUp limitations stated |

## 12. Track A — geography and terrain

**Exact geodesy.** `planet.destination()` is the spherical direct problem solved in 3D: rotate the start direction about the
axis `up × heading` by `d/R`, then convert back to lon/lat. It is not a rhumb-line step and not a small-angle
approximation. `walk()` transports the heading along the great circle, so walking east for a full circumference returns you
facing east at the same place instead of spinning a compass bearing. Tests assert that a geodesic of length `d` lands
exactly `d` away to 1e-9, that the result agrees with an independent haversine reference, that a zero-length step is the
identity, and that both sides of the antimeridian are the same 3D direction.

**No polar compression.** The Revision 1 disc was built with an approximate destination whose cosine clamp compressed east-
west spacing above ~85°. The Revision 2 disc is built from exact directions, so ring chord length is a property of the mesh
and not of the latitude: the suite checks that ring chords stay bounded by the mesh spacing and are **not** compressed to a
point, and repeats the vertex-radius and finiteness checks at 84.5° N.

**The disc.** 18 rings, 192 segments, **3,457 vertices / 6,720 triangles** in one indexed mesh; ring radius 0.45 → 23 cells;
nearest spacing 0.0147 cell, horizon spacing 0.7527 cell. Every interior edge is shared by exactly two triangles, every
triangle has finite non-zero area, a raster overlap test covers the disc exactly once, every vertex is its ring radius from
the focus, and every vertex radius equals the recorded height at that vertex's own coordinate to 5.7e-6. Normals point away
from the planet centre (the centre-fan sign bug found in R1 is fixed and tested).

**Interpolation against the authoritative field.** The suite samples triangle interiors on a barycentric raster and compares
each sample's height with the field at the sample's own geographic coordinate. Assertions: every sample finite; the **median
interior error ≤ 0.1 u**; the bound is derived from the grid-node field range over the triangle plus the exact minimum
triangle radius, not from a lucky sample. The suite does not export percentiles, so none are quoted here; this is listed in
§18 as an unexported measurement rather than dressed up.

**Rendered-ground separation.** Vegetation, animals and the observer all use `terrain.renderedRadiusAt`, which intersects the
exact ray through the geographic point with the actual triangle, so an organism cannot hover over or sink into the surface
the player sees even where the mesh and the analytic field disagree. The suite asserts each sampled individual, stand and
animal stands on the rendered triangle surface, and that the observer cannot be placed under it. The page HUD reports
"ground under eye vs field" and read **+0.0000 u** at every sampled forest, mixed, coast and ridge pose in this session.

**Continuous transitions.** The disc is persistent and re-anchored every frame on the continuous focus (frame fraction, not
cell index), so crossing a cell boundary no longer rebuilds the mesh. 200 continuous re-anchors took place with **no
rebuild**, no vertex jump in one 0.004-cell step, and the re-anchored disc equals a fresh build at the same focus. The
re-anchor itself is **p50 0.4 ms, p95 0.6 ms, worst 7.5 ms** over 200 events in the page (2.06–2.35 ms average anchor in the
live HUD, worst 24.8 ms once).

**Rim.** `rimExposure` is negative — the rim is below nearer terrain — at eye heights 0.35, 1.35, 4 and 7.5 u and at several
viewpoints; this is asserted, not eyeballed.

**Determinism.** Disc rebuilds are byte-identical and a re-anchored disc equals a fresh build at the same focus. Terrain
construction over **50 rebuilds**: p50 4.8 ms, p95 20.2 ms, worst 41.5 ms (Node run: p50 4.8–6.9, p95 20, worst 43.6).

**What this does not establish.** Latitude still clamps at 85°: the geographic frame is exact, but the walkable planet is not
closed at the poles and the terrain is not defined there. The authoritative field itself is a cell-centre grid; the mesh
interpolates it and the suite bounds that interpolation, it does not replace the field.

## 13. Track B — biology

`crowns.js` builds a crown from three kinds of part: a trunk-following skeleton, thin twigs (0.28/0.12 of trunk radius) and
leaf cards, plus volumetric crown masses. The centre mass is the 80-face `blobHi`; satellites are 20-face blobs, so volume
costs silhouettes, not a sphere per leaf. Vertical thickness is derived from the plate's own height (`hy =
clamp(ry*1.6+0.18, 0.14, r*0.68)`), which fixed a real defect: with thickness taken from the plate's width, a big-crowned
tree's crown hung to 1.35 u — exactly the old default eye height — and the ground view was the inside of a green shell.

Species identity is untouched: species, parts, colours, scale and placement still come from `modelSpec` and the planet's
records; the builder is spike-local and opt-in. Fungi and non-tree plants got dome+rim caps and curved 4-sided grass prisms so
they read as themselves and not as small trees. Detail is distance-dependent in three levels (2 near, 1 mid, 0 far), split by
ring band with no per-frame re-sort; stands and impostors keep their Revision 1 accounting.

**Controlled geometry comparison (page, detail forced):**

| Level | Triangles | Plant overdraw | Scene overdraw |
| --- | --- | --- | --- |
| 2 (near) | 1,614,904 | 2.26–2.28 | 3.58 |
| 1 (mid) | 860,424 | 2.26–2.28 | — |
| 0 (far) | 629,004 | 2.26–2.28 | — |

Overdraw by layer in the all-levels scene: terrain 2.57, plants 2.89, stands 2.04, cards 1.97, animals 1.98. Overdraw is
measured by a separate pass (draw-then-read coverage), not inferred from triangle count: the near level's triangles are 2.6×
the far level's while its overdraw is flat, which is the useful result — the cost is fill-bound at close range and
geometry-bound only when the camera is inside a crown.

**Accounting.** At every visited pose the page reported `doubleCounted 0` and `represented = authoritative` for plants and
fungi separately: 20,834/4,529 (forest at 1.35), 22,635/4,973 (forest at 0.55), 26,812/5,265 (coast), 21,057/4,481 (mixed),
6,688/1,022 (ridge). 10 distinct species represented.

## 14. Track C — presentation

Captures (1440×900 unless noted) are in `spike2/renders/`: `r2-opening-1440.png`, `r2-forest-055.png`, `r2-forest-135.png`,
`r2-forest-56.png`, `r2-mixed.png`, `r2-coast.png`, `r2-ridge-75.png`, `r2-mobile-closed.png`, `r2-mobile-places.png`,
`r2-mobile-touch.png` (390×844), `r2-motion-0..3.png`.

Lighting uses the recorded planet: sun elevation from `P.decl` and the latitude at local noon (clamped to 10–80° so a polar
night is a documented clamp, not a black frame), azimuth from the hour angle, fog colour from the recorded biome, plus a weak
fill so the shaded side of a trunk is readable. Nothing invents geography: the biome under the camera is the recorded biome.

**Before and after, same pose and same cell** (R1 page from `abf36f3`, R2 page from this branch):

| View | Revision 1 | Revision 2 |
| --- | --- | --- |
| Forest cell 62,23, eye 1.35 u | `r1-forest-135.png`: flat green canopy plateaus over a bare slope, no trunks, no understory | `r2-forest-135.png`: canopy overhead, a trunk at left, understory and an animal at right; still a black water band mid-frame (§18) |
| Forest cell 62,23, eye 5.6 u | `r1-forest-56.png`: flat plateaus below the frame, one enormous flat animal over blue-grey water | `r2-forest-56.png`: a continuous mass of volumetric crowns filling the frame — no clearings, no trunks visible at that height (§18) |
| Forest cell 62,23, eye 0.55 u | — (R1 had no ground-level clearance, the camera spawned inside geometry) | `r2-forest-055.png`: canopy, trunks, a sky gap, an animal |

The mountain preset was also wrong in R1 and in the first R2 build: it selected the highest relief anywhere, which was an ice
sheet at `e > 40` and showed a white plateau at eye level. Revision 2 constrains it to `e ≤ 34`, which now lands on barren
high-relief ground at 58.75° N showing slope and horizon (`r2-ridge-75.png`).

## 15. Track D — exploration

**Controls.** WASD/arrows walk, Shift runs (8.5 u/s vs 2.9), drag looks, Q/E and the wheel change eye height 0–7.5 u, the pad
works on touch. Heading is geographic and transported across the antimeridian.

**Ground and trunk.** The eye follows the rendered ground: snap up immediately, ease down at 12/s so a descent does not
stair-step. The suite asserts the observer cannot be placed under the rendered surface. Trunks within 4 u are collected from
the near layer and push the body out tangentially (0.34 u radius); the suite walks into a trunk and asserts a push that
moves the body 0.300 u out of the trunk and leaves it 0.500 u from the axis, in geographic coordinates rather than a
world-space teleport.

**Interaction-driven traversal, recorded.** With the real keyboard: Shift+W held from the forest at 31.25° N for 5.2 s
produced **8.5 u/s**, focus `(62,23)` → `(63,8)` at 68.6° N (**86 u, 18 cells**), `newChunks` 355 → 661, 314 terrain
re-anchors, 1 terrain build, and population 22,635 plants / 4,973 fungi at the start → **0 / 0** at the polar end. That is a
real walk into a region that was not resident, and it is also the finding: the destination is barren, so the traversal shows
streaming, not landscape continuity. A look drag of 250 px changed heading 0° → 314.2°.

Touch: with the 390×844 layout, `pointerdown` on the pad's forward key for 1.3 s moved latitude 31.25° → 33.97° at 2.9 u/s,
then the right key turned heading to 90.7°; focus moved `(62,23)` → `(62,22)`, `newChunks` 306, accounting still exact. The
pad was **found broken for fine-pointer narrow windows**: its handlers were attached only when `(pointer: coarse)` matched,
so a 390 px desktop window showed a live-looking pad that moved the walker 0. It is now wired unconditionally.

**Mobile HUD.** At 390×844 the stats panel is hidden and replaced by a one-line chip (374×70 px at 8,8) plus a **Places**
button; the dock is closed by default (`#bar` display none, 0×0) and the pad sits at 140×140 at (240,586). Opening Places
gives a 374×127 dock at y 710 and hides the pad rather than half-covering it. The chip is 8% of the screen height; the world
is not covered.

## 16. Track E — memory and performance

**Candidate storage, Node only, not adopted** (`tests/bench_spike2_r2.js`, `--expose-gc`, 11,913 real records; heap measured
as `heapUsed + arrayBuffers` because typed arrays live outside `heapUsed`):

| Layout | Retained (KiB) | Per record | Construction |
| --- | --- | --- | --- |
| Object records (current) | 2,418 | 207.9 B | 1.47 ms |
| Packed typed arrays | 360.6 | 31 B (+5 KiB heap) | 1.23 ms |
| Hybrid, shared species metadata | 115.8 | 9.95 B | 2.69 ms |

Read-back is identical for all three (positions, rotation, scale, species, cell, kind), the packed layout regenerates
byte-identically, ranking costs ~4.5–6.3 ms, 20 replacement cycles drift **+84 KiB** at 5.0 ms/cycle, and eviction rounds
halve to 12 while a post-eviction packed store still ranks. The object layout is **not** replaced: 21× fewer bytes is real,
but ranking, eviction and determinism on the real generator matter more than the byte count, and no production budget was
authorized. This is an investigation result, not an adoption.

**Traversal and replacement, Node.** 1,000 walk steps covered 1,490 u (**2.116 circumferences**) across 373 cells in 1.5–3.6 ms
total. 12 world replacements took a median ~1,451 ms each with heap growth **−1.5 MiB** (no leak).

**Terrain.** 50 rebuilds (above). **Anchors** 200 at p50 0.4 ms, worst 7.5 ms. **Page traversal** 420 steps / 93.1 u /
15 cells in 399 ms with **0 terrain rebuilds** and 420 anchors (p50 0.4, worst 17.3 ms). **Page replacement** 10 cycles at
970–1,249 ms each, 710 resources disposed, 2 live, 2 geometries.

**Frame data (environment-qualified).** Idle interval p50 266.7 ms (worst 766/783); walking p50 66.7 / p95 216.7; turning p50
50 / p95 66.7; walk CPU (update+submit) p50 1.4 / p95 7.4 / p99 50.2 ms. `EXT_disjoint_timer_query_webgl2` is present but
**GPU time was not measured**. No hardware frame-rate claim is made: the cloud browser quantises rAF and has multi-second
outliers, and the only defensible statement is the CPU work per frame, reported above.

## 17. Track F — animal residency architecture

`patchres.js` models the planet as disjoint 9-cell tiles (144 tiles at 16×9, 72 at 12×6), each with one deterministic anchor
cell, so a local patch around the observer is six to nine tiles rather than a second global population. It asserts: an anchor
exists for every tile; tiles are disjoint and cover the planet; residency is a 9-cell window around the walker; eviction
happens as the window moves; and a patch's population is the sum of its resident tiles, which is exact per patch and never
double-counted. This is an **architecture and isolated prototype only**: no individual identity across eviction, no migration,
no CloseUp integration, and no claim that the animal layer is globally accounted. `closeup.js` is untouched. The migration
path that would make identity possible — persistent per-tile individual records with a stable id and a hand-off at the
boundary — is described, not implemented.

## 18. Failed, weak and unexecuted checks

Honest list; nothing here is hidden by a favourable viewpoint.

1. **Dense forest interiors are still not readable at eye height 1.35 or 5.6.** At 1.35 the frame is dominated by the
   underside of crowns and the ground; at 5.6 it is a continuous mass of crown blobs with no clearings and no trunks. Only
   0.55 u reads as an interior (`r2-forest-055.png`). Track C is therefore **partially met**, not met.
2. **A black band appears mid-frame in the 0.55 forest capture**, with what appear to be seabed plants and an animal at its
   edge. The camera is at the sea surface where the ground is below sea level (`walkerRadius` already treats water as
   walkable at `R+0.02`); the band is most likely the sea seen at a grazing angle plus near-shore vegetation drawn on the
   seabed. It was **not diagnosed** and no fix was attempted.
3. **Distant vegetation is a continuous broccoli mass.** No horizon treatment beyond fog and cards; the far band reads as
   density, not as trees.
4. **Interpolation percentiles are not exported.** The suite asserts a finite distribution and a median ≤ 0.1 u; p95/p99 are
   not printed, so no distribution table is claimed.
5. **`traversalRepeat` does not reproduce the same mesh signature** (`sameMeshSignature: false` in the last page run). The
   counters were not compared after that run, so "repeated traversal leaves the world unchanged" is **unverified**.
6. **No video.** No local Chromium or ffmpeg; motion evidence is four consecutive PNG frames (`r2-motion-0..3.png`) with the
   positions and chunk counts recorded.
7. **No GPU timing and no hardware frame pacing.** The timer extension exists; it was not queried. Every frame number is a
   shared cloud VM with an emulated GPU stack.
8. **No tolerance for the sea.** Walking across deep ocean keeps the eye at the sea surface and shows the seabed population
   through it; a shoreline/wading decision is not made here.
9. **Track F has no identity, migration or CloseUp behaviour**, by design, and no global animal accounting claim.
10. **The full repository regression tier was not re-run**; only the two spike suites (111 + 202) were.
11. **The revision-1 benchmark file and the page benchmark were taken before the final crown-thickness change**, which does
    not alter triangle counts (the same pose measured 1,632,176 triangles before and after). Overdraw and frame figures
    should be read as of that build.

## 19. Environment

Chromium 158 in the cloud browser, `ANGLE (Apple, ANGLE Metal Renderer: Apple M5 Pro)`, 18 logical cores, 32 GB, viewport
1440×900 for desktop captures and 390×844 for mobile, device scale factor 1. Node v24.22.1 for the Node suites and the
storage bench, with `--expose-gc`. The VM is shared and the browser is throttled; this is recorded wherever a time appears.

## 20. Files (Revision 2)

**New:** `spike2/collide.js`, `spike2/patchres.js`, `spike2/storage.js`, `spike2/bench-node.json`,
`tests/bench_spike2_r2.js`, `spike2/renders/r2-*.png`, `spike2/renders/r1-forest-*.png`,
`AI-COLLABORATION/reference/VISUAL-008-M6-SPIKE3-PROPOSAL.md`, `spike2/R2-MANIFEST.md`.

**Modified:** `spike2/planet.js`, `spike2/terrain.js`, `spike2/crowns.js`, `spike2/pop3d.js`, `spike2/scene.js`,
`spike2/index.html`, `spike2/bench-results.json`, `tests/t_m6_spike2.js`, this report, the architectural proposal (§8), the
acceptance register.

**Unchanged:** `sim.js`, the save format, the reference hashes, `vis3d-*.js`, `vis3d-surface-core.js`, `closeup.js`,
`spike0/*`, `spike1/*` (including `present.js` from Revision 1). No acceptance threshold was modified.

## 21. Governance

Revision 2 is pushed to the isolated branch `m6-spike-2` and is **not merged**. Spike 2 acceptance is **not** self-granted,
M6 is **not** declared complete, and no production integration is proposed here. Spike 3 is a separate proposal
(`VISUAL-008-M6-SPIKE3-PROPOSAL.md`) and remains unauthorized.

---

# Revision 3 — landscape coherence, determinism and exploration

Branch `m6-spike-2`, based on Revision 2 `74c3bb5`. Experimental only: `main` untouched, no merge, no self-acceptance,
no threshold change, no simulation or save-format change. Acceptance remains with the independent auditor.

Revision 3 addressed the auditor's tracks A–G. It also found and fixed three defects that Revision 2's report could not
name: the black coastal band was **NaN vertex colour** (not water ordering), crown geometry was **cracked open** by a
per-vertex jitter on non-indexed geometry, and the recorded canopy density was being drawn in a cell **nine times too
small**. The first two are fixed; the third is measured, mitigated without deleting an individual, and documented as the
main unresolved scale problem.

## 22. Track A1 — geography repeatability, answered

Revision 2 reported `sameMeshSignature: false` because one hash covered four different things. Revision 3 splits the
question and answers each part separately:

| Signature | Covers | Path-dependent? |
| --- | --- | --- |
| `geography` | per-vertex radius/height, sampled at each vertex's own coordinate | no |
| `topology` | ring/segment counts, index buffer, winding | no |
| `surface` | vertex normals and rendered-ground intersection radii | no (floating-point only) |
| `colour` | vertex colours from biome, slope, shore, ice | **yes** — refreshed every 32 anchors and derived from normals, so a smoothstep edge can flip a vertex between rock and biome |
| `presentation` | resident cell set, instance matrices, stand/clump composition | **yes** — it is the streaming state, not the geography |

`firstDivergence` walks an ordered component list (focus → heading → tangent frame → geography → topology → surface →
residency → probes → colour) and names the first that differs. Colours are compared only when `compareColours` is set,
with a 0.02 tolerance, and never before geography; the contract is written in `terrain.js` (`equivalenceContract`) and
tested (colour +0.2 is `colours` when requested and `none` otherwise).

**Measured result (`spike2/bench-results.json`, `stages.traversalRepeat`):** after 420 anchors of travel and a return to
the identical pose,

```
divergence: { component: "none", magnitude: 0 }
geographySame: true   topologySame: true   surfaceSame: true   headingSame: true
```

Canonical re-planning (`canonicalPresentation`) reproduces the presentation from the pose alone. The R2 failure is
therefore explained: geography, topology and surface are path-independent; only colour and the resident set are
path-dependent, and both are now classified as presentation.

## 23. Track A2 — interpolation distributions

Empirical, over 2,240 sampled triangle interiors (`stages.terrain.interpolation`), in scene units (1 u = 1.75 m):

| Quantity | p50 | p95 | p99 | max |
| --- | --- | --- | --- | --- |
| Field deviation (vertex vs recorded field) | 0.048 | 0.485 | 1.055 | 2.179 |
| Chord sag | 0.177 | 1.45 | 3.27 | 4.83 |
| Rendered-ground intersection | 1.2e-14 | 2.6e-14 | 4.3e-14 | 1.2e-13 |

By terrain type (field deviation): land p50 0.032, water 0.054, coast 0.197 (5 samples).
By latitude: low 0.053, mid 0.044, high 0.054. By annulus (0–17) the field p50 stays between 0.005 and 0.147.

These are measured distributions, not bounds. The sag (up to 4.8 u on the outer rings) is the honest cost of a
18-ring disc: the mesh is a chord approximation of a curved, steep field, and the report does not replace it with a
theoretical figure.

## 24. Track A3 — the 85° clamp is gone

`LAT_LIMIT` is 90°. `writeExact` was rewritten in tangent-basis form because the old pole build produced 6,615
degenerate triangles; a disc built exactly at either pole is now a clean manifold (tests assert zero degenerate, wrong
winding and overlap triangles, exact radii and a rim below the nearer terrain at both poles).

Pole crossing is tested by walking: from 84.5° N, a geodesic crosses 89.875° N, the longitude advances 180° and the
walker comes down the far side at ~83.5° N; the south pole behaves identically. No capture was taken *at* a pole —
the high-latitude evidence is 61.1° S tundra and 86.3° N sea ice at the antimeridian (see §31).

## 25. Track B — forests

**B1, crown-to-ground.** `crownplan.js` derives clearance from the species' own bole (`0.62 × bole + 0.12`, ±10 % from
the species hash, headroom floor 1.05), capped at `min(bole × 0.95, height × 0.75)`. There is no global crown height;
the R2 constant 1.35 is asserted absent. Species whose foliage genuinely starts low (conifer, palm, shrub) are not
lifted. The primary eye is 0.95 u (1.6625 m) and passes under every tall crown.

**B2, spatial organization.** `groveWarp` compresses each cell's plants into 2–4 groves with deterministic jitter,
leaving open corridors between groves; the tests require that no placement leaves its cell and that organization is
deterministic and cell-specific.

**The density finding.** Measured drawn canopy: 1,247 woody individuals, 3,205 u² of crown over 46 cells of 23.9 u² —
**mean 2.86× the cell area, max 18.7×, 19/46 cells above 1.0**. A cell of 121 trees (545 u² of crown in 23.9 u²) cannot
be drawn as 121 full crowns in an 8.6 m square; R2's solid green masses were that mismatch, not a geometry bug.

**Representation, not deletion.** `canopyCapacity` keeps the nearest individuals as individual crowns up to a canopy
budget and places the rest into that cell's residual stand, which represents their population in a few instances. The
accounting is exact: `represented == authoritative` (23,003 plant + fungi at the forest), `doubleCounted == 0`. At the
forest cell 872 individuals stay individual and 612 move to residual stands; the fungal cell moves 982; the ridge 297.

If the cell were drawn at the production patch width (44 u), the same population would cover 3,205 u² of 1,936 u² per
cell — a mean of **0.04×**: the mismatch is the 9× cell scale, not the population. Rebuilding the world at that scale
is proposed for Spike 3; R3 attempted it and measured why it is not a one-line change (§30).

**B3, silhouettes.** Crowns are 4–6 jittered lumps per mass (one at the far level), not a single ellipsoid; conifers are
twisted stacked cones, palms have drooping fronds, broadleaves and shrubs lumpy masses, and the far level is one
aggregate silhouette per individual in the species' own colour. Fungi are now built by the fungus builder (R2 sent them
through the plant path because the descriptor marks `kingdom`, not `fungus`), so caps, rims and moulds are distinct.

**B4, non-tree life.** The fungal capture shows caps, shelves and moulds among trees; herbs, mats, shrubs and trees have
separate geometry families and separate signatures. The report does not claim a non-tree morphotype beyond these.

**B5, scale.** 1 unit = 1.75 m is documented; eye 1.6625 m; trunks 0.16–0.6 u; crowns 0.5–3.4 u. The vertical ground
mapping is a square-root compression (±5000 m → ±4.2 u; 21 m → 0.28 u), documented as presentation.

## 26. Track C — coast, water and readability

**C1, the black band: cause found.** The band was not water ordering, fog or depth. In `colourAt`, the submerged branch
passed a **pair of colours** to `S.mix`:

```js
S.mix(shelf, [prof.groundDark, prof.sea], depth * 0.8)   // R2
```

so every vertex below the drawn waterline had NaN in its colour channels, and WebGL writes NaN as black. 3,072 of
3,457 vertices of a coastal disc were affected. The band followed the coast exactly and the water hid the seabed that
caused it. Fixed to a single mixed colour with a visible floor; tests now assert no NaN colour, no near-black vertex and
a visible seabed luminance at four poses including the reproducing cell (72, 8).

**Second coastal fix.** `WATER_GAP` was 0.06 units ≈ 71 m of recorded relief, putting the drawn sea surface 71 m above
the datum and drowning every lowland below it. It is now 0.004 u ≈ 4.8 m, and the seabed is turquoise shelf → sea
colour instead of near-black.

**C2, transitions.** Water is drawn after the opaque terrain with `depthWrite: false`; a wet-sand band and a shallow
shelf are coloured from the same constant as the water surface, so shore colour and waterline agree. Vegetation
placement does not test the waterline — see the limitation in §30.

**C3, readability.** Sun + opposite fill + hemisphere + ambient, all documented as presentation; `scene.background` is
the fog colour so no gap can be black; fog density is the recorded biome density, capped.

## 27. Track D — exploration

Walking is continuous through the forest interior, edge, savanna and ridge; three consecutive movement frames are
captured with coordinates (`r3-move-1..3.png`: lat 33.24° → 35.36° → 37.36°, altitude constant). Cell crossings and
LOD transitions show no rebuild (`terrain.builds` stays 1 across 600 re-anchors in the R2 suite).

Mobile (390 × 844): the chip, Places button and pad are visible; Places opens the dock and hides the pad; choosing
Grass closes the dock and the canvas returns to the full viewport (390 × 844 verified). Drag-look and touch-cancel were
not exercised programmatically; that gap is stated in §30.

## 28. Track E — performance and storage

Page bench (`spike2/bench-results.json`), **cloud browser on a shared VM**, 1440 × 900:

| Quantity | Value |
| --- | --- |
| Terrain build | p50 2.5 ms, p95 6.1, p99 10.7 (n = 50) |
| Terrain anchor | p50 0.5 ms, p95 0.8, p99 1.7 (n = 200) |
| Population build | p50 10.8 ms, p95 15.1 (n = 3) |
| Resident population | 23,003 candidates, 11,913 records, 741 aggregates, 130 detailed / 159 aggregate cells |
| Drawn | 1,669 near instances + 734 stand instances + 103 cards; 41 draw calls; 813,885 submitted triangles |
| Geometry levels | L0 303,911 / L1 818,262 / L2 1,858,530 triangles |
| Overdraw | **183.6×** (2.64 M fragments for 14,400 covered pixels) |
| Frame interval | idle p50 433 ms, walk 83.3 ms, turn 66.7 ms |
| In-page CPU | idle p50 1.8 ms, walk 1.7 ms, worst 38.6 ms |
| Memory | terrain attributes 343,372 B; population geometry 646,596 B; instance matrices 640 B; JS heap 72.3 MB |

The GPU timer extension is present but not measured; rAF in cloud Chrome is quantised at 250 ms, so the interval
figures are **not** hardware frame pacing and no GPU timing is claimed. The overdraw figure is a fill-rate warning for
mobile, reported rather than hidden.

Storage is unchanged from Revision 2 (object / packed / hybrid experiments retained, no adoption).

## 29. Track F — animals

The nine-animal local patch is preserved and grounded on the rendered surface; animals are drawn at every captured
land pose and move during traversal. No identity, migration, CloseUp or behaviour work was started.

## 30. Unresolved and failed

These are deliverables, not omissions.

1. **Coastal ground is still drawn too low.** At the forest-edge pose the rendered ground under the eye differs from
   the analytic field by **+1.57 u**: the disc samples the field bilinearly between cell *corners* while a cell's own
   elevation is a single value, so a coastal cell is drawn as an average of land and sea. Trees then stand at the
   waterline and a bay reads as a lake (`r3-forest-edge.png`, `r3-grass.png`). Sampling at the cell's own index instead
   of the interpolated corner removes the offset but turns each cell into a flat-topped mesa at this cell scale — both
   were implemented and measured in R3; neither is acceptable without the scale change below.
2. **Cell scale.** One cell is drawn at 4.89 u; production spreads one cell's population and relief over a 44 u patch.
   R3 measured the consequences (relief 9× too steep, canopy 81× too dense) and implemented the 44 u cell as a trial.
   It broke presentation: the streaming ring, near/mid split and animal patch window are all expressed in cells, so a
   2,400-individual near list spread over ~350 u and the opening frame contained almost no near vegetation. The trial
   was reverted; the measurements and the reason are recorded here.
3. **Vertical mapping.** The square-root compression lifts lowlands but creates visible cell-edge steps (the savanna
   capture). A production-scale world would not need it.
4. **Mesh approximation.** Charter sag p99 3.27 u and field error max 2.18 u; far rings are visibly faceted at high
   relief.
5. **Fill rate.** 183.6× overdraw at L2; mobile GPU cost unmeasured.
6. **No GPU timing, no video.** Cloud browser only; sequential frames instead of a recording.
7. **Mobile gestures.** Dock and Places verified; drag-look, touch cancel and restoration were not driven
   programmatically.
8. **No pole capture.** Pole traversal is tested numerically, not photographed.
9. **Fungi.** Caps still read as flat bracket plates; distinct, but not domed.
10. **HUD cell index.** The reported cell is the floored continuous coordinate and the biome label uses that floor, so a
    pose at a cell centre reports `(i, j)` with fraction `i+0.5` and can name the neighbouring cell's biome at a coast.
11. **Colour is presentation.** Compared at 0.02 tolerance only when requested; a normal-noise flip at a biome edge is
    not a geography failure.

## 31. Evidence table

| # | Capture | Pose (cell; lon, lat; eye) | What it establishes |
| --- | --- | --- | --- |
| 1 | `r3-forest-095.png` | 62, 23; −23.2°, 31.4°; 0.95 u | Forest interior at the primary height: trunks, layered crowns, sky gaps, understory |
| 2 | `r3-forest-095-b.png` | same; heading 138° | Same place, different direction |
| 3 | `r3-forest-edge.png` | 17, 28; −136.3°, 18.8°; 0.95 u | Woodland/open boundary; also the coastal ground offset |
| 4 | `r3-grass.png` | 137, 31; 163.7°, 11.3°; 0.95 u | Open savanna and its cell-edge relief |
| 5 | `r3-ridge.png` | 18, 21; −133.3°, 36.6°; 1.35 u | Steppe ridge; relief readable, population sparse |
| 6 | `r3-coast-095.png`, `r3-coast-450.png` | 72, 8; 1.3°, 68.8°; 0.95 / 4.0 u | Coast without the black band; shelf, sand, sea |
| 7 | `r3-distant.png` | 17, 28; 2.2 u | Distant woodland silhouette across water |
| 8 | `r3-fungal.png` | 51, 51; −51.5°, −38.5°; 0.95 u | Fungal/mixed environment, caps and shelves |
| 9 | `r3-mixed.png` | 62, 24; 1.2 u | Mixed ecosystem with a clearing |
| 10 | `r3-mobile.png`, `r3-mobile-dock.png`, `r3-mobile-after.png` | 62, 23; 390 × 844 | Mobile view, dock open, after Places |
| 11 | `r3-move-1..3.png` | 33.24° → 37.36° N | Continuous movement with coordinates |
| 12 | `r3-highlat.png`, `r3-antimeridian.png` | 40, 60 (−78.8°, −61.1°); 0, 1 (−178.8°, 86.3°) | High latitude; antimeridian |
| — | `r1-forest-56/135.png`, `r2-forest-055/135/56.png`, `r2-coast.png` | Revision 1 / 2 poses | Before/after comparison |

## 32. Files, tests, governance

Changed files and captures: `spike2/R3-MANIFEST.md`. Tests: `t_m6_spike2.js` **111/111**, `t_m6_spike2_r3.js`
**110/110**, `t_m6_spike1.js` **202/202**. Benchmarks: `spike2/bench-results.json` (page), `spike2/bench-node.json`
(Node, unchanged from R2). No merge, no production integration, no threshold change, no self-acceptance; Spike 3
remains unauthorized.
