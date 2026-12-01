# VISUAL-006 M5 R2 — refinement and acceptance preparation

**Branch** `visual-006-m5-living-planet`, continued from `965bcaf`.
**Scope** the five items the audit named (B1–B5). No save-format change, no reference-hash change, no threshold increase, no simulation change, no merge.
**Captures** `AI-COLLABORATION/renders/visual-006-m5r2-preview/`.
**Measurements** in this document; PERF-004's attribution is in `PERF-004-FRAME-PACING.md`.

| Item | State |
| --- | --- |
| B1 texture responsiveness | **Implemented and measured.** The recurring field build now runs off the main thread; the first field after a planet switch is drawn at the fast size first. |
| B2 animals at the shoreline | **Fixed.** The cause was arithmetic, and it is now a shared constant with a test. |
| B3 vegetation and fungi | **Partly implemented.** Shoreline growth added from the recorded leaf/stem traits; canopy and fungal forms were already distinct and are now measured, not assumed. |
| B4 exploration continuity | **Implemented as an entry wash on the existing swoop.** Not claimed as continuous geography. |
| B5 narrow-screen interface | **Fixed and measured** at 320/400/850/1400, including hidden controls' focus and hit-testing. |

---

## B1 — Where the texture build ran, and what changed

**Where it executed.** In `vis3d.js`, inside the render loop: `frame()` noticed a new texture key and called `refreshTextures()`, which called `GEO.buildPixels()` — a double loop over every drawn pixel — on the main thread, then `putImageData` into a canvas and wrapped it in a `CanvasTexture`. The upload happened on the next `renderer.render`.

**Did it block the main thread?** Yes, for the whole build. Measured in Node with the same code path: **217 ms at 768 × 384**, **96 ms at 512 × 256** (warm, same process).

**Did refreshes cause visible frame spikes?** Yes — one blocked frame per build. A year change was rate-limited to one build per 20 s, so at most one spike per 20 s; a *world* change was never deferred, so switching planets stalled a frame by the full build.

**Did changing planets introduce an interaction delay?** 217 ms of frozen frame at 768 × 384, plus the upload.

**Could a cached texture become incorrect?** Yes, and it was the more serious problem of the two. The key was `seed:W:H:cur:tier`, which cannot distinguish two worlds with the same seed and grid — a loaded save, a replaced world, or an edited biome table could leave the previous geography on screen under a key that looked current. That is exactly the failure the directive forbids ("never display another planet's geography as if it belongs to the selected planet").

### What was implemented

1. **A data fingerprint** (`vis3d-geo.js:fingerprint`) over the five recorded arrays the drawing reads (`elev`, `ice`, `flow`, `plank`, `biome`), folded into ~0.1 ms. It joins the cache key. The test proves that a changed elevation, biome or plankton field changes it while a changed *year* does not — a year is a refresh, not a new world.
2. **A module worker** (`vis3d-geo-worker.js`) that imports the same pure builder — not a copy — and replies with the pixel buffer transferred, plus the key it was asked for.
3. **Two-stage building.** A *different world* is still drawn synchronously, because it cannot be shown late: at 512 × 256 first (~80–96 ms measured), with the 768 × 384 refinement built in the worker and swapped in when it arrives. A *newer year* of the same world is built only in the worker: the picture on screen stays correct, only older.
4. **A payload that cannot fail to clone.** The first implementation posted the whole planet snapshot; it threw, the error path switched the worker off for the session, and the field quietly went back to the main thread. The payload is now exactly the arrays the builder reads (typed copies) and the palette reduced to the one property the drawing uses (`color`), so a clone failure is not possible and the worker's output is *identical*, not merely similar. A failure is now recorded in `geo().error` instead of being silent.
5. **Evidence, not decoration.** `__vis3d.geo().build` reports `{mode: 'sync'|'worker', ms, pixels, builds, workerMs}`, plus `worker`, `pending` and `error`.

### Measured

Same session, same fixture, 1400 × 900:

```
sync   512×256   80.1 ms   installed immediately
worker 768×384  225 ms     first (cold) build, off the main thread
worker 768×384  120.3 ms   warm, off the main thread
```

The worker's 768 field reported `landPixels 62179` — **exactly** the value the synchronous 768 build produced for the same key, so the two paths are interchangeable rather than approximate.

### What is not claimed

The first field after a planet switch still costs ~80 ms on the main thread. It cannot be moved without either showing the previous planet's geography (forbidden) or showing nothing (worse). The worker removes the *recurring* cost, not the first one. The texture upload itself was not measured separately; with the build off-thread it is the only remaining main-thread cost of a refresh, and it was not isolated in this cycle.

---

## B2 — The shoreline animals

**The cause was not art.** `agentPose()` took the animal's height from `heightAtWorld()`, which under the sea is the **seabed**; the water is drawn at `y = 0.032`. So a body in shallow water was drawn at −1.8 units, several metres below the surface, and its legs passed through the water plane. That is the "elongated stick with limbs through the water" in the capture.

**The fix.** One constant, `WATER_Y`, now used by both the water mesh and the animal pose, so they cannot drift apart. A body in the water is placed at the waterline: a finned body sits *in* the water (half-submerged, with a small deterministic bob), anything else that has waded in stands with its body clear of the surface. The recorded behaviour still decides whether the body reads as Swimming, Walking or Standing — no habitat is invented.

**Evidence.**

- `t_m5r2.js` builds a synthetic world with a deep ocean half and a rising land half, and asserts: a body in the water is reported `wet`, its pose is at the waterline, and the seabed under it really is below it; a body on land is not `wet` and keeps its recorded ground height to 1e-9.
- A static check pins `water.position.y = S.WATER_Y`, so the two cannot silently diverge again.
- Animal silhouettes remain measurably distinct: grazer vs hunter **0.346**, finned vs legged **0.418**, and a finned body carries no leg parts at all.

**Not done.** No new anatomy. Terrestrial/aquatic distinction is shown by the waterline and by fins, not by new organs.

---

## B3 — Vegetation and fungi

**What existed already:** canopy families chosen by the recorded leaf type (conifer tiers, drip-tip umbrella, succulent column, reed blades, broad dome/open), a branching crown with secondary limbs, clonal shrub stems, and five fungal forms (gilled, broad, button, bracket, club/mat).

**What was added:** a **shoreline band**. A species with recorded `leafType 'blade'` and a stem of 0–1 is what the record calls shoreline growth, so it is now allowed to stand just above the waterline instead of being skipped by the "no plant in the sea" rule. Nothing new is placed; a recorded type is simply no longer excluded from where it belongs. Its scale is reduced to 0.85 so it reads as growth at the edge rather than as a tree in the water.

**Not done, and why.** Object counts were not raised — the tier caps stay where M3 R2 put them (plants 168 on screen at 400 px against a 260 cap; fungi 40 against 60). The audit explicitly asked not to make scenes look richer by placing more things, and the shapes were already doing the work.

---

## B4 — The descent

The surface already had a 1.15 s entry swoop (from 60 units out, near-overhead, settling into the frame). Two changes were made, both inside that existing move:

1. **The swoop starts on the inherited heading.** It used to start 0.55 rad (31°) off the yaw the globe handed over and correct during the descent, which read as a swing followed by an adjustment. It now begins where the player was looking.
2. **An atmospheric wash.** For the length of the entry the sky is mixed 55 % toward the planet's own atmosphere colour and the fog density is scaled up to 2.8×, both easing to nothing as the entry completes. It is driven by the existing entry timer, not a new state machine, and the fog is always *scaled from* the biome's density, never replaced.

**Measured mid-entry:** `entering 0.739`, `entryWash 0.222`; after the entry: `entering 1`, `entryWash 0`. Both are reported by `surfaceInfo()`, so the wash is evidence rather than an invisible tweak.

**Explicitly not claimed:** geographic continuity. The globe and the ground are still two representations. The wash shortens the perceptual jump; it does not make one continuous surface.

---

## B5 — The 320 px interface

**Measured before** (button rectangles, not document overflow):

```
320 px:  story strip 13–307   #btn3d 272–312   → 35 × 20 px overlap
```

**Two attempts, because the first was wrong.** Capping the strip's `max-width` did not fix it: the strip is centred inside a container that still spans the full width, so the smaller box moved both edges inward and the right edge still landed under the column (measured at 400 px: strip 36–364, toggle 352–392). The gutter had to become a margin on the item inside its own flex line, and the rule needed the stage's id to outrank the base rule of equal class specificity.

**Measured after:**

| Width | Story strip | 3D toggle | Clashes between controls and text | Horizontal overflow |
| --- | --- | --- | --- | --- |
| 320 | 9–255 | 272–312 | **none** | 0 |
| 400 | 21–323 | 352–392 | **none** | 0 |
| 850 | 67–727 | 802–842 | **none** | 0 |
| 1400 | 376–996 (unchanged) | 1352–1392 | **none** | 0 |

**Observation mode.** Fading a control is not hiding it: opacity 0 left the tool column in the tab order and in the hit test, so a control nobody could see could still be focused and pressed. The hidden state now uses `visibility: hidden` with `pointer-events: none`. Measured while an organism was observed at 400 px:

```
observing: true   .fr-tools  visibility hidden, opacity 0, pointer-events none
focus() on a tool button:  document.activeElement stays on the body  (not focusable)
elementFromPoint at that button's centre: the 3D canvas  (does not intercept input)
after clearSelection():  observing false, visibility visible, opacity 1, pointer-events auto, focusable again
```

---

## Tests

New: `tests/t_m5r2.js` — **27 checks**, registered in both model lists in `tests/run.js`. It covers the waterline (including that the seabed really is below it), the fingerprint's four behaviours, the worker contract (same builder, transferred buffer, module worker, key-gated install, synchronous world change, termination), the entry wash's three properties, and the animal silhouette separations.

Existing suites were re-run after every edit and stayed green: `t_m5_geography` 18, `t_m5_exploration` 17, `t_m3r2_biology` 52, `t_vis3d_surface` 54, `t_vis3d` 36, `t_rendered_frame` 43, `t_m4_immersion` 14, `t_m3_visuals` 29.

The regression tier (`node tests/run.js --full --skip knockouts`) on the finished tree: **49 of 49 executed suites green, 946 checks, 0 failures.** `knockouts` is excluded by name (about two hours; this package touches no simulation file). The tier took two invocations because the cloud runner restarted mid-run: the first logged 28 suites and 388 checks before it was cut at `t_pace_wars`, the second ran the remaining 21 suites and 558 checks on the same tree. Every suite in the tier ran once; neither log contains a failure.

---

## Known defects after this package

| Finding | Severity | State |
| --- | --- | --- |
| The first field after a planet switch still blocks ~80 ms | P2 | By design: another planet's geography may not be shown late. Bounded and measured. |
| The texture upload cost of a refresh was not isolated | P3 | Not measured; the build is off-thread, the upload is not. |
| Animals are still stylised: a shoreline body is correctly placed, not anatomically detailed | P3 | Placement fixed; anatomy unchanged by design. |
| `budget.enforced` is still `false` | P3 | Measured comparison, never a limiter. Unchanged. |
| The globe's frame cost | **P1** | Investigated under PERF-004; attributed to the transparent shells, not fixed here (see that document). |

## Not executed

- Automated page gates (`tests/run.js --pages`): the local Chromium still cannot start here.
- Physical devices, discrete GPUs, touch hardware.
- Closing PERF-004: the attribution is a first experiment on one virtualised GPU, not a resolution.
