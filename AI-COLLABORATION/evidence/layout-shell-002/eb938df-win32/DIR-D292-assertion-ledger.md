# DIR-D292 — assertion-level ledger: 547edbc → eb938df (win32)
Every `check-layout-shell` assertion id at **430x932** and **1400x850**, compared between the two pins on
win32 / Chromium 159.0.8154.6, Node v24.23.0. Companion machine-readable file: `DIR-D292-assertion-ledger.csv`.
Change codes: **SAME** — same status at both pins · **MOVED** — status changed between pins · **NEW** — id exists
only at eb938df · **GONE** — id exists only at 547edbc. Every row failing (or INCONCLUSIVE) at eb938df carries a
KNOWN tag with its disposition reference.
## Sources
| viewport | 547edbc | eb938df |
|---|---|---|
| 430x932 | `logs/547edbc/r4-checks-430x932-chromium.log` (runner: 6 passed, 5 failed, 0 inconclusive, 1 n/a — FAILED) | `logs/eb938df/r4-checks-430x932-chromium.log` (runner: 9 passed, 3 failed, 0 inconclusive, 1 n/a — FAILED) |
| 1400x850 | `logs/547edbc/r4-checks-1400x850-chromium.log` (runner: 0 passed, 1 failed, 0 inconclusive, 11 n/a — FAILED) | `logs/eb938df/r4-checks-1400x850-chromium.log` (runner: 0 passed, 0 failed, 2 inconclusive, 11 n/a — INCOMPLETE) |
547edbc runs are pinned to one viewport per invocation (`MATRIX=chromium:<vp>`); eb938df runs used the same pinning.
547edbc predates `baseline-index.json`, so it has no platform-selected baseline and no S-13 group.
## Counts
| viewport | SAME | MOVED | NEW | GONE | ids compared |
|---|---|---|---|---|---|
| 430x932 | 85 | 5 | 15 | 0 | 105 |
| 1400x850 | 32 | 0 | 1 | 2 | 35 |

## Rows that are not SAME

### 430x932

| assertion | 547edbc | eb938df | change | disposition |
|---|---|---|---|---|
| `S-04.journal` | FAIL | PASS | **MOVED** | — |
| `S-04.oracles` | FAIL | PASS | **MOVED** | — |
| `S-05.norewrite` | FAIL | PASS | **MOVED** | — |
| `S-05.pageZoom` | (absent) | FAIL | **NEW** | KNOWN — LS-ZOOM-01; NEW row added by DIR-D289 to stop the backlogged defect reading as a pass |
| `S-09.kill.reachTouch` | FAIL | PASS | **MOVED** | — |
| `S-09.wipe.reachTouch` | FAIL | PASS | **MOVED** | — |
| `S-13.ground.clock` | (absent) | PASS | **NEW** | — |
| `S-13.ground.dock` | (absent) | PASS | **NEW** | — |
| `S-13.ground.play` | (absent) | PASS | **NEW** | — |
| `S-13.ground.scale` | (absent) | PASS | **NEW** | — |
| `S-13.ground.status` | (absent) | PASS | **NEW** | — |
| `S-13.ground.tray` | (absent) | PASS | **NEW** | — |
| `S-13.hash` | (absent) | PASS | **NEW** | — |
| `S-13.paused` | (absent) | PASS | **NEW** | — |
| `S-13.play` | (absent) | PASS | **NEW** | — |
| `S-13.region.clock` | (absent) | PASS | **NEW** | — |
| `S-13.region.dock` | (absent) | PASS | **NEW** | — |
| `S-13.region.scale` | (absent) | PASS | **NEW** | — |
| `S-13.region.status` | (absent) | PASS | **NEW** | — |
| `S-13.region.tray` | (absent) | PASS | **NEW** | — |

### 1400x850

| assertion | 547edbc | eb938df | change | disposition |
|---|---|---|---|---|
| `S-11.disclosed.viewCells` | (absent) | INCONCLUSIVE | **NEW** | KNOWN — specification-applicability correction (SPEC-PHONE-LAYOUT-003 lines 28/36/51; requirements-inventory.json:147); disclosed, never a pass — DIR-D289/AUD-D288 |
| `S-11.known.viewCells` | INCONCLUSIVE | (absent) | **GONE** | — |
| `S-11.required.viewCells` | FAIL | (absent) | **GONE** | — |

## Every row failing or INCONCLUSIVE at eb938df
| viewport | assertion | status | change | disposition |
|---|---|---|---|---|
| 430x932 | `S-05.cancel` | FAIL | SAME | KNOWN — carried gesture defect, unchanged from 547edbc |
| 430x932 | `S-05.doubletap` | FAIL | SAME | KNOWN — carried gesture defect, unchanged from 547edbc |
| 430x932 | `S-05.pageZoom` | FAIL | NEW | KNOWN — LS-ZOOM-01; NEW row added by DIR-D289 to stop the backlogged defect reading as a pass |
| 430x932 | `S-05.pinch` | FAIL | SAME | KNOWN — LS-ZOOM-01 (page zoom on .fr-closeplay); backlogged, disclosed by DIR-D289 |
| 430x932 | `S-05.tap` | FAIL | SAME | KNOWN — carried gesture defect, unchanged from 547edbc |
| 430x932 | `S-08.clearedByLoad` | FAIL | SAME | KNOWN — guidance clear on load; FAIL at both pins (SAME) |
| 430x932 | `S-08.clearedByNewWorld` | FAIL | SAME | KNOWN — guidance clear on new world; FAIL at both pins (SAME) |
| 430x932 | `S-08.refreshes` | FAIL | SAME | KNOWN — guidance refresh cycle; FAIL at both pins (SAME) |
| 430x932 | `S-10.allowlist` | FAIL | SAME | KNOWN — production allowlist; FAIL at both pins (SAME); expected on a win32 cross-check (DIR-D294 §4) |
| 430x932 | `S-10.containment` | FAIL | SAME | KNOWN — tray containment; FAIL at both pins (SAME) |
| 430x932 | `S-10.legacy` | FAIL | SAME | KNOWN — legacy parity vs main; FAIL at both pins (SAME) |
| 430x932 | `S-10.suites` | INCONCLUSIVE | SAME | KNOWN — INCONCLUSIVE: suites skipped by SUITES=0 (default matrix stays fast); not a measurement |
| 1400x850 | `S-01.armed` | INCONCLUSIVE | SAME | KNOWN — not applicable at this viewport: phone-contract group, reported INCONCLUSIVE at 1400x850 (S-01/S-02) and identical at both pins |
| 1400x850 | `S-01.censusDrain` | INCONCLUSIVE | SAME | KNOWN — not applicable at this viewport: phone-contract group, reported INCONCLUSIVE at 1400x850 (S-01/S-02) and identical at both pins |
| 1400x850 | `S-01.censusPause` | INCONCLUSIVE | SAME | KNOWN — not applicable at this viewport: phone-contract group, reported INCONCLUSIVE at 1400x850 (S-01/S-02) and identical at both pins |
| 1400x850 | `S-01.censusRestore` | INCONCLUSIVE | SAME | KNOWN — not applicable at this viewport: phone-contract group, reported INCONCLUSIVE at 1400x850 (S-01/S-02) and identical at both pins |
| 1400x850 | `S-01.chrome` | INCONCLUSIVE | SAME | KNOWN — not applicable at this viewport: phone-contract group, reported INCONCLUSIVE at 1400x850 (S-01/S-02) and identical at both pins |
| 1400x850 | `S-01.grid` | INCONCLUSIVE | SAME | KNOWN — not applicable at this viewport: phone-contract group, reported INCONCLUSIVE at 1400x850 (S-01/S-02) and identical at both pins |
| 1400x850 | `S-02.delta` | INCONCLUSIVE | SAME | KNOWN — not applicable at this viewport: phone-contract group, reported INCONCLUSIVE at 1400x850 (S-01/S-02) and identical at both pins |
| 1400x850 | `S-02.floor` | INCONCLUSIVE | SAME | KNOWN — not applicable at this viewport: phone-contract group, reported INCONCLUSIVE at 1400x850 (S-01/S-02) and identical at both pins |
| 1400x850 | `S-02.matched` | INCONCLUSIVE | SAME | KNOWN — not applicable at this viewport: phone-contract group, reported INCONCLUSIVE at 1400x850 (S-01/S-02) and identical at both pins |
| 1400x850 | `S-10.allowlist` | INCONCLUSIVE | SAME | KNOWN — production allowlist; FAIL at both pins (SAME); expected on a win32 cross-check (DIR-D294 §4) |
| 1400x850 | `S-10.containment` | INCONCLUSIVE | SAME | KNOWN — tray containment; FAIL at both pins (SAME) |
| 1400x850 | `S-10.legacy` | INCONCLUSIVE | SAME | KNOWN — legacy parity vs main; FAIL at both pins (SAME) |
| 1400x850 | `S-10.mapping` | INCONCLUSIVE | SAME | KNOWN — S-10 group INCONCLUSIVE at desktop width; mapping rows unresolved at both pins (SAME) |
| 1400x850 | `S-10.suites` | INCONCLUSIVE | SAME | KNOWN — INCONCLUSIVE: suites skipped by SUITES=0 (default matrix stays fast); not a measurement |
| 1400x850 | `S-11.disclosed.viewCells` | INCONCLUSIVE | NEW | KNOWN — specification-applicability correction (SPEC-PHONE-LAYOUT-003 lines 28/36/51; requirements-inventory.json:147); disclosed, never a pass — DIR-D289/AUD-D288 |
| 1400x850 | `S-11.known.welcomeStep4` | INCONCLUSIVE | SAME | KNOWN — main baseline already fails this row; disclosed as a known failure — DIR-D288 |

## Full ledger

### 430x932 — all 105 ids

| assertion | 547edbc | eb938df | change |
|---|---|---|---|
| `S-01.armed` | PASS | PASS | SAME |
| `S-01.censusDrain` | PASS | PASS | SAME |
| `S-01.censusPause` | PASS | PASS | SAME |
| `S-01.censusRestore` | PASS | PASS | SAME |
| `S-01.chrome` | PASS | PASS | SAME |
| `S-01.grid` | PASS | PASS | SAME |
| `S-02.delta` | PASS | PASS | SAME |
| `S-02.floor` | PASS | PASS | SAME |
| `S-02.matched` | PASS | PASS | SAME |
| `S-03.armed` | PASS | PASS | SAME |
| `S-03.close` | PASS | PASS | SAME |
| `S-03.focus` | PASS | PASS | SAME |
| `S-03.one` | PASS | PASS | SAME |
| `S-03.pairs` | PASS | PASS | SAME |
| `S-03.postdisarm` | PASS | PASS | SAME |
| `S-04.atlas` | PASS | PASS | SAME |
| `S-04.experiment` | PASS | PASS | SAME |
| `S-04.gating` | PASS | PASS | SAME |
| `S-04.init` | PASS | PASS | SAME |
| `S-04.journal` | FAIL | PASS | MOVED |
| `S-04.oracles` | FAIL | PASS | MOVED |
| `S-04.place` | PASS | PASS | SAME |
| `S-04.time` | PASS | PASS | SAME |
| `S-04.world` | PASS | PASS | SAME |
| `S-05.cancel` | FAIL | FAIL | SAME |
| `S-05.doubletap` | FAIL | FAIL | SAME |
| `S-05.drag` | PASS | PASS | SAME |
| `S-05.guard` | PASS | PASS | SAME |
| `S-05.longpress` | PASS | PASS | SAME |
| `S-05.norewrite` | FAIL | PASS | MOVED |
| `S-05.pageZoom` | (absent) | FAIL | NEW |
| `S-05.pinch` | FAIL | FAIL | SAME |
| `S-05.pinchBoundary` | PASS | PASS | SAME |
| `S-05.pinchIn` | PASS | PASS | SAME |
| `S-05.surfaceSetup` | PASS | PASS | SAME |
| `S-05.tap` | FAIL | FAIL | SAME |
| `S-06.inside` | PASS | PASS | SAME |
| `S-06.size` | PASS | PASS | SAME |
| `S-06.stable` | PASS | PASS | SAME |
| `S-06.toolbar` | PASS | PASS | SAME |
| `S-07.copy` | PASS | PASS | SAME |
| `S-07.expiry` | PASS | PASS | SAME |
| `S-07.nonintercept` | PASS | PASS | SAME |
| `S-07.place` | PASS | PASS | SAME |
| `S-07.single` | PASS | PASS | SAME |
| `S-08.clearedByLoad` | FAIL | FAIL | SAME |
| `S-08.clearedByNewWorld` | FAIL | FAIL | SAME |
| `S-08.refreshes` | FAIL | FAIL | SAME |
| `S-09.cancel` | PASS | PASS | SAME |
| `S-09.escape` | PASS | PASS | SAME |
| `S-09.inventory` | PASS | PASS | SAME |
| `S-09.kill.activation` | PASS | PASS | SAME |
| `S-09.kill.cancel` | PASS | PASS | SAME |
| `S-09.kill.escapePath` | PASS | PASS | SAME |
| `S-09.kill.name` | PASS | PASS | SAME |
| `S-09.kill.purity` | PASS | PASS | SAME |
| `S-09.kill.reachKeys` | PASS | PASS | SAME |
| `S-09.kill.reachTouch` | FAIL | PASS | MOVED |
| `S-09.kill.shiftTab` | PASS | PASS | SAME |
| `S-09.kill.touchDismiss` | PASS | PASS | SAME |
| `S-09.kill.touchPurity` | PASS | PASS | SAME |
| `S-09.kill.trap` | PASS | PASS | SAME |
| `S-09.name` | PASS | PASS | SAME |
| `S-09.paths` | PASS | PASS | SAME |
| `S-09.trap` | PASS | PASS | SAME |
| `S-09.wipe.activation` | PASS | PASS | SAME |
| `S-09.wipe.cancel` | PASS | PASS | SAME |
| `S-09.wipe.escapePath` | PASS | PASS | SAME |
| `S-09.wipe.name` | PASS | PASS | SAME |
| `S-09.wipe.purity` | PASS | PASS | SAME |
| `S-09.wipe.reachKeys` | PASS | PASS | SAME |
| `S-09.wipe.reachTouch` | FAIL | PASS | MOVED |
| `S-09.wipe.shiftTab` | PASS | PASS | SAME |
| `S-09.wipe.touchDismiss` | PASS | PASS | SAME |
| `S-09.wipe.touchPurity` | PASS | PASS | SAME |
| `S-09.wipe.trap` | PASS | PASS | SAME |
| `S-10.allowlist` | FAIL | FAIL | SAME |
| `S-10.containment` | FAIL | FAIL | SAME |
| `S-10.legacy` | FAIL | FAIL | SAME |
| `S-10.mapping` | PASS | PASS | SAME |
| `S-10.suites` | INCONCLUSIVE | INCONCLUSIVE | SAME |
| `S-12.p1` | PASS | PASS | SAME |
| `S-12.p2` | PASS | PASS | SAME |
| `S-12.p3` | PASS | PASS | SAME |
| `S-12.p4` | PASS | PASS | SAME |
| `S-12.p5` | PASS | PASS | SAME |
| `S-12.p6` | PASS | PASS | SAME |
| `S-12.p7` | PASS | PASS | SAME |
| `S-12.p8` | PASS | PASS | SAME |
| `S-12.p9` | PASS | PASS | SAME |
| `S-12.populated` | PASS | PASS | SAME |
| `S-13.ground.clock` | (absent) | PASS | NEW |
| `S-13.ground.dock` | (absent) | PASS | NEW |
| `S-13.ground.play` | (absent) | PASS | NEW |
| `S-13.ground.scale` | (absent) | PASS | NEW |
| `S-13.ground.status` | (absent) | PASS | NEW |
| `S-13.ground.tray` | (absent) | PASS | NEW |
| `S-13.hash` | (absent) | PASS | NEW |
| `S-13.paused` | (absent) | PASS | NEW |
| `S-13.play` | (absent) | PASS | NEW |
| `S-13.region.clock` | (absent) | PASS | NEW |
| `S-13.region.dock` | (absent) | PASS | NEW |
| `S-13.region.scale` | (absent) | PASS | NEW |
| `S-13.region.status` | (absent) | PASS | NEW |
| `S-13.region.tray` | (absent) | PASS | NEW |

### 1400x850 — all 35 ids

| assertion | 547edbc | eb938df | change |
|---|---|---|---|
| `S-01.armed` | INCONCLUSIVE | INCONCLUSIVE | SAME |
| `S-01.censusDrain` | INCONCLUSIVE | INCONCLUSIVE | SAME |
| `S-01.censusPause` | INCONCLUSIVE | INCONCLUSIVE | SAME |
| `S-01.censusRestore` | INCONCLUSIVE | INCONCLUSIVE | SAME |
| `S-01.chrome` | INCONCLUSIVE | INCONCLUSIVE | SAME |
| `S-01.grid` | INCONCLUSIVE | INCONCLUSIVE | SAME |
| `S-02.delta` | INCONCLUSIVE | INCONCLUSIVE | SAME |
| `S-02.floor` | INCONCLUSIVE | INCONCLUSIVE | SAME |
| `S-02.matched` | INCONCLUSIVE | INCONCLUSIVE | SAME |
| `S-10.allowlist` | INCONCLUSIVE | INCONCLUSIVE | SAME |
| `S-10.containment` | INCONCLUSIVE | INCONCLUSIVE | SAME |
| `S-10.legacy` | INCONCLUSIVE | INCONCLUSIVE | SAME |
| `S-10.mapping` | INCONCLUSIVE | INCONCLUSIVE | SAME |
| `S-10.suites` | INCONCLUSIVE | INCONCLUSIVE | SAME |
| `S-11.baseline.clockRowH` | PASS | PASS | SAME |
| `S-11.baseline.deep` | PASS | PASS | SAME |
| `S-11.baseline.play` | PASS | PASS | SAME |
| `S-11.baseline.rate` | PASS | PASS | SAME |
| `S-11.baseline.recentException` | PASS | PASS | SAME |
| `S-11.baseline.recentPresent` | PASS | PASS | SAME |
| `S-11.baseline.speeds` | PASS | PASS | SAME |
| `S-11.disclosed.viewCells` | (absent) | INCONCLUSIVE | NEW |
| `S-11.known.viewCells` | INCONCLUSIVE | (absent) | GONE |
| `S-11.known.welcomeStep4` | INCONCLUSIVE | INCONCLUSIVE | SAME |
| `S-11.required.copyStoragePits` | PASS | PASS | SAME |
| `S-11.required.copyTownPrefix` | PASS | PASS | SAME |
| `S-11.required.startWatching` | PASS | PASS | SAME |
| `S-11.required.techWithinReach` | PASS | PASS | SAME |
| `S-11.required.viewCells` | FAIL | (absent) | GONE |
| `S-11.required.viewCloseup` | PASS | PASS | SAME |
| `S-11.required.viewGlobe` | PASS | PASS | SAME |
| `S-11.required.viewMap` | PASS | PASS | SAME |
| `S-11.required.viewSolar` | PASS | PASS | SAME |
| `S-11.required.welcomeNext` | PASS | PASS | SAME |
| `S-11.required.welcomeTitle` | PASS | PASS | SAME |

## Note on the MOVED rows
The five MOVED rows at 430x932 are all 547edbc FAIL → eb938df PASS (`S-04.journal`, `S-04.oracles`,
`S-05.norewrite`, `S-09.kill.reachTouch`, `S-09.wipe.reachTouch`). They are improvements between pins, not
regressions, and each is a harness-oracle change the successor carried (Journal attribution by ledger id,
the shared oracle exports, the visual-viewport tap point). No row moved from PASS to FAIL at either viewport.
