# VISUAL-001 — V1 and V2 implemented

Baseline: `315cfb4` (spec `c065332`). This document reports the implementation of V1 and V2 only, under the independent
audit's authorization. V3–V7 were not started. Page-level gates were **not run**; §10 says why and does not dress the
gap as a pass.

## 1. What is in the commit

| File | Status | What it is |
|---|---|---|
| `vis3d-core.js` | new, 76 lines | Pure maths: grid↔sphere, orbit/moon angles, buffer budget, fallback decision. No DOM, no WebGL, no simulation. |
| `vis3d.js` | new, ES module | The Three.js layer: planet, atmosphere, clouds, night points, system, moons, picking, selection, focus. |
| `vis3d-loader.js` | new, classic script | Capability probe, lazy `import()`, 2D/3D layering, frame loop, pointer gestures, the 3D button. |
| `vendor/three/three.module.min.js` | new, vendored | Three.js r160, unmodified. |
| `vendor/three/LICENSE` | new, vendored | The MIT licence that ships with that build. |
| `index.html` | edited | The malformed duplicate document opening repaired; `#map3d` canvas, `3D` button, three CSS rules, two script tags. |
| `closeview.js` | edited, 1 line | `drawView()` returns early for globe/system while the 3D layer owns them. |
| `input.js` | edited, 1 clause | `setView()` tells the loader the view changed. |
| `tests/t_vis3d.js` | new | 15 model checks of the pure maths. |
| `tests/v_3d.js` | new, **not run** | Page test for the browser gates. |
| `tests/run.js` | edited | Registers `t_vis3d` (quick + full) and `v_3d` (full pages, phone and desktop). |

No simulation file was touched: `sim.js`, `saves.js`, `SAVE_VERSION`, RNG, clock budgets and save structure are
byte-identical to the baseline.

## 2. Vendored Three.js

- Version **r160** (`const t="160"` inside the file), MIT, `Copyright 2010-2023 Three.js Authors`.
- `three.module.min.js` — **670,681 bytes**, SHA-256 `3e690ac7d180b0aadf0891bea39eec643e29e2d3e75c99b18689518665f69ba6`.
- `LICENSE` — **1,081 bytes**, unchanged from the release.
- Fetched once from `unpkg.com/three@0.160.0`, now served from this repository. **No runtime CDN request**; the page
  works offline.
- Kept as `.js`, not `.mjs`, because `tests/serve.js` sends only `.html/.js/.css` as their real types and everything
  else as `application/octet-stream` — a `.mjs` import would be refused by the browser as a wrong MIME type.

## 3. The mandatory architecture correction

The audit was right: `game.js:56` (`const cv = $('map'), ctx = cv.getContext('2d')`) takes the map's 2D context as the
game starts, so a WebGL probe on that canvas would either fail or destroy the fallback.

What the implementation does instead:

1. **Two canvases.** `#map` keeps its 2D context for the life of the page. `#map3d` is a separate canvas, layered over
   it inside the same `.mapwrap`, created by `index.html` and never given a 2D context.
2. **The probe never touches either live canvas.** `vis3d-loader.js` asks a *throwaway* detached canvas whether WebGL2 or
   WebGL exists (`probe()`). This is deliberately stricter than the audit's wording: probing `#map3d` and then handing
   it to Three.js would repeat the same mistake one canvas over, because a canvas cannot switch context type either.
   Three.js then creates the **one** context that `#map3d` will ever have.
3. **Clean switching.** `body.using3d` shows `#map3d` and hides `#map` with `visibility`, not `display`, so layout and
   the 2D canvas's drawing buffer survive. `closeview.js` early-returns from `drawView()` only while the 3D layer owns
   globe/system, so the 2D map is not rebuilt behind a hidden canvas.
4. **The 2D renderer remains whole.** Nothing is transferred, replaced or re-contexted. Switching 3D off calls the
   ordinary `draw()` and the flat map is immediately live again — `tests/v_3d.js` checks exactly this by counting lit
   pixels before and after.
5. **Failure paths.** No WebGL → `decide3D()` returns `2d` and a notice is shown, no module is loaded. Module import or
   `create()` throws → the promise catch restores 2D. `webglcontextlost` → the loader falls back, tells the player, and
   offers a reload; the 2D map keeps working throughout.

## 4. The `index.html` repair

The file opened with a complete document that closed `</head><body>`, then started a second `<!DOCTYPE html><html
lang="en"><head>`. The repair removes the four stray lines and keeps everything the first fragment carried (its base
`<style>` and the nine `<link rel="preload">` hints), adding `lang="en"` to the single `<html>` that remains.

Exact change: deleted `</head><body>`, `<!DOCTYPE html>`, `<html lang="en">`, `<head>`; changed `<html>` to `<html
lang="en">`. Result: one doctype, one `<html>`, one `<head>`, one `<body>` — checked by `grep` counts. Nothing else in
the document changed, and `t_loadorder` still finds every script and the BOOT order unchanged.

## 5. Data mappings

- **Surface texture** — generated at runtime from `planet.biome/elev/ice/flow/cloud/plank` at 512, 1024 or 2048 wide by
  tier, nearest-sampled from the real 144×72 grid. Colour rules follow `closeview.js` (depth darkening, river tint at
  `flow > 6000`, ice mixing). The texture is regenerated only when `planet.year` changes.
- **Grid ↔ sphere** — `spherePointFromCell` uses cell centres so the round trip is exact; `pickSphere` intersects the
  unit sphere analytically. Picking in the page raycasts, converts the hit to the mesh's local space (undoing spin and
  axial tilt), then reuses the same cell conversion.
- **Orbits** — `orbitLayout` reproduces `sysPos`'s log-scale fractions (`0.11 + 0.36f`); `orbitAngle` is the same
  formula with `TAU` in place of the 2D view's truncated `6.283`. One flat plane (`y = 0`), no invented inclinations,
  per the audit.
- **Moons** — `moonAngle` is `render.js:47`'s formula verbatim; each moon is placed from its inherited position and its
  recorded `dist`.
- **Ownership and selection** — an amber torus on claimed bodies (the 2D ring's colour), a yellow torus around `sel`,
  and `focus(i)` aims a closer camera at the picked planet.
- **Transition** — a double tap on a body calls the existing `switchTo(i)` and `setView('globe')`: a **cut** to the
  planet, not an animated journey. The camera journey is V3 and was not started.

## 6. Ownership of time and state

The renderer never steps the simulation, never reads `planet.rand()`, and never owns the clock. The loader drives one
`requestAnimationFrame` loop and passes `dt` from `performance.now()`; the spin (one turn a minute) and cloud drift are
presentation-only. Orbit and moon positions are read from `system.t` every frame. Camera angles and spin are not saved
and not written into `planet` or `save`.

## 7. Verification actually run

`node tests/run.js --full --only t_loadorder,t_saves_model,t_determinism,t_shape,t_extinct_cause,t_vis3d`
— **6 of 6 suites, 133 checks, 0 failed, exit 0.**

| Suite | Checks | Result |
|---|---|---|
| `t_loadorder` | 5 | pass — every script exists, BOOT order unchanged, no duplicate or forward name use |
| `t_saves_model` | 15 | pass |
| `t_determinism` | 6 | pass |
| `t_shape` | 13 | pass |
| `t_extinct_cause` | 79 | pass |
| `t_vis3d` | 15 | pass |

`t_vis3d` content: 20/20 cells survive cell → sphere → ray → cell; a missing ray reports no cell (5/5); orbit angles
match `sysPos` within the `6.283 → TAU` bound, worst 0.0058°, 12/12; moon angles match exactly, 9/9; radii match the
log-scale fractions and rise outward; every orbit point is on the flat plane and keeps its radius; 20/20 texture
coordinates round-trip; a 1400×850@2 buffer lands at 900,102 px, a small box is untouched, DPR capped at 2; the fallback
decision is `webgl/webgl/2d/2d/2d`; the maths draws **zero** random numbers and repeated calls are bit-identical.

Syntax: `node --check` on `vis3d-core.js`, `vis3d-loader.js`, `tests/t_vis3d.js`, `tests/v_3d.js`; `vis3d.js` parsed as
an ES module through a Three-stub transform (the real import was separately confirmed to load). `index.html` remains a
single well-formed document by tag counts.

## 8. Determinism, stated precisely

What is **proven**: the 3D maths consumes no RNG and is a pure function of its inputs (test above); no simulation or
save file was edited; the renderer reads `system.t` and `planet` arrays and writes to neither.

What is **not proven**: the authorised gate "identical world hashes after 48 simulation steps with 3D enabled and
disabled". That needs the page to boot, which it cannot here (§10). The page test performs a weaker version — two and a
half seconds of live 3D animation must leave the world hash and year unchanged — but it also has not run.

## 9. Performance

Measured: only the buffer budget (900,102 px at 1400×850@2, inside both the 900k rule and the test's 1 % rounding band).
**Frame times, GPU memory, context-loss recovery and phone behaviour are unmeasured** because no browser here can run the
page. Tri-count and draw calls are exposed at `window.__vis3d.info()` for whoever runs the page gate.

## 10. Page gates — NOT RUN

Installing Playwright succeeded (`playwright@1.55.0`, Chromium 140.0.7339.16 downloaded) and the missing system
libraries were supplied from the workspace sysroot plus three Ubuntu packages, so the binary starts and renders a simple
page. But **Chromium's renderer crashes on the game page itself**:

- `tests/serve.js tests/v_3d.js` → `page.goto: Page crashed`.
- The same command on **unmodified `tests/v_smoke.js`** → `page.goto: Page crashed`, so this is environmental, not
  caused by the 3D work.
- `headless_shell --dump-dom` on the page → 0 bytes, exit 139 (SIGSEGV) with `--single-process`; a `data:text/html`
  page in the same browser works (50 bytes).
- No root, `sudo` blocked by `no_new_privs`, no apt package indices available.

Therefore each of the audit's page items is **not run**: (3) separate-canvas initialisation, (4) fallback under
failure, (5) context loss, (6) determinism page gate, (7) page picking, (9) frame times/memory, (10) screenshots,
(11) page-test results, (12) iOS Safari. `tests/v_3d.js` exists and is registered so these run on a host where Chromium
can open the page; it has never been executed to completion here.

**V1 and V2 are implemented but not verified in a browser.** Nothing in this document claims otherwise.

## 11. Scope deliberately not built

V3 (camera journey, terrain reconstruction), V4–V6 (procedural 3D organisms, surface close-up in 3D), and V7 (visual UI
redesign). No simulation rule, trait, RNG, clock, save field or `SAVE_VERSION` changed. The 2D renderer is intact and is
still the default view.

## 12. Known limitations to carry into the next audit

- The planet texture is an interpolation of 144×72 cells; the spec's detail ceiling is real and unchanged. A finer grid
  would be a simulation change and is out of scope.
- Buffer 900,102 px is 102 px over 900,000 through rounding — the same rule and the same rounding as `frame.js:37`.
- The 2D view's `6.283` and the 3D layer's `TAU` differ by at most 0.0058° over 48 years on the fastest orbit.
- Tiers (`low/mid/high`) are chosen from `deviceMemory` and DPR heuristics; no real device was measured.
- Double-tap-to-planet is a cut, not a journey; the audit's V2 wording ("transition") is met only in that weak sense.
- `vendor/three` is not linted by any suite; its integrity is the recorded hash above.
