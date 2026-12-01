# PERF-003-B — the 550.6 ms descent interruption: investigation and attribution procedure

**Archive record.** Revision 1 · 2026-12-01. Concerns the accepted successor production `2b21e91` and the PERF-002
successor evidence deposited beside `be6c610`. Status: read-only investigation. **Authorizes no implementation**, no
threshold change, and no change to the frozen successor. Outstanding: the stall is not attributed; the procedure in §6
has not been run.

A **proposal** is not an authorized specification, and a **hypothesis supported by frame timing** is not an attribution.
Nothing here is an optimization, and nothing here replaces the preserved 550.6 ms interval.

## 1. What is being explained, and what is not

M1's descent criterion — no frame over 100 ms during the descent — **failed** in the accepted PERF-002 successor
execution: one interval of **550.6 ms**. This document asks a single question: *what synchronous work occupied the main
thread during that interval?* It does not ask whether the criterion is right, and it does not propose a correction.

Three things this investigation cannot do, stated before anything else:

- It cannot use the standing CPU profile. That profile was taken over a **standing** close-up (`perf-closeup.js`), not
  over a descent. Its `reliefKey` 4.966 % and `patch.step` 14.216 % shares describe a different window of time.
- It cannot use the standing p99 (33.4 ms). The descent window and the standing window are different measurements.
- It cannot test the descent here. This environment has no browser: `chromium.launch` fails for want of 24 shared
  libraries and there is no root, so the procedure in §6 is a specification to be executed on the Windows machine that
  produced the PERF-002 evidence, not a result.

## 2. The measured interruption, read precisely

From the deposited `transitions-*.json` (3D descent, Viewport 1400 × 850, DPR 2, HeadlessChrome 158, ANGLE Intel UHD
Graphics 630 / D3D11, 6 logical processors):

| Frame index | rAF timestamp (ms, sampler-relative) | Interval (ms) |
| ---: | ---: | ---: |
| 20 | 383.8 | 16.9 |
| 21 | **400.3** | 16.5 |
| 22 | 450.3 | 50.0 |
| 23 | **1000.9** | **550.6** |
| 24 | 1034.3 | 33.4 |
| 25 | 1051.0 | 16.7 |
| 26 | 1067.7 | 16.7 |
| 27 | 1101.0 | 33.3 |

The trigger is recorded at `rafMs 400.3` — inside the callback whose timestamp is 400.3 — and `viewSettledAt` is the
same 400.3, because `setView` assigns `view` synchronously (`input.js:81`). Window summaries: transition 67 frames,
median 16.7 ms, p95 33.3 ms, **p99/max 550.6 ms**, one interval over the 50 ms reporting gate; standing 110 frames, max
33.3 ms; climb 28 frames, p99/max 33.4 ms with completion observed at 518.5 ms. The descent window used was the
source-derived 1,725 ms (`vis3d-surface.js` `updateCamera` eases `entering` by `dt / 1.15`), not a verified camera
arrival.

Two readings of that table matter, and they are both consistent with it:

1. **The trigger's synchronous work took ≈50 ms, not 550 ms.** The sampler's `step` callback is a rAF callback; its
   timestamp is when it starts. The callback that triggered the descent starts at 400.3 and the next callback starts at
   450.3. Every statement `setView('close')` makes — the surface mount, the patch construction, the 2D repaint — is
   finished inside that callback. The 550.6 ms interval begins after it, on the callback stamped 450.3.
2. **The 550.6 ms is start-to-start, so it does not by itself say what ran.** Either the callback stamped 450.3 ran for
   ≈550 ms, or the browser did not deliver the next animation frame for ≈550 ms while the main thread was somewhere else.
   Interval arithmetic cannot separate "long callback" from "stalled frame production". That is exactly the ambiguity
   §6 exists to remove.

What the table does establish, without further work:

- The interruption is **one** interval, not a rising trend: frames 24–27 return to 33.4 / 16.7 / 16.7 / 33.3 ms.
- It is **not** proportional to scene content per frame — the standing sample with the same content is 16.7 ms median.
- It is consistent with a **once-per-mount** cost rather than a per-frame cost.

## 3. The descent path, stage by stage

`setView('close')` (`input.js:81`) is one expression list in a single line; its order is load-bearing:
`view = v` → `window.__vis3d.sync()` → `openPatch()` → DOM visibility toggles → `legendCard()` → `draw()`.

| # | Stage | Entry point | Synchronous work |
| ---: | --- | --- | --- |
| 1 | Trigger | `input.js:81` | assigns `view`, then runs stages 2–5 in one callback |
| 2 | Surface mount | `vis3d-loader.js:76` `apply()` → `vis3d.js:221` `setMode('surface')` → `vis3d.js:226–227` | `createSurface` (`vis3d-surface.js:18`): scene, camera, five materials, the frame recorder's preallocated arrays (`:48`, 2 × 6,144 × 16 doubles ≈ 1.57 MB); then `enter` → `setStructural` (`:288`) |
| 2a | Terrain window | `setStructural` → `S.terrainWindow` | 65 × 65 bilinear samples, `Float32Array`s (112 µs measured by PERF-001) |
| 2b | Terrain mesh | `makeTerrain` `:59`, `updateTerrain` `:67` | `PlaneGeometry(44, 44, 64, 64)` (4,225 vertices), per-vertex `heightAtWorld`, `computeVertexNormals`, a second pass for colour, `computeBoundingSphere` |
| 2c | Water | `makeWater` | one plane, one material colour |
| 2d | Vegetation and fungi | `makeInstances` `:118` | `placeVegetation` + `placeFungi` (122 µs measured), one merged `InstancedMesh` per present lineage, two `THREE.Color` per instance |
| 2e | Animals | `makeAnimals` `:158` | 13 `InstancedMesh` objects sized to capacity (PERF-001 computes ≈4,104 slots: ≈262 KB of matrices and ≈49 KB of colours), `specFor` per lineage |
| 2f | Recorder | `createFrameRecorder` | the 1.57 MB of typed arrays above, plus `begin`/`submit` bookkeeping per frame |
| 3 | Patch construction | `closeview.js:68` `openPatch()` → `closeup.js:149` `new CloseUp.Patch(planet, k)` | own RNG stream; groves; fungal decoration; flora; up to `6 + 44 × rich` food items (`addFood`); `P.ensureLang(sp)` per lineage (`:194`); 2–22 agents per land lineage via `spawn` (`:270`), each with a `Float32Array` brain of width `NW`; then persons, folk, lives and disease applied to named agents |
| 4 | 2D repaint | `closeview.js:218` `draw()` | `drawView()` for the whole patch — ground, tufts, crowns, settlement, fungi, food, every agent through `Art.creature`, bubbles with text wrapping — even though the 3D canvas covers it |
| 5 | Second surface pass | `syncEcology` (next `frame()`) | `surfaceEcologyKey`; on a change, `terrainWindow` + `reliefKey` + `updateTerrain(false)` + full vegetation rebuild |
| 6 | First rendered frames | `vis3d-loader.js:64` `tick` → `vis3d.js:259–261` | `snapshot()` (per-frame allocations: `orbitLayout`, `orbitPoint`, `bodyColours` map), `surface.frame` (`updateSky`, `updatePlants`, `updateAnimals`, `updateCamera`), then **`surface.render` → `renderer.render(scene, cam)`** |
| 7 | Resource preparation | inside stage 6's first render only | Three.js creates and links a GL program per distinct material configuration and uploads every geometry and every instance buffer on first use. The surface's five materials are new objects created per mount (`vis3d-surface.js:29–33`), and the globe's own program does not cover them |

## 4. Synchronous work that could explain the interruption

| ID | Candidate | Mechanism | Evidence for | Evidence against | Confidence |
| --- | --- | --- | --- | --- | --- |
| H1 | **First surface render: program compile/link and first uploads** | Stages 6–7. `renderer.render` builds and links programs for terrain, plants, fungi and animals (all `vertexColors`, fog and two lights) and uploads 4,225 terrain vertices and 13 capacity-sized instance buffers, on the first render after a mount only | It is the only work in the path that is once-per-mount, that lands on the first frame after the trigger, and that can take hundreds of ms; frames 24+ return to 16.7 ms with identical content | Not measured on this path: no descent profile, trace or GL instrumentation exists | **Leading hypothesis** (medium-high) |
| H2 | Patch construction | Stage 3: 22 agents with brains, languages, persons, folk, lives, disease, up to 50 food items | It is the largest single allocation burst in the path and must explain *something* | It ran inside the trigger callback, which completed in ≈50 ms (§2). It cannot be the 550 ms | **Excluded as the cause** (high) |
| H3 | Surface mount geometry | Stages 2a–2f | Thousands of vertices, per-instance colours, 1.57 MB of recorder arrays | Same: it ran inside the trigger callback, ≈50 ms | **Excluded as the cause** (high) |
| H4 | First presentation of a second canvas layer | `vis3d-loader.js:78` toggles `body.using3d`; a WebGL canvas is shown over the 2D one for the first time in this session | Layer promotion, style/layout, paint and a first composite can be expensive once | PERF-002's 3D trace put style/layout/paint at 60.6 / 9.4 / 7.3 / 6.0 ms — but over a standing window, not this one | Possible (low-medium) |
| H5 | Driver or GPU-process stall | Compilation and uploads may execute in the GPU process; the main thread waits on a channel, or the compositor misses vsync | A 550 ms gap with an idle main thread would look exactly like this from the sampler | Nothing measured | Possible (low-medium) |
| H6 | Garbage collection of the mount's allocations | ≈5 MB of fresh typed arrays, geometries and colours across stages 2–4 | GC appears in profiles at 0.643 % of a standing 3D window | A single major GC of a few MB is tens of ms, not 550 | Unlikely (low) |

**Explicitly not a candidate, and why.** `Patch.step` does not run: in close view the planet's clock is idled
(`loop.js` `tick`), and PERF-001 measured paused close-up simulation at zero. The standing CPU profile is not evidence
about any of H1–H6. The 550.6 ms interval cannot be attributed to "the descent" as a whole without knowing which
callback owned it.

## 5. What the existing evidence already excludes

- **Simulation stepping** (`patch.step`, 14.2 % of a standing window): not running during the descent.
- **Patch construction and surface mount as the 550 ms cause**: they are bounded by the ≈50 ms trigger callback.
- **A per-frame cost**: the frame after the interruption is 33.4 ms, then 16.7 ms.
- **A rising population effect**: the close-up's population is fixed for the descent window.

What it does **not** exclude: that the 550 ms is *triggered* by the mount (fresh programs, fresh buffers) but paid on
the next frame; that it is environmental (headless compositing on this particular GPU); that it occurs only on the first
descent per page or per session; that it is divisible — e.g. 300 ms of compile inside the render call and 250 ms of
compositing.

## 6. A focused attribution procedure

No production file changes. Every probe is installed from the audit process with `page.evaluate`, wraps an existing
function, calls the original with the same arguments and returns its result. The method is the one the audit-tools
already use (`lib/page.js` samplers, `tests/serve.js` runner); what is new is the object of measurement.

**P0 — Session shape.** One page per case, the PERF-002 environment (1400 × 850, DPR 2, no CPU throttle, the same GPU
profile), the same fixture, `?nostart` readiness wait as in `readiness-adapter.js`. Record the environment in the result
as `perf-closeup.js` does.

**P1 — Frame ownership.** Wrap `window.requestAnimationFrame` before enabling 3D, recording for every callback:
`ts`, entry `performance.now()`, exit `performance.now()`, and a stack tag from three call sites (`tick` of the game,
`tick` of `vis3d-loader`, other). This splits each interval into *JS inside the frame* and *gap before the next frame* —
the single distinction §2 could not make.

**P2 — Descent-stage timers.** Wrap, by assignment on the globals the page already exposes: `setView`, `openPatch`,
`draw`, `window.__vis3d.sync`, `window.__vis3d.surfaceExit`, and on `window.Vis3DSurface` the pure functions
`terrainWindow`, `reliefKey`, `surfaceStructureKey`, `surfaceEcologyKey`, `placeVegetation`, `placeFungi`, `modelSpec`,
`tierProfile`. Each wrapper records one duration and a call count. This attributes stages 1–5 of §3 to the millisecond
and proves which of them ran inside the trigger callback.

**P3 — GL resource events.** Wrap `WebGL2RenderingContext.prototype.compileShader`, `linkProgram`, `bufferData`,
`bufferSubData`, `drawElements` and `drawArrays` with counting, timing wrappers. This is the decisive probe for H1: a
program count that increases by 4 on the first surface render, with `linkProgram` time inside the long frame, is a
direct observation; no inference from Three.js internals is needed.

**P4 — Long task and profile.** `PerformanceObserver({ type: 'longtask' })` for the run; and, started **before** the
trigger, CDP `Profiler.start` (sampling interval 100 µs) and `Tracing.start` with `devtools.timeline`,
`disabled-by-default-devtools.timeline`, `toplevel`, `v8`, `gpu` and `blink` categories. The standing profile cannot
answer this; a profile that spans the trigger and the next three frames can.

**P5 — The trigger.** Exactly as `transitions.js` performs it (`probeAt` set, `diveExact = true`, `setView('close')`),
inside a rAF callback, with the P1 wrapper recording. Stop sampling after the source-derived 1,725 ms window plus the
next three frames.

**P6 — Repeatability, without replacing the historical sample.** Run the descent sequence three times in one page
session (descend → climb → descend → climb → descend) and once in a fresh page. The new runs are attribution evidence;
the original 550.6 ms interval stays preserved and is never re-described as superseded.

**Reading the result.**

| Observation | Reading |
| --- | --- |
| The long frame's JS time ≈ its interval, profile top frames are `setProgram` / `WebGLProgram` / `linkProgram`, P3 shows new programs | H1: program creation in the render call. A correction would prepare the surface's programs off the visible path; **not authorized by this document** |
| The long frame's JS time ≈ its interval, profile top frames are `makeTerrain` / `updateTerrain` / `makeInstances` / `placeVegetation` | H3 was not actually inside the trigger callback in that run; re-read the stage timers before concluding |
| The long frame's JS time is small, gap is large, P3 and the trace show GL uploads / `GPUTask` | H1 paid in the driver or GPU process. Same conclusion, different owner |
| The long frame's JS time is small, gap is large, no GL activity, trace shows `Commit` / raster / layerisation | H4 or H5: presentation, not the scene's construction |
| No JS, no GL, no trace activity in the gap | No evidence of main-thread work. Do not conclude a cause; reproduce on the desktop browser and GPU profile before any code change |
| The stall appears only on the first descent of a session | Once-per-session resource preparation; report the exact count (programs, buffers) rather than the word "warm-up" |
| The stall appears on every descent | Per-mount work: the mount path itself, not a session cache |

The procedure produces one of those rows or, honestly, none. A run that cannot fill the table is a run that did not
locate the stall, and it will be reported as such.

## 7. Qualification on the record of M1 measurements

A succession register (`COLLAB-001-EVIDENCE-SUCCESSION.md` §3.4) states that no M1 criterion had ever been measured.
That is **too broad** and is qualified here rather than by editing the register. Earlier **baseline** measurements
exist, including failed p99 runs and inconclusive memory comparisons; "never measured" erases work that was done,
whatever its verdict. The accurate statement is narrower:

- No valid PERF-002 acceptance measurement had been completed against the **successor** before the accepted execution.
- That execution has now produced valid measurements against the successor: standing 3D p99 **33.4 ms** (FAIL), profiled
  **33.6 ms** (supporting failure), descent maximum **550.6 ms** (FAIL), geometry lifecycle PASS, heap growth PASS,
  monotonic accumulation PASS, zero browser errors.
- Those measurements are **failures recorded as measurements**, not an absence of measurement. A later failed run must be
  recorded the same way, and a later passing run does not retroactively make the earlier failures disappear.

M1 acceptance remains **withheld**: a failing p99 and a failing descent maximum are not acceptance.

## 8. What this document does not authorize

- No descent optimization, no speculative fix for H1–H6, no pre-compilation, no deferred mount, no camera-easing change.
- No change to thresholds, sampling, fixtures, tooling, or the frozen successor `2b21e91`.
- No change to simulation stepping, agent behaviour, RNG, clock, save format or reference hashes.
- No reduction of organism counts, geometry or visual quality to pass a measurement.
- No claim that PERF-003-A's terrain-identity correction explains the descent. It removes one ≈0.47 ms signature build
  per rendered frame (measured here in Node, §7 of the PERF-002 checkpoint notwithstanding), which is not of the order
  of a 550 ms interruption; the standing-window 4.966 % figure is a different measurement from this one.

M1 remains unaccepted. M2–M6 remain held.

## 9. Files, identities and reproducibility

| Item | Value |
| --- | --- |
| Frozen successor production | `2b21e91bb0c05656c61cf00b2b518e388a6a0550` |
| Acceptance-criteria source | `2caed7592d12c417c87a0affb346bd037c8e2f56` |
| PERF-002 successor evidence | `AI-COLLABORATION/renders/collab-001-perf-002-successor-2b21e91/` |
| Raw descent measurement | `transitions-*.json` in that deposit; the 550.6 ms interval is preserved |
| Path references | `input.js:81`; `vis3d-loader.js:64,76`; `vis3d.js:221,226,259`; `vis3d-surface.js:18,59,67,118,158,219,283,288,319,334,361`; `closeview.js:68,218`; `closeup.js:149,194,270` |

Retrieval: `git log --follow -- AI-COLLABORATION/reference/PERF-003-B-DESCENT-STALL-INVESTIGATION.md`.
