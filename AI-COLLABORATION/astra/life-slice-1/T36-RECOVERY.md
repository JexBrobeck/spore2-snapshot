# T36 · UI launch and recovery plan

At 22927e7e the renderer and offline file are unchanged from 3ad5b875. Use the saved export with SHA-256 e91210a8ccec6afa86ba99d9497fbeb3c8acd9ab8f183293af3d76358b60ff61 as control. Compare a new export after reducing main-thread startup work. Use Chrome for Testing 159 on the RX 550 on the same Windows host as [the mixed study](T36-MIXED.md). Use the full application in a fresh headless process and temporary profile, the default worker, 1400 × 850, DPR 1, reduced motion. Keep the adapter override local to the browser. Do not reuse an existing profile or launch a debugging port.

- Run three paired launches of the control and candidate in AB, BA, AB order. A is the control. Start at navigation. Record observed first and complete frame messages, long tasks on the page thread, worker setup, first build, compilation and submission. These include file loading time but exclude Chrome process startup. They do not establish physical presentation. Report each launch, plus medians. Treat context setup separately.
- Run the candidate through 20 desktop to compact to desktop cycles, observing the selected resident outside the first 16, age, fibre removal, site, mass, tissues and marker each time. Require real visibility, freeze and resume events. Check induced WebGL loss and restoration independently through WEBGL_lose_context. Repeat on the inline backend. Compare SHA-256 of a 600 × 604 PNG containing the central subject and marker before and after visits, resume and restoration. Require identical hashes. Also require a successful growth step after recovery.
- Record sums of private and working-set bytes for this browser's processes before and after the visits. Sampling is separate from the timing series. Working sets may double-count shared pages. Check retention with the renderer's own counters. No operating system memory budget is inferred from these snapshots.
- The original Playwright test received no lifecycle events. In an exploratory test with Chrome's own minimized window, a strict full-window hash changed on re-entry. A pixel scan isolated 23,444 differences in the upper right controls, largest summed RGB difference 6. The driver recovery check also saw differences at the bottom controls. This motivates the fixed rectangle and the independent UI checks. Keep the original diagnostic.

Use `node tests/life-slice-1/recovery.cjs FILE.html startup worker`, then `recover worker` and `recover inline` in place of the last two arguments. The test uses the Windows environment in [T36-WINDOWS](T36-WINDOWS.md). Hardware Safari, physical presentation, live play and thermals still require separate qualification.

## UI interaction series

Use the candidate HTML on the same host, hardware and Chrome executable. Enable normal motion and keep 40 residents, the default 1400 × 850 viewport and the selected specimen. Launch three independent processes. For each, run `node tests/life-slice-1/interaction.cjs FILE.html 120 2` once. In each 120-second route a pressed pointer sweeps back and forth over the canvas at approximately 0.7 radians per second, reversing after 600 CSS pixels. Send slider input through the real UI every 260 ms, stepping from 32 to 0 and back. Leave 100 ms at the end for the final growth change. Record every trial and fail if any slider change lacks an acknowledged update.

Use browser timestamps for the page animation callback through worker posting, synchronous posting alone, worker build and pose, worker draw submission, round trip and consecutive acknowledgments. The test observes the same file used by the player via a temporary page listener and a timestamp wrapper around requestAnimationFrame and Worker.postMessage. Include edits separately. Compare frame spacing at p95 and p99 to 35 and 50 ms. Use the proposed 4 ms p95 targets for the individual page callback, worker build and submission. Browser callbacks cannot establish physical presentation. The isolated GPU query results at b44651dc remain separate. No synthetic time acceleration or simulation steps.

## Windows results · 14 December 2026

The old and new files use the same growth interpreter and 3D shapes. [43f376ab](https://github.com/JexBrobeck/spore2-snapshot/commit/43f376abad6796ec8386c88cb2f089a0610fc150) loads Three.js on the page thread only for the fallback, reuses completed graphs on resize and writes the tissue count while the graphics context starts. The export now embeds escaped JavaScript source directly. Size fell from 992,094 to 771,370 bytes. The candidate SHA-256 is `157c11ed2986a30d55de792157883fb30b7d727f0ca4d52df36fc58a26f55a15`.

### Paired startup

A is the original. B is the new file. Times are milliseconds. Reading is the first DOM update of the mass and site count. Subject and group are the first and complete frame messages observed on the page after navigation. Context is a duration in the worker and overlaps the page. Long tasks are recorded on the page only.

| Run | Reading | Subject | Group | Context | Long tasks |
|---|---:|---:|---:|---:|---:|
| [a1](windows-43f376ab/43f376ab-startup-a1.json) | 947.6 | 1113.5 | 1234.3 | 588.0 | 127 |
| [b1](windows-43f376ab/43f376ab-startup-b1.json) | 383.0 | 1152.5 | 1271.2 | 788.9 | none |
| [b2](windows-43f376ab/43f376ab-startup-b2.json) | 169.0 | 1019.1 | 1132.8 | 655.2 | none |
| [a2](windows-43f376ab/43f376ab-startup-a2.json) | 1138.9 | 1318.2 | 1424.6 | 663.2 | 114 |
| [a3](windows-43f376ab/43f376ab-startup-a3.json) | 969.1 | 1140.2 | 1255.8 | 634.3 | 112 |
| [b3](windows-43f376ab/43f376ab-startup-b3.json) | 404.4 | 1238.3 | 1355.7 | 749.0 | none |

The median first reading moved from 969.1 to 383.0 ms. Median time to the whole group was 1255.8 and 1271.2 ms. The worker reported median context setup times of 634.3 and 749.0 ms. The new file gave earlier feedback. There is no evidence of a faster full-scene launch here. Three pairs cannot separate driver variation from startup cost.

### Selection, recovery and process pressure

Both paths preserved specimen 25, growth step 31, fibre removal, 23 sites, 457 mass units, the inspected root and its six tissue values. Each path reproduced its own reference image exactly after 20 re-entries, an observed freeze and resume, and a forced loss and restoration of WebGL. The hashes are compared within each backend only. Each replay reached step 32.

Private bytes summed across Chrome processes, in MiB. Initial sampling found 11 processes. The visit samples found 12. Each capture includes the full process counts and working sets.

| Path | Initial | Visit 5 | Visit 10 | Visit 15 | Visit 20 | After recovery and replay |
|---|---:|---:|---:|---:|---:|---:|
| [worker](windows-43f376ab/43f376ab-recover-worker.json) | 460.7 | 655.2 | 657.8 | 684.8 | 700.1 | 606.3 |
| [inline](windows-43f376ab/43f376ab-recover-inline.json) | 434.7 | 631.5 | 618.8 | 649.0 | 665.2 | 625.6 |

Private memory rose during the series and fell after recovery. These process-wide samples establish neither a browser memory plateau nor a leak. The [instrumented 20-visit series](windows-43f376ab/43f376ab-field-cycles.json) tracked zero buffers, geometries and textures after every release.

### Real UI controls under repeated input

Across 42,957 replies and 2,772 slider inputs the route had 42 reply intervals above 33.33 ms. The longest gap was 451.7 ms. All six routes met the specified percentile checks.

The last column gives p95 times for edited frames in order of main callback through posting, post alone, worker build and pose, draw submission, and round trip. Times are milliseconds. Posting is included in the callback. Input dispatch before the callback and physical display are outside the measurement.

| Route | Replies | Gap p50 / p95 / p99 / max | Late | Edits p95 |
|---|---:|---:|---:|---:|
| [a first](windows-43f376ab/43f376ab-route-a.json) | 7,174 | 16.7 / 17.5 / 18.3 / 327.2 | 1 | 1.1 / 0.2 / 1.1 / 0.6 / 2.0 |
| [a warm](windows-43f376ab/43f376ab-route-a.json) | 7,173 | 16.7 / 17.9 / 19.4 / 151.3 | 6 | 1.0 / 0.1 / 0.9 / 0.6 / 2.0 |
| [b first](windows-43f376ab/43f376ab-route-b.json) | 7,178 | 16.7 / 17.7 / 19.0 / 167.7 | 2 | 1.3 / 0.2 / 1.2 / 0.9 / 2.7 |
| [b warm](windows-43f376ab/43f376ab-route-b.json) | 7,182 | 16.7 / 17.8 / 20.3 / 66.1 | 5 | 0.9 / 0.1 / 0.9 / 0.7 / 2.1 |
| [c first](windows-43f376ab/43f376ab-route-c.json) | 7,163 | 16.7 / 17.6 / 18.7 / 451.7 | 2 | 1.1 / 0.1 / 1.1 / 0.7 / 2.1 |
| [c warm](windows-43f376ab/43f376ab-route-c.json) | 7,087 | 16.7 / 26.8 / 33.0 / 34.1 | 26 | 1.0 / 0.2 / 1.0 / 0.7 / 2.0 |

The [worker](windows-43f376ab/43f376ab-field-smoke.json) and [inline](windows-43f376ab/43f376ab-field-inline.json) tests passed at four viewport sizes each. The [standalone check](windows-43f376ab/43f376ab-portable.json) leaves adapter selection to Chrome. The [Node controls](windows-43f376ab/43f376ab-node.log) include 112 matching assay boundaries and both fault controls. Run `node AI-COLLABORATION/astra/life-slice-1/windows-43f376ab/verify-interaction.cjs` from the root to audit the files.

The results describe an interactive isolated scene. They exclude simulation throughput, foreground presentation, real phone testing and town scenes. Keep the long gaps and cold setup costs separate from the warm percentile results.
