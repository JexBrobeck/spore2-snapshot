> **Archived copy.** This file is the authoritative record of the PERF-001 read-only investigation, archived under
> COLLAB-001. The investigation text follows unmodified from revision 4, which incorporated all five auditor
> corrections; the artifact bookkeeping lines of the original are omitted and nothing else is changed.
>
> | Field | Value |
> |---|---|
> | Title | VISUAL-002 M1 — PERF-001 Read-Only Investigation |
> | Path | `AI-COLLABORATION/reference/VISUAL-002-M1-PERF-001-INVESTIGATION.md` |
> | Revision | 4 (2026-12-01), including the auditor corrections recorded in §10 |
> | Implementation SHA | `2caed7592d12c417c87a0affb346bd037c8e2f56` (M1 frozen target of the investigation) |
> | Documentation commit | Reported in the delivery message for this archive; recoverable with `git log --follow -- AI-COLLABORATION/reference/VISUAL-002-M1-PERF-001-INVESTIGATION.md` |
> | Approval status | **Accepted with qualifications** by the Independent Auditor; an investigation record, not a change proposal. No optimisation is authorized by it. |
> | Outstanding | Runtime attribution (Codex): live population, playback state, a frame profile and a GPU capture are still missing. F-13 retention is unresolved. |
> | Scope note | CPU-side only. No browser, WebGL or GPU capture was available in the environment that produced it, and no pixels were observed. |

---

# VISUAL-002 M1 — PERF-001 Read-Only Investigation

**Classification:** Investigation only — no code, documentation, diagnostics or thresholds were changed.
**Frozen target:** `2caed7592d12c417c87a0affb346bd037c8e2f56` (M1). Repository HEAD at investigation start: `2b9dcba` (documentation commits only; `git diff --stat 2caed75 HEAD -- vis3d*.js` is empty).
**Method:** source reading of the frozen files, plus read-only Node micro-benchmarks of the pure functions and the frame recorder on this machine. No browser, no WebGL, no GPU capture and no running-page profile were available in this environment.

## 1. What this report can and cannot establish

| | Status |
|---|---|
| Source paths, call order and per-frame work | Established by reading the frozen files |
| CPU cost of the pure per-frame functions and the recorder | Measured (Node 24.22.1, this VM's CPU) — a partial subset, **not** total M1 cost (§4) |
| CPU cost of the close-up simulation step | Measured against the repository fixtures, with playback paused and running |
| Attribution of the reported p99 (50.1 ms) and max (100.1 ms) | **Not established** — two inputs are missing: live population and playback state (§2) |
| GPU cost (draw calls, overdraw, uploads) | **Not established** — no GPU capture possible here |
| Allocation counts and garbage volume | Established from source and measured heap deltas |
| Retention vs. uncollected garbage in the ~25 MB sample | Release paths established; **absence of a leak is not established** — requires post-GC retained measurement (F-13) |

Every Node figure below is a CPU time on this VM, not a frame time on the reporting device. Treat them as ratios and upper bounds for the functions named, never as measurements of the user's hardware.

## 2. The two variables the benchmark record lacks: live population and playback state

The brief records p99 50.1 ms and max 100.1 ms, and Codex's workload: 260 plants, 60 fungi, **10 visible animals**, 20 draw calls and 54,813 triangles. Two variables are still missing, and together they decide the answer: the number of **live simulated agents**, and whether **playback was running**.

The first draft of this report proposed `surfaceInfo().animals` as the live count. That was wrong, and the auditor's correction is accepted: `vis3d-surface.js:369` returns `renderedAnimals` — the number of animals *submitted for rendering*, not the number living on the tile. The existing diagnostic already exposes all three numbers (`vis3d-surface.js:372–380`):

```js
const d = window.__vis3d.surfaceDebug();
({ simulated: d.agents, rendered: d.animals, hidden: d.hidden })
```

Ten rendered animals can coexist with a much larger simulated population: an agent outside the visible crop is stepped every frame but never submitted (`vis3d-surface.js:236`), and is counted in `hidden`, not in `animals`.

That matters twice over. `__vis3d.bench()` samples `requestAnimationFrame` intervals, so it measures the **whole frame**: close-up simulation, 2D overlay and HUD, 3D JavaScript, GPU submission, compositing and GC. And the four close-up steps at `loop.js:38–39` run only when `playing && view === 'close'`. With playback paused, `Patch.step` is never called and cannot contribute a millisecond to the measured frame. Measured on a repository fixture:

| Condition | `patch.step` ×4 per presented frame |
|---|---|
| Paused, any population | **0 ms** — the step is not called (`loop.js:38`) |
| Playing, 14 live agents (a real fixture tile) | **0.76 ms** |
| Playing, 160 live agents (the tier cap) | **32.4 ms** (single step: 6.5 ms) |
| Playing, ~10 live agents | not measured; ≤ 0.76 ms, bounded by the 14-agent measurement |

With playback paused, or with about ten live agents, the close-up simulation is **not** a plausible explanation for a 50.1 ms p99 — it is either absent or well under a millisecond. It becomes a credible explanation only if the hidden population was large while playback ran.

The recorded 10 visible animals and 20 draw calls settle neither question. Twenty draw calls is itself what a light tile produces: `updateAnimals` submits only the categories a body plan uses (`vis3d-surface.js:245–263`), so a handful of animals yields one or two draw calls for animals on top of terrain, water and vegetation. The workload record neither confirms nor excludes a large simulated population.

The auditor's rejection of the draft's "most likely source, by a wide margin" is accepted. F-01 is a credible hypothesis and a real scaling limit; it is not an established bottleneck.

**Therefore:** obtain `__vis3d.surfaceDebug()` — `agents`, `animals`, `hidden` — together with the playback state, **before and after** each run and **outside** the timed interval (a snapshot allocates ~8,800 objects and costs ~1 ms per call, F-11). Until both variables are recorded, no attribution is possible — including this report's.

## 3. Findings, ordered by measured cost in the M1 surface path

| ID | Location | Mechanism | Severity | Confidence | Kind |
|---|---|---|---|---|---|
| F-01 | `loop.js:39`, `closeup.js:771`–`1180` | Close-up sim: 4 steps/frame when playing, O(N²) sensing passes | High *if* playback ran with a large population | High (cost measured) / attribution unresolved | Hypothesis — scaling concern |
| F-02 | `vis3d-surface.js:228`, `vis3d-surface-core.js:reliefKey` | Terrain identity string rebuilt every frame (~50 KB garbage, 0.41–0.55 ms) | High for the measured M1 subset | High (measured) | Demonstrated unnecessary work |
| F-03 | `vis3d-frame-record.js:53–64, 88` | `copySpec` per agent per frame: 4 objects/agent | Medium | High (measured) | Demonstrated allocation, isolation justified |
| F-04 | `vis3d-frame-record.js:113–118` | `submit` copies 32 doubles per instance per frame | Medium | High (measured) | Demonstrated cost, currently justified |
| F-05 | `vis3d-surface.js:265–268` | All 13 animal buffers re-tagged for upload every frame, whatever their count | Medium | High (uploads) / unverified (GPU cost) | Confirmed inefficiency |
| F-06 | `vis3d-surface.js:288–295, 118–157` | Any ecology-key change disposes and rebuilds every plant/fungus mesh | Medium (spikes) | High (source) | Potential spike source |
| F-07 | `vis3d-surface.js:274–286` via `enter` | Whole surface built synchronously in one frame | Medium (descent spikes) | Medium-high (mechanism) / low (magnitude) | Needs transition profiling |
| F-08 | `vis3d-surface.js:223–230, 306–319`; `vis3d-loader.js:39–55` | Per-frame small-object churn | Low-medium | High (source) | Demonstrated, lower priority |
| F-09 | `vis3d-surface.js:104–105` | Descriptor cache keyed by `sp.id`; geometry cache keyed by traits | Low (perf) / Medium (staleness) | Medium-high | Unproven correctness risk |
| F-10 | `vis3d-surface.js:226` | `states` never pruned; bounded per surface | Low | High | Demonstrated, harmless |
| F-11 | `vis3d-frame-record.js:146` | `snapshot()` allocates ~8.8k objects, ~1 ms — debug only | Low in production | High (measured) | Acceptable on demand |
| F-12 | `vis3d.js:207, 247` | Full planet texture (8.4 MB ImageData) rebuilt per year change | Medium (general GC) | High | Valid, outside M1 |
| F-13 | `vis3d-surface.js:336, 382–386` | ~2.3 MB churn per entry/exit; dispose paths verified, retention unproven | Unresolved | High (churn) / Medium (leak) | Plausible explanation; leak not excluded |
| F-14 | `vis3d-models.js:101` | Module geometry cache never disposed; `disposeCache()` has no callers | Low | High | Acceptable bounded cache |

## 4. Measured CPU cost of selected M1 functions (partial microbenchmark)

These are the pure functions and recorder operations the surface calls every frame, timed in Node at two population sizes (largest descriptor, 17 parts per animal). They are **not** total M1 JavaScript cost: Three.js `Matrix4.compose`, `setMatrixAt` and `setColorAt` work, vegetation animation, `renderer.render`, buffer uploads, browser compositing and GPU execution are all outside this measurement.

| Work | 14 agents | 160 agents |
|---|---|---|
| `reliefKey(win)` inside `recorder.begin` | 554 µs | 413 µs |
| `surfaceStructureKey` + `surfaceEcologyKey` | ~18 µs | ~18 µs |
| recorder `begin` + `agent` + `submit` + `meshCounts` | 60 µs | 303 µs |
| `agentPose` per agent | 15 µs | 31 µs |
| `patch.agents.filter(a => a.alive)` | 0.7 µs | 3.9 µs |
| **Measured subset total** | **≈ 0.63 ms** | **≈ 0.75 ms** |

`reliefKey` is **65–73 % of this measured subset** at both populations. Against the 33 ms desktop target the subset is ≈ 1.9 %; against the reported 50.1 ms p99 it is ≈ 1.3 %. Those are statements about the functions measured, not about M1's whole cost, and they are the reason the leading candidate is F-02 rather than anything larger.

## 5. Detailed findings

### F-01 — The close-up simulation runs four quadratic passes per presented frame

**File / function:** `loop.js:38–39` (`tick`, close-view branch) → `closeup.js:771–1190` (`Patch.step`).
**Lines:** `closeup.js:826` (food scan inside the agent loop), `837`, `1071`, `1120`, `1157`, `1176` (agent-in-agent scans); `loop.js:39` runs the step four times, **only when `playing && view === 'close'`**.
**Mechanism:** each `step` visits every live agent and, for each, scans every other live agent (and every food item) — several O(N²) passes per step, four steps per frame. Cost grows with the square of the population while the frame budget is fixed, and with playback paused the cost is zero.
**Measured (this VM):** 14 alive → 0.76 ms per presented frame; 160 alive → 32.4 ms per presented frame (6.5 ms for one step); paused → no call at all.
**Severity:** potentially high, entirely conditional on the two unrecorded variables. The record of 10 rendered animals does not bound the simulated population. **Confidence:** high for the cost and the scaling; **attribution to the 50.1 ms p99 is unresolved** (in the auditor's terms: a credible hypothesis, not an established bottleneck).
**This is not M1 code.** VISUAL-002 added rendering over a close-up that already did this. It is included because the reported numbers were collected inside this loop and cannot be interpreted without it.
**Confirm:** record `surfaceDebug()` (`agents`, `animals`, `hidden`) and the playback state before and after each run; then a DevTools Performance profile of the standing tile, where `Patch.step` appears under the `tick` task when playback is running. No source change needed.

### F-02 — `reliefKey` is rebuilt every frame and is the largest M1 per-frame cost

**File / function:** `vis3d-surface.js:228` (`recorder.begin({ …, winKey: S.reliefKey(win) })`) → `vis3d-surface-core.js:156–160`.
**Mechanism:** `reliefKey` quantises all 4,225 window samples into a new array and joins them into one string. It produces **37,465 characters** and ~50 KB of garbage per call. It exists only to let the recorder prove that a snapshot belongs to the window it was built against — an identity check, not rendering data — yet it is recomputed unconditionally, once per frame, for every animal frame. At ~50 KB per frame that is ≈ 1.5 MB/s at 30 fps, 3.0 MB/s at 60 fps and 6.0 MB/s at 120 fps (≈ 90 / 180 / 360 MB per minute) of transient allocation: churn, not retention.
**The renderer already holds the value it needs.** `terrainKey` is assigned from the same function during structural setup (`vis3d-surface.js:283`) and updated only when the relief window genuinely changes (`:292`), so a per-frame call could read an existing identity rather than rebuild one. Any such change must keep the independent freshness check on the diagnostic path — the recorder's staleness test is what proves a snapshot belongs to its window.
**Measured:** 409–554 µs per call; 600 calls allocate ≈ 30 MB (≈ 50 KB/frame) before collection.
**Severity:** high for the measured M1 subset (65–73 % of it; ~1.7 % of a 30 fps budget, ~0.8 % of the reported 50.1 ms p99). **Confidence:** high — the call site is unconditional and the cost is measured. This is the auditor's leading optimisation candidate.
**Confirm:** Allocation sampling for large strings/arrays while standing still (the 37 KB strings lead the sample), or a `performance.mark` pair around line 228 (needs authorisation).

### F-03 — The recorder deep-copies each agent's species object every frame

**File / function:** `vis3d-frame-record.js:53–64` (`copySpec`), called from `:88` (`inSp[i] = copySpec(a.sp)`), driven by `vis3d-surface.js:232` (`recorder.agent(a)`).
**Mechanism:** for each live agent, every frame, a fresh spec object is allocated plus a copy of `L`, a copy of `g` and a `slice()` of `color` — four objects per agent per frame, for data that is immutable for the life of the species record. At 160 agents that is 640 objects/frame (~38,000/s at 60 fps); at 14 agents, 56/frame.
**Measured:** 120 µs, ≈ 45 KB per frame at 160 agents (≈ 10 µs at 14 agents).
**Severity:** medium as GC pressure; the copies are what lets the verifier rebuild a descriptor independently, so this is a design cost, not a bug. **Confidence:** high (measured, and the copy is unconditional).
**Confirm:** DevTools Allocation sampling while standing still; `copySpec` frames will carry the object volume.

### F-04 — Instance recording copies 32 doubles per instance, per frame

**File / function:** `vis3d-frame-record.js:100–121` (`submit`), called from `vis3d-surface.js:259`.
**Mechanism:** each submitted part writes 16 local and 16 world values through unary `+` into two preallocated `Float64Array`s of 6,144 × 16 — 98,304 doubles each. The source values are `Float32Array` (matrices) and `Float64Array` (local), so the extra precision is manufactured. Both buffers together are 1.57 MB and are reallocated for every surface instance.
**Measured:** 303–316 µs per frame at 2,720 instances; 60 µs at 238 instances (a 14-agent patch); 388 µs for `submit` alone at 2,720.
**Severity:** medium (largest recorder cost after F-02's caller-side key). **Confidence:** high.
**Confirm:** the recorder's own `caps` are fixed, so `instances` per frame is available from `surfaceDebug().frame.instances`; compare with a profile of `submit`.

### F-05 — Every animal buffer is re-tagged for upload each frame, whatever its count

**File / function:** `vis3d-surface.js:265–268` (the `for (const t of ANIMAL_PARTS)` loop after `updateAnimals`).
**Mechanism:** `m.instanceMatrix.needsUpdate = true` and `m.instanceColor.needsUpdate = true` are set for all 13 categories on every frame, including categories whose `count` is 0 for the current body plans. Setting the flag increments the attribute version, so Three.js re-uploads the whole capacity-sized buffer (not the used prefix): ≈ 262 KB of matrices and ≈ 49 KB of colours per frame at the 4,104-instance capacity. Nothing compares the new matrices with the old ones, so a standing animal — the exact condition measured — re-uploads identical bytes every frame.
**Severity:** medium: pure waste, plus driver time on mobile GPUs and a per-frame loop over every object in `WebGLObjects.update`. **Confidence:** high that the uploads happen (vendored Three: `WebGLObjects` updates a mesh's instance buffers whenever `render.frame` differs and the version changed); medium on how much of the p99 they explain.
**Confirm:** Spector.js / WebGL inspector capture of one frame (count `bufferSubData` calls and bytes), or `renderer.info.render.calls` flapping versus a frame where `needsUpdate` is skipped.

### F-06 — Any ecology change disposes and rebuilds all plant and fungus meshes

**File / function:** `vis3d-surface.js:288–295` (`syncEcology`) → `:118–157` (`makeInstances`); key from `vis3d-surface-core.js:162–167` (`surfaceEcologyKey`).
**Mechanism:** the ecology key includes a quantised relief window, biome, productivity, mean temperature and **every present species' cover to 0.001**. On any change, `makeInstances` drops all plant and fungus `InstancedMesh` objects, re-runs `placeVegetation`/`placeFungi`, reallocates each mesh, and creates two `THREE.Color` objects per instance (`:132`, `:149`).
**Measured:** the placement functions alone are 122 µs; the mesh/geometry rebuild that follows is far larger but needs Three.js and a GPU, so it is not measured here. **Entry** cost measured separately: `terrainWindow` 112 µs.
**Severity:** medium — a spike source, not a steady cost. In close view the planet is paused (`loop.js:32`, `Clock.idle()`), so the key is normally stable and the rebuild happens at entry; it also fires on any returned-from-step, season or climate change while the surface stays mounted.
**Confidence:** high for the behaviour (source); open question whether it fires during the measured window. **Confirm:** a counter inside `makeInstances` (needs authorisation) or a Performance trace showing geometry construction between frames.

### F-07 — The whole surface is constructed synchronously inside one frame

**File / function:** `vis3d-surface.js:274–286` (`setStructural`), reached from `:333–335` (`enter`) and `:341` (`frame`).
**Mechanism:** one call creates a 65×65 `PlaneGeometry`, rotates it, writes every vertex height (`heightAtWorld` per vertex, each allocating a `gridAt` object), calls `computeVertexNormals`, then loops all 4,225 vertices again for colour; builds the water plane; places and builds up to 9 instanced vegetation meshes with per-species merged geometry; builds 13 animal `InstancedMesh` objects (`:157–171`), each pre-setting 16 floats for its whole capacity (4,104 matrices); rebuilds every species descriptor; and allocates the recorder's 1.57 MB of typed arrays. All of it lands in the frame in which the view switches to `close`.
**Measured sub-parts:** `placeVegetation` + `placeFungi` 122 µs, `terrainWindow` 112 µs, recorder allocation ≈ 1.57 MB (`2 × 6144 × 16 × 8`). Geometry construction itself is not measured here.
**Severity:** medium — a plausible contributor to the reported **max 100.1 ms** (a single long frame), not to p99. **Confidence:** medium-high on mechanism, low on magnitude.
**Confirm:** Performance trace of the first frame after entering close view; compare with the second frame.

### F-08 — Small per-frame allocations across the surface and the loader

**Files / lines:**
- `vis3d-surface.js:223` — `patch.agents.filter(a => a.alive)` allocates a new array every frame.
- `vis3d-surface.js:234` — `S.agentPose` returns a fresh object per agent per frame, and internally `patchToWorld` (`vis3d-surface-core.js:120`) and `gridAt` (`:102`) each allocate an object, so ~3 objects per agent per frame.
- `vis3d-surface.js:229–230` — a fresh `counts` object, a `THREE.Matrix4` and a `THREE.Color` per frame; `:269` another `finished` object.
- `vis3d-surface.js:306–319` — `updateSky` calls `S.mix` twice, each allocating a 3-element array, plus per-frame `setRGB` work on background/fog/lights.
- `vis3d-loader.js:39–55` — `snapshot()` allocates per frame: `orbitLayout` (one object per body), `orbitPoint`, a `sunDirection` object, an array from `B.map(...)` whose `bodyColor` (`render.js:26–31`) allocates the colour array plus four `mix` temporaries per body, and the snapshot object itself.
**Measured share:** `agentPose` 15 µs (14 agents) / 31 µs (160); `filter` 0.7 / 3.9 µs. Small individually; the sum is a few hundred allocations per frame at realistic populations.
**Severity:** low-medium (GC pressure, no single hot spot). **Confidence:** high from source.
**Confirm:** Allocation sampling over a 10 s standing period; the profile should be dominated by F-02 and F-03, with these as background.

### F-09 — Two caches with different keys: the descriptor cache can serve a stale descriptor

**File / function:** `vis3d-surface.js:104–111` — `formKey` (geometry cache key) includes `sp.id`, `JSON.stringify(sp.L)`, `leafType`, `mode`, `diet`; `specFor` (descriptor cache) is keyed by `sp.id` alone.
**Mechanism:** if a lineage's traits change while the same surface instance is alive, `geoFor` computes a new key and rebuilds geometry — from the *old* descriptor returned by `specFor`. `formKey` also JSON-stringifies `sp.L` on every call.
**Severity:** low for performance (only on `makeInstances`), medium as a staleness risk for the visual contract. **Confidence:** medium-high from source; not observed at runtime here.
**Confirm:** in the page, mutate `planet.animals[i].L` for a species present on the tile, force `syncEcology`, and compare `surfaceInfo().geometries` and the rendered silhouette before/after.

### F-10 — Animation state is retained for the surface's whole life, never pruned

**File / function:** `vis3d-surface.js:226` — `states` is cleared only when the patch object identity changes; `:233` creates entries for new ids.
**Mechanism:** dead agents keep their entry; the map is bounded by the number of distinct agent ids seen in one close-up session (hundreds at most) and is released with the surface. On re-entry the map is empty, so the first frame treats every animal as stationary (no visual penalty beyond one frame of gait restart).
**Severity:** low. **Confidence:** high — no unbounded growth path exists.
**Confirm:** not necessary; `states.size` versus live count would show it.

### F-11 — The diagnostic snapshot is expensive, but only on demand

**File / function:** `vis3d-frame-record.js:146–176` (`snapshot`), reached from `vis3d-surface.js:372–380` (`debug`) and `vis3d.js:332`.
**Mechanism:** allocates one input object (plus a `copySpec`) per agent, and for every submitted instance two 16-element arrays plus an object — ≈ 8,800 objects and ≈ 2,720 × 32 values per call.
**Measured:** ≈ 0.99 ms per call at full capacity.
**Severity:** low in production — grep shows no per-frame caller; `tests/v_3d_surface.js` and `tests/t_vis3d_surface_render.js` poll it. It would be severe if a HUD or observer polled it per frame. **Confidence:** high (measured; callers enumerated).
**Confirm:** already answered by the call-site audit.

### F-12 — The globe texture is rebuilt whole on every year change

**File / function:** `vis3d.js:247` (condition on `P.year !== lastYear`) → `:207–214` (`refreshTextures`) → `:35–53` (`surfaceTexture`) and `:55–73` (`cloudTexture`).
**Mechanism:** every new year allocates a fresh canvas, an `ImageData` of 2048 × 1024 px (8.4 MB at high tier, 4.2 MB mid, 1 MB low), fills it per pixel and uploads a new `CanvasTexture`; the previous texture is disposed. This is VISUAL-001 globe code and not on the close-view path (in `close` the planet is paused, so the year does not advance), but it is a large, periodic garbage source during ordinary play and a candidate for the general GC pressure the brief mentions.
**Severity:** medium for general GC pressure; none for the standing tile. **Confidence:** high. **No accumulation:** the previous texture is disposed on each rebuild.
**Confirm:** Allocation-sampling during normal globe play; `renderer.info.memory.textures` should stay flat while the heap saw-tooths.

### F-13 — Entry/exit churn is consistent with the 25 MB sample; retention is unresolved

**Files:** `vis3d.js:311–334` (surface creation/destruction), `vis3d-surface.js:336` (`exit`), `:382–386` (`dispose`), `:297–304` (`clearContent`), `:112–116` and `:173–177` (`dropPlants`, `dropAnimals`).
**Mechanism:** each entry builds a new surface: 5 materials, a scene, terrain/water geometry, up to 9 vegetation meshes plus merged geometries, 13 animal `InstancedMesh` objects with capacity-sized instance buffers, and the recorder's 1.57 MB of typed arrays — roughly 2–2.5 MB of fresh objects. Exit calls `dispose()`, which disposes materials and scene children, disposes every cached plant/fungus geometry (`releaseGeo = true`), disposes terrain and water geometry, and disposes each `InstancedMesh`.
**Release is real, not nominal:** in the vendored Three.js, disposing a geometry removes its GPU buffers (`WebGLGeometries` listens for the geometry's `dispose`), and `InstancedMesh.dispose()` dispatches the event whose handler — installed on first render in `WebGLObjects.update` — removes `instanceMatrix` and `instanceColor`. `renderer.info.memory.geometries` therefore stays flat, matching the reported "no monotonic geometry or texture accumulation".
**What this does and does not establish:** 20 cycles × ~2.3 MB ≈ 46 MB of allocation against a sampled ~25 MB of growth is **consistent with** lazy collection. It is equally consistent with a slow retained growth compounding on top of it, and source inspection of explicit disposal cannot tell the two apart. Absence of a leak is **not** established here; only a post-GC retained-heap measurement from equalised start and end states can settle it. **Confidence:** high for the churn size; medium/unresolved for leak status.
**Confirm:** repeat the 20-cycle campaign with comparable starting and ending view states, a warmed-up browser, natural GC behaviour recorded, and a controlled post-GC retained measurement (Heap Snapshot after two full cycles, plus `performance.measureUserAgentSpecificMemory()` where available). Preserve the original failed measurement.

### F-14 — The unit-geometry cache is never disposed and its disposer has no callers

**File / function:** `vis3d-models.js:5–51` (`cache` / `unit()`), `:101–104` (`disposeCache`).
**Mechanism:** shared unit geometries live for the lifetime of the module; `disposeCache()` exists but is called nowhere in the project. Bounded (one geometry per shape × detail level, ~26), so it is reference retention, not growth.
**Severity:** low. **Confidence:** high (call-site grep).

## 6. Areas inspected where no source defect was found

| Area | Result |
|---|---|
| Event listener registration/removal | All listeners are registered once per page/module, never per entry: `vis3d-loader.js` (pointer, wheel, click-capture, resize, button, one `ResizeObserver`) at script load; `vis3d.js:344–345` (`webglcontextlost`/`restored`) inside `create()`, which runs at most once because the loader keeps `mod` and refuses to retry after `cap.failed`. No listener references a surface. Nothing accumulates across entry/exit. |
| Scene and mesh reference retention | `dispose()` drops every mesh, geometry and material it owns; the surface object itself is nulled by `surfaceExit()` (`vis3d.js:333`). The only retained geometry is the module-level unit cache (F-14) and `plantCache` while a surface lives, both released at exit. |
| Geometry / texture accumulation | None found; dispose events reach the GPU buffer bookkeeping (F-13). |
| Matrix/colour correctness of the per-frame writes | `poseMatrix` reuses module-scope temporaries; no per-part allocation. The only per-frame waste is the unconditional upload flag (F-05). |
| Terrain recalculation frequency | Correct: heights and colours are recomputed only on a structural rebuild or a genuine window change (`updateTerrain(false)` inside `syncEcology`), not per frame. |
| Vegetation update frequency | Per-frame by design (sway animation), 320 instances at high tier, scratch objects reused. Cheap; not a finding. |
| `exit()` lifecycle | `exit()` (`vis3d-surface.js:336`) is not reachable from the page: the loader calls `surfaceExit()` → `dispose()`. The two paths differ only in that `exit()` retains the scene; dead code, no cost. |

## 7. Source-visible GPU cost that this environment cannot measure

These are properties of the frozen code, not measured facts, and they belong to the renderer rather than to any allocation:

- Every mesh has `frustumCulled = false` (terrain, water, plants, fungi, animals), so all ~26 draw calls and every instance are submitted each frame regardless of camera.
- The water plane is a full-tile transparent `MeshStandardMaterial` with `depthWrite: false` (`vis3d-surface.js:33`, `:102–110`), drawn over the whole view: full-frame overdraw on every frame.
- All materials are `MeshStandardMaterial` with `vertexColors` and `flatShading`; on a low-end mobile GPU that is the most expensive built-in material, and the tier system only reduces plant counts and grid density, not the material model.

A GPU frame capture (Spector.js) is the only way to turn these into numbers; the reported "desktop 5/10 mobile 3/10 UI" impressions are not a substitute.

## 8. Proposed confirmation order (no changes made; needs authorisation to act)

1. **Population and playback, free:** record `__vis3d.surfaceDebug()` (`agents`, `animals`, `hidden`) and whether playback is running, before and after each run, outside the timed interval. These two facts decide every other line.
2. **Separate 3D from everything else, free:** `bench()` on the same tile, then `window.__vis3d.disable()` and the same bench on the flat 2D close-up — both paused and running.
3. **Attribute the frame, free:** a DevTools Performance recording of the standing tile for 10 s; read `Patch.step`, `updateAnimals`, `render`, DOM work (`patchCard`, every 6th frame — `loop.js:39`, `closeview.js:163`) and GC.
4. **Attribute the garbage, free:** Allocation sampling for 10 s; the 37 KB `reliefKey` strings should lead, with `copySpec` objects behind them.
5. **Attribute the GPU, free:** Spector.js capture counting draw calls, `bufferSubData` bytes and overdraw.
6. **Memory lifecycle:** the 20-cycle campaign repeated with equalised states and a post-GC retained measurement (F-13).
7. **Transitions:** descent and climb-out timed separately from standing-tile performance.
8. **Only if 1–7 name a source defect:** instrument one call site with `performance.mark` — a code change, therefore authorised work, not this report.

## 9. Disposition

Nothing was modified. No file was created, edited or deleted in the repository; the frozen target is unchanged and M1 remains frozen at `2caed75`. M2–M6 remain held. No diagnostic was disabled, no threshold adjusted and no optimisation implemented or proposed as work.

Of the twelve areas named in the brief: one produced demonstrated unnecessary work inside M1's own files with a measured cost and an existing mechanism for avoiding it (F-02, reusing `terrainKey`), two produced measured recorder costs whose isolation is currently justified (F-03, F-04), five produced demonstrated waste or spike sources (F-05–F-08, F-12), two remain hypotheses needing runtime evidence (F-01's attribution, F-06's firing rate, F-09's reachability), one is unresolved on retention (F-13), and three were investigated and found sound (event listeners, scene retention, terrain recalculation frequency).

The reported p99 is not attributable from source alone. The candidate with the largest measured cost is the quadratic close-up simulation in `loop.js`/`closeup.js` — outside VISUAL-002 M1 — but it can only be responsible if playback ran with a population far larger than the ten rendered animals, and that is not established.

## 10. Auditor corrections incorporated

*2026-12-01 · Freebuff*

The independent audit accepted this investigation with five qualifications. Each is recorded here, with what changed in this report. No implementation was authorised, and none was performed.

| Qualification | Disposition in this revision |
|---|---|
| `surfaceInfo().animals` counts rendered animals, not live simulated agents | **Corrected.** §2 states the distinction and points at `surfaceDebug()` for `agents`, `animals`, `hidden`; the draft's recommendation is withdrawn. |
| Ten visible animals are already on record; playback state must be established | **Corrected.** §2 now begins from Codex's workload record (260 plants, 60 fungi, 10 visible animals, 20 draw calls, 54,813 triangles) and the cost table includes the `playing && view === 'close'` gate. |
| The CPU figures are a partial subset, not total M1 JavaScript cost | **Corrected.** §4 retitled and re-scoped; the totals are labelled "measured subset". |
| Explicit disposal and allocation churn do not prove absence of a leak | **Corrected.** F-13 separates "released by source" from "retained after GC", and its confirmation method is the controlled post-GC measurement. |
| F-02 is the leading M1 candidate, aided by the existing `terrainKey` | **Accepted and expanded.** F-02 records the allocation rate at 30/60/120 fps and names the existing identity (`vis3d-surface.js:283`, `:292`) that a future correction could reuse without weakening staleness detection. |

One claim was withdrawn outright: the draft's closing assertion that the quadratic simulation was the most likely cause "by a wide margin". It is a hypothesis with a strong scaling curve and no established attribution, and §2, F-01, the findings table and §9 now say so.

What stands unchanged: the per-frame call sites, costs and allocation volumes in F-02 through F-08 and F-12; the investigative result that listeners, scene references and terrain recalculation are sound; and the boundary that none of this is evidence about GPU pixels. Nothing here is a recommendation to implement, and the recorder's capacity, the diagnostic contract and the simulation were not touched.

M1 remains frozen at `2caed75`. M2–M6 remain held.
