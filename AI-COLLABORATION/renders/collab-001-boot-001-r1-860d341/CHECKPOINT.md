# BOOT-001-R1 independent verification checkpoint

## Startup gate

All six independent fresh-browser launches passed the expected 17 assertions, returned process exit 0, and reported `page errors: none`.

| Profile | Launch | Readiness | Initial state | Final frame | Result |
|---|---:|---:|---|---:|---|
| Desktop 1400×850 | 1 | 1560 ms | Already ready; frame 2 | 3 | 17/17 pass |
| Desktop 1400×850 | 2 | 1657 ms | Bootstrap incomplete | 1 | 17/17 pass |
| Desktop 1400×850 | 3 | 1599 ms | Bootstrap incomplete | 3 | 17/17 pass |
| Phone emulation 400×850 | 1 | 1648 ms | Bootstrap incomplete | 2 | 17/17 pass |
| Phone emulation 400×850 | 2 | 2286 ms | Bootstrap incomplete | 2 | 17/17 pass |
| Phone emulation 400×850 | 3 | 1615 ms | Bootstrap incomplete | 1 | 17/17 pass |

The 2286 ms observation is not classified as a performance failure. All launches remained well inside the 30-second observation ceiling.

Every successful final readiness state established:

- `Saves` and `Saves.esc` available.
- `__sys()` readable with an initialized frame counter.
- `frame` and `aTick` initialized as numbers.
- Animation loop installed.
- Splash cleared.
- Start-screen overlay, API, and `#newgame` initialized.
- Playback active.
- Actual frame progression after readiness.
- Start screen opened through its interface.
- Rendered card heading exactly `NEW GAME`.
- Overlay visible while open and hidden after `close()`.
- No page errors during readiness or the observation window.

## Conditional 3D smoke gates

Both viewports passed 26/26 with exit 0 and no page errors. The existing gate independently confirmed:

- Fixture loading through the import path.
- Globe selection, 3D activation, and triangle rendering.
- Close-up mounting on authentic living terrain.
- Rendered-frame matrix and part fidelity with zero failures.
- No unsupported or mis-aliased geometry.
- Frame freshness and stale-token rejection.
- Stable world state during surface animation.
- 2D climb-out restoration.
- No geometry accumulation across two entry/exit cycles.
- Authentic barren-world terrain without invented organisms.

## Commands

Process-local environment used the existing audit installation:

- Node: `C:\Users\Brendan\AppData\Local\spore2-audit-deps\runtime\node-v24.22.3-win-x64\node.exe`
- `NODE_PATH=C:\Users\Brendan\AppData\Local\spore2-audit-deps\packages\node_modules`
- `PLAYWRIGHT_BROWSERS_PATH=C:\Users\Brendan\AppData\Local\spore2-audit-deps\browsers`
- `CHROME_PATH=C:\Program Files\Google\Chrome\Application\chrome.exe`

Executed serially:

- `W=1400 H=850 node tests\serve.js tests\v_boot_order.js` — three fresh launches.
- `W=400 H=850 node tests\serve.js tests\v_boot_order.js` — three fresh launches.
- `W=1400 H=850 node tests\serve.js tests\v_3d_surface.js` — once.
- `W=400 H=850 node tests\serve.js tests\v_3d_surface.js` — once.

## Scope statement

PERF-002-WIN was not repeated. PERF-002 profiling, memory cycles, transitions, the full historical regression campaign, and physical mobile hardware testing were not executed. No production, test, tooling, diagnostic, fixture, threshold, reference-hash, or save-format file was modified.

Independent recommendation for these authorized gates: **PASS**. Final BOOT-001-R1 acceptance remains the independent auditor's decision.

