# T36 · Growth atlas

[Code pin](https://github.com/JexBrobeck/spore2-snapshot/commit/8f087b8c56c425f87c3819f5885532b2a6cd66c8) · Windows, 14 December 2026. Run `node tests/life-slice-1/export.cjs --atlas atlas.html` with a new destination and open it in Chrome. The offline file was 837,176 bytes, SHA-256 `1652b5ea1e9ead5726845b7dd58aba4e19cf03cd286f858096c765c436ea34f1`. There are no external requests, accounts or saved-world changes. The same UI runs at `tests/life-slice-1/atlas.html` over local HTTP. The optional [Blender scene](T36-STUDIO.md) uses the same source arrays.

### What belongs to a rule

Open Shore at step 32. Site 18 and site 19 developed together from site 16. Vary rule regrows the organism after increasing the lateral offset on birth instruction 21 from 5 to 8. Both sites move. Local cut acts on an unmodified copy at the selected step. It removes the five sense units at site 18 and credits five units of debris. The other site remains intact. Trace shows the corresponding growth graph and copies. Smooth join geometry may reflect several sites. Gloss, surface markings and shading are illustrations. No inference of vision, locomotion or cognitive ability follows.

### What was inherited

Shore, Current and Reef use three human-readable authored programs. Inheritance trial is a separate experiment, distinct from the L1 sealed fixture. Each of eight offspring copies one parent's frozen program and changes one numerical argument of one bud rule. The proposal draws select an offset, amount or material quantity without inspecting the phenotype. Each subsequent parent is drawn uniformly with replacement from the preceding survivors. The 32-step body shown is the actual pre-exposure body. The cost and survival table uses the terminal record.

Each newborn receives 2,048 mass, 30,000 energy and 50 water from the experiment. The first 32 growth steps have a temperature difference of five. A second exposure of 32 steps uses the selected value. No feeding or movement occurs. The founder is a reference and supplies the initial program. The edge setting is the highest integer gap the unmodified founder can sustain for the second exposure. Tests also apply the next integer and require death. Heat transfer depends on paid exchange and fibre, separately from build and maintenance costs. Each record reconciles all three budgets exactly, including heat and vapour.

These are educational mechanism checks with seed 1. They do not test convergence, general fitness, the live world or adaptation over geological time. No holdout or G8 acceptance claim is made. The seed and attempt number fix six independent draw positions. Equal positions are replayed under benign conditions. Descendants can have different parents after selection.

| Founder | Gap | Survivors in 12 broods of 8 | At zero gap | Near limit / technically rejected |
| --- | ---: | ---: | ---: | ---: |
| Shore | 118 | 87 / 96 | 96 / 96 | 0 / 0 |
| Current | 9 | 94 / 96 | 96 / 96 | 0 / 0 |
| Reef | 143 | 88 / 96 | 96 / 96 | 0 / 0 |

All three first broods went extinct at gap 255. This remains a visible outcome. No additional proposal is generated to repair a death or improve an image. Changes to viewing order left both subsequent records and terminal hashes identical. Rule 30 in Shore offspring 8 at generation 1 gained two sense units at each of two sites. It cost 48 extra construction units plus extra upkeep. The founder ended with about 40 energy remaining. This offspring exhausted its energy at step 64. The other seven in its brood survived.

### Evidence

Use Node 26.15.0 and Playwright 1.65.2. Use the [Windows setup](T36-WINDOWS.md) and a current process-local adapter LUID. The LUID changed after reboot. Each run verified the RX 550. Commands below are relative to `tests/life-slice-1/`. The [logs](windows-8f087b8c/) are from the clean pin.

- `node skin.mjs` checks topology, paired oriented edges, bounds, tags and costs for 594 surfaces. `node origins.mjs` verifies the direct counterfactuals. `node inheritance.mjs` compares blind replays, exposure controls, adult edits, mass and energy records and a hidden-site example.
- `node pack.mjs` transfers 652 packets through structured clone, including every adult intervention, all 288 primary descendants and parent comparisons. The most expensive body had 23,014 triangles. Largest geometry was 607,404 bytes and largest binary transfer 661,207 bytes. 651 used focus. Current individual 20 in generation 3 was still selected after the focus surface failed to represent one site. The next detail level represented every site. A disconnected synthetic control took the explicit branch path. This check verifies local attribution in buffers. It does not guarantee all sites are directly visible through other surfaces.
- `node atlas.cjs`, `node atlas.cjs PATH_TO_EXPORT` and `node atlas.cjs PATH_TO_EXPORT --inline` exercise the interactive routes. The export also ran under installed Chrome with `T36_BROWSER=chrome`. Each checked 33 states and eight desktop and narrow layouts, including actual picks, latest scrub, family history, extinction, camera, restore and induced graphics loss. The complete canvas matched its own pre-intervention pixels on restore. A second comparison matched before and after context loss on individual 20. The test hides HTML overlays for image hashes to avoid pointer hover. An early offline worker missed its first request before the dynamic import finished. The fixed version waits for a loaded message. Early harness failures blocked file navigation and compared HTML hover, both corrected.

| Headless browser / route | First submission complete, ms | First apply, ms | Later apply p95 / maximum, ms |
| --- | ---: | ---: | ---: |
| Chrome for Testing 159, export worker | 736.9 | 208.1 | 2.8 / 2.9 |
| Chrome for Testing 159, export inline | 709.4 | 220.7 | 3.4 / 3.6 |
| Chrome for Testing 159, HTTP worker | 774.2 | 225.8 | 3.1 / 3.2 |
| Installed Chrome 158, export worker | 714.6 | 317.7 | 2.9 / 3.8 |

These small, mixed interaction samples measure UI startup and applying a completed packet through draw submission. First starts at UI module evaluation. Apply excludes development, packing, shadows and waiting for a worker. Inline computation can block the UI. The first submission is still expensive. This is one foreground model in a study. It cannot establish a live game, full crowd, smooth presentation, CPU peak or iPhone gate. Retain the [previous long runs](T36-RECOVERY.md) under their own code pins.
