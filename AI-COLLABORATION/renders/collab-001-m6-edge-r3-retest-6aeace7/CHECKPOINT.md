# M6-EDGE-01 Revision 3 · independent corrective closeout

Pinned implementation 6aeace783e5c818912520c4eab08af07221e3805. Original frozen target b27450c9613821fc864092cb756d354a7c83bf27. Original stationary and traversal evidence 1da38bd1527d3dcf066ab38fcb3d97d828afa539 and a5d4f61edade87bf9c998e1d5b80a68a12a014de. R1 and R2 evidence 22f9473ca94a180949348ce5634f64d6e6d23579 and b35385b3b052c16b1f46b885348dcce5c8e201ce. No target or earlier evidence changed.

## Actual geometry and nonempty coverage

The capture used the installed headless Chrome 158.0.8127.38, Playwright 1.65.1, Intel UHD 630 ANGLE D3D11, 1400×850 and DPR 2, with no CPU emulation. All five stationary fixtures and four traversal routes completed with no browser errors. The traversal observer verified the 21 fetched script bodies against the checkout on each route. Raw capture and analysis preserve the original independent verifier contract.

The new breakpoint checker derives each expected per-tile edge from ownership quads, independently extracts the emitted boundary from index incidence, and requires exact edge coverage and ownership orientation. It uses actual Float32 mesh positions and world matrices. Opposite edges are paired in geographic cell coordinates, normalizing the wrap at cell W to cell 0. Each paired positive interval comes from intersecting actual emitted segments. Testing both interval endpoints therefore covers every linear breakpoint from either mesh. It rejects empty equal and mixed comparisons, and also rejects empty wrapped comparisons on the antimeridian route. Vertical and horizontal errors are measured separately. Duplicated endpoint observations and unique geographic locations have separate counters.

| Fixture | Mixed intervals / endpoint samples / unique locations | Max vertical gap mm |
| --- | --- | ---: |
| Forest | 224 / 448 / 224 | 0.092 |
| Grass | 192 / 384 / 192 | 0.013 |
| Fungus | 192 / 384 / 192 | 0.013 |
| Mixed | 192 / 384 / 192 | 0.023 |
| Zero | 192 / 384 / 192 | 0.013 |

All five meet the proposed 1 mm stationary target. Equal-resolution stationary vertical gaps were zero. The original zero repro at (76.5015869140625,10.49853515625) is again 0.003815 mm. The raw repro includes the nonempty pair of segments, both geographic axes and both heights. All 4264 intentionally changed vertices remained on emitted boundaries, and original generated-field samples stayed equal for all five stationary fixtures. The 14,260 live bases still agreed with actual emitted triangles to 0.117 mm maximum. Triangle-centroid error against the generated field stayed 5.737–7.163 m. Those are approximation errors, distinct from a seam and grounding.

## Actual wrap and unsupported configurations

The **7.3828125 m antimeridian gap persists** despite the current interval and signature logic. At geographic cell (0,31.196044921875) the emitted heights were 516.456298828 and 523.839111328 m on c143:31:L8x9:255:100 and c0:31:L8x9:0:100, horizontally separated by about 0.00000114 m. Antimeridian stages had 48–92 positive wrapped intervals, at 49–93 unique locations per stage. Max mixed gap on that route was 5.581 m. The straight, multidirectional and high-latitude route maxima were 0.107, 0.027 and 0.427 mm.

Direct sampleTerrain calls returned unequal results for equivalent longitudes separated by 2π. At latitude 0° the ±π values differed by 3.394 m, at 12° by 0.891 m and at −40° by 1.890 m. Matching shifted offsets also disagreed. Source inspection shows the generated noise uses its cell longitude input without periodic wrapping, while the recorded grid wraps. The sampled evidence does not imply a periodicity failure everywhere. Fix field periodicity and rerun actual emitted wrap geometry, including both equal and mixed joins.

Runtime edgeReport reported zero unsupported corners and chains in the sampled stages. That did not imply geometric agreement at the wrap. The independent source probes on the pinned module demonstrated a conflicting corner selecting a proposed height of 2 m against a neighboring proposal of 0 m, recording the conflict rather than averaging. Another synthetic probe reported a chained dependency even when the middle tile's other constraint was on a separate parallel boundary. The chain predicate checks the neighbor's constrained intervals without proving they share the same line. Treat that positive report as conservative until spatial coincidence is checked. Raw source-control output is separate from runtime observations.

The developer Node suite returned 23/23. Its reported census is not used as evidence of geometric continuity. The route and fixture results above use actual buffered meshes and require nonempty coverage.

## Rebuilding, lifecycle and controls

Revision 3 rebuilt all 210 observed same-mask groups whose actual neighboring keys changed, matching Revision 2 across the three shared routes. Overall rebuilds on those routes fell from 340 to 274. The corresponding actual disposal events fell from 4497 to 4035. This is an event count, without timing or memory implications. Including high latitude, 4505 actual events matched expected removed geometry, material and instance-mesh UUIDs. No retained object was unexpectedly disposed. All four paths returned to the original pose and complete key sets, up to 71 keys. Shutdown removed the tracked listeners and repeated disposal emitted nothing. GPU release and formal performance were outside scope.

Original controls remain 5/6. Their global maximum check still missed the injected half-metre error. Versioned local controls independently detected the corrupted vertex relative to its corrected local coordinates, confirmed the unmodified control, and rejected empty and isolated-tile topology. All four new assertions passed and the original outputs remain preserved.

## Reproduction and pending targets

Start static-server.py with the pinned worktree as cwd. Set NODE_PATH and CHROME_PATH to the qualified Playwright modules and Chrome. Run browser.js with the five M6_SITES, then traversal-browser.js with M6_ROUTE=straight,multidirectional,antimeridian,high-latitude from the same cwd. Both save new output beside the scripts, so use a fresh evidence mirror. Run node breakpoints.js and node lifecycle.js with the evidence directory. Run local-controls-v2.js with forest.json, geometry-review.js with the R3, frozen stationary and frozen traversal evidence directories, and lifecycle-comparison.js plus rebuild-comparison.js with R2 and R3 roots. Run unsupported-probes.js with the absolute pinned edge-continuity.js path.

Remote checks showed the terrain ref still at 6aeace7 and VISUAL-005 living-atlas ref still at a9146b4. No R3.1 or VISUAL-005 R3 target was available on the checked refs. Retest those separately when published. For VISUAL-005 preserve the original three viewports and run the original gate plus supplement, checking the revised rectangle predicate with an intersecting case and a vertically overlapping but horizontally disjoint case. Preserve the actual two-stage first-action effect separately from cancellation. No M6 qualification, production repair, merge or milestone approval.
