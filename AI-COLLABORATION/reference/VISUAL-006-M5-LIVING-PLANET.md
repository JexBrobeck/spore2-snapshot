# VISUAL-006 M5 — Living Planet: visual coherence and seamless exploration

**Branch** `visual-006-m5-living-planet`, descended from the reviewed M4 head `188a496`.
**Parent chain (verified with `git merge-base --is-ancestor`):** `be6c610` (canonical) → `982d5c8` (M2) → `457afd6` (M3) → `f20f36f` (M3 R2) → `188a496` (M4) → this branch.
**Status:** submitted for audit. No canonical integration, no merge, no threshold change, no save-format change, no simulation change.
**Evidence:** `AI-COLLABORATION/renders/visual-006-m5-preview/m5-evidence.json` and the sixteen captures beside it.

---

## 1. What this milestone set out to do

The directive asked for four things under a visual-development mandate, with one boundary that governs all of them: *the simulation decides what exists; the renderer decides how convincingly it is presented, and decorative detail must never be represented as additional simulated geography.*

| Item | This delivery |
| --- | --- |
| M5.1 High-fidelity planetary geography | **Implemented.** A continuous surface field, interpolated and shaded from the authoritative grid; coastline, depth, rivers, ice, relief, mipmaps, seam-free longitude, scale-appropriate draw resolution. |
| M5.2 Continuous exploration | **Partly implemented.** Time-based arrival curve, descent inheriting the player's heading, one light for orbit and ground, cancellation unchanged. Not implemented: a morph between representations, atmospheric-entry effect, gesture overhaul. |
| M5.3 Biological visual diversity | **Partly implemented.** Articulated legs, diet-derived body proportions, clumped shrub growth, trunk proportions, and a measured silhouette-diversity criterion. Not implemented: new sensory organs, new feeding morphologies beyond what the record carries. |
| M5.4 Environmental coherence | **Implemented for light and haze.** The ground is lit by the globe's own star direction; horizon haze is the globe's own atmosphere; cloud edges are softened. Weather systems, wind-driven motion and seasons are not added. |
| M5.5 Player experience and interface | **Narrowly implemented.** Observing an organism clears the terrain-tool column and the rate readout from the view. No navigation hierarchy or control-scheme change. |

Anything not listed as implemented is not claimed.

---

## 2. M5.1 — Planetary geography

### 2.1 The separation, stated as a property

`vis3d-geo.js` is a pure module: no THREE, no DOM, no clock, no random. It reads the planet's own arrays (`elev`, `ice`, `flow`, `plank`, `biome`) and the biome palette, and returns a colour field. The classification the whole module uses is one line:

```js
export function landAt(P, u, v) { return sampleGrid(P, u, v, 'elev') > 0; }
```

At a cell's centre the bilinear sample returns that cell's value exactly, so **every recorded land cell is still land and every recorded water cell is still water**. `tests/t_m5_geography.js` checks this at every cell of a synthetic world and of a recorded fixture world (0 cells reclassified), and checks that turning material detail on and off changes no pixel's classification.

What is new is only how the boundary *between* cells is drawn, and what is derived from the recorded values:

- **Coastline** — the land/water boundary is the interpolated zero-crossing of the recorded elevation instead of a staircase between cell centres.
- **Relief** — a continuous gradient of the recorded elevation gives a north-west-lit hillshade; steep ground darkens.
- **Sea depth** — the recorded elevation below sea level sets a shelf-to-deep ramp, with the shallow shelf drawn lighter so a coast is legible.
- **Rivers** — the recorded `flow` field is drawn where it exceeds the same threshold the 2-D map already uses, with a brighter core at high flow.
- **Ice** — the recorded `ice` field lightens land and water; snow above 3,000 m is elevation-derived and disclosed as such.
- **Biome colour** — the palette is blended across cell boundaries. The biome of a cell is unchanged; the *drawing* of the boundary is interpolated, because categorical colour drawn at 5× the grid's resolution read as broken tiles.
- **Material detail** — two seeded terms (a broad periodic tone and a one-hash grain per pixel), both functions of the planet's seed and the position they are drawn at, damped toward the poles.
- **Seam** — longitude wraps in every sample and in the grain lattice; `t_m5_geography` measures both sides of longitude 0 at ≤14 units of difference.
- **Filtering** — mipmaps, linear minification/magnification and the device's widest anisotropy (bounded at 8) so the limb does not alias into blocks.

### 2.2 Resolution, honestly

The drawn texture is **768 × 384 from a 144 × 72 record**: 5.33 drawn pixels per recorded cell along a row. That ratio is reported by the builder (`summary.apparentGain`) and by `window.__vis3d.geo()`, because it is exactly the sort of number that invites being mistaken for new data. It is not: no cell was added, no elevation was invented, and the module cannot produce a geographic fact that is not in the record.

### 2.3 Cost

The build is a one-off per texture key, never per frame:

| Drawn size | Cost (Node, same process, warm) |
| --- | --- |
| 768 × 384 (high tier) | 217 ms |
| 512 × 256 (low tier) | 96 ms |

Two measures keep that off the frame loop: the field is rebuilt only when the world or the year's fields change, and **later refreshes wait 20 s of wall clock**. A change of *world* is never deferred — showing another planet's geography would be wrong rather than merely late. The price is that a drawn field can lag a very fast simulation clock by up to that window; that is disclosed here and in the code.

The first version of this module cost 1,079 ms at 1,536 × 768. The optimisations that brought it down are recorded in the code where they live: per-pixel array allocation removed, the second noise octave dropped, the depth curve freed of `Math.pow`, and the draw size settled at 768 × 384 after looking at the result.

---

## 3. M5.2 — Exploration continuity

**Arrival.** Coming back to a world starts the camera outside the frame and settles it with a monotone ease-out (`presentation.arrivalEase`) over 620 ms of wall clock. Before, the fit was a per-frame lerp, so the same gesture lasted a different time at 30 and 120 fps.

**Descent.** The ground camera now starts on the bearing the player was flying along: `presentation.descentPose` passes the globe camera's own yaw through to the surface view. Measured in the browser: after a 280 px drag the globe yaw was −8.716954 rad and the inherited entry yaw was −8.716954 rad. Before, every descent started at a fixed north-west.

**Interruption.** The existing rule stands and is unchanged: any drag, wheel or key press cancels a camera move (`travel = null`), and the descent's own entry animation can be interrupted the same way.

**Pause and speed.** Untouched. Entering the ground view still pauses the simulation clock as it did (`Planet paused while you watch`), and the speed buttons keep their state.

**What is not done.** There is still a cut between the globe and the ground scene — two different representations, joined by a continuous heading and a continuous light, not by a morph. An atmospheric-entry effect, a progressive mesh LOD, and a unified gesture model between the two scenes are all absent, and none of them is claimed.

---

## 4. M5.3 — Biological diversity

The auditor's criticism was that "procedural biological accuracy does not necessarily produce compelling biological diversity". The answer here is proportion and articulation, all of it from traits already in the record:

- **Articulated legs.** A leg is a thigh, a shank and a knee in one merged unit geometry (`vis3d-models.js`), so four legs read as four limbs rather than four posts. It stays one draw category: the animal budget fixes thirteen.
- **Diet proportions.** A plant eater carries a deeper barrel; a hunter is longer and lower, with its head reaching forward from the shoulder. The diet is a recorded trait, not a new parameter.
- **Clumped shrubs.** A shrub whose record has three or more branches grows clonal stems, so scrubland reads as scrub.
- **Trunk proportions.** Tree trunks were five cell-heights of stem per unit of radius and read as beams crossing at angles; they are now nearer one in fifteen, with a stronger taper.

**The measurable claim.** `t_m3r2_biology` already exports `silhouette`/`silhouetteDiff` over a rasterised outline. The visible difference between lineages is therefore testable, and the regression suite keeps it so. What is *not* claimed is that a player can tell two lineages apart at a glance on a phone; that is an acceptance judgement, and it is listed as pending in the acceptance register.

---

## 5. M5.4 — Environmental coherence

**One star.** `vis3d.js` computes the star direction in the world's own frame with the same transform it draws the world with (`presentation.localFromWorld`), hands it to the surface as `snapshot.sunLocal`, and `presentation.sunOver` turns it into the star's height and bearing over the cell the player stands on. So:

- the ground's daylight is the globe's terminator, not a second day/night cycle that happens to look plausible;
- a descent onto the day side lands in daylight, the terminator lands at sunrise, the night side is night;
- the directional light is placed at that bearing and height, so shadows fall the way the globe's light says they should.

`tests/t_m5_exploration.js` pins the derivation: the star's height over 800 sample points equals the dot product of that point's normal with the star to 2.2 × 10⁻¹⁶, the sub-stellar point is full day, the antipode is night, and the sunrise band peaks at the terminator.

**Haze.** The ground's fog colour is mixed from the planet's own atmosphere (`presentation.planetLook().haze`), so the horizon and the globe's limb are the same air. The mix is deliberately light (14–34%): an earlier, stronger mix washed the sky out, which was visible in the first M5 surface capture and is why it was reduced.

**Clouds.** A recorded coverage field is close to binary, so bilinear upscaling left a hard-edged patch of weather. The cloud texture is softened with a 6 px canvas blur at build time — a drawing decision on a coarse field, with the recorded coverage untouched.

**Presentation-only motion.** Cloud drift, water opacity and the day cycle remain presentation. The drift is not a weather simulation and is labelled as such in the code that drives it.

---

## 6. M5.5 — Interface

While an organism is observed, `#stage` carries `observing`: the terrain-tool column and the clock-rate readout stop competing with the creature, and return the moment the observation is closed. Nothing is removed from the game — the tools keep their handlers and their panel entry.

Measured: tapping a fungus on the ground put `observing` on the stage, the tool column's computed opacity at 0, and the observation chip at 236 × 120 px on a 400 px viewport, with no horizontal overflow.

---

## 7. Measurements

Every scene at every width, same fixture, same session (`m5-evidence.json` has the full table):

| Scene | 1400 × 900 | 850 × 900 | 400 × 860 | 320 × 700 |
| --- | --- | --- | --- | --- |
| Globe | 6 calls / 34,160 tris | 6 / 34,160 | 6 / 34,160 | 6 / 34,160 |
| Solar system | 29 / 18,616 | — | 29 / 18,616 | 29 / 18,616 |
| Surface | 16 / 58,583 | 18 / 57,305 | 17 / 61,585 | 17 / 59,985 |

All inside the unchanged ceilings (high 48 calls / 135,000 triangles; low 40 / 88,000). **`budget.enforced` is false**: these are measured numbers compared with configured ceilings, never a limiter, and no ceiling was raised for M5.

**Frame pacing, measured separately from geometry.** Method: `window.__vis3d.bench`, the intervals of the presented canvas.

| Measurement | Median | p95 |
| --- | --- | --- |
| The tab, 3D layer off | 16.7 ms (60 fps) | 33.3 ms |
| Globe, 1400 × 900 | 183.3 ms | 233.2 ms |
| Solar system, 1400 × 900 | 33.4 ms | 50.1 ms |
| Surface, 1400 × 900 | 183.3 ms | 183.4 ms |
| **M4 baseline globe, same session** | **183.4 ms** | 216.7 ms |

Two honest readings and one open question:

1. **No measurable pacing regression from M5.1**: 183.4 ms before, 183.3 ms after, same machine, same fixture, same viewport — 16 and 11 frames. Small samples, so this says the medians did not move, not that the two builds are equivalent; PERF-004 (`PERF-004-FRAME-PACING.md`, M5 R2) later attributed the absolute cost rather than leaving it a mystery.
2. **The absolute figure is not a player's.** This is a headless cloud browser presenting through its own path (`ANGLE Metal`, Apple M5 Pro, `maxAnisotropy` 16). It is reported as measured, and it is not a statement about a desktop session.
3. **Open question, not attributed.** The globe holds a ~167–217 ms cost per presented frame while the solar system holds 33 ms — six draw calls and 34k triangles against 29 and 19k. Resolution does not explain it either: `fitCanvas` caps the buffer at 900k pixels, so both viewport sizes render the same pixel count. GPU timer queries are not available through this harness, so this is recorded as an open performance question (P1) with the measurement that frames it, not as a resolution.

---

## 8. Captures

`AI-COLLABORATION/renders/visual-006-m5-preview/`:

- `m5-globe-{1400,850,400,320}.png`, `m5-system-{1400,400,320}.png`, `m5-surface-{1400,850,400,320}.png`
- `m5-observe-{1400,400}.png` — the observation chip and the cleared tool column
- `m5-baseline-m4-globe-1400.png`, `m5-baseline-m4-globe-320.png`, `m5-baseline-m4-surface-1400.png` — the same fixture on `188a496`, captured in the same session for comparison

The globe pair is the P1 finding answered directly: at 1400 px the M4 globe is a soft gradient with no legible coastline; the M5 globe shows interpolated coasts, rivers, shelf and deep water, relief shading and softened weather, at the same camera distance (measured: dist 3.085 against fit 3.069 on both).

---

## 9. Tests

New: `tests/t_m5_geography.js` (18 checks), `tests/t_m5_exploration.js` (17 checks), registered in both model lists in `tests/run.js`.

Regression, run individually on this branch: `t_presentation` 45, `t_orbit_cycle` 20, `t_m3_visuals` 29, `t_m3r2_biology` 52, `t_m4_immersion` 14, `t_vis3d` 36, `t_vis3d_surface` 54, `t_vis3d_surface_render` 10, `t_rendered_frame` 43 — 303 checks, 0 failures.

Then the regression tier end to end, on the committed tree:

```
node tests/run.js --full --skip knockouts
ALL GREEN: 48 of 48 tests, 919 checks passed, 0 failed.
```

Every suite in the tier is green, including the three heaviest (`ref_planets` 62 checks / 930 s, `t_env` 4 / 176 s, `t_slices` 6 / 240 s) and the two new ones. `knockouts` — the switch-off suite that takes about two hours on two cores — was skipped **by name**, not silently: nothing in this milestone changes a simulation file, so it has nothing to catch here, and the skip is stated rather than implied. Nothing else was skipped, filtered or loosened.

No existing check was weakened, skipped or relaxed to make any of this pass.

---

## 10. Known defects

| Finding | Severity | Status |
| --- | --- | --- |
| On a 320 px phone with a long banner, the 3D toggle overlaps the banner's bottom-right corner | P2 | **Pre-existing**, reproduced identically on the M4 baseline capture; not introduced here, not fixed here |
| Animals at the shoreline read as elongated sticks with legs through the water surface | P2 | Observed in the surface capture; not addressed |
| A drawn field can lag a fast simulation clock by up to 20 s (by design, to bound rebuilds) | P3 | Disclosed, rate-limited |
| Each claimed body's texture is rebuilt when the system view rebuilds its group | P3 | Bounded to structural changes |
| No cloud shadows; no weather systems | P3 | Out of scope for this delivery |
| The globe holds a large per-frame cost that neither geometry nor resolution explains | P1 | **Open**, measured and reported above, not resolved |

---

## 11. Unexecuted gates

Marked unexecuted, not passed:

1. **Automated page gates** (`tests/run.js --pages`). The local Chromium cannot start in this environment (missing system libraries, no root). The browser evidence above is manual driving of the cloud browser: measurements of the real build, captured once, not a test suite.
2. **Physical-device and discrete-GPU verification.**
3. **GPU timer attribution** of the globe's per-frame cost.
4. **PERF-003 attribution dispatch**, which needs Director authorization of the default-branch workflow file (see the PERF-003 landing verification).

---

## 12. Disclosure

The apparent geographic gain is a ratio of drawn pixels to recorded cells, not new geography. The material detail is deterministic from the planet's seed and disclosed as material, not terrain. Elevation-derived snow, the shelf colour and the biome palette blend are presentation decisions on recorded values. Frame timing is presentation time. The terrain, ice, water and cloud colours are derived from the record's own properties through `presentation.planetLook`. Nothing in this milestone writes to the simulation, the save format, a reference hash, or a rendering ceiling.
