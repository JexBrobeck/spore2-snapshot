# WP-04 — procedural fungal morphology

`spike2/procedural/fungi.js` (pure ES module, no imports, no three.js, no DOM) and `tests/t_aod_fungi.js`.
Nothing in production imports it, and nothing was rendered for this package.

## What was measured

`node --check` clean on both files. `node tests/t_aod_fungi.js` → **13 passed, 0 failed** (`test-output.txt`).

Mature bodies, seed `readme`, humidity 0.7 / substrate 0.5 / light 0.5:

| kind | triangles | budget | vertices | extent (m) |
| --- | --- | --- | --- | --- |
| cap | 178 | 336 | 534 | 2.618 |
| bracket | 208 | 480 | 624 | 2.376 |
| coral | 220 | 900 | 660 | 2.544 |
| puffball | 132 | 320 | 396 | 0.931 |
| mat | 63 | 260 | 189 | 1.944 |

A 500-body meadow (all five kinds, varied seeds and habitats, growth 0.6–1.0) built **76,424 triangles in 40.4 ms (an earlier run took 30.0 ms; single runs, not a benchmark)**
in Node 24.22.1 on this VM. The test asserts under 2000 ms; the number above is a single run, not a benchmark.

Growth: a partial body is the same species at lower `t`. Cap radius and every kind's extent are asserted
non-decreasing across `t = 0 … 1`, triangle count never decreases, and `t = 0.15` produces a smaller but valid body.
The cap at `t = 0.3` is 0.632 m radius / 172 triangles against 2.618 m / 178 at maturity.

## Covered by the test

- Determinism for every kind (identical buffers and descriptor for the same seed, habitat and `t`); different seeds
  change the cap's proportions.
- No NaN/Infinity in positions, normals or colours at `t = 0, 0.05, 0.3, 0.75, 1`; integer indices in range;
  normals unit length within 1e-5; buffer lengths consistent.
- Gill count and uniform angular spacing read back from the emitted geometry, not just the descriptor; gills unfurl
  under the cap with growth.
- Habitat response: humidity enlarges every kind, substrate darkens and light brightens the spore surface, wetter
  brackets carry more lobes, coral keeps branching order 3 with ≥10 branches.
- Budget: every kind at `t = 0.05/0.5/1` stays inside its declared budget, and no budget exceeds 900 triangles.

## Not verified

- **Nothing was drawn.** No screenshot, no renderer integration, no visual judgement of silhouette, colour or scale.
  The renderer's existing foliage is untouched; wiring this module in is WP-02 integration work.
- Normals are flat per face (no smooth shading), and the bracket's underside/rim is a closed slab rather than a
  thin double-sided sheet — both are acceptable for a prototype but visually unproven.
- Growth is monotone but not biologically calibrated: no fruiting delay, no senescence, no spore release, no
  per-species trait table. Habitat response is monotone by construction, not fitted to data.
- No collision, no LOD selection, no instancing path, and no GPU upload test.

## Notes for the integrator

All builders take `{ kind, seed, habitat: { humidity, substrate, light } }` and `growth`. `describe(spec)` returns the
mature descriptor without geometry. Colours are linear 0–1 triples suitable for a `Float32BufferAttribute` with
`vertexColors: true`; positions are metres with the base at y = 0. Buffers are non-indexed in practice (each triangle
gets its own vertices), so `indices` is sequential and can be ignored by a caller that draws arrays directly.
