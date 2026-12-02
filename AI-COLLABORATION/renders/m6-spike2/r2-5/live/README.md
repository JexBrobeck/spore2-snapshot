# Live metre-scale landscape — Spike 2.5 Track B

`spike2/live/index.html` is the experimental vertical slice: recorded geography sampled through the cell-centred contract,
residency and hole-aware ownership from `stream.js`, presentation density from `representative.js`, and a THREE renderer
that builds metre-scale tiles, streams them, rebases its origin and disposes what leaves the resident set.

Open it through the repo's dev server (port 3000): `/spike2/live/index.html`. Controls: W A S D / arrows, drag to turn,
Shift to run, R to return to the start pose and anchor.

Query parameters, both for capture only:

- `?pace=90` — multiplies distance per step. The cloud browser renders at ~3 fps, so at 1× a scripted walk cannot reach
  the 150 m rebase boundary inside a session. It never changes the frame rate, geometry or residency rules.
- `?bench=1` — runs the fixed-length scripted walk and writes `window.__liveBench`.

## What is recorded, what is generated

| Quantity | Source |
| --- | --- |
| Ground elevation | `P.elev` sampled by `Vis3DSurface.heightAtCell(P, fi - 0.5, fj - 0.5)` — the Track A contract |
| Fine relief inside a cell | generated: three octaves, ≤ ~9 m, faded out below 20 m recorded elevation |
| Residency, levels, holes | `spike2/stream.js` (`plan`, `resolve`, `coverageFraction`) |
| Vegetation count and identity | presentation density (0.021 m⁻² near, 0.0009 m⁻² mid), keyed by tile and seed |
| Species mix | recorded cover shares when ecology ran; even split otherwise (this page does not run sim years) |
| Recorded abundance | 121 woody individuals per ~11,700 km² cell — reported in the HUD, never multiplied |

## Measured

`bench-live.json` (cloud browser, Apple M5 Pro ANGLE/Metal, 1280×800, ~3 fps rAF):
median frame 352.7 ms, p95 397.5 ms, worst 425.1 ms; 18 origin rebases; 55 resident tiles at peak; 313,750 triangles and
106 draw calls at peak; 1,365 tiles built and 1,314 disposed over the run; tile build 0.1 ms.

`walk-evidence.json`: 52 tiles at the start pose with 2 tiles carrying 35 holes; walking crosses the boundary (212 built /
162 disposed); returning home regenerates a set of tile keys identical to the start pose.

## Known gaps

- **Polar coverage is broken.** At 89.9° the near band admits only the subcells around the observer's own column: 12.7 %
  of a 150 m disc is covered. Subcell aspect there is 573:1 (2.97 m × 1,704 m). Recorded as an open defect in the
  ownership suite and the acceptance register; fixing it needs a polar-aware subdivision, which this revision did not do.
- Frame times come from a throttled cloud browser and say nothing about hardware smoothness.
- Only one fixture biome (conifer/mixed forest) is integrated; grassland, coast, mountain and fungal biomes are not.
- Tile mesh is flat-shaded with a generated detail term, not a full sub-cell terrain model.
