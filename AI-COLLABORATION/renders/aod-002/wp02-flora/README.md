# AOD-002 WP-02 — procedural flora architecture

`spike2/procedural/flora.js`, `tests/t_aod_flora.js`, suite transcript `t_aod_flora.txt`.
Node v24.22.1. No browser was used and none was needed: the module is pure maths and typed arrays.

## What is here

| export | what it returns |
| --- | --- |
| `treeSpec(seed, opts)` | habitat traits plus branch segments (`a`, `b`, `ra`, `rb`, `depth`, `sides`, caps) and leaf-cluster anchors |
| `treeGeometry(spec, opts)` | `{positions, normals, colors, indices, vertices, triangles}` — plain typed arrays, no three.js |
| `plantSpec(seed, opts)` | `kind: 'fern'` (arched rachis with opposite leaflets) or `'grass'` (tapered blades leaning with the wind) |
| `plantGeometry(spec)` | the same geometry shape for either plant |
| `floraBudget(spec)` | segment/ribbon/leaf counts and the triangle and vertex totals recomputed from the spec |

Habitat is `{light, moisture, wind}` in 0..1, also accepted flat (`{light: 0.9}`). It changes the tree before any vertex
exists: light widens the crown and deepens branching, moisture lengthens the leaves and thickens the canopy, wind
shortens and thickens the trunk and increases the lean. Branch radii follow the pipe model (a parent's cross-section
equals the sum of its children's, exponent 2.49), child azimuths advance by the golden angle, and each junction tapers
to 0.82 of the parent. Every generator seeds its own stream from `(seed, salt)`, so nothing reads a clock or
`Math.random`; the suite asserts both.

Budgets are construction rules. A tree with the default 3,000-triangle cap gets a 4-generation skeleton at 7 trunk
sides; a 400-triangle tree gets two generations at 5 sides; a 64-triangle tree gets one. Leaves are counted only after
the wood exists and thinned evenly to the remaining room, so the cap holds rather than being reported after the fact.

## Measured (Node, this run)

```
forest segs 40 leaves 151 wood 471 leaf 604 tris 1075 verts 1592 height 7.09 r 0.187 crown 3.71 depth 3
sun    segs 73 leaves 237 wood 823 leaf 948 tris 1771 verts 2566 height 7.45 r 0.170 crown 4.95 depth 4
dry    segs 15 leaves  48 wood 181 leaf 192 tris  373 verts  535 height 4.56 r 0.137 crown 1.71 depth 3
fern tris 288 verts 486 | grass tris 120 verts 150
400-budget tris 394 verts 562
```

`forest` is `treeSpec(4211, {light 0.65, moisture 0.55, wind 0.3})`; `sun` and `dry` are the same seed under other
habitats, so the difference is habitat response rather than a different seed. 200 mixed-habitat trees build **307,804
triangles in 247–296 ms** across runs (single Node process, four shared cores) — about 1.5k triangles per tree.

## Test result

```
  forest: 200 trees, 307804 triangles, 296.0 ms

22 passed, 0 failed
exit 0
```

(`t_aod_flora.txt` is this transcript; the forest timing varies by ~50 ms between runs, quoted in the text above as
the range actually observed.)

The suite covers determinism (spec JSON and byte-identical buffers), a different seed changing the skeleton, finite
positions/normals/colours, integer in-range indices, unit normals, monotone taper, children never outgrowing the parent,
ring/cap/leaf vertex counts matching the estimate, the default and 400-triangle caps, habitat monotonicity for light,
wind and moisture, habitat changing geometry rather than only colour, leaf colour channels in range, fern and grass
determinism and budgets, unknown plant kinds refused, the 200-tree forest build time, and the absence of clock/random/DOM
use in the module source (comments stripped before scanning).

Three defects were found by the suite and fixed before this evidence was recorded:

1. `floraBudget.vertices` counted a cap as `sides` vertices; the renderer emits one cap centre, so the estimate was 87
   vertices high on the default tree.
2. A 400-triangle budget produced 471 triangles, because the skeleton was built before the budget was consulted. Small
   budgets now reduce depth and sides instead of overrunning.
3. The source scan flagged `Math.random` in the module's own comment; the scan now strips comments first.

## Not verified

- **No browser render.** No page imports `flora.js` yet; the live spike renderer still draws its own vegetation. Nothing
  here claims the trees look right. Normals and winding are checked for unit length and index validity, not for
  back-face correctness in a shader or for material response under the WP-01 terrain lighting.
- **No integration into `main.js`.** Deliberately out of scope for this file set: the assignment reserved `main.js` and
  `live/index.html`, so wiring flora into streamed tiles is an integration-queue item.
- **No cross-process determinism run** (same process only), and no LOD or instancing measurement — the budget is per
  tree, not per forest tile.
- **Canopy density is candidate-limited for sparse habitats**: the `dry` tree uses 48 leaves although its budget would
  allow far more, because branch count and leaf density are low. That is the habitat model, not budget trimming, and it
  is stated here so nobody reads 373 triangles as the budget being misapplied.
