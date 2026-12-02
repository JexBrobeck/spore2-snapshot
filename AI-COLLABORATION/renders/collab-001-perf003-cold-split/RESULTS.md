# PERF-003 cold-entry split · authorized execution results

Published adapter 51a68c94fdf42254942ba1d62bb0fa9871de39d2. Experimental worktree frozen implementation 2b21e91bb0c05656c61cf00b2b518e388a6a0550. Reviewed tooling 1fb2447be05876b16b6efcc019c0d823f5224bcb, 22 transferred files byte-verified by the launcher. Candidate f8f443652e3b893576cba68ce5b07a4062549b4f preserved. The earlier platform rejection checkpoint remains intact. The Director expressly authorized one fresh attempt, and automatic approval review allowed it. Executed once, six contexts, 6/6 checks, exit 0, no page errors.

Native Intel UHD Graphics 630 D3D11, Chrome 158.0.8127.38 headless, Playwright 1.65.1, 400×850 DPR 2, CDP ×4 confirmed. Each context used the same frozen fixture hash, default scene tier, and tile. Order was control/split, split/control, control/split. No extra render or shader prewarm was requested before the observed CloseUp. The regular globe was already active in both arms.

| Pair | Prep control / split ms | Normal render call control / split ms | Longest rAF interval control / split ms | Trigger to submission complete control / split ms |
| --- | --- | --- | --- | --- |
| 1 | 244.7 / 153.4 | 290.9 / 142.3 | 567.2 / 150.2 | 619.4 / 317.0 |
| 2 | 235.2 / 285.7 | 159.4 / 200.8 | 400.3 / 300.3 | 440.8 / 555.2 |
| 3 | 479.5 / 347.4 | 259.4 / 185.3 | 750.8 / 350.4 | 825.2 / 619.5 |
| Median | 244.7 / 285.7 | 259.4 / 185.3 | 567.2 / 300.3 | 619.4 / 555.2 |

Prep is measured from first 3D callback entry to the submit hook. The deferred whole preparation callbacks were 153.4, 288.9 and 347.4 ms. The split moved the render to a separate callback and prevented another update from overtaking it. Queue-to-submit delay was 5.5, 15.1 and 16.9 ms. The render span is the renderer call bracket inside the deferred callback. Trigger-to-submit is a CPU-side completion proxy, with physical display timing and GPU elapsed time unmeasured. rAF intervals and the two callback spans are separate, and the instrumented experiment is unsuitable as a formal M1 timing run.

The split shortened the longest interruption in all pairs, but the second pair took 114.4 ms longer to reach normal submission completion. Both construction and the first render remained material. The results support testing bounded CPU preparation for peak interruption. They leave a separate first-submit cost and do not establish a consistent improvement in total perceived latency. No production optimization is proposed as automatically approved.

All six geometry signatures matched, including actual attributes, indices and instance data. All recorded simulation fingerprints matched 75c9a1ecc7bef735. Each of the three fixed-camera images matched the paired RGBA pixel buffer exactly at 651×1383. The network log identifies each generic resource error as the stylesheet intentionally blocked by the browser harness.

Raw result.json, screenshots, summary.jsonl, decoded pixel comparison, checked hashes and logs are adjacent. To reproduce only after new authorization, use the published adapter's run.ps1 in a fresh evidence directory under the same sibling-worktree layout. It refuses to overwrite the result. No retry, production edit, merge or acceptance.
