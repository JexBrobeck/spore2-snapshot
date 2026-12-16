# T64 rivers layer (VIEW-CONTRACT.md §4) — freebuff

Branch: `freebuff/t64-rivers-layer` (base `next/build-3` `aef9cb891e2323707c5fc6dd5a134a285c692bb0`).
New files: `vis3d-rivers-layer.js`, `tests/t_rivers_layer.js` (registered in `tests/run.js` quick and full).
No change to `vis3d.js`, `vis3d-surface.js` or the layer host: duet wires the region list in T43 step 2, astra wires the ground list after T58. Read-only on the planet: no simulation change, no planet RNG, no `saves.js` change; placement comes only from recorded `P.flow`, `P.elev` and (when present) `P.down`.

## What it is

`vis3d-rivers-layer.js` is an ES module exporting `createRiversLayer()`. It returns one layer object for the hook:

- `id: 'rivers'`, `owner: 'freebuff'`, `levels: ['region', 'ground']`.
- `budget: { ground: { draws: 2, tris: 8000 }, region: { draws: 2, tris: 4000 } }`.
- `build(ctx)` makes at most one vertex-coloured mesh in `ctx.group`; `frame(ctx, snap, dt)` is a static no-op (rivers do not sway or step); `dispose()` removes the mesh and disposes its geometry and material; `stats()` returns `{ level, draws, triangles, ribbons, candidates, dropped, budgetTris }`.
- A second `build` replaces the old set; `dispose` then `build` is safe.

### Threshold and downhill direction

- A cell starts a ribbon only when its recorded `P.flow` is **above 6000** (strict `> 6000`, the globe tint line in `vis3d-globe-core.js` cellColour) and it is land (`P.elev > 0`). A cell at exactly 6000 draws no ribbon; 6001 does.
- The ribbon runs from the cell centre to its downhill neighbour: `P.down[k]` when the recorded drainage is present and valid; otherwise the 8-neighbour (longitude wrapped, latitude clipped) with the greatest recorded flow at least equal to this cell's flow; otherwise, at a coast or sink, the steepest lower neighbour. No neighbour means no ribbon.
- Ribbon geometry: one quad (2 triangles) per river cell. Width at the source is `cell * min(0.45, 0.10 + 0.14 * log10(flow / 6000))`; width at the downstream end is `max(w0, width(flow[d], cell_d))`, so a river widens downstream and does not thin at the sea. `cell` is the local horizontal spacing of `ctx.cellToLocal`.
- Every vertex takes its y directly from `ctx.cellToLocal(i, j)` (source or downstream cell centre). The material uses `polygonOffset` to avoid z-fighting with the terrain instead of lifting the ribbon.
- Vertex colours run pale to deep blue with log flow. Material: `MeshStandardMaterial`, vertex colours, roughness 0.28, metalness 0, `DoubleSide`.

### Windows and budgets

- **Region**: `ctx.radius` cells around `ctx.focus` (default 12). Longitude wraps, latitude is clipped, each cell is visited once (works when `W` is smaller than `2 * radius + 1`).
- **Ground**: the 9x9 cell tile around `ctx.focus` (±4 cells), matching the surface tile of 9 cells at `SIZE / 9` per cell.
- Hard caps: region 4000 triangles, ground 8000 triangles; both at most 2 draws. `ctx.triBudget` and `ctx.budget.tris` lower the triangle cap (`budgetTris = max(0, min(hard, triBudget, budget.tris))`); `ctx.budget.draws` lowers the draw cap. One mesh is used per build (draws 1 ≤ 2).
- A tight triangle cap keeps the highest-flow ribbons first (tie: lower cell index), then draws the kept ribbons in cell order; `stats().dropped` counts candidates not drawn. Zero budget, zero draws, or no cell above 6000 leaves the group empty with `draws: 0`.

## Checks

- `node tests/t_rivers_layer.js`: **40 passed, 0 failed**. Covers shape and budgets; region construction on a stub ctx (6 river cells → 6 ribbons, 12 triangles, 1 draw), recorded `P.down` and flow-derived direction giving the same six ribbons, 6000/6001 threshold, source flow > 6000 for every ribbon, seam wrap, y from ctx.cellToLocal, log-flow widths growing 0.219 → 0.396, coastal width kept, radius window, polar row, purity (planet RNG throws; flow/elev/down arrays unchanged; frame static), determinism and rebuild replacement, tight-budget trimming top-flow first, zero budget, dispose freeing geometry and material, ground 9x9 tile within 2 draws / 8000 triangles, and a real settled fixture (`settled.s2w.txt`: 227 land river cells; best cell gives 88 ribbons / 176 triangles at region and 42 ribbons / 84 triangles at ground).
- `node tests/run.js --full --only life-slice-1,t_runner_gate,t_gate_record,t_watch_purity,t_vis3d,t_vis3d_globe,t_vis3d_surface,t_t45_plant_growth,t_t45_plants_layer,t_rivers_layer,t_vis3d_surface_render,t_t41_clock`: 22 of 22 suites, 347 checks, 0 failed (recorded after the run).

Not run: browser/page check (the layer is not wired yet by design: duet in T43 step 2 for region, astra after T58 for ground), WebKit or phone profile.
