# Spike 2 Revision 2 — changed-file manifest

Branch `m6-spike-2`, base `abf36f3` (Revision 1 delivery). Everything is experimental; `main` is untouched.

## Implementation

| File | State | What it does |
| --- | --- | --- |
| `spike2/planet.js` | modified | Exact spherical direct geodesic (`destination`), heading transport along the great circle, `walkerRadius` treating water as walkable at the sea surface, rendered-ground callback into the camera frame |
| `spike2/terrain.js` | modified | Persistent 18-ring disc (3,457 verts / 6,720 tris), continuous re-anchor on the focus fraction, centre-fan normals with the sign fixed, `renderedRadiusAt`, `groundRadiusAt`, `rimExposure`, `meshIntegrity`, barycentric raster for interpolation checks |
| `spike2/crowns.js` | modified | Volumetric crown masses (80-face centre, 20-face satellites), skeleton, thin twigs, leaf cards, crown thickness from the plate's own height, fungi dome/rim, curved grass prisms, three detail levels |
| `spike2/pop3d.js` | modified | Placement on the rendered triangle, cell clamp ±0.48 SIZE, near/detail split independent of stands, stand scale clamp 0.5–2 |
| `spike2/scene.js` | modified | Continuous render path, ground-following camera with snap-up/ease-down, trunk collision, `clearSpawn`/spawn clearance, `traverse`, `measureOverdraw`, geometry-level comparison, `bench()` with `traversalRepeat` reporting `sameMeshSignature`/`countersSame`, `gpuTimerProbe`, patch-residency wiring |
| `spike2/index.html` | modified | Dry clearing within 8 cells of the forest, coast requires `e > 2`, ridge constrained to `e ≤ 34`, opening pose, responsive chip + Places dock (closed by default, hides the pad while open), pad wired for every pointer type, `clearSpawn` in the debug API |
| `spike2/collide.js` | new | Trunk push-out in geographic coordinates, altitude clamp, collider helpers |
| `spike2/patchres.js` | new | Disjoint 9-cell patch tiles, deterministic anchors, 9-cell residency window, eviction, per-patch accounting |
| `spike2/storage.js` | new | Object / packed typed-array / hybrid candidate stores with identical read-back, byte-level regeneration and ranking |

## Tests and measurements

| File | State | What it holds |
| --- | --- | --- |
| `tests/t_m6_spike2.js` | modified | 111 checks, 0 failed: geodesy, winding/area/manifold/overlap, interpolation, rendered-ground placement, rim, re-anchor continuity and determinism, storage layouts, collision, patch residency |
| `tests/t_m6_spike1.js` | unchanged | 202 checks, 0 failed (regression) |
| `tests/bench_spike2_r2.js` | new | Node bench: storage retained bytes with `--expose-gc` + `arrayBuffers`, construction, ranking, replacement cycles, eviction, terrain rebuilds, anchors, traversal, world replacement |
| `spike2/bench-node.json` | new | Output of the Node bench |
| `spike2/bench-results.json` | modified | Page bench: geometry levels, overdraw, frame intervals, replacement, traversal, anchors, environment |

## Captures (`spike2/renders/`)

| File | Shows |
| --- | --- |
| `r2-opening-1440.png` | Opening pose, 1440×900, HUD and presets visible |
| `r2-forest-055.png` | Dense forest interior at eye 0.55 u, trunks and canopy; also the undiagnosed black water band |
| `r2-forest-135.png` | Same cell at eye 1.35 u with spawn clearance |
| `r2-forest-56.png` | Same cell at eye 5.6 u — a crown mass with no clearings (documented failure) |
| `r2-mixed.png` | Mixed ecosystem, ground level |
| `r2-coast.png` | Vegetated savanna coast, chosen by cover among cells with water neighbours |
| `r2-ridge-75.png` | High-relief barren ground at 58.75° N, eye 7.5 u |
| `r2-mobile-closed.png` | 390×844, chip + Places button + pad, dock closed |
| `r2-mobile-places.png` | 390×844, Places dock open, pad hidden |
| `r2-mobile-touch.png` | 390×844 after pad-driven traversal and turn |
| `r2-motion-0..3.png` | Four consecutive frames while running, with positions and chunk counts recorded |
| `r1-forest-135.png`, `r1-forest-56.png` | Revision 1 at the same poses, for the before/after table |

## Documents

| File | Change |
| --- | --- |
| `AI-COLLABORATION/reference/VISUAL-008-M6-SPIKE2-3D-LANDSCAPES.md` | Revision 2 appendix (§11–§21): track-by-track changes, measurements, before/after, failures, environment, manifest, governance |
| `AI-COLLABORATION/reference/VISUAL-008-M6-SPIKE2-3D-ARCHITECTURE-PROPOSAL.md` | §8 Revision 2 status: what changed, what the proposal got wrong, what remains |
| `AI-COLLABORATION/reference/VISUAL-ACCEPTANCE-REGISTER.md` | Revision 2 row; item 7 (packed storage) updated from "not investigated" to the measured, non-adopted result |
| `AI-COLLABORATION/reference/VISUAL-008-M6-SPIKE3-PROPOSAL.md` | New, separate Spikes 3 proposal — proposed only, unauthorized |

## Deliberately unchanged

`sim.js`, the save format, the reference hashes, `vis3d-core.js`, `vis3d-surface-core.js`, `vis3d-models.js`, `closeup.js`,
`spike0/*`, `spike1/*` (including the Revision 1 `present.js` bands). No acceptance threshold was modified, no branch was
merged, and no production renderer was touched.
