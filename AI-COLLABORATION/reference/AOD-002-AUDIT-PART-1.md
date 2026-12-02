# AOD-002-AUDIT-01 — Settlement, budget and streaming source review

**Archive record:** Revision 1, 2026-12-02. Intended path `AI-COLLABORATION/reference/AOD-002-AUDIT-PART-1.md`. Target `d14fe9545d6a9e8422b0e58719be487a642eeb71` on `aod-001/surfaces`, confirmed by GitHub branch retrieval. Documentation commit: report on publication. Status: independent source review, correction required before affected live integration; no production merge, new model rules, save changes or threshold changes authorized. Source and existing tests retrieved directly from GitHub. No runtime replay on the target or browser verification performed by this reviewer. Companion `aod002-independent-probes.cjs` is a proposed regression suite, syntax-checked only, with provisional adapter field names and a deliberately strict example policy for zero-population and zero-build-budget fixtures.

## Disposition

The three modules are valuable prototypes. Continue independent visual work. Do not install `tilestream.js` or `budget.js` as the shared production authority before the identified invariants are met; settlement work may continue as a clearly labeled reconstruction or synthetic demo. LP-01 is the cross-system preview objective; registered M7 remains Building Civilization. Qualified terrain R3.1 is not reopened.

## Findings and required actions

| ID | Severity | Source evidence | Correction / acceptance requirement |
| --- | --- | --- | --- |
| SET-01 | High | `settlement.js` 61–66, 285–299: 32-bit hash of quantized lon, lat and radius only, normalized site discards world/settlement identity. | Namespace by actual world and settlement identity, use collision-safe structured references; normalize wrap and distinguish successor communities at the same site. No implicit schema change. |
| SET-02 | High | 191–278: population changes rebuild streets, walls and fields, reusing identifiers; wall boundary changes from 243 to 513 m between village and town. | Stable infrastructure identity and placement; expansion creates new/revised records with explicit provenance, not a silent move. Test growth, decline, destruction, reconstruction, reload and revisits separately. |
| SET-03 | High in live integration | 148–152, 186–189, 224–260: random civic uses, minimum four buildings even at zero population, stage-derived walls and fields. | Retain synthetic demo as such; derive actual settlement presentation from authoritative homes, public works, skills, population and existing historical state. Do not portray a guessed temple or wall as a recorded fact. An abandoned settlement can have recorded surviving structures. |
| SET-04 | High visual | 339–378: top faces use corner order yielding negative Y normal; side faces point inward; same issue for flat field/street quads and roof orientation. | Correct winding, verify outward normals for every roof/body variant and upward-facing terrain overlays. One-sided visual test, nondegenerate triangles, no masking with DoubleSide alone. |
| SET-05 | High grounding | 154–168: corner sampling does not rotate footprints; slope sampled at centre in two positive directions, no foundation height span check. 191–260: street endpoint grades, walls on central base height, fields centre only. | Use rotated full footprints, canonical water/terrain sampling, support surface/foundation contract, bounded grade and intervening sample checks; test shoreline, steep footprint and wrap/poles. Do not infer existing buildings disappear on changed terrain. |
| BUD-01 | High | `budget.js` 118–147: evicts admitted records irreversibly; lower-ranked deferred records may remain available in another order. | Specify deterministic admission for a frozen request batch or explicitly admit that order affects an online policy. Equal-size test is insufficient. Variable sizes, arbitrary permutations and pressure recovery required. |
| BUD-02 | Medium | 113–147: reject oversize against category cap but not total cap. | Reject or explicitly classify impossible requests; bound deferred queue and cancel obsolete requests. Validate all configured capacities. |
| BUD-03 | High | 71–76, 118–134: total-cap competition evicts only same-category residents. | Define cross-category priorities/fairness and reserved capacities; test shared total pressure under reversed order. |
| BUD-04 | Medium | 174–182: uncapped category is initialized with used=0 and increments only its admitted count. | Report true usage by category, reconcile totals, distinguish bookkeeping bytes from measured live resource ownership. |
| BUD-05 | High integration | 79–97, 150–164: drain silently admits deferred items; release returns no list of newly admitted items. | Return or publish explicit allocation/release/eviction deltas; charge pending allocations and release only after disposal acknowledgements; test renderer integration and cancellation. |
| STR-01 | Critical | `tilestream.js` 194–208: excludes camera tile from build candidates then unconditionally adds it to residentAfter. | Emit explicit camera-tile build if absent, charge against budget, acknowledge actual successful construction; never invent residency. |
| STR-02 | High | 200–208: maxBuild 0 still creates synthetic camera residency; maxResident can be exceeded when camera moves at a full cap. | Define and test mandatory-camera exception if desired, including its budget and an explicit loading state. No silent overcommit. |
| STR-03 | Critical | 179–191: eviction candidates restricted to enumerated current view ring, so distant residents outside it are never considered. | Independently inspect all resident keys for eviction; respect protected tiles, deterministic order and actual eviction acknowledgements. Long travel and teleport tests. |
| STR-04 | High | 119–144: MAX_ENUMERATED checked only after appending an entire row; can exceed limit before throwing. | Enforce generation cap before or during append; use bounded progressive candidate selection and truthful coverage status near poles. |
| STR-05 | High integration | 39–56: grid-derived tile key contains no world or explicit grid revision; planner creates a distinct equal-angle tiling contract. | Use one canonical ownership authority, world-scoped resource keys, and explicit adapter to M6 qualified ownership; do not introduce overlapping terrain authorities. |

## Minimal deterministic source counterexamples

1. Settlement wall: layout at population 600 then grow to 1400 on flat terrain. Same wall IDs, different boundary coordinates. A separate fixture may compare two world identities with the same coordinates and radius.
2. Budget: total/category cap 5, equal tick, IDs a/b/c costs 1/4/3 respectively. Forward a,b,c loses a and b when c arrives, leaving c; reverse c,b,a leaves a and c. The existing order-independence test uses only unit costs in one category. This is an analytical trace, not an executed target test.
3. Streaming: empty resident set and maxBuild 0 reports camera tile resident with no build operation. Move a previously resident key 0.1 rad (~250 km at experimental radius) away from camera with view 3 km; current enumeration excludes it from eviction. With maxResident 1 the old key and new camera key coexist. The tests currently feed the planner's own residentAfter back into subsequent calls, rather than applying explicit operations to actual resources.

## Required negative controls

- Compare plan output to a separately maintained actual resident set after each successful build/dispose acknowledgement, including initial entry, zero builds, full capacity, cancelled builds and large jumps.
- Repeat budgets with mixed costs, mixed categories, changed priorities, cancellation, resource-disposal delays, and reversed/shuffled batch order. Require exact reconciliation of budget usage and actual ownership.
- Verify rotated footprint dry/slope tests, outward normals, stable infrastructure placement through growth, and cross-world identity. For a live adapter, zero-population without any structure records must not invent new dwellings; existing abandoned structures may remain.
- Bound per-refresh generation work before producing candidates; report work, deferred work, actual resident counts, draw calls, geometry and byte measurements separately.

## Queue recommendation

Codex: run companion probes at the frozen SHA and corrected candidate, preserve failures, independently verify resource/streaming corrections once available. Finish already assigned PERF-003 work first. Freebuff: queue SET/BUD/STR corrections without pausing independent biology/camera/UI development; keep synthetic lab and experimental adapters behind flags. Do not conflate these proposals with new canonical authority. No existing model/page gate is changed. Independent reviewer to inspect correction and actual browser evidence before live integration.

## Reproduction

Copy companion script into a temporary location, checkout the exact target in a clean worktree, and run `node /path/to/aod002-independent-probes.cjs /path/to/worktree`. The script is read-only, uses synthetic input and returns nonzero for failed proposed invariants. It was syntax-checked with Node v22.16.0 here; actual target execution is pending. Use project Node 24 baseline. Adjust explicit provisional adapter names if the successor contract changes; preserve original result separately. Do not misrepresent a test of a synthetic prototype as proof of real-world integration.
