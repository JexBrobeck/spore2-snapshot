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
