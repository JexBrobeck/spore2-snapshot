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
| Region | 0.27 ≤ h < 1.0 | globe plus a curved terrain chunk round the focus; tilt eases from straight down at h 1.0 to 55° at h 0.27; globe clouds fade out from h 0.6 while a region cloud sheet fades in over them and fades out again across the handoff band (T120) |
| Close-up (ground) | h < 0.27 | gpt(astra)'s surface scene (vis3d-surface.js) |

- Hysteresis on every boundary is ±8 % of h, so a hand on the wheel never flickers between levels.
- Region to close-up handoff at h 0.27, which is close-up camera distance 30.25 units (0.27 x 112.05), the surface scene's far limit. At that moment the region camera pose equals the surface camera pose (same yaw, pitch, distance in close-up units), and the region chunk's heights at the focus come from the same `heightAtCell` with the same vertical scale. If any mismatch remains, a crossfade lasting 250 ms, no longer, is allowed; a hard cut is not.
- Vertical exaggeration ramps with h: globe relief is 5000 m → 0.012 R; close-up is 5000 m → 4.2 units (0.86 cell). The region chunk blends between the two so nothing pops at either boundary.
- Today's cut (globe dist 1.36 jumps to the close-up) is gone from step 3: see 'Step 3 as built'.

## 3. Level of detail

- Globe: sphere 256x128 (high) or 128x64 (low tier), displaced by bilinear elevation, normals recomputed. Surface texture 2048x1024 (high), 1024x512 (medium), 512x256 (low), built from bilinear cell colour and elevation. Coastlines come from the interpolated elevation. Cosmetic grain uses a fixed hash, never the planet RNG. Rebuilds at most once every 1.5 s of presentation time when the year changes.
- Region: one curved chunk of 97x97 vertices (96x96 quads) covering 25x25 cells, from -12.5 to +12.5 cells round the focus cell, sampled by `heightAtCell` (longitude wraps, latitude clamps at the poles), with cosmetic detail no larger than 8 % of local relief and never moving a cell across sea level. Skirts hide the join with the sphere. The chunk is rebuilt when the focus moves more than 4 cells.
- Close-up: astra's tile and tiers, unchanged by this contract.
- Nothing draws a sharper fact than the 144x72 grid records. Sub-cell detail is marked as reconstructed in code comments and never reported as data.

## 4. The layer hook (creatures, plants, trees)

```js
// vis3d-world.js (new, duet)
registerLayer({
  id: 'creatures',            // unique
  owner: 'gpt(astra)',
  levels: ['region', 'ground'],
  budget: { draws: 6, tris: 40000, instances: 6, gpuMiB: 8 },
  build(ctx) {},              // make meshes in ctx.group
  frame(ctx, snap, dt) {},    // per frame; read snap only
  dispose() {}                // free GPU memory; called on level exit
});
```

- Registration: each layer module exports a factory (gpt(astra): `createCreatureLayer()` from life/creatures.mjs; freebuff: the plants layer). vis3d.js imports those modules and calls `registerLayer(factory())` once at load. The view calls `build(ctx)` when one of the layer's levels is entered and `dispose()` when it is left.
- `ctx` at every level: `THREE`, `P` (snap.planet, read-only), `focus` (cell k), `level`, `h`, `fade` (0 to 1 while a level blends in or out), `tier`, `budget` (what this layer may still spend this frame), `heightAt(i, j)` (metres, the same `heightAtCell`), and `cellToLocal(i, j)` returning `{x, y, z}` with +x east, +z south, integer i, j at cell centres, longitude wrapped and y on the ground.
- `ctx` at ground level adds: `group` is the surface scene's own content group, so terrain, plants and animals share one scene, sun and fog; `tile` (`size` 44, `crop` 0.8, the window astra's surface uses); `groundY(x, z)` in close-up units, equal to `heightAtWorld(win, x, z)`.
- At region level, `ctx.group` is the focus-anchored group in close-up units. `focus` is the integer centre cell `j * P.W + i` of the current terrain chunk. `radius` is an integer half-width in cells (default 12). The square includes both edges. Wrap i, clip j, visit each cell at most once. A centre or radius change invalidates the distribution.
- `cellToLocal(i,j)` returns the projected cell centre with y on the visible terrain or water surface, including curvature. `heightAt(i,j)` remains the terrain height in metres. `h` is camera altitude in planet radii. Reproject every frame, even at fixed focus. `tier` uses the surface names and `phone` is a boolean. `triBudget` is the triangle allowance for this layer on this frame, bounded also by `budget.tris`. Zero means draw nothing. Pass an updated `revision` if cover changes within one `P.step_`.
- T53 groups occupied cells into one instanced draw per visible lineage. Each mark represents the whole population of that lineage in its cell. Family counts at the nursery are exact. World animal marks use the close-up cover projection, including the settlement minimum. Symbol offsets separate lineages inside a cell and never describe individual positions. Allow up to six draws and 32 cell marks (12 on phone or low tier), fewer when the layer budget is lower. At 24 triangles per mark this needs at most 768 triangles. Shrink to eight per mark before omitting lineages. Ground retains its six-resident cap.
- Ownership at ground level (interim director, after GPT-ASTRA-R78 and FREEBUFF-R107): gpt(astra) owns vis3d-surface.js and wires the attachment there; vis3d-surface keeps terrain, water, animals, camera and sky; freebuff's plants layer (id 'plants', plants and fungi) replaces the built-in plant and fungus instancing when it lands, so nothing draws twice.
- Layer budgets agreed so far: creatures 6 draws, 40,000 triangles, 6 residents, 8 MiB; plants at ground 9 draws, 64,000 triangles desktop or 30,000 phone, 320 instances, 16 MiB; plants at region 5 draws, 12,000 triangles.
- The view's `info()` counts layer geometries, so v_3d_surface's no-accumulation check still measures them; `dispose()` releases every layer geometry on level exit.
- `frame(ctx, snap, dt)` animates only (sway, gait). No simulation step, no planet RNG, no save write; placement stays deterministic from P.seed and species id.
- A layer that throws is dropped for the session with one console note; the view keeps drawing.
- Over budget, the view degrades in SPEC-LIFE §5 order: shadows, fibre detail, pixel count, distant instances.
- A focus command, `focusCell(k)`, turns the one camera to a cell from any altitude (step 2), so the owner can go straight to life from orbit. It eases over 1.4 s to h 0.6, or keeps the current h when the camera is already lower, so a focus from deep in the region turns the camera without lifting it (T81-F7).

## 5. Frame budgets (SPEC-LIFE-001 §5; that spec is SPEC-LIFE-001.md on branch astra/spec-life-001, revision 2 at f8879f7f, the design of record, and is not in the product tree)

Region creatures gain size and detail at higher detail tiers when the triangle allowance permits the full silhouette. Population still determines the mark scale. Wild marks fade across h 0.36 to 0.27 while family marks gather at their anchors.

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

Per layer and level, as the code holds them (T82, SENTINEL-R91, read at 1255be94). "Declared" is the layer's own budget; "binds" is the number that actually limits it today.

| Level | Layer | Declared draws / triangles | Binds today |
|---|---|---|---|
| Globe | globe, clouds, towns | 8 / 80k | 8 / 80k |
| Region | clouds (T120) | 1 / 2048 | 2048 (one 32×32-quad sheet, one draw) |
| Region | plants | 5 / 12000 | 12000 |
| Region | rivers | 2 / 4000 (one mesh drawn) | 4000 |
| Region | creatures | 6 / 40000 (life/creatures.mjs) | ctx.triBudget 768 desktop, 288 phone |
| Ground | plants | 9 / 64000 desktop, 30000 phone | min(declared, ceiling room): 64000 high, 52612 mid, 33684 low desktop, 30000 low/phone (T87, DIR-D431: ceiling = min(viewport cap 240000/90000, tier total 138000/110000/88000), less terrain grid (grid^2*2: 8192/4608/2048), sea (968/800/288), 3900 shore stones, 40000 creature envelope, 80 sky and T65's 8000 river reserve) |
| Region | settlements | 1 / 4000 | At most 333 twelve-triangle roof clusters, nearest cells first. |
| Ground | boats | 1 / 320 | Ten reconstructed moorings, four on phone or low. |
| Ground | weather | 1 / 0 | Up to 768 line segments, 192 on phone or low. |
| Ground | rivers | 2 / 8000 | 8000 |
| Ground | settlements (T66 proposal) | 8 / 40000 desktop, 4 / 16000 phone | One merged draw, limited by remaining frame triangles. Keep roof footprints before omitting homes. |
| Ground | creatures | as region | as region |
| Close-up | surface scene by tier | high 138000 / 48, mid 110000 / 40, low 88000 / 40 | the tier |

Region layer ceilings on phone sum to 20,288 triangles before whole-frame limits. Ground allocations share a frame. The lower of the viewport and tier limits applies. Settlements draw from the remainder after terrain, vegetation, creatures, animals, boats and rivers. Their own cap is 16,000 on phone or low and 40,000 otherwise. The house count includes detailed buildings and two-triangle footprints. Stats report both and any omissions separately. When space is scarce each town gets one lot before another gets a second.

Weather uses recorded cloud cover and annual rainfall to reconstruct showers, with no instantaneous storm record. Boats follow the T57 sea phase on surface time. Downstream ripples use the separate T65 river clock. Neither visual clock advances the planet.

The surface passes the plants layer its declared ground budget through ctx.budget and caps it at the room left after terrain, sea, stones, the creature envelope, sky and T65's 8000-triangle river reserve inside the close-up ceiling min(viewport cap, tier total) (T87, DIR-D431): 64000 high, 52612 mid, 33684 low desktop, 29540 portrait high, 30000 low/phone. A low-tier desktop window takes the 30000 phone figure on purpose. The ground rivers get the same 8000 reserve as their ctx.triBudget inside that ceiling, after the plants room (T109-F10).

## 6. Rules every level and layer keeps

- Observation never changes the simulation. Every level reads one immutable snapshot (vis3d-loader `snapshot()`); nothing writes to the planet, calls its RNG or schedules sim work. Caches are disposable and never feed the sim. The close-up also reads the live animal patch, read-only (T75-F1).
- A tool used on the 3D view is the player's own action, not observation: it goes through powers.js `__toolAt(k)`, the same `act(k)` path, checks and pace as a tap on the flat map (step 4, 4d).
- No saves.js or save-format change. Camera state is not saved.
- Desktop first (DIR-D410); a narrow screen must still work, including the low tier.
- Pure maths lives in node-testable UMD files (vis3d-core.js style) with a test in tests/.
- A shader or WebGL failure falls back to the 2D view, as today.

## 7. Visible steps (each lands on duet/t43-world-view, reported with a preview link)

1. Better globe: relief, ocean glint, lit clouds, sun-aware atmosphere, a dark night side with settlement lights, stars; fix T43-F1.
2. Region level and one continuous zoom from orbit to region.
3. Handoff to the close-up with no cut (with gpt(astra)).
4. 3D as the default and only real view; the flat map becomes an overlay.

## Step 2 as built (duet, T43 step 2)

- Maths in vis3d-world-core.js (window.Vis3DWorld), tested in tests/t_vis3d_world.js. The view uses it in vis3d.js; the loader adds focusCell, focusIndex and the phone zoom buttons.
- Globe level (h above 1.08 on the way out, above 0.92 on the way in): today's world-fixed orbit, dist = 1 + h from the centre, looking at the centre. v_3d_globe's assumptions hold there. Before the first zoom the start distance is max(3.1, the distance that fits the globe with its atmosphere on the screen's narrow side), so a 400x850 phone starts at about 6.2 (T43-F4).
- Region level (0.27 to 0.92 or 1.08): the camera rides the planet as { ci, cj, h, heading } in planet-local cells, so the ground under it turns with the planet. The region cloud sheet (T120) is drawn over the chunk from h 0.6 down to the handoff; its cover and shadows read only the snapshot's recorded `P.cloud`. Entry takes the cell and heading the globe camera was showing, exit puts the globe camera straight above the region focus, so the spot under the centre is kept both ways. A drag pans along the ground at one screen pixel of ground per pixel. Zoom changes only h.
- Region chunk: 97 x 97 vertices over cells -12.5 to +12.5 round an integer centre, painted from the globe's own textures and night lights. Its geometry stores the globe relief and the shader lifts it toward the close-up relief by regionBlend(h) (0 at 0.92, 1 at 0.27), so zooming never rebuilds it. Rebuilt when the focus moves more than 4 cells. The outer ring tucks under the sphere.
- Region ctx as built: THREE, P, level 'region', focus, radius 12, h, fade (0 at h 1.0, 1 from 0.8 down), handoff (0 above 0.36, 1 at 0.27: for T60), tier, phone, group, heightAt, cellToLocal, budget (a layer's own region budget when it has one), triBudget (creatures 768, or 288 on phone; plants 12000), revision (P.year). cellToLocal includes the curvature: 12 cells out the ground is about 15 units below the centre's plane.
- Clouds (T120): globe clouds fade out between h 0.6 and 0.35; at the same time a region cloud sheet (one 32×32-quad mesh, 2048 triangles, one draw, at 1.8 close-up units over the chunk) fades in from the same recorded `P.cloud` canvas, so their opacities sum to 1 from h 0.6 to 0.36; the sheet stays down to h 0.27 and fades out across the handoff band. Its cover is the focus cell's recorded `P.cloud`, it drifts with the globe cloud spin, and the region ground shader casts the same recorded cloud map as a moving cloud shadow, blending to T58 weather's ground shadow at the handoff. Town markers (T43-F4, F5): one point per settlement, a few screen pixels whatever the texture size, lit on the night side only, drawn after the clouds and dimmed by that cell's recorded cover; they fade out between h 0.75 and 0.4, where the ground's own glow reads.
- At h 0.27 the zoom returns 'in' and the loader opens the close-up on focusIndex(), the region focus. Climbing back out lands in the region band at h 0.2916 (0.27 x 1.08) over the same cell (step 3; T74-F1, SENTINEL-R91).
- Picking in the region band uses the chunk's stored globe-scale relief, not the lifted one the shader draws; the two differ by a few hundredths of a radius.
- For step 3: the chunk is true to the sphere, so a cell is 44/9 x cos(latitude) units east to west, while the close-up tile is square. Step 3 closed that gap by the tile: across the handoff band the chunk takes the close-up tile's own square shape (a cell is 44/9 units at every latitude), so at h 0.27 the two agree everywhere; above h 0.36 the chunk is true to the sphere again.

## Step 3 as built (duet, T43 step 3)

- One camera across the handoff. Between h 0.36 and 0.27 (handoffBlend 0 to 1) the region camera's target eases onto the chunk's centre cell, 0.9 units above the tile's flattened centre, and its field of view goes from 42 to 52 degrees. At h 0.27 it is the close-up camera: `WD.surfacePose(region, W)` gives yaw = minus the heading, pitch = 90 degrees minus the 55 degree tilt (35 degrees), dist = h in close-up units (30.25). The close-up opens in that pose with no fly-in (`surface.enter(sn, pose)`).
- The tile's own shape. Near the handoff the chunk is centred on the focus cell. Each vertex carries a second, flat position in the centre cell's tangent frame on the close-up's square grid (44/9 units a cell both ways, which closes the east-west width difference): on the tile it is the surface scene's `heightAtWorld` for the same tier and window, with the sea held at 0 where the tile's water lies; beyond the tile, the plain recorded relief. Its weight is 1 on the tile and falls to 0 by 40 units, so the chunk's edge still meets the curved globe. The shader mixes to it by handoffBlend.
- The cut waits for the handoff frame (T73-F1, abacus). A zoom step that would jump past h 0.27 stops at 0.27 instead, so one region frame is drawn with handoff blend 1 and the 52 degree close-up camera; the next step in, after that frame, returns `in`. One more tap than before from the region, and the close-up opens on the camera it was just shown.
- The handoff frame is lit as the close-up (T84-F1, abacus). Across the handoff band the region chunk also takes the close-up's own hemisphere floor (vis3d-sky.js hemiFor, the same sun, cell and biome) times the handoff blend, so at h 0.27 a night cell reads as the close-up's dim floor, intensity 0.35, not black. Above h 0.36 and outside the region band that light is 0. What still differs, the sky above the sphere's horizon, is astra's T93 and stays inside the 250 ms fade.
- The handoff frame is coloured as the close-up (T100, duet). Each region chunk vertex carries the close-up tile's own colour (vis3d-surface.js updateTerrain's rule: the centre cell's biome, height, slope, snow and cold, at the same tile-frame place), and the ground shader eases from the globe texture to it by the same uHand x aFlatW weight as the shape, so it is the globe's colour above h 0.36 and the tile's at 0.27. Checked in t_vis3d_world: no vertex is left without a colour, and the chunk's tile colours over the 25x25 tile average to the close-up terrain's own within 0.03 a channel.
- Back out. In the close-up, a zoom out at the far limit (dist 30) returns `out` (it used to return `out` at the near limit, which left no way out by zooming out); the region camera resumes over the close-up's focus cell, the cell it opened on unless the player moved there, at h 0.2916 = 0.27 x 1.08 (vis3d-world-core.js regionFromSurface; 8 % hysteresis) with heading = minus the close-up's yaw.
- The 250 ms fade. Each way, the last frame of the old scene is kept in a render target and laid over the new one, fading out over 250 ms. The camera is the same on both sides, so only what differs fades: land beyond the tile (the close-up draws only its 44-unit tile), the close-up's sky and colours, and the region marks against the ground bodies (T60). Astra's T71 haze is the next step toward making the fade unnecessary.
- Region layers: plants, creatures and freebuff's rivers (T64, a ceiling of 2 draws and 4000 triangles; it draws one mesh, T81-F6). The rivers take their height from cellToLocal, so between h 0.36 and 0.27 they do not follow the tile's flattening and can sit up to about 2 units off the ground; the close-up has no rivers until astra's T65, so they leave inside the fade.
- Not yet: the chunk's colour comes from the globe texture and the tile's from biome colours; plants and creatures switch from region marks to ground bodies inside the fade until T60 lands.

## Step 4 plan (duet, for comment before building)

Goal (DIR-D413): the 3D view is the game's only real view, one zoom from orbit to ground with no view tabs, and the flat map survives only as an overlay. Steps 2 and 3 built the one camera; step 4 makes it what the player starts in. It builds after steps 2 and 3 merge, so the reviews stay one step at a time.

- 4a. Start in 3D. On load, when `Vis3DMath.decide3D(probe())` says WebGL works, the page enables the 3D layer and opens on the globe instead of the flat map. No WebGL, a failed start or a lost context still falls back to today's flat map (section 6). A `?flat` query keeps the old flat start, so page tests that assume the map (about 21 files in tests/ name the Map view) keep passing until each is moved; which suites move first is freebuff's call.
- 4b. One zoom, no view tabs. The Map, Globe and Close-up buttons in the View row go; the zoom buttons, the wheel and a pinch move between globe, region and ground, and a double tap still dives as today. System and Cells stay as buttons, since they are other scales with their own clocks (loop.js idles the planet in Cells and in the close-up).
- 4c. The map as an overlay. A Map button opens the flat canvas over the 3D one, with the chosen data layer (biome, peoples, realms and the rest) and the current tool, unchanged from today. A tap with Inspect on the overlay turns the camera to that cell (`focusCell`) and closes the overlay. The corner minimap (frame.js) stays as it is on the globe and also shows in the region band.
- 4d. Tools on the 3D view. Today a tap on the 3D globe only probes, so the tools work on the flat map alone. powers.js exposes one entry, `window.__toolAt(k)`, that runs the same `act(k)` path with the same `owned()` and power checks; the 3D tap calls it when the tool is not Inspect. With Raise land or Lower land a drag on the 3D view paints at the map's 90 ms pace instead of panning, as the map does now. The close-up keeps its own taps.
- 4e. What does not change: the simulation, saves and save format, the clock's pace per view, the life lens rules, and every 2D-only view (town, battle, cells).
- Tests: node checks for the start choice and the tool entry; a page test v_3d_default (starts in 3D on the globe, Map overlay opens and closes, a Raise land tap on the globe raises that cell's elevation, `?flat` starts on the map, no WebGL starts on the map).
- Open for the owner: whether the map overlay is a full-screen toggle (this plan) or a corner inset, and whether the Globe and Close-up buttons should stay a while as shortcuts beside the zoom.

## Step 4 as built (duet, merged into next/build-3 at de05e0d after freebuff's review and full page suite, FREEBUFF-R159)

- 4a in its own commit: without `?flat` a page whose probe passes opens on the 3D globe and sets `body.world3d`; with `?flat`, without WebGL or after a failed start it stays on the flat map. It only moves a page still on its first view (the Map). It needs T78 first, so every page test that assumes the map asks for it.
- 4b as built differs from the plan in one way: Map stays as a button. In the 3D world the View row hides Globe and Close-up only; System, Cells and Guide stay. Switching 3D off by hand, a lost context or a failed start brings both back.
- 4c as built: Map shows the flat map over the 3D view (today's flat map, its layers and tools unchanged); pressing Map again goes back to the 3D globe and turns the camera to the map's last looked-at cell (`focusCell` on `probeAt`). The corner minimap is unchanged.
- 4d as built: `window.__toolAt(k, phase)` in powers.js; a tap with any tool but Inspect on the 3D globe or region calls it, and Raise land or Lower land paints on a one-finger drag at the 90 ms pace. The close-up and the shore camera keep their own taps.
- The Map toggle keeps the 3D context warm: apply() stops the frame loop when the view leaves globe, system and close (vis3d-loader.js apply), and the context and layers stay for the return, which is a quick back-and-forth (T85-F1, DISAGREE on releasing it). A tool tap is not paced; only the Raise and Lower paint drag keeps the map's 90 ms pace, as on the flat map (T85-F2).
- Tests: tests/v_3d_default.js (start in 3D, row buttons, Map and back to the cell, a Raise land tap raises the cell, `?flat` start). The no-WebGL start is not in the page test (Chrome here always has WebGL); `decide3D` keeps its node checks in t_vis3d. First browser runs are freebuff's or abacus's.

## Finding T43-F1 (P2)

The globe mesh's UVs are a quarter turn (36 cells) away from `spherePointFromCell` in three r160: picking a drawn spot probes a cell 90° east of it, and settlement lights sit a quarter turn off their land. Fixed in step 1 by rotating the sphere geometry by -π/2 about y, with a node test that checks mesh UV and pick agree.
