# COLLAB-001 · PERF-003 controlled experiment 2

[GitHub Actions run 46793793980](https://github.com/JexBrobeck/spore2-snapshot/actions/runs/46793793980), attempt 1, failed the attribution validity check. The four captures were intact and each fell short of 40 distinct animation-frame timestamps. Attribution is exploratory only. M1 acceptance was not evaluated.

## Identity and gates

The dispatched branch was `codex/perf-003-provenance`. The actual tooling checkout and workflow SHA were both `1fb2447be05876b16b6efcc019c0d823f5224bcb`. The workflow blob was `d2c191117ad99161c8a72c9a8241bdb93971f6d8`. The frozen implementation was `2b21e91bb0c05656c61cf00b2b518e388a6a0550`. The archived identity and logs preserve the transferred tool checksums and resolved inputs. CPU ×4 was requested and applied on both the session and fresh targets. The original 2,600 ms sampling window, three session descents and fresh control were used. No extended sample was collected.

The runner was ubuntu-22.04, Linux x64, four AMD EPYC 9V74 vCPUs, Node 22.23.5, Playwright 1.65.1 and Headless Chrome 159.0.8154.6 at 400×850 and DPR 2. WebGL was available. Renderer identity and hardware acceleration were unverified. Run 46791133296 used EPYC 7763 vCPUs on the same hosted runner class. This difference limits cross-run timing comparisons.

| Gate | Result |
| --- | --- |
| Audit self-test | 90/90 |
| Descent attribution self-test | 54/54 |
| CPU throttle self-test | 14/14 |
| Provenance self-test | 10/10 |
| Browser preflight | 1/1, no page errors, no acceptance evaluation |
| Attribution | 51/55 validity guards, four sample sufficiency failures, runner exit 1 |

## Frozen evidence

Browser page-clock times are in milliseconds. The fresh page has its own clock and recorder indexes. Index spans are half-open. Actual elapsed is the sampler return value. The stop field is the earlier instant when membership froze. The trigger delay was configured at 300 ms. View settled means the sampler observed the close-up view flag.

| Descent | Callback indexes | Start → stop | Trigger / view settled | Requested / actual elapsed | Callbacks / distinct | Median / p95 / p99 / max interval |
| --- | --- | --- | --- | --- | --- | --- |
| Session 1 | [35, 75) | 8861.2 → 11488.5 | 9260.4 / 9276.7 | 2600 / 2627.8 | 40 / 13 | 183.3 / 533.3 / 533.3 / 533.3 |
| Session 2 | [108, 154) | 15180.6 → 17851.5 | 15547.6 / 15554.3 | 2600 / 2670.9 | 46 / 15 | 183.2 / 366.7 / 366.7 / 366.7 |
| Session 3 | [187, 233) | 21500.1 → 24260.7 | 21878.0 / 21885.2 | 2600 / 2761.2 | 46 / 15 | 183.3 / 366.7 / 366.7 / 366.7 |
| Fresh | [10, 44) | 8881.0 → 11501.1 | 9344.8 / 9361.9 | 2600 / 2620.7 | 34 / 11 | 233.3 / 583.3 / 583.3 / 583.3 |

Interval statistics are exploratory nearest-rank quantiles over distinct timestamps. The raw files match the declared member counts, distinct counts and first/last indexes. The terminal sampler callback is included at stop and its duration finalizes when the callback exits. Its reported duration was 1.3, 0.0, 0.6 and 1.4 ms. Zero is the recorded precision. There was zero recorder overflow and no reported page errors. Cumulative session counters, later patch snapshots and profiler and trace spans have separate scopes from the bounded callback files.

| Descent | CPU samples / trace events | Longest gap callback work / outside callbacks (ms) | Original run stop callbacks / distinct |
| --- | --- | --- | --- |
| Session 1 | 6990 / 9340 | 256.8 / 276.5 | 32 / 10 |
| Session 2 | Unprofiled control | 113.3 / 253.4 | 37 / 12 |
| Session 3 | 5463 / 8543 | 112.0 / 254.7 | 34 / 11 |
| Fresh | 6059 / 22427 | 241.0 / 342.3 | 25 / 8 |

The new run preserves modestly more distinct timestamps in each corresponding window. Both runs fell short of 40 distinct timestamps in every window. The original archived reports had 40/39/43/35 callbacks after shutdown and contained late callbacks. Compare original sampler-stop counts with the frozen new counts. The archived maximum intervals from run 46791133296 included late records, limiting direct comparison with the frozen maxima above.

## Attribution limits

All longest gaps contain 253–342 ms outside recorded callbacks, including the unprofiled middle descent. That makes profiling alone an insufficient explanation for the scheduling gaps. Chromium traces include program queries and command-buffer waits around the longest FunctionCall spans in Session 3 and fresh. Profiles also show close-up stepping and terrain-key work, with 85–90% in the unresolved program bucket. Session scratch calibration estimated 1.175 µs per wrapped call over 40,000 calls. It did not isolate total instrumentation, trace or CPU profiler overhead. These observations do not establish a dominant cause, direct GPU elapsed time, or the cause of the gaps outside callbacks.

## Preservation

Hosted artifact 15563390645 matched the downloaded 994,254-byte ZIP. SHA-256 is `fa12f802f14466be6722724d4f6b0ad45a06f7de44a045b39efdef0ecd6fb97e`. The original ZIP contains 19 files, including attribution and preflight results, four bounded frame dumps, three CPU profiles, three timeline traces, and seven logs or metadata files. GitHub run, job and artifact API records accompany it. The first experiment's original ZIP remains preserved separately.

One dispatch was made. No rerun, extension, production change or merge was performed. PERF-003 remains unresolved and M1 acceptance remains withheld.
