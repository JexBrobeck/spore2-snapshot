# Planetary landscape review

**Scope:** review of existing visual evidence. No renderer change, no terrain change, no acceptance.

---

## 1. Evidence and limits

| Scale / branch | Evidence inspected | What it shows |
|---|---|---|
| M4 surface (`188a4964`) | `m4-surface-1400.png` | A derived planetary surface with a pale ground/water field, scattered stylised trees/fungi and a simple horizon. |
| M5 globe (`13f407c`) | `m5-globe-1400.png` | Interpolated coastline, shelf/deep water, relief, cloud softening, a limb and a day/night terminator. |
| M5 surface (`13f407c`) | `m5-surface-1400.png` | The same world at ground scale: umbrella/table canopies, oversized fungi, flat pale terrain and water, no visible cast shadows. |
| M6 forest interior (`82c33dd8`) | `c1-forest-interior.png` | A walkable forest of repeated cone trees on a flat green field, with a diagnostic HUD and no understory. |
| Terrain architecture | `VISUAL-006-M5-LIVING-PLANET.md`, `VISUAL-008-M6-SPIKE2-5-SCALE.md`, `M6-SPIKE2-5-RECONCILIATION.md` | 768×384 texture from 144×72 records; cell-centred sampling; hierarchical local frame target; unresolved shoreline, density and scale issues. |
| Living-surface pass | `aod-001/surfaces` `eefd5fe`, `AI-COLLABORATION/renders/aod-001/wp01-surfaces/` | Before/after forest, phone forest, open dry ground and fungus fixtures. Derived palette, wet shoreline, slope rock and snow bands, fog range and a small water ripple; no simulation change. |

All captures are existing screenshots; none was produced for PLAYER-002. They are single states at one
viewport, not matched time-of-day or weather comparisons. The M5 surface, M6 forest and AOD forest are from
different branches and fixtures; they are used to identify recurring visual problems, not to rank builds.

No native performance measurement, playtest, or page gate was run for this review.

---

## 2. What each scale does well

### Globe

- The M5 globe is the strongest single image in the evidence set. It reads as a planet rather than a coloured
  ball: coastlines are continuous, the shelf is lighter than deep water, relief is visible, clouds are soft and
  the limb has an atmospheric edge.
- The day/night terminator is coherent with the light direction, and the dark side is not pure black.
- The globe is honest about its resolution: 768×384 drawn from 144×72 cells is 5.33 drawn pixels per cell, not
  new geography.

### Surface

- The palette is coherent and restrained. Land, water and vegetation belong to one family.
- The horizon exists and the camera has a readable ground plane.
- Trees are placed in clumps, not an even grid.
- The M5 material functions derive snow line, rock exposure, shore and water tint from recorded values rather
  than a fixed biome colour.
- The AOD-001 WP-01 pass goes further: per-vertex colour blends dry ground toward living green by recorded
  cover, adds wet sediment above the waterline, exposes rock on steep faces and whitens high ground, while
  keeping one geometry and one draw call. The open dry-ground fixture is visibly more legible than the
  uniform green forest. It is a material improvement, not a new landscape.

### Forest

- The forest has depth and a navigable ground plane; trunks and canopies occlude one another.
- The canopy tiers read as conifers at a glance.
- The HUD is explicit about recorded geography versus generated relief and representative vegetation.

---

## 3. Findings by requested category

### 3.1 Terrain readability

**Observed:** the M5 surface and M6 forest show a broad, smooth ground plane with little meso-scale relief.
Slope changes are visible mainly through colour, not shadow or silhouette. The M6 forest floor is almost
uniform green.

**Consequence:** the ground reads as a substrate for props, not as land with structure. A player cannot infer
where water would flow, where a slope breaks, or where a path would go.

**Highest-leverage fix:** stronger meso-relief and slope-aware material/shadow, not more grid resolution. Use
the recorded elevation plus the already-declared generated detail; add a subtle ambient-occlusion/contact
term and a directional shadow so ridges and hollows read.

### 3.2 Material transitions

**Observed:** land-to-water is a colour change with a hard shoreline; rock/soil/grass transitions are soft but
broad; snow is a tint rather than a material. There is no wet band, foam, sediment plume or exposed bank.

**Consequence:** the eye sees one painted surface with different hues, not different materials meeting.

**Fix:** define a small material family (soil, rock, sand, grass, snow, water) with roughness/colour/value
rules, then add transition features: wet darkening at the shore, a thin foam/edge line, exposed soil on steep
slopes, snow only on surfaces that can hold it. Keep the transitions derived from the recorded slope,
altitude, moisture and cover.

### 3.3 Surface detail

**Observed:** the ground has almost no small-scale detail: no stones, litter, grass tufts, cracks, patchiness
or root disturbance. The M6 forest floor is a flat colour field. The M5 surface has some colour mottling but no
readable texture at walking distance.

**Consequence:** scale is ambiguous; a tree can look like a table because there is nothing at human scale to
compare it with.

**Fix:** add a near-field detail layer (stones, litter, tufts, exposed roots) and a mid-field patchiness layer
(grass/soil mosaics). This is cheaper and more effective than a high-resolution terrain texture.

### 3.4 Water appearance

**Observed:** water is a flat translucent plane with a simple ripple in the M6 live page; the M5 surface water
is a broad pale field with little depth cue. There is no shore foam, refraction, depth gradient or specular
highlight in the inspected captures.

**Consequence:** water reads as a coloured plane, not a body of water. The shoreline is a cut-out.

**Fix:** depth-based colour, a shore band, a subtle normal/roughness variation, and a contact line. Reflection
can be faked with a sky-colour fresnel; full refraction is not required for the first pass. Ensure the water
datum agrees with terrain and habitat queries.

### 3.5 Atmospheric perspective

**Observed:** M5 has a light haze mix (14–34%) and M6 has linear fog from 230–900 m. The M5 surface still has a
very close, clear horizon; distant land does not visibly desaturate or cool in layers.

**Consequence:** depth is weak; the world feels like a small stage rather than a landscape with distance.

**Fix:** a layered aerial-perspective ramp tied to distance and altitude, with a horizon colour that matches the
sky. Avoid a single flat fog colour; use two or three bands (near, mid, far) and keep the sun side warmer.

### 3.6 Directional lighting

**Observed:** both M5 and M6 use one directional light plus a hemisphere fill. The sun direction is coherent
with the globe in M5. The surface captures still look evenly lit; there is little form shadow.

**Consequence:** shapes read through colour and outline, not light. Trees look like flat cut-outs.

**Fix:** lower the ambient fill relative to the key, add a warm/cool split (sun vs sky), and make the light
direction visible through form shadows. Keep the same sun direction across globe, surface and ground.

### 3.7 Shadows

**Observed:** no cast shadows are visible in the M5 surface or M6 forest captures. Application source contains
no shadow-map setup; the laboratory comments describe the sun as "doing the shaping" but no shadow map is
configured.

**Consequence:** trees and animals do not sit in the world. Contact is the single strongest missing depth cue.

**Fix:** contact shadows first (a cheap blob/ambient-occlusion decal under each organism and tree), then a
limited directional shadow map for near objects if the budget permits. Contact shadows are much cheaper and
solve most of the "floating prop" read.

### 3.8 Environmental scale cues

**Observed:** the M5 surface shows fungi almost as tall as trees; canopies are wide and flat; there are no
human-scale objects, paths, rocks or grass to anchor size. The M6 forest has repeated trees at similar scale
and no understory.

**Consequence:** the viewer cannot tell whether a tree is 3 m or 30 m; the scene reads as a table-top model.

**Fix:** establish a scale ladder with repeated anchors: grass height, shrub height, tree trunk diameter,
rock size, path width, building door/floor. Use the same anchor across scales. Correct the fungus/tree ratio.
Add a few familiar-scale cues without inventing settlements.

### 3.9 Vegetation distribution

**Observed:** clumping exists, but the same species cycle and similar spacing recur; there is little
habitat-specific composition. Wet/dry, slope and altitude do not produce strongly different stands in the
captures. Understory is absent.

**Consequence:** the landscape reads as a uniform scatter rather than an ecology.

**Fix:** drive composition from recorded moisture, light, slope and altitude; create edge effects (dense stand,
clearing, riparian strip, rocky patch); add a second layer (shrub/fern/grass) and dead wood. Keep placement
deterministic.

### 3.10 Distant landscape composition

**Observed:** the horizon is a simple line; distant land is a flat colour; there are few landmarks or layered
ridges. The globe has strong composition; the surface does not.

**Consequence:** there is nothing to navigate toward and no sense of a larger world beyond the near field.

**Fix:** layered ridges with aerial perspective, one or two distinctive landmarks derived from terrain (a
peak, a coastline, a river bend), and a sky/haze gradient that separates planes. Do not invent named landmarks
without a record; a terrain-derived feature can be described as a landform.

### 3.11 Living-surface pass (AOD-001 WP-01)

**Observed:** the before/after forest captures are nearly indistinguishable: the ground is slightly deeper
and softer, but the flat, fully vegetated fixture gives the palette little to work with. The open dry-ground
fixture (`after-zero.png`) is the clearest result: pale arid ground under haze instead of uniform green. The
fungus fixture still shows broadleaf blobs and oversized caps. No mountain fixture was captured, so the
implemented rock and snow bands are **not visually verified**. On the phone forest fixture the diagnostic HUD
reports 161.0 ms; on desktop, 382.2 ms after the pass, with 137 draw calls, 7,536 triangles and 3,234
instances. These are single diagnostic readings, not native measurements.

**Consequence:** the branch proves that a derived material palette can be added at negligible geometry cost,
but it does not fix the three dominant reads: flat ground, primitive canopies and missing contact. It also
shows the limit of a palette-only pass when the fixture is fully vegetated.

**Highest-leverage next step:** do not add more palette bands before contact shadows, meso-relief and canopy
silhouette. The AOD pass should be preserved as the material foundation, then re-evaluated on a mountain/coast
fixture where rock, snow and wet shore can actually be seen.

### 3.12 Perceived continuity between planetary and individual scales

**Observed:** M5 joins globe and ground with a continuous heading and a shared star direction, but the
representations are different and the transition is a cut. The globe is stylised; the ground is metre-scale.
The M6 scale contract explicitly separates a stylised system view from a metre-accurate local frame.

**Consequence:** the descent can feel like changing games, even when the location and light agree.

**Fix:** make continuity explicit in art and UI: preserve a landmark/coastline/terrain silhouette across the
cut, carry the same sun and haze, show a scale bar during the transition, and use a short presentation bridge
(cloud/atmosphere) rather than pretending the representations are identical. The honest scale distinction is
part of the direction, not a defect to hide.

---

## 4. Highest-leverage improvements

Ranked by perceived change per unit of risk, not by polygon count.

| Rank | Improvement | Why it matters | Effort | Risk |
|---|---|---|---|---|
| 1 | **Ground contact and light** — contact shadows, basal darkening, slope-aware AO, lower ambient | Fixes the "floating props" read everywhere; makes trees, fungi and animals belong to the ground | Low-medium | Low; shadow budget must be bounded |
| 2 | **Canopy silhouette and understory** — species-specific crowns, layered vegetation, visible trunks/branches | Breaks the furniture read; creates habitat depth | Medium | Medium; alpha/overdraw |
| 3 | **Water edge and depth** — shore band, depth colour, wet materials, contact line | Turns a plane into a body of water; anchors the coast | Low-medium | Low |
| 4 | **Material transitions and microrelief** — soil/rock/grass/snow families, stones/litter, slope breakup | Gives the ground material identity and scale | Medium | Low-medium |
| 5 | **Aerial perspective and horizon layers** — distance haze, ridge planes, sky matching | Creates depth and a world beyond the near field | Low | Low |
| 6 | **Scale anchors** — grass/shrub/rock/path/building ratios, corrected fungus/tree scale | Makes the world humanly legible | Low | Low; must not invent biology |
| 7 | **Compositional variation** — clearings, edges, riparian strips, landmarks | Prevents the uniform scatter / stage-set read | Medium | Low-medium |
| 8 | **Scale continuity** — shared landmark, sun, haze, scale bar, transition treatment | Makes descent feel like one world | Medium | Medium; depends on architecture |
| 9 | **Information integration** — observation chip, lens, timeline tied to the same world | Makes the simulation visible without covering it | Medium | Low; UI work |

### 4.1 What is not the highest leverage

- Doubling terrain grid resolution while keeping flat shading and no contact.
- Photoreal textures on the same primitive canopies.
- Post-processing bloom, lens flare, depth of field or film grain before the scene has light and scale.
- More species variants with the same silhouette.
- A larger HUD with more numbers.

These can be visually impressive in a still and still fail the "living place" test.

---

## 5. What "a living place" means in this evidence

A living place is not defined by polygon count. In the inspected captures, the missing signals are:

1. **Contact** — things meet the ground and each other.
2. **Layering** — canopy, understory, ground cover, litter, decay.
3. **Light** — form shadows and a coherent sun direction.
4. **Material difference** — water, rock, soil, leaf and bark do not share one response.
5. **Scale anchors** — the eye can estimate size.
6. **Composition** — edges, clearings, landmarks and distance.
7. **Change** — growth, decay, animal movement and history leave visible traces.
8. **Information** — the player can see who/where/why without leaving the world.

The first six are largely art-direction and rendering changes; the last two depend on the simulation and UI.

---

## 6. Proposed acceptance criteria for a future landscape pass

These are research proposals, not gates.

**Matched comparison**

- Same planet, seed, year, fixture, camera position/orientation/FOV, viewport/DPR, sun direction and quality
  tier before/after.
- At least three fixtures: forest, coast, open/dry; plus one barren world.
- Captures at globe, surface and ground scales.

**Visual read**

- A viewer can identify land, water, ice and vegetation without a legend.
- A viewer can point to the horizon and estimate relative distance of near/mid/far objects.
- Trees, fungi and animals visibly contact the ground; no floating bases on flat or moderate slopes.
- Water has a readable edge and depth; the shoreline is not a hard colour cut.
- Cast/contact shadow direction agrees with the sun and the globe terminator.
- Scale anchors allow a rough size estimate; fungus/tree/animal ratios are plausible and consistent.
- The same coastline/landform is recognisable across globe-to-surface descent, or the representation change
  is explicitly signalled.

**Technical**

- No change to recorded terrain, habitat or simulation state.
- The terrain/water/contact queries agree with the rendered surface at sampled points.
- Frame pacing measured on target hardware; no claim from a cloud capture.
- Budget/triangle/draw-call counts reported separately from arithmetic estimates.
- No new seam, hole or tile-boundary artifact introduced.

**Honesty**

- Generated relief, representative vegetation and derived materials are labelled where the player can
  inspect them.
- No invented river, settlement, species or historical landmark is presented as recorded.
- The scale relationship between the stylised globe and the metre-scale surface is stated, not implied to be
  seamless.

---

## 7. Dependencies and unresolved questions

**Dependencies**

- Terrain sampling and water datum contracts (M6).
- The AOD-001 surface material/water/fog pass is experimental and unmerged; any adoption needs a matched
  mountain, coast and dry-ground recapture, including the unverified rock/snow bands.
- Stable ground query shared by mesh, camera, feet, roots and placement.
- A bounded shadow/contact strategy compatible with mobile.
- A material system that can express roughness/value without a texture atlas per biome.
- Performance measurement on target hardware.

**Unresolved**

1. Is the target a stylised globe plus a metre-scale surface (the M6 candidate 3 direction), or a single
   compressed world? The art direction depends on this.
2. What is the approved scale convention for trees, fungi and animals? The current captures are not
   internally consistent.
3. How much of the surface is generated relief versus recorded elevation, and how should the player see that
   distinction without a debug HUD?
4. Are cast shadows affordable on the low tier, or is contact-only the shipping target?
5. Which landmarks are terrain-derived and which (if any) are recorded? A landmark system must not invent
   history.
6. How should the interface expose the globe/surface scale change without breaking immersion?
