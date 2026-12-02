# PERF-003 candidate 1 · bounded CloseUp geometry reuse

Based on frozen production 2b21e91bb0c05656c61cf00b2b518e388a6a0550 and bottleneck evidence a6f32e2b357f3498541c19bbe79b65bcf7718c86. Implementation f8f443652e3b893576cba68ce5b07a4062549b4f. Isolated for review.

## Implementation manifest

- vis3d-surface.js owns transfer, compatibility and disposal. One detached tile per renderer retains one terrain BufferGeometry and up to 32 currently used plant or fungus form geometries. The slot holds weak planet and system identities. It retains no scene, mesh, material, instance buffers, placement lists or active patch.
- vis3d.js owns the cache for the renderer lifetime. It retires the CloseUp geometry when leaving, invalidates on live world, planet or tier change, and clears on final disposal and context loss. vis3d-loader.js clears the cache on explicit 3D disable or fallback.
- On reentry the terrain stamp checks exact vertex-height inputs, centre, biome palette, frost condition and seed. Terrain changes while active also mark positions dirty for GPU upload before those buffers can be handed off. A terrain miss discards the carried geometry. Plant and fungus instances and transforms are recreated using current ecology. Only exact matching model parts reuse form geometry. Unused forms and over-capacity resources are disposed. A new tile, tier, planet or replacement world never claims the prior slot.
- tests/t_closeup_geometry_reuse.mjs covers the ownership and disposal contract with actual Three.js objects. This candidate has no simulation or RNG changes and keeps the existing terrain keys, material lifecycle, shader queries and synchronous construction.

## Correctness evidence

| Gate | Result |
| --- | --- |
| Focused geometry ownership | 10/10 tests, including 20 warm cycles |
| Rendered-frame model checks | 43/43 |
| CloseUp gate, 400×850 | 26/26, exit 0 |
| CloseUp gate, 1400×850 | 26/26, exit 0 |
| Context-loss gate, 1400×850 | 11/11, exit 0 |

The focused tests compare geometry attributes and indices, instance matrices and colors, material descriptors and camera transforms against a fresh surface. They cover raw terrain changes below quantization, frozen-temperature color boundaries, in-place terrain updates, changed ecology and morphology, different tile, tier, planet, same-seed world replacement, capacity, and final disposal. The world fingerprint comparison exercises twenty paused synthetic transitions. Both browser CloseUp gates verified the existing paused fingerprint and rendered animal fidelity, and the browser context-loss gate verified the existing 2D recovery contract. No page errors were reported. The screenshots show the candidate as exercised by existing tests. They are not a baseline/candidate pixel comparison.

Use node --test --test-reporter=tap tests/t_closeup_geometry_reuse.mjs and node tests/t_rendered_frame.js in the candidate worktree. The browser-gate adapter delegates to the unmodified tests after the previously published readiness gate. The browser runs used headless Chrome, Playwright 1.65.1 and the existing native Windows runner at DPR 2, with no custom GPU flags or CPU emulation for these correctness checks. Raw logs, startup timelines and candidate screenshots are adjacent.

## Remaining verification

The first 3D callback still regenerates instance placement and transforms, creates materials, and submits through the existing renderer. A warm geometry hit avoids rebuilding those compatible buffer geometries only. Actual timings and retained GPU memory across repeated browser transitions require matched native measurements. Pixel equivalence and physical phone testing are unverified. Twenty-cycle disposal and render descriptor equivalence are covered at the Three.js ownership boundary, with browser cycling and context loss covered by the existing gates. Material and program costs and genuinely cold entry remain separate work.

No integration, thresholds changes, shader changes, formal acceptance or next optimization candidate.
