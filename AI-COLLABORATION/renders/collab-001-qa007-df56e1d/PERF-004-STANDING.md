# PERF-004 standing baseline

M4 execution SHA `188a49640f0fa012e392afed986a2ebaeac051ec`. M5 execution SHA `42d97dcea0b6a80dc76750d399adbbc8a6b7bcc4`, a QA descendant of production delivery `965bcaf81f0713acadce40ea2425b73f48b77764`. The standing probe and the runner are the only execution aids. The same settled fixture and land tile 4615 with six lineages were used. Both runner invocations exited 0.

Windows Intel Core i5-9500, Headless Chrome 158, 1400×850, DPR 2, D3D11 requested, no CPU throttle requested. Active canvas dimensions were 1218×739. GPU identity was not queried by the standing probe. Each scene warmed for 2.5 s and had three successive 5 s browser animation-frame samples, 299–300 intervals each. The simulation was paused.

| Scene | M4 p99 range (ms) | M5 p99 range (ms) | M4 worst (ms) | M5 worst (ms) |
| --- | ---: | ---: | ---: | ---: |
| Idle, 3D off | 16.9–17.0 | 16.9–17.0 | 25.4 | 23.5 |
| Globe | 16.9–17.2 | 16.9–18.2 | 28.3 | 24.1 |
| System | 16.9–24.3 | 16.9–17.0 | 33.3 | 27.7 |
| Surface | 16.9–17.0 | 16.9–17.1 | 33.3 | 33.4 |

All medians were 16.7 ms to one decimal. All p95 values were 16.8 ms except M4 system trial 1 at 24.3 ms. The roughly 5 FPS cloud sample did not reproduce in this paused Windows comparison. These intervals are browser RAF cadence, matching the source of the project's built-in bench, and do not measure GPU execution time or physical display presentation. The result does not establish M4/M5 equivalence or supersede the active M1 standing and descent failures.

Preserved files: `perf004-m4.log`, `perf004-m5.log` and `perf004-standing.js`. Dynamic navigation, texture refresh/generation/upload, GPU identity and observation measurements remain outstanding.
