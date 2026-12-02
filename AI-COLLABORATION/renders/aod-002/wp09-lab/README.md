# AOD-002 WP-09 — procedural lab harness

A page that draws the renderer-free AOD-002 modules, so their silhouettes can be reviewed before anything is wired into
the spike's terrain renderer.

## Files

| File | Purpose |
| --- | --- |
| `spike2/procedural/index.html` | Page shell, panels, canvas. Loads `settlement.js` and `budget.js` as classic scripts (they are UMD), then `lab.js` as a module. |
| `spike2/procedural/lab.js` | Builds one 260 m synthetic patch, a forest, a fungus scatter, one animated quadruped, one settlement, an orbit camera and a HUD from `hud.js`. |
| `spike2/procedural/lab-exports.test.mjs` | Node check that every export `lab.js` calls exists with the shape it expects. 12 checks. |

Query parameters: `?seed=<text>` (all placement), `?view=forest|fungi|fauna|town|wide`, `?stats=1` (prints
`LAB_STATS {…}` to the console every 30 frames with instance count, triangle count, building count and camera position).

## What the page draws

- **Terrain.** A 260 m patch, 96×96 segments, heights from three sine octaves plus a pond basin and a levelled shelf
  under the town. Vertex colours come from `materials.terrainAlbedo` (grass / dry grass / soil / sand at the shoreline /
  rock on steep slopes); fog is `THREE.FogExp2` at `materials.fogDensity(30, 0.62)` and the background is
  `materials.skyGradient(0.06)`. The snow band is not visible here because the patch tops out around 6 m while the
  31° snow line is about 4,200 m — correct behaviour, not a missing band.
- **Flora.** 44 trees, each built with a 520-triangle cap, plus 14 ferns and grass tufts, merged into one geometry.
- **Fungi.** 52 bodies across all five `KINDS`, at growth 0.55–1.0, merged into one geometry.
- **Fauna.** One quadruped from `fauna.anatomy`, posed every frame by `animation.gait('walk', phase)`. Each bone is an
  independent pivot at its rest head — it reads as a walking animal, but it is not a solved hierarchical rig and nothing
  is skinned. This is stated in the page panel too.
- **Settlement.** `settlement.layout` on a geography sampler (population 900, village scale) with its non-indexed
  triangle soup lifted onto the shelf and normals computed by three.js.
- **HUD.** Text comes from `hud.js`'s model and is written with `textContent`; there are no HTML strings for game text.

Determinism: placement uses one FNV-seeded stream per subsystem, so the same `?seed` and `?view` produce the same
instance and triangle counts. The camera is an orbit rig (drag to rotate, wheel to zoom), not the walking camera from
`camera.js`; that module is exercised by its own suite and by WP-05's evidence.

## Checks actually run

```
$ node --check spike2/procedural/lab.js          # clean
$ node spike2/procedural/lab-exports.test.mjs    # 12 passed, 0 failed
```

`lab-exports.test.mjs` builds real trees, every fungus kind, a quadruped skeleton, a gait pose, a settlement layout and
its geometry, and a HUD sequence, and asserts the exact shapes `lab.js` consumes: indexed flora/fungi soup with colours
the same length as positions, `geometry.positions.length % 9 === 0` for the non-indexed settlement, gait joint names
including `pelvis`, and HUD focus/notice/prompt/compass fields.

Settlement geometry measured in Node with a flat sampler (the page's terrain sampler differs, so this is a scale check
rather than the page's exact count): population 320 → 53 buildings / 1,010 triangles; population 900 → 150 buildings /
3,046 triangles, stage `town`. The page uses 900.

Expected page total, from the per-module budgets the Node checks confirmed: terrain ≈ 18.4k triangles, flora ≈ 26k,
fungi ≈ 10k, settlement ≈ 4k, animal < 1k — comfortably inside the 120k target. **This is arithmetic from module
outputs, not a measured `renderer.info` reading.**

## Not verified

- **Nothing in this harness has been seen running.** The static server on port 3000 serves a different worktree in this
  session, and this assignment explicitly did not request a browser. No screenshot, no WebGL check, no confirmation that
  the scene is lit or that the camera poses frame their subjects. This is the first item for the browser queue.
- The terrain normals, water plane edge and fog density are chosen to look plausible, not tuned against a render.
- The animal's pivot-only articulation is a sketch; joint transforms are not inherited, so limbs can separate under
  large rotations.
- `settlement.js` and `budget.js` are UMD (`window.SpikeSettlement`, `window.SpikeBudget`), unlike the other modules in
  this folder, which are ES modules. The page loads them as classic scripts. They are sibling-owned files and were not
  changed; if they are meant to be ESM, that is a one-file change in each plus removing the two script tags.

## How to open it

From the worktree root, with any static server: `spike2/procedural/index.html?seed=aod2&view=wide&stats=1`. It needs no
build step and no network beyond the vendored three.js.
