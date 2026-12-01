# VISUAL-003 — M2 Cosmic Exploration: playable preview

**Branch `visual-003-m2-cosmic-exploration`**, cut from the reviewed canonical `be6c610`. Not merged, not deployed; the
canonical build is untouched, and `2b21e91` remains the frozen production identity. This file is the handover: what to
run, what to look at, what is verified, and what is not done.

## 1. Run it

```
git worktree add --detach ../pl-m2 visual-003-m2-cosmic-exploration
cd ../pl-m2
python3 -m http.server 3000 --bind 0.0.0.0      # any static server; no build step, no dependencies
# open http://localhost:3000/
```

Click **3D** (top right of the map) to switch the map layer on, then **System** in the view row. Saves live in
`localStorage` per origin, so a preview on its own port cannot touch the canonical build's saves.

## 2. The walkthrough

1. **System.** Six worlds on their recorded orbits, turning under a star, moons travelling, a starfield behind, and a
   night side that is actually dark. Press Pause: the orbits and the worlds keep turning (presentation time), while the
   simulation's year, step count and world hash do not move.
2. **Select a world.** Tap any planet: the selection brackets and the card follow it. A second tap (or the card's arrow)
   steps to that planet.
3. **Approach it.** The camera eases to a close vantage on the lit face — interruptible at any moment by dragging or
   zooming. From there, `Globe` frames the whole world, day side toward you.
4. **Globe.** Continents, oceans, coastlines, ice, a cloud layer, city lights where settlements exist, and a limb glow
   whose colour is derived from that planet's recorded pressure, warmth, sea and ice. Rotation comes from the recorded
   day length (a 24-hour world turns once in 90 s); a tidally locked world keeps one face to its star.
5. **Down.** Tapping the globe picks the cell under the pointer; the close-up opens on exactly that cell. Climb out
   returns to the surface, and the breadcrumbs climb back to the system.
6. **Interface.** The chip under the clock names the activity (System exploration / Planetary shaping / Surface
   observation); the finder disappears where it cannot act; the planet's actions sit above its record in the system view.

## 3. What changed, and why it looks different

| Area | Before | Now |
| --- | --- | --- |
| Globe colour | **Grey.** `vis3d-loader.js` read `window.BIOMES`, but `BIOMES` is a top-level binding, not a window property, so every cell fell back to `[120,120,120]` | Reads the binding: biome, ocean depth, rivers, ice and cloud all reach the texture |
| Surface texture | Per-pixel cell sampling at 2048 → stair-stepped blocks | Painted at grid resolution, interpolated up: a world, not a grid |
| Rotation | `spin += dt * TAU/60`, the same for every world | `ω = C / day` from the recorded day length (R3 §3.6); locked worlds turn with their orbit and keep the sub-stellar meridian fixed |
| System bodies | Untextured spheres, no rotation, no tilt | Banded surface detail tinted by the recorded colour, spinning about a tilted axis (`ZYX`: spin first, then lean), moons, stars |
| Lighting | Ambient high enough to flatten the terminator; no film curve | ACES tone mapping, ambient 0.07, star-directed key light: a day side, a night side, and coastlines that survive the highlight |
| Atmosphere | One back-face additive shell, constant blue | One tight shell, front faces, colour from `Presentation.atmosphere(p, stats)`, brightness following the star |
| Camera | `placeCamera` ignored the focus target and passed a `Vector3` to `lookAt(x)` — a focused planet was never framed | Orbits the watched point; system and globe are fitted to the screen they are on; approach is eased and interruptible |
| Orbital motion | Frozen when the clock is paused | Presentation clock: one displayed year a minute, disclosed; recorded time untouched |
| Interface | Every control present in every view | Activity profiles; the finder appears only where it works; the system card's actions lead |

Acceleration is a readability choice and is labelled as one: `Presentation.disclosure()` reports
`{ turnSecondsAt24h: 90, orbitYearsPerSecond: 0.0167 }`.

## 4. Verified, and how

Run in a real browser (Chromium 158, 1400 × 850 and a 320 px phone viewport) against this worktree:

| Check | Result |
| --- | --- |
| Page boots, `Presentation` and `__vis3d` present, no page errors | pass |
| System view draws: 22 calls, 18.6k triangles, inside 135k/48 | pass |
| Globe draws: 4 calls, 29.1k triangles, inside budget | pass |
| Close-up draws: 2 calls, 8.2k triangles, `surface != null`, inside budget | pass |
| The journey system → globe → close → system completes with no errors | pass |
| Paused: `system.t` and `Clock.steps` unchanged over 1.2 s while the display clock advanced 0.021 yr | pass |
| Rotation rate is the recorded day length's: 24 h → 0.0698 rad/s (90 s a turn) | pass |
| A locked world's sub-stellar longitude is 0 at every phase (checked in the page) | pass |
| 2D fallback: `__vis3d.disable()` leaves the flat map active with no errors | pass |

Node suites (all passing): `t_presentation` **30 checks** (new), `t_vis3d` 36, `t_vis3d_surface` 54,
`t_vis3d_surface_render` 10, `t_rendered_frame` 43, `t_loadorder` 5. `t_presentation` covers the rate law and its exact
inverse relation, locked behaviour, the presentation clock's independence from `Clock`, the displayed orbital time, the
budget ceilings and the "one configuration" rule, the derived atmosphere, and source assertions that neither the
presentation module nor the 3D layer steps, clocks or randomises the world.

**Not verified:** the page-level suites (`v_3d*`) could not run here (no Chromium in this environment); independent
review, playtesting and the M1 performance criteria remain outstanding. I did not run the full `--full` model suite.

## 5. Known limitations

- System-scale planets use a generated 256 × 128 band texture, not their real globe; a focused planet is therefore
  detailed but not *its own* geography. Supplying each world's real surface would be a per-body texture build and is not
  done here.
- The star's glow and the starfield are presentation only; neither is a recorded property.
- Two radial gradient sprites and two point fields are new draw calls; they are inside the budget as measured above.
- Atmospheric limb colour, cloud brightness and ice tint are *derived* from recorded properties, not recorded
  observations, and the interface does not yet say so per element (see M6 §6.3.7).
- Orbital presentation acceleration is disclosed in `Presentation.disclosure()` but not yet printed in the planet card,
  which R3 §3.6 asks for.
- Camera travel is distance/yaw/pitch easing in scene units, not a shared camera space across the three rendering
  spaces (Option A); the spaces are unchanged, so the continuity is visual only.
- Mobile: the system view fits the orbits, but the panel still takes a large share of a phone screen; the M6 interface
  redesign is where that gets solved properly.
- No sound, no new assets, no engine change, no simulation change.

## 6. What this milestone did not do

No M2 task from the itinerary is marked complete on the strength of this preview alone: 2.1.1–2.1.10, 2.2.1–2.2.7,
2.3.1–2.3.8, 2.4.1–2.4.5, 2.5.1–2.5.4 are **partially implemented** in the sense above, and none is independently verified.
The rendering-budget configuration (2.5.1) exists as one object and is measured per frame; its allocation policy is not
yet applied to content classes. M3–M6 remain untouched.

## 7. Revision 2 — the seven corrections

Revision 2 answers the Director's V-01…V-07 findings and continues the art work. Run it the same way (§1); the only
new dependency is still none.

### What was wrong, and what changed

| # | Finding | Correction | How it is verified |
| --- | --- | --- | --- |
| V-01 | Displayed positions ran on presentation time while the loader lit the scene from recorded time, so the lit face could disagree with the drawn one — worst on locked worlds | The loader derives the star direction from `Presentation.systemDisplayT(sys.t)`; both the system bodies and the globe take their orientation from **one** matrix, `Presentation.rotationMatrix(angle, tilt, locked)`, which the renderer turns into a quaternion. A free world leans about a fixed axis (it has seasons); a locked world's axis follows its orbit (the Cassini state a 1:1 lock settles into), so the same meridian keeps facing the star. The globe camera also holds the lit face toward the viewer until the player turns the globe | `t_presentation`: for a **55°-tilted locked** world the sub-stellar meridian stays fixed within 1e-9 rad at every phase, through the renderer's own transform (not the algebra alone); its sub-stellar latitude stays within its obliquity; a free tilted world's pole does not move while it turns; the transform round-trips to 1e-9; the pole fixture matches Three.js's own output |
| V-02 | Textures were refreshed on year + tier only, so two worlds of the same age could keep each other's geography; settlement lights keyed the same way; system planets ignored their recorded globe | `Presentation.textureKey(planet, tier, index)` names the seed, grid, year, tier and planet index; the light key adds the seed and planet index too. A claimed world now shows its **own** recorded globe in orbit; a world with no loaded planet keeps generated banding and is marked `appearance: 'representative'` rather than passed off as its surface | Switched all six planets in the system and again in the globe: geography differs per world (screenshots), geometry and texture counts stay flat. `t_presentation` asserts that two worlds of the same age, grid and tier do not share a key, and that year, grid or tier changes produce a new one |
| V-03 | `disposeGroup()` removed the children **before** traversing, so their geometry, materials and textures were never disposed | Traverse first, then detach; each geometry, material and texture is disposed once; textures shared with the live surface (`surfaceTex`, `cloudTex`, `surfaceMat`) are left alone | Repeated planet switching and repeated system reconstruction leave `22` geometries and `8` textures unchanged; three descents and ascents leave the close-up at `2` calls / `8194` triangles each time |
| V-04 | Cloud coverage was written into the alpha channel; a three.js alpha map samples **green**, so every cloud had the same opacity | `Presentation.coveragePixel(v)` writes the coverage into RGB (alpha 255), and both the renderer and the test use it | The cloud field now varies with the recorded coverage; a clear cell is fully transparent and full cover is opaque (asserted) |
| V-05 | Automatic globe fitting was enforced every frame as a floor, so the player's zoom could never reach the descent threshold; the system fit only ever grew, so a phone-then-desktop resize left a tiny system; a zoom-in with no pick descended somewhere arbitrary; the camera eased but the aim jumped | The fit is the *initial* framing and eases toward the screen only until the player zooms or orbits; zooming in without a pick lands on the cell under the centre of the view; travel eases the aim as well as the camera; a pointer down, a wheel or a key cancels it; the picked cell survives descent and ascent | Nine `+` presses in the globe cross the threshold into the close-up; three different geographic selections (20,20), (64,30), (100,42) are preserved through descent **and** ascent, with the surface at `2` calls / `8194` triangles each time |
| V-06 | The budget checker accepted non-finite or missing measurements (`Number.isFinite(v) ? v <= ceil : true`), so a missing number counted as compliance | `Presentation.within` rejects `NaN`, `undefined`, `null`, `''` and `±Infinity`; `info().budget` reports `{ tier, configured, measured, within, enforced: false }` — configuration, measurement and enforcement kept apart, and `enforced: false` says plainly that no allocator exists yet | Four kinds of missing measurement all fail the checker; the live page reports the three parts separately |
| V-07 | Acceleration was exposed programmatically but never said in the interface; selection and navigation were thin; the system card squeezed its own action row; the subject region was crowded | The system card carries a line: *orbits shown at one year a minute; a 90-second turn is a 24-hour day — presentation speed only*. The selected body's name floats over the body, sized to the screen. Planet `←`/`→` and the go-to-surface action sit above the record. The advice line is hidden in the system activity, and the action row keeps its height (a flex child without `min-height: 0` was overflowing the card and clipping it) | Checked at **1400 × 850** and **400 × 850**; the captures are in `AI-COLLABORATION/renders/visual-003-m2-r2-preview/` (`m2r2-system-1400.png`, `m2r2-globe-1400.png`, `m2r2-descent-1400.png`, `m2r2-system-400.png`, `m2r2-globe-junren-1400.png`) |

### Art, in the same batch

- A world in the system view is **its own** globe where the planet is loaded, not a shared band texture, and it turns about its tilted axis.
- Moons carry a small deterministic inclination, so the system has depth instead of reading as a diagram.
- The selected body carries its name; the close vantage aims between the star and the planet so the lit face is the one you see.
- The globe's clouds are the recorded field; the limb glow is the recorded atmosphere; the cloud shell no longer turns twice as fast as the ground (it is a child of the spin group, so only its drift is set).

### Measurements (this build, cloud browser)

| View | Draw calls | Triangles | Inside 135k / 48 |
| --- | --- | --- | --- |
| System (8 bodies + moons + rings) | 23 | 18 604 | yes |
| Globe | 4 | 29 120 | yes |
| Close-up / standing | 2 | 8 194 | yes |

Node: `t_presentation` **45** checks, `t_vis3d` 36, `t_vis3d_surface` 54, `t_vis3d_surface_render` 10, `t_rendered_frame`
43, `t_loadorder` 5, `t_saves_model` 15 — **208 passing**. No page errors in the cloud browser; the only console output is
the GL driver's screenshot-readback warning.

### Still not done, and not claimed

- The close-up I could reach is **barren** (this world has no life yet): 8 194 triangles is terrain evidence, **not**
  organism-rich performance evidence. That gap is unchanged from revision 1 and only a living fixture closes it.
- Globe coastlines are limited by the recorded grid (128 × 64): the texture is an interpolated upscale, so coasts are soft
  by construction. Sharpening them further would mean inventing geography.
- A descent keeps the picked cell; because the star now moves with the display clock, that cell can be in evening or night
  when the close-up opens. It is coherent, but it is not always a daylight landing.
- The cloud browser's own panel is 320 × 900, so the 1400 × 850 and 400 × 850 captures come from an emulated viewport
  set through CDP and screenshotted in the same call. They show the real layout at those sizes; they are not a second
  device.
- The page's breadcrumb still sits under the clock bar on a narrow screen; that is the page's own layout, untouched here.
- No allocator exists (`enforced: false`), no save-format, simulation, threshold or reference-hash change, no M3/M4 work.
