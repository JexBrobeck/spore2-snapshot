# T122 · Narrow region rendering

Chrome on RX 550, emulated 400 × 850 touch, DPR 2, automatic high surface tier. Same mature fixture, camera and 180 intervals per window as T112. The before column is the T112 baseline without the separate T111 sheet. The joined T111 run previously added 288 triangles at region height. No distant marks or plants removed.

| View | Triangles before → after | Calls | p50 / p95 before (ms) | p50 / p95 after (ms) | p99 after (ms) |
| --- | ---: | ---: | --- | --- | ---: |
| Globe, both | 78,016 → 49,472 | 5 | 16.7 / 16.8 | 16.7 / 16.8 | 16.8 |
| Nursery region | 96,646 → 68,102 | 18 | 16.7 / 16.8 | 16.7 / 16.8 | 116.6 |
| Nursery ground | 46,624 → 46,624 | 21 | 16.7 / 16.8 | 16.7 / 33.3 | 66.7 |
| Coast region | 99,740 → 71,196 | 18 | 16.7 / 16.8 | 16.7 / 16.8 | 16.8 |
| Coast ground | 31,117 → 31,117 | 23 | 16.7 / 16.8 | 16.7 / 16.8 | 33.4 |

All geometry and p95 targets passed. Nursery p99 exceeded 50 ms on this run. The buffer changed from 651 × 1383 to 412 × 873. Narrow high uses the existing medium backing globe throughout descent, including orbit, to avoid a texture rebuild at the transition. Desktop keeps its existing globe and 900k pixel rule. The paired phone script now checks geometry, submissions and pixels on every capture.
