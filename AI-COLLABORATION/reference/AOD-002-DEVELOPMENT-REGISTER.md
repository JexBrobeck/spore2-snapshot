# AOD-002 Development Register

Campaign: procedural content modules, built independently of the renderer.
Governance unchanged: no merge to main, no reference-hash re-cut, no save-schema change,
no self-acceptance. M6-REP-01 R4 (`c3dabc9`) stays CANDIDATE READY FOR AUDIT and is not revisited here.

Status values: NOT STARTED / IN PROGRESS / IMPLEMENTED / IMPLEMENTED — PARTIAL VERIFICATION /
CANDIDATE READY FOR AUDIT / BLOCKED / EXPERIMENTAL / SUPERSEDED / REJECTED BY DEVELOPER.

Branch: `aod-001/surfaces`. Session 2 head: `fd3deb7` (pushed). Session 1 head: `d14fe95`.

## Queues

**A — Implementation.** Unblocked; runs whether or not a browser exists.

| ID | Package | Status | Commit | Evidence |
|----|---------|--------|--------|----------|
| WP-02 | Procedural flora: species descriptors, LOD, wood/leaf split (`flora.js`) | IMPLEMENTED — PARTIAL VERIFICATION | `fd3deb7` | 32 checks. 11 species (7 tree forms, shrub, fern, grass, ground cover); LOD triangles 1,183 > 430 > 142; pairwise species aspect spread 0.25–0.97; 200 trees 322,879 tris in 299 ms |
| WP-03 | Animal anatomy, gait and hierarchical rig (`fauna.js`, `animation.js`, `rig.js`) | IMPLEMENTED — PARTIAL VERIFICATION | `fd3deb7` | 30 rig + 29 fauna checks. Weld error ≤ 2.0e-15 m across 5 plans × 9 phases; rest pose equals anatomy to 1e-9; IK reports unreachable targets without NaN; serpent/flyer get their own contracts |
| WP-04 | Fungal records, morphology, LOD, grounding (`fungi.js`) | IMPLEMENTED — PARTIAL VERIFICATION | `fd3deb7` | 29 checks. Five kinds, per-kind LOD (cap 174/88/4 tris), stand-in aspect drift 0.000, silhouette distance between kinds 0.616–1.492, grounding refusals on water/steep |
| WP-05 | Ground camera, terrain materials, atmosphere (`camera.js`, `materials.js`) | IMPLEMENTED — PARTIAL VERIFICATION | `d14fe95` | 19 checks; 437 rebases, world position bit-identical, naive control drifts 0.815 m |
| WP-06 | Settlement identity, persistence, grounding, lifecycle (`settlement.js`, `budget.js`) | IMPLEMENTED — PARTIAL VERIFICATION | `fd3deb7` | 67 checks. World+site identity, recorded vs regenerated provenance, growth keeps ids, lifecycle reason codes, duplicate/boundary detection, foundation report |
| WP-07 | Tile streaming as a proposal layer; HUD model (`tilestream.js`, `hud.js`) | IMPLEMENTED — PARTIAL VERIFICATION | `fd3deb7` | 23 checks. Enumeration 77/113/175 at 0/60/80°, bounded 4,096 at 89.9°; 480-frame traversal 598 builds, 0 rebuilds; owner-key bijection over 1,000+ tiles |
| WP-09 | Procedural harness page (`procedural/index.html`, `lab.js`) | IMPLEMENTED — PARTIAL VERIFICATION | `fd3deb7` | 12 export checks + rendered in a cloud browser (B-1/B-2) |

**B — Browser verification.** Ordered, independent of A.

| # | Target | Result |
|---|--------|--------|
| B-1 | `?view=wide&seed=aod2&stats=1` | **VERIFIED FIXED.** Ground is now grass/soil/rock/sand/water distinct; palettes are converted sRGB→linear and the sun/sky were cut from 2.35/1.05 to 1.85/0.62. HUD/legend intersection measured at 0 px for 320/480/768/1280 px widths. |
| B-2 | `?view=forest|fungi|fauna|town`, `?ui=0`, 1280×800 | **VERIFIED.** Five captures in `AI-COLLABORATION/renders/aod-002/wp09-lab/`. Measured `renderer.info`: wide 99,217 tris / 46 calls; forest 179,344 / 45; fungi 133,987 / 5; fauna 137,822 / 45; town 80,560 / 5. Arithmetic build totals are reported separately. |
| B-3 | `?seed=` determinism across loads | **QUEUED** — two-load comparison not run; determinism is currently proven at module level only. |
| B-4 | `flora`/`fungi`/`rig` inside `spike2/live/main.js` behind flags | **QUEUED** — source integration not started (WP-02b). |
| B-5 | `tilestream` adopted as `SpikeStream`'s ordered proposal input | **QUEUED** — needs an admission hook in `spike2/stream.js`; ranks and measures today but cannot change build order. |
| B-6 | Camera and materials in `main.js` | **QUEUED** |
| B-7 | HUD model in the real panel | **QUEUED** |

**C — Independent audit.** Two separate items, deliberately not merged:

- `M6-REP-01` R4 `c3dabc9` — audit requires further correction. Queued on its own and kept out of the visual
  campaign. It is not revised here.
- **AOD-002-AUDIT-01**, delivered 2026-12-02 against the frozen candidate `d14fe954…`, covering settlement,
  shared budget and streaming. Archived at `AI-COLLABORATION/reference/AOD-002-AUDIT-PART-1.md`; companion probe at
  `AI-COLLABORATION/reference/audit-tools/aod002-independent-probes.cjs`. A Freebuff read-only diagnostic of those
  probes at head `fd3deb7` gives **3 passed, 11 failed** — recorded in
  `AOD-002-AUDIT-PART-1-RUN-AT-fd3deb7.md`. That run is a diagnostic, not the independent verification; Codex runs
  the authoritative pass after PERF-003.

  **Publication record.** Commit `ac2802c7d9f22b4618d9ce73a795a4e1d1d6bb72` on `m6-spike-2-5-scale`. Published
  paths, with SHA-256 re-measured from the published bytes:

  - `AI-COLLABORATION/reference/AOD-002-AUDIT-PART-1.md` — 9,480 B —
    `1b13724fad4f4e19df0d123374d4c2e4a44ec942e66b0991463933c38e7da164`
  - `AI-COLLABORATION/reference/audit-tools/aod002-independent-probes.cjs` — 5,488 B —
    `89a48c21c3d91d5e35d621f2679c950fa436468e791a9d156e2ab85476571cb6`
  - `AI-COLLABORATION/reference/AOD-002-AUDIT-PART-1-RUN-AT-fd3deb7.md` —
    `a1b585d41e9a3ee71a808c160206c52fecfb34178d74f9283a5f28baf689b91e` (Freebuff diagnostic, not the audited document)

  Both archived files hash to the same values the supplied documents carry, so the archive is byte-identical to
  what the auditor delivered. `DESIGN-BIBLE-INDEX.md` was not modified and still lists twenty-nine proposals; no
  existing specification and no milestone numbering was touched.

**D — Integration.** Not started. Requires B-4/B-5 evidence plus Director authorisation.

**E — Audit corrections (AOD-002-AUDIT-01).** Queued as their own track. **Do not start these inside the flora,
fauna, fungi, camera or visual integration work, and do not let them block it.** None of them authorises a
production merge, a save-schema change, a simulation-rule change or an acceptance-threshold adjustment; the
qualified M6 terrain R3.1 foundation stays approved within its tested scope.

| ID | Correction | State at `fd3deb7` | Probe |
|----|-----------|--------------------|-------|
| AU-SET-01 | Namespace settlement identity by world **and** authoritative settlement; collision-safe structured refs; wrap normalised; successor communities distinguishable | World half done, settlement half open | 1 pass, 1 fail |
| AU-SET-02 | Stable infrastructure identity and placement through growth; expansion adds or revises records with provenance instead of moving existing ones | Open, reproduced (wall ±243 → ±513 m, same id) | fail |
| AU-SET-03 | Live presentation must not invent civic buildings or walls at zero population; an abandoned settlement may keep recorded structures | Open (4 buildings at population 0) | fail |
| AU-SET-04 | Correct triangle winding and outward normals for every roof, body, street and field quad; one-sided visual test, no DoubleSide masking | Open (flat roof normal Y = −48) | fail |
| AU-SET-05 | Rotated full-footprint and support-surface grounding with bounded grade and intervening samples; shoreline, steep and wrap cases | Open; the lab grounds against a sampler but the module still samples centre and unrotated corners | not probed |
| AU-BUD-01 | Deterministic admission for a frozen batch, or an explicit statement that order affects the online policy; variable costs and permutations | Open | fail |
| AU-BUD-02 | Reject or classify impossible requests; bound the deferred queue; validate configured capacities | Open | fail |
| AU-BUD-03 | Cross-category priorities, fairness and reserved capacity under shared total pressure | Open | fail |
| AU-BUD-04 | True per-category usage; reconcile totals; separate bookkeeping bytes from live resource ownership | Open | fail |
| AU-BUD-05 | Explicit allocation/release/eviction deltas; charge pending allocations; release only on disposal acknowledgement | Open | fail |
| AU-STR-01 | Camera tile must be an explicit build request charged against budget, never invented residency | Open | fail |
| AU-STR-02 | No residency with `maxBuild: 0`; define the mandatory-camera exception and its loading state | Open | fail |
| AU-STR-03 | Eviction must consider every resident key, not only the enumerated view ring | **Fixed in `fd3deb7`**, needs independent confirmation | pass |
| AU-STR-04 | Residency cap cannot be exceeded by the camera tile | **Fixed in `fd3deb7`**, needs independent confirmation | pass |
| AU-STR-05 | `residentAfter` must equal the result of the emitted operations | Open (same cause as AU-STR-01) | fail |

Entry condition for this queue: the current visual/biologic integration work reaches a checkpoint, or the Director
names an audit correction as the session's task. Correcting module behaviour is not the same as adopting it:
`tilestream.js` and `budget.js` remain uninstalled as shared production authority until these invariants hold.

## Session 2 — defects the browser found

Everything below was invisible to the module suites and visible in the first screenshot of each view.

1. **Chalk ground.** `materials.js` returns sRGB triples and says the caller converts; `lab.js` uploaded them as
   linear vertex colours. Fixed with one `srgbToLinear()` applied at every colour upload.
2. **Leaf budget overrun.** Thinning divided remaining budget by a fixed 4 triangles per anchor, but needle and
   frond styles emit 3 quads (6 triangles). Alien trees overran their cap. Fixed by deriving the divisor from
   `LEAF_QUADS`; the test asserts budget equality for every species.
3. **LOD shrank trees.** A coarse LOD drops generations without rescaling the ones it keeps. Fixed by sizing the
   first segment against the summed chain, so total reach equals species height at every LOD.
4. **Rig stood animals on their tails.** `poseRig` gave the root joint an identity quaternion, discarding the
   bone's rest orientation; children were all built against that rest frame, so the whole animal rotated 90°.
   Its 29 checks passed because they only compared the hierarchy with itself. Fixed, and a new check asserts the
   rest pose equals `fauna.anatomy()` for every plan.
5. **Settlement measured terrain 1,370 km away.** The harness sampler treated `toGeo`'s *absolute* latitude as an
   offset, displacing every foundation sample by `lat · R`. Fixed to subtract the anchor. Foundation relief for
   40 buildings fell from 3.58 m to 0.035 m, 0 of 40 outside the 0.35 m tolerance.
6. **Stale ES modules.** The static server sends no cache headers and the browser reused a cached `rig.js`, making
   a correct fix look inert. Module URLs now carry `?v=` build tags.

## Known defects, carried forward

- **Sparse mid/far canopies.** At LOD 1–2 the arid and needle styles keep so few anchors that a tree can still read
  as sticks at 100 m+. LOD-2 leaf size is boosted 2.6×; more is needed.
- **One draw call per bone.** The animal is drawn as one mesh + one joint ball per bone, which is 40 of the 46
  draw calls in animal views. A merged dynamic mesh per plan is the obvious fix; not done.
- **Town wall and outer streets overshoot.** The wall is straight segments across the shelf and the outer street
  ring extends past the buildings; both read as floating ribbons from the town camera.
- **No authoritative world or settlement id in the lab.** `worldId` is the documented default
  (`world:unspecified`) and provenance is `regenerated`, so §7.1/7.2 are satisfied in mechanism, not in data.
- **No skinning.** The rig is welded and hierarchical but bones are rigid capsules; feet slide and IK targets the
  ankle only. Declared approximation, unchanged.
- **`tilestream` cannot reorder admissions.** `spike2/stream.js` exposes no "admit this key" entry point.
- **UMD/ESM split remains** for `settlement.js` and `budget.js`.
- **The lab ground is synthetic** and 520 m across; it is a verification instrument, not recorded geography.

## Next three tasks

1. **WP-02b** — integrate `flora.js` into `spike2/live/main.js` behind `?flora=1`: select species from real
   ecological records, derive model seeds from species + canonical anchor id (never camera), keep the existing
   instanced vegetation as the default fallback, dispose on tile eviction, and keep M6-REP-01 R4 marked as an
   experimental dependency.
2. **WP-03b/WP-04b** — `?fungi=1` and `?fauna=1` in the same renderer using the same anchor and budget rules.
3. **B-4** — browser-verify those flags on the real terrain, then add the `stream.js` admission hook so
   `tilestream` can order builds (B-5).

## WP-02b — procedural flora in the live renderer (behind `?flora=1`)

**State: integrated and running; not yet an improvement, and not the default.** `spike2/live/main.js` now grows each
tile's own recorded ecological assignment through `flora.js` when `?flora=1` is present. The default page requests
exactly the files it requested before and still uses the crown vocabulary, which is why the change is safe to land
while the look is still wrong.

What the integration does:

- Kingdom stays a record. Plants become flora; fungi keep their R3 silhouette until WP-03b owns them, so a tile's
  presented count is flora instances plus that fungal count rather than flora alone.
- The module is a dynamic import. Tiles built while it is in flight use the crown path, and the arriving module
  disposes and rebuilds the resident set once so the flag takes effect immediately; the first run of this build
  proved the need for it — 60 tiles had been built on the crown path with zero flora geometries.
- One uploaded geometry per species, detail level and variant, shared across resident tiles and capped at 240. At the
  cap the code reuses an existing variant instead of disposing geometry a resident tile is still drawing with.
- Detail level by band: LOD 1 near, LOD 2 mid. Per-tile presentation ceiling 220 plants.

Measured in the cloud browser at 1280×800, `?flora=1&ui=0`, forest site:

- 60/60 resident tiles on the flora path, 1,415 flora instances, 373,108 flora triangles, 90 cached variants.
- Species actually grown: broadleaf, conifer, shrub, grass, groundcover — five, from the tile's own records.
- `eco.presented` total 3,234, identical to the crown path over the same tiles: the allocation is unchanged, only the
  geometry differs.
- Default page `?ui=0`: 60 tiles, 3,234 presented, `flora.enabled false`, no console or page errors.

**Defect found by looking (WP-02b-fix, queued).** At streaming LODs the pipe-model tree renders as a bare trunk with a
few specks: the wood skeleton takes most of the triangle budget and leaf thinning removes nearly all foliage.
Measured on a broadleaf at this seed: LOD 1 = 61 leaf clusters / 430 triangles; LOD 2 = 19 / 142; LOD 0 unbudgeted =
178 / 1,183. The 1280 capture (`renders/aod-002/wp02b-flora-1280.png`) shows pale skeletal poles where the crown path
had full canopies, so the flora path is currently a downgrade in silhouette. It needs a canopy level of detail
(shell or clustered cards) and a per-tree budget that reserves leaf room, before it can be considered for the default.

Cost, recorded not claimed: 171 draw calls and a 190 ms frame in this software-rendered cloud browser. Those numbers
are the browser's, not a platform measurement, and are not a performance verdict.

**F — Biology audit corrections (AOD-002-AUDIT-02).** Second independent review, frozen target `d14fe95`, archived at
`AI-COLLABORATION/reference/AOD-002-AUDIT-PART-2-BIOLOGY.md` (byte-identical, `9160acaf…`). The auditor's probe is
preserved at `audit-tools/aod002-biology-probes.mjs` and executed twice by Freebuff: **0 passed, 13 failed** on the
frozen snapshot, **1 passed, 12 failed** at head `a624bf0`. Output in `AOD-002-AUDIT-PART-2-BIOLOGY-RUN.md`. Queued
alongside E; same rules — no production merge, no new simulation semantics, no save change, no milestone acceptance.

*Reconciliation with work already underway, so nothing is duplicated:*

- **FU-02 is done.** `describe` and `build` now share one seed namespace; the probe passes at head and predates the
  report. Do not re-open.
- **FL-02 is the canopy defect I found by looking in WP-02b.** Two leaf cards per anchor are coplanar (both normals
  equal `dir`), so a "crossed" card pair renders as a single plane — which is why the LOD trees read as bare poles.
  WP-02b-fix and FL-02 are one task, not two.
- **FL-06 explains the rest of WP-02b's look.** Changing the budget changes recursion depth *and* the RNG sequence, so
  the low-detail tree is a different tree, not a cheaper one. A canopy LOD has to be a realization of a stable
  morphology graph, which is exactly what FL-06 requires.
- **FL-01, FU-01 and SET-04 are one defect family**: emitted triangles wound inward while declared normals point out,
  invisible because materials are front-sided and normals are recomputed from winding. Correct them together across
  settlement, flora and fungi rather than three times.
- **FA-01 and AN-01 land on the rig**, not just the lab: `rig.js` poses through `applyIK`, which consumes the declared
  limb lengths that FA-01 shows are shorter than the bones, and `ikTwoBone`'s degenerate pole is the collinear case
  `rig.js` was never tested against. The rig's 30 checks are about connectivity and rest-pose equality, not these.
- **AN-03 is partly covered by `rig.js`** (per-plan contracts, parent-child pose), but `animation.js` itself still has
  quadruped-only gait offsets and no skeletal hierarchy, so the module finding stands.

| ID | Correction | State at `a624bf0` | Probe |
|----|-----------|--------------------|-------|
| BIO-FL-01 | Outward winding for wood and both cap ends; geometric normal must agree with declared normal; front-sided browser test | Open | fail |
| BIO-FL-02 | Distinct leaf card planes or volumetric crowns; measure normal separation and projected occupancy | Open; same task as WP-02b-fix | fail |
| BIO-FL-03 | Enforce the triangle cap on wood *and* leaves, or reject/degrade explicitly; sweep boundaries, sides and seeds | **Open and worse** (69 → 84 tris at cap 64; 90 → 108 with 12 sides) | fail |
| BIO-FL-04 | `fern`/`grass` must honour or reject the requested budget (352 and 152 against 16) | Open | fail |
| BIO-FL-05 | `crownRadius` must constrain the emitted crown, not just be reported | Open, not probed | — |
| BIO-FL-06 | Stable morphology graph with per-branch streams; LOD realizes it rather than regenerating the tree | Open; explains WP-02b's silhouettes | — |
| BIO-FA-01 | Limb lengths derived from rest endpoints, or geometry built from declared lengths; all bones, all plans | Open (0.3008 m actual vs 0.3 declared on the first limb) | fail |
| BIO-FA-02 | One dimensional scaling contract; torso radius currently scales ≈ mass^0.70, not the declared 0.37 (ratio 5.05 vs 2.34) | Open | fail |
| BIO-FA-03 | Seed must exclude mass; mirrored pair draws instead of independent sides | Open, not probed | — |
| BIO-FA-04 | One head-to-tail serpent chain; check order, lengths, overlap | Open, not probed | — |
| BIO-AN-01 | Least-aligned axis fallback in `ikTwoBone`; collinear pole yields an invalid knee at 0.5 m with `reachable: true` | Open | fail |
| BIO-AN-02 | One contact schedule; `gait` and `footfall` disagree on stance lift (0.5 vs 0) | Open | fail |
| BIO-AN-03 | Plan-specific gait or explicit unsupported; hierarchical FK rather than independent pivots | Partially touched by `rig.js`; module open | — |
| BIO-FU-01 | Outward winding for cap lathe, stem and coral; inspect front-sided render | Open | fail |
| BIO-FU-02 | `describe` must equal built mature parameters | **Done in session 2** | pass |
| BIO-FU-03 | Reject unsupported kinds and non-finite habitat; no silent substitution | Open | fail |
| BIO-FU-04 | One deterministic shared profile for bracket lobes; validate edge continuity | Open, not probed | — |
| BIO-FU-05 | Declared attachment point and bounds per morphology; puffball origin sits at y=0 | Open, not probed | — |
| BIO-FU-06 | Caller-supplied geometry budget; growth-stable topology and anchors | Open, not probed | — |

**BIO-ADAPTER-01 is queued as a contract, not implemented.** The auditor proposes it as a read-only phenotype
integration shape, explicitly not an API migration, and warns against inventing meanings for record enums — including
the existing finned/aquatic limb readings, which the five new templates do not supersede. It is recorded here as a
design item because implementing it would be a new integration surface, and no such authorization exists. `MORPH-001`,
`LIFE-001` and `ARCH-001` remain complementary proposals, not implementation authorizations.

**G — Camera, materials and HUD (AOD-002-AUDIT-03).** Third independent review, delivered as text, reviewed candidate
`fd3deb75`. Archived at `AI-COLLABORATION/reference/AOD-002-AUDIT-PART-3.md`; a transcription rather than a verified
copy, since this audit had no attachment digest to compare against. Same rules as E and F: no save-schema change, no
simulation-rule change, no acceptance-threshold change, no canonical merge.

*Reconciliation:* none of these three modules has changed since the freeze. `git diff d14fe95..fd3deb75` and
`fd3deb75..HEAD` are both empty for `camera.js`, `materials.js` and `hud.js`, so there is **no completed correction to
duplicate** and all eighteen findings are open at head. The camera suite reproduces the developer-reported figure exactly
when run here: `19 passed, 0 failed`. One gap worth naming: **the HUD has no suite of its own**. `hud.js` is exercised
only incidentally inside `t_aod_tilestream.js`, so the 241-suite table's "Camera and materials 19" is the camera suite
and HUD-01…07 currently have no direct coverage at all.

| ID | Correction | State at head |
|----|-----------|---------------|
| CAM-01 | Swept collision or bounded movement subdivision; narrow obstacles and diagonal movement | Open |
| CAM-02 | Explicit unavailable-terrain result; never substitute zero elevation; block movement into unloaded terrain | Open |
| CAM-03 | Bounded three-dimensional local-coordinate envelope, not horizontal-only rebasing | Open |
| CAM-04 | Separate front-facing, in-depth-range, in-viewport and actually visible in `projectPoint` | Open |
| CAM-05 | Expose discarded time and accumulator semantics from `makeStepper` | Open |
| CAM-06 | Explicit yaw-to-compass conversion; verify N/E/S/W against canonical geography | Open |
| MAT-01 | Normalised ground/rock/snow weights, separated from shoreline factors | Open |
| MAT-02 | Live snow from authoritative climate, not latitude; frozen/temperate/hothouse fixtures | Open (lab approximation only) |
| MAT-03 | One fog contract, or a documented distinction, between `lightTransmission` and `FogExp2` | Open |
| MAT-04 | Reject non-finite environmental inputs instead of emitting invalid colours | Open |
| MAT-05 | Preserve a future atmospheric adapter; do not simulate atmosphere to satisfy it | Queued as design, not implemented |
| HUD-01 | Fungal focus kind, independently inspectable — the validator still rejects `fungus` | Open (confirmed at `hud.js:111`) |
| HUD-02 | Initial notices normalise against the current HUD tick | Open |
| HUD-03 | Bounded notice storage with explicit overflow behaviour | Open |
| HUD-04 | World/session reset contract for save load and world replacement | Open |
| HUD-05 | No duplicate prompt identities, no ambiguous action routing | Open |
| HUD-06 | Focus identity distinguishes world, lineage, individual, representative and reconstruction | Open |
| HUD-07 | Live notice expiry on the declared clock, not rendered frames | Open |

Entry conditions follow the auditor's order: CAM-01, CAM-02, HUD-01 and HUD-04 when their live integrations begin.
HUD-01 is a small, isolated change in a tested pure-data module, so it is the natural first item if a single correction
is wanted before integration starts — it requires adding a focus kind and coverage, not a contract change.

**Campaign sequencing, recorded from the auditor.** The initial source-audit campaign across the ten procedural modules
is now complete. The next priority is reconciliation against newer revisions rather than further specifications, then
reviewing independent regression results, inspecting the combined living-world renderer, establishing the LP-01
technical disposition, and finally an independent playable review. That places **B-4 (integration)** — not another
module — as the strategic next step for this workstream.

## WP-02b-fix — audit corrections folded into the flora integration

Independently audited candidate: `a624bf0014ab8defbe34015aac8e8b662be789eb`. Corrections land in the same track, not a
new one. Production acceptance is still held and the flag is still `?flora=1`.

| Finding | Correction | Verified how |
|---|---|---|
| WP02B-01 | Fungi keep drawing. The crown loop always runs; with flora active it skips every kind except `KIND_OF.fungus`. | Forest fixture: kind `4` = 1,819 fungal instances in the scene, `ecology.presented` = 3,234 = `allocated`. |
| WP02B-02 | `disposeFlora()` releases every cached wood/leaf geometry and the three materials exactly once; the map is cleared. | `disposeRenderer()` → `floraReleased {geometries: 32, materials: 4}`; second call `alreadyDisposed: true`; `flora().geometries` 0 afterwards. |
| WP02B-03 | The terrain sampler is a parameter (`sampleGround: gAt`), not a free variable. | The fallback is now reachable by construction; `gAt` is no longer referenced outside `buildTile`. |
| WP02B-04 | `allocated`, `eligible`, `written`, `resident` and `matrices` are separate; one identity per organism, not per part. | Forest: allocated 3,234 / eligible 1,415 / written 1,415 / matrices 2,687 / fungus 1,819; `written + fungus = presented = allocated`. Grass: 3,600 / 2,057 / 2,057 / 3,235 / 1,543, sum exact. |
| WP02B-05 | Cache keys are `lineage \| morphology \| lod \| variant`; lineage is the authoritative record id, morphology is derived. | 20 cached variants, keys such as `23\|broadleaf\|2\|0`; no name-only key exists. |
| WP02B-06 | Split wood/leaf geometry, leaf cards two-sided by construction, wood front-sided, vertex colours converted sRGB→linear once at upload, canopy uses instance colour. | Visible in the capture: trunks and canopies shade differently, foliage no longer vanishes from one side. |
| WP02B-07 | Seed from `modelSeed(morphology, lineage + ':' + variant)` — no tile index or subdivision in the seed. | Variant keys carry no tile coordinates; the same lineage resolves to one geometry across tiles. |
| WP02B-08 | The dynamic import returns immediately after shutdown; `addFloraInstances` refuses when disposed. | Shutdown path above; no resources created after `disposeRenderer()`. |

**Canopy correction.** Every tree now carries a 20-triangle crown at the species' own canopy height (`0.78 × height`)
and radius, so a distant LOD keeps a silhouette instead of a bare pole. Crown instances: 1,213 forest, 830 fungus, 0
grass (the grass fixture has no trees, which is the correct zero case for crowns rather than a failure).

**Verification matrix actually run** (cloud browser, 1280×800, `?flora=1&ui=0` unless stated):

| Fixture | Tiles | Flora organisms | Fungal | Presented | Matrices | Meshes/tile |
|---|---|---|---|---|---|---|
| forest | 60 | 1,415 | 1,819 | 3,234 | 2,687 | 10.0 |
| grass | 56 | 2,057 | 1,543 | 3,600 | 3,235 | 5.0 |
| fungus | 56 | 1,093 | 2,647 | 3,740 | 2,055 | 10.2 |
| default (`?ui=0`) | 60 | 0 | 0 | 3,234 | 0 | 0 |

Default-path regression: flora never loads, five crown kinds draw, presented 3,234, no console or page errors — the
pre-WP-02b behaviour is intact. No empty flora tile in any fixture.

**What the run does not cover.** There is no zero-cover fixture on this page, so that case is unverified rather than
passing. The geometry cache never approached its 240-entry cap (20–22 entries), so saturation behaviour is untested.
Traversal-and-return was not exercised; only cold loads. The visual check is one 1280 capture per fixture, not a
silhouette comparison.

**Two defects found by doing this.** The first build crashed the page outright: `trackDisposal` is hoisted, but its log
and counters are `const` declared later, so calling it from the flora block hit the temporal dead zone — the page was a
blank 502-looking failure that was actually a module-init exception. Registration now happens beside the other tracked
resources. The first accounting pass also reported `presented` as the sum of wood, leaf and canopy matrices, which
inflated it above `allocated`; identities are now per organism and matrices are counted separately.

**Remaining visual issue, recorded not hidden:** the crowns are stylised low-poly volumes and read dark. They fix the
bare-pole defect and keep a silhouette across LOD, but a leaf-card or billboard canopy would look better at the near
band.

### WP-02b-fix, second pass (reviewed `1fef95e` / `2e0638e`)

| Correction | State | Evidence |
|---|---|---|
| 1. Resident identities must include fungi | **Closed** | 3,234 identities = 1,415 plants + 1,819 fungi, zero duplicate ids; plants still come from the flora records, fungi from the crown path, and `instances` is no longer replaced wholesale. |
| 2. Canopy matrices uncounted | **Closed** | Parts 2,687 + canopy 1,213 = 3,900 total, reported separately and combined. |
| 3. Variant choice aggregated across a bucket | **Closed** | Variant now hashed per organism from `lineage@tile:u:v`; bucket membership can change without altering a survivor's shape. |
| 4. Canopy outside the per-organism triangle budget | **Closed** | Crown triangles 24,260 inside the 399,006 total; `trianglesPerOrganism` 282. |
| 5. Zero-cover, mixed coverage, cache saturation, traversal, return, independent scene accounting | **Open, untested** | No fixture covers them; they stay open by instruction. |

Crown volume is retained as the distant representation, per the disposition; improving near foliage stays a later task.

### Hard emitted-cost budget (WP-02b-fix R2 follow-up)

The R2 review was right: an honest total is not a maximum. The flora path now prices each organism — wood, leaf cards
and its 20-triangle crown — and admits only as many as the tile's remaining triangle budget can pay for, so emitted
flora triangles cannot exceed `FLORA_TILE_TRIS` (12,000 per tile) by construction.

Enforcement is demonstrated with negative controls, because a run that stays under the cap proves nothing:

| Cap | Max tile | Total | Organisms | Suppressed | Attributed to triangles | Over cap |
|---|---|---|---|---|---|---|
| 12,000 (default) | 8,354 | 399,006 | 1,415 | 0 | 0 | 0 |
| 2,000 | 1,992 | 118,924 | 528 | 887 | 887 | 0 |
| 0 | 0 | 0 | 0 | 1,415 | 1,415 | 0 |

`?floraTris=N` drives the cap for exactly this purpose. Default path re-checked afterwards: 60 tiles, flora never loads,
3,234 presented, five crown kinds, no flora records.

**Still open, and not closed by this:** FL-03 in `flora.js` itself — `treeSpec` can emit more triangles than the budget
passed to it (69 against a 64 cap at the freeze, 84 at head; 90 and 108 with `trunkSides: 12`). The tile budget now
prevents that overshoot from escaping a tile, but the per-tree contract inside the module is still unenforced. The
extended verification gaps — zero-cover, mixed coverage, cache saturation, traversal, return, independent scene
accounting — also remain open, as does cross-tile phenotype continuity, which depends on stable-anchor integration.

### FL-03 closed — the tree budget is now a construction rule

`treeSpec` measured wood **after** growth, then clamped the leaf allowance to zero, so a tree could exceed the budget it
was given and report a clean `stats` object anyway. Enforcement now happens during construction:

- wood is measured from the emitted segments;
- a quarter of the budget is reserved for foliage before leaves are chosen, so a skeleton cannot starve the canopy;
- when the skeleton alone overruns, the deepest generation is pruned and the new tips are re-capped so the surface stays
  closed;
- a request below the smallest representable tree (one four-sided segment with both caps, 16 triangles) is raised to the
  floor and the substitution is recorded in `stats.budgetFallback`, not hidden;
- a final guard throws if any future change reintroduces an overrun.

**Historical failures preserved**, same fixture as `AOD-002-AUDIT-02` (`treeSpec(4211, {light .95, moisture .95, wind .2})`):

| Case | `d14fe95` (freeze) | `1fef95e` (head at audit) | now |
|---|---|---|---|
| `budget: 64` | 69 | 84 | **56** |
| `budget: 64, trunkSides: 12` | 90 | 108 | **64** |

**Extended sweep:** 312 configurations — 11 species × 3 LODs × budgets `{16, 24, 32, 48, 64, 80, 100, 150, 220, 400, 700,
1800}` plus each LOD's own default — emitted **0** over-budget results. Smallest emitted geometry is 16, the floor. The
existing flora suite still reports `32 passed, 0 failed`, and LOD ordering is unchanged (1183 > 430 > 142), so the change
does not flatten the detail ladder.

**Suppression attribution, measured in the live renderer** (`?floraOrgs=N`, `?floraTris=N`):

| Configuration | Organisms | Suppressed | By organisms | By triangles | Reconciles |
|---|---|---|---|---|---|
| baseline | 1,415 | 0 | 0 | 0 | yes |
| `floraOrgs=5` | 300 | 1,115 | 1,115 | 0 | yes |
| `floraTris=2000` | 528 | 887 | 0 | 887 | yes |
| `floraTris=1200&floraOrgs=60` | 336 | 1,079 | 0 | 1,079 | yes |

Every loss has exactly one named cause; when both limits are already spent the triangle cause is reported once rather
than double-counted, and no tile exceeded its cap in any configuration.

**Not closed by this, and not claimed:** `plantSpec`/`plantGeometry` still ignore a requested budget (FL-04 in
`AOD-002-AUDIT-02`), so ferns and grass remain unbounded by their caller. Regional budgets, cache saturation, cross-tile
phenotype continuity (M6-REP-01 dependent), zero-cover and mixed-coverage fixtures, traversal, return and independently
enumerated scene accounting all stay open. WP-03b (fungal integration) has not started.

### WP-03b — fungal bodies in the live path, behind `?fungi=1`

Fungal organisms can now be drawn from `spike2/procedural/fungi.js` instead of the shared R3 crown silhouette. The flag
is opt-in and reversible: with `?fungi=1` absent, the module is never imported, the crown loop is untouched, and the
default path is byte-for-byte the same code as before.

What the path does per organism: builds a descriptor with `fromRecord` (so every trait reports `record`, `derived` or
`record+derived`), reads the site's recorded habitat (`g.moisture`, `g.light`, slope), asks the module for the body at the
tile's LOD, uploads it once per `kind|lod` into an owned cache, and asks `ground()` for the footing before placing it.
Bodies are never emitted past the module's own `budgetFor` allowance, and the tile has its own organism and triangle
ceilings (`?fungiOrgs`, `?fungiTris`).

Measured in the live renderer, `site=fungus`, 56 tiles:

| Configuration | Bodies | Triangles | Suppressed | By organisms | By triangles | By grounding | Worst tile | Over cap |
|---|---|---|---|---|---|---|---|---|
| crown path (no flag) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `fungi=1` | 2,381 | 288,969 | 266 | 0 | 266 | 0 | 5,992 / 6,000 | 0 |
| `fungi=1&fungiTris=400` | 224 | 20,348 | 2,423 | 0 | 2,423 | 0 | 400 / 400 | 0 |
| `fungi=1&fungiOrgs=5` | 280 (= 5 × 56) | 36,900 | 2,367 | 2,367 | 0 | 0 | 1,100 / 6,000 | 0 |

Kinds in the default run: cap 496, bracket 509, coral 437, puffball 514, mat 425 — five recorded morphologies, not one
silhouette. Every descriptor reported provenance `record+derived`: the habitat numbers come from the record, the kind is
derived because the recorded morphology names are not the module's vocabulary. No page or console errors. The default
flora path was re-checked afterwards: 60 tiles, 3,234 presented, unchanged.

Geometry is owned by `FUNGI_GEO` and registered with the existing disposal tracker; `disposeFlora` releases the cache
once at shutdown, so evicting a tile can never dispose a body another tile still draws. `?fungi=1` was **not** enabled by
default, and nothing about production acceptance changed.

### Reconciliation: the 44 and the 56

Both numbers are real and they are different organisms, not a disagreement about the same case:

| Fixture | Emitted |
|---|---|
| `treeSpec(4211, {light .95, moisture .95, wind .2, budget 64})` — the AOD-002-AUDIT-02 fixture | **56** |
| `treeSpec(4211, {species: 'broadleaf', budget 64})` — explicit species, default habitat | **44** |

The commit message quoted 44 (its own broadleaf fixture); the delivery table quoted 56 (the audit fixture). The habitat
props change leaf style and density, hence the count. Both are under 64, and both are now pinned in
`tests/t_aod_flora_budget.js`.

### Correction to the sweep's composition

The reported "312 configurations" was measured with a `try/catch` that skipped refused species, so it counted the
attempts that succeeded — which happened to be exactly 312 while 117 herbaceous attempts were refused and hidden. The
honest definition: **8 woody species × 3 LODs × 13 budgets = 312**, with `treeSpec` refusing ferns, grass and groundcover
because those belong to `plantSpec` (FL-04). The executable test asserts the case count and fails if any attempt is
refused, so the sweep can no longer hide a skip.

### Cache suppression, per the disposition

A failed geometry-cache admission still increments `suppressed` without a distinct cause. Per the
auditor's own instruction this is deferred to cache-saturation verification rather than guessed at now; the cap has not
been reached in any run (10 of 64 fungal variants, 20–22 of 240 flora entries).

### WP-03b-fix — five corrections, each measured

**1. Resident accounting.** With the fungal module active, `instances` now carries only organisms it admitted: an
allocated-but-suppressed fungus is not a resident. The tile reports `allocated`, `written`, `suppressed`, and
`instancesEnumerated` — the last counted by walking the tile's scene graph for `fungus:*` instanced meshes, not by
trusting the write counter. Measured over 56 tiles: allocated 2,647 = written 2,487 + suppressed 160; enumerated 2,487 =
written; resident fungal identities 2,487 = written.

**2. Geometry identity.** Cache keys are now documented phenotype classes: `species | humidity bin | substrate bin |
light bin` at three bins per axis, with the class centre used for construction. Every geometry-defining input is in the
key, so the first-arrival lineage or habitat can no longer decide an unrelated organism's appearance; a different input
lands in a different class. The site resolves to 168 classes over 6 variant geometries.

**3. Provenance.** No invented growth or presentation default is passed as a recorded trait. The descriptor is built from
the species identity alone and the class habitat applied explicitly, reporting `derived-class` — 2,487 of 2,487 in the
default run. `morphologySource: 'derived'` is stated per record, and `provisional` distinguishes an unowned organism from
an authoritative individual identity (owner key null → provisional, not a first-come claim).

**4. Grounding.** The footprint handed to `ground()` is the built body's own extent multiplied by the scale that will
actually be applied, so a larger body sinks by its real footprint. Water, slope above the module limit, non-finite
heights and gradient-dependent mat tilt are exercised in `tests/t_wp03b_fungi.js`; a non-finite sample yields finite
numbers rather than NaN reaching the scene.

**5. Suppression.** Five distinct causes: organism limit, triangle limit, grounding rejection, invalid
descriptor/construction failure, cache refusal. Every suppressed organism has exactly one; the totals reconcile to
`suppressed` in every configuration measured.

Live renderer, `site=fungus`, 56 tiles, flags exercised individually and together:

| Configuration | Written | Suppressed | Triangles | Max tile | Over cap | Causes reconcile |
|---|---|---|---|---|---|---|
| default (no flags) | 0 | 0 | 0 | 0 | 0 | yes |
| `flora=1` only | 0 | 0 | 0 | 0 | 0 | yes |
| `fungi=1` only | 2,487 | 160 (triangles) | 281,962 | 5,856 / 6,000 | 0 | yes |
| `flora=1&fungi=1` | 2,487 | 160 (triangles) | 281,962 | 5,856 / 6,000 | 0 | yes |
| both, `fungiTris=0&floraTris=0` | 0 | 2,647 (triangles) | 0 | 0 | 0 | yes |
| `fungi=1&fungiOrgs=3` | 168 (= 3 × 56) | 2,479 (organisms) | 14,976 | 360 | 0 | yes |

Traversal and return: forest then back to the fungus site reproduced 2,487 bodies exactly. No page or console errors in
any run. The default path remains untouched (3,740 presented on the fungus site with no flags, crown loop drawing fungi).

**Sweep correction, per the disposition:** the boundary list already contained all three LOD defaults, so the earlier 312
included 24 repeated executions. The test now runs 288 unique configurations and states the 24 duplicates it removed.

**Still open, not claimed:** FL-04 herbaceous budgets; the fungal winding and continuity findings; regional budgets; cache
saturation (6 of 64 fungal variants, 20–22 of 240 flora entries — the refusal cause is implemented but has not been
exercised); M6-REP-01 continuity. No acceptance evidence was manufactured for unavailable fixtures.

### FL-04 closed — herbaceous geometry budgets are enforced

The plant path carried a declared budget on every spec (600 for ferns, 400 for grass and groundcover) and
`plantGeometry` ignored it; the numbers were a label, not a limit. `plantSpec` now measures the exact emitted cost with the
same formula the geometry builder uses — `(spine points − 1) × 2 + leaflets × 2` per frond or blade — and thins until the
budget is met:

- whole fronds/blades first, dropped evenly so the plant thins rather than loses one side;
- then leaflets within the surviving frond;
- then spine points, down to the two-point floor;
- a request below two triangles is raised to the floor and recorded in `stats.budgetFallback`.

Defaults are unchanged: current emissions already sit under the declared ceilings (fern 256/600, grass and groundcover
112/400), so the live path builds the same geometry as before. Verification:

| Check | Result |
|---|---|
| Herbaceous sweep: 3 kinds × 3 LODs × 10 budgets | 90 cases, 0 over budget |
| Default geometry | fern 256, grass 112, groundcover 112 — unthinned |
| Budget 8 | exactly 8 triangles, items pruned |
| Budget 1 | floor 2, recorded as `{requested 1, applied 2}` |
| Existing flora suite | 32 passed, 0 failed |
| Live default path | 60 tiles, 1,415 written, 399,006 triangles, worst tile 8,354, 0 over cap |

`tests/t_aod_flora_budget.js` now reports 11 passed: the three preserved FL-03 fixtures, the 288-unique sweep, the detail
ladder, the foliage reserve, and four FL-04 checks. Live flags were re-exercised after the change: no flags (3,234
presented), `flora=1` only (identical to before), `flora=1&fungi=1` (1,093 plants + 2,487 fungi), and a tight 1,500-triangle
cap (1,055 suppressed, all attributed to triangles, no tile over cap). No page or console errors.

**Status of the WP-03b-fix disposition:** all five items were delivered in `cbcfbce` (code) and `437e162` (record) before
this increment — resident identities limited to admitted bodies with independent scene enumeration, phenotype-class cache
keys, `derived-class` provenance with no invented growth, scaled-footprint grounding, and five disjoint suppression
causes. The sweep now runs 288 unique configurations rather than 312 with 24 repeats.

**Still open:** fungal winding and continuity findings; regional budgets; cache saturation (6 of 64 fungal variants,
20–22 of 240 flora entries); M6-REP-01 stable-anchor continuity. No acceptance evidence was manufactured, and
production flora acceptance remains held.

### WP03B-04 corrected — measured extent and applied grounding transform

**A. The footprint now comes from where the module puts it.** `buildAt` returns the measured extent under
`built.descriptor.standIn`; a top-level `built.standIn` does not exist. Reading it produced the unit fallback, so every
body was scaled and grounded against a 1 × 1 footprint. The live cache now reports the real extents: 1.642 square for one
kind, 5.421 × 4.146 for another, 4.142 × 1.053 for a third, and 3.8 × 0.2 for the mat. Sink depth therefore follows the
body that is actually drawn.

**B. The tilt is applied, and required measured terrain to exist at all.** Two defects were stacked here: the instance
rotation was yaw-only, and `ground()` only returns a lean when it is given a gradient — the integration passed only a
recorded gradient, which this world does not supply. The path now differences the terrain sampler on a 0.5 m cross to get
the slope and downhill direction, passes that gradient to `ground()`, and composes the returned lean into the instance
matrix in YXZ order (`tiltY`, `yaw`, `−tiltX`). The recorded slope is used only when the sampler gives nothing usable.

Verified by reading the emitted instance matrices, not the module's return values:

| Fixture | Bodies | Mats | Tilted mats | Caps | Tilted caps | Max inclination | Up·Y |
|---|---|---|---|---|---|---|---|
| `fungiKinds=mat&fungiSlope=0.4` | 2,647 | 2,647 | 2,647 | 0 | 0 | 0.2000 rad | 0.9801 |
| `fungiKinds=mat`, natural terrain | 2,647 | 2,647 | 2,542 | 0 | 0 | 0.2118 rad | 0.9777 |
| `fungiKinds=cap&fungiSlope=0.4` | 2,391 | 0 | 0 | 2,391 | 0 | 0 | — |
| default | 2,487 | 0 | 0 | 2,487 | 0 | 0 | — |

The 0.4 rad fixture produces exactly the module's documented lean (slope × 0.5 = 0.2 rad, up·Y = cos 0.2). Upright bodies
stay upright; only mats follow the slope. The product site contains no mat species, so `?fungiKinds=mat` and
`?fungiSlope=` are verification fixtures, off by default and recorded as such, not a product path.

Preserved: upstream water exclusion, provisional ownership distinct from authoritative identity, `derived-class`
provenance, five disjoint suppression causes, the owned geometry cache, and no competing placement or residency authority.
Default run unchanged at 2,487 written / 160 triangle-suppressed, allocating 2,647, reconciling exactly, no tile over cap,
no page or console errors.

**Next in the track:** FL-01 surface winding and FL-02 leaf orientation, plus the fungal winding finding, then experimental
live fauna integration with recorded characteristics and bounded ownership.

### WP03B-04 qualifications closed; FL-01, FL-02 and FU-01 corrected

**Directional grounding.** A world-space lean composed inside YXZ was rotated by the organism's yaw, so the inclination
magnitude was right and its direction was arbitrary. The instance transform is now `qLean(world) × qYaw(local)`: the lean
is built from the world downhill direction and applied after the local yaw. Verified against independently computed up
vectors on slopes along x, z and the diagonal, across 218–849 distinct yaw values per run:

| Fixture | Expected up | Mean measured up | Worst angular error |
|---|---|---|---|
| `fungiDir=x`, slope 0.4 | (∓0.1987, 0.9801, 0) | (−0.1987, 0.9801, 0) | 0.00000 rad |
| `fungiDir=z`, slope 0.4 | (0, 0.9801, −0.1987) | (0, 0.9801, −0.1987) | 0.00000 rad |
| `fungiDir=diag`, slope 0.4 | (−0.1405, 0.9801, −0.1405) | (−0.1405, 0.9801, −0.1405) | 0.00000 rad |
| `fungiSlope=0` | (0, 1, 0) | (0, 1, 0) | 0 tilted |

**Valid flat terrain.** A completed measurement now sets a `measured` flag; a measured zero slope is used as flat instead
of falling back to a recorded slope. The recorded slope is consulted only when the sampler cannot be differenced.

**Fixture provenance.** `?fungiKinds=` forces a morphology class, so its descriptors are reported as `derived-fixture`
and `morphologySource: 'fixture'` through the resident records and the aggregate tally — 2,647/2,647 in the fixture runs,
against `derived-class/derived` on the unforced run. A forced mat can no longer be mistaken for record-derived
presentation.

**Winding, measured from emitted positions, not materials.** The audit's own probes now pass:

| Probe | Before | After |
|---|---|---|
| FL-01 trunk triangle orientation agrees with vertex normal | FAIL | **PASS** |
| FL-02 crossed leaf cards are not coplanar | FAIL | **PASS** |
| FU-01 cap stem faces outward | FAIL | **PASS** |

Wood was 96–98% inward: the tube ring basis has `u × v = dir`, so `(a, c, b)` faced the axis. Side walls are now
`(a, b, c)/(b, d, c)`, and the two caps are wound oppositely because they face opposite ways. Leaf styles now use cards in
different planes: cluster and pad cross two planes, needle and frond alternate plane axes, sparse stays a single card and
is stated as such. Fungal stem, cap lathe, apex fan, coral branch and mat surfaces were reversed where inward; coral's
`basis()` switches reference axis near vertical branches, so its winding is chosen from the measured handedness of `u × v`
rather than assumed.

Independent results: **0 backfacing** wood/foliage triangles across 24 species × LOD configurations and all plant kinds;
adjacent leaf-card normal dot 0.000 for cluster, needle and frond; cap stem radial +1.00 with 70 upward cap faces and no
downward ones; mat 63 upward faces and 0 downward. `tests/t_aod_winding.js` (8 checks) pins all of it, and the flora
suites still report 32/32 and 11/11.

**Limitations, stated rather than hidden:** the radial metric is not valid for horizontal shelves or for branches far
from the body axis, so bracket and interior coral faces are not asserted with it; only the root branch and the stem are.
The live renderer was checked for counts and errors, not visually reviewed: 60 tiles/1,415 plants/399,006 triangles
unchanged, fungi 2,487/281,962 unchanged, no tile over cap, no page or console errors.

**Next:** experimental live fauna integration with recorded lineage characteristics, bounded geometry and animation
costs, explicit representative identity and a reversible flag.

### WP-03c experimental live fauna (`?fauna=1`)

Recorded animal lineages are now drawn in the live world behind a reversible flag. The mapping from record to body plan
lives in `spike2/procedural/fauna-record.js` (pure, no three.js), so the renderer is not a second authority on what an
animal is; the existing `fauna.js` / `rig.js` / `animation.js` modules are used unchanged apart from two optional
plan-shape parameters (`tailSegs`, `neck`) that default to the plan's own values.

**Identity and authority.** Every drawn animal is a *presentation representative* of a recorded lineage, never an
authoritative individual: `representative: true`, `individualId: null`, a `recordId` beside a stable representative id
`fauna:<recordId>@<tileKey>:<slot>`, and no population, position or collision value written back. With the flag off the
page is unchanged (0 fauna instances, 0 fauna records, identical flora/fungi output).

**Record → anatomy, all declared as derived.**

| Recorded | Maps to | Source label |
|---|---|---|
| `L.limbs` 0 or 1 (none, fins) | `serpent` (axial) | `derived-record` |
| `L.limbs` 2 (legs) | `quadruped` | `derived-record` |
| `L.limbs` 3 (wings) | `flyer` (mass capped at 20 kg, `clamped: true`) | `derived-record` |
| `biped`, `hexapod` | not reachable from these records; reported in `unreachablePlans` | — |
| `L.size` 0/1/2 | 4 / 90 / 900 kg reference mass | `derived-class` |
| `L.tail` 0/1/2 | 0 / 2 / 3 tail segments | `derived-class` |
| `L.reach` 0..3 | neck ×1 / 1.08 / 1.18 / 1.05 | `derived-class` |
| `diet` | quadruped gait: herb `graze`, omni `trot`, carn `canter`; palette hue | `derived-class` |
| `L.skin` | palette value (thin ×1.0, scales ×0.82, fur ×1.14) | `derived-class` |
| `land` / `L.breath` | contact: `land`, `air` (wings), `water` | `derived-record` |

**Determinism.** A tile's animals are ordered by `hash32(tileKey|recordId)` and capped; the body cache key is
`plan|mass|tail|neck|seed`, so arrival order cannot change any animal. A 12-shuffle test pins identical picks.

**Budgets, enforced and reported.** Per tile: 4 organisms, 4000 triangles (24 per bone segment near, 20 per proxy far);
suppression has named causes (organism, triangle, habitat, variant, grounding). Animation: 24 organisms per frame in a
round-robin cursor — the first version spent a fixed 8 on the same animals and froze the rest, which is a defect with a
counter, not a budget. Grounding for land animals uses the measured downhill direction; a flyer keeps a stated clearance
and a swimmer sits at sea level. `directionless` counts a slope with no direction instead of tilting toward +y.

**Measured scenes** (1280×800, cloud browser):

| Scene | Result |
|---|---|
| `site=forest&fauna=1` | 239 animals / 60 tiles: 211 land quadrupeds, 28 airborne flyers; 72 aquatic suppressed as habitat; 0 over budget; 0 directionless; 0 console/page errors |
| `lat=17.5&lon=-167.5&fauna=1` (coastal fixture) | 62 water serpents, 29 land quadrupeds, 51 flyers — three locomotion families at once |
| `site=fungus&flora=1&fungi=1&fauna=1` | flora 1,093 / 314,756 tris; fungi 2,487 / 281,962 tris (unchanged); fauna 222; 0 over budget; fungi lean `measured` 2,487 and `directionless` 0; no errors |
| `advance(160)` then `walkBack(160)` | rebases 1 → 2, tiles 53 → 56, live counts restored exactly (1,078 instanced / 7,696 instances / 57 meshes); animals still animating at the far point (209) |
| `disposeRenderer()` | remaining 0 tiles, 1 mesh (water); fauna released 5 variants, flora 34+6 geometries; no errors |

Motion is measured from emitted matrices, not inferred: 24 animals updated per frame, positions changing by up to 2.4 m
and heading by up to 0.4 rad over 3.5 s; every animal is reached by the cursor within `deferred/24` frames (198 deferred
means 9 frames per cycle, ~1.2 s at the cloud browser's ~5 fps).

**Visual assessment — seen, not inferred.** Wide forest frames show quadrupeds standing on grass at the expected scale,
with distant ones reading as green/brown bodies. A 6 m frozen close-up on bare ground shows a quadruped with four legs,
body, neck and tail; the serpent fixture reads as a tapering segmented body lying on sand. What is *not* good: the
skeleton is unskinned cylinders without the joint balls the procedural lab adds, so at close range it reads as jointed
sticks; the 900 kg serpent fixtures are up to ~9 m long and dominate the frame at 6 m; animals overlap plants, fungi and
each other without collision; and one flyer capture landed inside another animal, so the airborne body plan was not
visually assessed. These are limitations of the presentation, not findings about the rig, whose rest pose and weld are
covered by its own tests. No production visual quality is claimed.

**Three follow-ups from the disposition.**

1. A fallback recorded gradient is now carried into the world-space lean (`leanSources: recorded-gradient`), and a slope
   with no direction is counted (`directionless`) rather than applied as a vertical lean.
2. `morphologySource` survives the reduced resident-record interface for fungi.
3. The coral basis comment now says what the code does: changing the reference axis does not reverse a cross product; the
   measured sign of `u × v` selects the winding.

**Still open, unchanged by this work:** bracket and interior-coral orientation coverage, complete foliage orientation
coverage, and a visual assessment of the earlier winding fixes. The FL-01/FL-02/FU-01 probe closures are not a universal
geometry certification. Repository reconciliation, the ordinary test runner and Codex's track are untouched.

### WP-03c R2 — biological body fidelity and movement

Status: **IMPLEMENTED — PARTIAL VERIFICATION.** Full integration acceptance remains held; no merge, simulation, save,
reference-hash or threshold change is implied. Commit: this increment on `aod-001/surfaces` (code) and
`m6-spike-2-5-scale` (this record).

**FAUNA-LIVE-01 — geographic ecology.** `selectForTile` now takes the tile's own authoritative cell and admits a lineage
only when that lineage's recorded fractional coverage there (`P.animals[].cover[cell]`) is above zero. It returns the
recorded coverage beside a *derived* presentation density (`min(1, cover × 8)`), which never multiplies the organism
count; `localPresence` is `recorded`/`absent`, and the ecology block reports `cell`, `lineagesPresent` and `coverageSum`.
The fixture control is the only path that admits an absent lineage, and it labels itself `derived-fixture`. Answers cover
positive coverage, zero coverage, two lineages in separate cells, and an empty local animal ecology (22 adapter checks,
six of them new).

**FAUNA-LIVE-02 — identity.** A representative's id is `fauna:<recordId>@<tileKey>:<slot>`, where `slot` is the position
in the tile's coverage-then-hash ordering, computed before the organism/triangle budget is applied. Suppressing a
neighbour therefore cannot rename a survivor; a 20-shuffle test and a 4-vs-2 budget comparison pin identical ids. Every
record carries `identityContract: 'provisional-tile'` until the corrected M6-REP-01 contract exists. Traversal test:
`advance(160)` then `walkBack(160)` across two origin rebases left **179/179 ids identical with 0 positional (u,v)
changes**, not merely the same count.

**FAUNA-LIVE-03 — body fidelity.** New pure module `spike2/procedural/fauna-body.js` turns an anatomy into volume parts:
axial capsules, a neck trunk, a head, eyes when `L.eyes > 0`, feet whose width follows `L.ends`, a muzzle only when
`L.reach` says the mouth can hold something, a tail tip, paired pectoral fins plus a tail fin **only** for `L.limbs === 1`,
and wing membranes for `L.limbs === 3`. `L.limbs === 0` (worm) gets no fins; finned and limbless animals now differ in
form (`fish`/`worm`) and in emitted parts. Parts are ellipsoids of one shared sphere, placed in each bone's posed frame;
limb shafts carry 1.18× the rig radius for volume. Cost is counted from emitted parts (48 triangles per capsule, 2 per
membrane), not from a per-bone guess.

**FAUNA-LIVE-04 — movement and contact.** The path probe now rejects ownership holes on the centre and all eight rim
probes, keeps the habitat test per contact, and shrinks the radius until every probe holds. Grounding is recomputed from
the rendered surface at the animal's current position every time it moves, and the body is lowered so the lowest foot
(legged) or belly point (limbless) sits on that surface: measured stance offset 0.005–0.017 m, contact error 0.010 m for
every near land animal sampled. Swimmers are surface swimmers at depth 0 (the water plane is opaque); flyers keep a
stated clearance measured above the **sea surface** when over water (measured 1.222–1.230 m over the coastal fixture,
previously they hovered above the −354 m seabed). Placement separation is a bounded rejection at build time
(`bySpacing`), not runtime steering, and no authoritative position is written.

**FAUNA-LIVE-05 — animation budgets.** A distant proxy now writes **two** matrices (body and head), not its bone count;
near animals write `bones + volume parts + membranes`. Forest measured 677 matrices for 24 animals updated per frame,
`maxStarvation 7`, `starvedOver60 0`; coastal measured 240 capsule + 32 membrane matrices for 24 animals. The clock is
monotonic with only the path angle wrapped, so a long session cannot jump at an hour boundary, and a rebuilt tile is
written at the current clock instead of phase 0. Starvation is measured per animal (`maxStarvation`, `starvedOver60`).

**FAUNA-LIVE-06 — resource accounting.** The two shared geometries and two shared materials are registered with
`trackDisposal` as `sharedGeometry`/`sharedMaterial`. The cache holds CPU anatomy, rig and part plan only; the report
separates `cache {entries, cap, hits, evictions, holds}` from `gpu {geometries: 2, materials: 2}`. It is now LRU with
eviction counted (forest: 3/24 entries, 176 hits, 0 evictions; coast: 6/24, 70 hits, 0 evictions). `disposeFauna` still
disposes what it created and returns the variant/eviction counts; teardown is reported through the existing tracker.

**Measured live scenes** (cloud browser, HUD included; no desktop FPS claim):

| Scene | Result |
|---|---|
| `site=forest&fauna=1&flora=1&fungi=1` | 179 representatives / 60 tiles, 3 locally present lineages, all quadruped; 0 over budget; 0 directionless; 0 errors; cache 3/24 |
| `lat=17.5&lon=-167.5&fauna=1&flora=1&fungi=1` | 76 representatives: 12 fish / 42 flyers / 22 quadrupeds; 728 capsule + 96 membrane matrices at build; flyer clearance 1.22–1.23 m; 0 errors |
| `advance(160)` + `walkBack(160)` | 2 rebases; 179/179 ids and 0 spot positions changed |

**Visual evidence — what was and was not obtained.** The R2 body work was *not* captured legibly. A collision-safe
inspection camera (`__live.inspectFauna(target, gap, lift, {hideWater})`, a labelled capture fixture that freezes the
pose and can hide the opaque water plane) was added and aimed, but repeated attempts framed either a tree trunk or a
mushroom cap between camera and animal, and the aquatic attempts placed the camera over deep water with no legible fish.
The screenshots kept in `renders/aod-002/fauna-r2-*.png` are therefore **not usable as close-up evidence** and are not
claimed as such; the R1 captures in the same folder predate this body work. Airborne and aquatic close-ups remain
unobtained. The measured contact, membrane and accounting numbers above are from the live page, not from the fixture.

**Follow-ups.** (1) Fix the inspection fixture's occlusion test (the vegetation raycast reports no hit where a trunk is
plainly between camera and subject), then capture terrestrial/aquatic/airborne close, medium and distant views.
(2) Worms are unit-tested but no limbless lineage was locally present at the inspected sites, so no worm capture exists.
(3) The opaque water plane hides surface swimmers from above; a transparent-water or above-surface capture mode is a
presentation decision for the integration owner, not made here.
