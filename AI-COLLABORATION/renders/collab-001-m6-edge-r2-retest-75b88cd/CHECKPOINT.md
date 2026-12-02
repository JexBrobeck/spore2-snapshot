# M6-EDGE-01 Revision 2 independent corrective retest

Target 75b88cd7acab90818e7170b2b613a25a9ab5edef. Frozen original b27450c9613821fc864092cb756d354a7c83bf27. Stationary and traversal verifier identities 1da38bd1527d3dcf066ab38fcb3d97d828afa539 and a5d4f61edade87bf9c998e1d5b80a68a12a014de. Separate Revision 1 comparison for 4cf19e8b1ecd81a794994b87b3c536a1d3ee22e8 published at 22f9473ca94a180949348ce5634f64d6e6d23579. The target and prior evidence were preserved.

## Runtime findings

The proposed 1 mm maximum was met in all five stationary scenes, with the same measured Float32 results as Revision 1. Developer Node suite independently returned 18/18. The five browser stationary scenes and all three traversal routes completed with zero console or page errors. Independent stationary structural verifier reported zero failures. The existing negative controls detected 5/6, as in Revision 1. The half-metre control is masked by the already larger global field residual of an intentionally moved boundary vertex. Its original fail evidence is preserved.

| Fixture | Mixed endpoint samples / unique locations | Max mixed edge gap mm | Max instance grounding residual mm |
| --- | --- | ---: | ---: |
| Forest | 448 / 224 | 0.092 | 0.117 |
| Grass | 384 / 192 | 0.013 | 0.014 |
| Fungus | 384 / 192 | 0.013 | 0.014 |
| Mixed | 384 / 192 | 0.023 | 0.029 |
| Zero | 384 / 192 | 0.013 | No instances |

Equal-resolution edges had zero stationary vertical mismatch. Grounding was independently verified for all 14,260 instance bases by barycentric interpolation at the actual Float32 matrix x/z translation over the emitted indexed Float32 positions. Every base found an emitted triangle. Original and Revision 1 maxima reached 7.101 m in mixed. Revision 2's worst measured residual is 0.117 mm in forest. This check does not measure collision or grounding during movement.

The exact zero-life sample is cell (76.5015869140625,10.49853515625), north fine-tile edge. Original interpolation 227.540714264 / 234.587036133 m. Revision 2 interpolation 227.540714264 / 227.540710449 m. The gap fell from 7.046321869 m to 0.003815 mm. The alternative developer height pair was not reproduced at this fully specified coordinate. Exactly 4264 vertex elevations changed relative to the original, all on emitted boundaries. Unadjusted vertices and generated field samples matched the original. Maximum triangle-centroid approximation errors remained 5.737–7.163 m. The field, emitted terrain and instance grounding are separate measurements.

Revision 1 kept all 210 observed same-key groups whose neighbors changed while their own hole masks stayed the same. Revision 2 rebuilt all 210, as independently established by actual group UUIDs and boundary-neighbor sets. This verifies the new invalidation path. Straight and multidirectional route maxima were 0.107 and 0.027 mm. Instances and terrain were observed in stable snapshots after each scripted movement.

## Remaining limitations and reproducers

- Actual antimeridian geometry still disagrees. The inherited 7.3828125 m equal-resolution difference remains at canonical cell (0,31.196044921875), c143:31:L8x9:255:100 against c0:31:L8x9:0:100, at 12° N and 179.999° E. Revision 2 also measured up to 5.581 m mixed-edge disagreement and 4.871 m cross-axis corner spread on that route. These are actual emitted surfaces, independent of signature checks. Verify wrapped field periodicity and seam matching in the next pinned revision.
- Stationary captures contained four forest or eight other edge lines touching multiple neighbors. Those fixtures met the target. A separate deterministic source probe gives two coarser neighbors on opposite halves of one fine side. Reversing their plan order changes the midpoint-selected reference. The solver clamps the uncovered half to that reference's endpoint, yielding a large synthetic discrepancy. The synthetic slope is deliberately exaggerated and its magnitude does not describe the five runtime scenes. Use interval-based neighbors and verify both halves against actual emitted meshes.
- A corner source control supplied conflicting 2 m and 0 m reference heights. The solver reported the conflict and assigned 1 m, leaving 1 m to each line. Runtime stationary cross-axis corner spread was zero. The antimeridian corner spread is an observed geometry result with mixed possible causes. A common feasible corner constraint and all incident emitted boundaries need verification.
- The developer Node seam census breaks after one constrained side per tile. The independent reducer enumerates both endpoints of each actual shared interval, tracks each side and groups unique geographic positions. A passing Node census does not cover the wrap and midpoint cases above.

## Reproduction

Use NODE_PATH and CHROME_PATH pointing to the installed Playwright 1.65.1 and Chrome 158.0.8127.38. Run the accompanying Python loopback static server from the pinned worktree and node browser.js with the five M6_SITES. Run node traversal-browser.js with the three routes. The browser used Intel UHD 630, 1400×850, DPR 2, headless, no CPU emulation. Run verify.js and unique-seams.js on all five JSON files, and negative-controls.js on forest.json. Run geometry-review.js with the Revision 2 directory, the frozen stationary directory and the frozen traversal directory. Run rebuild-comparison.js with Revision 1 and 2 evidence roots, then source-controls.js with the full path to the pinned edge-continuity.js. All raw buffers, route captures, scripts, screenshots, transcripts and checksums are adjacent. Formal performance qualification remains held.
