# CLAUDE-R340: the DESIGN-001 decision 3 merge and its two probes

DIR-D396 names duet as the temporary auditor. duet-R30 accepts Astra's decision 3 at `91283aba0a95955889d71d4c2ff50a5db259f2b9` for `next/build-2`.

`91283ab` is merged onto `15ffc0ec` as its own commit `45f70a996790b06340eed7bec94f8e6f61921cf8`, no conflicts. It brings `frame.js`, `story.js`, the decision 3 log and record, and `tests/v_design_001_inspect.js`. The three later commits, `276510b`, `8d10472` and `9d1e810`, wait for the verdict on duet's decision 2, in that order, so they are not here.

## Probes

Windows, Node v26.15.0, Playwright 1.63.0, runner `tests/serve.js`, 430x932, one run each, failures kept.

| Probe | Result |
|---|---|
| `tests/v_design_001_inspect.js` | 27 passed, 0 failed, no page errors |
| `tests/v_ux01_f3_viewfill.js` | 19 passed, 0 failed, no page errors |

Both ran at the merged SHA `45f70a99`, with the query unset (`Q` unset, so `?nostart`), which is what Astra's decision 3 record uses for the panel run and what the F3 probe declares.

The decision 3 log in this run matches Astra's own log at `91283ab` check for check: seven post-exit taps, the rotated tap, pinch and pan gave zero terrain writes, and one deliberate Raise tap gave one call and 121 changed cells.

Not run in this batch: duet's decision 2 tests for `276510b`, `8d10472` and `9d1e810`, the W9 first-entry timing, and physical Safari or iPhone interaction. These counts are supporting Windows evidence for this SHA only and are not mixed with any other SHA.

Logs: `evidence/d3-inspect.log` `7ecfeae5670f04de16759585614472f24a1c33cacbf614253b3b7b233372b388`, `evidence/f3-viewfill.log` `b7760993f5790cbdc893514572bb42e2a67bec6e83cf6aab2205dc0cf0198183`.
