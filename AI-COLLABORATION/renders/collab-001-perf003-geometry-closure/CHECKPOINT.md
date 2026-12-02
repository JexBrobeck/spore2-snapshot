# PERF-003 candidate 1 · comparative verification closeout

Baseline 2b21e91bb0c05656c61cf00b2b518e388a6a0550. Candidate f8f443652e3b893576cba68ce5b07a4062549b4f. Earlier comparison cece51ba9ac3691f95e302360ac49f61ebb3a3ef. The production diff relative to each pinned identity was empty before execution. This checkpoint changes audit evidence only.

Three pairs completed, six fresh browser contexts, all exit 0. Pair 1 candidate first, pair 2 baseline first, pair 3 candidate first. The earlier comparison ran baseline first in all pairs. Chrome 158.0.8127.38 headless and Playwright 1.65.1 used the native Intel UHD 630 ANGLE D3D11, 400×850 and DPR 2, and CDP ×4. The same settled fixture, tile (7,32), quality tier and native browser instrumentation were used. Every pre-entry, post-entry, and post-cycle save fingerprint recorded in the JSON was 75c9a1ecc7bef735. The paused patch remained at time zero with 22 agents before and after the lifecycle cycle set.

| Condition | Metric, ms | Baseline median | Candidate median |
| --- | --- | ---: | ---: |
| Cold | Terrain construction | 104.7 | 92.7 |
| Cold | Vegetation/fungus construction | 192.8 | 187.3 |
| Cold | First 3D callback | 848.6 | 834.7 |
| Cold | Longest observed interval | 850.9 | 850.9 |
| Warm | Terrain construction | 48.1 | 2.2 |
| Warm | Vegetation/fungus construction | 72.0 | 16.2 |
| Warm | Synchronous trigger | 143.4 | 67.5 |
| Warm | First 3D callback | 138.8 | 149.0 |
| Warm | Longest observed interval | 183.5 | 166.8 |

No geometries were reused on cold entry. All three warm candidate entries reused ten out of ten actual Three.js terrain/plant/fungus geometry object IDs. The baseline reused none. The IDs are compared within each context. Cold and warm geometry work occur in different phases, and the raw spans preserve this. Candidate warm trigger and maximum interval were lower in every pair. The first warm 3D callback was faster in only one pair. The timing benefit is localized to warm preparation. There is no demonstrated cold gain or consistent first-callback reduction. Timings are instrumented diagnostics and do not evaluate acceptance.

## Controlled pixels and resources

After timing, render both variants with the same paused fixture, fixed surface clock of 2, camera position (16, terrain centre + 12, 18), and look target (0, terrain centre + 0.9, 0), retaining the same camera optics. The adapter renders to the actual WebGL canvas, captures PNG inside the render callback, then restores presentation values. It does not write simulation state. Decode each PNG to RGBA using Pillow 11.1.0. Compare byte-for-byte at the same coordinates with no tolerance. All three baseline/candidate pairs at 651×1383 matched exactly, zero differing pixels. The frames were nonblank. One frame contained 5533 distinct RGBA colors. This verifies one controlled view and scene.

In each of three additional lifecycle cycles per context, active/exited/reentry Three.js geometry counts were 28/17/28 baseline and 28/27/28 candidate. Both retained two textures after exit. The candidate therefore kept the ten observed cached geometries across exit and did not accumulate counts over this sample. After explicit 3D disable and full renderer disposal, both reported 16 geometries and zero textures. Those residual counters were present in the baseline as well. The evidence does not identify them individually or measure GPU memory bytes. A longer GPU-resource and heap campaign remains separate from this closeout.

The intercepted network records identify the generic net::ERR_FAILED in every context as the Google Fonts stylesheet for Chakra Petch and IBM Plex Sans. The audit harness deliberately aborts that request, using the same route as the earlier comparison. There were no uncaught page errors.

## Reproduction

In the documented sibling-worktree layout, set ISOLATION_OUTPUT to an existing empty directory and run run-comparison.ps1 from this evidence directory. It uses the same installed Chrome and audit dependencies as the earlier comparison and alternates implementation order by pair. Use node summarize-closure.js with the result directory as the argument to regenerate the JSONL table, and python compare-pixels.py with that same argument to regenerate decoded RGBA verification. The collection code archives the screenshots, request logs, nested spans, rAF stamps, renderer counts, and fingerprints.

The diagnostic comparison is complete. No production integration, further optimization, threshold or reference-hash changes, formal M1 performance run, or main merge. PERF-003 remains unresolved and acceptance remains withheld.

