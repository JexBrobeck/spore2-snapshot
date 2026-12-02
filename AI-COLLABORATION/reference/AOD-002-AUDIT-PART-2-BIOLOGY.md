# AOD-002-AUDIT-02 — Procedural biology and phenotype integration

**Archive record:** Revision 1, 2026-12-02. Independent auditor. Frozen target `d14fe9545d6a9e8422b0e58719be487a642eeb71` (`aod-001/surfaces`, verified at review). Canonical descriptor comparison: `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Intended archive `AI-COLLABORATION/reference/AOD-002-AUDIT-PART-2-BIOLOGY.md`. Documentation commit reported by publisher. Status: source review and proposed corrective requirements; no milestone acceptance or new production authorization. Existing AOD-002 work continues; queue this audit rather than preempting unrelated implementation.

## 1. Evidence boundary

Reviewed GitHub source: `spike2/procedural/{flora,fauna,animation,fungi,lab}.js`, `tests/t_aod_flora.js`, and canonical `vis3d-surface-core.js` descriptors. The freeze is a prototype, not a deployed renderer. Findings below follow from source and mathematical counterexamples, not a fresh browser or native run. Developer transcripts remain developer evidence. Companion probes are proposed tests; syntax checked locally, not executed against the frozen repository. Confirm each failure at the target SHA, preserve output, then run unchanged against revisions. If a contract differs, document the decision and adapt the probe explicitly, not silently. No production changes made by auditor.

## 2. Flora

| ID | Severity | Source finding | Required correction / acceptance |
|---|---|---|---|
| FL-01 | High | `addTube` (325–334): ring basis has u×v=dir; side winding `(a,c,b)` gives inward radial normal while stored normals point outward. `addCap` uses same reversed order for both ends, so end cap faces backward. Default lab material is front-sided. | Use outward winding; separate cap rim normals where needed; verify geometric normal dot declared normal on nondegenerate wood faces, plus bottom/top cap orientation. Browser front-face test with no DoubleSide workaround. |
| FL-02 | High visual | `addLeafCluster` (351–363): ex rotates around dir, ey=cross(dir,ex), so both normals equal dir. Two supposedly crossed cards are coplanar, overlapping; a 90° in-plane roll of a square reproduces the same footprint. | Generate distinct card planes or volumetric crowns; measure plane normal separation and projected crown occupancy from multiple directions. Verify canopy silhouette with front-sided or explicitly justified two-sided leaf materials. |
| FL-03 | High integration | `treeSpec` (184–190, 246–250) limits depth but does not trim wood to cap. For 64 triangles, high light/moisture implies 3 children; trunk at 5 sides costs 15, 3 terminal 6-sided branches cost 54: 69 before leaves. Custom trunkSides=12 costs more. Caps below 64 are silently raised. | Define minimum representable budget or explicit rejection/degradation; account for all wood and leaves under every accepted cap. Sweep all habitat extremes, custom side counts, boundary budgets and seeds. |
| FL-04 | High integration | `fernSpec` and `grassSpec` record opts.budget but do not use it to control frond/blade generation. `plantGeometry` emits all generated items. | Honor requested supported cap or explicitly reject impossible budgets. Actual index count and buffers must match. |
| FL-05 | Medium | `traitsFor` computes `crownRadius`, but geometry growth does not use it to constrain or calibrate crown extent. The test checks descriptor value and branch count, not emitted crown size. | Distinguish target/derived extent from measured mesh bounds. Validate geometric habitat effects, not just metadata. |
| FL-06 | High at LOD | Changing budget changes recursion depth and the sequence of RNG draws in `grow`; even shared branches can change as recursion consumes random values differently. A low-detail tree is regenerated, not a proven simplification of a stable mature tree. | Separate a stable morphology graph from LOD geometry. Use per-branch identity/random streams; preserve major trunk, branch anchors, characteristic crown dimensions, scale and colour at LOD transitions. Measure the actual overlap and silhouette error. |

Note: the pipe exponent is a generalized branching heuristic, not a demonstrated conservation law for literal cross-sectional area. No claim of biological calibration or authoritative new organs is warranted.

## 3. Fauna and animation

| ID | Severity | Source finding | Required correction / acceptance |
|---|---|---|---|
| FA-01 | High | `anatomy`, limb builder: upper/lower lengths are declared from vertical offsets, but knee/ankle also move in z. These lengths are shorter than actual bone segment lengths. Arms have the same issue. IK using declared lengths cannot reproduce rest joints exactly. | Derive chain lengths from actual rest endpoints or construct geometry from declared lengths. Check all bones and all plans across mass range. |
| FA-02 | High | Torso/head/tail radii multiply `L` (mass^(1/3)) by girth (mass^0.37) while leg radii multiply reference length by girth only. Torso radius scales approximately mass^0.7033, not the declared 0.37. | Establish a consistent dimensional scaling contract with explicit exceptions. At 10× mass, declared radius ratio is 2.344, whereas torso formula produces about 5.05. Verify body and limb scaling separately. |
| FA-03 | High identity | Seed stream includes mass (`seed|plan|mass`), so growth or recorded size change rerolls jitter. Arm and wing sides use distinct random draws rather than a mirrored pair descriptor. | Separate species morphology, stable individual variation and growth. Preserve bilateral symmetry where required; label asymmetry if intentional. Avoid rerolling identity as mass changes. |
| FA-04 | High visual | Serpent adds a backward body chain from the forward head tip after constructing the pelvis→head chain. It doubles back through the existing front-body region; continuity and self-intersection are unverified. | Author a single head-to-tail axial chain with deliberate orientation; check bone order, nonzero lengths, overlap outside intended joint regions and rendered silhouette. |
| AN-01 | High | `ikTwoBone` fallback uses `cross(dir,[1,0,0])`. If both direction and pole are collinear with x, fallback is also zero. Example hip (0,0,0), target (1,0,0), lengths 1/1, pole (1,0,0): knee (0.5,0,0), invalid first length and 0.5 residual despite reachable=true. | Robust least-aligned axis fallback; check reachable/clamped residual and both bone lengths, axis-aligned/near-collinear poles, equal-length zero distance and min/max reach. |
| AN-02 | Medium/High | `gait` computes lift from whole-cycle cosine even in stance; `footfall` sets stance lift to zero and uses swing-local phase. Same named gait has incompatible lift semantics. | Define one authoritative contact schedule; distinguish joint flex from foot lift. Assert agreement, then measure world-space foot contact, sliding, speed/stride correspondence. |
| AN-03 | High | Fixed quadruped offsets repeat for arbitrary leg counts; default joint names do not match biped/flyer legs. No serpent axial or wing-flight pose contract. Lab uses independent pivots, not parent-child transforms. | Plan-specific gait support or explicit unsupported fallback. Build local rest transforms and hierarchical FK; verify connected joints, stable lengths, ground contact and valid wing/axial motions. Do not infer actual behavior from decorative pose. |

## 4. Fungi

| ID | Severity | Source finding | Required correction / acceptance |
|---|---|---|---|
| FU-01 | High visual | `buildCap` stem and cap lathe use inward winding (stem tangent cross upward direction points inward; cap exterior also reversed). `buildCoral` basis has opposite handedness and tube winding points inward. `makeMesh` computes normals from winding, so unit-normal tests pass. | Verify outward-facing surfaces, cap top, underside and coral branches with radial/expected-surface controls. Inspect front-sided render, not just finite normals. |
| FU-02 | High descriptor | `describe` seeds builder with `seed|kind|describe`, while `build` uses `seed|kind`. Randomized mature dimensions differ between reported description and mesh. | Same stable shape descriptor for inspection and generation; `describe` equals mature geometry parameters, or explicitly separate predicted vs measured fields. |
| FU-03 | Medium/High | `normalise` silently substitutes cap for unsupported kind. `habitatOf` does not reject NaN inputs. | Validate finite, supported descriptor values; explicit unsupported/fallback provenance; never show an invented mushroom form as recorded anatomy. |
| FU-04 | High geometry | `buildBracket` samples random lobe multiplier independently inside ring/sector loop, so adjacent patches need not share coordinates on common edges. | Generate one deterministic shared profile/grid; validate boundary continuity and intended openings. |
| FU-05 | Medium | Puffball is centered at y=0 and lab places that origin at ground, embedding half the body. Bracket needs substrate-specific attachment; current generic placement cannot establish it. | Define attachment point and physical bounds per morphology; verify ground/substrate contact and orientation, with explicit below-ground portions where intended. |
| FU-06 | High budget/LOD | Descriptor budget is fixed by morphology; there is no requested LOD cap or representation-level contract. Coral branching consumes RNG conditionally with growth cutoff; growth can change later branches as sequence shifts. | Stable growth graph, per-branch seeds and LOD-independent morphology; bounded geometry based on explicit caller budget; test measured extents/topology and anchor stability across growth, not only descriptor monotonicity. |

## 5. BIO-ADAPTER-01 — Proposed common read-only phenotype contract

Preserve the accepted model and current canonical descriptor interpretation. `vis3d-surface-core.js` already reads plant L.stem/branches/leaves/repro, g.h, leaf type and colour; fungal L.roots/stalk/cap/digest and colour; animal L.limbs/ends/tail/reach/eyes/skin/size, etc. Use source-verified mapping from the actual candidate, not invented meanings for enum values. Existing animal limb interpretation includes fins/aquatic morphology; the new five templates have no dedicated finned body plan. Do not silently replace it with a quadruped, flyer or serpent. New forms that lack an authoritative mapping remain labelled lab or reconstructed presentation and do not assert a new evolved trait.

Suggested adapter shape (proposed, not an API migration):

```
{ worldId, lineageId, kingdom, phenotypeVersion, sourceRevision,
  traits: { recorded: {...}, derived: {...}, unknown: [...] },
  morphology: { family, topology, dimensions, material, support },
  representative: { anchorId, variationSeed, growthSource },
  presentation: { lod, geometryBudget, animationPolicy, provenance } }
```

- Identity: planet + lineage identity; representative anchor scoped by canonical geography, not confused with individual ID. Growth and LOD must not alter identity. Model seed namespaces should be stable across reload. Do not use camera, current population array index or time as identity.
- Species template: traits from read-only authoritative state; optional derived features explicitly tagged. Distinguish body plan, organ topology, developmental scale, and visual quality.
- Individual variation: stable seed based on identity, not mass/growth/LOD. Habitat effects represent bounded derived plasticity, not genetic mutation or a new authoritative adaptation. Do not reroll an established organism on every climate or quality change.
- Representation: generate one canonical morphology graph, then realize high/medium/low representations. Shared resource ledger includes actual bytes, triangles, draw calls and allocation work. Cache by meaningful descriptor/version; avoid per-anchor unique high-detail geometry across entire forest. LOD is not a change in species anatomy or history.
- Behavior: consume recorded position/intent/behavior if available. Decorative locomotion explicitly labelled; no invented predation, reproduction, sentience, migration or authoritative individual histories.
- Integrity: hash model before/after passive observation; renderer may not mutate ecology, genes, clock, saves or lineage archive. Existing thresholds, gates and hashes remain unchanged.

### Proposed verification sequence

1. Run companion probes on frozen target and preserve failures. Independently re-run original suites without weakening assertions.
2. Correct geometry and hard budget contracts on isolated branches; keep laboratory evidence distinct from actual simulated-world evidence.
3. Add adapter mapping fixtures using real recorded trait variants (leafless plants, stemless forms, fungi without caps/stalks, limbless and finned animals, eyes absent, etc.). Missing authoritative traits must remain absent or unknown, not default to new organs.
4. Same species/anchor under two LODs, camera positions and sessions: compare identity, topology, scale, recognizable silhouette and stable morphology anchors. Test changed recorded traits and explicit growth separately.
5. Verify rendered meshes, actual GPU-submission counts, cache behavior and grounding against R3.1 emitted terrain. Native performance gates remain separate.
6. Test real ecological cover zero, extinct lineage, unavailable record, and representative-vs-individual inspection. Preserve authoritative state exactly.

## 6. Disposition / coordination

Prototype work is valuable and may continue. FL-01–04, FA-01, AN-01/03 and FU-01/02 are particularly important before claiming production-ready biological representation. Queue fixes in the existing AOD-002 implementation/verification/audit queues; do not interrupt active work on unrelated systems or ask Codex to abandon PERF-003. Distinguish known source defects, integration requirements, visual observations and scientific approximations. Freebuff may already be addressing some; check the actual successor diff before duplicating work. No production merge, new simulation semantics, save schema change, reference recut or milestone acceptance. Archive this report and `aod002-biology-probes.mjs` separately from production code. Existing MORPH-001, LIFE-001 and ARCH-001 are complementary design proposals, not blanket implementation authorizations.
