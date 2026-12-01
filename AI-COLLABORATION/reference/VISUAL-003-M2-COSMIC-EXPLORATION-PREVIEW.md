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
