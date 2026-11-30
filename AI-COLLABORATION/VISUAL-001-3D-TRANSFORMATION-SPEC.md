# VISUAL-001 — Planet Lab 3D transformation: investigation and design spec

Investigation only. **No production code was changed.** Written 2026-11-30 against baseline commit
`315cfb40bfe1331fe3b74f41100b130c07ef78f0` ("Record the pathway-level tests and the rerun regressions"), branch `main`,
clean except untracked legacy diagnostics in `tests/cal/`.

This document establishes what the renderer actually does today, evaluates the 3D options against the project's real
constraints, and proposes a bounded visual programme with acceptance tests. It does not authorise implementation; the
independent audit does.

## 1. Baseline and scope

| Item | Value |
| --- | --- |
| Baseline commit | `315cfb4` |
| Simulation | `sim.js` (5,213 lines), grid 144×72 default (`sim.js:947–949`), 48 steps per year (`sim.js:10`) |
| Save format | `saves.js:7` — `SAVE_VERSION = 2`, format `spore2-world` |
| Build system | **None.** No `package.json`, no bundler, no npm scripts |
| Load model | 45 classic `<script src>` tags plus a boot list of 9 more (`index.html:390–459`) |
| Page tests | Playwright + static server (`tests/serve.js`), viewports 400×850 and 1400×850 |

The absence of a build step is the single most important architectural constraint for a 3D renderer, and every
recommendation below is shaped by it.

## 2. Source inventory — rendering-relevant modules

| File | Lines | What it owns | Key entry points |
| --- | --- | --- | --- |
| `render.js` | 152 | Colour ramps, camera state and motion, flat map projection, globe, solar system | `RAMPS:9`, `LAYERS:24`, `bodyColor:26`, `sysPos:32`, `drawSystem:36`, `sysCard:55`, `ZMAX:77`, `camStep:87`, `camZoomAt:93`, `camFly:99`, `startDive:101`, `globeLUT:110`, `drawGlobe:121`, `pos:132`, `cellAt:140`, `arrow:148` |
| `closeview.js` | 392 | HUD map rendering for every non-system view; close-up patch painting; cells; town; battle | `openCells:20`, `drawCells:22`, `drawPatch:73`, `drawView:219`, `drawPatch` internals, `drawMind:125` |
| `closeup.js` | 1,335 | The close-up **simulation** (a separate 600×300 local world) | `Patch` class `:149`, constructor `:151`, `W=600/H=300:155–156`, `Roamer:1279` |
| `ground.js` | 165 | Standing-on-the-ground view, painted horizon | `draw:86` |
| `town.js` | 400 | Town view and building drawing | `drawHouse:193`, `draw:400` |
| `art.js` | 458 | Procedural **2D** organism drawing from body plans | `creature:15`, `leaf:288`, `bearing:298`, `plant:309`, `fungus:364`, `portrait:391`, `wonder:413`, `portraitOf:445`, export `:456` |
| `frame.js` | 226 | Screen frame, canvas sizing, control relocation | `fit:34`; DPR cap `Math.min(2, devicePixelRatio)` and 900,000 px ceiling `:37` |
| `game.js` | 62 | `system`, `cur`, `sel`, `view`, `planet`, canvas/ctx, `makeSystem:12`, `ensurePlanet:29`, `makeCustom:40` | system bodies, moons, orbital fields |
| `view.js` | 80 | View transitions, breadcrumbs, Find, pointer gestures | `toGlobe:13`, `toSurface:14`, `toSystem:15`, `diveIn:16`, `climbOut:19`, `zoomStep:21`, pointer handlers `:35–56` |
| `loop.js` | 52 | Frame loop, step scheduling, `window.__test` handles | `tick`, `stepAll`, `endStep` |
| `clock.js` | 45 | Steps owed by real time; `BUDGET_MS = 12`, `CAP_S = 2`, speeds ×1/×4/×16/×64 | pure, node-testable |
| `insight.js` | 178 | Lineage reading: `fate`, `lostLines`, ancestry | read-only |
| `index.html` | 464 | Layout, 45 classic scripts, canvas, boot list | `canvas#map:257`, boot `:444` |

## 3. Current-state findings — what is genuinely 3D today

**Nothing is 3D.** Every view is 2D canvas drawing; some are *projections* that simulate depth.

| View | What it really is | Evidence |
| --- | --- | --- |
| Surface / map | `ImageData` for the grid, drawn as a scaled bitmap with wrap copies | `closeview.js:219–260` |
| Globe | A 300×300 pixel buffer, filled by a per-pixel spherical lookup table into the flat map, then scaled | `render.js:104–130` (`G = 300`, `globeLUT`, `drawGlobe`) |
| Solar system | Flat ellipse per orbit with `Math.cos/sin` on a canvas; the orbit's `ry = rx * 0.42` | `render.js:32–54` |
| Close-up | Its own 600×300 2D simulation painted top-down | `closeup.js:149–156`, `closeview.js:73–124` |
| Ground | Painted horizon with depth-sorted sprites | `ground.js:86` |
| Organisms | 2D vector drawings from body plans, seen from above | `art.js:15`, `:309`, `:364`, `:391` |

Two consequences matter for the plan:

1. **The data needed for real 3D already exists** — the grid (elevation, biome, ice, rain, cloud, cover arrays), the
   body-plan records (`L`), system bodies with `dist/period/angle/size/moons/flux/claimed`, and the close-up agent
   records. Nothing needs to be re-simulated for the visuals.
2. **Rendering is already strictly read-only and deterministic.** There is no `Math.random` anywhere in
   `render.js`, `closeview.js`, `art.js`, `ground.js` or `frame.js` (verified by search), and no renderer calls
   `planet.rand()`. Camera and globe angles are **not stored in saves** (`saves.js` holds settings, goals, speed and
   player only — `:363`, `:403`). Determinism is therefore a constraint we can keep, not one we must repair.

## 4. Technology evaluation

### 4.1 Hard constraints

| Constraint | Consequence |
| --- | --- |
| No build step, no npm | The renderer must be a file the page can load directly |
| 45 classic scripts share one global scope | New code must not collide; a module scope is preferable |
| Static server sets MIME by extension (`tests/serve.js:3`: html/js/css, else `application/octet-stream`) | **`.mjs` would be served as octet-stream and rejected as a module.** Vendored modules must be `.js` |
| Canvas already capped at 900k px, DPR ≤ 2 (`frame.js:37`) | Matches a sensible WebGL drawing-buffer budget; reuse the same cap |
| Mobile-first, 400×850 primary test viewport | iOS Safari memory and context-loss behaviour are first-order risks |
| Renderers must never advance time or consume sim RNG | All animation from `performance.now`; picking read-only |
| Open the globe/system on low-end devices and in tests | A 2D fallback must remain |

### 4.2 Candidates

| Option | Fit | Cost | Risks |
| --- | --- | --- | --- |
| **Three.js, vendored ESM** (recommended) | Mature; spheres, textures, lights, instancing, LOD helpers, raycasting; MIT; no build step needed if a single module file is vendored | ~600 KB minified module + ~30 KB controls; zero runtime network | ESM + import map must be introduced without disturbing classic scripts; version pinning is manual |
| Raw WebGL2 | Smallest footprint, full control | Weeks of shader/geometry boilerplate; LOD, instancing, raycasting, controls all hand-built | Schedule risk; reinventing well-tested code |
| regl | Thin, elegant | Smaller ecosystem; no scene graph; same hand-built gaps as raw | Same schedule risk |
| Babylon.js | Full engine, strong tooling | ~1.5 MB+; heavier than needed for a mostly-spherical scene | Excess weight on mobile; more surface to learn |
| PlayCanvas | Engine + editor | Editor is a build workflow the project does not have | Architectural mismatch |
| CSS 3D / 2.5D | No new dependency | Cannot do atmosphere, instanced life, or a real solar system | Fails the brief |

### 4.3 Recommendation

**Three.js, pinned and vendored, loaded lazily, with the existing 2D renderer kept as the fallback.**

- Vendor exactly two files under `vendor/three/`: `three.module.js` (pinned revision, MIT licence and version recorded
  in the file header and in `vendor/three/README.txt`) and `OrbitControls.js`, both `.js`.
- Load them only when a 3D view is first requested, via a small classic-script loader that appends
  `<script type="importmap">` + `<script type="module">`; the module imports from the import map. The rest of the page
  stays classic. Nothing is fetched from a CDN at runtime.
- **Capability gate before load**: probe `canvas.getContext('webgl2') || getContext('webgl')`; if absent, or if
  `three` fails to initialise or the context is lost twice, switch the view back to the 2D path and say so once.
- No dependency enters the simulation bundle; `sim.js`, `saves.js` and the ledger remain untouched by this work.

## 5. Planet rendering design

**Geometry.** UV sphere, 128×64 segments (~16k triangles), radius 1, `SphereGeometry` UVs aligned so `u = lon/2π`,
`v = 1 − lat/π` — the same mapping `globeLUT` uses (`render.js:110–120`), so existing picking maths carries over.

**Surface texture.** Generated from the simulation grid, never a stock image:

```
buildTexture(planet, layer):
  canvas 2048×1024 (or 1024×512 on low tier)
  for each texel: bilinear-sample the grid cell (i = u*W, j = v*H)
    colour = same rules as closeview drawView for the chosen layer
    (biome/ice/river/plants/fungi/animals), plus relief shading from elev
  putImageData → THREE.CanvasTexture, colorSpace = SRGB
  refresh on: layer change, year change (throttled to ≤1/s), or view change — never per frame
```

At 144×72 the source grid is tiny: 2,048×1,024 is a 14× upscale and will look soft; the honest fix is to shade
per-texel from the same functions and let bilinear filtering carry it, and to offer a 4,096×2,048 "high" tier on
desktop. A finer grid is a **simulation** change and out of scope.

**Lighting and day/night.** One `DirectionalLight` whose direction is the star→planet vector from the system state, plus
low ambient. Axial tilt comes from `planet.p.tilt` and the body's rotation phase is visual time, independent of sim
speed; the terminator therefore moves as the planet turns. Night side: emissive dots where settlements exist
(`planet.settlements[].k`), never invented.

**Atmosphere.** A second, slightly larger sphere with an additive rim shader (Fresnel term), colour from the sky/ice
palette. **Clouds**: a second sphere at 1.01 R with a texture built from `planet.cloud`, scrolling slowly; opacity from
`stats.cloud` if present, else the array mean.

**Interaction.** Drag orbits (right-drag/two-finger pans), wheel/pinch zooms; `Raycaster` against the sphere gives a UV →
grid cell, mapped through the existing `pos`/`cellAt` conventions so the tile card, probe and `diveIn` keep working.
Rotation speed and camera distance are localStorage preferences, not save state.

## 6. Solar system rendering design

The existing system data is sufficient and must be the only source:

| Visual | Source |
| --- | --- |
| Orbit radius | `log(dist)` normalised exactly as `sysPos` does (`render.js:32–35`) |
| Angular position | `b.angle + 2π · system.t / b.period` (same formula) |
| Body size | `b.size` |
| Colour | `bodyColor(b)` logic (`render.js:26–31`) — mean temperature, plant cover, ocean, ice |
| Moons | `b.moons[]` with `mass`, `dist`; period from Kepler scaling already used (`render.js:47`) |
| Star | `system.lum` drives colour and light intensity |
| Selection/claim | `sel`, `b.claimed`, `b.home` |

**Orbital planes.** The simulation has no inclination field. Presentation-only inclinations must be *derived*, not
stored: `inc = 0.9° · ((seed*31 + index*17) % 7)/6`, applied to a group per body. This is visual fiction and must be
labelled as such in code and in the spec: it does not change distances, periods or lighting. Alternative: all bodies in
one plane (honest but flat-looking). Recommendation: tiny derived inclinations, documented.

**Star.** Emissive sphere + point light + additive sprite glow. **Orbit trails:** thin ring geometry at each radius,
fading with distance. **Camera:** orbit around the star; clicking a body focuses it; a "go to surface" action matches the
existing `switchTo`/`toSurface` path.

## 7. Procedural organism rendering

The renderer must **interpret** existing records; no trait may be added for the renderer's convenience.

| Kingdom | Existing fields | Proposed geometry (all procedural, instanced) |
| --- | --- | --- |
| Plant | `L.roots/stem/branches/leaves/repro`, `type`, `color` | Trunk = tapered cylinder (height from `STEM_H[stem]`), branches = recursive cylinders (`branches`), leaves = instanced quads/planes per leaf level (`leaf` type picks shape), roots = below-ground lines or a shallow disc; `repro` adds flower/fruit instances in season |
| Fungus | `L.roots/stalk/cap/digest`, `mode`, `color` | Stalk cylinder + cap (sphere segment / cone by `digest`), mats as flat ribbons, branching hyphae for `myco`, spore points for `para`; form variation by mode |
| Animal | `L.limbs/ends/tail/reach/eyes/skin/brain/social`, `diet`, `color` | Body = capsule/ellipsoid by `size`; limbs = 0/2/4 legs, fins or wings by `limbs`; `ends` alters foot geometry; tail segment; eyes as small spheres at `eyes` count; `skin` selects material roughness/scale pattern. Animation: walk cycle phase from the agent's `th`/speed in the close-up patch, swim sinuous, wing beat |

Counts: the close-up patch holds tens of agents, not thousands (`closeup.js:149–156`), so `InstancedMesh` per body part
class is sufficient; the surface view shows vegetation as **clusters** (one instanced tree per N cells where cover is
high), not per-plant geometry.

**LOD**: distance-based — full geometry ≤ 30 m, billboard impostor 30–200 m, colour patch beyond. Thresholds are camera
units, not saved.

## 8. Surface environments

| Element | Source | Rendering |
| --- | --- | --- |
| Terrain | `elev` 144×72 | Heightfield plane subdivided to 256×128, vertex displacement from `elev`, vertex colours from biome |
| Sea | `elev ≤ 0`, sea level | Transparent plane at y=0 with depth-tinted colour |
| Rivers | `flow > 6000` (same threshold as `closeview.js:235`) | Line ribbons along cell centres |
| Vegetation | `species[].cover` | Instanced clusters, density from cover; colour from `species[].color` |
| Fungi | `fRot/fMyco/fPara` | Instanced small forms; optional "underground network" overlay as glowing curves under myco cells |
| Animals | close-up `Patch.agents`; surface `aGraze/aPred` | Individuals in close-up; density tint or sprite flocks on the surface |
| Weather | `cloud`, `rain` | Cloud shell drift; rain particles only in the close-up |

The close-up must keep its own 2D simulation (`closeup.js`) as the source of agent state; the 3D close-up renders
`Patch` fields — it must not re-implement the patch.

## 9. Camera and interaction

Existing view machine: `system → globe → surface → (town | close | cells | ground)` (`view.js:13–27`). Proposed mapping:

| Existing | 3D treatment |
| --- | --- |
| `system` | Star + orbits scene |
| `globe` | Planet sphere; wheel-out returns to system, wheel-in returns to surface at the pointed cell |
| `surface` | Terrain plane with the existing HUD map as an option (2D/3D toggle) |
| `close` | Local 3D patch scene reading `Patch` agents |
| `ground` | First-person at `groundK`, horizon from `ground.js` logic |

The transitions reuse `startDive`'s cross-fade semantics (`render.js:101`) and the existing pointer gestures
(`view.js:35–56`); `zoomStep` keeps its thresholds so muscle memory and tests survive. Picking maps raycast UV → cell,
using the same `u/lat` convention as `globeLUT`, and must return identical cells to `cellAt` for the globe (testable).

## 10. Visual UI redesign

Principles: scene first, instrument second. Keep every existing element id and handler (`frame.js` moves controls, it does
not own behaviour). Concretely:

- A single translucent top bar (year, speed, energy) and a collapsible right rail (layers, quality), leaving the centre
  unobstructed.
- Context card docked bottom on phones, side on desktop; opens the existing `#orgcard` content.
- New: a **quality switch** (High / Balanced / Battery) that sets DPR cap, texture size, cloud layer and LOD distances;
  stored in localStorage only.
- No new simulation readouts are introduced here; the card shows what exists.

## 11. Performance and compatibility strategy

| Budget | Target | Measured how |
| --- | --- | --- |
| Frame time, desktop 1400×850 DPR2 | ≤ 16.6 ms total; renderer ≤ 6 ms CPU | RAF delta histogram in a page test |
| Frame time, phone 400×850 DPR2 | ≤ 24 ms total (≈40 fps) | Same, CPU throttled ×4 (`tests/serve.js` already supports `CPU`) |
| Drawing buffer | ≤ 900k px, DPR ≤ 2, matching `frame.js:37` | Assert `gl.drawingBufferWidth*Height` |
| Sim budget | unchanged: `clock.js` 12 ms/frame | existing clock, untouched |
| Texture memory | ≤ 8 MB GPU at Balanced (1024×512 surface + 1024×512 clouds + 512² night lights) | Estimate + `renderer.info` |
| First 3D frame | ≤ 1.2 s after toggle on a mid-range phone | Timestamp in test |
| JS heap delta | ≤ 60 MB with 3D loaded | CDP `Performance.getMetrics` |
| Bundle | ≤ 700 KB vendored, zero runtime requests | File sizes |

**Determinism.** The 3D layer may read planet state and `performance.now`; it must never call `rand()`, step the
planet, or write to `planet`. Acceptance: run N steps with 3D enabled and disabled from the same snapshot; the save hash
must be identical.

**Saves.** No new persisted fields. Visual preferences live in localStorage (existing pattern). If a future milestone
wants to remember the camera, that is a separate, explicitly authorised change with a migration test.

**Fallback.** `webgl2` → `webgl` → 2D. Context loss: restore once, then permanent 2D with a one-line notice. All
existing 2D paths remain in the tree for the whole programme.

## 12. Milestone sequence

| Milestone | Deliverable | Acceptance (all must hold) |
| --- | --- | --- |
| **V1** 3D planet | Rotating textured sphere, atmosphere rim, clouds, day/night terminator, drag/zoom, 2D fallback | Real grid texture; rotation independent of sim speed; terminator follows sun vector; picking matches `cellAt` on 20 sampled points; 3D on/off yields identical world hash after 48 steps; no page errors |
| **V2** 3D system | Star, orbits, planets, moons, trails, selection, camera to planet | Uses only `system.bodies`; angular error vs `sysPos` formula < 1°; moons orbit; selection/claim states shown; ≤ 16.6 ms desktop |
| **V3** Camera journey | Continuous system↔globe↔surface with preserved target | Dive target lands within 1 cell of the picked point; back-navigation restores prior view; gestures unchanged |
| **V4** 3D plants/fungi | Procedural plant and fungus forms from `L` | Every `stem`/`leaves`/`roots` level produces a distinguishable form; fungus modes distinguishable; instanced draw calls ≤ 12 per kingdom |
| **V5** 3D animals | Procedural bodies + animation | Limbs/ends/tail/eyes reflected; walk/swim/idle cycles; close-up agents mapped 1:1 |
| **V6** Environments | Terrain, sea, rivers, vegetation, fungi, animals, weather | Surface renders the actual map; close-up renders actual `Patch` agents; vegetation density tracks `cover` |
| **V7** UI and polish | Scene-first HUD, quality tiers, effects, final performance | Budgets met on phone/desktop; fallback clean; no regression in existing page tests |

V1+V2 together are the first demonstrator and the go/no-go point for the architecture.

## 13. Test plan

Page tests already run through `tests/serve.js` with Playwright at 400×850 and 1400×850 and already support CPU throttling
and a RAF cap. Proposed additions:

1. **`v3d_capability`** — probe `webgl2`/`webgl`; log renderer string, `MAX_TEXTURE_SIZE`, drawing-buffer cap. Record
   result either way; it is environment evidence, not a pass/fail.
2. **`v3d_smoke`** — 3D enabled: planet sphere present (scene object count > 0), no page errors, year advances.
3. **`v3d_determinism`** — snapshot, run 48 steps with 3D off; restore, run 48 with 3D on; hashes equal.
4. **`v3d_picking`** — 20 sampled screen points on the globe: raycast cell === `cellAt` cell.
5. **`v3d_fallback`** — stub `HTMLCanvasElement.prototype.getContext` to return null for webgl contexts; page must boot
   to 2D, show one notice, and stay interactive.
6. **`v3d_perf`** — 600 frames, report p50/p95 frame time, dropped-frame share, `renderer.info` memory; thresholds from §11.
7. **`v3d_system`** — angular error check against the `sysPos` formula at three times; moon count matches data.
8. **Visual evidence** — phone and desktop screenshots per milestone, committed under `docs/screens/visual-001/` with a
   README stating what each shows; screenshots are evidence of a state, not a gate.

**Environment limitation, established now:** Playwright is **not installed** in this workspace (`require('playwright')`
fails; tests have not been restored here), so none of these can run in this environment today. WebGL in headless Chromium
is also not evidence for iOS Safari; both must be recorded as unverified until run on a proper host.

## 14. Risks and alternatives

1. **iOS memory and context loss** — the largest risk. Mitigation: 1024×512 textures at Balanced, no shadow maps on
   phones, one scene at a time, restore-once policy, hard 2D fallback.
2. **No build step vs ESM** — vendoring a module file plus an import map is the least invasive path; a `.mjs` extension
   would break the test server (`tests/serve.js:3`), so vendor `.js`.
3. **Global-scope collision** — the 3D module runs in module scope; it must expose exactly one global
   (`window.__vis3d`) and take data through it. No top-level names.
4. **Softness of an upscaled 144×72 texture** — visible; mitigate with per-texel shading and an optional high tier, and
   state plainly that a finer grid would be a simulation change.
5. **3D close-up vs the existing 2D patch simulation** — the patch is its own world with its own rules; the 3D close-up
   must read it, not fork it, or the two will disagree.
6. **Visual orbital inclinations are fiction** — derived presentation-only; must be labelled and must never be saved.
7. **Test harness cannot prove mobile GPU behaviour** — budget checks are necessary but not sufficient; device evidence
   is required before V1 is called done.
8. **Scope creep into simulation** — this programme changes no trait, rule, RNG or save field. Any proposal to do so
   must be separated and justified.
9. **Alternatives rejected** — raw WebGL (schedule), Babylon (weight), PlayCanvas (editor workflow), CSS3D
   (incapable). If Three.js fails the V1 budget on device, the fallback plan is raw WebGL2 for the planet and system
   only, with organisms staying 2D — a smaller but still real leap.

## 15. Existing defect found during the audit, reported separately

`index.html` begins with a stray fragment before the real document:

```
1: <!doctype html><html><head>…<link rel="preload" … href="loop.js">
2: </head><body>
3: <!DOCTYPE html>
4: <html lang="en">
```

Browsers recover and the page works, but the file is malformed: a second `html/head/body` opens inside the first. This
predates VISUAL-001 and is **not** fixed here. It should be corrected before any work that rewrites the head (adding an
import map is exactly such work), because a lazy module loader appended after line 2 would sit in the wrong document
context.

## 16. Implementation recommendation

Approve **V1 + V2 only** after audit, as a bounded vertical slice: vendored Three.js, a real textured rotating planet with
atmosphere/clouds/terminator, a real system with orbits and moons, the 3D↔2D fallback, and the determinism, picking and
performance gates above. Everything else (V3–V7) stays design-only until V1/V2 pass independent review on device as well
as in the harness.

Evidence required for approval of V1/V2: the capability probe output, determinism hash comparison, picking agreement,
frame-time distribution on phone and desktop viewports, memory readings, screenshots, and a diff confined to the new
renderer, the vendored library, the UI wiring and the new page tests — with no change to `sim.js`, `saves.js`,
`SAVE_VERSION`, RNG or any simulation rule.
