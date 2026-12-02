# PERF-003 targeted bottleneck isolation

## Findings

The first CloseUp presentation callback contains two substantial costs. Surface construction and update took **133–321 ms cold** and **159–194 ms on reentry** in the detailed samples. Three.js render submission, including synchronous GL calls, took **139–157 ms cold** and **131–148 ms on reentry**. No single measured operation accounted for all cold-entry stalls.

The leading candidates are reuse or staging of compatible CloseUp geometry and vegetation/fungus instances, followed by preserving compatible material/program lifetime. Recurring terrain keys remain a separate standing-performance candidate. No production optimization was made.

## Offline reconstruction

Source experiment c26656bd5223b9c81426b0be210f035ed42db93e used reviewed attribution tooling 1fb2447be05876b16b6efcc019c0d823f5224bcb with frozen production 2b21e91bb0c05656c61cf00b2b518e388a6a0550. The gaps below start at the first post-trigger stamp containing the identified renderer callback. Recorded same-stamp callback order was game update, 3D callback, sampler, then other. The unprofiled middle sample has wrapper observations only.

| Descent | Game / 3D callback, ms | Terrain window / key inside 3D, ms | Wrapped GL inside 3D, ms | Same-thread command wait / GC / unlabeled, ms |
| --- | ---: | ---: | ---: | ---: |
| Session 1 | 12.7 / 714.1 | 13.5 / 4.3 | 307.5 | 294.6 / 4.0 / 323.6 |
| Session 2 | 4.3 / 182.8 | 1.3 / 2.8 | 59.8 | unavailable |
| Session 3 | 10.2 / 181.8 | 0.7 / 1.0 | 51.4 | 43.0 / 3.6 / 110.0 |
| Fresh | 29.1 / 590.6 | 16.4 / 22.9 | 50.8 | 36.7 / 15.8 / 458.2 |

The offline-attribution JSON anchors each traced sample to its reported longest FunctionCall using timestamp and duration. It preserves ordered inclusive spans, gives each same-thread interval to the shortest covering child, removes enclosing events and archives overlapping other-thread spans separately. These are trace labels. Unlabeled time includes work that the trace does not identify, and no GPU duration follows from it. The fresh-page trace anchor is 591.8 ms and its wrapper callback is 590.6 ms. The records have different boundaries.

The Session 1 waits above 2 ms occurred about 291–347, 378–438, 470–572 and 632–705 ms after its FunctionCall began. Session 3 equivalents occurred about 58–71, 96–106, 140–149 and 167–175 ms. Fresh equivalents occurred about 415–427, 469–478, 537–541 and 580–588 ms. The prominent 102 ms Session 1 program query overlaps one of its waits. It must not be added to wait or GL totals. Session 1 has evidence of substantial command-buffer delay. Fresh has substantial unlabeled in-callback time with much less measured wait. Whole-profile CPU summaries include simulation, terrain-key work and unresolved program and other buckets. Their sampling spans extend beyond the callback. No profile time was added to callback or trace time, and other-thread activity was not charged as same-thread exclusive work.

## Targeted native comparison

Three ordered pairs on i5-9500, Intel UHD 630 ANGLE D3D11, headless Chrome 158.0.8127.38 and Playwright 1.65.1. Each diagnostic context was 400×850 and DPR 2, with acknowledged CDP ×4. The order of minimal and detailed contexts was reversed in pair 2. Each mode used a fresh context, then cold entry and same-context warm reentry after restoring the same fixture. A first CloseUp on a fresh context is cold for that scene. The globe had already initialized the shared renderer. Browser-process or driver caches were not explicitly purged. Every entry had the same save fingerprint 75c9a1ecc7bef735, year 45 and tile (7,32). The output counts matched at 55,117 triangles and 22 calls in every entry. This checks geometry totals, not pixel equivalence.

The initial comparison stopped warm samples because its observer used window.__patch, which retains the previous patch reference after leaving CloseUp. The authoritative lexical patch was null at that point. The failed batch and original observer are preserved. The corrected batch returned 6/6 contexts with four observations per context. Each context recorded a generic resource load console error while font requests were intentionally blocked. No uncaught page error was reported. The exact generic console text is preserved and does not identify its URL.

| Pair | Minimal cold / warm first 3D callback, ms | Detailed cold / warm first 3D callback, ms | Minimal stable paused / playing timestamps | Detailed stable paused / playing timestamps |
| --- | ---: | ---: | ---: | ---: |
| 1 | 701.2 / 479.3 | 271.6 / 333.0 | 29 / 17 | 52 / 27 |
| 2 | 595.2 / 368.7 | 417.3 / 324.6 | 74 / 38 | 62 / 34 |
| 3 | 623.1 / 367.5 | 471.8 / 307.5 | 64 / 36 | 60 / 38 |

Stable windows requested 1,300 ms. Paused and playing windows started with the same hash, patch time zero and 22 agents. Playing cadence dropped in all six comparisons. The measured mean 3D callback duration did not consistently rise, so the frame cadence result does not identify renderer work as the cause. The targeted diagnostic windows do not use the full attribution experiment's distinct-frame threshold.

The audit adapter only rewrites served copies in disposable Playwright contexts and preserves the frozen files. Minimal mode times the trigger and the outer first callback, plus the stable callback and native rAF cadence. Detailed mode adds nested entry and renderer spans and selected GL API timings. Its stable control mean 3D duration shifted by −5.2 to +3.8 ms paused and −4.3 to +2.7 ms playing versus minimal, depending on pair. The first detailed callback was faster than minimal in all cold pairs. That ordering and the spread preclude an instrumentation overhead estimate or a causal claim about cold versus warm magnitude. The raw controls bound the observed differences. The source line layout, JIT behavior, allocation and hosted activity can vary by mode. No profilers or traces ran during these paired diagnostics. The source experiment profiles and traces are preserved on the parent commit.

### Chronology and exclusive measurements

The synchronous trigger included 3–19 ms of scene creation in detailed cold observations. It allocates scene, camera, groups, lights and five materials together, so material construction alone is unmeasured. The first callback then builds terrain, water, vegetation and fungus instances, animal geometry and poses, and finally calls Three.js render. The JSON preserves each span's order and parent, and summary excludes direct child spans from parent exclusive time.

- Vegetation/fungi instance construction took **49–163 ms cold** and **84–87 ms warm**. This scope includes geometry and instance assembly. Terrain mesh preparation was **45–77 ms cold** and **46–65 ms warm**. Terrain window generation was **10–19 ms cold**. Animal geometry construction was **2–16 ms cold**, with pose updates **8–28 ms**. Initial relief-key work was **1–5 ms cold**.
- Scene matrix-root traversal was **0.1–0.2 ms**. Three.js culling, render-list traversal and internal material setup were not separately instrumented. Render submission self/unlabeled time after measured children was **61–96 ms cold** and **81–87 ms warm**.
- Program-info-log calls took **46–70 ms cold** and **41–47 ms warm**. Compile/link API returns were below 1 ms per sample. Work deferred to the driver can appear at query time. Timed cold bufferData was **2–13 ms**. No timed texture upload or globe texture rebuild occurred in the targeted first callbacks. The source experiment's separate wrapper and trace streams establish waits within certain calls, with no direct GPU timer.
- Detailed stable windows did not invoke the instrumented terrain-window/relief-key ecology rebuild branch. The original playing experiment did record reliefKey at **111–198 ms total** per wider window. Test recurring ecology mutations separately from stable standing cadence and entry construction.

## Ranked optimization experiments for independent review

| Rank and proposal | Supporting evidence and expected benefit | Risks and memory | Falsifiable check and regression coverage |
| --- | --- | --- | --- |
| 1. Reuse compatible terrain and vegetation/fungus geometry. Build only what changed. | makeInstances and makeTerrain dominate named preparation even on reentry. Strongest potential for lower update time on warm entry. | Incorrect biome, terrain, fixture or tier reuse can show stale geometry. Preserve authoritative RNG and simulation hashes. Residency increases if cache is unbounded. | Compare at least three matched cold and warm entries. Require reduced construction spans with same frame descriptors and scene pixels sampled under a controlled camera. Cover world replacement, terrain/ecology mutations, tier changes, disposal, context loss and twenty-cycle memory. Reject if rebuild spans or peak stalls persist. |
| 2. Keep compatible materials and shader programs alive across scene replacement. Investigate moving unavoidable status queries out of the first visible submission. | Program queries persist on reentry and Session 1 had about 295 ms same-thread wait. Likely benefit for first render and warm program reuse. Program waits alone do not explain fresh entry. | Wrong shader defines or premature query ordering can produce blank, incorrect or unreported rendering. Retained materials/programs cost memory. Presentation-only work must not advance state. | Trace program/link/query counts and waits before/after. Require equivalent shader variants, pixels and error reporting, plus context-loss/disposal checks. Reject if counts fall but entry and responsiveness do not improve. Use supported nonblocking readiness only after verifying API and error behavior. |
| 3. Stage first entry across frames with bounded work. | Large residual construction and submit spans can remain when reuse misses on a genuinely cold tile. Could lower maximum visible stall. | Partial scenes, input lag and cancel/reversal bugs. Bounded temporary buffers and cancellation needed. Completion cannot mutate world or scheduling semantics. | Compare frame maxima, first usable view and total latency, including cold entry, reversal, cancellation and low tier. Reject if loading simply moves the stall or leaves a worse visible transition. |
| 4. Memoize terrain identity where authoritative invalidation exists. | Entry relief-key time is small relative to largest named spans. The original playing windows showed recurring key cost. Target standing activity separately. | Stale relief, save replacement and same-seed collisions. Small metadata retention, with bounded per-world cleanup. | Exercise terrain and ecology mutation with paused and playing fixtures. Require fewer key evaluations, identical visual terrain and hashes, and better standing frame intervals. Reject entry-stall attribution if first-callback times stay flat. |

## Reusable native infrastructure and M6 proposal

Keep the binary-safe reviewed tooling transfer, frozen byte identity, isolated offline and browser environments, bounded bootstrap observer, live canvas renderer verification on each target and acknowledged CDP throttle. The original reviewed launcher and startup tests are in the parent evidence deposit. Use immutable membership and coverage gates for future full attribution. Publish raw artifacts even when a runner verdict fails.

For M6, pin its reviewed experimental renderer in a separate checkout and verify each implementation and fixture identity before measurement. Reuse the same Chrome, Intel GPU, viewport and DPR. Record cold/warm traversal across both directions on a tile boundary, rapid reversal and state continuity. Measure first-visible terrain, loading and upload stages, ready time, rAF gaps and resource residency with matched starting fixtures. Establish repeated diagnostics before proposing a distinct acceptance run. This does not change or run Freebuff's branch.

## Result semantics proposal

Publish five distinct fields for future tooling review: execution completion, capture validity and sufficiency, attribution confidence, acceptance evaluation and numeric process exit status. For an explicit attribution-only target, a future dedicated exit policy could return 0 for completed valid capture, 1 for invalid measurement and 2 for harness or infrastructure error while leaving acceptance unevaluated. Keep acceptance-mode exit rules separate. The historical experiment retained valid capture, unevaluated acceptance and exit 1. No verdict or runner behavior was changed.

## Evidence index

Run run-isolation.ps1 from this deposit in the existing sibling worktree layout. It checks production identity, reviewed tool hashes and installed Playwright, then uses the existing runner. The analysis command is node summarize-native.js native-samples.json. To regenerate offline-attribution.json pass the parent raw directory to node offline-attribution.js. SHA256SUMS lists the archived raw and derived results. The archived source experiments, traces and profiles are available at c26656bd5223b9c81426b0be210f035ed42db93e. The native sample file contains the original span timestamps, source SHA-256 pairs and target evidence. All earlier results remain unchanged. PERF-003 and M1 remain pending independent review.
