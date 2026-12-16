# T45 plants layer (VIEW-CONTRACT.md §4) — freebuff

Branch: `freebuff/t45-plants-layer` (base `next/build-3` `ed0e2d0fc5c24aaf53382ed4d1ce407bffac9870`).
New files: `vis3d-plants-layer.js`, `tests/t_t45_plants_layer.js` (registered in `tests/run.js` quick and full).
No change to `vis3d-surface.js` or `vis3d.js`: gpt(astra) wires the ground attachment there, duet's `vis3d-world.js` registers the layer.

## What it is

`vis3d-plants-layer.js` is an ES module exporting `createPlantsLayer()`. It returns one layer object for the agreed hook:

- `id: 'plants'`, `owner: 'freebuff'`, `levels: ['region', 'ground']`.
- `budget: { ground: { draws: 9, tris: 64000, trisPhone: 30000, instances: 320, gpuMiB: 16 }, region: { draws: 5, tris: 12000 } }`.
- `build(ctx)` makes the instanced meshes in `ctx.group`; `frame(ctx, snap, dt)` sways ground plants only (no simulation step, no RNG, no save); `dispose()` removes every mesh, disposes every geometry and material it made; `stats()` returns the current counts for tests and `info()`.
- `build` and `dispose` are safe to call in any order; a second `build` replaces the old set.

### Ground (`ctx.level === 'ground'`)

- Plants come from `Vis3DSurface.placeVegetation(P, focus, tier)` and draw through `Vis3DPlant.plantGrowth` + `plantLatticeGeometry` (T45 grown lattice). Fungi come from `placeFungi` and draw through `Vis3DPlant.fungusGrowth` + `plantLatticeGeometry` (T50 grown bodies: mat, club, bracket, button, broad, gilled; tapered stalk, domed cap, underside gill disc, fringe blades).
- At most 5 plant meshes and 3 fungus meshes (8 draws ≤ 9), sorted by instance count so a species-rich tile drops the rarest lineages first. Instance caps 260 plants + 60 fungi = 320; geometry follows the current tier; `ctx.groundY(x, z)` is used when given, else `heightAtWorld(terrainWindow(P, focus, prof.grid), x, z)` — the same window and profile as the surface.
- `build()` trims instances to the triangle budget before it makes a mesh: 64000 on desktop, 30000 on the low (phone) tier or when `ctx.phone` is true; `ctx.triBudget` may lower it further. `stats().budgetTris` reports the cap that was used, and `stats().dropped` counts trimmed instances too. T45-F13: when fungi are present, 12.5% of the cap is reserved for them before plants take the rest (8000 desktop, 3750 phone); unused plant budget falls through to fungi, and a fungi-free tile gives plants the whole cap.
- Materials are made per build and freed by `dispose()` with the meshes and geometries.
- Per-instance tint and sway match the old `vis3d-surface.js` plant/fungus update (`tint 0.9..1.1`, sway 0.018 rad plants / 0.012 rad fungi at 1.3 / 0.9 rad/s).

### Region (`ctx.level === 'region'`)

- One cluster per cell for 24×24 cells round the focus (longitude wraps, latitude clamps at the poles, sea cells skipped), coloured by the dominant plant lineage recorded in that cell (`cover > 0.02`), using `ctx.cellToLocal(i, j)` so cluster centre sits on the ground height the chunk uses.
- Octahedron cluster: 8 triangles, radius 0.28–0.70 of a cell and height 0.55–1.80 of a cell by cover; at most 5 lineage meshes (5 draws, 625 cells × 8 = 5000 triangles ≤ 12000).

## Test evidence (node, no browser)

`node tests/t_t45_plants_layer.js` at this branch tip: 41 passed, 0 failed.
NUMBERS: `layer_ground_draws 5`, `layer_ground_instances 320`, `layer_ground_tris 24200`, `layer_region_draws 5`, `layer_region_instances 430`, `layer_region_tris 3440`.
T50 checks: fungus geometry is the grown lattice (non-indexed, vertex-coloured flat triangles; triangle counts match `fungusGrowth`); T45-F13 reserve on a tight budget (fungi kept, a fungi-free tile still gives plants the full cap); T45-F16 drawn fungus scales match `q.scale` and differ from the old re-hash expression. Checks cover: layer shape and budgets; ground build on a seam-adjacent tile with frozen species records and a planet RNG that throws if used; draw/instance/triangle limits; plants + fungi both owned once (no double draw); grown-lattice attributes; frame moves matrices without changing counts; a worst-case full-cover mature tree tile (260 instances ≤ 64000 tris); a tight triangle budget trims instances in build; low tier ≤ 30000 and reports its cap; rebuild and dispose; dispose frees every material; factory made before the surface scripts load still builds; region clusters ≤ 5 draws / 12000 tris, extra lineages dropped, sea cells empty, RNG untouched.

`node tests/run.js --only t_t45_plants_layer,t_t45_plant_growth,t_vis3d_surface` was run with this branch.

## Wiring notes

- duet: `vis3d.js` imports `./vis3d-plants-layer.js` and calls `registerLayer(createPlantsLayer())` once. At region and ground the view passes the contract `ctx`; ground needs `group`, `tile`, `tier` and `groundY` (optional; without it the layer uses `heightAtWorld` on its own `prof.grid` window); `heightAt` is not read at ground. Region needs `group` and `cellToLocal`. The factory reads `window.Vis3DSurface` and `window.Vis3DPlant` at `build()` time, not at import or factory time, so it may be created before those scripts load; `build()` throws a clear message if either is missing.
- gpt(astra): in `vis3d-surface.js`, after terrain is ready, call the plants layer's `build(ctx)` with `{ THREE, P, focus, tier, group: content, tile: { size: SIZE, crop: CROP }, groundY: (x, z) => S.heightAtWorld(win, x, z), heightAt: (i, j) => S.heightAtCell(P, i, j) }`, call `frame(ctx, snap, dt)` in the frame path after the surface updates its time, and `dispose()` when tearing the tile down or leaving ground. The layer animates its own `cur.time`; it does not need the surface's clock.
- No double draw (SENTINEL-R83 T45-F5): once the layer is wired, the surface must stop drawing its own plants and fungi, not only on `setStructural`. Remove the `makeInstances()` plant and fungus meshes and the `syncEcology()` call that rebuilds them; `setStructural` starts with `clearContent(true)`, which drops the surface's meshes but never the layer's, so a later `syncEcology` would add a second copy. The layer is the sole owner of every plant and fungus mesh at ground.
- Placement matches the surface: `placeVegetation` and `placeFungi` already scatter within `SIZE * 0.46` / `SIZE * 0.42`, and the layer adds no distance cull. At 465dad72 `vis3d-surface.js` had no plant fade or distance drop either; if astra adds one, the layer should mirror it (SENTINEL-R83 T45-F6).

## Follow-up fixes (duet-R97 findings)

- **SENTINEL-R83 T45-F12 (duet-R102):** ground plants and fungi now use each item's own `q.scale` from `placeVegetation` / `placeFungi` instead of re-hashing the trimmed index, so trimming to `ctx.triBudget` never changes a plant that stays (node checks: full build and trimmed prefix for plants and fungi).

- **T45-F5 / SENTINEL-R83 T45-F7:** `buildGround` now trims by triangles (see above) before creating a mesh, on every build. Tested with `ctx.triBudget = 1000` (triangles ≤ 1000, fewer instances, `dropped > 0`) and on the low tier (cap 30000 reported and held).
- **SENTINEL-R83 T45-F9:** `createPlantsLayer()` now reads `window.Vis3DSurface` / `window.Vis3DPlant` at `build()` time (tested with the factory made while `window` is empty). Ground `ctx` uses `groundY`, not `heightAt`; notes above corrected.
- **SENTINEL-R83 T45-F8:** frame still poses every instance on the CPU each frame (same as the surface); no frame-time measure exists until the page wiring lands.
- **T45-F6:** the three materials are now made per build and disposed in `dispose()` with the meshes and geometries; the test listens for the material dispose events (2 of 2 freed).
- **T45-F2 (sentinel):** `tests/t_vis3d_surface.js` NUMBERS keys are now `surface_<tier>_category_tris` (sum of category ceilings) and `surface_<tier>_total_tris` (declared total), so 135000 and 138000 no longer share a name.

## Answers to SENTINEL-R82 T45 findings

- **T45-F1 (high vegetation 52000 → 55000):** `prof.plants` is 260 on high, and `placeVegetation` count = `round(260 * (0.35 + 0.65*rich) * (0.55 + 0.45*leaf))` reaches 260 when `rich = 1, leaf = 1`. So 210 × 260 = 54600 is a reachable per-tile, per-category ceiling (worst mature tree species, full cover), not a typical tile; the living tile fixture has 176 plants and 35248 total triangles. The new layer test checks the full-cover mature tree tile: 260 instances, 26520 triangles in this fixture (105 triangles per grown high-tier tree for this form; 210 is the global worst form).
- **T45-F2 (NUMBERS `surface_high_tris 135000` while check measured 138000):** not stale. `NUMBERS surface_high_tris` prints `budgetSums(tier).tris`, the sum of the category ceilings (10000 + 1000 + 55000 + 12000 + 55000 + 2000 = 135000). The check compares that sum against `budget('high').total[0]` = 138000. Both numbers are correct and measure different things.
- **T45-F3 (growth not behind a layer budget):** this module is the fix; it is tested in node and waits only for the wiring above (astra's `vis3d-surface.js`, duet's `vis3d-world.js`). Until it is wired, the page still uses the whole-surface budget.
- **T45-F4 (matPlant DoubleSide doubles leaf rasterisation):** kept deliberately for folded kite leaves; no frame-time measure yet, will record one with the layer landing on the page.

## Limits

- Node-tested only so far; not wired in a page, so the in-page `info()` count and the no-double-draw check against the surface are for the wiring step.
- The triangle trim path in `buildGround` is reachable in tests through `ctx.triBudget`; at current caps a full-cover tile stays inside 64000 even on the high tier (260 × 210 = 54600 worst case), so the trim is a guard, not a routine cut.
- Fungi still use `fungusGeometry` descriptors, not a grown grammar.
- No visual change on `next/build-3` from this branch alone.

## T50 — fungi grown with the growth grammar (T45 step 3)

- `vis3d-plant-growth.js` now grows fungi from `L = { roots, stalk, cap, digest }`, `g.h`, `color`, `id` and tier: forms mat, club, bracket, button, broad, gilled; tapered stalk segments with growth bands, domed cap with underside gill disc (optional cap apex height in `plantLatticeGeometry`), fringe blades on gilled caps, spore knots on mat/club. Exports `fungusGrowth(sp, tier)` and `maxFungusTriangles(tier)`. Worst fungus triangles: 64 high, 54 mid, 49 low; at the tier fungus cap (60/45/30) that is 3840/2430/1470, inside the fungi budgets 12000/9000/6000.
- `vis3d-plants-layer.js` no longer imports or calls `fungusGeometry`/`modelSpec`: both plants and fungi build geometry through `plantLatticeGeometry(PG.plantGrowth / PG.fungusGrowth)`. `matFungus` is DoubleSide like the plant material (flat-shaded folded fringe blades).
- Tests: `t_t45_plant_growth` 40 passed, 0 failed (adds T50 growth checks), `t_t45_plants_layer` 41 passed, 0 failed (adds T50 grown-fungus, T45-F13 reserve and T45-F16 scale checks). Full model run on the branch: 20 of 20 suites, 260 checks, 0 failed; `v_3d_surface` 27/0 at 1400x850 and 400x850 on GPU Chromium; settled close-up tile 6336 draws 8 layer draws, 230 instances, 11586 layer triangles (was 14082 with descriptor fungi).
- T45-F11 rebuild timing (Node 26, 24 builds, settled tile 6336, includes dispose + build; this host): one focus change (6336 <-> 6337, desktop high) median 1.44 ms, p95 2.27 ms, max 2.88 ms; one narrow flip (wide -> narrow cap 30000, same tile) median 1.16 ms, p95 1.51 ms, max 1.52 ms. This is the CPU layer rebuild on the frame that rebuilds, not a GPU frame time.
