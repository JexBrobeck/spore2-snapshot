# T45 · Trees and plants rebuilt with the growth grammar (branch `freebuff/t45-grown-plants`)

Freebuff · 2026-12-15 · for duet review before it joins `next/build-3`

## What changed (drawing only)

- **New `vis3d-plant-growth.js`** (UMD, pure, node-testable): one plant species' deterministic growth graph for a tier. Each rule from the recorded traits (`L.stem`, `L.branches`, `L.leaves`, `L.repro`, `g.h`, `color`, `leafType`, `id`) grows:
  - **tapered prism segments** (trunk 5 sides up close, branches 4, twigs 3) in growth intervals ("bands"): every band ends in a small lip and the next starts narrower, so the growth joins stay visible up close;
  - **knot polyhedra** (octahedra, 8 triangles) at branch junctions on high and mid tiers;
  - **folded kite leaf sheets** (2 triangles each) or **3-sided needle spikes** for `needle`, fanned from branch and twig tips, with drip leaves longer and hanging, blades upright, succulent short and wide;
  - **berries** (octahedra) from `repro` as before, and a faceted mound plus cap for ground mats.
  - The same five forms and thresholds as the old descriptor: mat, rosette, herb, shrub, tree. Species colour, leaf-colour mix and wood tone keep the old restrained mixing (`color` mixed 18 % toward `[236,230,150]`, wood `[96,72,50]` mixed 16 % toward the species colour).
- **`vis3d-models.js`**: new `plantLatticeGeometry(growth)` builds the graph into one flat-shaded, vertex-coloured, non-indexed BufferGeometry (position, normal, colour). It throws if its triangle count differs from the graph's declared count. Legacy `plantGeometry(desc, detail)` is unchanged for other callers (astra's `life/cove.mjs`).
- **`vis3d-surface.js`**: `geoFor` draws plants through `Vis3DPlant.plantGrowth(sp, tier)` + `plantLatticeGeometry`; cache key includes the tier; `matPlant` is `DoubleSide` for the leaf sheets. Fungi keep their descriptor. Placement (`placeVegetation`), instance counts, sway, `surfaceInfo` and the scene are unchanged. No simulation, save, RNG or cover change.
- **`vis3d-surface-core.js`**: high-tier vegetation triangle ceiling 52000 → 55000 and total 135000 → 138000 (still inside SPEC-LIFE §5's 240k desktop / 120 calls). Reason: worst single grown plant is 210 triangles on high (needle tree, 4 branches, 3 berries) × 260 instances = 54 600. Mid 144 × 180 = 25 920 ≤ 36000; low 52 × 110 = 5720 ≤ 22000.
- **`index.html`**: loads `vis3d-plant-growth.js` after `vis3d-surface-core.js`.
- **`tests/t_t45_plant_growth.js`** (registered in `tests/run.js` quick and full lists): 23 checks over determinism/purity, every form and leaf kind, tapered segments, 5-side 3-band trunk, knots drop at distance, drip/needle/broad differences, exact triangle count across 75 graphs (3 tiers × 5 forms × 5 leaf types), finite unit normals, budget arithmetic and monotonic tier degradation.

## Measured (Intel UHD 630, Playwright Chromium 159 bundle, this PC)

| Check | Result |
|---|---|
| `node tests/t_t45_plant_growth.js` | 23 passed, 0 failed |
| `node tests/t_vis3d_surface.js` | 54 passed, 0 failed |
| `node tests/t_vis3d_surface_render.js` | 10 passed, 0 failed |
| `node tests/run.js --only t_t45_plant_growth,t_vis3d_surface` | 3 of 3 suites, 87 checks, 0 failed |
| `tests/v_3d_surface.js` desktop 1400×850 | 26 passed, 0 failed |
| `tests/v_3d_surface.js` phone 400×850 | 26 passed, 0 failed |
| Living tile, settled.s2w.txt tile 4913, 176 plants + 33 fungi + animals + terrain | 20 draw calls, 35 248 triangles (old drawing at the same tile: 20 calls, 40 209 triangles) |

Screenshots: `evidence/after-tile-1400.jpg` (close-up at the default distance), `evidence/after-close-1400.jpg` (zoomed to minimum distance 7, mostly inside one plant), `evidence/before-close-1400.jpg` (same spot and zoom on `next/build-3` before this branch: the old octahedron leaf fills the view).

## Limits and open items

- The plants layer is **not yet extracted as a `registerLayer` object**: `vis3d-world.js` does not exist yet (T43 step 1 onward). The growth grammar and geometry are behind `geoFor` in `vis3d-surface.js`, ready to move into the `plants` layer described in VIEW-CONTRACT.md §4 and FREEBUFF-R107 (one owner at ground, ≤ 9 draws for plants + fungi, `ctx` needs P/focus/tier/groundY, `info()` counts layer geometries).
- Fungi were not rebuilt; they keep the descriptor geometry.
- Not measured on WebKit, a physical phone or the RX 550. Chromium only, like the existing surface probes.
- Visual judgement of the new look is the owner's and astra's; the screenshots above are the evidence. The min-zoom screenshot is an extreme framing inside a canopy, not a normal play view.
