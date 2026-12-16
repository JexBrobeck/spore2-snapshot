# T61 — region plant clusters with a grown look (branch `freebuff/t61-region-plants`)

Base `aef9cb891e2323707c5fc6dd5a134a285c692bb0`, branch `freebuff/t61-region-plants`, one commit.
Touches `vis3d-plants-layer.js` (region build) and `tests/t_t45_plants_layer.js` (T61 checks).

## What changed

- Region clusters (24×24 cells round the focus, one cluster per cell for the dominant recorded plant lineage, cover > 0.02) no longer instance an octahedron.
- Each kept lineage (top 5 by cell count) gets one grown silhouette geometry from the growth grammar: `PG.plantGrowth(sp, 'low')` → `plantLatticeGeometry`, flat vertex-coloured triangles. Up to 5 lineage meshes = 5 draws.
- Colours match the same lineage at ground: the base vertex colours are the same growth-grammar lattice palette the ground plants use (low-tier palette is a subset of the high-tier ground palette for the same species), and the per-instance tint uses the ground expression `0.9 + 0.2 * S.hash(seed, sp.id * 97 + n)` as a grey multiplier (0.9..1.1).
- Silhouettes are small: cover-scaled height `h = (0.55 + 1.25 * cover) * cell`, fitted uniformly to a footprint no wider than 0.9 cell and no taller than 1.8 cells; base sits on the cell ground height from `ctx.cellToLocal`; deterministic yaw from the cell hash.
- Budgets: region cap 12000 triangles (also bounded by `ctx.triBudget` and `ctx.budget`), 5 draws. Cells are ordered by cover then cell coordinates; if a full 25×25 mature-tree region exceeds 12000 tris it keeps the best 500 of 625 instances (24 tris each = 12000) and reports the rest in `dropped`. `triBudget = 0` draws nothing. RNG is not used; recorded arrays are not modified.
- `build()` now requires `window.Vis3DPlant` at region as well as ground, because region silhouettes come from the growth grammar.

## Test evidence (node, no browser)

`node tests/t_t45_plants_layer.js` at this branch tip: 50 passed, 0 failed.
T61 checks (9): region clusters are grown lattices from `plantGrowth(..., 'low')` not octahedra; one distinct geometry per lineage (5 draws, 5 geometries); geometry and base colours equal the growth-grammar lattice; colour palette is a subset of the same lineage at ground (high-tier lattice); instance tints are grey in 0.9..1.1; every silhouette fits 0.9 cell wide × 1.8 cells tall with uniform scale; tight `triBudget` trims without crossing the cap (40 tris → 2 draws/2 instances); zero `triBudget` draws nothing; full 25×25 mature-tree region trims to 12000 tris (500 of 625, 125 dropped).
NUMBERS: `layer_ground_draws 5`, `layer_ground_instances 320`, `layer_ground_tris 17504`, `layer_region_draws 5`, `layer_region_instances 430`, `layer_region_tris 8976`.

Model suite (`tests/run.js --full --only ...`): 21 of 21 tests, 316 checks passed, 0 failed.

Not run: browser render/visual check.
