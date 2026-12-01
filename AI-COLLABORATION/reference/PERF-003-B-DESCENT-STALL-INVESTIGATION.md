# PERF-003-B — the 550.6 ms descent interruption: investigation and attribution

**Archive record.** Revision **2** · 2026-12-01. Concerns the accepted successor production `2b21e91` and the PERF-002
successor evidence deposited beside `be6c610`. Status: read-only investigation, accepted with corrections; the four
corrections (B-01…B-04) are applied in this revision and summarised in §7. **Authorizes no implementation**, no
threshold change, and no change to the frozen successor. The runtime attribution has **not** been run; the module that
performs it is `AI-COLLABORATION/reference/audit-tools/descent-attribution.js` (§6).

A **proposal** is not an authorized specification, and a **hypothesis supported by frame timing** is not an attribution.
Nothing here is an optimization, and nothing here replaces the preserved 550.6 ms interval.

## 1. What is being explained, and what is not

M1's descent criterion — no frame over 100 ms during the descent — **failed** in the accepted PERF-002 successor
execution: one interval of **550.6 ms**. This document asks a single question: *what synchronous work occupied the main
thread during that interval?* It does not ask whether the criterion is right, and it does not propose a correction.

It cannot:

- use the standing CPU profile. That profile was taken over a **standing** close-up (`perf-closeup.js`). Its
  `reliefKey` 4.966 % and `patch.step` 14.216 % shares describe a different window of time.
- use the standing p99 (33.4 ms). The descent window and the standing window are different measurements.
- test the descent here. This environment has no browser (`chromium.launch` fails for want of 24 shared libraries and
  there is no root), so no run in this document is a measurement of the stall.

## 2. The measured interruption, read for what it does and does not show

From the deposited `transitions-*.json` (3D descent, 1400 × 850, DPR 2, HeadlessChrome 158, ANGLE Intel UHD 630 /
D3D11, 6 logical processors, 16 GiB):

| Frame index | rAF stamp (ms, sampler-relative) | Interval (ms) |
| ---: | ---: | ---: |
| 21 | **400.3** | 16.5 |
| 22 | 450.3 | 50.0 |
| 23 | **1000.9** | **550.6** |
| 24 | 1034.3 | 33.4 |
| 25 | 1051.0 | 16.7 |
| 26 | 1067.7 | 16.7 |
| 27 | 1101.0 | 33.3 |

The trigger is recorded at `rafMs 400.3` — inside the callback whose stamp is 400.3 — and `viewSettledAt` is the same
400.3, because `setView` assigns `view` synchronously (`input.js:81`). Window summaries: transition 67 frames, median
16.7 ms, p95 33.3 ms, **p99/max 550.6 ms**, one interval over the 50 ms gate; standing 110 frames, max 33.3 ms; climb 28
frames, p99/max 33.4 ms with completion observed at 518.5 ms. The descent window used was the source-derived 1,725 ms
(`updateCamera` eases `entering` by `dt / 1.15`), not a verified camera arrival.

**B-01, applied — what the stamps do and do not establish.** A `requestAnimationFrame` timestamp is the time the
callback is *scheduled to start*, not a measurement of when it entered or left. The interval between two stamps is
start-to-start. From that alone, the following is a reading and not a fact:

> the callback stamped 400.3 finished before 450.3, so the whole synchronous descent — surface mount, patch
> construction, the rest of `setView` — fitted in ≈50 ms.

That reading holds only if the browser did not skip or delay frames between 400.3 and 450.3, which the record cannot
establish. It also says nothing about work *deferred* by that callback. Revision 1 treated ≈50 ms as an established
bound and used it to exclude two candidates; that is withdrawn. What the stamps do establish is only the shape: **one**
interval of 550.6 ms, and frames 24–27 back at 33.4 / 16.7 / 16.7 / 33.3 ms — a once-per-mount shape, not a rising
per-frame cost.

**B-01, the structural half.** `vis3d.js:221` `setMode('surface')` creates the surface and calls `enter(snapshot)` with
the loader's **previously retained** snapshot. Two consequences the revision-1 document missed:

- If `snap.focus` is `-1` at that moment (no `patch` yet, no `probeAt`), `enter` does **not** call `setStructural` at
  all (`if (sn && sn.focus >= 0)`), and the entire structural build — 65 × 65 terrain geometry, per-vertex heights,
  normals, colours, vegetation placement and meshes, 13 animal instance buffers, the frame recorder's 1.57 MB — lands on
  the **first rendered frame**, together with that frame's first-use GL work.
- If `snap.focus` is set but the first frame's `focus` or structure key differs (a different tile, a different tier, a
  changed species form), `vis3d-surface.js` `frame()` calls `setStructural` **again**, re-creating all of it.

So *deferred or repeated structural construction remains a live hypothesis*, and neither case can be ruled out from the
deposited record. The attribution module measures exactly this discriminator: `Vis3DSurface.terrainWindow`,
`surfaceStructureKey`, `surfaceEcologyKey`, `placeVegetation`, `placeFungi` and `modelSpec` calls are counted **per
callback**, so a structural build shows up on the callback that performed it.

## 3. The descent path, stage by stage (corrected)

`setView('close')` (`input.js:81`) is one expression list; its order is load-bearing: `view = v` →
`window.__vis3d.sync()` → `openPatch()` → DOM visibility toggles → `legendCard()` → `draw()`.

| # | Stage | Entry point | Synchronous work |
| ---: | --- | --- | --- |
| 1 | Trigger | `input.js:81` | assigns `view`, then runs stages 2–5 in one callback |
| 2 | Surface mount | `vis3d-loader.js:76` `apply()` → `vis3d.js:221` `setMode('surface')` → `:226–227` | `createSurface` (`vis3d-surface.js:18`): scene, camera, five materials, the recorder's preallocated arrays (`:48`, 2 × 6,144 × 16 doubles ≈ 1.57 MB); then `enter` → `setStructural` only if `snap.focus >= 0` (§2, B-01) |
| 2a | Terrain window | `setStructural` → `S.terrainWindow` | 65 × 65 bilinear samples (112 µs measured by PERF-001) |
| 2b | Terrain mesh | `makeTerrain` `:59`, `updateTerrain` `:67` | `PlaneGeometry(44, 44, 64, 64)` (4,225 vertices), per-vertex `heightAtWorld`, `computeVertexNormals`, a second pass for colour, `computeBoundingSphere` |
| 2c | Water | `makeWater` | one plane, one material colour |
| 2d | Vegetation and fungi | `makeInstances` `:118` | `placeVegetation` + `placeFungi` (122 µs measured), one merged `InstancedMesh` per present lineage, two `THREE.Color` per instance |
| 2e | Animals | `makeAnimals` `:158` | 13 `InstancedMesh` objects sized to capacity (PERF-001 computes ≈4,104 slots: ≈262 KB of matrices, ≈49 KB of colours), `specFor` per lineage |
| 2f | Recorder | `createFrameRecorder` | the 1.57 MB of typed arrays, plus `begin`/`submit` bookkeeping per frame |
| 3 | Patch construction | `closeview.js:68` `openPatch()` → `closeup.js:149` `new CloseUp.Patch(planet, k)` | own RNG stream; groves; fungal decoration; flora; up to `6 + 44 × rich` food items (`addFood`); `P.ensureLang(sp)` per lineage (`:194`); 2–22 agents per land lineage via `spawn` (`:270`), each with a `Float32Array` brain of width `NW`; then persons, folk, lives and disease applied to named agents |
| 4 | **The 2D repaint: corrected (B-03)** | `closeview.js:218` `draw()` → `:219` `drawView()` | `drawView()` **returns immediately** when `window.__vis3d.handles(view)` (`closeview.js:220`), so in a 3D close-up the patch is **not** repainted: no `drawPatch()`. `draw()` still runs `drawTrans()`, `drawScale()` and `crumbsBar()`, and `setView` still calls `legendCard()`; the game loop still calls `draw()`, `patchCard()` every sixth frame and `readouts()` every sixth frame. Those remain possible contributors; the full hidden repaint does not. |
| 5 | Second surface pass | `syncEcology` (next `frame()`) | `surfaceEcologyKey`; on a change, `terrainWindow` + `reliefKey` + `updateTerrain(false)` + full vegetation rebuild |
| 6 | Simulation in the close-up | `loop.js` `tick`, `playing && view === 'close'` | **B-02, corrected:** the planetary clock is idled, but the patch is **not**: `patch.step(dt / 4)` runs four times per game-loop iteration while playing. PERF-001 measured 0.76 ms per presented frame at 14 agents and 32.4 ms at 160. The transition harness neither pauses playback nor records it, so this was never excluded. |
| 7 | First rendered frames | `vis3d-loader.js:64` `tick` → `vis3d.js:259–261` | `snapshot()` (per-frame allocations), `surface.frame` (`updateSky`, `updatePlants`, `updateAnimals`, `updateCamera`), then `surface.render` → `renderer.render(scene, cam)` |
| 8 | Resource preparation | inside stage 7's first render only | Three.js creates and links a GL program per distinct material configuration and uploads every geometry and instance buffer on first use; the surface's five materials are new objects per mount (`vis3d-surface.js:29–33`) |

## 4. Candidates, with the corrected verdicts

| ID | Candidate | Mechanism | Status after correction |
| --- | --- | --- | --- |
| H1 | Program preparation | First render builds and links programs for terrain, plants, fungi and animals (all `vertexColors`, fog, two lights) | **High priority.** Credible, not established. B-04: program *creation* does not imply the cost is paid inside `compileShader`/`linkProgram`; drivers may defer it to a status query, resource validation or the first draw |
| H2 | Initial GPU uploads | 4,225 terrain vertices, 13 capacity-sized instance buffers, merged plant/fungus geometries, on first use | **High priority.** Observable through `bufferData`/`bufferSubData`/`texImage2D` counts and timing |
| H3 | Patch construction | Stage 3: 22 agents with brains, languages, persons, folk, lives, disease, up to 50 food items | **Not excluded.** Revision 1 excluded it on the ≈50 ms reading; that reading is withdrawn (§2, B-01), and the harness never recorded whether it ran inside the trigger callback |
| H4 | Patch stepping | Stage 6: four `Patch.step` per iteration while playing | **Not excluded.** Revision 1 wrongly said it does not run. It must be counted, and playback recorded |
| H5 | Deferred or repeated structural construction | Stage 2 + 5 + 7: `enter` may skip `setStructural`; the first real frame may perform it, or perform it again | **Live, newly explicit (B-01).** The single most plausible way for mount-sized work to land inside the long interval |
| H6 | Browser compositing / presentation | First presentation of a second canvas layer (`body.using3d`), layer promotion, paint, commit | **Remains possible.** PERF-002's standing trace put style/layout/paint at 60.6 / 9.4 / 7.3 / 6.0 ms, but over a standing window |
| H7 | Deferred interface work | `legendCard`, `patchCard`, `readouts`, `drawTrans`/`drawScale`/`crumbsBar`, and the `__onView` path scheduled with `setTimeout` by `setView` | **Remains possible.** Recorded by the module, including `__onView` latency relative to the trigger |
| H8 | Garbage collection | ≈5 MB of fresh typed arrays, geometries and colours across stages 2–4 | **Lower priority, not excluded** |

Redundant terrain identity calculation (F-02, corrected separately in PERF-003-A) is **insufficient to explain the
stall**: it is ≈0.47 ms per frame measured in Node, three orders of magnitude short of 550 ms.

## 5. What the evidence excludes, and what it does not

Excluded, with the evidence named:

- **A per-frame cost.** Frames 24–27 return to 16.7–33.4 ms with identical scene content.
- **A rising population effect.** The close-up population is fixed for the descent window (though it must be recorded,
  not assumed — B-02).
- **The full 2D patch repaint** as a contributor: `drawView()` returns before `drawPatch()` when 3D handles the view
  (B-03).
- **Redundant terrain-identity rebuilding** as the cause of a 550 ms interval (magnitude, not measurement).

Not excluded: which callback owned the interval; whether structural construction happened on the mount callback, the
next frame, or twice; whether patch stepping ran; whether the time was JS at all; whether the work is once per page,
once per mount, or per descent. Every one of those is what the module in §6 measures.

## 6. The attribution module

`AI-COLLABORATION/reference/audit-tools/descent-attribution.js`, run through the existing runner and readiness adapter:

```
CPU=4 node tests/serve.js AI-COLLABORATION/reference/audit-tools/descent-attribution.js
# optionally, as the PERF-002 evidence was taken:
AUDIT_MODULE=AI-COLLABORATION/reference/audit-tools/descent-attribution.js node tests/serve.js <readiness-adapter.js>
```

It is one isolated file plus its own mock verification (`descent-attribution-selftest.js`, 36 checks, no browser). It
does not modify `lib/`, the four PERF-002 tools, the canonical self-test, or any production file.

What it records, against the nine points the correction asked for:

1. **Callback entry and exit separately from the stamp.** `requestAnimationFrame` is wrapped; each callback gets
   `{i, t, entry, exit, dur}`, so JS inside a frame and the gap before the next frame are different numbers.
2. **Which loop ran.** Classification is by observed calls, never by captured stacks: a callback that called
   `CloseUp.Patch.prototype.step` is the game loop in the close-up; one that called `Vis3DMath.orbitPoint`/`orbitLayout`/
   `sunDirection` is the 3D presentation path (the loader's `snapshot()` calls them every frame); the run's own sampler
   tags itself; the rest are `other`.
3. **Structural and patch entry points.** `CloseUp.Patch` (constructor, via `Reflect.construct` so `new` and
   `instanceof` keep working), `Patch.prototype.step`, `openPatch`, `setView`, and on `Vis3DSurface`: `terrainWindow`,
   `surfaceStructureKey`, `surfaceEcologyKey`, `reliefKey`, `placeVegetation`, `placeFungi`, `modelSpec`, `tierProfile`.
   Counts are per callback, so H5 is answerable: a structural build appears on the callback that performed it.
4. **Playback and actual stepping.** `__sys()`/`__patch` state before and after each window (`playing`, `speed`, `view`,
   `patch.t`, population, alive, food, lineages), and the real `Patch.step` call count inside the window.
5. **Deferred interface work.** `__onView` is wrapped — it exists at `frame.js:46` and `setView` schedules it with
   `setTimeout` — so its arrival latency relative to the trigger is recorded. `legendCard`, `patchCard`, `readouts` and
   `draw` are timed per callback.
6. **WebGL activity without new synchronization.** `compileShader`, `linkProgram`, `createProgram`, `getProgramParameter`,
   `getShaderParameter`, `getProgramInfoLog`, `getShaderInfoLog`, `bufferData`, `bufferSubData`, `texImage2D`,
   `texSubImage2D`, `useProgram`, `drawElements`, `drawArrays`, `drawElementsInstanced`, `drawArraysInstanced` and the
   page's own `readPixels` are counted and timed per callback. **No** `gl.finish()`, no `readPixels` of the tool's own,
   no forced compilation, no inserted synchronization (B-04).
7. **Profile and trace spanning the descent.** CDP `Profiler` (100 µs) and `Tracing` (`devtools.timeline`, `v8.execute`,
   `blink.user_timing`, `toplevel`, `gpu`) start before the trigger and stop after the window; the raw `.cpuprofile.json`
   and `.trace.json` are preserved, and the trace is reduced to named totals plus the longest main-thread task with its
   heaviest children.
8. **Three descents in a session and one on a fresh page.** Each descent re-enters from the globe with the surface gone;
   the fresh page is created through the same context, waited on with the readiness checks, given the same fixture and
   tile, and closed afterwards.
9. **Equivalent conditions, residual differences named.** The fixture and tile are the same, and the state before and
   after each window is recorded with any difference listed (`equivalence.differences`): population, alive, food,
   `playing`, `speed`, `triangles`, `patch.t`. The residual differences this design cannot remove are stated in the
   result: the three in-session descents share one advancing world; the fresh-page descent runs with a second page open;
   the fresh page has never rendered the surface, so any once-per-page cache is cold there.
10. **Raw results, overhead, limitations.** Per-descent frame arrays, GL counters and `__onView` records are written to
    raw JSON files beside the result; wrapper overhead is measured in the page with a calibration loop and reported as
    `calibration.perCallMicros` rather than assumed; the limits list says which conclusions the method cannot support.

**Reachability is verified before anything is installed.** The module runs in two passes: an inventory (`apply:false`)
that resolves every declared target and installs nothing, then the install, which refuses if a required target is
missing and verifies each wrapper by identity after assignment. Targets that cannot be reached are named with what is
measured in their place (`surface.frame`, `surface.render`, `setStructural`, `makeTerrain`, `makeInstances`,
`makeAnimals` are inside the surface closure). `window.__vis3d.surfaceExit` **does not exist** in the loader's public
interface; the module records that it is absent and does not wrap it, so no zero cost is attributed to it. A missing
target refuses the run rather than producing an inert wrapper that reports nothing.

Reading the result — the module produces evidence, not a verdict. If the long callback's JS time is most of the interval
and the profile's heaviest frames are program or upload code, H1/H2 are supported. If the JS time is near zero while the
trace's longest task is a `GPUTask` or the gap has no trace activity, the work is outside JS and no cause is claimed. If
`terrainWindow`/`placeVegetation` calls appear on the long callback, H5 is supported — which would be the first evidence
that the mount is paid after `setView` returns. If `Patch.step` ran during the window, H4 is in play whether or not it
is the cause. A run that fills none of these is a run that did not locate the stall, and it will be reported as such.

## 7. The four corrections, on the record

| ID | Revision 1 said | Revision 2 says |
| --- | --- | --- |
| B-01 | The trigger's synchronous work fitted in ≈50 ms, so mount and patch construction were excluded; surface mount happens once, in `setMode` | rAF stamps are not entry/exit times and the ≈50 ms is a reading with an unstated assumption; `setMode` uses a retained snapshot and the following `frame()` can skip or repeat `setStructural`. Mount and patch construction are **not** excluded; the module measures them per callback |
| B-02 | `Patch.step` does not run during a close-up because the planet's clock is idled | The planetary clock is idled; the patch is not. Four `Patch.step` calls run per iteration while playing, and the harness recorded neither playback nor step counts. **Not excluded**, and now counted |
| B-03 | The whole 2D patch is repainted behind the 3D canvas | `drawView()` returns before `drawPatch()` when `window.__vis3d.handles(view)`. The patch is not repainted; the remaining interface and overlay work is |
| B-04 | Shader compilation is the leading hypothesis, to be confirmed by timing `compileShader`/`linkProgram` | Program preparation is credible but the cost may be paid later — at a status query, resource validation or draw. The module observes all of those, and adds no synchronization to force the issue |

## 8. Qualification on the record of M1 measurements

A succession register (`COLLAB-001-EVIDENCE-SUCCESSION.md` §3.4) states that no M1 criterion had ever been measured.
That is **too broad** and is qualified here rather than by editing the register. Earlier **baseline** measurements exist,
including failed p99 runs and inconclusive memory comparisons; "never measured" erases work that was done, whatever its
verdict. The accurate statement is narrower:

- No valid PERF-002 acceptance measurement had been completed against the **successor** before the accepted execution.
- That execution has now produced valid measurements against the successor: standing 3D p99 **33.4 ms** (FAIL), profiled
  **33.6 ms** (supporting failure), descent maximum **550.6 ms** (FAIL), geometry lifecycle PASS, heap growth PASS,
  monotonic accumulation PASS, zero browser errors.
- Those are **failures recorded as measurements**, not an absence of measurement. A later failed run must be recorded the
  same way; a later passing run does not erase them.

M1 acceptance remains **withheld**: a failing p99 and a failing descent maximum are not acceptance.

## 9. What this document and the module do not authorize

- No descent optimization, no shader prewarming, no deferred geometry construction, no camera-easing change, no
  speculative fix for H1–H8.
- No change to thresholds, fixtures, tooling, the frozen successor `2b21e91`, simulation stepping, agent behaviour,
  RNG, clock, save format or reference hashes.
- No reduction of organism counts, geometry or visual quality to pass a measurement.
- No claim that PERF-003-A's terrain-identity correction explains the descent. It removes one ≈0.47 ms signature build
  per rendered frame (measured in Node), which is not of the order of a 550 ms interruption.

M1 remains unaccepted. M2–M6 remain held.

## 10. Files, identities and reproducibility

| Item | Value |
| --- | --- |
| Frozen successor production | `2b21e91bb0c05656c61cf00b2b518e388a6a0550` |
| Acceptance-criteria source | `2caed7592d12c417c87a0affb346bd037c8e2f56` |
| PERF-002 successor evidence | `AI-COLLABORATION/renders/collab-001-perf-002-successor-2b21e91/` |
| Raw descent measurement | `transitions-*.json` in that deposit; the 550.6 ms interval is preserved |
| Attribution module | `AI-COLLABORATION/reference/audit-tools/descent-attribution.js` |
| Its mock verification | `AI-COLLABORATION/reference/audit-tools/descent-attribution-selftest.js` (43 checks, no browser) |
| Path references | `input.js:81`; `loop.js` `tick`; `vis3d-loader.js:64,76`; `vis3d.js:221,226,259`; `vis3d-surface.js:18,59,67,118,158,219,283,288,319,334,361`; `closeview.js:68,218,220`; `closeup.js:149,194,270,771`; `frame.js:46` |

Retrieval: `git log --follow -- AI-COLLABORATION/reference/PERF-003-B-DESCENT-STALL-INVESTIGATION.md`.

## 11. The eight implementation corrections (module revision 2)

The Director's corrections to the module were applied together, before any independent execution. Each one changes what
the instrument reports, not what the game does: no production file on this branch is touched by them.

| # | Correction | What the module does now | Coverage |
| --- | --- | --- | --- |
| 1 | Group callbacks by shared rAF timestamp; cut intervals between distinct stamps; attribute callback work by entry/exit; account for work outside callbacks separately | `probeReport` groups frames by stamp and builds one interval per pair of distinct stamps. Each interval carries `owners` (every callback at its opening stamp), `callbacksAtStamp` with each one's own duration, `callbackWork` (the sum actually occupied) and `outsideMs` (the rest: timer work, layout, paint, driver, GPU process). `stamps` and `callbacksPerStamp` are reported so a reader can see how many callbacks a frame carried | Mock: two callbacks at one stamp, a third later → 3 callbacks, 2 stamps, one interval with two owners, 30 ms measured work and 300 ms outside. Also asserted that no single callback owns the interval |
| 2 | Never assign a whole interval to the immediately preceding callback when several share its stamp | The interval's owner is the frame stamp, not a record. `owner`/`ownerFrame` survive only as a compatibility field; `ownerCount`, `ownerFrames` and the per-callback durations are what the result reports | Mock: `maxInterval.ownerCount === 2` and `max(ownerDurs) < d` |
| 3 | Install the production identity guard and explicitly verify the frozen successor; a run on unrelated production is not evidence | `A.productionGuard` is recorded first, then two fatal preconditions: the shipped files equal `2b21e91`, and that commit is an ancestor of HEAD. A run that fails them stops before the fixture, and the refusal names the differing production files, which are also recorded in `measurements.identity` | Node-side preconditions (no browser needed); the refusal path is visible in the result rather than inferred |
| 4 | Verify installation and restoration of all GL wrappers, including inherited methods and markers | Each observed method is resolved to the object that owns it (walking the prototype chain) and wrapped there; the owner and the original are recorded, so restore puts the original back on that object and removes the `__descentAuditWrapped` / `__descentAuditGl` markers by name. Install fails if nothing was wrapped; `probeUninstall` reports `glRestored` and `glMarkersRemoved`, and both the session and fresh-page runs guard them | Mock: `texImage2D`/`bufferData` live on a parent object, are wrapped on it, and are restored on it; `drawArrays` restored on the prototype; marker gone; counts reported |
| 5 | Fresh-page measurements must not be contaminated by a second actively rendering page | Before the fresh page opens, the session page's instrumentation is removed, its 3D layer is switched off and its simulation is paused; the resulting state (`playing:false`, `vis3dActive:false`, `probeInstalled:false`) is recorded and guarded. Residual differences (the page is still open; the fresh page's caches are cold) are listed, not hidden | Guard `fresh-first-page-stopped` |
| 6 | Preserve playback, patch-step counts, fixture identity and the actual tile; restore equivalent initial world state and record what differs | The fixture is re-applied before every descent (`fixture-reloaded-<tag>`, fatal if it fails), its sha1 and byte count are recorded, the tile key is compared with the session's (`fresh-tile-identical`), playback and speed are compared across each window (`playback-preserved-<tag>`), patch-step counts stay in every descent record, and the equivalence record lists any field that changed | Guards above; per-descent `patchStepCalls` |
| 7 | Distinguish cumulative session totals from each descent's own totals | A descent now reports its own `calls` (summed from its frames, `windowCallsMs`), its own `gl` counts, and — separately named — `sessionCalls`, `sessionCallsMs`, `sessionOutsideMs` and `sessionGl`, which accumulate from install | Mock: `windowCallsMs` present and different from `callsMs` |
| 8 | Require fixture, globe, instrumentation, profile, trace and artifact prerequisites in both cases | The fresh page now guards `fresh-page-ready`, `fresh-fixture`, `fresh-tile`, `fresh-tile-identical`, `fresh-globe-3d`, `fresh-globe`, `fresh-install`, `fresh-calibration`, `fresh-profile`, `fresh-trace`, `fresh-artifact`, `fresh-page-uninstalled` and `fresh-gl-restored`; the session descents gained `fixture-reloaded-<tag>`, `playback-preserved-<tag>` and `artifact-<tag>`, and the run's uninstall guard now covers the GL wrappers | Mock: 43 checks pass. The browser run itself is still outstanding: this instrument needs a Chromium this environment does not have (`v_3d*` have the same limitation) |

What the corrections did **not** change: the observation philosophy (no `gl.finish()`, no forced compilation, no
inserted synchronization, no per-call stacks), the criteria (none), the fixture and tile selection, and the preserved
550.6 ms interval, which remains the property of the PERF-002 evidence.

**Status:** the module is corrected and mock-verified (43/43). It has still not been run in a browser, so it produces
no attribution for the descent yet. Because of correction 3 it will refuse to run at all on this branch as it stands —
the branch's production tree differs from `2b21e91` in `vis3d-surface.js`, `tests/run.js` and
`tests/t_terrain_identity.js` — which is the intended behaviour: the run belongs on a checkout whose production is the
frozen successor.

## 12. Execution attempt in the frozen successor checkout

The Director authorized controlled execution: prepare a checkout of the frozen successor, transfer only the audit
tooling, verify identity, keep the guard fatal, run the mock self-test, then run the browser experiment where Chromium
exists — and stop, documenting the failure, if a prerequisite fails.

| Step | What was done | Result |
| --- | --- | --- |
| 1 | `git worktree add ../attr-frozen 2b21e91` (detached; the visual and performance worktrees stay separate, canonical `main` untouched) | `HEAD is now at 2b21e91 Integrate the accepted BOOT-001 startup correction.` |
| 2 | Copied **only** `descent-attribution.js`, `descent-attribution-selftest.js` and `lib/audit.js` from `acc6103` into that checkout. Nothing else, and no production file | `git status --porcelain` there shows exactly `M …/audit-tools/lib/audit.js` and the two new tool files; `productionDirty: false`, `productionUntracked: []` |
| 3 | Verified production identity with the tooling's own `repoState()` | `head 2b21e91…550`, `frozenTarget 2b21e91…550`, `frozenAncestor true`, **`productionMatchesFrozen true`**, `productionDiff { state: 'identical', exitStatus: 0 }` |
| 4 | Guard preserved | The guard is unchanged and still fatal (`precondition`). The only edit inside it is the *target*: `FROZEN_M1` now names the accepted successor `2b21e91`, and the original baseline `2caed75` is kept as `M1_BASELINE` so earlier evidence is never relabelled. No tolerance, criterion or check was relaxed |
| 5 | Mock self-test in the execution checkout | **43 passed, 0 failed** (Node `v24.22.1`), including the identity, shared-stamp attribution, wrapper-ownership and restoration checks |
| 6 | Browser experiment where Chromium is available | **Stopped — no Chromium in this environment.** See below |
| 7–8 | Per-descent windows, shared-frame attribution, outside-callback work, fixture equivalence, instrumentation restoration | **Not produced.** Nothing is reported that the instrument did not measure |
| 9 | Stop and document instead of substituting an environment | Done in this section |

### Why step 6 stopped

- `tests/serve.js` requires the `playwright` module; it was installed (`playwright@1.49.1`) and `chromium-1148`
  downloaded successfully (`PLAYWRIGHT_BROWSERS_PATH=/tmp/pw-browsers`).
- Chromium then refused to launch: `Host system is missing dependencies to run browsers` — the image has no
  `libnss3`, `libatk*`, `libgbm1`, `libasound2` and the rest of the headless runtime.
- Installing them needs root: `sudo npx playwright install-deps chromium` →
  `sudo: The "no new privileges" flag is set, which prevents sudo from running as root`. `apt-get update` /
  `apt-get download` are unavailable in this sandbox (exit 100), so the packages could not even be unpacked locally.
- The chat's cloud browser is **not** a substitute: it is a separate, user-facing browser this harness cannot drive,
  its frame cadence is quantised to 16.7 ms (a 3D-off page medians 66.6 ms), and evidence taken there would not be the
  instrument's output. Per item 9 the run stops rather than producing numbers from an unverified environment.

### What is still outstanding, and exactly what unlocks it

On a machine with Chromium and its runtime libraries, in the frozen checkout:

```
CPU=4 node tests/serve.js AI-COLLABORATION/reference/audit-tools/descent-attribution.js
```

That produces the per-descent windows, the shared-stamp attribution with its `outsideMs`, the fixture and tile
equivalence records, the GL-wrapper installation/restoration report, the CPU profile and the reduced trace. Until it
runs, **no attribution exists for the 550.6 ms interval** and none is inferred here.

## 13. Execution infrastructure (revision B2)

§12 stopped at the browser step because this development host cannot launch Chromium: the pinned browser downloads, but
the system libraries it needs are missing and there is no root to install them. Retrying that installation would spend
another cycle to fail the same way, so this revision does not retry it. It carries the experiment to a host that can run
it, under constraints that keep the evidence honest.

### What was added

`.github/workflows/perf-003-attribution.yml` — a manual (`workflow_dispatch`) job that:

| Requirement | How it is met |
| --- | --- |
| Pinned Playwright/browser environment | `PLAYWRIGHT_VERSION: 1.65.1` (the version the repository's lockfile pins), `npx playwright install --with-deps chromium`; the resolved version is written to `playwright.txt` |
| Frozen checkout at `2b21e91` | a second checkout with `ref: 2b21e91bb0c0…` and `fetch-depth: 0`, then re-verified against the literal SHA before anything runs |
| Tooling from the reviewed revision only | the audit tools are copied from the tooling checkout into `frozen/AI-COLLABORATION/reference/audit-tools`; the job records the copied paths and **fails if any file outside `AI-COLLABORATION` changed** |
| Fatal production-identity guard retained | `lib/audit.js` still names `FROZEN_M1 = 2b21e91…` and every tool installs it. No flag, environment variable or workflow step disables it |
| Mock tests before browser experiments | `self-test.js` runs first and the job stops on a non-zero exit |
| CPU, browser, runner hardware and environment recorded | `environment.txt` (kernel, logical CPUs, CPU model, memory, Node/npm), `playwright.txt`, and `CPU=4` CDP throttling as in the earlier runs |
| Raw traces, profiles and attribution reports retained | `results/**` (frames, traces, profiles, report JSON) plus both logs, uploaded as an artifact with `if: always()` |
| No production changes | the job never writes outside the workspace and never pushes; the copy is confined to `AI-COLLABORATION`, which the guard's diff already excludes |
| No automatic deployment or merge | `permissions: contents: read`, no deploy step, no push step |

A preflight step (`preflight.js`) runs between the self-test and the experiment, so an unusable runner fails in about
fifteen seconds with a named precondition instead of a timeout.

### What a green run would, and would not, establish

It would produce measured attribution for the descent: per-callback entry/exit times, shared-frame grouping, work outside
the callbacks, the GL calls the renderer makes, the profile and the trace — on a machine that can actually run the page.

It would **not** establish equivalence with the environment PERF-002 measured. A hosted runner is a different machine,
with a different GPU (software rendering unless a GPU runner is provisioned), so its timings describe that runner. It
would not resolve PERF-003, accept M1, or move a threshold. The 550.6 ms interval remains the property of the PERF-002
evidence; a run here produces new evidence beside it.

### Status

Committed but **not executed** from this workspace: there is no way to dispatch a workflow from here, and a run needs CI
minutes on the repository. To run it: **Actions → "PERF-003 descent attribution" → Run workflow**, with `descents` (default
3) and `cpu` (default 4). The artifact is `perf-003-attribution-<run id>`.

If a run happens, the result must be read with §12's stop condition still in force: attribution first, optimisations
second, and no M1 claim from a different machine.

## 14. The supported execution path (revision B3)

§13 built the job; this revision answers the question that decides whether it can ever run: **how does a manual
workflow on a non-default branch become dispatchable, without merging experimental production code?**

### The requirement, verified

GitHub's documentation is explicit:

> To trigger the `workflow_dispatch` event, your workflow must be in the default branch.
> — [Manually running a workflow](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow)

> This event will only trigger a workflow run if the workflow file exists on the default branch. … the "Run workflow"
> button will be present if the workflow file exists on the default branch. Once a workflow has run at least once, you
> can dispatch it against any branch or tag via the GitHub API or GitHub CLI.
> — [Events that trigger workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows)

So the branch-only copy on `perf-003-attribution` cannot be dispatched, by the UI or the API. This is a property of the
trigger, not a defect in the job, and it is exactly the deployment issue the auditor identified.

### The smallest infrastructure-only change

**One file, and nothing else.** Branch `perf-003-attribution-landing`, commit `a1f4be9`, based directly on the
canonical `main` revision `be6c610`:

```
.github/workflows/perf-003-attribution.yml
```

- byte-identical to the reviewed copy on `perf-003-attribution` (sha256 `a474912e77c1bd7711d14537605b2edcb0c790001a67c039b74a692fc37ecbc2`);
- `workflow_dispatch` only — no push, pull-request, schedule or release trigger;
- `permissions: contents: read`, no deploy or push step, `if: always()` artifact upload;
- it checks out the frozen successor `2b21e91` itself, so a run started from the default branch measures the same tree a
  run started from the experiment branch would.

No game source, simulation, save format, tool, threshold or reference hash is in that commit. `git show --stat a1f4be9`
is the whole manifest.

**This branch is submitted for separate approval.** It is not merged, and canonical `main` is still at `be6c610` in this
workspace. If the Director prefers the file on `main` by another route (a direct commit, or a PR containing only this
path), the content is the same.

### Running it once the file is on the default branch

Either, in the browser: **Actions → "PERF-003 descent attribution" → Run workflow**, choosing branch
`perf-003-attribution`, `descents` 3, `cpu` 4.

Or, from a machine with repository write access and the GitHub CLI:

```
gh workflow run "PERF-003 descent attribution" \
  --ref perf-003-attribution \
  -f descents=3 -f cpu=4
```

GitHub's note applies: the first dispatch is from the default-branch copy; after a run exists, the same workflow can be
dispatched against `perf-003-attribution` directly. Both paths run the same reviewed file, and both check out
`2b21e91` for measurement.

### What is still unexecuted, and what may not be claimed

- **No run has happened.** This workspace cannot dispatch a workflow, and this revision did not attempt to bypass that.
  There are therefore no attribution numbers, no runner environment record, no traces, and no profiles from this work.
- **No equivalence with PERF-002** may be inferred from the existence of the job, from a green run, or from a fast run.
  A hosted runner is a different machine.
- **No threshold moves.** The 550.6 ms interval stays the property of the PERF-002 evidence, and M1 remains unaccepted
  until a run's evidence is reviewed on its own terms.

A run's report should be read against §12's stop condition: attribution first, optimisation second, and a different
machine's timings are new evidence beside PERF-002's, not a replacement for it.

## 15. Landing verification — what was checked before asking for a decision

The audit recommended authorising the workflow-only landing "subject to confirming its permissions, frozen checkout,
and absence of deployment or canonical game-source modifications". That check has now been run and is recorded in
`PERF-003-LANDING-VERIFICATION.md`, with commands and output:

- the landed file is byte-identical to the reviewed one (sha256 `a474912e…` on both branches);
- one commit, one added file, 145 insertions, zero deletions against `be6c610`, and `main`/`origin/main` still at
  `be6c610`;
- `workflow_dispatch` is the only trigger; `permissions: contents: read`; no `secrets.`, no deploy, no push, no
  self-hosted runner;
- the measurement tree is checked out by commit at `2b21e91…` and re-verified against `FROZEN_SHA` before anything runs;
- the tooling transfer fails the job if it touches any file outside `AI-COLLABORATION`.

Residual risks are listed there rather than dismissed: two actions are pinned by major tag rather than by commit SHA, and
`playwright@1.65.1` is downloaded at run time (pinned, and the only such dependency).

**No run has happened, and canonical `main` has not moved.** Landing remains a Director decision, because GitHub requires
a `workflow_dispatch` workflow to exist on the default branch before it can be dispatched at all. The moment it is
authorised, the commands in §14 are the whole of the work.
