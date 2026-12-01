# COLLAB-001 M1 evidence manifest

Frozen implementation: `2caed7592d12c417c87a0affb346bd037c8e2f56`  
Environment: Windows desktop; Google Chrome 158.0.8127.38; Playwright 1.65.1; Intel UHD Graphics 630 via ANGLE/D3D11.  
Capture date: 2026-11-30. Phone entries are desktop Chrome viewport emulation, not physical mobile hardware.

| Filename | Item | Device | Viewport | Command/procedure | Status |
|---|---|---|---|---|---|
| `COLLAB-001-M1-2caed75-CHECKPOINT.md` | Checkpoint | Windows desktop | — | Independent audit checkpoint | Original, unmodified |
| `C1-high.png` | C1 high | Windows desktop | 1200×1200 | `tests/serve.js C:\tmp\codex-m1-sheet-remediation.js`, high tier | Qualifying; 12 forms, 24 calls, 2,582 triangles, no errors |
| `C1-low.png` | C1 low | Windows desktop | 1200×1200 | Same procedure, low tier | Qualifying; 12 forms, 24 calls, 2,494 triangles, no errors |
| `desktop-D1-globe.png` | D1 | Windows desktop | 1400×850 | `tests/serve.js C:\tmp\codex-m1-screenshot-audit.js` | Qualifying capture |
| `desktop-D2-descent.png` | D2 | Windows desktop | 1400×850 | Same capture procedure | Qualifying capture |
| `desktop-D3-tile.png` | D3 | Windows desktop | 1400×850 | Same capture procedure | Qualifying capture |
| `D5-animals-close.png` | D5 | Windows desktop | 1400×850 | `tests/serve.js C:\tmp\codex-m1-close-evidence.js` | Partial pixel anatomy; camera cannot isolate all four feet |
| `D5-rendered-frame.json` | D5 diagnostic | Windows desktop | 1400×850 | Captured with D5 | Original frame record: 30 agents, 17 rendered, 13 cropped, 224 instances |
| `D6-second-biome.png` | D6 | Windows desktop | 1400×850 | `tests/serve.js C:\tmp\codex-m1-second-biome.js` | Captured; recorded biome 8 → distinct land biome 15 |
| `desktop-D8-climbout.png` | D8 | Windows desktop | 1400×850 | Screenshot audit procedure | Qualifying capture |
| `phone-D2-descent.png` | M3/descent | Chrome phone viewport | 400×850 | Screenshot audit procedure | Captured; emulation only |
| `phone-D3-tile.png` | M1/tile | Chrome phone viewport | 400×850 | Screenshot audit procedure | Captured; emulation only |
| `M2-mobile-organism-FAILED-M2-organisms-phone.png` | M2 | Chrome phone viewport | 400×850 | Close-evidence procedure | Visual evidence failure: HUD/notification and tree obscure organisms; retained intentionally |
| `surface-1400.png` | Browser gate surface | Windows desktop | 1400×850 | `tests/serve.js tests/v_3d_surface.js` | 26/26 gate evidence |
| `surface-400.png` | Browser gate surface | Chrome phone viewport | 400×850 | `tests/serve.js tests/v_3d_surface.js` | 26/26 gate evidence; emulation only |
| `PERF-002-EXECUTION-2026-11-30.md` | PERF-002 execution checkpoint | Windows desktop | 1400×850 | Authorized tools at `6b34063f`; syntax, self-test, preflight | Preflight blocked; later measurement tools not run |
| `PERF-002-preflight-6b34063f-2026-12-01T02-42-33-218Z-64a7c0.json` | PERF-002 raw preflight result | Windows desktop | 1400×850 | `CPU=1 tests/serve.js .../preflight.js` | Browser-error; original JSON preserved |
| `PERF-002-self-test-memory-cycles-6b34063f-2026-12-01T02-41-48-865Z-4eb096.json` | PERF-002 aborted self-test artifact | Mock/self-test | — | `self-test.js` | Invalid memory result preserved from self-test crash |

## Missing or non-qualifying evidence

- **D4:** partial only; no standalone qualifying plant/fungus close-up was obtained with existing controls.
- **D7:** unavailable under authentic tested conditions; no night state was manufactured.
- **Raw benchmark files:** missing. Three completed matrices were emitted to the Codex execution transcript but were not written as standalone harness output files. They are not reconstructed here.
- **Raw full-regression output:** missing as a standalone file. The final runner table was emitted to the Codex transcript but not written to disk. It is not reconstructed here. The unmodified checkpoint records the disposition.
- **Knockout raw process output:** missing as a standalone file; the reported no-result-line failure is retained in the checkpoint rather than recreated.
- **Physical mobile hardware:** unverified.

Historical failures and earlier-SHA captures remain in their original external evidence folders and are not presented here as frozen-candidate proof.
