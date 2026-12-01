> **Archived copy.** This file is the authoritative record of the VISUAL-002 M2–M6 prospective design proposal,
> archived under COLLAB-001. The proposal itself follows unmodified from the reviewed revision R2; only this record
> is added, and nothing in the document body is edited.
>
> | Field | Value |
> |---|---|
> | Title | VISUAL-002 — Prospective Milestone Preparation, M2–M6 |
> | Path | `AI-COLLABORATION/reference/VISUAL-002-M2-M6-PROPOSAL.md` |
> | Revision | R2 (2026-12-01) — supersedes the pre-audit draft and incorporates all ten auditor amendments in place |
> | Implementation SHA | `2caed7592d12c417c87a0affb346bd037c8e2f56` (M1 frozen; no M2–M6 code exists) |
> | Documentation commit | Reported in the delivery message for this archive; recoverable with `git log --follow -- AI-COLLABORATION/reference/VISUAL-002-M2-M6-PROPOSAL.md` |
> | Approval status | **Design direction provisionally accepted** — this is a proposal, not an authorized specification. M2–M6 implementation remains held. |
> | Decided | D-A lakes deferred · D-B globe/surface atmosphere split · D-C 135k aggregate retained · D-D M3 gated on an accepted performance foundation |
> | Outstanding | D-E…D-K, mapped to this proposal's §17.4 Q1–Q7 in `COLLABORATION-PROTOCOL.md` §5 |
> | Review scope note | The audit that provisionally accepted it examined a summary, not this text. §4 (phenotype contract) and the §17 questions have not been independently reviewed against source. |
>
> **Related evidence.** The performance figures this proposal depends on are in
> `VISUAL-002-M1-PERF-001-INVESTIGATION.md` (revision 4, same folder). Where the two differ, the investigation is the
> measurement and this proposal is the reading of it.
>
> ---
>
# VISUAL-002 — Prospective Milestone Preparation, M2–M6

**Revision R2 — incorporates the Independent Auditor / Interim Director's preliminary design audit**

| Field | Value |
|---|---|
| Classification | Design preparation only. No implementation authority. |
| M1 frozen candidate | `2caed7592d12c417c87a0affb346bd037c8e2f56` |
| Repository state at writing | `2b9dcba4e15b90f6fbd6bcb8f0261597c07dc03b`; zero tracked modifications; no production, test, threshold, reference-hash or branch change made for this document |
| Supersedes | The pre-audit draft of this proposal (revision 1, delivered only as an in-chat artifact) |
| Milestone names | Adopted from the audit's progression: M2 Living planet and navigation · M3 Living environments · M4 Living organisms · M5 Living civilizations · M6 Player experience |
| Authority | Prospective specification refinement only. M2–M6 implementation remains held; final M1 acceptance remains withheld. |

This revision exists because the pre-audit draft was not retrievable outside the chat that produced it. It is therefore written as a self-contained document: the trait ledger, the acceptance criteria, the proposed budgets and every decision question are reproduced here in full, and the amendments issued in the audit disposition are incorporated in place rather than appended.

## How the ten qualifications are incorporated

| # | Qualification | Where it is resolved |
|---|---|---|
| 1 | Phenotype contract: structural, surface, behavioral, internal; no invented anatomy | §4, applied throughout §8 |
| 2 | Continuous navigation, but a literal single camera is not mandatory; evaluate numerical precision and coordinated spaces | §6.3, §6.4 |
| 3 | Rotation and orbit preserve authoritative timing and recorded planetary properties | §6.5, §13 |
| 4 | Defer independent lake generation | §7.4 |
| 5 | Accept the M2 globe / M3 surface atmosphere split, with consistent environmental inputs | §6.6, §7.5, §11.2 |
| 6 | Retain the 135,000-triangle aggregate; plan around shared allocation, LOD and subject importance | §5, §5.3 |
| 7 | M3 depends on an accepted performance foundation, not on F-02 specifically | §12 |
| 8 | Preserve settlement authenticity | §9.3, §9.4 |
| 9 | Carry activity-adaptive interface and mobile usability into M2 design, preserving M6's implementation scope | §6.8, §10.4 |
| 10 | Preserve matched before/after calibration, simulation isolation, determinism and diagnostic guarantees | §8.6, §13, §15 |

The audit's own summary of the reading — that the simulation holds more biological and planetary information than the rendering communicates, and that the task is to make that information visible rather than to increase graphical complexity — is the thesis this document now follows explicitly. It replaces the weaker framing of the first draft, which presented artistic improvement as the goal and trait expression as its instrument. Trait expression is the goal; artistic improvement is its consequence.

---

## 0. Purpose and limits

The Director asked for a prospective development assessment of M2–M6: authorized scope, current foundations, recorded visual candidates, technical approach, dependencies, player-experience value, performance implications, measurable acceptance, visual evidence, and reuse.

Three limits govern everything below.

1. **The roadmap is not expanded.** Every item is assigned to a milestone and a boundary that already exist in VISUAL-002 R2 or DESIGN-INHERITANCE-001. Where an idea does not fit — lakes, per-house recorded positions, a visible consequence for every trait — this document says so instead of widening the scope.
2. **Polygon count is not offered as artistic improvement.** The audit accepted this as the proposal's most valuable finding, and §4 formalises it into a contract rather than leaving it as a caution.
3. **Recorded state and cosmetic arrangement are separated at every element.** M1 drew that line in R2 §4.2 and §4.7; M3, M4 and M5 extend it, and each extension names what is recorded, what is derived, and what is art direction.

Nothing here is a finding about whether M1 renders correctly. The author of this document has no browser or WebGL in the development environment and has not seen the build render; every visual statement is a design intention. The Director's screenshot assessment is the authoritative visual record and is cited as such, and the C1 and D-series captures remain Codex's evidence.

---

## 1. Sources reviewed

| Source | What it supplies | Limit it imposes |
|---|---|---|
| `VISUAL-002-PROPOSAL.md` (R2) | Milestone register M1–M6, boundaries, §4 architecture, §4.5 model grammar, §4.7 fidelity contract, §7.5 budgets | Written before M1 implementation; §10's resolutions supersede its numbers where they differ |
| `DESIGN-INHERITANCE-001.md` | Per-milestone research intentions, eight observation layers, the reconciliation requirement, recorded/inferred distinction | Adds no mechanics and no acceptance criteria |
| `reference/VISUAL-002-artistic-direction/ASSESSMENT-INTERIM-DIRECTOR.md` | C1 scores and the specific morphology critique, retained as the before-transformation baseline | Subjective by declaration; stored images are references, never assets |
| `reference/VISUAL-002-artistic-direction/ASSESSMENT-SCREENSHOTS-2026-11-30.md` | Nine area ratings, the mobile-HUD usability concern, candidate register VC-01…VC-10 | No images were captured with it; it records the Director's observation |
| `reference/LEGACY-CONCEPT-RECOVERY.md` (REF-LEGACY-001) | Design lenses: biological identity, observable behaviour, persistent places, cosmic continuity, plus the no-invented-facts guardrails | Nonbinding; §7 sets a gate before any LC entry becomes work |
| `VISUAL-002-M1-EVIDENCE.md` | What the frozen build does: recorder contract, part identity, capacity, the `ends === 2` alias, C1 independent confirmation | CPU-side evidence only; pixel acceptance remains Codex's |
| `GATE-POLICY.md` | The two-gate discipline and "not run is not passed" | — |
| **The audit disposition of 2026-12-01** | The ten qualifications, three budget/atmosphere/lake rulings, and the corrected PERF-001 dependency | Design direction only; implementation held |
| Current source (read, not modified) | `vis3d.js`, `vis3d-loader.js`, `vis3d-surface.js`, `vis3d-surface-core.js`, `vis3d-models.js`, `vis3d-core.js`, `frame.js`, `frame.css`, `view.js`, `loop.js`, `render.js`, `ground.js`, `closeview.js`, `sim.js` (biome, trait, orbit, settlement records), `index.html` | Line-level references are to the frozen state |

The PERF-001 investigation is treated as the current performance record and as a constraint, not as a defect to be repaired here. The failed frame-time measurement at approximately 55,000 triangles (recorded workload: 260 plants, 60 fungi, 10 visible animals, 20 draw calls, 54,813 triangles; p99 50.1 ms, max 100.1 ms) is treated as an unresolved measurement, not as evidence about a cause.

---

## 2. What the frozen build provides, and the constraint each foundation carries

| Subsystem | What exists | Constraint imposed on M2–M6 |
|---|---|---|
| **Scene ownership** | `vis3d.js` owns one `WebGLRenderer` and two scenes (globe, system); `vis3d-surface.js` owns a third, created on demand. `setMode()` disposes the surface when leaving it | Three scenes and a destructive mode switch. Any continuity must not make mode switching more destructive than it already is |
| **Globe** | Sphere 128×64 (64×32 low), canvas texture 2048/1024/512 from `cellColour`, cloud shell at 1.012, additive BackSide fresnel atmosphere at 1.055, settlement points, directional sun from `snap.sun` | Texture is per-cell colour: no relief, no normals, no specular. Atmosphere is one uniform colour |
| **Rotation** | `spin += dt * TAU/60` — one turn a minute, a presentation constant applied to every body; tilt on Z from `P.p.tilt`; cloud drift at `TAU/95` | Not tied to recorded `p.day`; no per-body rate; no distinction drawn between presentation and simulation time in the code |
| **System** | One flat orbital plane, log-scaled radii (`orbitLayout`), 181-point orbit lines, spheres 24×16, moons 12×8, claim torus, selection torus, point light | The flat plane is audit-protected. Depth must come from camera and lighting, not invented inclinations |
| **Surface** | 44-unit window, 9×9 cells, 64² terrain grid, flat-shaded vertex colours, one water plane at y≈0.032, `FogExp2` 0.0105, sun + hemisphere, instanced plants/fungi, 13 instanced animal part categories | One water level, no shadows, no surface clouds, no particles. Additions compete inside a fixed pool (§5) |
| **Camera** | Globe orbit (fov 42, dist 1.35–8); surface orbit (fov 52, dist 7–30, pitch 0.04–1.18), target fixed at the window centre; 1.15 s descent from 60 units | No subject framing, no occlusion avoidance, no collision, no interruptible transition |
| **Numerical ranges** | Globe radius 1; surface window 44 units; orbit radii 2.2–10; system camera 4.5–60. All three scenes operate in small, unrelated coordinate ranges | Float32 matrices are comfortable at these ranges. The risk the audit names appears only if a future architecture puts an absolute astronomical origin and sub-unit surface detail in one transform chain (§6.3) |
| **Geography maths** | `spherePointFromCell`, `cellFromSpherePoint`, `pickSphere`, `cellFromUV`, `orbitPoint`, `sunDirection`, `fitCanvas` — pure and Node-tested | The pieces for geographic continuity exist; nothing connects a picked globe cell to the surface's local frame |
| **Recorded planet state** | `elev`, `biome` (16), `flow`, `cloud`, `rain`, `Tmean`/`Ts`, `ice`, `plank`, `plantTot`, `windU`/`windV`, `dust`, `p.tilt`, `p.day`, `p.locked`, `p.pressure`, `P.decl`, `P.lat`, `spec.cover[k]` | Every visual claim must trace to one of these. No per-cell cloud map, no lake level, no altitude above ground |
| **Organism records** | Plant `L{roots,stem,branches,leaves,repro}` + `leafType` + `g.h`; fungus `L{roots,stalk,cap,digest}` + `mode`; animal `L{limbs,ends,tail,reach,eyes,skin,size}` + `diet`/`land`/`speed` | The grammars are wider than the 3D descriptors use; §4 classifies every one |
| **Close-up patch** | `CloseUp.Patch` with `x,y,th,thrust,e,max,age,alive,sick,spark,insight,person,folk`, plus `calls`, `links`, `food`; tens of agents on a rich tile (22 in the settled fixture), 160-animal tier ceiling | No `z`, no eating flag, no kill events, no pregnancy, no gaze target. R2 §4.7 stands unchanged |
| **Settlements** | `st{k,name,size,tier,sp,realm,seat,parts[]}` with `parts[].kind`, `.ruin`, `.why`, `.rebuilt`; `planet.ruins[]`; `buildings.js` housing lifecycle and `houses()` lived/empty/ruin counts; `town.js` `house()` | Houses and streets are drawn, not recorded per index. A 3D town arranges recorded facts and says so |
| **Interface** | `frame.js` stage with `data-view`, `sysview`, `sheet-open`, `legend-open`; `frame.css` already suppresses tools/layers/cards for `data-view="ground"`; `__onView`, `__sheet`; 50%-height phone sheet, 400px desktop panel | A context-sensitive HUD needs no new framework; the hook exists. The `250px` tools offset is hard-coded and fragile |
| **Evidence machinery** | `surfaceInfo()`, `surfaceDebug()`, the rendered-frame recorder, `bench(seconds)`, `surface-sheet.html` with `window.__sheet`, `tests/serve.js` + `runner-gate.js`, settled/frozen fixtures | Reusable for every milestone; the recorder's capacity and contract are frozen unless separately authorized |

### 2.1 The performance position inherited

PERF-001 measured, in Node on the development VM, a per-frame CPU subset of roughly 0.63 ms at 14 agents and 0.75 ms at 160, dominated by `reliefKey()` (409–554 µs, a 37,465-character string, ~50 KB of garbage per call) plus recorder bookkeeping. `agentPose` is 15–31 µs; key construction ~18 µs; the visibility filter under 4 µs. Paused close-up simulation costs nothing; running it costs 0.76 ms at 14 agents and 32.4 ms at 160.

Two consequences, both now qualified by the audit:

- The figures are a **measured subset, not a profile of the frame.** They do not identify the cause of the 55k-triangle frame-time failure, and this document does not offer one.
- Whatever M2–M6 add must not introduce per-frame string building or per-frame allocation on that path. The specific treatment of `reliefKey` is **not** a prerequisite here; see §12.

---

## 3. Governing principles

1. **A trait is expressed according to its category, not its count.** Structural traits change anatomy and silhouette; surface traits change material and colour; behavioral traits change motion derived from recorded state; internal traits change nothing visible, and that is the correct outcome. No anatomy is invented to satisfy a one-trait-one-model rule. (§4)
2. **Recorded, derived, cosmetic — named per element.** "Cosmetic" is legitimate; an unlabelled cosmetic element presented as simulation is not.
3. **The fidelity contract is inherited unchanged.** No flying, eating, killing, birthing, tool or gaze animation appears unless a field or event exists. M4 may add *recorded* events (`spark`, `insight`, `calls`, `links`, season, age) and nothing else.
4. **Presentation time and simulation time are separate, explicitly.** Rotation, day cycles, sway and gait read a presentation clock. Nothing in this plan calls `planet.step()`, advances `system.t`, reads planet RNG, or accelerates biological or historical simulation. (§13)
5. **The geometry pool is fixed until measurement says otherwise.** 135k triangles / 48 calls on high, 88k / 40 on low, shared dynamically by LOD, distance, subject importance and density. No aggregate increase is proposed. (§5)
6. **One pure core, many thin scenes.** `vis3d-surface-core.js` stays DOM-free and Node-testable; new maths arrives as pure modules (phenotype, framing, journey, budget, settlement) rather than inside Three code. This is what made M1 auditable.
7. **Interface requirements are carried into M2, implemented in M6.** M2 declares the control profile for the views it creates and validates mobile touch targets, so M6 refines rather than replaces the navigation. (§6.8, §10.4)
8. **Evidence is two gates, and "not run" is a recorded outcome.** Desktop and 400×850 screenshots plus `EVIDENCE.md`; matched before/after pairs at identical traits, camera and lighting for any model change.
9. **The 2D path stays a complete fallback.** Any view that gains 3D still works flat; the existing `using3d` and `?frame=0` seams stay intact.

---

## 4. The phenotype contract

The audit's first qualification, and the strongest structural idea in this revision: a formal mapping between what the simulation records and what the renderer is permitted to express. The contract classifies every trait into one of four kinds, and each kind has its own obligation.

| Kind | Definition | Renderer obligation | Proof required |
|---|---|---|---|
| **Structural** | The trait determines anatomy: mass, proportions, parts, articulation | A visible change in geometry and silhouette | Geometry assertion plus a labelled C1 specimen; the outline must differ where the outline is the point |
| **Surface** | The trait determines external material: colour, pattern, finish, texture-equivalent | A change in material or vertex colour, not necessarily in silhouette | Colour/pattern assertion; **not** required to move the outline (R2 safeguard E) |
| **Behavioral** | The trait determines movement, posture or observable activity | Motion derived from recorded state, within the fidelity contract | Pose/gait assertion against recorded fields; no invented action |
| **Internal** | The trait determines a biological property with no external correlate | **No visual requirement.** Rendering nothing is correct | A negative test: the descriptor must not read the field, and no invented feature may be justified by it |

### 4.1 Full classification

| Trait | Kind | Consequence today | Consequence under the contract |
|---|---|---|---|
| Plant `roots` | Structural (level-dependent) | Not read | Root flare and mat extent; **no underground geometry** — only what breaks the ground plane |
| Plant `stem` | Structural | mat / rosette / herb / shrub / tree | Keep; add taper and trunk continuity so branches attach into wood |
| Plant `branches` | Structural | Branch count; extra clusters | Count, insertion angle and one extra order |
| Plant `leaves` | Structural | Cluster count 0/1/2+ | Canopy layering with a visible gap band at the highest level |
| Plant `repro` | Structural | Berry at apex (≥2), three berries (3) | Spore dots / seed pods / flowers / fruit at stem and branch tips |
| Plant `leafType` | Structural | One primitive swaps shape | Arrangement: needle whorls, blade fans, succulent rosette mass, drip pendant, broad rounded, deciduous layered |
| Plant `g.h` | Structural | Uniform scale | Scale plus height-dependent trunk-to-leaf ratio |
| Fungus `roots` | Structural (surface extent only) | Mat disc radius | Mat extent and crust edge; no underground geometry |
| Fungus `stalk` | Structural | Height | Height, curvature and base thickness |
| Fungus `cap` | Structural | mat/club/bracket/button/broad/gilled | Keep; add profile (convex/flat/umbonate) and gill density by level |
| Fungus `mode` | Structural | **Colour only** | Colony form: rot scattered, myco connected mat with runners, para clustered at a host position |
| Fungus `digest` | **Internal** | Height contribution only | **No anatomy required.** The indirect height effect is retained as a side effect, not treated as expression |
| Animal `limbs` | Structural | Four plans | Keep; add an axial chain so head and tail attach to a body |
| Animal `ends` | Structural | Stumps / foot / hoof aliased to foot / hands | Distinct terminal structures per level. Removing the visual alias is a correction, not a reversal of M1 (see Q5) |
| Animal `tail` | Structural | Presence, thickness, length | Balancing single taper vs curled grasping hook; swing amplitude by level |
| Animal `reach` | Structural | beak / trunk / arms | Keep; add a jaw form at level 0 so a carnivore's head is not a bare sphere |
| Animal `eyes` | Structural (small feature) | **Levels 1 and 2 identical** | 1 = single pinhole; 2 = paired with socket and pupil, side-placed so it reads in profile |
| Animal `skin` | **Surface** | Colour only | Smooth unbroken, overlapping plate bands, short fur fringe — material and silhouette fringe, **no texture pipeline** |
| Animal `size` | Structural | Length/height factors | Keep; add proportion change (bulk vs stride) so large is not merely scaled |
| Animal `diet` | Structural (posture) + Behavioral | Tooth when carn | Grazer head-low stance vs predator head-forward; a body trait, not an action |
| `sp.speed`, `sp.land` | Behavioral | Gait from displacement; legs vs fins | Unchanged, and the only speed source |
| Agent `age` / `sp.life` | Structural (growth) | Nothing | Growth curve on scale and leaf density; maturity tint, mirroring the 2D rule |
| Agent `sick` | Surface + Behavioral | Pale tint | Pale tint plus lowered posture (already specified) |
| Season (`step_`, `seasonPhase`) | Surface | Nothing in 3D | Deciduous tint and leaf thinning, recorded season only |
| `spark`, `insight`, `calls`, `links` | Behavioral (event) | Nothing in 3D | Marker and ripple geometry from the recorded events, as R2 §4.7 defines |
| `thrust`, `e`/`max` | Behavioral (drive/energy) | Gait effort gated by `thrust` | Unchanged; `thrust` is a control signal, never a speed |
| Plant/fungus cost, cap, `rNeed`, `spread` | **Internal** | Not read | **No visual requirement**, by design |

### 4.2 Rules that follow

- **A structural trait must change the outline or the part topology.** Adjacent levels of a major body plan must differ in silhouette; small structural features (eyes) must differ in local geometry and are not forced to move the whole outline.
- **A surface trait must change material, and must not be credited as anatomy.** A recoloured identical body fails the contract's intent even if it passes a colour test.
- **A behavioral trait must trace to a recorded field or event.** No animation may be added to give a body plan "life".
- **An internal trait must not be rendered.** If a future change wants to show digestion, that is a new proposal about a new field, not a modelling convenience.
- **Nothing may be added to the record to make a model easier.** The contract is a mapping, not a licence to extend `sim.js`.

### 4.3 Tests the contract implies

1. **Total assignment.** Every trait line in `LINES`, `FLINES` and `ALINES`, plus every agent field the renderer reads, is assigned exactly one kind; an unassigned trait fails.
2. **Structural coverage.** Each structural trait level changes at least one descriptor field, and the C1 sheet shows it.
3. **Surface coverage.** Each surface trait level changes a material or vertex-colour value, and the descriptor's part topology is unchanged by it.
4. **Internal silence.** For every internal trait, a test mutates the field and asserts the descriptor is byte-identical — the negative test that prevents invented anatomy.
5. **Behavioral grounding.** Each behavioral mapping names the field it reads, and a test asserts the renderer reads no other.

This contract replaces the weaker "every trait level changes the model" rule of the first draft, which was, as the audit observed, a demand that would eventually have produced invented anatomy to satisfy a mechanical count.

---

## 5. Geometry budget: one fixed pool, shared dynamically

The audit declined the proposed 171k aggregate and asked instead for a shared, dynamically allocated budget using level of detail, distance, subject importance and scene density. That is a better instrument than a larger ceiling, and it is adopted here.

### 5.1 The pool

The M1 ceilings stand unchanged: **135,000 triangles / 48 draw calls on the high tier, 88,000 / 40 on the low tier**, with category sums of 132k/26 and 87.6k/23. No aggregate increase is proposed anywhere in this document.

Inside the pool, allocation is two-layered.

**Floors — non-negotiable identity.** These exist at all times, at every tier, whatever the camera is doing. They are what M1's safeguards C and E promised: a barren tile stays barren, a tile with one lineage shows one lineage, and a body plan never loses its identity to a budget.

| Floor (high tier) | Triangles | Calls |
|---|---|---|
| Terrain | 10,000 | 1 |
| Water | 1,000 | 1 |
| Vegetation: three species silhouettes present | 18,000 | 3 |
| Fungi: two forms present | 4,000 | 2 |
| Animals: the 13 shared categories, subsets used | 22,000 | 13 |
| Effects: sky, water tint | 1,000 | 1 |
| **Floor total** | **56,000** | **21** |
| **Remainder available for sharing** | **79,000** | **27** |

**The remainder is allocated per frame-group, not per milestone.** Each candidate (a plant lineage's instance set, a fungus set, an animal body plan, a settlement, an atmosphere shell) bids for the remainder with a weight:

```
weight = distanceBand × screenCoverage × subjectImportance × densityFactor
```

- `distanceBand` — near / mid / far from the camera, with far collapsing to the labelled billboard already permitted by R2.
- `screenCoverage` — the projected extent of the candidate, so a large nearby tree outbids a distant one.
- `subjectImportance` — selected organism > followed lineage > inspected settlement > ambient. This is the mechanism that gives the player "more detail where they are looking".
- `densityFactor` — the local instance count, so a dense stand is not allowed to starve everything else.

Allocation runs on **camera settle and subject change**, not every frame, with 10% hysteresis and a minimum step so detail does not oscillate. The one exception is the selected-subject promotion, which may take effect on the next frame but must not exceed the pool.

### 5.2 What the budget is not allowed to do

- It may reduce instance count, leaf-cluster count or segment counts.
- It may not remove a species from a tile that records it, change a body plan's category, or drop animal identity.
- It may not silently convert near-field geometry to billboards; billboards are far-only and labelled.
- It may not introduce per-frame array allocation; the allocator reuses fixed arrays (the PERF-001 constraint applies).

### 5.3 Why this answers the audit without a larger ceiling

The first draft's arithmetic was a plan to spend headroom that does not exist. The pooled model spends the existing headroom *where the player is looking*, which is the only way to fund M4's joints and M5's settlements inside 135k without reducing density everywhere. It also makes the previously unresolvable conflict — M4 + M5 exceeding the aggregate — a scheduling question inside a fixed pool rather than a request for more.

The failed 55k-triangle measurement is respected by this design and **is not used to justify any specific cause.** It establishes only that the current ceiling is not a proven safe operating point, which is precisely why the pool is fixed and the allocation is dynamic.

### 5.4 Proposed budget acceptance criteria

1. **Pool discipline.** Measured triangles and calls never exceed 135k/48 (high) or 88k/40 (low) at any camera position, including during transitions (transition frames may be measured separately but must not exceed the pool by more than a stated allowance).
2. **Floor discipline.** Every identity floor is present in every captured frame of a living tile; a barren tile still shows terrain and water and nothing else.
3. **Subject responsiveness.** Selecting an organism measurably increases the triangles spent on it (a stated minimum, e.g. ≥25%) while total triangles stay within the pool.
4. **Stability.** No allocation oscillation: over a 10 s idle capture, the allocated total varies by less than a stated percentage and no frame exceeds the stated frame-time threshold.
5. **Determinism.** For identical camera, subject and scene, the allocation is identical across runs.
6. **No allocation churn.** The allocator performs no per-frame array or object allocation (source assertion plus a Node allocation probe).

---

## 6. M2 — Living planet and navigation

**Authorized scope (R2 §6, DESIGN-INHERITANCE M2):** system → globe flight; polished descent and return; presentation only, interruptible; preserve geographic identity between scales; persistent-place inspection must remain possible without replacing the camera architecture; no new historical or simulation mechanics. The audit adds: continuous geographic navigation without mandating a literal single camera, numerical-precision evaluation, rotation and orbit that respect recorded properties and authoritative timing, the globe half of the atmosphere, and interface requirements carried forward from M6.

### 6.1 Foundations

`vis3d-core.js` already maps cells to sphere points both ways and picks a sphere analytically. `vis3d.js` has per-mode orbit cameras and a working globe. `vis3d-surface.js` has a working 1.15 s eased descent. `vis3d-loader.js` maps view strings to modes and routes zoom-out to `climbOut()`. What is missing is continuity: three scenes, three cameras, a teardown on every mode change, and no relationship between the globe's orientation and a tile's local frame.

### 6.2 Recorded candidates

| ID | Candidate | Where it lands |
|---|---|---|
| VC-02 | Framing that keeps the observed organism clear of foreground vegetation | M2 camera work; interaction half in M6 |
| VC-08 (globe) | Sun angle, atmospheric scattering, day/night variation on the planet | M2 globe appearance |
| — | Solar-system presentation: coherent motion and astronomical scale | M2 orbital presentation |
| — | Planetary rotation driven by recorded day length and tidal locking | M2 rotation |

### 6.3 Continuous navigation, with the camera architecture left open

The requirement is **continuity of geography and experience**, not one camera object. Two candidate architectures are therefore carried into a bounded technical study rather than one being mandated.

**Option A — coordinated rendering spaces (recommended default).** Keep the three existing scenes and cameras, and add a presentation state that hands over between them at a shared, geographically anchored moment: the surface anchor is placed at `spherePointFromCell(anchorCell)` with its local up along the normal, and the globe camera's final two frames are posed to match the surface camera's first two. The player experiences one move; the renderer never puts astronomical coordinates and sub-unit surface detail into one transform chain.

**Option B — one camera, one altitude parameter.** A single perspective camera with `journey` state `{ anchorCell, altitude, yaw, pitch, progress }`, with the surface content parented to the anchor and scaled by altitude.

The trade is explicit:

| | Option A | Option B |
|---|---|---|
| Continuity | Handover at matched poses; a two-frame seam if the match is imperfect | Geometrically continuous by construction |
| Numerical range | Each space keeps its small range; Float32 comfortable | A single chain must carry both a planetary radius and a 0.02-unit animal offset; precision must be verified |
| Risk to the three-mode contract | Low — modes and disposal preserved | High — `setMode` disposal and the loader's mode mapping must be reworked |
| Reversibility | Straightforward: endpoints are existing states | Requires a designed reversal path |
| Cost to prove | Low: pose-match assertions | Higher: a precision study plus regression of every mode |

At the frozen build's ranges (globe radius 1, surface 44 units, orbits 2.2–10) Float32 precision is not a present constraint; the risk appears only if Option B's chain also carries an absolute astronomical origin. That is exactly what a precision study should settle, and the audit is right that the study should precede the mandate.

**Shared in both options:** an interruptible move (any pointer, wheel or zoom collapses to the nearer endpoint in ≤250 ms, never a modal wait); geographic identity asserted against `spherePointFromCell`; reversibility asserted by descending and climbing out to the same cell.

### 6.4 The bounded precision study

A short, read-only investigation, in the same spirit as PERF-001, with a fixed deliverable:

1. Measure Float32 error for a candidate single chain: the maximum world-space error at the animal offset, at the terrain edge, and at the far plane, for an orbit-radius origin and for a planet-radius origin.
2. Compare against the current three-space arrangement as a control.
3. State the threshold at which visible jitter or z-fighting appears, and which option clears it with margin.
4. Recommend A or B with numbers, not preference.

It requires no implementation and consumes no allowance beyond reading and arithmetic. It produces a recommendation, not a change.

### 6.5 Rotation and orbital presentation

**Rotation.** Today one constant turns every body at `TAU/60`. Replace with a per-body presentation rate derived from recorded `p.day` (hours per day), with `p.locked` producing no spin and `p.tilt` giving the axial tilt already applied. Three rules:

- The mapping to a readability rate (a full turn in roughly 60–120 s of watching) is documented as a **readability choice**, and the card states it. It is never reported as physical rotation speed.
- The **ratio** between bodies is driven by `p.day`, so a world with a 40-hour day visibly turns slower than one with a 12-hour day.
- A body with no loaded planet object keeps the current constant; the system view never invents planet state to fill the gap.

**Orbit.** Keep the single plane. Add depth and scale cues that are camera and lighting facts rather than new orbital data: off-ecliptic camera elevation (already present), night sides lit only by the star point light, orbit-line opacity falling with distance so the far side reads as far, the existing `focus(i)` dolly, and a labelled note that orbit radii are log-scaled — the 2D view already uses log radii, so this documents an existing presentation decision rather than inventing one.

**Timing.** Rotation, cloud drift and orbit advance on presentation time only. `system.t`, `step_`, `physics` and the planet RNG are untouched; no orbital change accelerates biological or historical simulation. §13 states the test.

**Terminator and season.** Light direction comes from `snap.sun` and the globe's declination from `P.decl`, both recorded, so the lit and dark halves and the polar day/night follow the simulation's own season rather than a decorative cycle.

### 6.6 Globe atmosphere that does not obscure geography

The audit accepted the M2/M3 split: M2 owns the planet seen from space, M3 owns the atmosphere experienced from the surface, and both consume a shared interpretation of the recorded environment. That shared module is §11.2. Within M2, the shell proposal is:

1. **Two shells.** An inner haze shell at ≈1.018 with low alpha and a colour derived from `p.pressure` and oxygen fraction, and the existing outer rim shell kept for the limb glow. Both additive, both depth-write off.
2. **View-angle weighting.** Rim opacity keyed to the view/normal angle so the disc centre receives no atmosphere contribution at all — the geometric guarantee that geography stays legible.
3. **Cloud legibility without invention.** There is no per-cell cloud map on the globe texture, only `P.cloud` per cell and the 1024×512 alpha texture built from it. Cloud opacity therefore follows the mean of `P.cloud`, and cloud *tint* follows the shared environmental interpretation, so a wet world looks wetter without claiming storm structure.

### 6.7 Framing (the camera half of VC-02)

A `focus` capability on the surface: given an agent, search a bounded set of candidate poses (16 yaws × 3 pitches around the current one), score each by line of sight to the subject against terrain and vegetation proxies, and take the best pose within existing orbit limits. The scoring is pure and Node-testable; the scene supplies occluder bounds. The search runs on subject change or every N frames, never every frame, and its result is cached. Distance is chosen so the subject occupies a stated fraction of the frame at both viewports.

### 6.8 Interface requirements carried forward from M6

The audit's ninth qualification: interface requirements should inform camera design from M2 onward, so M6 refines rather than discards the navigation.

M2 therefore delivers, as part of its scope:

- **A control profile for the views it creates** (system, globe, journey, standing tile), at phone and desktop, as a data table rather than conditionals: which controls exist, which belong to another activity, which are absent. The existing `data-view` CSS hook and `__onView` already make this expressible.
- **A subject region** per viewport — the rectangle the interface must not occupy — shared with M6 and asserted from M2 onward.
- **Touch-target validation at 400×850** for every control M2 adds, at ≥44×44 CSS px.
- **No permanent control that acts only on another view.** If a control belongs to planetary shaping, it is not on screen while standing on the ground.

M2 does **not** implement observe mode, the banner redesign, the interface profile's full population or the discovery moments. Those stay in M6's dedicated scope (§10).

### 6.9 Dependencies and risks

| Risk | Why it is real here | Mitigation |
|---|---|---|
| Unifying cameras destabilises the mode contract | `setMode` disposes surfaces; the loader and tests depend on three modes | Adopt A as default; make B contingent on the precision study; preserve mode semantics either way |
| Anchor parenting distorts the patch | A 44-unit patch on a radius-1 sphere must be scaled; naive scale changes fog, near/far and animal size | Drive scale and fog from altitude in one place; assert scene-unit consistency in the pure module |
| Rotation becomes a claim about physics | A readability mapping can read as "this is the planet's day" | Ratio from `p.day`, absolute speed labelled, card states the mapping, evidence repeats it |
| Atmosphere re-occludes what M1 made visible | Occlusion is the Director's core mobile complaint | Zero atmosphere at disc centre plus the measured contrast criterion |
| Framing search costs frames | 48 candidate poses with raycasts per frame is not affordable | Event-driven, cached, bounding-volume scoring |
| M2 builds controls M6 will discard | Exactly the audit's concern | The control profile is an M2 deliverable, not an M6 discovery |

### 6.10 Player-experience value

- The descent becomes arrival at a place that is visibly the place you picked.
- A planet turning at its own recorded day length, with a terminator matching its tilt and season, reads as a world rather than a texture.
- The atmosphere frames the planet instead of veiling it, so continents and coastlines stay readable at phone size.
- Watching an organism no longer means fighting a leaf cluster for the view.
- The controls on screen belong to the activity you are in, from the first milestone that adds new views.

### 6.11 Performance implications

No per-frame string work. New costs: one atmosphere shell (≈2 calls, a few hundred triangles), one journey pose computation per frame (arithmetic), and an event-driven framing search. Budget within the pool: **+3 calls, ≤1k triangles, +0.1 ms CPU**, measured during descent separately from standing.

### 6.12 Proposed measurable acceptance criteria

Offered for the M2 specification at authorization; they do not revise M1.

1. **Geographic identity.** For a sampled set of cells, the surface anchor's world direction equals `spherePointFromCell(cell)` within 1e-6 after the descent, and the anchor does not move during the standing phase.
2. **Continuity.** A six-frame capture shows monotonically decreasing altitude and monotonically increasing apparent terrain size, with zero terrain triangles in no frame. No blank frame; no 2D wipe visible while 3D is active.
3. **Interruption and reversal.** Input during the move reaches an endpoint in ≤250 ms for pointer, wheel and keyboard; descending and climbing out return to the same cell within 1e-6; a second input at an endpoint does not restart the move.
4. **Rotation honesty and timing.** Two bodies with different `p.day` show turn rates whose ratio matches the `p.day` ratio within 5%; a `p.locked` body shows no spin; the card states the presentation mapping; a 60 s observation of a spinning globe produces zero change in `system.t`, `step_`, or the world hash.
5. **Atmosphere legibility.** At one fixed pose, mean luminance contrast inside the disc (excluding the outer 8% of radius) is ≥85% of the same frame with atmosphere disabled; continent and coast edges remain distinguishable side by side.
6. **Orbit stability.** No body changes orbital radius or plane between frames; moons never intersect a body sphere; the log-scale note is present whenever the system view is.
7. **Framing.** With a subject selected, its projected centre lies within the central 40% of the viewport at both sizes, and no occluder bounds intersect the camera-to-subject segment.
8. **Interface carry-forward.** The control profile table exists and matches what is on screen in each view; every M2 control meets the touch-target minimum at 400×850; no control acts only on another view.
9. **Precision (if Option B).** The study's stated error threshold is met at every measured position, with margin, and no visible jitter or z-fighting appears in a stationary ten-second capture.

### 6.13 Visual evidence required

`J1` system view with two visibly different rotation rates, `J2` globe at the terminator, `J3` atmosphere on/off pair at one pose, `J4`–`J6` descent sequence at 1400×850, `J7` the same at 400×850, `J8` interrupted descent and landed state, `J9` framing shot with the subject clear, `J10` climb-out restored. `EVIDENCE.md` records camera poses, `surfaceInfo()`, frame-time percentiles for the move, and the control profile used. If Option B is chosen, the precision study's numbers are attached.

### 6.14 Reuse

`spherePointFromCell`/`cellFromSpherePoint`/`pickSphere`, `orbitLayout`/`orbitPoint`/`sunDirection`, the existing descent easing, `climbOut()`, `fitCanvas` and the 900k pixel cap, the globe sphere and cloud shell, and the interface hooks in `frame.js`/`frame.css`.

---

## 7. M3 — Living environments

**Authorized scope (R2 §6, DESIGN-INHERITANCE M3):** all 16 biomes distinct; rivers, cloud shadows, rain/snow, night; visual weather only; environmental constraints should read as the reason populations differ where the existing data supports it. The audit adds: lake generation deferred, atmosphere from the surface with shared inputs, deterministic placement that does not consume simulation RNG, and a dependency on an accepted performance foundation rather than a specific fix.

### 7.1 Foundations

`biomeProfile(id)` already produces 16 profiles (ground, light/dark, rock, sand, sea, sky, fog, foliage, trunk, cap, density, snow) from `BIOMES` plus the `GROUND` table `ground.js` uses. Terrain colouring uses five roles plus snow and a temperature tint. Water is one plane. Sky is recomputed from presentation time only (`day = time/72`), ignoring latitude, declination and `p.day`. There are no surface clouds, no rain, no snow, no stars at night, and no rivers.

### 7.2 Recorded candidates

VC-06 (shorelines, reflections, subtle motion), VC-07 (soil/grass/rock variation), VC-08 (lighting depth: shadows, scattering, day/night), VC-09 (population spacing that reads as natural where the model supports it).

### 7.3 Biome identity as data

Extend `biomeProfile` to a full role table per biome — soil, dry grass, wet rock, snow, sand, seabed, haze — derived from `BIOMES` colours, with two hand-tuned entries (temperate, coast) and fourteen derived. A Node test asserts that every pair of biomes differs in at least ground, rock and sky, and that all 16 build without scene code branching on an id. D6 proved one extra biome renders; M3 proves all 16 *read differently*.

### 7.4 Water: surface appearance, and lakes deferred

**Decision A, adopted.** No independent lake generation. No new hydrological simulation. Inland water is rendered only where existing terrain and water data legitimately support it, and any derived lake-placement rule needs separate review.

That means, concretely: the single sea plane at the recorded sea level remains the water surface; a sub-sea-level cell inside the window is sea, shown as sea, and is not relabelled a lake. Shorelines gain a wet-sand band, a depth tint sampled from the same `elev`, and a continuous flat level. Rivers are a **derived ribbon** where `P.flow` exceeds a threshold and drainage reaches the coast, with width and meander labelled cosmetic; they are not a new hydrology and they add no cells the model does not hold.

**What this removes from M3.** R2's M3 line named lakes. That word is now retired from the milestone's scope unless a separately approved derived rule appears. M3 is smaller and more honest for it.

### 7.5 Surface atmosphere, lighting and weather

The audit accepted M3's ownership of the atmosphere experienced from the ground, with shared environmental inputs (§11.2) so the space view and the ground view cannot disagree.

- **Sky and sun.** Replace `time/72` with a cycle driven by `p.day`, the tile's `P.lat` and `P.decl`, so the sun's elevation is the one the recorded season implies. Horizon tint from the biome's haze, `FogExp2` retained as the depth cue, a static procedural star field at low light (cosmetic, labelled).
- **Cloud shadow.** One large soft overlay whose opacity comes from `P.cloud[k]` and whose drift direction comes from the latitude's `windU`. Described as "a shadow for the cloud cover this cell records", never as a cloud image, and never with structure smaller than the window.
- **Rain and snow.** Rain when `P.rain[k]` is above a threshold and `Tmean > 0`; snow when below. Particle counts scale with the tier and the scalar; a dry cell shows nothing because the scalar is low.
- **Terrain detail.** Vertex colour only: slope-keyed rock above a threshold, a wet-sand band at the shoreline, a depth tint underwater, two octaves of seeded noise, and a snow line from `Tmean` and the biome's `snow` field. Shader-free, so it costs no calls and no triangles.
- **Shadows.** Not proposed until a cost is measured. Contact darkening and slope shading remain the substitutes.

### 7.6 Distribution that does not misrepresent coverage

The audit's caution — blue-noise must not redistribute organisms across invalid habitats or misrepresent recorded species coverage — is addressed by making coverage an input rather than an outcome.

1. **Blue-noise placement** from the tile seed replaces independent random points, so spacing looks natural instead of clumped.
2. **Coverage is preserved.** A lineage's instance count and its share of the tile remain a function of `cover[k]` and `plantTot[k]`; placement changes *where* instances fall inside the window, never *how many* of each lineage exist. A test asserts the per-lineage count before and after the change is equal for a fixed seed.
3. **Trait-derived habitat weights** — tall stems avoid steep rock, moisture-loving roots avoid dry sand — expressed as weights on placement from `L` levels, not as new ecology, and never as a change to recorded cover.
4. **Stand structure** from a coarse density field smoothed from cover, so a lineage forms stands rather than confetti.
5. **Two-layer composition:** tall species first, then short ones in gaps, mirroring what `ground.js` already does in 2D.
6. **Determinism:** the tile seed and the seeded hash only. No `Math.random()`, no `planet.rand()`, no consumption of the simulation's authoritative stream.

### 7.7 Dependencies and risks

| Risk | Mitigation |
|---|---|
| Frame-path work grows as terrain gets richer | M3 is gated on an accepted performance foundation (§12), not on a specific fix; and it adds no per-frame comparison of its own |
| "All 16 biomes distinct" becomes 16 colour swaps | Measured separation for ground/rock/sky plus the human per-biome sheet |
| Cloud shadow reads as a cloud map | Single soft field, provenance stated, no sub-window structure |
| Rain or snow appears at the wrong temperature | Node test: mode follows `Tmean`; a cold wet cell shows snow, not rain |
| Blue-noise changes apparent abundance | Per-lineage count invariant tested for a fixed seed |
| Richer terrain erodes the low tier | The pool (§5) reduces density first, never identity |
| A river implies hydrology detail | Width and meander labelled cosmetic; no claim of sub-cell channels |

### 7.8 Player-experience value

- Two tiles in different biomes stop looking like the same green field with different labels.
- Weather that matches the numbers makes the climate panel mean something at ground level.
- Stands instead of confetti make the tile read as an ecosystem.
- A coastline with a wet edge and a shallow-to-deep gradient is the strongest "this is a place" cue after relief.

### 7.9 Performance implications

Terrain detail is vertex colour: no extra calls, no extra triangles. Cloud shadow, particles and stars: ≤3 calls, ≤2k triangles on high, ≤1.5k on low, no new textures. Placement is a tile-entry cost (≤4 ms), not a per-frame cost. Within the pool, funded from the shared remainder.

### 7.10 Proposed measurable acceptance criteria

1. **Biome separation.** For all 16 ids, ground, rock and sky triples are pairwise distinct by a stated ΔE threshold; a labelled 16-tile sheet exists at both viewports; no scene code branches on a biome id (source assertion).
2. **Terrain bands.** Each captured tile shows ≥3 distinct height or slope bands; shoreline continuous with no gap >2 px; no stretched triangles at the horizon.
3. **Water.** One flat level; no z-fighting at the shoreline; visible variation in a still; depth tint increases away from shore on a coastal tile; **no feature labelled a lake**.
4. **Weather fidelity.** Rain only above the rain threshold, snow only below freezing, neither on a dry tile; cloud-shadow opacity tracks the recorded cloud scalar monotonically across three tiles.
5. **Night.** At the tile's recorded latitude and declination the sun is below the horizon when the cycle says so; the scene stays within a stated luminance range; stars present and labelled cosmetic.
6. **Distribution invariance.** For a fixed seed and tile, placement is identical across runs; per-lineage instance counts equal the pre-change counts; nearest-neighbour spacing significantly less clumped than M1; no plant in the sea; no tree above the stated slope threshold.
7. **Isolation.** A 60 s standing observation changes no simulation field, and the world hash is unchanged.
8. **Budget.** Measured triangles and calls within the pool and the floors of §5, with the effects allowance stated.

### 7.11 Visual evidence required

`B1`–`B16` a labelled 16-biome sheet (a model/terrain sheet, explicitly not a world — the C1 precedent), `W1` coast at 1400×850, `W2` rain, `W3` snow, `W4` cloud shadow, `W5` night, `W6` the same tile at 400×850, and a before/after pair for vegetation distribution at identical camera and seed. `EVIDENCE.md` records biome id, recorded scalars used, seed, and the per-lineage count proof.

### 7.12 Reuse

`biomeProfile`, `GROUND`/`BIOMES`, `heightAtWorld`, the seeded `hash`/`hash2`, `terrainWindow`, tier profiles, the existing fog and day-light code, `ground.js`'s sky and hill logic as the 2D reference, and D6's screenshot slot.

---

## 8. M4 — Living organisms

**Authorized scope (R2 §6, DESIGN-INHERITANCE M4):** every recorded trait expressed according to the phenotype contract; seasonal states; growth and decay; event animations; no new traits; connect existing traits, morphology, movement and behaviour; investigate whether existing perception and neural outputs support visual inspection; do not build a replacement cognition engine. The audit makes this the priority artistic initiative and requires species recognisable across distances, inherited family resemblance, meaningful anatomical consequences, correct joints, coherent animation, and matched before-and-after images.

### 8.1 Why this milestone decides visual credibility

The C1 scores are the baseline: plants 4/10, fungi 5/10, animals 3/10, organic appearance 3/10, artistic appeal 3/10, foundation 8/10. The diagnosis is about language, not density — "the distinction is between low-poly art and primitive geometry" — and §4 is the instrument that turns that diagnosis into work.

### 8.2 Applying the contract

The full trait→consequence mapping is §4.1 and is not repeated here. The four consequences that matter most:

- **Nine levels currently have no geometric consequence at all** (fungus `mode`, animal `skin`, animal `eyes` 1 vs 2, plant `roots` at several levels, `ends` hoof vs foot, `leafType` beyond one primitive, season, growth, and the event markers). Seven of these are structural or surface and must gain one; two are internal and must not.
- **`digest` stays unexpressed.** It is the contract's worked example of a trait that influences biology without visible anatomy.
- **`skin` is surface, not structural.** Scales and fur are vertex-colour bands and a silhouette fringe; no texture pipeline is proposed, because adding one would violate the project's no-new-assets rule.
- **`eyes` is structural but small.** It must differ locally and must **not** be forced to move the whole outline. R2 safeguard E stands.

### 8.3 Technical approach

**Joints, not segments.** The observed "branches appear disconnected" defect is structural: a branch is a rotated cylinder placed at an offset from the trunk, with a gap where they meet. Fix by construction — two-segment tapered chains with a shared joint volume at each articulation, for branches, limbs and necks. Cost is roughly +40–60% triangles per limb, which is the right place to spend M4's budget because it changes continuity of silhouette rather than surface density.

**A per-lineage form record.** `lineageForm(sp)` from `sp.id` plus traits: branch spread, taper, canopy layering, cap profile, body proportion. Deterministic from the id, so a lineage looks like itself everywhere — the 3D counterpart of `ground.js`'s `vary(id)`, which already produces length/height/leg/head/neck/tilt/gait/pattern factors in 2D. This is the mechanism for inherited resemblance: a daughter lineage inherits most of its parent's form record and departs where its traits depart.

**Axial skeletons for animals.** Five nodes (hip, spine, chest, neck, head) with proportions from `size`, `limbs`, `reach`, `diet`; limbs hang from hip and chest with two segments and a joint; the tail attaches at the hip. One grammar, four body plans, which is what lets `limbs` 2 read as a body rather than a capsule with attachments.

**Animation inside the contract.** Gait phase from measured displacement (unchanged); per-limb offsets from gait; head pitch from speed, never from `thrust`; tail swing by level; seasonal tint from recorded season; growth from age. Wings stay folded and still. No eating, kills, flight or birth.

**Recognition at distance.** The audit requires species recognisable across viewing distances. This is a budget interaction, not a model change: the shared pool (§5) must spend more on a nearby subject and collapse distant ones to labelled billboards, so identity survives the transition. A test asserts that a lineage is identifiable at near, mid and far bands by its form record and not only by colour.

**Matched before-and-after calibration.** The C1 protocol: same twelve descriptors, same sheet geometry (12° elevation, fov 20°, distance 34.0), same labelled cells, same tiers, same lighting; capture pairs; record `window.__sheet` for both; judge with `silhouetteDiff` per adjacent pair and with the Director's eye against the twenty stored reference images. The audit's phrase is exactly right — matched images at identical traits, camera and lighting — and the stored before-captures make it possible.

### 8.4 Dependencies and risks

| Risk | Mitigation |
|---|---|
| Joints break the pool at 260 plants | Budget per species geometry; measure at the tier cap; the pool reduces cluster count before density |
| Joints z-fight or show seams | Overlap by a fixed fraction of the joint radius, never by coincidence |
| De-aliasing `ends` raises calls | 13 categories retained; `hoof` and `hand` reuse existing primitives with new proportions, so calls do not change |
| Trait expression drifts into invented biology | The contract's negative test on internal traits |
| Season tint contradicts the simulation | Only `step_`-derived season and `leafType === 'deciduous'` |
| The C1 sheet flatters the models | The sheet is labelled "not a world"; in-world shots are the acceptance evidence |
| Distant species become indistinguishable | Pool preserves identity floors; far band uses labelled billboards only |

### 8.5 Player-experience value

- The thing you descended to watch looks like a creature rather than a shape with attachments.
- Lineages are recognisable across tiles, and relatedness is visible: the same species is the same animal, and a daughter is visibly its parent's.
- Fungal colonies read as colonies, which is the difference between a mushroom and a pebble.
- The before/after comparison gives the project its first honest measure of artistic progress.

### 8.6 Performance implications

Geometry cost, not frame cost: roughly +40–60% triangles on plants and animals at equal instance counts. This is funded from the shared remainder (§5), not by raising the ceiling. Vertex colours only; no new textures; calls unchanged at one merged mesh per lineage and 13 animal categories. CPU per frame unchanged.

### 8.7 Proposed measurable acceptance criteria

1. **Contract coverage.** Every trait in §4.1 carries a kind; every structural trait level changes a descriptor field and appears on the C1 sheet; every surface trait changes a material value without changing part topology; every internal trait leaves the descriptor byte-identical under mutation.
2. **Continuity.** For every descriptor part with a parent, bounding volumes overlap or touch within a stated tolerance; zero disconnected parts across the twelve archetypes — the measured form of "branches appear disconnected".
3. **Silhouette.** For major body-plan transitions only (mat→herb→shrub→tree; crust→mushroom; limbless→finned→quadruped→winged), `silhouetteDiff` ≥ a stated threshold. Small features are checked locally and are not required to move the outline.
4. **Inherited resemblance.** A daughter lineage derived from a parent shares its form record except where traits differ; a test asserts the shared and differing fields explicitly.
5. **Recognition at distance.** A lineage is identifiable in the near and mid bands by its form, and in the far band by a labelled billboard; the transition produces no frame over the stated threshold and no identity floor violation.
6. **Fidelity unchanged.** The rendered-frame verifier still passes with zero failures; pose, heading and part coverage untouched by any model change.
7. **C1.** Twelve labelled forms at both tiers, every form inside its cell, `window.__sheet.errors` empty, before/after pairs recorded.
8. **Season and growth.** A deciduous lineage tints and thins with recorded season and does not at another season; growth follows `age/sp.life` monotonically.
9. **Budget.** Measured per-category triangles within the pool and floors, with join cost separated from detail cost.

### 8.8 Visual evidence required

`O1`–`O12` the re-rendered specimen sheet at high and low tier, `O13`–`O15` in-world close shots of plant, fungus and animal at 1400×850, `O16`–`O18` the same at 400×850, `O19` matched before/after pairs at identical traits, camera and lighting, plus the phenotype ledger marked photographed or not. A model that cannot be tied to a trait in that ledger is not evidence of artistic progress.

### 8.9 Reuse

`buildDescriptor`, all `unit()` primitives, `plantGeometry`/`fungusGeometry`, the merged-mesh pipeline, the 13 animal categories and their instancing, `animalGeometries`, `silhouette`/`silhouetteDiff`, `surface-sheet.html` and `window.__sheet`, the recorder and verifier, `vary(id)` and `seasonPhase(k)` as proven precedents.

---

## 9. M5 — Living civilizations

**Authorized scope (R2 §6, DESIGN-INHERITANCE M5):** houses from `buildings.js`, wonders, people; no society changes. The inheritance directive widens the investigation only: organic settlement layout, existing architectural trait grammars, geography-dependent construction, material differentiation, visible development stages, cultural differentiation from recorded records, persistent locations, abandonment and ruin where recorded, representative population activity. Anything needing new society mechanics goes to the future simulation backlog.

### 9.1 Foundations

A settlement carries `k`, `name`, `size`, `tier`, `sp`, `realm`, `seat`, and `parts[]` whose entries have `kind`, `ruin`, `why`, `rebuilt`. `planet.ruins[]` persists fallen settlements; `buildings.js` maintains housing state (lived, empty, ruined, poor, rich) with materials that age at plausible rates; `town.js` draws houses through `house()` from a people's building traits; wonders exist as `planet.wonders` with `form`, `state`, `progress`, `cond`, `seat`.

What is **not** recorded: individual house positions, plot boundaries, street layouts, or a road network as planet data. `town.js` invents a layout at draw time, and the roads on the town canvas are a drawing construct local to that view.

### 9.2 The authenticity rule

Adopted from the audit, verbatim in substance:

| Recorded information | Appropriate presentation |
|---|---|
| Settlement existence | Visible settlement |
| Building composition (`parts[]`) | Corresponding building types |
| Recorded materials and traits | Appropriate architecture |
| Recorded ruins | Ruined structures |
| Unrecorded house positions | Deterministic visual arrangement |
| Unrecorded street positions | Illustrative layout, **not historical fact** |

The rule is enforced three ways: the settlement card states that the plot and street layout is arranged; `EVIDENCE.md` repeats it for every settlement shot; and no acceptance criterion may be written that implies surveyed positions. This distinction becomes more important, not less, if the physical-civilization and historical-exploration concepts are later recovered from the legacy archive.

### 9.3 Technical approach

**A layout grammar, labelled as arrangement.** `settlementPlan(st, terrain, seed)` — pure — returns plot positions, footprints and a street pattern derived from `st.size`, `st.tier`, local slope, `st.parts[]` and a seed from the settlement id.

**Recorded parts first.** Build the plan *from* `st.parts`: a market, temple, palace or hall, harbour or craft quarter that exists gets a footprint and a material; one that does not exist is not drawn. `p.ruin` and `p.rebuilt` become visible states; `p.why` supplies card text. A settlement with four parts is a hamlet, not a small city with buildings omitted.

**Architecture from traits.** `buildings.js` already maps a people's traits to wall material, roof form, storeys and decoration. M5 reads that mapping rather than inventing a house catalogue, so two peoples build visibly different towns for recorded reasons. Where the mapping is drawn-only in 2D, the 3D form derives from the same trait values.

**Geography-dependent construction.** Foundation height and terrace step from local slope; stilts or a platform where terrain is wet or steep; nothing intersecting the water plane; the shoreline kept clear.

**Development stages.** `st.tier` and housing counts give a defensible progression: scattered plots → clustered core → quarters → walls. A fallen town is built from `ruin` parts and `planet.ruins`, drawn from state — never procedurally decayed in the renderer.

**People as representative activity.** `tier`-appropriate figures at recorded population scale, explicitly labelled representative. The close-up patch is the only place individuals exist; M5 must not imply simulated villagers.

**Wonders.** Reuse `Wonders` state and `Art.wonder`'s form vocabulary; a wonder in ruins is drawn as ruins because `state` says so.

### 9.4 Dependencies and risks

| Risk | Mitigation |
|---|---|
| Arrangement presented as surveyed geography | The rule, the card wording, the evidence statement, and no criterion implying positions |
| Duplicating town or building mechanics | M5 reads existing traits; no new fields, no new simulation |
| Draw calls explode across a town | One merged mesh per material class per settlement; cap by tier; LOD to blocks beyond mid-radius |
| Ruins fabricated from decay | Only recorded `ruin` states |
| Figures read as agents | Representative occupancy labelled; never animated with behaviour |
| Depends on M4 | Houses need the same material and joint discipline; sequence after M4 as R2 states |

### 9.5 Player-experience value

- A town becomes a place with quarters, materials and a history rather than a label and a number.
- Ruins and rebuilding become visible continuity — the strongest use of recorded history the visual layer has.
- Two peoples look like two cultures because their buildings differ for recorded reasons.

### 9.6 Performance implications

Geometry-bound, not frame-bound, and funded from the shared pool: a large settlement takes a settlement-sized share of the remainder, LODs to blocks beyond mid-radius, and yields to the selected subject when the player is looking at something else. No new textures; materials reuse the surface's vertex-colour standard material.

### 9.7 Proposed measurable acceptance criteria

1. **Parts fidelity.** Every `parts[]` entry with `ruin === false` has a structure; every ruin state is shown as ruin; no structure exists for a part the settlement does not record.
2. **State fidelity.** `st.tier` and housing counts map monotonically to visible density; a settlement with no housing shows no houses.
3. **Terrain fit.** No building intersects the water plane; none floats above the terrain by more than a stated tolerance; foundations follow local slope.
4. **Material differentiation.** Two settlements of different peoples differ in wall and roof for recorded trait reasons, demonstrated side by side.
5. **Honesty.** The settlement card and `EVIDENCE.md` both state that plot and street layout is an arrangement of recorded facts.
6. **Budget and LOD.** Within the settlement's pool share; the LOD transition produces no frame above the stated threshold; the subject-importance rule takes precedence when an organism is selected.

### 9.8 Visual evidence required

`T1` a town at 1400×850 in daylight, `T2` the same at 400×850, `T3` two peoples' towns side by side, `T4` a wonder standing, `T5` the same wonder in ruin, `T6` an abandoned settlement from `planet.ruins`, and a before/after of the same settlement across two recorded years. `EVIDENCE.md` records settlement id, `parts[]`, `tier`, housing counts and the recorded year.

### 9.9 Reuse

`buildings.js` traits and housing lifecycle, `town.js` `house()` as the 2D authority, `Wonders` state and form vocabulary, `planet.ruins`, the surface terrain sampler and biome profile, merged-geometry instancing, and the existing camera.

---

## 10. M6 — Player experience

**Authorized scope (R2 §6, DESIGN-INHERITANCE M6):** receded HUD, discovery moments, sound hooks, mobile layout; no gameplay change. The inheritance directive adds persistent-place inspection, followable organisms and lineages, recorded cultural and historical relationships, significant-event navigation, comparisons over time, causal explanations, and the rule that observed fact, recorded history and inference stay distinguishable. The audit adds: a genuine interface redesign rather than smaller buttons, activity-adaptive control, and an observe mode that lets the world be appreciated without permanent notifications.

### 10.1 Foundations

Better than the screenshot assessment implies. `frame.js` builds the interface as a stage with a view state (`stage.dataset.view`), announces changes through `__onView`, and `frame.css` already implements per-view suppression: `sysview` hides the tools column, layer button and layers; `#stage[data-view="ground"]` hides tools, layers, bottom cards, the key button and the advice line. The sheet is 50% of the screen on a phone, a 400px panel on desktop. A `--st` property already reserves top space for the status block.

M6 is therefore not a rewrite. It is the completion of a pattern the codebase already uses, plus the three things the Director reported: too much permanent chrome, notifications competing with the subject, and controls inherited from other scales.

### 10.2 The three activities

The audit's framing is adopted as the organising model, because it answers the actual complaint — that solar-system navigation, planetary shaping and ground observation all demand the same permanent controls.

| Activity | Player intent | Interface character |
|---|---|---|
| **System** — explore worlds | Choose a world, compare them, travel | Sparse; planet card, selection, focus. No shaping tools, no ground cards |
| **Planet** — shape ecosystems | Read conditions, apply powers, observe change over time | Analytical; the layer and tool families belong here, with their readouts |
| **Ground** — observe life | Watch, follow, inspect, understand | Nearly chrome-free; subject framing, a follow chip, one card. No shaping tools |

Every control is assigned to an activity. A control that does not belong to the current activity is absent, not dimmed.

### 10.3 Technical approach

**One interface profile table, keyed by activity and viewport.** A data table, not conditionals: for system / globe / journey / tile / organism / town, at phone and desktop, which controls exist, which collapse into the sheet, which are absent. The renderer is the existing `data-view` CSS hook plus `__onView`. This turns ad-hoc rules into one reviewable table and makes "controls inherited from another scale" a testable defect.

**Observe mode.** One gesture hides all chrome except a thin bar with the observation exit. The minimap, tool column, layer button, advice line and banner area are removed, not dimmed. Restoring is one tap anywhere. This answers "no unobstructed observation mode apparent" directly.

**Banner discipline.** At most one banner at a time; a queue that coalesces rather than stacks; the banner constrained so it never overlaps the subject region; a quiet period after any camera gesture.

**The subject region.** Defined per viewport in M2 (§6.8) and shared here: the rectangle the interface must not occupy. Every element is asserted against it. This is the measurable form of "vegetation obscuring the organisms" and "the upper third is interface".

**Follow and inspect.** A follow chip on a selected organism with its recorded name and lineage, using M2's framing; a persistent-place chip when the tile holds a settlement; a comparison control restricted to recorded years (the chronicle, why-feed and history scrubber already exist). Inference is labelled: the existing Why? affordance becomes the single place where recorded cause and interpretation are separated.

**Sound hooks, defined but not authored.** A table of recorded events (call, danger call, birth, death, settlement founded, wonder completed, extinction) mapped to hook names. No audio assets are proposed; the milestone defines the seam so a later decision can fill it without touching gameplay.

### 10.4 Relationship to M2

M2 delivers the control profile for its own new views, the subject region, and touch-target validation (§6.8). M6 completes the profile for every view, implements observe mode, redesigns the banner system, and adds discovery, follow and comparison. The split is deliberate: it prevents M2 from building navigation that M6 must discard, without letting M6's redesign start before there is something to redesign.

### 10.5 Dependencies and risks

| Risk | Mitigation |
|---|---|
| HUD refactor breaks established controls and handlers | Keep every id and handler; change placement and visibility only, as `frame.js` already does |
| The `250px` tools offset is brittle | Replace with a measured anchor from the status block (`--st` exists) |
| Observe mode hides something needed | Exit always visible; no modal state; the profile lists what is hidden |
| Overlap assertions fragile with animated banners | Assert on settled layout; treat banners as transients with their own rule |
| Repeating M2's work | The profile is extended, not rewritten; M2's entries are the starting rows |

### 10.6 Player-experience value

- The world gets the screen back; the interface is no longer the first thing a phone player sees.
- Controls appear when useful and leave when not, which is the difference between a tool and clutter.
- Following one organism becomes a mode with a name, not a lucky camera angle.
- The three activities give a new player a legible model of what the game is.

### 10.7 Performance implications

Negative cost on mobile: fewer composited layers, fewer backdrop-filter panels, no continuous banner animation. Target: reduced HUD repaint work, no measurable frame-time increase over M5.

### 10.8 Proposed measurable acceptance criteria

1. **Occupancy.** In observe mode the interface occupies ≤10% of the 400×850 viewport; in normal ground view ≤22%; in system view ≤30%. Measured as the union of element rectangles.
2. **Subject clearance.** No HUD rectangle intersects the subject region at either viewport, in every view, with the sheet closed; with the sheet open the subject region is explicitly conceded rather than silently covered.
3. **Relevance.** For each view, zero visible controls that act only on another activity, enumerated against the profile table.
4. **Touch targets.** Every interactive control ≥44×44 CSS px at 400×850.
5. **Legibility.** Text on glass panels meets ≥4.5:1 contrast over both a dark biome and a bright snow biome.
6. **Banners.** Never more than one visible; never inside the subject region; a gesture suppresses new banners for a stated interval.
7. **Honesty.** Comparison and Why surfaces distinguish recorded fact from inference, asserted by a content check on rendered strings.
8. **Activity model.** The three activities are reachable without opening a panel, and the current activity is always nameable.

### 10.9 Visual evidence required

`I1` system at 400×850, `I2` ground at 400×850, `I3` observe mode at 400×850, `I4`–`I6` the same at 1400×850, `I7` organism follow, `I8` a settlement chip, with measured occupancy and clearance results in `EVIDENCE.md` for each shot.

### 10.10 Reuse

`frame.js` stage/`data-view`/`__onView`, `frame.css` per-view rules and `--st`, the sheet, the minimap, the legend and card system, `crumbs`, `Story.whyForText`, the chronicle and history scrubber, and `bench`/`surfaceDebug` for evidence.

---

## 11. Dependencies, sequencing and shared infrastructure

### 11.1 The graph and the sequence

```
M1 (frozen, unaccepted) ──┬──> M2 Navigation ──> M3 Environments ──> M5 Civilizations
                          │                          │
                          └──> M4 Organisms ─────────┘
                                                     └──> M6 Player experience
```

R2's order stands: M1 → M2 → M3 → M4 → M5 → M6. Two technical facts about the graph:

- **M4 does not depend on M2 or M3.** Its inputs are species records and the existing surface, so it could be sequenced earlier without disturbing the register. Whether it *should* be is the Director's judgement: the C1 scores are lowest where M4 works, while M2's value is most visible in a demonstration. This document does not propose a reordering; it records that the dependency permits one (Q4).
- **M6 does not depend on M5.** Its profile table can be drafted against views that already exist and extended as each milestone adds one.

**No two implementation milestones are opened simultaneously**, per the audit.

### 11.2 The shared environmental interpretation

Amendment 5 requires that the space view and the ground view consume the same reading of the recorded environment, so they cannot contradict each other. One pure module, `environmentView(P, k)`, returns the values both use: light direction and elevation, declination, sky and haze tints, cloud cover scalar, precipitation scalar and phase (rain or snow), pressure-driven air tint, dust, and the biome's ground and sea palette.

M2 calls it for the globe; M3 calls it for the surface. Neither derives its own version. A test asserts that for the same planet cell and time the two callers receive identical values; a visible divergence between the globe and the ground — a blue sky above a storm, a bright limb above a dark tile — is therefore a test failure rather than an artistic disagreement.

### 11.3 Infrastructure built once

| Piece | Why once | First needed |
|---|---|---|
| `phenotype` classification and validation | M4 authors the mapping; M3's placement and M5's people both read species identity; every later model change is checked against it | M4 (contract drafted earlier) |
| `framing` (candidate poses, occlusion scoring, subject region) | M2 needs the camera half, M6 the interaction half; both must agree on the subject region | M2 |
| `journey` (anchor, altitude, pose, interruption) | Only M2 uses it, but the geographic-identity test needs it independent of Three | M2 |
| `environmentView` | M2 and M3 must agree; §11.2 | M2 (globe), extended M3 |
| `geometryPool` (floors, weights, allocation, hysteresis) | Every milestone spends from it; without one ledger the total drifts | M2 |
| `settlementPlan` | M5 only, but must be pure and testable | M5 |
| Interface profile | M2 drafts its rows; M6 completes | M2 |

### 11.4 The geometry ledger

The pool is fixed (§5); the ledger records who is spending from the remainder:

| Milestone | Floors | Remainder use | Aggregate |
|---|---|---|---|
| M1 (frozen) | 56k | up to the remainder | 135k / 48 calls |
| M2 | unchanged | atmosphere shells, journey | within pool |
| M3 | unchanged | effects, richer biomes | within pool |
| M4 | unchanged | joints, jointed anatomy, at the expense of cluster count | within pool |
| M5 | unchanged | settlements, yielding to the selected subject | within pool |
| M6 | unchanged | none | within pool |

There is no row in which the aggregate rises. That is the audit's amendment 6, and it is the one planning constraint that cannot be traded away later without a new decision.

---

## 12. The performance foundation gate

**Amendment 7, adopted.** M3 depends on an **accepted performance foundation**, not on the implementation of F-02 or any other specific correction. The original draft made F-02 a prerequisite; that was an overreach, because it committed the project to one diagnosis before the independent attribution existed.

The gate is defined operationally, so it cannot be satisfied by assertion:

1. **Attribution exists.** Codex's runtime attribution identifies the dominant cost(s) of the surface frame with evidence — a profile, a timing breakdown, or a controlled experiment — from its own clone at a stated SHA.
2. **The failed measurement is explained or bounded.** The approximately 55k-triangle frame-time failure either has an attributed cause or is shown not to be attributable to triangle count; either answer is acceptable, and "unresolved, bounded by X" is a legitimate outcome.
3. **The attribution is reviewed.** ChatGPT or the Auditor accepts it as sufficient to plan against. Disagreement is recorded rather than smoothed.
4. **The correction is authorized separately.** Whatever the attribution implies — F-02, a different fix, or no fix — is its own bounded change with its own review. M3 does not implement it.
5. **M3 then plans against measured headroom**, not against the assumption that removing one cost creates room.

Until those five hold, M3 remains unauthorized. M2 is not gated on them: it adds arithmetic and two atmosphere shells, and does not touch the frame path that the attribution concerns.

---

## 13. Simulation isolation, determinism and calibration

**Amendment 10, plus the audit's third qualification.** These are inherited from M1 and are restated because every milestone below adds temptation to break them.

| Guarantee | Rule | Test |
|---|---|---|
| **Simulation isolation** | Nothing in the renderer calls `planet.step()`, advances `system.t`, changes `step_`, or mutates planet arrays. The patch is read, never driven | A 60 s observation in each view leaves the world hash unchanged; a source assertion that no renderer module references the stepping entry points |
| **RNG ownership** | Only seeded local hash streams. No `Math.random()`, no `planet.rand()`, no consumption of the simulation's authoritative stream | A run with a fixed seed produces identical geometry and placement across repetitions and across machines |
| **Presentation vs simulation time** | Rotation, cloud drift, day cycle, sway, gait and particles read a presentation clock. The simulation clock is untouched | Rotating the globe for 60 s produces zero simulation change; the recorded `p.day` ratio is honoured within 5% |
| **Determinism** | Placement, allocation and settlement plans are pure functions of recorded state and a seed | Identical inputs produce identical outputs; a changed seed changes arrangement and not coverage |
| **Fidelity contract** | No animation without a recorded field or event | The rendered-frame verifier passes with zero failures |
| **Diagnostic guarantees** | The recorder contract, `FRAME_LIMITS`, part identity, freshness and the readback verifier are unchanged unless separately authorized | `tests/t_rendered_frame.js` and the page gate continue to pass |
| **Matched calibration** | Any model change is photographed before and after at identical traits, camera and lighting | Before/after pairs exist for all twelve C1 specimens and for any in-world model change |

One clarification the audit's wording invites: "does not accelerate biological or historical simulation" is satisfied by *reading* recorded state — a world with a shorter day reads as faster-spinning without its ecology moving faster. The two rates are independent by construction, and the test above asserts the independence rather than trusting it.

---

## 14. Consolidated risk register

| # | Risk | Milestones | Early warning | Decision needed |
|---|---|---|---|---|
| R1 | The shared pool cannot fund M4's joints and M5's settlements at once | M4, M5 | Allocation repeatedly starving a floor | Sequence or share by subject; no aggregate increase |
| R2 | Frame-path cost grows | M2, M3 | Frame CPU above the measured subset; attribution contradicts the plan | Performance foundation gate (§12) |
| R3 | A milestone becomes primitives with more segments | M3, M4, M5 | A structural trait with no ledger entry | Phenotype contract as a merge gate |
| R4 | Cosmetic arrangement presented as simulation | M3, M4, M5 | A UI or evidence claim without a field | Wording rule enforced in review |
| R5 | Camera unification destabilises the mode contract | M2 | Mode-switch regressions | Option A default; B contingent on the precision study |
| R6 | Atmosphere or HUD re-occludes the world | M2, M6 | Contrast or subject-clearance criteria fail | Geometric guarantees |
| R7 | A lake appears that the model does not hold | M3 | A shot labelled "lake" | Lake generation deferred (§7.4) |
| R8 | New traits appear to justify a model | M4, M5 | A descriptor reads an unrecorded field | Contract's negative test |
| R9 | Mobile performance inferred from desktop | all | A phone claim without a phone | Keep mobile evidence outstanding |
| R10 | Artistic intent drifts over a long interval | M3–M6 | Subjective scores flat | Matched C1 re-render; stored before-captures |
| R11 | M2 builds navigation M6 discards | M2, M6 | Profile rows written only at M6 | Control profile is an M2 deliverable |
| R12 | Two milestones opened at once | all | Parallel candidates | One implementation milestone at a time |

---

## 15. Evidence framework

The existing two-gate policy applies unchanged; "not run" is recorded as not run. Each milestone's package:

1. **Candidate SHA.** No uncommitted build is evidence.
2. **Model gate** from the development environment: the regression subset plus the milestone's new pure-module tests, with counts and zero failed.
3. **Page gate** from Codex at **1400×850 and 400×850**, with browser, OS, GPU, command and date.
4. **The milestone's screenshot set** (§6.13, §7.11, §8.8, §9.8, §10.9), named consistently with `D1…D8` / `M1…M3` / `C1`.
5. **`EVIDENCE.md`** with the recorded inputs for each shot: camera pose, tile, seed, biome id, settlement id, frame-time percentiles, `surfaceInfo()` counts, pool allocation, and for M6 the occupancy and clearance measurements.
6. **A statement of what the images do not prove.**

Two additions this revision recommends:

- **The phenotype ledger as a review artefact** (§4.1), each row marked photographed or not. It turns "the models look better" into a reviewable claim and keeps the contract enforceable after this conversation ends.
- **The matched calibration pair** as a required artefact for M4, not an optional extra: identical traits, identical camera, identical lighting, before and after, for all twelve specimens.

---

## 16. What this document does not do

- It implements, schedules, estimates and assigns nothing.
- It modifies no repository file, test, threshold, reference hash or branch. It was written outside the repository so the frozen checkout stays clean.
- It revises neither M1's scope or criteria nor M2–M6's authorized boundaries.
- It does not raise the triangle aggregate, generate lakes, mandate a single camera, or make any specific optimization a prerequisite.
- It does not rule on the open questions in §17.4.
- It claims no visual result. The author has not seen the build render; the Director's screenshots remain the visual record and the C1/D-series captures remain Codex's.

---

## 17. Decision register

Every question raised by the first draft, its disposition, and what remains open. The audit's rulings are recorded as decisions rather than reopened.

### 17.1 Decided by the audit

| # | Question from the first draft | Ruling | Where it is now applied |
|---|---|---|---|
| D-A | **Lakes.** No lake state is recorded: drop them from M3, or adopt an explicit derived rule? | **Defer independent lake generation.** No new hydrology; inland water only where existing data supports it; any derived rule needs separate review | §7.4 |
| D-B | **Atmosphere ownership.** Globe atmosphere in M2 and surface in M3, or both in M3? | **Accept the split**, provided both consume a shared interpretation of recorded conditions | §6.6, §7.5, §11.2 |
| D-C | **Triangle aggregate.** Renegotiate 135k for M4+M5, or absorb the difference? | **Do not increase the aggregate.** Plan around shared allocation, LOD and subject importance | §5, §11.4 |
| D-D | **PERF-001 prerequisite.** Is the F-02 `terrainKey` treatment a prerequisite for M3? | **No.** M3 depends on an accepted performance foundation, not a specific fix | §12 |

### 17.2 Adopted amendments

| # | Amendment | Applied in |
|---|---|---|
| A-1 | Phenotype contract: structural, surface, behavioral, internal; no invented anatomy | §4, §8.2, §11.3 |
| A-2 | Continuous navigation without a mandated single camera; evaluate precision and coordinated spaces | §6.3, §6.4, §6.12.9 |
| A-3 | Rotation and orbit preserve authoritative timing and recorded properties | §6.5, §13 |
| A-4 | Defer independent lake generation | §7.4 |
| A-5 | M2/M3 atmosphere split with consistent inputs | §6.6, §7.5, §11.2 |
| A-6 | Retain 135k; shared dynamic allocation | §5, §11.4 |
| A-7 | M3 gated on an accepted performance foundation | §12 |
| A-8 | Settlement authenticity | §9.2, §9.7.5 |
| A-9 | Interface requirements carried into M2, implementation in M6 | §6.8, §10.4 |
| A-10 | Matched before/after calibration, isolation, determinism, diagnostics | §8.3, §13, §15 |

### 17.3 Carried forward unchanged

The fidelity contract (R2 §4.7), the two-gate evidence policy, the C1 human silhouette gate, the no-new-simulation-fields rule, the 2D fallback, the recorder contract and `FRAME_LIMITS`, and the single-authorization-per-milestone discipline.

### 17.4 Still open — for the next review

| # | Question | Why it needs a decision | Recommendation |
|---|---|---|---|
| Q1 | **M4 sequencing.** The dependency permits M4 before M2/M3; the register says otherwise. Does the order stand, or is the lowest-scoring kingdom addressed first? | It changes what the next authorized milestone is, and the C1 scores argue both ways | Keep the register's order; if a demonstration is wanted sooner, M4 is the only safe reordering |
| Q2 | **`ends` de-aliasing.** M1 honestly reuses the foot mesh for hoofed feet; splitting hoof and hand is a visual correction inside M4 with no call-count change | It touches a documented M1 decision, even though it reverses only the visual alias | Treat as in-scope for M4; the recorder's alias contract is untouched |
| Q3 | **Settlement disclosure.** Is "arranged from recorded parts, not surveyed positions" sufficient in `EVIDENCE.md`, or should the settlement card say it to players? | Player-facing wording is the Director's call, not the developer's | Say it in the card, once, on first inspection — silence is the risk, not noise |
| Q4 | **Phenotype classification review.** §4.1 assigns every trait. Three are judgement calls: `roots` as structural-but-surface-extent, `size` as structural with proportion, `diet` as structural posture plus behavioral | A misclassification either demands invented anatomy or suppresses legitimate expression | Review §4.1 as a table; the categories are cheap to change now and expensive after M4 |
| Q5 | **Precision study ownership.** Who runs §6.4, and by when? | It gates the camera architecture choice, and Codex has no allowance | Codex when its allowance returns, or a bounded read-only Freebuff study in the PERF-001 manner |
| Q6 | **Pool policy ownership.** Who sets the weight thresholds in §5.1 (distance bands, coverage exponents, hysteresis)? | A tuning policy that lives only in code is not reviewable | Define the bands in the specification; leave only the coefficients to implementation |
| Q7 | **Interface profile retention.** Which M2 controls may M6 remove? | A9 requires M2 not to build what M6 discards, which is only enforceable if M6's removals are known early | The profile table carries a "retained in M6" column from M2's first draft |

---

## 18. Summary

The frozen build holds more information than it shows. The task the audit set — make the simulation's biology, ecology and development legible rather than merely more complex — is the task this revision organises.

- **A phenotype contract** replaces "every trait must change the model" with four categories and their obligations, so structural traits earn geometry, surface traits earn material, behavioral traits earn motion from recorded state, and internal traits are allowed to stay invisible.
- **One fixed geometry pool** replaces a larger ceiling: 135k triangles shared by floors, LOD, distance, subject importance and density, with the identity floors that M1 promised permanently reserved.
- **M2** delivers continuous, reversible, geographically anchored navigation without mandating one camera; a precision study chooses between coordinated spaces and a single chain; rotation follows recorded day length and tidal locking; the globe atmosphere frames rather than veils; and the interface profile begins here so M6 refines instead of replaces.
- **M3** makes the sixteen biomes, weather and ground read as recorded conditions, defers lakes, and waits for an accepted performance foundation rather than a specific fix.
- **M4** gives every structural and surface trait a consequence, starting with the nine levels that currently have none, spends its budget on joints and continuity rather than density, and proves progress against matched before-and-after captures.
- **M5** builds towns from recorded parts, materials and ruin states, and states plainly that layout is arrangement, not historical geography.
- **M6** turns the interface into three activities — explore worlds, shape ecosystems, observe life — with an observe mode that gives the world the screen.

No implementation is proposed for authorization. The prospective design is offered for review; M1 remains frozen at `2caed7592d12c417c87a0affb346bd037c8e2f56`, and M2–M6 remain held.

**End of proposal — prospective specification refinement only; no implementation authority.**
