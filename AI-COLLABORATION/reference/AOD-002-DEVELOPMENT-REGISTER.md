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
