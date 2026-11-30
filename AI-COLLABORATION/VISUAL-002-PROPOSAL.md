# VISUAL-002 — Living Planet Visual Transformation (proposal, revision R1)

**Status: design and investigation only.** This document authorises no implementation, changes no simulation or save
code, and awaits independent review. Baseline for everything here is `6d6bc3e` (VISUAL-001 V1/V2 and corrections
C1–C4, all closed). It is committed alone as a documentation-only change; implementation approval remains pending
inspection of this document.

**Revision R1** answers the preliminary audit's six points without restarting the investigation:

| Audit point | Where it is addressed |
|---|---|
| 1. Reusable ecosystem architecture, two biomes as test cases | §4.1–§4.4 |
| 2. Animal simulation fidelity, field by field | §4.7 |
| 3. Screenshot-based visual acceptance at 400×850 and desktop | §7.4 |
| 4. Justified, per-category performance budgets and how they are measured | §7.5 |
| 5. Camera journey must not consume M1 | §7.6 |
| 6. Same first milestone unless a significant issue is found | §0, §7 — no architectural blocker found |
| Final safeguards A–E (terrain provenance, identity gate, performance depth, fidelity, scope) | §4.2, §4.5, §4.6, §7.3, §7.5 |

**Acceptance process:** desktop verification now runs through the independent QA environment on the Director's
Windows machine (Codex), so Thursday is no longer a scheduling dependency for desktop testing. Mobile evidence
remains outstanding. See §6.1 for the formal seven-step acceptance process.

---

## 0. Recommendation in one page

The game already has a real, if thin, 3D layer: a textured planet globe and a moving solar system (`vis3d.js`,
`vis3d-loader.js`, `vis3d-core.js`). Everything below orbit — flat map, close-up, ground and towns — is drawn on a 2D
canvas with `art.js`, `ground.js` and `town.js`, and those drawings are good. The largest player-visible gap is not
"make the solar system move" (it does) but **"make the place you land feel like a place"**.

The recommendation is one vertical slice built as bounded milestones, starting with **M1 "The Living Tile"**: a 3D
close-up for a land or coastal tile, built from the data that already exists and driven by the **real** close-up
agents, entered by a short descent from the globe. The slice is solar system → select → globe → descend → stand in a
living tile → watch real organisms.

R1 strengthens four things without changing the milestone:

1. **A pipeline, not a scene.** Terrain, palette, vegetation, fungi and animals are produced by data-driven functions
   over `planet`, species records and a tile index. The two starting biomes are the tuned test cases, not branches in
   the code; all 16 biome profiles and every trait level are exercised by model tests.
2. **A fidelity contract.** Every rendered animal pose is a function of actual agent fields, with an explicit list of
   what cannot yet be shown honestly (flight altitude, eating, kills, depth, terrain collision).
3. **Evidence that can be judged.** A named screenshot matrix at desktop and 400×850, with per-shot criteria that
   distinguish "a mesh exists" from "the world reads".
4. **Budgets with a method.** Per-category triangle/draw-call ceilings and the exact way they are measured and scaled,
   marked provisional until the first independent device measurements.

No significant architectural issue was found; M1 is still the recommended first milestone (§7).

---

## 1. What exists today (inspected, with references)

### 1.1 The 3D layer

| Capability | Where | What it actually does | Limit |
|---|---|---|---|
| Capability probe | `vis3d-loader.js` `probe()` | Throwaway canvas asks for WebGL2/WebGL; live canvases untouched | A lost context is not retried that session |
| Lazy module load | `vis3d-loader.js` `enable()` | `import('./vis3d.js')` only on request | One context on `#map3d`, created by Three |
| Two modes | `vis3d.js` `setMode`, `frame` | `globe` and `system`; `frame(snap, dt)` is presentation-only | No surface/terrain mode |
| Planet globe | `vis3d.js` textures/atmosphere | 144×72 colour map, cloud alpha, atmosphere, settlement points, star light | Flat texture; no relief or normals |
| Solar system | `vis3d.js` `buildSystem` | Orbit rings, spheres, moons, claim torus, selection, focus | One plane (by design) |
| Picking | `vis3d.js` `pick`, `vis3d-core.pickSphere` | Raycast → body or cell | Globe/system only |
| Structural rebuild | `vis3d-core.systemStructureKey` | JSON key over seed/claim/size/moon mass | Corrected in C2–C4; not reopened |
| Fallback | `vis3d-loader.js` `fallback()` | Restores `#map` and the 2D `draw()` | 2D remains default and safety net |

The vendored file is **Three r160 core only** (`vendor/three/three.module.min.js`, 670,681 bytes). No `GLTFLoader`,
no `OrbitControls`, no example assets. Models and camera work must be procedural.

### 1.2 Simulation data that can already drive visuals

| Source | Fields | Visual use |
|---|---|---|
| Planet grid | `W=144, H=72`, `elev`, `biome` (0–15), `flow`, `cloud`, `ice`, `Tmean`/`Ts`, `rain`, `plantTot`, `plank` | Heightfield, coast, rivers, snow, cloud shadow, weather, density |
| Biomes | `BIOMES` (`sim.js:42–62`), 16 named colours | Palette; `ground.js` `BIOME_GROUND` is the existing ground mirror |
| Plants | `makeSpecies` (`sim.js:1847`): `L` (roots/stem/branches/leaves/repro), `leafType` (6), `color`, `cover[]`, `tree`, `g.h`, `parts`, `kind`, `name`, `id`; `MAX_SPECIES=14` | Trunk/branch/leaf geometry, density, height |
| Fungi | `makeFungus` (`sim.js:4066`): `L` (roots/stalk/cap/digest), `mode` (`rot/myco/para`), colour, `cover[]`, `kind`, `id`; `MAX_FUNGI=10` | Stalk/cap/gill/mat, hue by mode |
| Animals | `makeAnimal` (`sim.js:2155`): 11 `L` lines, `diet`, `land`, `speed{land,water,air}`, `color`, `cover[]`, `name`, `id`; `MAX_ANIMALS=12` | Body grammar, habitat, placement |
| Settlements | `planet.settlements`; `buildings.js` nine architecture lines; `town.js:673 house()` | Later 3D houses |
| Close-up | `closeup.js:149 Patch`, 600×300, `agents[]`, `food[]`, `fungi[]`, `calls`, `links`, `selected` | **The real individuals** for the 3D surface |
| Weather/time | `cloud`, `rain`, `Tmean`, `windU/V`, day/tilt; `ground.js` day/light/snow/rain | Sky, light, particles |

### 1.3 Existing 2D renderers worth preserving

`render.js` (map, ramps, camera, globe LUT, 520 ms dive), `ground.js` (sky, hills from real `elev`, sea, clouds,
rain/snow, plants/fungi/animals, huts), `art.js` (the drawing grammar this proposal mirrors), `closeview.js` (patch
lifecycle), `town.js`/`buildings.js` (evolved architecture).

### 1.4 What is genuinely missing (never to be claimed as present)

- **No 3D surface of any kind.** `surface`, `close`, `ground`, `town`, `cells` are 2D canvases.
- **No 3D organisms.** `art.js`/`ground.js` are 2D drawings.
- **No continuous journey.** System → globe is a cut; globe → surface is a 2D wipe; `startDive` is a canvas effect.
- **No measured performance.** The 900k-pixel cap and DPR 2 are enforced (`frame.js:36–39`); frame time on real
  phones has never been recorded here.
- **No browser evidence in this environment.** `v_3d`/`v_3d_loss` are registered but have never completed here;
  Chromium crashes on this page (VISUAL-001 §10). Independent desktop testing now exists on the Director's Windows
  machine (Codex, Playwright/Chromium), but no result from it is claimed in this document. Every visual statement
  below is a design intention, not a result.

---

## 2. The experience, stage by stage

### 2.1 Solar system

Existing: moving planets/moons on one plane, star light, claim rings, picking. Proposed later: readable depth cues
without invented inclinations; a short camera arc to the selected globe (M2, not M1). No simulation change.

### 2.2 Planet

Existing: rotating textured globe, clouds, atmosphere, star-lit terminator, settlement points. Proposed: low-
amplitude relief derived from `elev`; slower cloud drift; darker cloud tint where `rain` is high. No invented storms.

### 2.3 Surface

Terrain from `elev`; sea at 0; coast from the land/sea boundary; rivers where `flow` is high (mask only in M1);
biome palette; the day/season model `ground.js` already uses; a camera at standing height. Towns later.

### 2.4 Living organisms

Plants from `L`/`leafType`/`g.h`/colour; fungi from `L`/`mode`; animals from all 11 `L` lines and the real agent
state. Near organisms are geometry; no sprite-on-plane is presented as a model.

---

## 3. The playable vertical slice

1. Start in the solar system; planets and moons move.
2. Select a planet (picking exists).
3. Camera reaches the globe (M1: a short move from the system view; M2: the polished flight).
4. Globe rotates; zoom in.
5. Descend into a land or coastal tile (M1: a basic eased move, §7.6).
6. Stand in a living tile: terrain, water, plants, fungi.
7. Watch the tile's **real** animals move and interact.
8. Climb back out the same way.

**Slice contents:** one biome family tuned (temperate), one coastal variant, plus **one additional biome rendered in
a debug shot** to prove the pipeline is not hardcoded; ≤5 plant species, 3 fungi, 3 animal lineages per tile; no
towns, wonders, peoples, cells or battle in 3D; no new simulation field, save key or `SAVE_VERSION` change.

**Order of work:** pure surface maths → model grammars → surface scene → the `close` seam → basic descent → tests and
screenshots. Model grammars and surface maths are independent and can proceed in parallel.

---

## 4. Reusable architecture and models

### 4.1 The pipeline (one path for every tile, biome and species)

```
SurfaceSpec (pure)            SurfaceScene (Three)             AgentView (reads patch)
planet + k + tier + seed  →   terrain, water, sky, light   →   real agents → poses
biomeProfile(id)              instanced plants/fungi            position/heading/gait
modelSpec(record)             merged animal parts               events (calls, spark, sick)
```

- `SurfaceSpec`: `{ planet, focusK, windowCells, tier, seed, speciesIds }`. Works for any `k`, including sea; the
  same function builds a temperate forest, a desert, an ice sheet or an ocean.
- `biomeProfile(id)`: a **data table** for all 16 `BIOMES` — ground colour, water colour, fog, vegetation density
  multiplier, snow tint, rock tint. M1 tunes temperate and coast; the rest are derived from `BIOMES` + `BIOME_GROUND`
  and rendered by the same code. No `if (biome === 8)` anywhere.
- `modelSpec(record)`: detects kingdom from the record (`animal`, `fungus`, or plant), reads its trait levels, and
  returns a part list + materials + animator. Adding a species is a data event, not a code event.
- `surfaceStructureKey(planet, k, speciesIds, tier)`: a JSON key in the same discipline as
  `systemStructureKey` — rebuild only when the tile, the species set or the tier changes; animate per frame
  otherwise. Moving to another tile rebuilds; a tree growing does not.
- **Tier profiles** (`high/mid/low`) are data: instance caps, geometry segments, leaf-cluster counts, effects on/off.
  One code path, three budgets.

**Generality proof (part of M1 tests, no browser needed):** run `biomeProfile` for all 16 biome ids; run `modelSpec`
over synthetic plants (every `stem`/`branches`/`leaves`/`repro`/`leafType` combination), fungi (every
`stalk`/`cap`/`mode`) and animals (every `limbs`/`ends`/`tail`/`reach`/`eyes`/`skin`/`size` level); run
`SurfaceSpec` on synthetic planets for land, coast, ocean and ice tiles; run the three tier profiles. Any hardcoded
biome or species assumption fails these tests.

### 4.2 Terrain and water

- Window: a 9×9-cell terrain patch around the focus tile (≈ 48 m across at the existing cell scale), sampled from
  `elev`; sea level at 0; a water plane where the window is below 0; slope shading from the height gradient.
- The playable centre is gently flattened so animals stand on a readable surface; the surrounding window keeps the
  real relief. The patch has no terrain collision (stated in §4.7).
- Coast: the land/sea boundary at `elev = 0`, with a wet-sand band. Rivers: a ribbon or tinted band where `flow`
  exceeds a threshold (mask in M1, geometry in M3).
- All terrain colours come from `biomeProfile`, never from per-scene constants.

**Data versus cosmetic detail (safeguard A).** The tile must feel physical without implying resolution or ecology
the simulation does not record.

| Element | Source | Status |
|---|---|---|
| Cell elevation, land/sea, biome, coast crossing | `planet.elev`, `planet.biome` (144×72 grid) | Recorded; the 9×9 window samples real cells and interpolates between them |
| Slope steepness and aspect | Gradient of the sampled `elev` | Derived from recorded data |
| Shoreline position and wet-sand band | `elev = 0` crossing, refined by interpolation | Derived; sub-cell shape is visual, not recorded |
| River hint | `planet.flow` over threshold | Recorded at cell resolution; ribbon width is visual |
| Species presence and cover | `sp.cover[k]`, `plantTot` | Recorded per cell |
| Individual plant/fungus placement inside a cell | Seeded scatter weighted by cover | Cosmetic; the simulation records cover, not individual positions |
| Micro-relief, pebbles, colour noise, grass tufts | Seeded local hash | Cosmetic; never presented as sampled terrain |
| Foreground/midground/background composition, framing | Camera and scene layout | Art direction, not ecological data |

The planet grid is **144×72**; a 9×9-cell window covers 6.25 % of longitude and 12.5 % of latitude. Terrain between
cell centres is interpolated, and this document says so rather than implying a finer simulation. No new terrain or
ecology field is added in M1. Foreground, midground and background are composed deliberately (a nearer plant frame,
a readable middle, a receding ridge) so the tile reads as a physical place rather than a decorated square.

### 4.3 Species and tiles

- Plants and fungi are placed per cell-species `cover[]`, with density from cover and `plantTot`; each instance is a
  species record plus a seeded transform.
- Animals come only from `CloseUp.Patch` for the focus tile. No ambient invented population.
- **Two keys, two jobs (safeguard D).** `surfaceStructureKey` carries the tile, tier and the *forms* of the lineages present (trait levels, leaf type, fungus mode), so geometry rebuilds only when a body plan changes. `surfaceEcologyKey` carries relief, biome, cover, productivity and temperature; a change there refreshes the terrain colours and re-places instances **without** re-building geometry. A changing world never freezes behind a stale structural key.

### 4.4 Quality tiers

| Tier | Plants | Fungi | Animals | Terrain | Effects |
|---|---|---|---|---|---|
| high (desktop) | up to 260 instances, full leaf clusters | up to 60, gills | all patch agents | 64×64 grid | clouds, fog, ripples |
| mid | 180, fewer clusters | 45 | all patch agents | 48×48 | fog, ripples |
| low (phone) | 110, simplified leaves | 30 | all patch agents | 32×32 | fog only |

Density and detail degrade; **identity never does**: whatever lineages the tile actually holds stay distinguishable at
400 px wide on the low tier. A barren tile stays barren, and a tile with one lineage shows one lineage (safeguard C).
The C1 sheet, not a live tile, is where every archetype is demonstrated.

### 4.5 Model grammar

**Plant** (`sp.L`, `sp.leafType`, `sp.g.h`, `sp.color`, `sp.tree`):

| Trait | Geometry |
|---|---|
| `stem` 0 | Ground mat/rosette, no trunk |
| `stem` 1 | Thin curved stem, 1–3 leaf clusters |
| `stem` 2 | Woody shrub: tapered trunk + 2–3 branches |
| `stem` 3 | Tree: trunk + 3–4 recursive branch levels |
| `branches` 0–4 | Branch count and one extra depth level; crown width |
| `leaves` 0–2 | None / rosette / full crown |
| `leafType` | Broad = rounded clusters; needle = thin cone sprays; blade = tall blades; succulent = fat forms; drip = large drooping leaves; deciduous = broad + seasonal tint |
| `repro` 0–3 | Spore dots / seed pods / flowers / fruit at tips |

**Fungus** (`sp.L`, `sp.mode`): stalk 0–2; cap 0 = mat/crust, 1 = button, 2 = broad, 3 = gilled (radial underside
ribs); hue by mode (brown/violet/red-spotted). Roots/mat extent follows `roots`; no underground geometry.

**Animal** (`sp.L`, `sp.diet`, `sp.size`, `sp.speed`):

| Trait | Geometry |
|---|---|
| `limbs` 0 | Elongated body, undulation, no limbs |
| `limbs` 1 | Side fins + tail fin, swimming arc |
| `limbs` 2 | Four legs, body raised |
| `limbs` 3 | Two wings + body, folded on the ground in M1 (§4.7) |
| `ends` | Stumps / feet / hooves / hands |
| `tail` | None / balancing / curled grasping |
| `reach` | Jaw / beak / trunk / paired arms |
| `eyes` 0–2 | None / pinhole / larger with pupils |
| `skin` | Smooth / scales / fur |
| `size`, `diet` | Scale, predator posture, jaw detail |

Every level must change the silhouette; colour alone does not count.

**Silhouette identity is an acceptance gate (safeguard B/E).** Trait-driven geometry alone does not satisfy it. The
C1 contact sheet is judged as art direction. Quantitative silhouette checks apply to **major body-plan changes**
(plant mat → herb → shrub → tree; fungus crust → mushroom; animal limbless → finned → quadruped → winged), where the
model test requires a clear outline difference. Smaller features (eyes, reproductive structures, skin detail) are
checked by their own geometry tests and must **not** be forced to change the whole outline; a 12 % universal
threshold would push anatomy toward caricature. Named archetypes the sheet must show: plant — mat, rosette, shrub,
tree; fungus — crust, button, broad cap, gilled; animal — limbless, finned, four-legged, winged. A row that reads as
"same shape, different colour" fails.

### 4.6 Variation, materials, animation, LOD

- Species variation from the record + hash of `sp.id`; individual variation ±10 % scale, rotation, lean and phase
  from a hash of id + cell/agent. Mirrors `ground.js` `vary(id)`.
- Cosmetic variation is limited to properties the simulation does not state: ±10 % scale, lean, gait phase and hue
  within the lineage palette. Position, heading, speed, behaviour and population count always come from the patch.
  Rendering must not consume planet RNG or advance time (§4.7, §4.8).
- Shared untextured `MeshStandardMaterial`s with vertex colours (foliage, bark, flesh, chitin, cap, water, rock,
  snow); one star directional light + ambient/hemisphere; fog; no shadows in M1 (contact darkening instead).
- Animation is procedural: stem sway, cap bob, gait from measured displacement, tail sway and head pitch. Fins paddle
  only where the patch records water locomotion. **Wings are folded and still in M1** — the fidelity contract (§4.7)
  overrides any general animation description, because the patch has no altitude or flight state. No skeletal rigs.
- LOD: full → simplified → **labelled billboard** (far only). Billboards are never counted as 3D models and never
  appear in the near-field acceptance shots.
- Seeded local hash streams only: no `Math.random()`, no `planet.rand()`.

### 4.7 Agent → renderer fidelity contract (R1)

**Source:** `CloseUp.Patch` for the focus tile. Fields in `closeup.js`: `x`, `y` (0–600, 0–300), `th`, `thrust`,
`e`/`max`, `age`, `alive`, `sick`, `spark`, `insight`, `person`/`folk`, `sp`; patch-level `calls`, `links`, `food`,
`fungi`.

| Agent field | Meaning | Render mapping | Fidelity |
|---|---|---|---|
| `x`, `y` | patch position | map the central ~80 % of the patch to the world rectangle; ground height from terrain; hide outside the crop | Patch wraps at edges; the crop keeps wraps off-screen |
| `th` | heading | mesh yaw = `th` (interpolated only between the last two frames) | Exact |
| `thrust` | neural-net drive output, 0–1 | gait **effort**: phase speed and amplitude; 0 = idle | It is a control signal, not speed |
| measured position delta | actual movement | gait phase advances by distance moved this frame | A blocked animal cannot look like it is sprinting |
| `alive` | alive | rendered only when true | Dead agents are removed by the patch |
| `age` vs `sp.life` | age | slight paleness/scale, following the 2D rule | Mirrors 2D |
| `sick` (1/2) | ill | pale material and posture; the sim already sets `thrust` to 0 for `sick === 2` | Exact |
| `e`/`max` | energy | subtle pace/posture only; no invented hunger animation | Exact |
| `sp.L`, `sp.diet`, `sp.size`, `sp.speed` | body plan and locomotion | grammar, gait type, cycle speed | Exact |
| `land` | land vs water | legs on terrain vs fins at the water plane | Exact |
| `spark`, `insight` | idea events | small marker above the head while set | Exact event |
| `patch.calls` | call event (x, y, t, danger) | a ripple at the caller, coloured by danger | Exact event; no fabricated calls |
| `patch.links` | a→b transfer | optional brief visual link, same as the 2D ring | Exact |
| `person`, `folk`, `pname` | named individual | marker/label on inspect only | Exact |
| `sp.attack` | predation | predator posture/jaw; no attack animation unless a real event exists | Posture is a body trait, not an action |

**Cannot yet be represented faithfully — and therefore will not be shown as if it were:**

| Missing state | M1 behaviour | Why |
|---|---|---|
| Altitude / flight path | winged lineages are rendered **on the ground with folded wings**; no flap or flight | The patch is a 2D plane with no `z`; a flight animation would imply behaviour the sim does not have |
| Eating / chewing | no eating animation; movement toward food is real | Energy rises without a per-agent eating flag |
| Kills / lunges | no attack animation; chases are shown only as real movement | `kills` is a counter, not an event stream |
| Swimming depth | fins at the surface | No depth state |
| Terrain collision / slopes | animals follow the visual height; the playable centre is gently flattened | The patch has no collision model |
| Birth / pregnancy | no birth animation | No per-agent pregnancy state |
| Tools / craft props | none in M1 | Folk records exist, but props are M5 |
| Gaze / attention | heading only | The brain outputs turn/thrust, not a target |

**Tests:** a pure `agentPose(agent, dt, terrain)` returns `{ x, z, yaw, phase, effort }`; tests assert heading maps
exactly, `thrust = 0` leaves the phase unchanged, displacement advances the phase, dead agents return `null`, and
`sick === 2` never produces movement. A page test freezes the loop, reads `patch.agents` and the mesh transforms via
`window.__vis3d.surfaceDebug()`, and asserts position/heading agreement within 1e-3.

**Honesty rule:** if a planned animation cannot be tied to a listed field or event, it is cut, not faked. This is an
acceptance criterion, not a guideline.

### 4.8 Rejected anti-patterns

One recoloured blob per species; canvas sprites presented as 3D; decorative animals not from the patch; new
simulation traits to make a model easier; any renderer code that advances `system.t`, calls `planet.step()` or uses
planet RNG; a hardcoded biome or species branch in scene code.

---

## 5. Art direction

**Stylised natural-history diorama.** Low-poly, soft flat shading, strong silhouettes, saturated but earthy colours
from the biome palette, readable at phone size. Not photorealism; not grey primitives.

- **Palette:** `BIOMES` + `ground.js BIOME_GROUND`; sky follows the existing day model; UI accents stay amber/ink.
- **Shape language:** plants vertical/branching/asymmetric; fungi soft caps and radial gills; animals one clear body
  axis with readable limbs/tail/head; terrain broad planes and sharp coastlines.
- **Scale:** documented readability exaggeration (trees taller than strict metres, animals slightly larger), never
  presented as simulation units.
- **Camera:** 50° FOV; surface at standing height with a slight downward tilt; orbit limited so the horizon stays.
- **Distinctiveness:** the same world at four scales, with evolved body plans as the identity.
- **Not:** volumetric clouds, ray tracing, photoreal water, asset-store models.

---

## 6. Roadmap and gates

| Milestone | Player-visible deliverable | Depends on | Boundary |
|---|---|---|---|
| **M1 The Living Tile** | Descend into a 3D land/coast tile: terrain, water, plants, fungi, real animals; climb out | — | One tile window; 2 biomes tuned + 1 debug biome; no towns/weather/cells |
| **M2 The Journey** | System → globe flight; polished descent/return | M1 | Presentation only; interruptible |
| **M3 Biomes and Weather** | All 16 biomes distinct; rivers, lakes, cloud shadows, rain/snow, night | M1 | Visual weather only |
| **M4 Organism Depth** | Every trait level changes the model; seasonal states; growth/decay; event animations | M1 | No new traits |
| **M5 Towns in 3D** | Houses from `buildings.js`, wonders, people | M1, M4 | No society changes |
| **M6 Presentation** | Receded HUD, discovery moments, sound hooks, mobile layout | M1–M5 | No gameplay change |

Each milestone carries: files, dependencies, scope boundaries, risks, model/page tests, screenshot acceptance,
measured performance, and an evidence folder. No milestone is accepted on tests alone.

### 6.1 Independent acceptance process (R1)

Milestone acceptance is evidence-based and no longer tied to a fixed weekday. A candidate passes through:

1. **Freebuff** implements and reports developer-side regression results.
2. **Freebuff** delivers a committed candidate with an exact SHA (no uncommitted build is an acceptance candidate).
3. **ChatGPT** reviews architecture and source independently.
4. **Codex** runs the full regression suite independently from its own clone and isolated dependencies.
5. **Codex** performs browser testing, collects the screenshots in §7.4 and measures performance in §7.5.
6. **Director** plays the candidate and assesses the visuals.
7. **Director** gives explicit final acceptance.

| Role | Responsibility | Cannot |
|---|---|---|
| Director | creative direction, human play, final authorisation | — |
| Freebuff | sole implementation agent, developer tests, evidence package | self-accept a milestone |
| ChatGPT | architecture, source review, milestone recommendation | implement |
| Codex | independent regression, browser tests, screenshots, performance, defect reproduction | implement or modify the repository |

Codex's desktop environment removes the Thursday dependency for desktop verification. It does not remove the mobile
requirement: 400×850 evidence and real-phone performance stay outstanding until suitable hardware is available.
Developer-passing tests are not milestone acceptance, and no independent result is claimed before Codex delivers it.

---

## 7. M1 "The Living Tile" — revised scope

### 7.1 Why this one

It closes the largest visible gap, uses data that already exists, reuses the existing close-up simulation instead of
inventing one, and can be built and audited without touching the simulation. It produces the screenshot that answers
"what makes you want to explore?" rather than another camera demo.

### 7.2 In scope

1. `vis3d-surface-core.js` (new, pure): `biomeProfile` for all 16 biomes; tile heightfield sampling; coast/river masks;
   deterministic placement from `cover[]`; `modelSpec`; `agentPose`; `surfaceStructureKey`. No DOM, no Three.
2. `vis3d-models.js` (new): procedural plant/fungus/animal grammars from §4.5, shared materials, animation hooks.
3. `vis3d-surface.js` (new): terrain, water, sky/light, instanced vegetation and fungi, animals from the live patch,
   camera orbit/pan, tier profiles.
4. Seam: when 3D is active and `view === 'close'`, the loader hands `close` to the surface scene and `closeview.js`
   stops drawing the 2D patch (the same early-return pattern used for globe/system). The patch is still created and
   stepped by `openPatch()`/`loop.js`; **the 3D layer only reads it**.
5. A basic descent/climb (§7.6).
6. Tests, the screenshot matrix (§7.4), and the evidence folder.

### 7.3 Out of scope (safeguard E)

Other biomes beyond the two tuned ones (one extra is a debug shot only), towns, wonders, peoples, cells, battle,
3D rivers, weather particles, sound, HUD rework, cinematic system travel (M2), expanded weather (M3), new simulation
mechanics or biological traits, flight/eating/kill animations (§4.7), anything that changes `sim.js`, `saves.js`,
`SAVE_VERSION` or the RNG, and billboards in the near field. M1 must leave a reusable foundation: the next tile or
biome is a data change, not a rewrite.

### 7.4 Screenshot-based visual acceptance (R1)

**Required shots**, saved under `tests/results/visual-002-m1/` with these exact names:

| ID | Size | Shot | Must show |
|---|---|---|---|
| D1 | 1400×850 | Globe before descent | Rotating planet, clouds, terminator, readable continents |
| D2 | 1400×850 | Mid-descent | Terrain growing, no blank frame or 2D wipe |
| D3 | 1400×850 | Standing tile, wide | Terrain height bands, horizon, coast/water, cohesive light |
| D4 | 1400×850 | Plant/fungus close-up | ≥3 plant silhouettes, ≥2 fungal forms, gills visible |
| D5 | 1400×850 | Animal close-up | ≥3 body plans (legs/fins/wings-or-limbless), limbs/head/tail visible |
| D6 | 1400×850 | Second biome debug tile | A different biome (desert or ice) from the same pipeline |
| D7 | 1400×850 | Night on the same tile | Star-lit scene remains readable; settlement points if present |
| D8 | 1400×850 | Climb-out | Globe restored, no leftover surface geometry |
| M1 | 400×850 | Standing tile, mobile | Terrain/coast read at phone width; HUD not covering the subject |
| M2 | 400×850 | Organisms, mobile | ≥3 plant silhouettes, ≥2 fungi, ≥2 animal plans still identifiable |
| M3 | 400×850 | Mid-descent, mobile | No blank frame; readable transition |
| C1 | 1200×1200 | Silhouette contact sheet | Art-direction gate: every trait level in §4.5, labelled, adjacent levels visibly different in outline |

**Diversity is observed, never staged (safeguard C).** D4/D5 are taken on the richest *real* tile the world offers (the
page test selects it by recorded lineage count) or on a clearly labelled fixture; they are never populated with
invented organisms. If that tile has one body plan, the shot records one body plan and the gate says so. The C1
contact sheet is the only place all archetypes are shown, because it is explicitly a model sheet, not a world.

**Per-shot pass criteria** (judged by a human; a failed shot fails the milestone):

1. **Terrain is readable:** at least three distinct height bands or slope planes, a visible horizon or ridge, no
   flat untextured plane where land should be.
2. **Water is convincing:** the sea is flat at one level, the coastline is a clear continuous edge, ripples/colour
   variation are visible in a still, no z-fighting or stretched triangles.
3. **Plants are distinct:** a mat, a shrub and a tree are identifiable by silhouette alone at 400 px wide; adjacent
   levels differ in outline, not just tint; leaf clusters are not single spheres; trunks/branches are visible where
   the traits say so.
4. **Fungi are not plants:** cap + stalk + (for broad caps) gills read as fungal; mats read as mats; no leaf-like
   fronds on a fungus.
5. **Animals are recognisably their body plan:** legs/fins/wings match `limbs`; head, tail and eyes where the traits
   say; adjacent levels differ in outline, not just tint; no capsule-with-eyes in the near field.
6. **Cohesive, not primitives:** every organism contacts the ground/water, one light direction across the scene,
   fog/atmosphere gives depth, materials share a palette, no floating parts, no visible tiling seam, no 2D sprite in
   the near field.
7. **Mobile survives:** shots M1–M3 still satisfy 1–5 at 400 px; the HUD does not cover the subject.
8. **Fidelity check:** in D5, the animals' headings and positions match the patch agents captured in the same frame
   (logged by `surfaceDebug()`); no animal is shown flying, eating or attacking (§4.7).

**Evidence file:** `EVIDENCE.md` in the same folder records browser and device, build SHA, exact commands, the
`surfaceInfo()` counts and frame-time percentiles per shot, and a checklist marking each shot pass/fail with a note.
A screenshot without that log is not acceptance evidence.

**If this environment cannot render,** the milestone is reported **built, not visually accepted** and handed to the
independent desktop environment (§6.1). Tests and screenshots taken from a non-rendering environment do not count,
and neither do developer screenshots presented as independent evidence.

### 7.5 Performance budgets and how they are measured (R1)

The pixel cap is enforced: when it binds, the 3D buffer is ≈900,000 px on both desktop and phone (`frame.js:36–39`,
`vis3d-core.fitCanvas`). The difference between devices is GPU power, not pixel count, so budgets differ by tier.

**Per-category ceilings for M1** (provisional until measured):

| Category | Desktop (high) | Low tier (phone) | Basis |
|---|---|---|---|
| Terrain | 1 mesh, ≤10k tris, 1 call | ≤3k tris, 1 call | 32–64² grid; 8,192 tris at 64² |
| Water | ≤1k tris, 1 call | ≤600 tris, 1 call | One plane |
| Vegetation | ≤52k tris, ≤6 calls | ≤22k tris, ≤4 calls | 260 × ≤184 tris, one merged mesh per species |
| Fungi | ≤12k tris, ≤3 calls | ≤6k tris, ≤3 calls | 60 × ≤196 tris, one mesh per species |
| Animals | ≤55k tris, ≤13 calls | ≤55k tris, ≤13 calls | ≤160 agents, 13 shared part categories; each body plan uses a subset |
| Effects | ≤2k tris, ≤2 calls | ≤1k tris, ≤1 call | Sky, water tint; no particles in M1 |
| **Total** | **≤135k tris, ≤48 calls** | **≤88k tris, ≤40 calls** | Category sums 132k/26 and 87.6k/23 |

**Measurement method (safeguard C):**

- `renderer.info` per category exposed as `window.__vis3d.surfaceInfo()` (calls, triangles, geometries, textures).
- Frame time over 10 s at three camera positions (globe, mid-descent, standing), on named hardware: report median,
  p95, p99 and **max**, plus the count of frames over 2× median, not just an average.
- **Camera and transition cost:** frame times through descent and climb-out; target no frame over 100 ms and p99
  ≤ 33 ms at 60 Hz on the named desktop, with the same recorded on the low tier.
- **Memory:** JS heap and `renderer.info.memory` at each position; 20 enter/exit cycles, recording geometries,
  textures and heap after each. Acceptance: geometries and textures return to the pre-entry baseline (±5) and heap
  growth stays under 10 MB after 20 cycles, with no monotonic accumulation.
- **Resource disposal:** the surface scene disposes its geometries, materials and render targets on exit; the check
  is the baseline return above, not a code read.
- CPU update time for instance matrices and animation, recorded separately; target ≤2 ms desktop, ≤4 ms phone.
- Page test logs the same numbers so regressions are visible.
- First real numbers come from the independent desktop run; mobile numbers stay outstanding until suitable hardware
  is available. If a device cannot hold 30 fps at 88k tris, the order of reduction is vegetation density → effects →
  terrain segments, **never animal count or body-plan identity**. The thirteen shared animal part categories keep animal draw calls bounded (at most 13; each body plan uses a subset)
  as the population grows; the budget test checks that the categories still fit the aggregate.

**Quality scaling** is the tier table in §4.4. The scene never drops below the identity minimums (3 plant
silhouettes, 2 fungal forms, 3 animal plans). Memory: no new textures; geometry buffers only, sized by the caps above.

### 7.6 Camera scope (R1)

M1 gets **a basic functional descent and return only**: a 0.8–1.2 s eased move between globe altitude and standing
height, cancelled by any input, with no cinematic spline, no system→globe flight and no camera work that delays the
living tile. **The descent must be attempted**, because D2 and M3 are defined during it. A direct cut is no longer a
silent fallback: if the eased descent cannot be delivered safely, the candidate reports the blocker and requests an
explicit acceptance exception. The polished journey is M2.

### 7.7 Files likely touched

| File | Change |
|---|---|
| `vis3d-surface-core.js` | new, pure maths and data tables |
| `vis3d-models.js` | new, procedural grammars |
| `vis3d-surface.js` | new, Three scene |
| `vis3d.js` | add `surface` mode and route `frame()` |
| `vis3d-loader.js` | snapshot carries `patch`, focus tile, tier; `handles('close')` |
| `closeview.js` | one early return so the 2D patch is not drawn under 3D |
| `index.html` | script tags (MIME-safe `.js`) |
| `tests/t_vis3d_surface.js` | new model tests |
| `tests/v_3d_surface.js` | new page test (registered, not run here) |
| `tests/run.js` | register both |

No `sim.js`, `saves.js`, `SAVE_VERSION`, RNG or clock change.

### 7.8 Risks and mitigations

| Risk | Mitigation |
|---|---|
| Pipeline becomes a one-tile demo | Data-driven biome/tier/model tables; all 16 biomes and all trait levels in model tests; D6 debug shot |
| Animals imply behaviour they do not have | §4.7 contract; folded wings; no eating/kill/flight animation; page fidelity check |
| Patch and terrain disagree | Fixed projection of the patch's central 80 %; gentle centre flattening; determinism test |
| Mobile budget blown | Tier table + measurement gate; density reduced first, never identity |
| 2D and 3D close-up diverge | 3D opt-in; 2D fallback and default; shared patch state |
| Renderer steps the sim | Patch stepping stays in `loop.js`; tests assert the world hash is unchanged |
| Desktop evidence pending | Report built-not-accepted; hand to Codex (§6.1); no code-only acceptance |
| Mobile evidence unavailable | Keep 400×850 shots and low-tier budgets outstanding; never infer phone performance from desktop |

### 7.9 M1 exit criteria

M1 is complete only when: the pipeline builds land, coast and the D6 debug biome from the same functions; all model
tests and the page test pass in the independent environment; D1–D8, M1–M3 and C1 exist at the stated sizes with
`EVIDENCE.md`; the D5 fidelity check passes; the §7.5 budgets are measured and within ceiling, or a documented
reduction was applied without losing animal count or body-plan identity; 20 enter/exit cycles show no resource
growth; the 2D fallback still works; and the Director accepts the result. Any missing item means **not accepted**.

---

## 8. Open items and questions for the review

1. **Independent verification:** VISUAL-001 and any M1 candidate go through §6.1. Desktop evidence is now available
   from Codex; mobile evidence remains outstanding and must not be inferred from desktop results.
2. **Seam:** reuse `view === 'close'` for the 3D surface (recommended; patch stepping already owned by `loop.js`) or
   add a distinct view string? Reusing it is smaller and avoids new loop branches; confirm it will not surprise the
   page tests.
3. **Biome proof:** is one extra debug shot (D6) sufficient to demonstrate generality, or should M1 tune a third
   biome?
4. **Budgets:** confirm the per-category ceilings in §7.5 or set stricter ones; they remain provisional until the
   first measured numbers from the independent desktop run.
5. **Billboards:** confirm far-LOD billboards are acceptable only when labelled and excluded from near-field shots.
6. **Document status:** committed as the documentation change under the Director's authorisation; the implementation
   candidate adds code in a separate commit with its own SHA. The proposal and code are reviewed as one milestone.

---

## 9. Inspection log

Files read: `vis3d-core.js`, `vis3d.js`, `vis3d-loader.js`, `art.js`, `closeup.js` (Patch, agents, step), `closeview.js`,
`render.js`, `ground.js`, `view.js`, `input.js`, `frame.js`, `loop.js`, `index.html`, `sim.js` (biomes, lines, leaf
types, species/animal/fungus records, caps), `saves.js`, `buildings.js`, `town.js`, `tests/run.js`, `tests/v_3d.js`.

Commands: `wc -l`, targeted `grep` for `BIOMES`, `LINES`, `FLINES`, `ALINES`, `MAX_*`, `moons`, `cloud/rain/weather`,
`Patch`, `house`, `900000`, `a.thrust`/`a.sick`/`a.eating`, and `sed` windows for record constructors and the patch
loop. No source, test or simulation file was modified for this proposal's documentation commit.

---

## 10. M1 implementation resolutions (post-authorisation)

This section records how the mandatory corrections A–G were resolved in the implementation candidate. The proposal's
earlier numbers remain as the design intent; where they differ, this section and the code are authoritative.

| Correction | Resolution | Evidence |
|---|---|---|
| **A. Budget arithmetic** | Category ceilings now sum to **132k tris / 26 calls** (high) and **87.6k / 23** (low), inside aggregates of 135k/48 and 88k/40. Animals use **thirteen shared part categories**, so calls do not grow with population or species; a body plan renders only its subset, and plants/fungi are one merged mesh per lineage. | `tests/t_vis3d_surface.js` §7; `tests/t_vis3d_surface_render.js`; `budgetSums()` |
| **B. Camera acceptance** | A 1.15 s eased descent is implemented (60 → 15.5 scene units, 1.28 → 0.34 pitch); climb-out hands control back through the existing `climbOut()` and restores the 2D map. No direct-cut fallback is taken. | `vis3d-surface.js` `enter/updateCamera`; `tests/v_3d_surface.js` |
| **C. Ecological authenticity** | Placement draws only from lineages with recorded cover on the tile; no lineage means no organisms, one lineage means one. The page test chooses the richest real tile; C1 is a labelled model sheet. | `placeVegetation`, `placeFungi`; tests §4 |
| **D. Dynamic environmental fidelity** | Geometry is keyed by form/tile/tier; ecology is keyed separately by relief, biome, cover, productivity and temperature. Ecology changes update terrain and re-place instances without rebuilding geometry. | `surfaceStructureKey`, `surfaceEcologyKey`; tests §3 |
| **E. Silhouette assessment** | Quantitative checks cover major body-plan changes; small features (eyes) are checked separately and deliberately do **not** move the whole outline. The C1 human gate remains decisive. | `silhouette/silhouetteDiff`; tests §6 |
| **F. Animation fidelity** | Pose = recorded `x,y,th`; gait phase advances by the shortest wrapped distance actually moved; `thrust` gates effort only; `sick === 2`, death and out-of-crop agents are handled; wings are folded and still. | `agentPose`; tests §5; page fidelity rows |
| **G. Spatial scale** | The 44-unit window is a compressed scene measurement. The planet grid stays 144×72; the 9×9 window covers 6.25 % of longitude and 12.5 % of latitude, and no scene unit is reported as a physical distance. | §4.2; `SIZE` comment |

**Implementation files:** `vis3d-surface-core.js` (new, pure), `vis3d-models.js` (new, geometry), `vis3d-surface.js`
(new, scene), `vis3d.js` (surface mode and routing), `vis3d-loader.js` (close view, patch snapshot, climb-out),
`index.html` (core script), `tests/t_vis3d_surface.js` (new, 50 checks), `tests/v_3d_surface.js` (new page gate),
`tests/run.js` (registration). No `sim.js`, `saves.js`, `SAVE_VERSION`, clock or RNG change.

**Developer-side result:** `node tests/run.js --full --only t_loadorder,t_vis3d,t_vis3d_surface,t_saves_model` →
4/4 tests, **106 checks, 0 failed**. The page gate could not launch in this environment (Playwright host libraries
absent, no root); it is **not run**, not passed, and is handed to the independent desktop environment.
