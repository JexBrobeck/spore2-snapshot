# Environment record — Spike 2.5 captures and measurements

**Implementation commit:** `f1c5612` (branch `m6-spike-2-5-scale`).
- **Captured:** 2026-12-02, seed 424242, planet year 4, page loaded with `?r25sampling=1` from a no-store server.
- **Browser:** Chrome 158.0.0.0; renderer `ANGLE (Apple, ANGLE Metal Renderer: Apple M5 Pro)`; platform macOS on the
  cloud VM; 18 logical cores; 32 GB reported device memory. GPU-backed, but **no GPU timer was read** — frame intervals
  from this browser are quantised (≥ 233 ms observed) and are not hardware frame pacing.
- **Viewport:** 1440 × 900, DPR 1. Mobile evidence for 2.5 does not exist; Revision 3's is unchanged.
- **Node:** v24.22.1 for the suites and the sampling bench.
- **Server:** local static server with `Cache-Control: no-store`. Revision 3 was briefly misled by a plain
  `http.server` serving cached modules, so the no-store server is part of the method, not a convenience.
- **Settings:** default presentation (geometry Auto → levels 2/1/0; individuals 2400; candidates 12000; LOD bands on).
- **Module identity:** `module-checksums.txt` lists SHA-256 for every module that affects the captures, taken from the
  same working tree the browser loaded. `screenshot-checksums.txt` covers the three PNGs.
- **Machine-readable:** `page-environment.json` (the page's own environment block).
