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
— **6 of 6 suites, 146 checks, 0 failed, exit 0** (re-run after the corrections in §13 and §14; `t_vis3d` grew from 15 to 28).

| Suite | Checks | Result |
|---|---|---|
| `t_loadorder` | 5 | pass — every script exists, BOOT order unchanged, no duplicate or forward name use |
| `t_saves_model` | 15 | pass |
| `t_determinism` | 6 | pass |
| `t_shape` | 13 | pass |
| `t_extinct_cause` | 79 | pass |
| `t_vis3d` | 28 | pass |

`t_vis3d` content (19 checks, four added in §13): 20/20 cells survive cell → sphere → ray → cell; a missing ray reports no cell (5/5); orbit angles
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
(11) page-test results, (12) iOS Safari. `tests/v_3d.js` and `tests/v_3d_loss.js` exist and are registered so these run on
a host where Chromium can open the page; neither has ever been executed to completion here.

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

## 13. Corrections after the independent implementation audit

The audit of `798670e` found four defects. All four are corrected here. Two of them were also misdescribed by the first
version of this report, and that is recorded rather than quietly edited away.

### A. Context loss did not fall back (P0)

The loader's `webglcontextlost` listener only set `lost = true`; the `onLost` callback was passed into `create()` and
never used. **Section 3 of the first version of this report claimed the fallback happened; in the code it did not.**

Now the module owns the event for the context it created: it marks itself `dead`, refuses to draw or pick
(`frame()` and `pick()` return immediately), and calls `onLost`, which the loader wires to `fallback('lost')`. That stops
the frame loop, hides the 3D canvas, restores `#map` with the ordinary `draw()`, clears the button's pressed state,
marks the capability failed so a dead context is not retried this session, says so to the player, and leaves view
navigation working. No rendering is attempted through the lost context.

Evidence: `tests/v_3d_loss.js` (page, **not run here**) enables 3D, dispatches a cancelable `webglcontextlost` on
`#map3d`, and asserts: 3D inactive, `body.using3d` gone, `#map` visible with >100 lit pixels, button `aria-pressed`
false, `lost()` true, a second click does not retry, and view navigation still works. Node tests cannot observe DOM
transitions, so no model test is offered for this — that would have been the flag-only test the audit rejected.

### B. Sun direction was reversed (P0)

`snapshot()` sent the planet's outward orbital position as the light position, which lit the wrong hemisphere. It now
calls `sunDirection(p)` — a pure function in `vis3d-core.js` returning the negated horizontal radial direction — and the
mathematics layer is therefore directly testable.

Evidence: `t_vis3d` checks two orbital positions (`t = 0` and half a period); the normalised dot product of planet
direction and light direction is **-1.000** at both, and the horizontal light vector has length 1.000.

### C. System presentation went stale (P1)

`buildSystem()` keyed on `seed:bodyCount`, so a claim, a size change or a changed moon list never rebuilt the scene. The
key is now produced by `systemStructureKey()` in the maths layer, from each body's `claimed/size` and each moon's
effective mass, in order — while body colour is refreshed from `bodyColours` every frame. A claim therefore rebuilds
once and shows its amber ring; a changing climate recolours without any reconstruction; ordinary animation never
rebuilds. (§14 records the gap the follow-up audit found in the first version of this key.) `t_vis3d` cannot observe this (it is scene-graph state); the change
is in `vis3d.js:152–155` and is the kind of thing the page audit should re-check.

### D. Moon spacing ignored the recorded distance (P1)

Moons were placed at `rad + 0.16 + 0.14 * q`, i.e. by list position, and §5 of the first report wrongly said recorded
distance was used. Placement now uses `moonOrbitRadius(m.dist, bodyRadius)` in `vis3d-core.js`: `bodyRadius + 0.14 +
0.36 * ln(1+d)/ln(3)`, a documented log scale over the range `makeSystem` records (0.6–2.0). The angle formula is
untouched.

Evidence: `t_vis3d` shows a body of radius 0.2 drawing moons at **0.494, 0.598, 0.700** for recorded distances 0.6,
1.2, 2.0 — strictly increasing, at least 0.05 apart at the extremes, and clear of the surface.

### Re-run after the corrections

`node tests/run.js --full --only t_loadorder,t_saves_model,t_determinism,t_shape,t_extinct_cause,t_vis3d` → **6 of 6
suites, 146 checks, 0 failed, exit 0** (the final re-run, including §14). Syntax checks pass on every new file; `vis3d.js`
still parses as an ES module.

**Browser gates remain not run**, for the environmental reason in §10, including the new context-loss test. Nothing here
claims context-loss recovery, mobile readiness, or visual correctness has been demonstrated — only that the code paths
exist and their maths is tested.

## 14. Follow-up correction: moon mass was missing from the structural key (C2)

The second audit found the C correction incomplete, and it was right. Moon geometry is built from `m.mass`
(`0.05 + 0.03 * min(2, m.mass)`), but the key only counted moons. A moon whose mass changed while the count stayed the
same therefore kept its old sphere.

**Fix.** The key moved out of the renderer into `vis3d-core.systemStructureKey(system, bodies)`, so it is directly
testable:

```
seed + ':' + bodies.map(b => `${b.claimed ? 1 : 0}/${b.size}/${b.moons.map(m => Math.min(2, m.mass || 0)).join('.')}`).join(',')
```

It carries claim state, body size and **every moon's effective mass in moon order**. It deliberately omits a moon's
recorded distance (placement is recalculated every frame) and body colour (refreshed every frame), so neither can cause
reconstruction.

**Evidence** — `t_vis3d`, nine added checks (28 in total):

| Change | Key | Rebuilds? |
|---|---|---|
| nothing (identical structure) | `42:1/1/1` | no |
| moon mass 1 → 2 | `42:1/1/2` | yes |
| moon removed | `42:1/1/` | yes |
| a second moon added with its own mass | different | yes |
| claim true → false | `42:0/1/1` | yes |
| body size 1 → 1.5 | `42:1/1.5/1` | yes |
| moon distance 1 → 2.4, same mass | unchanged | **no** (as required) |
| two moons, order swapped | different | yes |
| unrelated property (`flux`, `name`) | unchanged | no |

Final run: `node tests/run.js --full --only t_loadorder,t_saves_model,t_determinism,t_shape,t_extinct_cause,t_vis3d`
→ **6 of 6 suites, 146 checks, 0 failed, exit 0**. Browser gates remain **NOT RUN** (§10); no claim of browser, mobile
or visual correctness is made.

## 15. C3: the structural key fused fractional masses (edge case)

The third audit accepted §14 in principle and asked for one bounded investigation: `join('.')` makes the key's moon
segment ambiguous whenever a fractional mass follows an integer one. The question was whether such a state is reachable.
It is, so the serialisation is replaced. §14's key format is now superseded and is kept as written.

### 15.1 The permitted moon-mass domain

- `game.js:21` — a generated body draws 0–2 moons; each mass is `0.1 + rnd() * 1.8`.
- `rnd()` is `rs / 233280` for an integer state `rs` in `[0, 233279]` (`game.js:12`), so a generated mass has at most
  **233,280 possible values**, all in **[0.1, 1.9)**. The `Math.min(2, …)` cap in the key and in the sphere radius never
  binds for generated worlds.
- `game.js:24` (home world) and `game.js:48` (start-screen systems) draw no masses: their moons are fixed at **1 and
  0.4**, one or two per body. No generated body ever has three moons.

### 15.2 Is the collision reachable?

Both colliding strings are reachable from the domain: **mass 1** (`rs = 116,640`, `rnd() = 0.5`) and **mass 1.1**
(`rs = 129,600`, `rnd() = 5/9`). Under `join('.')`, a two-moon body `[1, 1]` and a one-moon body `[1.1]` both read `1.1`.

Can `makeSystem` build `[1, 1]`? A body's two mass draws are separated by exactly one distance draw, so the second mass
state is `f(f(116,640))`, where `f(s) = (9301·s + 49297) mod 233280`. Measured: `f(116640) = 165937` and
`f(f(116640)) = 48854`, not 116,640. The multiplier is coprime with the modulus (`gcd(9301, 233280) = 1`, so `f` is a
permutation and every state is reachable *somewhere*), but no seed can place both mass draws of one body at 116,640.
`makeCustom` and the home world never produce two mass-1 moons either. **Generated systems therefore cannot reach the
collision.**

The key is fed from `snap.bodies`, though, and a save/import is a valid game state: `saves.js` serialises the whole
system tree generically (`toTree`/`fromTree`), and `checkGame` (`saves.js:178ff`) validates planets and maps but **never
inspects a body's moons** — the word `moon` does not occur in `saves.js`. A world file with `moons: [{mass: 1},
{mass: 1}]` passes the game's own checks, is restored into `system.bodies`, and reaches `buildSystem`. The collision is
therefore **reachable through the game's documented import path**, and the renderer would keep the previous scene's moon
geometry for it. The key should not depend on an unstated PRNG stride coincidence in any case.

The old key was worse than the audit's single example. Over 57 moon-mass lists of length 0–2 drawn from the reachable
values and both boundaries it produced **four** collisions:

| moon list A | moon list B | old key |
|---|---|---|
| `[1, 1]` | `[1.1]` | `7:1/1/1.1` |
| `[1, 1.1]` | `[1.1, 1]` | `7:1/1/1.1.1` |
| `[1, 1.2]` | `[1.1, 2]` | `7:1/1/1.1.2` |
| `[1, 2]` | `[1.2]` | `7:1/1/1.2` |

The second row is a **moon-order** collision: swapping two moons left the key unchanged, so §14's "moon order survives
in the key" check was only true when the masses happened not to serialise alike.

### 15.3 The fix

`systemStructureKey` now returns one JSON structure instead of a joined string:

```js
JSON.stringify([seed, bodies.map(b => [b.claimed ? 1 : 0, b.size,
  (b.moons || []).map(m => Math.min(2, m.mass || 0))])])
```

For the entries above the new keys are `[7,[[1,1,[1,1]]]]` and `[7,[[1,1,[1.1]]]]` — different. Every number gets its own
slot, so no value can run into the next; the `/`, `,` and `.` separators no longer carry meaning. The key is compared
only for equality (`vis3d.js:155`), never parsed, so the format change has no other consumer. `Math.min(2, …)` is kept
because the sphere radius caps at 2 as well: two masses above 2 really do produce the same geometry, so equal keys there
are correct rather than a collision. Claim, size, moon count, moon order and moon distance behave as before.

### 15.4 Tests

`tests/t_vis3d.js` gains three checks (28 → **31**):

- `[1, 1]` and `[1.1]` get different keys (the reachable collision).
- `[1, 2]` and `[1.2]` get different keys (the audit's example).
- An exhaustive property check: all **57** distinct moon-mass lists of length 0–2 over
  `{0.1, 0.4, 1, 1.1, 1.2, 1.9, 2}` get **57 distinct keys**. The same lists run through the old formula give the four
  collisions above, so the check fails on the defect it guards.

### 15.5 Re-run

`node tests/run.js --full --only t_loadorder,t_saves_model,t_determinism,t_shape,t_extinct_cause,t_vis3d`
→ **6 of 6 suites, 149 checks, 0 failed, exit 0** (`t_vis3d` 31/31). `node --check` passes on `vis3d-core.js` and
`tests/t_vis3d.js`.

No simulation, RNG, clock, save format, `SAVE_VERSION` or unrelated rendering code changed; V3–V7 untouched.
**Browser gates remain NOT RUN** for the environmental reason in §10 — no claim of WebGL context-loss recovery,
desktop/mobile visual correctness or measured performance is made here.

## 16. C4: one mass rule for the key and the geometry (P2)

The fourth audit accepted C3 and found a smaller divergence: the key normalised mass with `Math.min(2, m.mass || 0)`,
while `vis3d.js` built the sphere with `Math.min(2, m.mass)`. `|| 0` turns a missing mass into 0; `Math.min(2,
undefined)` is NaN, so the key and the geometry could disagree about the same imported record.

### 16.1 Can a malformed moon record reach the renderer? Yes

- `saves.js` never mentions moons (`grep -c moon saves.js` → 0). `checkGame` validates the system, every planet's maps
  and its species lists, but a body's `moons` array passes through unexamined.
- `vis3d-loader.js:45` puts `system.bodies` into the snapshot unchanged — nothing filters a loaded save on its way to
  `buildSystem`.
- `buildSystem` (`vis3d.js:177`) iterates `b.moons` directly.

A world file with `"moons":[{}]`, `[{"mass":null}]` or `[{"mass":"1.5"}]` consists of ordinary JSON, passes the
game's own checks, becomes the live system, and reaches the 3D layer.

### 16.2 Desired behaviour

One rule, in the pure layer, used by both callers:

| mass in the record | effective mass | sphere radius |
|---|---|---|
| finite, 0 ≤ m ≤ 2 | m | 0.05 + 0.03·m |
| finite, m > 2 | 2 | 0.11 |
| finite, m < 0 | 0 | 0.05 |
| missing / `null` / `NaN` / `±Infinity` / not a number | 0 | 0.05 |

Negative masses clamp to 0 as well: a negative radius would build an inside-out sphere, which is no more meaningful than
a minimum-size moon, and the key must describe the geometry it stands for. Valid masses (the generator's `[0.1, 1.9)`,
the fixed 1 and 0.4) are unchanged, so no valid world's key changes.

### 16.3 The fix

`vis3d-core.moonMass(m)` is now the only mass rule:

```js
const v = m && typeof m === 'object' ? m.mass : 0;
return Number.isFinite(v) ? Math.min(2, Math.max(0, v)) : 0;
```

`systemStructureKey` maps moons through it, and `vis3d.js:178` builds the sphere radius through it. The alternative the
audit offered — reject malformed records during import — was not taken: it would change save validation, a format-facing
path, for a rendering concern. Treating an unusable mass as the minimum moon keeps the import rules untouched and the
renderer total.

### 16.4 Tests

`tests/t_vis3d.js` gains five checks (31 → **36**):

- 14 malformed and out-of-range inputs (`0.4`, `1`, `1.9`, `2`, `2.5`, `0`, `-3`, `NaN`, `±Infinity`, `undefined`,
  `null`, a string, an object) all normalise to the documented number.
- A missing moon record itself (`null`/`undefined`) normalises to 0.
- The key's encoded number equals `moonMass` for every one of those inputs — the exact divergence the audit found.
- `undefined`, `NaN` and `-4` produce the same key as 0.
- Masses 2 and 99 produce the same key *and* the same radius input, because the geometry caps at 2 too.

Node tests cannot observe the scene graph, so the claim that `vis3d.js` calls the same function rests on inspection of
line 178; its page gate remains unrun.

### 16.5 Re-run

`node tests/run.js --full --only t_loadorder,t_saves_model,t_determinism,t_shape,t_extinct_cause,t_vis3d`
→ **6 of 6 suites, 154 checks, 0 failed, exit 0** (`t_vis3d` 36/36). `node --check` passes on `vis3d-core.js` and
`tests/t_vis3d.js`; `vis3d.js` parses as an ES module.

No simulation, RNG, clock, save format, `SAVE_VERSION` or unrelated rendering code changed; V3–V7 untouched.
**Browser gates remain NOT RUN** (§10).
