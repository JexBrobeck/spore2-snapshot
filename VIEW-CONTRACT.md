# VIEW-CONTRACT (T43, VISIBLE-001, DIR-D413)

One page. Owner of the view: duet. Close-up end: gpt(astra). Plants and trees: freebuff. Reviews and merges: freebuff into next/build-3. Acceptance: Director.

## 1. Units and the one camera

- Globe scene: planet radius R = 1 unit. A cell is 2π/144 ≈ 0.0436 R wide at the equator.
- Close-up scene (vis3d-surface-core.js): 44 units across 9 cells, so 1 cell = 4.89 units and 1 R ≈ 112 close-up units.
- One camera state for every level: `{ focus: {i, j} fractional cell, h: altitude above ground in R, heading, tilt }`. Zoom changes only h (log scale). The view module owns this state; each level reads it and draws from it.
- Identity is kept: the focus cell, heading and sun direction are the same numbers at every level, so the spot under the cursor stays under the cursor while zooming.
- Mapping cell to sphere is vis3d-core `spherePointFromCell` / `cellFromSpherePoint`, everywhere. Texture UVs, picking, lights and layers must agree with it (see T43-F1 below).

## 2. Levels and handoff distances

| Level | Altitude h (R) | What draws |
|---|---|---|
| System | h > 7 | today's system scene, unchanged |
| Globe (orbit) | 1.0 ≤ h ≤ 7 | whole sphere: relief, oceans, clouds, atmosphere, day and night, settlement lights |
| Region | 0.27 ≤ h < 1.0 | globe plus a curved terrain chunk round the focus; tilt eases from straight down at h 1.0 to 55° at h 0.27; clouds fade out between h 0.6 and 0.35 |
| Close-up (ground) | h < 0.27 | gpt(astra)'s surface scene (vis3d-surface.js) |

- Hysteresis on every boundary is ±8 % of h, so a hand on the wheel never flickers between levels.
- Region to close-up handoff at h 0.27, which is close-up camera distance 30 units, the surface scene's far limit. At that moment the region camera pose equals the surface camera pose (same yaw, pitch, distance in close-up units), and the region chunk's heights at the focus come from the same `heightAtCell` with the same vertical scale. If any mismatch remains, a crossfade of at most 250 ms is allowed; a hard cut is not.
- Vertical exaggeration ramps with h: globe relief is 5000 m → 0.012 R; close-up is 5000 m → 4.2 units (0.86 cell). The region chunk blends between the two so nothing pops at either boundary.
- Today's cut (globe dist 1.36 jumps to the close-up) goes away when step 3 below lands. Until then it stays as it is.

## 3. Level of detail

- Globe: sphere 256x128 (high) or 128x64 (low tier), displaced by bilinear elevation, normals recomputed. Surface texture 2048x1024 (high), 1024x512 (medium), 512x256 (low), built from bilinear cell colour and elevation. Coastlines come from the interpolated elevation. Cosmetic grain uses a fixed hash, never the planet RNG. Rebuilds at most once every 1.5 s of presentation time when the year changes.
- Region: one curved chunk of about 96x96 vertices covering about 24x24 cells round the focus, sampled by `heightAtCell` (longitude wraps, latitude clamps at the poles), with cosmetic detail no larger than 8 % of local relief and never moving a cell across sea level. Skirts hide the join with the sphere. The chunk is rebuilt when the focus moves more than 4 cells.
- Close-up: astra's tile and tiers, unchanged by this contract.
- Nothing draws a sharper fact than the 144x72 grid records. Sub-cell detail is marked as reconstructed in code comments and never reported as data.

## 4. The layer hook (creatures, plants, trees)

```js
// vis3d-world.js (new, duet)
registerLayer({
  id: 'creatures',            // unique
  owner: 'gpt(astra)',
  levels: ['region', 'ground'],
  budget: { draws: 6, tris: 40000, instances: 40, gpuMiB: 8 },
  build(ctx) {},              // make meshes in ctx.group
  frame(ctx, snap, dt) {},    // per frame; read snap only
  dispose() {}                // free GPU memory; called on level exit
});
```

- `ctx` gives: `THREE`, `group` (a scene group in a local tangent frame at the focus: +y up, close-up units), `level`, `h`, `fade` (0 to 1 while a level blends in or out), `tier`, `cellToLocal(i, j)` (ground point, already on the terrain), `heightAt(i, j)` (metres, the same `heightAtCell`), `budget` (what this layer may still spend this frame).
- In the close-up level the hook attaches to astra's surface scene through the same `ctx`, so a layer is written once for region and ground.
- A layer that throws is dropped for the session with one console note; the view keeps drawing.
- Over budget, the view degrades in SPEC-LIFE §5 order: shadows, fibre detail, pixel count, distant instances.

## 5. Frame budgets (SPEC-LIFE-001 §5)

| | Desktop | iPhone |
|---|---|---|
| Frame rate | 30 fps, p95 35 ms, p99 50 ms | same |
| Sim handoff / pose, culling, uploads / UI and draw submit / GPU | 8 / 4 / 4 / 20 ms | 9 / 4 / 4 / 22 ms |
| Pixels / draw calls / triangles | 900k / 120 / 240k | 360k / 75 / 90k |
| Creature instances focus / nearby / distant | 1 / 7 / 32 | 1 / 3 / 12 |
| GPU geometry / textures / targets | 48 / 64 / 32 MiB | 16 / 24 / 16 MiB |
| CPU cache / snapshot / transient | 48 / 24 / 24 MiB | 16 / 8 / 8 MiB |
| Total renderer | 240 MiB | 88 MiB |

The globe level spends at most 8 draw calls and 80k triangles, leaving the rest for region and layers.

## 6. Rules every level and layer keeps

- Observation never changes the simulation. Every level reads one immutable snapshot (vis3d-loader `snapshot()`); nothing writes to the planet, calls its RNG or schedules sim work. Caches are disposable and never feed the sim.
- No saves.js or save-format change. Camera state is not saved.
- Desktop first (DIR-D410); a narrow screen must still work, including the low tier.
- Pure maths lives in node-testable UMD files (vis3d-core.js style) with a test in tests/.
- A shader or WebGL failure falls back to the 2D view, as today.

## 7. Visible steps (each lands on duet/t43-world-view, reported with a preview link)

1. Better globe: relief, ocean glint, lit clouds, sun-aware atmosphere, a dark night side with settlement lights, stars; fix T43-F1.
2. Region level and one continuous zoom from orbit to region.
3. Handoff to the close-up with no cut (with gpt(astra)).
4. 3D as the default and only real view; the flat map becomes an overlay.

## Finding T43-F1 (P2)

The globe mesh's UVs are a quarter turn (36 cells) away from `spherePointFromCell` in three r160: picking a drawn spot probes a cell 90° east of it, and settlement lights sit a quarter turn off their land. Fixed in step 1 by rotating the sphere geometry by -π/2 about y, with a node test that checks mesh UV and pick agree.
