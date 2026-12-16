# T36 · Tidal shallows offline preview

[Renderer and export at 3ad5b875](https://github.com/JexBrobeck/spore2-snapshot/commit/3ad5b8755edb06517d36018b230d5ef0d28794d2) · 14 December 2026

From the repository root, run `node tests/life-slice-1/export.cjs Tidal-shallows.html` with a new filename. Open the file directly in Chrome. Everything the study uses is inside the file, including the growth interpreter, worker, Three.js and its license. It has no connection to game saves. The export verified here has 992,094 bytes and SHA-256 `e91210a8ccec6afa86ba99d9497fbeb3c8acd9ab8f183293af3d76358b60ff61`.

Try **Group** and pick a resident. Use the slider to rewind growth or press play. Select a body part to read tissue mass. Remove fibre and compare. Drag to orbit, scroll to zoom, or use the arrow and plus/minus keys on the canvas. Enter selects the root and Escape closes its readout.

## Follow-up on startup

[Three longer launches at b44651dc](T36-MIXED.md) showed a 45.3–56.4 ms CPU submission when the first instanced batch arrived. The renderer now requests that shader alongside the single-body shader. A temporary invisible instance borrows the selected geometry only during compilation. It is removed and disposed before drawing. The shared batch took 8.2–11.4 ms to submit in the three clean follow-up launches below. Earlier scratch trials measured 6.5–8.6 ms. Use the pinned numbers for comparison.

This shorter series uses the same RX 550 and headless Chrome for Testing as the earlier series. Each `node tests/life-slice-1/field.cjs worker 40 15 1` launch included one 15-second rotation. Times below are milliseconds. Setup, subject and group are elapsed from worker renderer initialization. The remaining columns give individual durations.

| Run | Setup | Subject | Group | Max build and pose | First submission | First instanced submission | Max interval during rotation |
|---|---:|---:|---:|---:|---:|---:|---:|
| [40-a](windows-3ad5b875/3ad5b875-40-a.json) | 502.9 | 669.1 | 782.9 | 5.2 | 15.4 | 8.2 | 17.2 |
| [40-b](windows-3ad5b875/3ad5b875-40-b.json) | 364.2 | 534.8 | 642.6 | 5.4 | 15.7 | 11.4 | 100.1 |
| [40-c](windows-3ad5b875/3ad5b875-40-c.json) | 383.8 | 558.6 | 679.7 | 5.5 | 17.0 | 10.2 | 17.1 |

All three rotations had 17.0 / 17.1 ms p95 / p99 intervals, 14 draw calls, 105,521 triangles and 1,238,740 WebGL buffer bytes. Run B had one 100.1 ms gap. All GPU timers returned valid samples. The first subject, shared draw and maximum build each still exceeded 4 ms. These samples establish neither a total launch speedup nor sustained performance at this revision.

## Interactive checks

For the served study, [worker](windows-3ad5b875/3ad5b875-smoke.json) and [inline](windows-3ad5b875/3ad5b875-inline.json) checks each passed at four sizes on the RX 550. Use the Windows settings in [the collection plan](T36-MIXED.md) and the `smoke` and `inline` modes of field.cjs.

Run `node tests/life-slice-1/preview.cjs Tidal-shallows.html` with Playwright on the Node path. Set `T36_BROWSER=chrome` for installed Chrome or use full Chrome for Testing by default. The file test deliberately leaves GPU choice to Chrome. Set `T36_CAPTURE` to a new directory to keep screenshots.

The first export fell back to inline rendering on disk. Each worker now constructs its own module URLs. The first test also tried to open another tab in an implicit single-page context. The test now uses an explicit browser context. Both early diagnostics remain in the Windows scratch directory.

The delivered file passed in [Chrome 158](windows-3ad5b875/portable-chrome2.json) and [Chrome for Testing 159](windows-3ad5b875/portable-cft.json), both on the default Intel UHD 630. Each ran worker and inline paths without network requests or browser errors. Checks covered picking, tissue totals, rotation, 20 removal and restoration cycles, growth playback and resizing. Specimen 25 stayed selected at growth step 31 after fibre removal, with the same root, 23 sites and 457 mass units through portrait, landscape and desktop layouts. The compact layout reserves a slot for the selected resident even when its original index exceeds 16.

Headless Chrome emitted no visibility, freeze or resume events in these runs. Background recovery is unverified. The tests also recorded startup long tasks. Live simulation, foreground frame delivery, hardware Safari and the full L2 decision remain open.
