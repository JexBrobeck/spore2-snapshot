# T63 — seasonal plants (branch `freebuff/t63-seasonal-plants`)

Base `aef9cb891e2323707c5fc6dd5a134a285c692bb0`, branch `freebuff/t63-seasonal-plants`, one commit.
Touches `vis3d-plants-layer.js` (ground plants) and `tests/t_t45_plants_layer.js` (T63 checks).

## What changed

- `seasonOf(P, k)` reads the focus cell's recorded fields: `Ts`, `Tmean`, `ice`, `soil`.
  - `cold = clamp((Tmean - Ts) / 12, 0, 1)`
  - `turn = min(1, cold / 0.6)` (deciduous leaf turn)
  - `snow = ice > 0.3 ? min(1, (ice - 0.3) / 0.4) : 0`
  - `dry = soil < 0.3 ? min(1, (0.3 - soil) / 0.3) : 0`
  - Missing `Ts` defaults to `Tmean`, missing `ice` to 0, missing `soil` to 1 (neutral; existing warm tests unchanged).
- `applySeason(G, sp, season)` changes colour and leaf count only, for plants:
  - Deciduous (`sp.leafType === 'deciduous'`): leaf colours mix toward `AUTUMN [200,124,44]` by `turn`; leaf count thins to `keep = max(1, round(sheets * (1 - 0.65 * cold)))` by removing the last leaf sheets and subtracting their triangles. Evergreen needle plants keep full count and colour.
  - Dry tint: mix toward `DRY [176,148,92]` by `dry * 0.55`.
  - Snow: mix toward `SNOW [236,241,247]` by `snow * 0.75`.
  - Stems, knots, caps and berries are untouched; fungi are untouched.
- Ground build calls `PG.plantGrowth` → `applySeason` → `plantLatticeGeometry` per plant instance. No simulation, RNG, or recorded arrays are read or modified beyond reading fields; deterministic.

## Test evidence (node, no browser)

`node tests/t_t45_plants_layer.js` at this branch tip: 55 passed, 0 failed.
T63 checks (14): warm/cold same draws, instances and placement, no RNG, arrays unchanged; deciduous leaf triangles drop (12 → 6) with non-leaf prefix and berry suffix identical and leaf colour delta > 0.05; warm matches direct `plantLatticeGeometry(plantGrowth(deciduous,'high'))`; needle evergreen unchanged; ice 0.3 equals ice 0 and ice 0.8 is colour-only and brighter; low soil is colour-only and moves R−G toward straw; cold deterministic; seasonal plants stay ≤ 64000 tris and inside ground budgets; fungi unchanged through cold/snow/dry.
NUMBERS: `layer_ground_draws 5`, `layer_ground_instances 320`, `layer_ground_tris 17504`, `layer_region_draws 5`, `layer_region_instances 430`, `layer_region_tris 3440`.

Model suite (`tests/run.js --full --only ...`): 21 of 21 tests, 321 checks passed, 0 failed.

Not run: browser render/visual check.
