# PERF-003 · next cold-entry investigation decision

Accepted warm candidate f8f443652e3b893576cba68ce5b07a4062549b4f. Counterbalanced evidence 545c2918db5cc5dd56ce1501df672a10bf198f2e. Frozen baseline 2b21e91bb0c05656c61cf00b2b518e388a6a0550. Primary attribution c26656bd5223b9c81426b0be210f035ed42db93e and targeted split a6f32e2b357f3498541c19bbe79b65bcf7718c86. This decision uses the archived measurements. No benchmark or production code was run or modified for this decision.

## Measured costs and limits

- The counterbalanced run had zero cold hits on both revisions and the same 850.9 ms median longest cold interval. The 848.6 / 834.7 ms median first 3D callback is not evidence of a cold improvement. The warm candidate remains useful because it changes the repeated construction path and preserved exact pixels in the sampled view.
- The targeted native probes placed 133–321 ms of cold callbacks in surface construction/update, including 49–163 ms for instanced vegetation and fungi and 45–77 ms for terrain mesh construction. That warm candidate avoids compatible reconstruction only after the first build. Earlier measurements use a different run and should not be subtracted from the current cold callback totals.
- Render submission took 139–157 ms inclusive in that targeted split, including 46–70 ms for synchronous program-info queries. Its self/unlabeled remainder was 61–96 ms. Draw and upload calls and scene traversal are children where recorded. The primary Session 1 trace recorded 294.6 ms in same-thread command-buffer wait, including a 102 ms wait associated with a program query. Fresh showed 36.7 ms in those wait labels and 458.2 ms unlabeled. Query time may expose queued work. These are CPU/API and trace observations, not GPU times. Do not sum overlapping sources.
- Profiling, tracing and detailed scoped wrappers add different overhead. Minimal cold observations in the isolation run were slower than all paired detailed cold observations. The order variation prevents an overhead estimate. The instrumented comparison supports location and relative sizes of named spans, with limited confidence about lower-level causes or uninstrumented timing.

## Ranked interventions for review

| Rank | Candidate | Expected benefit and scope | Correctness risk |
| --- | --- | --- | --- |
| 1 | Stage CPU-side terrain and vegetation/fungus preparation in bounded pieces | Targets the largest repeatable named construction work on cold entry. Medium scope. Could reduce peak stalls while preserving total work. | Medium/high. Stale tiles and partial presentation on cancellation or rapid reversal. Publish the finished scene atomically and verify unchanged geometry and simulation state. |
| 2 | Prepare compatible programs earlier without changing the visible frame or skipping error handling | Potentially large where synchronous status or command waits dominate, with uncertain effect on the fresh case. Medium scope. | Medium/high. Shader variant identity, late errors, driver behavior and cache residency. Must measure time shifted to the preceding frame and validate output. |
| 3 | Narrowly optimize cold mesh assembly and allocation | Reduces work inside makeInstances or makeTerrain if subdivision probes isolate a hot loop. Low/medium scope once that loop is demonstrated. | Medium. Changed winding, colors, placement, normals or allocations. Compare exact descriptors, pixels and memory. |
| 4 | Terrain-key memoization | Low expected cold-entry benefit. Recurring keys in active ecology remain a distinct standing-load question. | Medium. Invalidation can silently retain stale terrain. |

## Smallest discriminating experiment

Propose three alternating fresh-context pairs on the qualified Intel setup, same frozen fixture, camera, DPR, viewport and CPU ×4. Use an audit-only split at the first surface presentation: in one arm run the unchanged production order. In the other arm run precisely the same completed CPU preparation, preserving its scene data, before a separate observed callback performs the first normal render. Do not precompile, warm the driver or alter the visible renderer beforehand. Retain both callbacks, end-to-end latency, actual geometry signatures and fixed-camera pixels. Use outer timers first, then one matched trace per arm if needed. This is a diagnostic manipulation, with no production edit.

If the longest cost moves with detached CPU preparation and the first submission is short, prioritize CPU construction staging or reducing geometry assembly. If the first submission remains long after equivalent CPU preparation, inspect program-query and command-buffer waits with a targeted trace before deciding on program preparation. If both remain material, report the separate contributions and total player-visible wait rather than claiming a single cause. This experiment has not been executed and needs review before a second optimization candidate.

PERF-003 remains unresolved. M1 acceptance remains withheld.
