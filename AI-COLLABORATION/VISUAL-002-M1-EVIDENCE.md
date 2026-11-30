# VISUAL-002 M1 — evidence collection instructions

**Candidate:** the commit that adds the surface (`vis3d-surface-*.js`); the delivery report records its exact SHA.
**Status:** implementation candidate. Not accepted. The developer-side page gate could not launch in the Freebuff
environment (Playwright host libraries absent, no root), so no browser result is claimed here.

## 1. Developer-side results already obtained

```
node tests/run.js --full --only t_loadorder,t_saves_model,t_determinism,t_shape,t_extinct_cause,t_vis3d,t_vis3d_surface
```

7/7 tests, **204 checks, 0 failed** (2026-11-30), before the audit corrections. After the corrections: 5/5 tests,
**120 checks, 0 failed**, including `t_vis3d_surface` (54 checks) and `t_vis3d_surface_render` (10 checks, which runs
the Three.js animal-scene path in Node). The latter covers the two P1 audit findings: part-matrix argument wiring and
the per-frame rendered count. The ecology key now covers all 81 relief samples in the 9×9 window; animal batching is
13 shared part categories, with category sums of 132k/26 high and 87.6k/23 low.

Syntax: `node --check` on the classic scripts; `node --input-type=module --check` on the ES modules; `git diff --check`.

## 2. Independent desktop run (Codex)

From a clean clone at the candidate SHA:

```
npm ci                     # only if node_modules is absent; never change the lockfile
node tests/run.js --full   # full model regression
CHROME_ARGS="--no-sandbox --disable-dev-shm-usage" node tests/serve.js tests/v_3d_surface.js
CHROME_ARGS="--no-sandbox --disable-dev-shm-usage" W=1400 H=850 node tests/serve.js tests/v_3d_surface.js
```

A pass requires the runner's final `N passed, 0 failed` line and `page errors: none`. A launch failure is **not run**,
not a pass. Record browser version, OS, GPU and the exact command.

## 3. Reaching the surface (desktop and phone)

1. Open the game and press **3D** (right-hand controls).
2. In the globe view, double-click/tap a land tile, or zoom in with the wheel/＋ until the view hands over.
3. The eased descent runs for about 1.15 s into the living tile.
4. Drag to orbit, wheel/＋ to move closer, wheel/－ at the closest point to climb back out (the 2D map returns).
5. Press **3D** off at any point to restore the 2D close-up. That is the fallback path and must be checked.

## 4. Screenshot matrix

Save under `tests/results/visual-002-m1/` with these names. Use the richest real tile the world offers; never add
organisms to satisfy a shot. If the tile has fewer body plans, record what is there and say so.

| File | Size | Content |
|---|---|---|
| `D1-globe.png` | 1400×850 | globe before descent |
| `D2-descent.png` | 1400×850 | mid-descent, terrain growing |
| `D3-tile.png` | 1400×850 | standing tile: relief, coast/water, plants, fungi |
| `D4-organisms.png` | 1400×850 | close plant/fungus: silhouettes, cap/gills |
| `D5-animals.png` | 1400×850 | close animals: body plans, ground contact |
| `D6-biome.png` | 1400×850 | a second biome (desert/ice) from the same pipeline |
| `D7-night.png` | 1400×850 | the same tile at night |
| `D8-climbout.png` | 1400×850 | 2D map restored, no surface geometry left |
| `M1-tile.png` | 400×850 | standing tile at phone width |
| `M2-organisms.png` | 400×850 | organisms at phone width |
| `M3-descent.png` | 400×850 | mid-descent at phone width |
| `C1-contact-sheet.png` | 1200×1200 | `surface-sheet.html` — labelled grammar sheet (not gameplay) |

`C1` is captured from `surface-sheet.html` (serve the repository root; `?tier=low` for the low tier). It is a model
sheet, explicitly not a world, and is the only place every archetype must appear.

**Per-shot criteria:** three readable height bands; continuous coastline and flat water; mat/shrub/tree distinct by
outline at 400 px; fungus cap+stalk distinct from plants (gills on broad caps); limbless/finned/four-legged/winged
distinct; everything contacts the ground, one light direction, fog/depth, no floating parts, no near-field sprites;
on mobile the HUD does not cover the subject. D5 must include the fidelity row dump from
`window.__vis3d.surfaceDebug()` showing positions/headings equal to the patch agents.

## 5. Performance and resources

With the surface open, in the console:

```js
await window.__vis3d.bench(10)          // { frames, median, p95, p99, max, over2x }
window.__vis3d.surfaceInfo()            // { calls, triangles, plants, fungi, animals }
window.__vis3d.info()                   // renderer.info + the surface counts
performance.memory && performance.memory.usedJSHeapSize
```

Record the numbers with D1, D3 and D5. Then run 20 enter/exit cycles (open a tile, climb out) and record
`info().geometries`, `info().textures` and heap after each; acceptance is a return to baseline ±5 geometries and
under 10 MB heap growth, with no monotonic accumulation.

Desktop target: p99 ≤ 33 ms at 60 Hz and no frame over 100 ms during the descent. Mobile numbers stay outstanding
until suitable hardware is available; do not infer them from desktop.

## 6. What must not be claimed

- A passed model suite is not visual acceptance.
- A screenshot without `EVIDENCE.md` (device, SHA, command, counts) is not acceptance evidence.
- The surface starts only after the user asks for 3D; the 2D close-up remains the fallback.
- No simulation, save, clock or RNG change is part of M1. If any of those move, the candidate is defective.

## 7. Test prerequisites and the runner verdict (added 2026-11-30)

`tests/v_3d_surface.js` no longer relies on whatever world the page happens to start with. It loads two committed
fixtures through the page's own import path (`Saves.open` → `Saves.apply`, the same path the Import world control uses):

| Fixture | What it must prove | Measured in Node at this commit |
| --- | --- | --- |
| `tests/fixtures/settled.s2w.txt` | a living tile: land lineages, agents, flora and fungi | year 45; 2,390 land tiles; tile 4615 carries 6 land lineages (Grazer, Woolback, Stalker, Gripper, Flitter, Roshyax) → 22 live agents, 6 flora, 21 fungi in `new CloseUp.Patch(P, 4615)` |
| `tests/fixtures/frozen.s2w.txt` | a genuinely dead world: terrain with nothing living | year 122; 2,603 land tiles; 0 animals, 0 plants, 0 fungi; `new CloseUp.Patch(P, 723)` → 0 lineages, 0 agents, 0 flora, 0 fungi |

The gate measures animal coverage per land tile itself and asserts the chosen tile, so those numbers record the
fixtures' state; they are not hard-coded expectations. The empty case is its own assertion set: 0 agents, 0 drawn
animals, 0 hidden animals, 0 rows, with terrain triangles still above zero. The living case keeps `rows.length > 0`;
it is not made vacuous for the empty case.

The browser runner (`tests/serve.js`) now ends with a verdict from `tests/runner-gate.js`: 0 every check passed, 1 a
check failed or the test or page threw, 2 the browser could not start. A page test may return `{ passed, failed }`;
tests written before that contract are read from their own final `N passed, M failed` line. A green run must therefore
report at least one check and no failures.

These prerequisites are not evidence. The screenshots, morphology sheet, fidelity diagnostics and performance numbers
in sections 4 and 5 remain uncollected until Codex runs them.

## 8. The two M1 defects (corrected 2026-11-30, baseline `dfbd732`)

### 8.1 Fidelity gate — a verification race in the harness, not a renderer defect

**Symptom.** `tests/v_3d_surface.js` reported 21/22 on both viewports; the failing check was "Rendered positions and
headings equal the real agents".

**Cause.** The gate read the renderer's rows (`surfaceDebug().rows`) in one `page.evaluate()` and the authoritative
agents in a second one. The page keeps animating between two round trips, so a row rendered from an agent at step *n*
could be compared with that agent at step *n+1*. Nothing in the renderer was shown to be wrong, and nothing about the
renderer was changed.

**Correction (test-only).** Both are now read inside one `requestAnimationFrame` callback. The loop's tick and the
surface's draw re-register every frame, so they are queued ahead of that callback: it observes rows and agents from the
same frame, and no step can run before it returns. The simulation is not paused. Expected values are built in Node from
the captured agents (`agent.x`, `agent.y`, `agent.th`) through the same pure patch geometry the renderer uses
(`vis3d-surface-core.js`), never from the renderer's own reported values. Tolerance stays `1e-6`; `rows.length > 0`
stays required.

**Files.** `tests/fidelity-check.js` (new, pure), `tests/t_fidelity_check.js` (new, 14 checks), `tests/v_3d_surface.js`,
`tests/run.js`.

**Regression.** `t_fidelity_check` proves the comparison reports a position wrong by 1 mm, a depth wrong by 1 mm, a
heading wrong by 1 mrad, a flipped visibility, a wrong agent id, a wrong row count, a non-finite value, and — the exact
shape of the old race — a row compared with an agent that has moved since. It also proves 1e-6 is not widened.

**Developer-side result.** `node tests/run.js --full --only t_loadorder,t_fidelity_check,t_runner_gate,t_saves_model,t_vis3d,t_vis3d_surface,t_vis3d_surface_render`
→ 7/7 tests, 146 checks, 0 failed.

**Scope of this check, stated plainly.** `surface.debug()` re-derives its rows from the live agents at call time
(`fidelityRows` recomputes each pose from `agent.x/agent.y/agent.th`), so the comparison proves that the pose the
surface reports agrees with the agents through the shared geometry — it does not read back the instance matrices that
were actually drawn. A surface that drew at a transform its own pose math disagreed with would not be caught by this
gate; observing that would need the drawn instance transforms exposed, which is a renderer change and is not authorized
here. Two smaller renderer-side observations from the same reading, reported and not changed: `fidelityRows` advances
the per-agent smoothing state it is handed (`agentPose` writes `st.x/st.y/phase`), so a diagnostic read perturbs gait
phase slightly; and `debug()` reports `hidden` as `live - renderedAnimals`, so the "drawn or hidden" check is arithmetic
rather than evidence. Which single check Codex saw fail cannot be attributed without its log line; the timing class
above is fixed, and the gate still asserts what it always did.

This check has since been **replaced**: it established only that the reported pose agreed with the agents, never that the
submitted instance matrices did. Section 9 records the submitted-frame contract that superseded it. No part of this
section claims that the synchronized comparator proves rendered transforms.

**Not verified here.** The page gate itself cannot run in this environment (no browser: Playwright reports missing host
dependencies, and there is no root to install them). Whether the gate now reports 22/22 in Chromium is Codex's result.

### 8.2 C1 morphology sheet — framing and scale, measured

**Symptom.** Labels and background render; the 3D organisms were reported absent.

**Measured, not inferred.** All twelve descriptors build non-empty geometry through the same `buildDescriptor`
(1,622 triangles); none is empty and no module error reproduces in Node. The framing was wrong in two ways:

| Measurement (old sheet) | Value |
| --- | --- |
| crust normalised to the common 2.15-unit height | scale ×21.5 → a 46-unit disc, seen edge-on, passing through the camera near plane (NDC x −16.8…26) |
| forms outside or half outside their labelled column | rosette x −1.14…−0.70, winged x 0.71…1.97 |

A single oversized disc across the camera plane plus forms outside the frustum is enough to make the sheet read as empty
while its DOM labels stay correct.

**Correction (sheet only).** The shared descriptors and `vis3d-models.js` are untouched. The sheet now solves each
cell's caption line onto the sheet plane, scales each form by whichever cell limit binds first (width or height) with a
direct solve for the largest fitting size, verifies every form's projected box is inside its own cell, and records
`window.__sheet` (per-form triangles, world and NDC boxes, cell box, camera, draw calls, triangles, errors). Errors and a
module that never runs are shown in the page and recorded, so a future blank sheet cannot be silent.

**Developer-side result (Node, same three.js and the same descriptors).** 12/12 forms inside their cells; 1,622
triangles; crust 0.47 × 0.12 NDC (it now shows its surface) instead of a 46-unit disc; camera 12° elevation, fov 20°,
distance 34.0.

**Not verified here.** The page's own pixels and console cannot be observed without a browser. The sheet's numbers above
are geometry and projection, not a screenshot. Codex has since confirmed the rendered result independently (§10).

### 8.3 Still outstanding

- Codex's independent browser runs and C1 capture.
- Real-mobile-hardware performance measurement.
- The three reference-hash discrepancies (unchanged by this work; no simulation, RNG, clock, save-format or
  reference-hash code was touched).

### 8.4 Commands for Codex

```
CHROME_ARGS="--no-sandbox --disable-dev-shm-usage" node tests/serve.js tests/v_3d_surface.js
CHROME_ARGS="--no-sandbox --disable-dev-shm-usage" W=1400 H=850 node tests/serve.js tests/v_3d_surface.js
CHROME_ARGS="--no-sandbox --disable-dev-shm-usage" node tests/serve.js tests/v_3d.js
CHROME_ARGS="--no-sandbox --disable-dev-shm-usage" node tests/serve.js tests/v_3d_loss.js
node tests/run.js --full --only t_fidelity_check,t_runner_gate
```

Criteria: `v_3d_surface` 22/22 on both viewports with zero fidelity mismatches; `surface-sheet.html` shows twelve forms,
each inside its own labelled cell, `window.__sheet.errors` empty and `window.__sheet.forms.length === 12`.

## 9. Rendered-frame diagnostics contract (2026-11-30)

### 9.1 What the previous diagnostic could not do

| Defect | Consequence |
| --- | --- |
| `debug()` → `fidelityRows()` → `agentPose()` recomputed each pose from the live agents | proved nothing about the instance matrices `updateAnimals` submitted; a renderer translating or rotating a mesh wrongly still passed |
| `fidelityRows()` writes `st.x/st.y/phase` through the state it is handed | a diagnostic read perturbed subsequent gait animation |
| `hidden = live - renderedAnimals` | arithmetic, not evidence of why an agent was omitted |
| the comparator's expected set was built from the reported rows | identities, duplicates and unexpected omissions were never checked |

### 9.2 The contract

`vis3d-frame-record.js` is called from inside the production submission path (`updateAnimals`), never from a diagnostic:

1. **Frame token.** `begin({ time, win, winKey, agents })` takes the next `frameId` and fixes the agent set for it.
2. **Authoritative inputs.** `agent(a)` records `id, x, y, th` in the order the renderer considered them.
3. **Outcome.** `outcome(slot, kind)` records `submitted | cropped | nospec | capacity | invalid | noparts`.
4. **Submitted instances.** `submit(...)` copies the local part matrix and the world matrix **out of
   `mesh.instanceMatrix.array` after `setMatrixAt`**, so the record is what was written to the buffer, not what was
   composed before it.
5. **Read-only, repeatable.** `debug()` calls only `recorder.snapshot(reliefKey)`, which returns a fresh copy. It no
   longer references `fidelityRows`, `agentPose` or the animation state (`t_rendered_frame` checks the source).
6. **Bounded.** 96 agents and 2,048 instances are preallocated; overflow sets `truncated` with `dropped` counts rather
   than growing. A window that changed after the frame was built is reported as `winStale` with the heights withheld.

`tests/rendered-frame.js` verifies a record **without** using the renderer's pose: it derives each expectation from the
agents through `patchToWorld`, `patchVisible` and `heightAtWorld` (the +0.02 lift and yaw `-th`), composes
`world = group × local` with the recorded local part matrix, and compares with a relative `1e-5` tolerance appropriate to
a `Float32Array` buffer. It also checks unique agent identities and part identities, slot collisions, crop
classification, unexpected omissions, unknown agents, non-finite components, a body-plan bound on local offsets, and the
frame token.

### 9.3 Regressions (`tests/t_rendered_frame.js`, 17 checks)

| Required case | Result |
| --- | --- |
| correct submitted transforms pass | PASS (0 failures over 2 visible + 1 cropped agent, 4 instances) |
| a deliberately displaced instance fails | PASS (`transform`, accepted 0.2333 vs expected 0.1833) |
| a deliberately rotated instance fails | PASS (`transform`, m00 0.9638 vs 0.9553) |
| an unexpectedly omitted agent fails | PASS (`omitted`) |
| a duplicate identity fails | PASS (`duplicate`: agent 2 submitted body twice) |
| incorrect crop classification fails | PASS (`crop`, both directions) |
| non-finite matrix components fail | PASS (`nonfinite`) |
| repeated diagnostic reads leave animation state unchanged | PASS (phase/x/y/moving identical after five reads) |
| a stale frame comparison fails | PASS (`stale`) |
| resource usage stays bounded | PASS (3 kept of 8, `truncated`, `dropped.instances = 5`) |
| a defect planted in the write path is caught by the readback | PASS (`transform`: every matrix composed correctly, corrupted as it lands in the instance buffer) |

`node tests/run.js --full --only t_loadorder,t_rendered_frame,t_runner_gate,t_saves_model,t_vis3d,t_vis3d_surface,t_vis3d_surface_render`
→ **7/7 tests, 149 checks, 0 failed.**

The page gate (`tests/v_3d_surface.js`) now calls the same verifier on the record the surface built, rejects a stale
token, requires a repeatable read, and requires that the record is non-empty. Checks there: 23 (was 22).

### 9.4 Limitations

- This is **CPU-side evidence**: it proves the matrices submitted to the instance buffers, not that the GPU drew the
  pixels those matrices describe. Screenshots and visual acceptance remain separate gates.
- The write-path defect above is demonstrated in Node against the real recorder and verifier. No WebGL run, screenshot
  or console capture was possible in this environment; the page gate is Codex's to run.
- The morphology sheet's framing correction (§8.2) is **independently confirmed by Codex** on both quality tiers
  (§10); this environment still cannot render it.
- R2 and its milestone boundaries are unchanged; M1 remains unaccepted and M2 is not started.

### 9.5 Commands

```
node tests/t_rendered_frame.js
node tests/run.js --full --only t_rendered_frame,t_vis3d_surface,t_vis3d_surface_render
CHROME_ARGS="--no-sandbox --disable-dev-shm-usage" node tests/serve.js tests/v_3d_surface.js
CHROME_ARGS="--no-sandbox --disable-dev-shm-usage" W=1400 H=850 node tests/serve.js tests/v_3d_surface.js
```

Criteria: `v_3d_surface` 23/23 on both viewports, with the submitted-frame check reporting zero failures and a
non-empty record.

## 10. Independent C1 confirmation (Codex, 2026-11-30)

The blank morphology-sheet defect is closed. Codex independently rendered the candidate at `2e067e4` and confirmed:

| Result | Detail |
| --- | --- |
| All twelve forms render | 12 of 12 plant, fungus and animal forms, on both the high and the low quality tier |
| No page errors | none reported |

Codex retains both screenshots and their diagnostics. The implementation tested is `surface-sheet.html` from `a9e3653`,
unchanged in `2e067e4` and unchanged since; no further morphology-sheet work is outstanding, and none is planned unless a
new defect is demonstrated.

This confirmation covers the morphology sheet only. It does not accept M1, it does not extend to the close-up surface
gate, and it does not cover the rendered-frame diagnostics in §9, whose page gate Codex runs after reviewing that
corrective SHA. R2 remains the governing strategic direction; M2–M6 remain unauthorised.

## 11. Artistic baseline for M4 (Interim Director, 2026-11-30)

The C1 artistic assessment is recorded in `AI-COLLABORATION/reference/VISUAL-002-artistic-direction/`, with the twenty
reference images it cites, their source titles, share links and capture hashes. Its subjective scores — plants 4/10,
fungi 5/10, animals 3/10, silhouette differentiation 6/10, organic appearance 3/10, artistic appeal 3/10, potential as
a foundation 8/10 — are direction, not acceptance criteria.

The direction is low-poly art rather than primitive geometry: tapered trunks and connected branches, irregular canopies,
organic stalks with distinctive caps and visible gills, articulated limbs with readable heads, eyes and necks. It also
records three specific observations worth review against M1's existing requirements: disconnected-looking branch
attachment, the mat-versus-rosette labelling, and limited readability of some anatomical features.

The same document preserves the current renders as the **before-transformation baseline** and asks for the same twelve
specimens to be re-rendered under identical conditions once M4 is complete. It does not accept M1, does not add M1
requirements retroactively, and does not authorise M2–M6.

## 12. Diagnostics hardening (corrective, baseline `eb876bf`)

The independent source audit accepted the recorder architecture and the removal of diagnostic animation-state mutation,
but found the diagnostics could both reject a correct frame and accept an incomplete one. Those findings are corrected
here, without any simulation, RNG, clock, save-format, reference-hash or model change.

### 12.1 Part identity (finding A)

A part is identified by `agentId` plus its **ordinal in the descriptor's `parts` array** (`part`), never by mesh
category and never by instance-buffer slot. `shape` is recorded separately and cross-checked, so a category change
without a corresponding mesh is visible instead of silent. Four legs are four parts, two eyes are two parts.

The verifier fails on a repeated `(agentId, part)` pair (`duplicate`) and on any instance slot written twice
(`slot-collision`). Regression tests use production descriptors, not simplified specimens:

| Body plan (real descriptor) | Parts | Result |
| --- | --- | --- |
| quadruped, `limbs 2, ends 2, tail 1, reach 3, eyes 1` | 17 (4 legs, 2 eyes, 2 arms, 4 `box` feet) | passes, 0 duplicate/missing |
| winged, `limbs 3, ends 0, tail 1` | 10 (2 wings, 2 eyes) | passes, 0 failures |
| finned, `limbs 1, ends 0, tail 0` | 9 (3 fins, 2 eyes) | passes, 0 failures |

Planted faults each fail as intended: duplicated ordinal (`duplicate`), reused slot (`slot-collision`), missing leg
(`missing-part`), gap below a mesh count (`slot-gap`), mesh count disagreeing with submitted slots (`mesh-count`),
displacement, rotation and non-finite components (`transform`, `nonfinite`).

### 12.2 Expected-part coverage (finding B)

For every agent the record carries the species it was built from. The verifier rebuilds the expected part list with
`core.modelSpec(sp)` and requires one submitted instance per expected ordinal, independent of the renderer's own
submission loop. Each expectation is classified explicitly:

| Class | Meaning | Verdict |
| --- | --- | --- |
| covered | expected ordinal has a submitted instance with a matching shape | pass |
| unsupported | descriptor category has no mesh in `ANIMAL_PARTS` | `unsupported`, reported by category |
| capacity | agent was visible but the frozen buffer/agent cap truncated it | `truncated`, plus `omitted` when it wrote nothing |
| intentionally excluded | agent is outside the crop, so nothing is expected | pass (no anatomy required) |
| unexpected omission | visible agent, expected ordinal missing | `missing-part` |

`box` is the only descriptor category without a mesh. `animalDescriptor` emits four `box` feet when `L.ends === 2` and
`fungusDescriptor` emits four `box` gill plates on `gilled`; `ANIMAL_PARTS` holds the thirteen supported categories and
has no `box`, so those parts render nothing. Real animals **are** affected, but only the `ends === 2` plans: the swept
worst body plan (17 parts, `limbs 2, ends 1, tail 1, reach 3, eyes 1`, carnivore) uses the supported `foot` category,
and an `ends === 2` animal loses four of its seventeen parts. The diagnostics now report that as `unsupported` rather
than dropping it. Correcting the production geometry is a scope of its own and awaits separate authorisation.

### 12.3 Capacity and freshness (finding C)

The declared tier is 160 animals. The swept maximum is 17 parts per animal (160 × 17 = 2720 parts); production
allocates per category `max(8, need × 25 + 8)`, summing to 4104 instances at that tier. The recorder is therefore
192 agents / 6144 instances, which covers both the part total and the production slot total with margin. Storage stays
bounded: overflow sets `truncated`, counts dropped agents and instances, and fails verification explicitly.

Freshness is no longer self-referential. The page gate takes two observations 300 ms apart across real frames, requires
the frame token to advance, requires the record's `focus` to equal the active patch, verifies the later record with
`requireComplete`, and *also* verifies the earlier record against its own token, so a record is shown to be bound to the
patch, terrain window and frame it was built for. A deliberately stale token must be rejected. `recorder.clear()` runs
on surface exit, clear and dispose.

### 12.4 Restoration (finding D)

`538e297` removed six files that were tracked at `2e067e4`. They are restored byte-exact and committed separately
(`3869227`), and `git diff 2e067e4 -- tests/cal` is empty. The scratch material added during investigation stays
untracked. No history was rewritten, squashed or force-pushed.

### 12.5 Verification state

`node tests/run.js --full --only t_loadorder,t_rendered_frame,t_runner_gate,t_saves_model,t_vis3d,t_vis3d_surface,t_vis3d_surface_render`
is green: 7 of 7 tests, 162 checks, 0 failed, including the 30 real-descriptor diagnostics checks.

Browser gates are **not run** in this environment: there is no browser or WebGL here, so the updated page gate in
`tests/v_3d_surface.js` is syntax-checked but unexecuted, and no screenshot gate is claimed. CPU-side verification of
the recorded matrices remains a separate gate from rendered pixels. M1 is not accepted by this document; M2–M6 remain
unauthorised.

## 13. Production geometry and final diagnostic amendments (baseline `a5c257e`)

The audit accepted the ordinal identity contract, expected-part coverage, freshness, record clearing and the restored
investigation files, and authorised four bounded amendments: the missing `ends === 2` feet, the production recorder
capacity, final mesh accounting, and snapshot isolation.

### 13.1 The `ends === 2` feet are drawn (A)

The animal descriptor writes four `box` parts for `L.ends === 2`; the renderer had no `box` category, so those four feet
were silently absent. The correction reuses the existing **`foot`** mesh rather than adding a category:

- `box` and `foot` are already the same geometry (`THREE.BoxGeometry(1, 1, 1)`, built by the same `unit()` branch), so
  the appearance is identical by construction rather than by tuning.
- The descriptor already passes the supported feet's exact scale and colour (`[0.09, 0.06, 0.07]`, the darkened body
  colour); a regression compares the `ends === 2` and `ends === 1` feet and finds them identical.
- The gait swing keys on the instanced category, so the aligned feet swing like feet instead of standing still.
- The descriptor is untouched: it still emits four parts with shape `box` at their own ordinals. Only the *mesh* is
  reused. The record now carries both fields — `shape` (what the descriptor asked for) and `mesh` (what drew it) — so the
  reuse stays visible; `MESH_ALIAS = { box: 'foot' }` documents it in both the renderer and the verifier.

Coverage for the affected real animal (`limbs 2, ends 2, tail 1, reach 3, eyes 1`): 17 descriptor parts, all submitted —
body, belly, head, 2 eyes, 4 legs, **4 feet**, 2 arms, tail — with the foot mesh carrying 4 instances and no `box` mesh
existing. Verified independently from `core.modelSpec`: 0 failures, 0 missing parts, 0 unsupported categories, 4 aliased.

Fungal geometry is untouched: `fungusGeometry` still merges its `box` gill plates through the descriptor pipeline.

Resources: no new draw-call category (still 13 instanced animal meshes, the same 13 `InstancedMesh` objects), no new
geometry allocation (the shared `foot` geometry is reused), and no capacity change (the per-category `foot` cap is 4 and
four feet is the maximum any plan has). Triangles: +48 per `ends === 2` animal (4 × 12), i.e. at most +7,680 at the
160-animal tier, and the previously invisible feet are now drawn.

The page gate no longer exempts `unsupported` failures: the living-world frame must report **zero** fidelity failures of
any code, and a second assertion rejects any unsupported, alias or unknown-mesh fault by name.

### 13.2 Production recorder capacity (B)

`vis3d-surface.js` was constructing `createFrameRecorder({ maxAgents: 96, maxInstances: 2048 })`, so the 192/6144
capacity every test exercised never reached the renderer. The constants now live once, in `vis3d-frame-record.js`:

```js
export const FRAME_LIMITS = Object.freeze({ maxAgents: 192, maxInstances: 6144 });
```

and production calls `createFrameRecorder(FRAME_LIMITS)`. A regression reads the production call out of
`vis3d-surface.js` and requires exactly that identifier and no numeric literal, so the two cannot drift apart again; it
then checks those limits against the swept worst body plan (17 parts, `limbs 2, ends 1, tail 1, reach 3, eyes 1`,
carnivore → 160 × 17 = 2720 parts) and the production slot total (4104). A full tier of 160 real quadrupeds records
2,560 instances with `truncated: false`, and overflow still reports `truncated` with dropped counts.

### 13.3 Final mesh accounting (C)

A mesh category is no longer skipped when nothing was submitted for it. The verifier now fails:

- `mesh-phantom` when a category has a positive final count but no recorded instance;
- `mesh-missing` when the renderer finished without reporting a count for a category;
- `mesh-count` when a count disagrees with the highest submitted slot, and `slot-gap` for a hole below it.

The recorder distinguishes an absent entry from a count of zero (`meshMissing`), because normalising the two hid the
`mesh-missing` case. Both are covered by targeted regressions.

### 13.4 Snapshot isolation (D)

`copySpec` copied `L` and `g` but kept the species' `color` array by reference, so a caller mutating a returned snapshot
could reach authoritative species state. `color` is now copied on every copy, including the second copy made by
`snapshot()`. A regression mutates `sp.color[0]` and `sp.L.limbs` through a returned frame and confirms both the record
and the original species are unchanged.

### 13.5 Verification

- `node tests/t_rendered_frame.js`: **40 passed, 0 failed**, including the `ends === 2` coverage, production-capacity,
  phantom/missing mesh and isolation regressions.
- Full subset: **7 of 7 tests, 172 checks, 0 failed.**
- `tests/v_3d_surface.js` now holds **26 assertions**, including the zero-failure living-world verdict.
- Browser gates are **not run** here: no browser or WebGL is available, so the page gate is syntax-checked only and no
  screenshot claim is made. CPU-side verification remains a separate gate from rendered pixels.

M1 is not accepted by this document; M2–M6 remain held.

### 13.6 Final diagnostic amendment: the aliased branch checks the descriptor shape (`9f2b300` audit)

The independent audit accepted the production geometry correction and found one remaining false pass in the verifier:
the aliased branch compared the recorded mesh with the documented alias but never compared the recorded **shape** with
the expected one. A `box` part recorded as `wing` with the correct `mesh: 'foot'` therefore passed.

The shape equality check now runs for every expected part, before the mesh is considered, so neither a wrong shape nor a
wrong mesh can hide behind a correct alias. Three targeted regressions cover it:

| Record | Verdict |
| --- | --- |
| `shape: box`, `mesh: foot` (the real production record) | passes |
| `shape: wing`, `mesh: foot` | `part-shape` — "part 6 is a box in the descriptor but was recorded as wing" |
| `shape: box`, `mesh: body` | `alias-mismatch`, with `slot-collision` and `slot-gap` following from the mis-recorded slot |

`node tests/t_rendered_frame.js`: **43 passed, 0 failed**. Full subset: **7 of 7 tests, 175 checks, 0 failed.** No
production geometry, morphology, animation, recorder capacity, simulation, reference-hash or save-format change was made
for this amendment.
