# VISUAL-005 M4 — planetary immersion

Branch `visual-005-m4-planetary-immersion`, descended directly from the improved M3 revision `f20f36f`
(`visual-004-m3-living-worlds`). Nothing in this revision is merged; `main` remains at `be6c610`.

This document reports what was changed, what was measured, what was not executed, and which parts of the look are
*disclosed presentation choices* rather than simulation.

## 1. What this revision changes

### 1.1 The planet's own look

`presentation.js` gains `planetLook(p, stats)`: one derivation, from the recorded pressure, mean temperature, ocean,
ice and cloud cover, of

| Term | Derived from | What the player sees |
| --- | --- | --- |
| `rim`, `night`, `glow` | pressure (thickness), temperature (warmth) | the atmosphere's colour and how strongly it rings the limb |
| `sunrise`, `sunriseStrength` | thickness and warmth | a warm band where the star grazes the horizon, thickest on warm, heavy worlds |
| `clouds[2]` | cloud cover, ocean | two decks: a low, thick, slow one and a high, thin, fast one |
| `sea`, `oceanGlint` | mean temperature, ocean | the sea's colour, and how much the sea — not the land — catches the star |
| `iceCap` | ice cover | the polar reading the atmosphere already carried |

The globe renders that: the cloud shell is now two shells with a **lit** material (`MeshStandardMaterial`), so the night
side of the weather is dark instead of glowing; their drift rates differ; and the atmosphere shader gains the sunrise
band as a terminator-localised warm term. The ocean's specular response comes from a roughness map built from the
elevation grid — a texture, not a draw call — so recorded water glints and recorded land stays matte.

### 1.2 The solar system

- Each body orbits in its own slightly tilted plane, and its orbit line is drawn in that plane.
- Every body carries a soft halo in its own colour, so a world reads as a disc with air beside a star that is a point of
  light.
- The selection ring breathes instead of sitting still.

### 1.3 The surface

- The plants shade the ground under them: a factor computed from the same placements the instances use and baked into
  the terrain's vertex colours. This adds no draw call and no shadow map.
- The sky and the star warm together as the star approaches the horizon (a sunrise/sunset tint on the background and on
  the directional light), so dawn and dusk are not the same noon colour dimmed.

### 1.4 The interface

- The activity chip ("PLANETARY SHAPING", "SYSTEM EXPLORATION", …) is now a caption inside the status card. As a direct
  child of the top grid it had claimed an implicit row of its own, which made the top stack taller than the clock and
  pushed the breadcrumb and advice down over the world. This is the single largest screen-space saving in this revision:
  the desktop top stack is measured at 107 px.
- On phones the banner now stops short of the camera column instead of running underneath the 3D toggle and the zoom
  buttons, which used to clip its own "Why?" control. Measured at 320 px: banner 8–256, camera column 272–312, a 16 px
  gap; at 400 px: banner 8–336, camera column 352–392.
- The advice card is hidden below 900 px. It shared the banner's row and was drawn underneath it — unreadable, and a
  panel over the world for nothing. The banner is the transient message there, and the standing "Next" hint is also in
  the goal card above it, so nothing is lost.
- The observation chip's close control is 36 px, not 32.
- Horizontal overflow is 0 at 320, 400 and 1400.

## 2. Disclosed presentation scaling

These are presentation values. They are not simulation state, they are not written to a save, and they are not claimed
to model the physics.

| Value | What it is | Bound |
| --- | --- | --- |
| Orbit tilt | `orbitInclination(body, index)` = a stable per-index angle | `|tilt| ≤ 0.12 rad` (±6.9°); a recorded `body.inc`, if one is ever supplied, is honoured inside the same bound |
| Cloud drift | radians a second, per deck | 0.009–0.026 rad/s; a full turn takes minutes, not a day |
| Sunrise band | a Gaussian about the terminator | width 0.26 in `dot(surface, star)`, strength 0.3–0.85 |
| Ocean glint | roughness multiplier from the elevation grid | sea 0.14, land 0.95 of the material roughness |
| Canopy shade | vertex-colour darkening under recorded plant stands | at most 0.3 of the base colour |
| Body halo | an additive sprite, screen-facing | 4.8 × the body's radius |

**The rendering budget is a measured comparison, not an enforced limit.** `window.__vis3d.info().budget` reports
`within: true` and `enforced: false`; the ceilings are unchanged (`high` 48 calls / 135 000 triangles, `low` 40 / 88 000)
and no term above spends budget by construction. Nothing here counts as a promise that a slower device will hold a
frame rate.

## 3. Measurements

Cloud browser, Chromium, WebGL, `deviceScaleFactor` 2, fixture `settled.s2w.txt`, planet Ixlo, year 45. The numbers are
what the renderer reported for that frame; this is software rendering on a VM, not a discrete GPU.

| Scene | 320×700 | 400×860 | 1400×900 |
| --- | --- | --- | --- |
| Globe | 6 calls / 34 160 tris | 6 / 34 160 | 6 / 34 160 |
| Solar system | 29 calls / 18 616 tris | 29 / 18 616 | 29 / 18 616 |
| Surface | 18 calls / 51 739 tris | 18 / 55 442 | 18 / 54 188 |

The close-up dives into whichever tile the renderer judges alive, so its stand — and therefore its triangle count —
differs between reloads: 51 739–55 442 at phone widths. The globe (34 160 triangles) and the system (18 616) are the same
at every size. All three views report `within: true` against the unchanged ceiling; the system's 29 calls include the
orbit lines, the halos and the star.

## 4. Captures

`AI-COLLABORATION/renders/visual-005-m4-preview/` (device pixels, 2× density):

| File | Scene |
| --- | --- |
| `m4-globe-1400.png`, `-400.png`, `-320.png` | planetary lighting: atmosphere, terminator, two cloud decks, sea glint |
| `m4-system-1400.png`, `-400.png`, `-320.png` | solar-system navigation: tilted orbit planes, halos, selection ring |
| `m4-surface-1400.png`, `-400.png`, `-320.png` | surface immersion: canopy-shaded ground, sky, water |
| `m4-evidence.json` | the measured numbers and the unexecuted list |

## 5. Tests

`tests/t_m4_immersion.js`, registered in both model lists of `tests/run.js`, 14 checks / 0 failures:

- the look is derived from the record: thick air raises glow and the sunrise band; a hot world's band is redder than a
  frozen one's; water raises the sea's blue and its glint; recorded cloud cover thickens both decks;
- the two decks keep their order (higher is thinner, faster, further out) and every deck drifts and is visible;
- the same record yields the same look; a missing or absurd record still yields finite colours, bounded strengths and
  clouds inside `[0, 1]`;
- orbit tilt is deterministic, bounded, distinct for adjacent bodies, honours a recorded `inc` inside the bound;
- the ceilings are the M3 values and an unmeasured frame is still not compliant.

Regression tests rerun on this branch, all green: `t_m4_immersion` 14/0, `t_presentation` 45/0, `t_m3_visuals` 29/0,
`t_m3r2_biology` 52/0, `t_rendered_frame` 43/0, `t_vis3d` 36/0, `t_vis3d_surface` 54/0, `t_vis3d_surface_render` 10/0.

## 6. Known defects

1. **The globe's surface is soft when the globe fills a desktop window.** The texture is generated from the recorded
   map, so its detail is the recorded map's detail. No fake fractal detail was added to hide it; this is a limitation of
   the source data, visible in `m4-globe-1400.png`.
2. **The atmosphere's sunrise band is subtle from the default globe angle.** It is localised at the terminator, and the
   camera may be looking at the day side; it is visible on the limb facing the star, not across the disc.
3. **The close-up's plant silhouettes are inherited from M3 R2.** This revision shades the ground under them and warms
   the light; it does not restructure the vegetation, which is outside M4's contract.
4. **The advice card is hidden below 900 px, by choice.** It shared a row with the banner and lost that contest; hiding
   it is the smallest honest fix. A future revision that wants it on a phone must give it a row of its own.
5. **Frame rate was not measured.** `window.__vis3d.bench` exists, but a software-rendered VM frame interval would say
   nothing about a player's device.

## 7. Unexecuted gates

- **Page-level browser suites** (`tests/run.js` page lane) — unexecuted on this host: Chromium cannot start here. The
  cloud-browser checks above are manual driving, not those suites.
- **Full model suite on this branch** — run on this branch: `ALL GREEN: 45 of 45 tests, 777 checks passed, 0 failed`.
  That is the model lane (simulation, saves, presentation, and the M3/M4 visual-node checks), not the page lane below.
- **Physical device verification** — unexecuted. No phone, no tablet, no discrete GPU.
- **Performance on target hardware** — unexecuted. No frame-rate claim is made.

## 8. What did not change

No simulation code, save format, reference hash, acceptance threshold or rendering ceiling was modified. The only
files touched are presentation: `presentation.js`, `vis3d.js`, `vis3d-surface.js`, `frame.js`, `frame.css`, the new test
and this document.
