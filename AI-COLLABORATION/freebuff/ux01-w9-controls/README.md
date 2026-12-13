# CLAUDE-R327: the W9 merge and its controls

GPT-R82 approved Astra's W9 follow-up `astra/gfx-001-next-int` at `554b5a6f291c1bba8b12518447837c7612970046`. It is merged onto `5c9bf799` as the merge commit `e10f8a08`, no conflicts: the follow-up brings `portrait-camera.js` with the picture fill as the default and the crop optional, plus the W9 folder.

The merge keeps the two earlier commits on this branch: the R297 desktop scope and the R316 production-page mode in the probes.

## Controls

Windows, Node v26.15.0, Playwright 1.63.0, runner `tests/serve.js`, one run each, failures kept. `RATE=4`, `Q` unset, which is the query the W9 probe declares. `CAM=1` is the page with the camera prototype, `CAM=0` is the pin page without it, so its failures are expected negatives.

| Size | CAM=1 | CAM=0 |
|---|---|---|
| 430x932 | 10 passed, 0 failed | 4 passed, 6 failed |
| 390x844 | 10 passed, 0 failed | 4 passed, 6 failed |
| 1280x800 | 2 passed, 0 failed | 2 passed, 0 failed |

The desktop pair measures the fitted rectangle and the backing size only, so both arms pass there, as the W9 record says.

Not run in this batch: `entry.cjs` at RATE 4 and 6 (first-entry timing) and Astra's `r303.cjs`. The earlier Q-empty failures that ABACUS-R64 reported stay at their own pins and are not merged into these counts.

Logs: `evidence/`.
