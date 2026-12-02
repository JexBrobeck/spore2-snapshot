# PERF-003 offline investigation of run 46791133296

The hosted experiment is invalid, exit 1. Self-tests passed 90/90, 43/43 and 14/14. Preflight passed 1/1 and evaluated no performance criterion. Two of 51 validity guards failed. No acceptance evidence or rerun.

## Chain of custody and inventory

The original archive `perf-003-attribution-46791133296.zip` is preserved in the local COLLAB-001 evidence deposit. Its 953,725 bytes have SHA-256 `1206b21bc2ce6a7f2b3ceb80639a53e3b1f2bcad405f7faa870b586b3c015270`, matching GitHub's artifact metadata for artifact 15560673911. The run executed tooling and workflow SHA `1db0ac3c4c92f6d5b5b7bf1d8e412d59c90f87da` on frozen implementation `2b21e91bb0c05656c61cf00b2b518e388a6a0550`. The recorded configuration was three descents, fresh page enabled, CPU 4 requested and acknowledged on both targets, 400×850 at DPR 2, Headless Chrome 159, Playwright 1.65.1, Linux x64, four hosted EPYC 7763 vCPUs. WebGL availability was observed, but the actual renderer and hardware acceleration mode were not recorded.

Complete inventory, 19 entries. The JSON assets in the first table are under `frozen/AI-COLLABORATION/reference/audit-tools/results/`, share the `2b21e91b-2026-12-02T01-` run prefix after their logical names, and are identified by the unique suffixes below.

| Asset | Suffix | Bytes |
| --- | --- | ---: |
| Attribution result | f91793.json | 142229 |
| Preflight result | c1cf7b.json | 8012 |
| Session 1 frames | 08a9ee.frames.json | 37705 |
| Session 2 frames | ef9479.frames.json | 36471 |
| Session 3 frames | b819eb.frames.json | 40521 |
| Fresh frames | af7534.frames.json | 31539 |
| Session 1 CPU profile | 35b74a.cpuprofile.json | 413783 |
| Session 3 CPU profile | b9cb12.cpuprofile.json | 292537 |
| Fresh CPU profile | 1d2e81.cpuprofile.json | 400345 |
| Session 1 trace | 2c9f97.trace.json | 3195642 |
| Session 3 trace | 3a0547.trace.json | 2779565 |
| Fresh trace | 8b9d41.trace.json | 7448693 |

Root entries in bytes: `attribution.log` 670, `preflight.log` 639, `selftest.txt` 17277, `environment.txt` 343, `transferred.txt` 866, `playwright.txt` 15, and `identity.txt` 1976. Session 2 intentionally has frames only. The capture schedule traces and profiles first/last session descents and fresh, with the middle trial serving as an unprofiled comparison. The original archive was read without modifying or rewriting its entries.

## Recorded descents

All four requested 2,600 ms from sampler start, including a requested 300 ms trigger delay. Callback and distinct-stamp counts below refer to the archived report unless specified. Interval quantiles use nearest rank over intervals between distinct archived stamps. These are **exploratory for all four descents**, including the two that passed the individual callback guard, because the run failed validity and the report included callbacks beyond the sampler stop.

| Descent | Actual sampler elapsed ms | Archived span ms | Callbacks / distinct stamps | At sampler stop callbacks / stamps | Median / p95 / p99 / max ms |
| --- | ---: | ---: | ---: | ---: | --- |
| Session 1 | 2787.9 | 3983.2 | 40 / 14 | 32 / 10 | 266.6 / 633.2 / 633.2 / 633.2 |
| Session 2 | 2832.1 | 3066.5 | 39 / 13 | 37 / 12 | 233.3 / 466.6 / 466.6 / 466.6 |
| Session 3 | 2749.9 | 3883.2 | 43 / 15 | 34 / 11 | 250.0 / 533.3 / 533.3 / 533.3 |
| Fresh | 2622.4 | 4483.2 | 35 / 13 | 25 / 8 | 316.6 / 766.6 / 766.6 / 766.6 |

| Descent | Callback types game / 3D / sampler / other | Trigger from start / after rAF stamp / synchronous close-view return ms | Post-trigger to sampler-end callbacks / stamps | Profile samples / trace events |
| --- | --- | --- | --- | --- |
| Session 1 | 15 / 14 / 9 / 2 | 525.1 / 44.7 / 27.2 | 23 / 7 | 7359 / 9334 |
| Session 2 | 14 / 13 / 11 / 1 | 462.4 / 25.5 / 8.4 | 29 / 10 | none |
| Session 3 | 16 / 15 / 10 / 2 | 496.4 / 49.4 / 11.6 | 26 / 9 | 5624 / 7935 |
| Fresh | 14 / 13 / 7 / 1 | 342.6 / 54.6 / 22.9 | 19 / 6 | 6387 / 21433 |

Close-view return is the first synchronous view-state observation, not camera completion. The separately recorded close onView notifications for these descents were about 249, 203, 217 and 262 ms from trigger. Browser error logs show none for primary or fresh. Each reported instrumentation overflow was zero, and the recorder evidence showed no rejected wrappers or dropped callback records. No independent display-frame drop counter is available.

**Why 39 and 35:** The sampler stops on its next callback after the elapsed window, and the guard counts wrapper callbacks instead of unique browser frame timestamps. Raw records show only 12 distinct stamps by sampler end for session 2, and eight for fresh; the sampler had recorded 37 and 25 callbacks respectively. `probeReport` then reads from the start index to the live recorder tail after profile shutdown and other asynchronous work, with no end index. This added two and ten records respectively. The observed scarcity of browser timestamps, particularly on the fresh page, explains the count shortfall. It is not an overflow. The exact reasons the browser delivered so few timestamps are not established by the recording. Cold resource preparation, renderer scheduling, throttling, profiling and software rendering are candidates.

The calibration timed 40,000 scratch calls. Bare/wrapped totals were 0.9/64.6 ms for the session and 3.3/68.9 ms for fresh, yielding about 1.59 and 1.64 microseconds per call. The archive mislabeled nanoseconds as microseconds by a factor of 1,000. The isolated correction fixes this unit. The scratch measurement is a lower-bound estimate and does not isolate profiler, trace, or WebGL wrapper overhead.

## Exploratory attribution

At each longest archived interval, callback work / time outside recorded callbacks was 306.5/326.7 ms (session 1), 140.7/325.9 ms (session 2), 166.6/366.7 ms (session 3), and 333.0/433.6 ms (fresh). The unattributed portion is large even in unprofiled session 2. It can include work outside the wrappers, process scheduling and driver or renderer waits. It cannot be assigned to the GPU from this split.

- Raw trace FunctionCall totals were 598.5, 403.4 and 641.2 ms for session 1, session 3 and fresh. The respective longest FunctionCall events were 290.7, 155.9 and 320.6 ms. Recorded layout totals were 8.1, 9.8 and 15.7 ms; Paint totals were 5.8, 4.3 and 22.3 ms. Trace task totals overlap across processes/threads. No timed GPUTask, RasterTask or shader compiler event was identified under those names. Absence of these event names is not a zero-cost measurement.
- CPU profiles are dominated by the unresolved `(program)` bucket at 85.1%, 88.7% and 86.1%. Named samples include simulation and close-up stepping, terrain key and terrain update work, and GL program inspection. Wrapped CloseUp construction was 13.9, 4.5, 5.9 and 7.9 ms across the four windows. Instrumented terrain-window calls totaled 5.2, 1.9, 2.3 and 16.4 ms. Terrain/render initialization contributes, but these named measurements do not explain the hundreds of milliseconds outside recorded callbacks.
- Four programs were created and linked per sample. Synchronous `getProgramInfoLog` totals were 30.9, 23.9, 26.9 and 29.3 ms. This makes first-use program preparation a plausible contributor. It does not quantify asynchronous shader work. `bufferData` totaled 10.3, 2.3, 0.3 and 2.1 ms; `bufferSubData` totaled 5.2, 3.1, 1.6 and 4.8 ms. These are observed CPU API call durations. No attributable texture-upload total or direct GPU timing was captured. WebGL working on the hosted runner does not establish whether it used software rendering, and neither software cost nor hardware equivalence can be inferred.

## Isolated provenance correction

The old tooling field came from `git log -- audit-tools` in the frozen checkout, so it named a historical commit, not the overlaid checkout. The hosted wrapper now validates the recorded tooling, workflow and frozen SHAs against the actual checkouts and Actions metadata. It compares the complete executable JS checksum set for the source and transferred tool directories against identity.txt, and checks resolved descent count and CPU rate before a workload starts. Duplicate, missing, contradictory and mismatched evidence fails closed. Results keep the historical value separately and emit verified provenance with the effective checkout, workflow, frozen implementation, checksums and configuration. Frozen guard, thresholds and old artifacts remain intact.

Verification on the frozen implementation with the revised audit-only overlay: audit self-test 90/90, descent attribution mock 43/43, CPU throttle mock 14/14 and provenance mock 10/10. An initial direct audit self-test from the tooling checkout failed because its production identity guard prevented memory rows from being built; the test expects the frozen overlay layout used by the workflow. The hosted runner was not rerun.

## Measurement integrity revision and proposed second run

The revised recorder freezes the start and exclusive end indexes in the page at sampler stop. It records the start, stop, trigger, first observation of the close-up view, callback count and distinct animation-frame timestamp count. Reporting uses the frozen window after profile and trace shutdown. The recorded close-up view is an application state observation. It does not establish camera completion.

Capture integrity, sample sufficiency, attribution confidence and acceptance evaluation are reported independently. The minimum remains 40 and now applies to distinct browser animation-frame timestamps. Callback records remain available for attribution. The archived session 2 pattern (37 callbacks and 12 distinct timestamps at stop, 39 callbacks later) and fresh-page pattern (25 and 8 at stop, 35 later) both remain insufficient. Scheduling gaps remain visible in the raw intervals. Insufficient samples support exploratory findings only.

For a separately approved second run, keep three session descents, the fresh-page control, CPU throttle 4, frozen implementation 2b21e91bb0c05656c61cf00b2b518e388a6a0550, the existing M1 thresholds and CPU profiles and traces. Keep the legacy 2,600 ms start-relative deadline and 300 ms trigger delay for comparison. The first sampler callback at or beyond the deadline fixes the stop. A watchdog scheduled 1,500 ms after the deadline records interrupted capture if it runs first. Browser main-thread blocking can delay either callback, so report the actual endpoints and preserve the terminal gap.

Use that same bounded window on a suitably provisioned runner if the hosted runner remains too slow. Preserve any insufficient hosted samples in full. If needed, collect a separately labelled post-descent diagnostic window of up to 16 seconds after a documented view-state observation. Its callbacks remain outside descent validity and timing. Keep the paired profiled and traced descents and the unprofiled middle descent. Record renderer, acceleration and applied throttle at preflight.

## Review manifest

The preceding provenance revision is c589ae9a4629e1bcc805f50609372cb3eb844b8e. This revision changes the descent recorder, its mock regression suite, and this investigation and review record. Git provides the exact per-commit file and blob manifest. The offline regression transcript accompanies this report.

The original archive remains unchanged. Its SHA-256 is 1206b21bc2ce6a7f2b3ceb80639a53e3b1f2bcad405f7faa870b586b3c015270.
