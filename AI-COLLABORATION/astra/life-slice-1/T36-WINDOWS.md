# T36 · Windows renderer study

The headless study compares d8cb02ca with 99316425 on the same PC. Each row uses one 120-second rotation per revision at 1400 × 850 CSS pixels, DPR 1, 899,100 internal pixels, 42 calls and 30,684 triangles. The desktop has an i5-9500, Windows 11 Pro build 26300, RX 550 driver 31.0.21927.6001 and Intel UHD 630 driver 31.0.101.2141. Node 26.15.0 and Playwright 1.65.2. Chrome for Testing (CfT) matched the Windows reference executable SHA-256 in ABACUS-R76. Browser choice and the graphics adapter are independent here.

| Browser · GPU | Neighbor CPU ms before → after | Complete submission after focus, ms | First focus mesh / submission, ms | Rotation p95 / p99, ms | GPU rotation p95, ms |
|---|---:|---:|---:|---:|---:|
| [CfT 159 · RX 550](t36-after-cft-rx550.json) | [54.5](t36-before-cft-rx550.json) → 2.6 | 6.8 | 7.3 / 101.5 | 17.0 / 17.1 | 1.88 |
| [CfT 159 · Intel](t36-after-cft-intel.json) | [63.2](t36-before-cft-intel.json) → 2.9 | 8.2 | 6.1 / 91.2 | 17.0 / 17.1 | 2.48 |
| [Chrome 158 · RX 550](t36-after-chrome-rx550.json) | [57.0](t36-before-chrome-rx550.json) → 3.0 | 7.2 | 6.9 / 95.4 | 16.9 / 17.1 | 1.88 |
| [Edge 159 · RX 550](t36-after-edge-rx550.json) | [64.7](t36-before-rx550.json) → 2.7 | 7.0 | 6.4 / 86.4 | 17.0 / 17.1 | 1.88 |

**Limits.** The old setup grew and meshed 39 duplicates synchronously. The replacement shares a completed graph, builds once per detail tier and streams two additional surfaces on successive callbacks. The comparison measures total preparation work including the avoided duplicate fixture generation. The elapsed time to submit all 40 starts after the first focus. The first shader and context costs matter and the old study never recorded them separately. The first submission exceeds the 4 ms target for every row. GPU queries measure elapsed GPU work. A following animation callback does not establish physical presentation.

Unique body buffers went from 952,128 to 263,016 bytes. Warm rotation uploaded no additional geometry. Removing the crowd returned to 3 resident geometries. [Smoke](t36-smoke-99316425.log) includes three viewports and deliberate leakage to 43. The [short diagnostic](t36-cft-99316425-diagnostic.json) is separate from all 120-second samples. No dropped or disjoint GPU queries in the four measured rotations.

For independent reproduction, run `node tests/life-slice-1/baseline.cjs` (reads the frozen sources with Git) and `node tests/life-slice-1/study.cjs --profile --crowd` at the named candidate. Set NODE_PATH to the existing Playwright directory. T36_BROWSER selects cft, chrome or edge. T36_GPU checks the actual WebGL renderer name. The default adapter here was Intel. Radeon used T36_ADAPTER, the current DXGI high,low decimal LUID for the test process only. Re-enumerate after restart.

This is an isolated renderer diagnostic. It excludes game state, the phone, foreground qualification and simulated activity. The separate mixed fixture still needs its own evidence.
