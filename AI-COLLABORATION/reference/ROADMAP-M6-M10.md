# Development roadmap: M6 Continuity through M10 Unified Experience

> **Archive record**
> Revision: 1 · recorded 2026-12-01 · basis: `visual-006-m5-living-planet` at `0b5b950` (M5 R2 delivered)
> Authority: the Director's directive of 2026-12-01 ("Continuous Planetary Exploration and Persistent 3D
> Civilization"). This document records that directive. It authorises **no implementation**: M6–M10 are
> registered as requirements with status **recorded, not started**.
> Status of this file: **roadmap + system inventory + dependency order**. The M6 architecture it defers to is
> `VISUAL-007-M6-ARCHITECTURE-PROPOSAL.md`, submitted for independent audit.

Nothing in this document describes work that exists. Every capability listed under M6–M10 is absent from the
current build except where the inventory in §3 names a system that already exists and would be reused.

---

## 1. The directive, recorded

Two permanent game features are now part of the intended architecture, and both are to be reached through
numbered milestones rather than incidental polish:

1. **Continuous 3D planetary surface exploration**, with surrounding terrain loaded as the player moves.
2. **A fully 3D settlement and civilisation experience with permanent physical buildings.**

The directive is explicit that the civilisation stage **must not** be restricted to a 2D map, abstract
settlement icons or information panels, and that the player must eventually be able to descend onto a planet,
physically explore its settlements and observe their development across simulated history.

Three constraints carry into every milestone below:

- **The simulation stays authoritative.** Loading, unloading, observing or moving through terrain must not
  independently advance or mutate the simulation.
- **No parallel civilisation simulation.** Rendering reuses authoritative records; it does not invent a second
  model of the world to draw.
- **Diagnostics and decorative activity are labelled.** The renderer must be able to say which part of what is
  on screen is a simulated fact and which part is presentation.

Two prohibitions from the standing authorisation remain in force: **no save-format change without explicit
authorisation**, and **no acceptance-threshold change**. M1 acceptance and the PERF-003 landing decision are
still with the Director and are unaffected by this roadmap.

---

## 2. Milestones

Each milestone is a requirement set, not an authorised build order. Work on any row begins only when the
Director authorises it.

### M6 — VISUAL-007: Continuous World (next)

Turn the isolated single-tile surface into a continuously explorable planetary environment. Required
capabilities, as directed: stable planetary surface coordinates; automatic neighbouring-tile discovery; camera
translation across tile boundaries; deterministic terrain presentation; continuous terrain edges; neighbouring
vegetation and organism representation; distance-based levels of detail; view-dependent tile streaming; bounded
resource allocation; safe unloading and disposal of distant resources; longitude wrapping and appropriate polar
behaviour; consistent geographic selection between orbit and surface; stable world identity across save/load and
planet switching.

A directed design question accompanies it, and the answer is not assumed: **an authoritative simulation cell is
not necessarily one rendering chunk.** Whether a cell should contain several presentation chunks is to be
decided from geographic scale, visual fidelity, camera behaviour and performance — the architecture document
argues the case and states its decision rule.

### M7 — VISUAL-008: Building Civilization

Introduce persistent 3D settlements and buildings inside the same planetary environment used to observe
plants, fungi and animals. Begins with the audit in §3. A persistent building should eventually carry stable
identity, world identity, settlement, geographic location, local placement, orientation, function,
architectural form, construction date, construction progress, condition, ownership and an abandonment or
destruction state.

The lifecycle requirement is a correctness contract: buildings must not relocate or regenerate when the camera
rotates, when the player crosses a tile boundary, leaves a settlement, returns to orbit, changes graphics
quality, reloads a save, or returns after simulated time has passed. Geometry may be reconstructed from records;
identity, location and historical state must not change.

Architectural progression must follow the simulation's development and capabilities, not elapsed years: camps,
primitive shelters, permanent dwellings, agricultural buildings, storage, workshops, markets, defensive
structures, civic infrastructure, and advanced architecture where the simulation supports it.

### M8 — VISUAL-009: Living Civilization

Visible settlement activity — inhabitants, movement, agriculture, construction, trade, production. The renderer
must distinguish **decorative activity** from **authoritative simulated events**, and must not present invented
individuals, transactions or events as facts of the simulation.

### M9 — VISUAL-010: Historical Landscapes

Persistent change to the built environment across deep time: abandonment, destruction, reconstruction, ruins,
infrastructure, expansion, environmental reclamation and monuments. A player returning to a place should
recognise what happened there.

### M10 — VISUAL-011: Unified Planetary Experience

Solar system exploration, planetary geography, continuous terrain, biological observation and civilisation
observation in one coherent experience, with geographic continuity and historical persistence across the whole
path from orbit to a settlement street and back.

---

## 3. Existing systems the milestones would reuse

Audited at `0b5b950`. This is what is already authoritative today — relevant because M7 must not build a
parallel civilisation model, and much of what it needs already exists in the simulation and in the 2D town view.

| System | Where | What it already provides | Reuse for |
|---|---|---|---|
| Planet cell grid | `sim.js` (`W = 144`, `H = 72`), `cells.js` | 10,368 cells, 2.5° each, equirectangular; `P.elev`, `P.Ts`, `P.plank`, biome arrays | M6 coordinates, chunk source data |
| Longitude/latitude sampling | `vis3d-surface-core.js` `elevAt`, `heightAtCell` | Longitude wraps, latitude clamps, bilinear interpolation | M6 edge continuity, polar behaviour |
| Sphere ↔ cell mapping | `vis3d-core.js`, `vis3d.js` `cellFromSpherePoint`, `spherePointFromCell` | Globe point → cell and back | M6 orbit↔surface selection |
| Settlement records | `society.js` `st` objects | `id` (per-planet counter), `k` (cell), `sp` (people), `size`, `hh` (household lines), `realm`, `wallRaids`, `trades`, `money`, `parts`, `homes` | M7 location, ownership, population |
| House records | `buildings.js` `st.homes[]` | Per house: style version `v`, state `s` (0 lived in, 1 empty, 2 ruin, 3 footings), decay `d`, built year `y`/geo `g`, owner line `o`, emptied year `e`, renovated flag | M7 building identity, condition, lifecycle |
| Architecture lineage | `buildings.js` `LINES` (form, roof, walls, rooms, storeys, hearth, floor, windows, gutters, storage) | Styles gated on skills, lands and pressure; sea variants | M7 architectural progression |
| Public works | `society.js` `st.parts[]` `{kind, year, geo, why, size, …}` built through `works.js` | Walls, rings, halls, temples, markets, stores, harbours; `ruin` flag on sack | M7 civic buildings, M9 ruins |
| Destruction | `buildings.js` `ruin()`, `society.js` sack paths | Ruins replace standing parts; houses decay to footings | M9 history |
| Town layout | `town.js` `layout(P, st, w, h)` | Deterministic 2D layout from `(st.id, P.p.seed)`; house lattice, streets, walls, big-building placement, wonders, rites | M7 local placement (needs a non-pixel form) |
| Settlement close-up | `closeup.js`, `closeview.js` | Existing 2D town view drawing houses `Town.house(...)` and features | M7 visual reference; the thing M7 replaces in 3D |
| Serialisation | `saves.js` (`SAVE_VERSION 2`, tree format, migrations, `hash`, `fingerprint`) | Whole-planet object tree, versioned upgrades | M7 persistence without schema change where possible |
| Surface rendering | `vis3d-surface.js`, `vis3d-surface-core.js`, `vis3d-geo.js` | One focus cell, 9×9-cell height window, patch texture, vegetation, animals, water, worker-built planet raster | M6 streaming foundation |
| Off-thread field build | `vis3d-geo-worker.js` (M5 R2) | Module worker, keyed replies, transferred buffers, fingerprint-keyed cache | M6 chunk generation, M7 town layout |
| Presentation clock / sel | `presentation.js`, `vis3d.js` | Shared clock, day fraction, selection at 3D coordinates | M6, M8 |

Two findings from this audit matter for the milestones:

- **Placement is already derived, not stored.** `town.js` computes where every house and public building stands
  from the settlement id, the planet seed and the record order. Nothing in the save says "this house is here".
  That is good for M7 — geometry can be rebuilt after load — but it means placement stability must be treated
  as a *contract on the layout function*, not as stored data, and it must be tested.
- **Identity is incidental.** Houses are identified by array index, public parts by array index. Neither array
  is ever spliced today (`st.parts = []` occurs only on first `ensure`), so index identity is stable in practice
  — but nothing declares it, nothing defends it, and a compaction would silently reassign every building. M7
  must either pin the rule with a test or add an explicit identifier, and adding one is a schema change that
  needs authorisation.

---

## 4. Dependencies

```
M6 coordinates + chunk streaming
        │
        ├── M7 persistent buildings (needs stable surface coordinates, town placement, chunk residency)
        │        │
        │        ├── M9 history (needs building identity + condition + a record of what happened)
        │        │
        │        └── M8 activity (needs buildings to house the activity)
        │
        └── M10 unified experience (needs all of the above, plus orbit↔surface continuity)
```

M8 and M9 both depend on M7 and are otherwise independent of each other; M9 first is the recommended order
because history is a property of records that already exist (ruins, abandonment, rebuilds), while M8 requires
new presentation of activity whose *authority* question the directive has already flagged as delicate.

---

## 5. Proposed order

1. **M6**, in the staged order set out in `VISUAL-007-M6-ARCHITECTURE-PROPOSAL.md`: coordinates first, then
   chunk residency, then streaming, then LOD, then wrapping and poles, then identity across save/load.
2. **M7**, in two steps: (a) place existing records in 3D with derived positions and a stability contract;
   (b) propose a persistence architecture for anything that cannot be derived, for auditor review before any
   schema change.
3. **M9**, because destruction, abandonment and rebuilding are already simulated and only need to be *kept* and
   shown.
4. **M8**, last of the settlement milestones, with an explicit authority boundary: simulated facts in one
   visual class, decorative motion labelled as decoration.
5. **M10**, once the two halves of the experience are individually sound.

---

## 6. Unresolved questions (for the Director, not for the implementer)

1. **Exploration extent.** Is a bounded ring around the player acceptable (the recommended reading of "bounded
   streaming"), or must a player be able to circumnavigate continuously?
2. **Poles.** Hard stop with a visible cap at the polar limit, or a different treatment (reduced-scale cap
   geometry, camera confinement)? The recorded grid clamps latitude; the presentation has to choose.
3. **Chunk granularity.** One cell per chunk at high detail, or several cells per chunk at today's density —
   the architecture document gives the decision rule and the calibration that settles it.
4. **Building identity.** Pin index identity with a test, or authorise an explicit identifier on building and
   part records (a save-schema change)?
5. **Village versus city in 3D.** Whether every settlement must be enterable and built in 3D from M7, or
   whether a distance LOD (town blockout) is acceptable until M8/M10.
6. **Observation versus exploration scale.** The biological observation experience is close-up and slow; the
   exploration experience is traversal. Whether they share one camera contract or two explicitly separate ones
   affects M6's camera work.

---

## 7. Coordination

Freebuff keeps primary ownership of visual and gameplay implementation. Codex keeps primary ownership of
independent QA, performance verification, regression infrastructure and playtesting, and should eventually test
independently: repeated tile loading and unloading, cross-tile navigation, building identity persistence,
building placement persistence, settlement save/load, historical development, streaming performance and memory
lifecycle. The M6 architecture document ends with the test matrix it proposes for that handover.

## 8. What this document does not claim

- No M6–M10 capability is implemented. The surface is still one focus cell; buildings are still 2D-only in the
  town view and absent from the 3D surface.
- No save-format change is proposed here.
- No acceptance criterion is met, amended or waived by recording this roadmap.
