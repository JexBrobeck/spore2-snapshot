# COLLAB-001 · PERF-003 native environment qualification

Native Windows is a viable candidate for a reviewed attribution experiment. It provides hardware-backed rendering and sufficient cadence in the sampled stable workloads. Whether an instrumented descent meets the 40-distinct-timestamp minimum remains unverified.

## Environment and preflight

- Intel Core i5-9500 at 3.00 GHz, six logical processors, two 8 GiB DIMMs, 16 GiB installed. Windows 11 Pro 10.0.26300, build 26300.
- Intel UHD Graphics 630 driver 31.0.101.2141 and Radeon RX550/550 Series driver 31.0.21924.61. Windows reported 1920×1080 at 59 Hz. The headless browser's roughly 16.7 ms steady callback cadence does not measure physical presentation.
- Node 24.22.3, npm 11.19.1, Playwright 1.65.1 from the existing isolated audit installation. Playwright's cache Chromium executable was absent. The actual browser was installed Google Chrome 158.0.8127.38, headless, with default Playwright launch arguments and no custom GPU flags.
- The game WebGL context reported Google Inc. (Intel) and ANGLE Intel UHD Graphics 630 Direct3D11. Browser CDP GPU status independently reported the Intel D3D11 renderer and driver, enabled GPU compositing, rasterization and WebGL. These jointly establish hardware acceleration for the tested context. The Radeon adapter was present but was not the renderer selected for this context.
- Reviewed tooling 1fb2447be05876b16b6efcc019c0d823f5224bcb. Frozen implementation 2b21e91bb0c05656c61cf00b2b518e388a6a0550. Separate worktrees, with the reviewed audit-tool directory overlaid under AI-COLLABORATION only. Local source and transferred JS SHA-256 checksums matched. The frozen production guard passed and the worktree had no production differences. Windows checkout line endings can produce byte hashes different from hosted LF copies. The native wrapper leaves hosted provenance unchanged. The preflight's historical toolingHead comes from the frozen history and does not identify the overlaid tooling. Use provenance.txt for the audited source identity and transfer hashes.
- Offline self-tests 90/90, 54/54, 14/14, 10/10. Browser preflight 1/1, exit 0, no page errors, CPU ×4 acknowledged. It evaluated no performance criteria.

## Reproduction

Use the existing Node ZIP runtime under C:/Users/Brendan/AppData/Local/spore2-audit-deps/runtime/node-v24.22.3-win-x64 and NODE_PATH pointing to the sibling audit packages/node_modules directory. In the frozen worktree, set CHROME_PATH to the installed chrome.exe, W=400, H=850, and leave CPU, RAF, CHROME_ARGS and Q unset. The existing runner defaults to DPR 2, mobile emulation and ?nostart. Run the four JavaScript self-tests under AI-COLLABORATION/reference/audit-tools with Node. For preflight set AUDIT_TARGET=preflight and AUDIT_CPU=4 and run node tests/serve.js AI-COLLABORATION/reference/audit-tools/cpu-throttle-run.js. For qualification, set NATIVE_QUALIFICATION_RESULT to an output JSON path and pass the archived native-qualification.js as the runner's test argument. Set NATIVE_IDLE_ONLY=1 for the separate matched idle control. These diagnostics do not run the descent attribution experiment.

## One-window diagnostics

Each window requested 2,600 ms, with an 850 ms settle after applying CDP ×1 or ×4. The sampler scheduled one native rAF callback per delivery, without wrapping the game's callbacks or running profilers or traces. The table describes sampler callback counts, distinct timestamps and intervals between those timestamps. The raw JSON records all timestamps, interval values and applied rates. The initial game was playing on the surface view. The paused globe drew 29,120 triangles in four calls. The paused CloseUp used settled.s2w.txt, tile (7,32), and drew 55,656 triangles in 22 calls. CloseUp playback began with 22 agents. Paused tests used the same loaded world. The two playing samples ran serially without resetting the world between rates, so the rate comparison includes progression in game state.

| Workload | CPU | Actual ms | Callbacks / distinct | p95 / p99 / max ms |
| --- | ---: | ---: | ---: | ---: |
| Idle, matched viewport and no live game tab | 1 | 2609.1 | 158 / 158 | 16.9 / 16.9 / 21.2 |
| Idle, matched viewport and no live game tab | 4 | 2608.1 | 158 / 158 | 16.8 / 16.9 / 16.9 |
| Initial game | 1 | 2603.2 | 153 / 153 | 16.9 / 33.4 / 50.0 |
| Initial game | 4 | 2652.9 | 101 / 101 | 66.6 / 100.1 / 200.1 |
| Paused 3D globe | 1 | 2612.7 | 155 / 155 | 16.8 / 33.3 / 33.3 |
| Paused 3D globe | 4 | 2606.8 | 127 / 127 | 50.0 / 66.8 / 83.5 |
| Paused 3D CloseUp | 1 | 2610.4 | 153 / 153 | 16.9 / 33.4 / 33.4 |
| Paused 3D CloseUp | 4 | 2604.1 | 120 / 120 | 50.0 / 50.1 / 100.1 |
| Playing 3D CloseUp | 1 | 2607.5 | 152 / 152 | 17.1 / 33.3 / 33.3 |
| Playing 3D CloseUp | 4 | 2605.2 | 68 / 68 | 133.4 / 200.2 / 200.2 |

All table rows used a visible 400×850 CSS viewport and DPR 2 in headless Chrome. The first idle samples are preserved in qualification.json but excluded from the comparison because Chrome used a default mobile layout viewport of 980×2083 and the game tab remained open. The matched run navigated the sole page to about:blank with a mobile viewport declaration. Both runs exited 0 without page errors. These are short single observations. No physical mobile or desktop presentation timing was measured.

## Hosted comparison and limits

Original run 46791133296 preserved 10, 12, 11 and 8 distinct timestamps at sampler stop. Run 46793793980 froze membership and preserved 13, 15, 15 and 11. All were below 40. Large unexplained scheduling gaps persisted even in the unprofiled middle control. The traces suggested command-buffer and program-query waits but did not establish the dominant cause or measure GPU elapsed time. A third identical hosted configuration has no evidence-based reason to supply adequate samples. Both ZIPs remain unchanged. Their SHA-256 values are 1206b21bc2ce6a7f2b3ceb80639a53e3b1f2bcad405f7faa870b586b3c015270 and fa12f802f14466be6722724d4f6b0ad45a06f7de44a045b39efdef0ecd6fb97e.

## Workload isolation for review

| Comparison | Evidence to collect |
| --- | --- |
| Blank page and initial game at matched DPR and CPU rate | Scheduling intervals, visibility and main-thread task timeline |
| Same fixture paused and playing, reloaded before each rate | Same initial patch identity, simulation step counts and CPU samples |
| Same tile cold entry and warm revisit | Separate spans for CloseUp.Patch, terrain window and terrain key evaluation, geometry creation and resource counts |
| Warm and cold canvas pipeline | GL program compile/link/query calls, buffer and texture upload calls and CPU wall time |
| Render submission and command-buffer waits | Trace thread and process IDs, CPU API durations and overlapping command waits. Use direct GPU timings only if supported and recorded |
| Minimal sampler, wrappers only, profile and trace | Compare matched repeat windows and retain all intervals. Attribute only differences that survive repetitions |

Use reversible audit-only measurements. Keep instrumentation modes separate and avoid concurrent intensive workloads. Time outside recorded callbacks stays unattributed unless a trace supports a specific explanation.

## Proposed next full attribution experiment

After review, use the same native Windows host and Intel D3D11 configuration, headless Chrome 158.0.8127.38, Playwright 1.65.1, 400×850 at DPR 2, no custom Chrome flags or emulated rAF, tooling pinned to 1fb2447be05876b16b6efcc019c0d823f5224bcb and frozen implementation 2b21e91bb0c05656c61cf00b2b518e388a6a0550. Reverify identities and per-file transfer hashes, browser renderer, fixture tile and achieved CDP ×4 on both targets before sampling. Use three session descents and a fresh control, 300 ms trigger delay, 2,600 ms window, 40 distinct timestamps minimum and profiling plus traces for the first and last session descent and fresh control. Keep the middle control unprofiled. Keep the existing stop rule, preserve every gap and collect no extended diagnostic window in that experiment. Record actual elapsed durations and fixture state, with no automatic retry. The native and hosted results describe different runtimes and hardware. A valid native attribution sample would not establish M1 acceptance.

No hosted or full native attribution experiment was started. No production files, thresholds, reference hashes or browser preferences changed.
