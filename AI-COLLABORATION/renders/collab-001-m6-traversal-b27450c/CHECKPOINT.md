# M6 traversal, representative continuity and lifecycle checkpoint

Frozen implementation b27450c9613821fc864092cb756d354a7c83bf27. Stationary verifier and evidence 1da38bd1527d3dcf066ab38fcb3d97d828afa539. Phase 1 a14159d8e8c3eacb0a6766817a46dd8fa7db19a2. Audit source, raw data and SHA-256 manifest are adjacent. No implementation files changed.

## Traversal and continuity

| Route | Initial / peak / final keys | Rebases | Return displacement | Raw composed instance matrices checked | Mask changes |
| --- | --- | ---: | ---: | ---: | ---: |
| Straight forest | 60 / 64 / 60 | 4 | 0 m | 16920 | 22 |
| Multidirectional mixed | 56 / 56 / 56 | 4 | 0 m | 25500 | 22 |
| Antimeridian, 12° N, 179.999° E | 54 / 54 / 54 | 4 | 0 m | 24955 | 20 |
| High latitude, 80° N, 20° E | 70 / 71 / 70 | 4 | 0 m | 0 | 26 |

Each route returned to the same full resident key set and geographic pose. The antimeridian route crossed longitude π and returned. The high-latitude route had no materialized organisms, so it tests terrain residency and lifecycle only. Navigation used the documented advance and walkBack hooks and the page's pointer turn handling, without home reset. Each movement and its following snapshot ran in the same JS task. This scope does not measure interactive frame pacing.

Every stage used seven-key cursor pages until exhaustion, compared their order with the actual live tile map, and exported batches of at most eight. It never assumed a 60-key limit on the full set. Raw scene buffers, selected mesh world matrices, geometry UUIDs, model identity and actual instance matrices are preserved. The verifier recomposed each world instance transform from its mesh and instanced matrices and projected the expected translation using key and subdivision identity. Maximum horizontal residual was below 0.000009 m. Same-ID world displacement across matching keys stayed below 0.000000003 m after origin normalization. No retained group changed its local instance matrix signature. All 193 rebuilt return groups reproduced the original terrain and instance signatures. All 90 reconstructed masks agreed with emitted triangle counts. Full key lists, intermediate transforms, reconstruction differences and expected disposal identities are in analysis.json and the raw snapshots.

No shared representative ID was observed for any compared pair of different subdivision keys whose geographic tile bounds overlapped. Per transition the verifier tests IDs directly within each cross-level overlap, and counts old/new representations separately. These figures describe overlap of tile bounds, including masked areas or co-resident tiles. They do not measure exact organism trajectories through the switch. Stable IDs and matrices at the same subdivision cannot establish cross-LOD identity. Record cross-LOD representative continuity as unsupported by these observations. If that continuity is a requirement, use a geographically stable representation identity and test actual replacement pairs while preserving the current deterministic same-level behavior.

## Unique seam locations

The original stationary data and verifier remain unchanged. The supplemental reducer groups equal geographic coordinates using the exact dyadic cell key and takes the maximum disagreement per coordinate. Its counts separate repeated endpoint samples from unique coordinates.

| Fixture | Mixed endpoints / unique locations | Equal endpoints / unique locations | Mixed max m |
| --- | --- | --- | ---: |
| Forest | 448 / 224 | 1496 / 721 | 3.963 |
| Grass | 384 / 192 | 1404 / 679 | 2.897 |
| Fungus | 384 / 192 | 1404 / 679 | 2.947 |
| Mixed | 384 / 192 | 1404 / 679 | 3.957 |
| Zero | 384 / 192 | 1404 / 679 | 7.046 |

The unique-location reducer reproduced all seam maxima. Equal-resolution vertical discrepancies remained zero. The full five-fixture distributions and original 7.046 m reproducer remain authoritative. No corrective candidate was identified on the checked remote M6/edge refs. The remote M6 implementation branch was 0704e64f5c0e23bcd7832031a4541075502085cc with documentation atop the frozen target. Formal native performance qualification remains held.

## Actual events, residency and context

The audit observed Three.js dispose-event dispatch independently of the target counters and compared events to actual evicted scene object UUIDs. Every one of 2871 expected geometry, material or instanced-mesh events across evictions and mask rebuilds occurred once. No retained object emitted an unexpected disposal. This verifies dispatch, not GPU deallocation. Final traversal independently found one remaining scene mesh in each route, the water mesh, with a recorded disposal event on its geometry. No terrain or instance groups remained. All 21 captured application/renderer listener registrations were removed. Second shutdown and post-shutdown advance and walkBack produced zero further disposal events and returned the expected refusal or already-disposed status.

A separate forest context used WEBGL_lose_context. The real lost and restored events fired. The target prevented default on loss, allowing restoration. The probe observed 548 GL draw calls before loss, zero during loss, and 685 after restoration, over deliberately different short frame counts. No page errors were reported. This verifies that draws resumed in the tested browser, without quantifying restoration performance or GPU release. The restored image and full event evidence are adjacent.

## Reproduction and retest plan

Use the pinned worktree, Python loopback server and qualified Chrome from Phase 1. Set NODE_PATH and CHROME_PATH to the existing Playwright modules and Chrome. From the M6 root run node with the absolute browser.js path in a fresh evidence mirror containing traversal.js. The diagnostic runs headless Chrome 158.0.8127.38, Playwright 1.65.1, Intel UHD 630 ANGLE D3D11, 1400×850, DPR 2 and no CPU emulation. All twenty script bodies per context matched checkout bytes. Run node analyze.js with the raw data directory. Run node unique-seams.js with the five stationary JSON paths. Do not overwrite this raw evidence.

Once a corrective SHA is published, use a separate checkout and preserve comparison outputs beside these. Rerun the original five-fixture capture, verifier, zero reproducer and six controls. Compare horizontal projection and unchanged generated field samples separately from vertex elevations. Report intentionally displaced boundary vertices as boundary constraints, check unconstrained vertices against the original field, and use the actual piecewise surface at shared breakpoints to judge geometric continuity. Report both repeated and unique geographic counts. Keep native performance qualification separate pending review.

No repair, threshold change, performance qualification, merge or acceptance.
