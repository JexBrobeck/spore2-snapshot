# M6 · independent export, terrain and instance checks

Target b27450c9613821fc864092cb756d354a7c83bf27. Phase 1 evidence a14159d8e8c3eacb0a6766817a46dd8fa7db19a2. No implementation files changed.

## Result

Mixed-resolution terrain edges exhibit vertical discontinuities in all five stationary fixture scenes. The zero-life scene reached a **7.0463 m** gap. Equal-resolution joins had zero observed vertical mismatch. Ownership masks and horizontal projection were consistent at the measured joins. This separates vertical surface continuity from the conditional subdivision and ownership checks. These measurements do not establish a formal acceptance threshold.

| Scene / cell | Tiles | Live matrices checked | Mixed-LOD seam median / p95 / max m | Triangle centroid error max m |
| --- | ---: | ---: | --- | ---: |
| Forest / 7288 | 60 | 3234 | 0.496 / 2.566 / 3.963 | 6.946 |
| Grass / 6118 | 56 | 3600 | 0.482 / 2.262 / 2.897 | 5.737 |
| Fungus / 5478 | 56 | 3740 | 0.431 / 1.818 / 2.947 | 6.203 |
| Mixed / 5786 | 56 | 3686 | 0.545 / 2.554 / 3.957 | 6.290 |
| Zero / 1516 | 56 | 0 | 0.579 / 4.077 / 7.046 | 7.163 |

## Method and reproduction

Use the published Phase 1 worktree protocol and Python loopback server on port 8000. With NODE_PATH set to Playwright 1.65.1 and CHROME_PATH set to the installed Chrome, set M6_SITES=forest,grass,fungus,mixed,zero and run node browser.js in an isolated evidence directory containing capture.js. The browser used headless Chrome 158.0.8127.38, Intel UHD 630 ANGLE D3D11, 1400×850, DPR 2 and no CPU emulation. A new routed context per fixture bypassed the browser cache. Capture exit 0, no browser errors. The target's script bytes were independently checked in Phase 1.

Use node verify.js forest.json grass.json fungus.json mixed.json zero.json to regenerate analysis. Use node negative-controls.js forest.json to reproduce the controls. The capture paginates seven keys at a time and exports one exact key per request within a single JS task. It checks stable origin and full resident key identity before and after. The audit temporarily observes the Three.js group that the export accesses and reads the actual terrain and instance buffers directly. It restores the method after capture. No poseSignature metric is used for identity.

The verifier projects every transformed vertex from cell and dyadic subdivision identity using radian coordinates and the independently computed home latitude scale. It validates all indices, quad diagonals, hole exclusions, positive-area overlap, and the exact coverage of each hole by other emitted quads. It compares boundary vertices on the union of shared edge breakpoints using the actual coarse and fine piecewise-linear edges, and compares each triangle centroid to the declared generated field. The sampleTerrain interface represents that declared field. It is not an independent reconstruction of the terrain generator. Independent SHA-256 signatures of actual arrays and transforms are included.

## Scope and defect

All 284 tiles paginated and matched direct terrain buffers and world matrices. The 35,696 triangles had valid index bounds. No positive-area overlap or uncovered hole was observed across 164 holes. Maximum vertex projection residual was under 0.000008 m. Maximum generated-field vertex residual was under 0.000062 m. Maximum shared-edge horizontal error was under 0.000008 m. No exported matrix mismatch was observed across 14,260 instances. Matrix translations independently agreed with geographic tile position and declared ground samples, and model counts came from actual InstancedMesh counts and storage. Forest model counts by index 0–4 were 361/852/59/143/1819. The raw captures and analysis retain the other model breakdowns. Zero produced no instances. Site cells and age 3 were observed. Source inspection identifies seed 424242; runtime seed was not separately exported. Ecology totals were recomputed using each exported lineage's raw cover at its declared cell, independently of reported aggregate values. This does not establish the completeness of the exported lineage list or identity across subdivisions.

**M6-EDGE-01 — mixed-LOD vertical mismatch.** At the zero fixture on the target SHA, compare the emitted boundary of c76:10:L7x9:64:255 and c76:10:L10x11:513:1021 at shared cell-axis coordinate 76.5015869140625. Interpolated world heights were 227.5407 m and 234.5870 m at horizontally coincident points. The raw analysis lists the ten largest mismatches and corresponding transformed endpoints per scene. Reproduce using the same export verifier on the zero capture. Both sides sample the same generated field at differing resolutions, so correct vertices can coexist with disagreeing interpolated boundaries. Investigate constraining the fine exposed boundary to the coarse piecewise edge, or another explicit common boundary construction. Keep interior approximation error separate from edge continuity.

Six negative controls were detected using the same code paths: changed scale (8.591 m residual), one-metre translation, half-metre elevated vertex, five-metre shared-edge mismatch, removed hole mask (18 mismatched quads), and corrupted exported instance matrix. Control detection cutoffs refer only to deliberate injected errors.

Stationary teardown reported zero resident terrain tiles or instances, no listeners, an idempotent second dispose and refusal of further advance. One non-tile two-triangle mesh remained reported by the scene. Disposal counters are API observations. This capture does not establish event-level release or GPU memory release. Traversal, rebase, context loss and cross-LOD representative stability remain open. Formal native qualification is held by the material terrain continuity finding.

## Evidence index

Browser source, five screenshots, five complete snapshots, model and geometry analysis, negative-control output, environment and process transcripts are adjacent. The Phase 1 targeted suite evidence remains unchanged. Verification does not authorize repair or acceptance.
