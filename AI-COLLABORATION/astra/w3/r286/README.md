# R286 | INCONCLUSIVE

One approved attempt on clean fe8328862674e8fcb73017ec78cdaa49d396feb3 with host record 30aa772444a92bff7135f826ac23643f74790b4d. The visible preflight passed on Chromium 159.0.8154.6, ANGLE Intel UHD 630 D3D11. Both saved pages report the same renderer. No run was retried. The four raw JSON files are unchanged. Run node audit.cjs here to recompute their SHA-256 digests and verify the partial evidence offline.

A8 original and probe-disabled arms match at all 780 ordinals, final 7ea61a675acbb5e4, 3120 steps and one feedback each. Browser.js line 162 passed (gl,rows) to a function expecting (gl,arm,rows). On A8 arm 3 the missing third argument caused line 19 to fail while sizing event storage, before the frame loop. Imports and synthetic report tests did not exercise this call. A8 arms 4–5 and all A16 pages never started. The ten-page gate failed. No timed cells or report exist.

| Requested contrast | Disposition |
|---|---|
| Simulation, feedback, preparation, pose fill, flora, render, GL upload and draw | No timed rows for either count |
| Pose, descriptor, matrix, record and planted wait | No instrumented replay or timed observations |
| GPU queries, bytes, calls, triangles | No trace |
| Overhead 2−1, 3−2, 4−3 and planted 5−4 | No paired blocks |
| A16−A8 p95 by lane | Unavailable |
| Compositor and presentation | Outside harness coverage |

No zero-cost inference or end-to-end attribution. For a new review, pass instruments(gl,arm,rows), exercise probe construction for arms 3–5 in a non-collecting smoke test, regenerate the manifest and host digest and seek fresh admission. This evidence commit leaves the frozen method intact.
