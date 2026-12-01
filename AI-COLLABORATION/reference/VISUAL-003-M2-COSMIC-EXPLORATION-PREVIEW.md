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

## 8. Revision 3 — acceptance verification

Revision 3 answers the Director's Track A directive: it corrects the one outstanding interface defect (V-07) and does the
nine verifications the directive asks for. **No simulation, save-format, threshold or reference-hash change** is in it;
canonical `main` stays at `be6c610` and M1 stays unaccepted.

### What changed in the code

| File | Change | Why the directive needed it |
| --- | --- | --- |
| `frame.js` | `placeCrumbs()` measures the bottom of the whole top stack (the clock row *and* the story strip that lives inside it, plus the energy panel and icon row) and writes it to `--ch`; a `ResizeObserver` on both containers and a `MutationObserver` on the clock row re-place the crumb in the same frame the row changes height | Item 1. The crumb was positioned by a fixed pixel offset, so on a narrow screen the story strip or the clock wrapped over it. The measured value has no magic number to fall out of date |
| `frame.css` | Comment on `--ch` records what it means | The rule that positions the crumb now names its own input |
| `vis3d.js` | `orientation(i)` (read the quaternion, tilt, light and sub-stellar point the renderer *drew*) and `travelActive()` (is a camera move in progress) | Items 2 and 5. Both are read-only acceptance hooks — they return what the renderer already computed and change no behaviour |
| `vis3d-loader.js` | Exposes the same two hooks on `__vis3d` | So the checks read the renderer through the loader's own API, not through internals |
| `tests/t_orbit_cycle.js` | New suite: lighting and surface orientation over a full orbital cycle for freely rotating and tidally locked worlds, on the shipped chain (`presentation.js` + `vis3d-core.js`), driven by the display clock | Item 2, on the model side |
| `tests/run.js` | Registers `t_orbit_cycle` in the quick and full gates | So the cycle check is part of the gates from now on |

### Item-by-item

| # | Directive item | Evidence | Result |
| --- | --- | --- | --- |
| 1 | Narrow-screen breadcrumb overlap | Measured with the page live at **320 × 850**, **400 × 850** and **1400 × 850**: crumb top `259 / 219 / 135` against top-stack bottom `253 / 213 / 129` — a 6 px gap at every width, no intersection with the clock row, the activity chip or the story strip, and `scrollWidth == clientWidth` (not clipped). A story strip injected into the clock row moves the crumb down with it (`--ch` 219 → 253) and removing it moves the crumb back, inside one frame | **fixed** |
| 2 | Lighting and surface orientation over a complete orbital cycle, free and locked | Model side, `t_orbit_cycle` — **20 checks**: a locked world's sub-stellar longitude is constant to `1e-9` rad at 0°, 23.4° and 55° tilt across a whole orbit; its sub-stellar latitude never leaves ±(obliquity + star elevation); a free world's sub-stellar point travels exactly `2π`; obliquity is constant; the loader's sun equals `Presentation.sunForBody` to `<1e-12`. Renderer side, in the browser: 97 samples across one orbit of Ixlo (period 1 y = 60 s display) show the drawn sub-stellar point at longitude spread `6.193` rad, latitude `−0.309 … 0.508` rad (inside the `±0.508` the tilt and star elevation allow), the drawn sub-stellar point vs the loader's sun `dot = 1.0` (worst `0.9999999999999993` over 49 samples), and the mesh quaternion equal to `Presentation.rotationMatrix` to `1.1e-16` | **verified**; see the limitation on locked worlds below |
| 3 | Planet identity across save/load, switching and simulation advancement | Seed `12`, grid `144 × 72`, biome fingerprint `2619943935` and the elevation sign map are identical before, after 160 simulation steps, and after a full `snapshot → encode → open → apply` round trip. The texture key tracks the year (`12:144:72:14:high:2` → `…:17:…`) while seed, grid, tier and index stay, so a save cannot pick up another world's geography. Only Ixlo carries a loaded planet in this system; the other five are keyed `none` and stay `appearance: 'representative'` | **verified** |
| 4 | ≥ 50 mixed system / globe / surface transitions with lifecycle evidence | **50** cycles, each `globe → close → globe → system`, raw table in `AI-COLLABORATION/renders/visual-003-m2-r3-preview/m2r3-transitions-50.json`. System: `39` geometries / `10` textures / `23` calls / `18 604` triangles — identical on all 50. Globe: `26–39` geometries / `10` textures / `4` calls / `29 120` triangles. Surface: `41–47` geometries / `10` textures / `2–8` calls / `8 194–29 365` triangles, a surface module built on every one. Nothing grows monotonically; the ranges are the views' own, not a leak | **verified** (was 6 switches in rev 2) |
| 5 | Travel cancellation, rapid navigation, polar selections, repeated descent/ascent, resizing | `travelActive()` measured: a drag cancels `true → false`; a bare pointer down cancels and stays cancelled; a wheel cancels; `+`/`−` zoom cancels; a tap on empty sky cancels and does not restart; a tap **on a body** cancels and re-focuses that body (the intended behaviour, not a failed cancel). Six focuses in 240 ms leave the scene drawing. A resize during travel leaves the view rendering. Three descents at the north pole (`j = 0, 1, 2`) build the surface with the probe preserved (`(30,0)`, `(37,1)`, `(44,2)`). Repeated descent/ascent is the 50-cycle run above | **verified** |
| 6 | Close-up evidence from a populated ecosystem | Fixture `settled.s2w.txt` (year 45: 9 animal lineages, 10 plant species, 4 fungi, 3 settlements), descended at the tile carrying the most animal cover — cell `(7, 32)`, 6 lineages. The surface module reports **260 plants, 60 fungi, 14 animals**; the frame is `22` calls / `54 984` triangles, inside `48 / 135 000`. Capture: `renders/visual-003-m2-r3-preview/m2r3-living-closeup-1400.png` (conifers, gilled mushrooms, grazing quadrupeds, sea behind, a "new animal has appeared" story) | **verified**; this replaces the barren close-up figure as the nearest thing to the living-ecosystem case |
| 7 | Frame-time distributions beside draw calls and triangles, with hardware and browser | Environment: `Chrome/158.0.0.0` (cloud browser), `ANGLE (Apple, ANGLE Metal Renderer: Apple M5 Pro)`, 18 logical cores, 32 GB, viewport `320 × 900` @ dpr 2. `bench(3)` per view: system median `50.0` ms, p95 `66.7`, max `66.7` (57 frames / 3 s); globe median `116.7`, p95 `133.4`; living close-up median `250.0`, p95 `266.7` (12 frames / 3 s). With the 3D layer switched **off** the same page medians `66.6` ms — i.e. this harness's own frame cadence (and its 16.7 ms quantisation) is the binding limit, not the renderer | **recorded, not a performance claim** — see limitations |
| 8 | Applicable regression gates, pre-existing failures reported separately | Node: `t_orbit_cycle` 20, `t_presentation` 45, `t_vis3d` 36, `t_vis3d_surface` 54, `t_vis3d_surface_render` 10, `t_rendered_frame` 43, `t_loadorder` 5, `t_saves_model` 15, `t_determinism` 5 — **233 checks, 0 failures**, all exit 0. No reference hash was re-cut and no threshold moved. Page suites (`v_*`) and `audit-tools/self-test.js` need Chromium, which this environment does not have: `self-test.js` also has **8 pre-existing failures** on `perf-003-attribution` because that branch's production is not `2b21e91` — reported, not repaired, not re-baselined | **gates pass; browser gates not runnable here** |
| 9 | Updated desktop and mobile screenshots and this report | `renders/visual-003-m2-r3-preview/`: `m2r3-system-1400.png`, `m2r3-globe-1400.png`, `m2r3-living-closeup-1400.png`, `m2r3-system-400.png`, `m2r3-globe-400.png`, plus the 50-transition table `m2r3-transitions-50.json` | **delivered** |

### Measures, this build

| View | Draw calls | Triangles | Organisms reported | Inside 135 000 / 48 |
| --- | --- | --- | --- | --- |
| System (6 bodies + moons + rings) | 23 | 18 604 | — | yes |
| Globe | 4 | 29 120 | — | yes |
| Close-up, populated (`settled`, cell 7,32) | 22 | 54 984 | 260 plants, 60 fungi, 14 animals | yes |

### Known limitations

- **No tidally locked world exists in this system.** All six bodies are free, and only Ixlo has a loaded planet, so the
  browser could not be asked to draw a locked world without inventing one. The locked case is verified in
  `t_orbit_cycle` against the same shipped matrix the renderer uses; the matrix → quaternion → mesh wiring is verified in
  the browser on the free body (agreement `1.1e-16`), and it is one code path for both flags. That is strong, but it is
  **not** a picture of a locked world turning.
- Frame times above are the cloud browser's, at an emulated viewport, on a virtualised GPU. They are recorded because
  the directive asks for distributions beside the counts — not as device performance, and not as a regression verdict.
  The 2D baseline (`66.6` ms median with 3D off) is the reason: this harness cannot resolve sub-16.7 ms differences.
- The polar descents (`j = 0, 1, 2`) landed on unpopulated cells (`8 194` triangles): the polar evidence is that the
  surface builds and the probe survives, not that a polar ecosystem renders.
- Organism counts are the surface module's own honest report of what it placed (`surfaceInfo()`), not a per-instance
  triangle census; the triangles are for the whole frame.
- The five screenshots come from an emulated viewport set through CDP in the cloud browser, as in rev 2 — the real
  layout at those sizes, but not a second physical device.
- Still no allocator (`enforced: false`), no M3/M4 work, no reference-hash change, no canonical merge, no M1 acceptance.

## 9. Revision 4 — M2 acceptance items A1–A4

Revision 4 does not add visual scope. It answers the two evidence questions R3 left open, closes the three verification
gaps R3 recorded as limitations, and fixes two narrow-screen defects that the new measurements exposed.

### 9.1 What changed in the code

| File | Change | Why |
| --- | --- | --- |
| `frame.js` | `placeCrumbs` measures the whole visible top stack (clock row, banners marked `.in`, advice with text), coalesced to one measurement per frame | At 400 px the crumb sat under `.fr-banners` (234–274) and `.fr-advice` (238–282); R3 had no advice visible during its measurement, so it missed them. The crumb now lands at 288 and is the topmost element at its own centre |
| `vis3d-loader.js` | A double tap descends to the cell the **first** tap chose | Requiring both taps to hit the same cell made the gesture fail on a turning globe — the exact phone case it exists for |
| `presentation.js` | `setOrbitSeconds(v)` test seam | Lets a page test sweep one full orbit of the *display* clock without waiting 60 s. It moves no simulation time and writes no save field |
| `tests/t_identity_roundtrip.js` | new | A1 |
| `tests/v_locked_orbit.js` | new | A2 |
| `tests/t_lifecycle_populated.js` | new | A3 |

### 9.2 A1 — the save/load evidence discrepancy

The R3 record contained `sameAfterLoad: false` beside `identityStable: true`. They were answers to different questions, and
one was asked at the wrong moment:

| Field | Intended meaning | What actually happened |
| --- | --- | --- |
| `before` / `after` | the world before and after a save/load | `before` was taken at **year 14, before 160 simulation steps**; `after` at **year 17, after them**. The comparison spanned three years of legitimate advancement |
| `sameAfterLoad` | "the save lost nothing" | computed as `before.hash === after.hash`, so `false` — a vintage mismatch, not a defect |
| `globeOrientation` | the globe's orientation at measurement time | read while the renderer had no globe to report (the hook answers only in globe/system view), so `null`. It carried no information and never indicated a rendering failure |

The comparison that answers "did the save lose anything" is the advanced state **immediately before serialization** against
the restored state **immediately after**, with no step between. `tests/t_identity_roundtrip.js` does exactly that and keeps
three layers apart:

| Layer | What it is | Measured |
| --- | --- | --- |
| Simulation state | `Saves.hash(snapshot())` | advanced `ef47073b2a593433` → restored `ef47073b2a593433` (**identical**), 3 471 287-byte snapshot |
| Geography | seeded relief + seed + grid size | `3274374981` before advancement, after it, and after the load; biome map `2807787643` identical across the load |
| Presentation | clock, rotation, texture key | never in the save; 12.5 s of presentation time leaves the simulation hash unchanged; the texture key follows the year (`…:14:…` → `…:18:…`) but not the reload |

The R3 mistake is reproduced as a regression: the pre-advance hash `a071a366f4145857` **must not** equal the restored
`ef47073b2a593433`, so a later run cannot "fix" the evidence by comparing two vintages. Forty further steps from the
original and the restored world reach the same state (`d3607590337bda63`).

### 9.3 A2 — a tidally locked world, rendered

`tests/v_locked_orbit.js` sets the supported record field `planet.p.locked` on the current body (Ixlo), pauses the
simulation so the sweep is presentation only, and asks the renderer itself — `__vis3d.orientation()`, the drawn mesh's
world quaternion and the light the shader receives — once per phase of a complete orbit. The record is restored at the
end and nothing is saved. No generation rule was touched.

| Check | Result |
| --- | --- |
| Orbit swept | `6.283185307179593` rad (exactly one displayed orbit) |
| Sub-stellar longitude spread, locked | `2.69e-14` rad |
| Sub-stellar latitude spread, locked | `1.15e-14` rad |
| Mesh orientation travelled across the cycle | `3.141592653589783` rad (a half turn over half the orbit — it turns, it is not a still image) |
| Pole obliquity spread | `0` |
| Drawn sub-stellar point · light direction | min `0.9999999999999997` |
| Free control, same body, one flag apart | longitude travelled `6.367` rad, `locked` reported false |

Two traps had to be handled to make this a real measurement: a quaternion and its negation are the **same** rotation (so
distances are `2·acos|dot|`, never signed differences), and the simulation clock keeps running during a long sweep (so the
test pauses the world and asserts the orbit angle it actually covered, rather than assuming sample 48 is half an orbit).

### 9.4 A3 — populated lifecycle

Fifty descents into three populated tiles of `settled.s2w.txt` (year 45), across all three tiers, vary tile and tier
independently.

| Measure | Node (`t_lifecycle_populated`) | Browser (12 descents, 3 cells) |
| --- | --- | --- |
| Tiles | `(9,27)`, `(8,28)`, `(7,30)` — 8 plant / 3 fungus / 4 animal lineages each | cells `6210`, `3897`, `4040` |
| Draw calls | max `21` | `21`–`23` |
| Triangles | max `54 906` (inside `135 000`) | `41 767`–`46 077` |
| Geometries | `26` (`24` on the low tier), constant per tile and tier, never climbing | `30`–`31`, never climbing |
| Textures | not visible to a Node process | `2`, unchanged across every descent |
| Life placed | plants or fungi on 50/50 descents | 260/60, 142/31, 160/44 plants/fungi; 11–15 animals |
| Determinism | same tile + tier builds the identical scene every visit | — |
| Tier discipline | low `11 758` < high `39 716` triangles, same tile | — |
| Heap | heap 14.9 → 27.9 MB, RSS 108.7 → 132.4 MB over the run | — |

Stable counters are not claimed as proof that no GPU resource leaks: the Node heap is not GPU memory, no forced GC was
available, and `renderer.info().textures` is a count, not a profile. What is established is that the surface module
creates the same bounded set of geometries per tile and tier across fifty visits, and that the browser's texture count
did not grow across twelve real descents.

### 9.5 A4 — mobile presentation

| Width | Crumb top | Crumb on top at its centre | Horizontal overflow | Frame |
| --- | --- | --- | --- | --- |
| 320 × 850 @ dpr 2 | 288 | yes | 0 | 23 calls / 45 573 tris, 260 plants, 60 fungi, 13 animals |
| 400 × 850 @ dpr 2 | 288 | yes | 0 | identical scene |
| 1400 × 850 @ dpr 2 | 170 | yes | 0 | identical scene |

Captures: `renders/visual-003-m2-r4-preview/m2r4-close-320.png`, `-400.png`, `-1400.png`, `m2r4-touch-close-400.png`, and
`m2r4-crumb-overlap-before-400.png` (the defect, before the fix).

Touch, with `maxTouchPoints = 5` under CDP touch emulation: a single tap on the globe moved the probe from cell `(18,43)` to
`(11,21)`; a double tap descended to the first tap's cell (close view, 3D active); a touch on empty sky cancelled a camera
travel (`travelActive()` true → false); the zoom buttons, Pause and the 3D toggle are on screen and reachable at both
widths. **This is emulated input on an emulated viewport in the cloud browser, not a physical device.**

### 9.6 Gates

Node: `t_identity_roundtrip` 14, `t_lifecycle_populated` 10, `t_orbit_cycle` 20, `t_presentation` 45, `t_vis3d` 36,
`t_vis3d_surface` 54, `t_vis3d_surface_render` 10, `t_rendered_frame` 43, `t_loadorder` 5, `t_saves_model` 15,
`t_determinism` 5 — **257 checks, 0 failures**, all exit 0. `t_loadorder` needs `acorn`; it was missing from the restored
workspace and was reinstalled (`acorn@8`, `--no-save`) rather than skipped. No reference hash was re-cut and no threshold
moved.

The page suites (`v_*`, including the new `v_locked_orbit`) cannot run under `tests/serve.js` here — it needs a local
Playwright with Chromium, which this host cannot launch. `v_locked_orbit`'s 19 checks were therefore executed against the
cloud browser directly (the committed test file, run with its real `page` API): 19 passed, 0 failed.

### 9.7 Still not done, and not claimed

- **One physical-device check would still be worth doing.** Everything mobile above is CDP emulation.
- The `+`/`−` zoom-button path did **not** reach the ground in the emulated run, while the double-tap and wheel paths did.
  It is recorded as a finding rather than repaired in this revision.
- No tidally locked world exists in the canonical system, so the renderer test builds one by flipping a supported record
  field on a real body. That is a fixture, and it is labelled as one.
- Banners and advice are measured only when visible; a banner that is fading out (no `.in`) does not push the crumb.
- Still no allocator (`enforced: false`), no M3/M4 work, no reference-hash change, no canonical merge, no M1 acceptance.
