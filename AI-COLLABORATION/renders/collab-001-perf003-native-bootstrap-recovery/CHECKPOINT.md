# COLLAB-001 · PERF-003 Experiment 3 native attribution

The one authorized native attribution run completed with all 55 capture validity guards passing and four sufficient distinct-timestamp samples. The process exited 1 and reported 0 passed, 1 failed. The JSON classifies the run as valid and its acceptance as not-evaluated. The reviewed attribution tool calls audit.finish without passOnNotEvaluated, so this verdict maps to exit 1. Preserve both facts. M1 was not evaluated.

## Startup and integrity

All 22 reviewed files matched the source manifest, raw SHA-256 and reviewed Git blobs. Reviewed tooling was 1fb2447be05876b16b6efcc019c0d823f5224bcb and the frozen implementation was 2b21e91bb0c05656c61cf00b2b518e388a6a0550. The archived provenance is authoritative for this overlay. The historical toolingHead displayed by the reviewed tool refers to frozen checkout history. Production had no differences.

The frozen index schedules its ordered BOOT script chain from DOMContentLoaded via requestAnimationFrame. It hides the splash when all nine script load callbacks complete and writes a load-failure message on script error. The adapter independently requires splash clearance, Saves, a readable sys with finite frame, planet, vis3d and the view functions. It records navigation events, sampled state changes, and page and console errors. It fails on an uncaught page error, explicit splash failure, sys exception or a 60-second deadline. It does not infer slow startup from absent globals. The primary observer attached before navigation. Both first observed complete snapshots already had every required global, so individual appearance times within that interval remain unknown. The reviewed fresh-page path retains its existing 30-second wait for equivalent readiness conditions.

The adapter unit suite passed 4/4, covering delayed readiness, uncaught error during a hung probe, explicit splash failure and timeout. An initial launcher invocation stopped before browser launch because Node's default reporter did not match the TAP expression despite 4/4 passing. The original transcript was retained and the launcher explicitly selected TAP. The 90/54/14/10 reviewed checks all passed with browser options isolated. Original preflight passed 1/1, exit 0. The primary readiness waits were 2515 ms for preflight and 2425 ms for attribution after navigation returned, respectively 3394 and 3489 ms after page observer attachment. The bootstrap observations preceded the reviewed wrapper's CDP throttle application. Both measured targets verified the live Intel UHD Graphics 630 ANGLE D3D11 renderer with CDP ×4 applied. Browser GPU compositing and WebGL were enabled. Chrome 158.0.8127.38 was headless with Playwright 1.65.1, 400×850 and DPR 2. No page errors were reported.

## Immutable windows

All windows requested 2600 ms, with a 300 ms trigger delay. Times are page-clock milliseconds with an independent fresh-page origin. End indexes are exclusive. The terminal sampler callback's measured duration finalizes at callback exit. Later page snapshots, cumulative counters and the wider profile/trace intervals are separate. Interval quantiles use nearest rank.

| Descent | Index range | Start / trigger / view settled / stop | Elapsed ms | Callbacks / distinct | Median / p95 / p99 / max ms |
| --- | --- | --- | ---: | ---: | --- |
| Session 1 | [98,286) | 16883.5 / 17195.8 / 17219.2 / 19515.0 | 2632.9 | 188 / 62 | 17.0 / 66.8 / 734.1 / 734.1 |
| Session 2 | [586,830) | 26226.2 / 26546.5 / 26560.8 / 28847.5 | 2621.9 | 244 / 81 | 33.3 / 50.1 / 216.9 / 216.9 |
| Session 3 | [874,1172) | 32469.2 / 32842.2 / 32869.1 / 35071.4 | 2602.3 | 298 / 99 | 16.7 / 50.1 / 216.8 / 216.8 |
| Fresh | [10,191) | 20632.0 / 20941.3 / 20997.6 / 23272.5 | 2640.9 | 181 / 60 | 16.8 / 116.7 / 633.9 / 633.9 |

Each capture was intact with zero overflow and sufficient samples. Session 2 confidence is bounded callback-only. Sessions 1, 3 and fresh are bounded multi-source. All four acceptance evaluations are not-evaluated. View-settled is the application view flag and does not prove camera completion.

## Attribution

| Descent | Longest gap callback / outside ms | Largest 3D callback ms | Patch steps | CPU samples / trace events |
| --- | ---: | ---: | ---: | ---: |
| Session 1 | 728.4 / 5.7 | 714.1 | 206 | 3749 / 26835 |
| Session 2 | 187.6 / 29.3 | 182.8 | 274 | intentionally unprofiled |
| Session 3 | 192.2 / 24.6 | 181.8 | 340 | 4178 / 32086 |
| Fresh | 620.7 / 13.2 | 590.6 | 218 | 3113 / 27190 |

In every window the longest gap was dominated by the first post-trigger 3D callback group, including the unprofiled middle control. This localizes the largest observed stall to entry-time work within the measured 3D callback. Cold entry was much slower than warm reentry in this run. Profiling, tracing, cache history and progression across the shared session limit causal comparisons.

Window totals for CloseUp.Patch were 8.3/3.6/19.0/20.0 ms and terrainWindow 13.5/1.3/0.7/16.4 ms. Repeated reliefKey work accumulated 111.4/197.8/186.1/149.8 ms over the respective windows. Its contribution within the longest callback was 4.3/2.8/1.0/22.9 ms. Simulation and recurring terrain-key costs therefore warrant separate analysis from the largest entry stall. The 3D callback also includes scene preparation and resource construction. The longest callback showed four structural calls in every sample.

Four programs were linked per window. Window GL program-info-log CPU call time was 290.0/53.3/41.0/40.2 ms. In Session 1 the trace recorded a 102 ms program query and command-buffer wait nested in the 714 ms FunctionCall. Session 3 showed a shorter 13.4 ms program query. Browser-thread trace spans overlap with wrapper totals and cannot be added. bufferData plus bufferSubData CPU durations were 32.1/76.3/58.5/30.7 ms. No timed texture-upload rows were captured. The fresh 590.6 ms 3D callback had 50.8 ms measured GL call time, so the identified program query and uploads cannot account for all cold-entry time. Direct GPU elapsed time and a definitive dominant subcomponent remain unverified.

The hosted runs 46791133296 and 46793793980 recorded 10/12/11/8 and 13/15/15/11 distinct timestamps at stop. The native results were 62/81/99/60. Hosted Linux used AMD EPYC processors and Headless Chrome 159, with renderer acceleration unverified. Native Windows used i5-9500 and verified Intel D3D11 hardware acceleration. The first hosted run's archived interval reports also included late callbacks. Unlike the native longest gaps, the second hosted run's longest gaps included 253–342 ms outside callbacks. These observations describe the tested environments and instrumentation, and establish no production speedup.

## Evidence and reproduction

The raw directory contains the reviewed preflight and attribution JSON, four frame dumps, three profiles and three browser traces. SHA256SUMS.txt lists their checksums. Startup timeline JSONL files, phase configurations, console logs, both provenance manifests and the initial reporter mismatch are adjacent. The launcher runs from this evidence directory using the isolated audit Node ZIP and the reviewed and frozen sibling worktrees. It selects the existing Chrome and performs the offline and browser gates in separate processes. The experiment.log sentinel refuses a repeat. This is a reproduction record for review, and no further execution was authorized or attempted.

Earlier stops remain unchanged. No production change, hosted dispatch, retry, GPU switch or merge occurred. PERF-003 remains unresolved and M1 acceptance remains withheld.
