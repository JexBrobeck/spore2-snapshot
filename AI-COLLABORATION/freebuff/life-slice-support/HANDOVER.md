# LIFE-SLICE-1 support · Freebuff · CLAUDE-R480

Branch `freebuff/life-slice-support`, cut from astra's pin `8e34eee38672ede90ec1bf338bcd9b74d4aaf120` (branch `astra/life-slice-1`, five T36 commits on 14 December). No commit on astra's branch. Paths here are relative.

## What passed at 8e34eee3

| Suite | Command | Result |
|---|---|---|
| T38 section 8 assay | `LIFE_IMPL=<abs>/life/grammar.js node tests/life/grammar_assay.cjs` | 26 passed, 0 failed, exit 0 |
| L1 sealed assay | `node tests/life-slice-1/assay.cjs <out.json.gz>` | 32 organisms, 112 boundaries, 112 replay matches, 2 mutants rejected, terminal `452d45a8`, series `1d693162`, trace 493599 bytes, exit 0 |
| Sealed trace | `cmp` against `AI-COLLABORATION/astra/life-slice-1/trace.json.gz` | decompressed trace byte-identical |
| Skin | `node tests/life-slice-1/skin.mjs` | 594 builds, all controls pass |
| Geometry | `node tests/life-slice-1/geometry.mjs` | dense crowd 22000 triangles reserved, pass |
| Limits | `node tests/life-slice-1/limits.cjs` | saturation and failed reach pass |
| Reservation | `node tests/life-slice-1/reservation.mjs` | 100 projections, 112 boundaries, exactly-once return, pass |
| Controls | `node tests/life-slice-1/controls.cjs` | operators, conservation, death, cap, 10000 edits, pass |
| Stream | `node tests/life-slice-1/stream.mjs` | one in flight, eviction, refusal, targets, 16/40, pass |

`tests/life/grammar_assay.cjs` came from `freebuff/t38-life-tests` `cc04d8c2`; the pin had no `tests/life/` directory. The assay calls the same five `life/grammar.js` exports the handover names.

## First-frame cost

The field page writes `#view` `dataset.first` = `{wallMs, buildMs, submitMs, compileMs}` for the first frame of the mixed scene. `tests/life-slice-1/first-frame.cjs` (new, this branch) reads it at 1400 × 850 with the worker backend on the local fixture, offline. Cold is a fresh browser process per run. Warm is one discarded load and then one reload per run in the same process, so the profile and its shader cache are already filled.

Node v26.15.0, Playwright full Chrome for Testing 159.0.8154.6, adapter `ANGLE (Intel, Intel(R) UHD Graphics 630 … Direct3D11)`. Milliseconds, three runs each.

| Run | Kind | Wall | Build | Submit | Compile |
|---|---|---:|---:|---:|---:|
| 1 | cold | 397.5 | 55.9 | 22.0 | 104.0 |
| 2 | cold | 367.3 | 50.0 | 19.8 | 89.7 |
| 3 | cold | 356.3 | 48.7 | 20.3 | 98.1 |
| 1 | warm | 199.7 | 49.1 | 21.9 | 37.0 |
| 2 | warm | 190.8 | 48.2 | 20.7 | 33.6 |
| 3 | warm | 188.2 | 48.6 | 24.4 | 34.0 |
| median | cold | 367.3 | 50.0 | 20.3 | 98.1 |
| median | warm | 190.8 | 48.6 | 21.9 | 34.0 |

Astra's figure of about 100 ms reproduces: it is shader compilation on the first draw. The median falls to 34.0 ms warm. Build and submit do not change with temperature. These are browser callback timings on the default Intel adapter, not physical presentation.

### RX 550, same command with `T36_ADAPTER=0,55056`

CLAUDE-R482 supplied that LUID. Every run verified `ANGLE (AMD, Radeon RX550/550 Series (0x0000699F) Direct3D11 vs_5_0 ps_5_0, D3D11)`.

| Run | Kind | Wall | Build | Submit | Compile |
|---|---|---:|---:|---:|---:|
| 1 | cold | 926.7 | 52.2 | 17.0 | 102.6 |
| 2 | cold | 922.5 | 54.7 | 35.7 | 124.8 |
| 3 | cold | 910.8 | 51.4 | 16.8 | 111.4 |
| 1 | warm | 237.0 | 57.4 | 18.7 | 39.2 |
| 2 | warm | 206.8 | 55.8 | 19.2 | 38.4 |
| 3 | warm | 212.2 | 53.6 | 18.3 | 37.9 |
| median | cold | 922.5 | 52.2 | 17.0 | 111.4 |
| median | warm | 212.2 | 55.8 | 18.7 | 38.4 |

This is the new Radeon driver 31.0.21927.6001. First-frame compile is also about 100 ms here and 38.4 ms warm. The long cold wall time is worker context setup, 497.4 to 628.1 ms cold and 18.1 to 20.3 ms warm, which Astra's own series also reports at 634.3 and 749.0 ms; compile and build are the same size on both adapters.

## At astra's 77f9a1b5 (Wildlife in the running game)

`astra/life-slice-1` `77f9a1b5f61e67c234ef1299850c109aca7a5562` is merged into this branch. Nothing on astra's branch is changed.

New probe: `tests/life-slice-1/wildlife-live.cjs [touch]`. It runs the game page's normal clock on the offline fixture and checks the Wildlife lens over a running world: opening keeps playing, the surface view and x1; no Close-up patch is made; the clock keeps stepping; orbit, pick, Trace, related, form, scrub, speed and pause/play controls keep the game state and drive the real clock; exit frees every GL object and requests a draw; then on the paused progressed world a whole visit leaves the world, RNG, step, visits, clock and view hashes identical.

| Run | Viewport | Adapter | Checks | Builds / releases |
|---|---|---|---:|---|
| desktop | 1400x850 | Intel UHD 630 | 26/0 | 5/5 |
| touch | 400x820 | Intel UHD 630 | 24/0 | 5/5 |
| desktop | 1400x850 | RX 550 | 26/0 | 5/5 |

Raw JSON outputs are in `evidence/wildlife-live-*.json`. During the desktop visit the world clock stepped from 3 to 20. The paused snapshot before and after the visit was identical: world `a3c4d40811dd0d84`, RNG `e998ccf1da699257`, year 1, step 70, clock 22.

Astra's own checks at 77f9a1b5 also pass here with Chrome for Testing 159.0.8154.6 (sha matches the Windows reference), Node v26.15.0, Playwright 1.65.2: `stance.mjs`; `guide.cjs` desktop, touch, steps, fallback; `guide-recovery.cjs` 20 returns. Installed Chrome desktop control also passes: `T36_BROWSER=chrome node tests/life-slice-1/guide.cjs` exit 0 on Chrome 158.0.8127.109, Intel UHD 630, builds 7 / releases 7. `guide-recovery.cjs --extended` (100 returns) exits 0 on Chrome for Testing 159 at `3e877c77`, same restored hash `578e1a58…`. Logs: `evidence/guide-desktop-installed-chrome.json`, `evidence/guide-recovery-extended.json`. The long `game-perf.cjs` results are below.

## Wildlife game-perf on the RX 550 at 77f9a1b5

Protocol from T36-WILDLIFE.md: `node tests/life-slice-1/game-perf.cjs guide 120 SPEED 2` in three independent launches per setting, and the same command with `map` as the control. Each launch runs two routes: `first` (cold entry of the same world) and `warm1` (the same world continued warm). Settings 1x, 16x, 64x. 1400x850, Node v26.15.0, Playwright 1.65.2, Chrome for Testing 159.0.8154.6 (sha256 matches the Windows reference), RX 550 driver 31.0.21927.6001 via `T36_ADAPTER=0,53933 T36_GPU=RX550`. Code: `2eb5f363` (astra 77f9a1b5 plus this branch's probe and notes), `changes` empty. All 18 launches exited 0; GPU timer queries reported 0 invalid, 0 skipped, 0 disjoint. Every guide log verified `ANGLE (AMD, Radeon RX550/550 Series (0x0000699F) Direct3D11 vs_5_0 ps_5_0, D3D11)`. Map logs do not print the adapter name; they ran with the same env and binary.

Table cells: median (min-max) over the three launches. Interval and local-cost milliseconds; over30 is the frame count with interval over 30 ms; behind is the runner's behind sample count.

| Mode | Speed | Route | Runs | Frames | Interval p95 / p99 / max ms (over30) | Sim p95 ms | Pose p95 | combinedUI p95 | GPU p95 ms | Steps/s | Dropped s | Behind | Worst frames ms |
|---|---:|---|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|---|
| guide | 1x | first | 3 | 7184 (7183-7184) | 17 / 17.1 / 100 (100-117) (2 (1-2)) | 3.9 (3.9-4) | 0.4 | 0.8 | 4.99 (4.98-5.01) | 4 (3.99-4) | 0 | 23 | 100 (100-117) |
| guide | 1x | warm1 | 3 | 7191 (7190-7194) | 17 / 17.1 / 66.7 (18.5-66.7) (1 (0-2)) | 4 (3.9-4) | 0.4 | 0.8 | 4.89 (4.89-5.05) | 4 (4-4.01) | 0 | 0 (0-8) | 66.7 (18.5-66.7) |
| guide | 16x | first | 3 | 7163 (7155-7166) | 17 (16.9-17) / 17.1 / 200 (184-217) (8 (6-12)) | 10.2 (10.2-10.3) | 0.3 | 0.6 (0.6-0.7) | 4.92 (4.92-4.95) | 63.84 (63.83-63.84) | 0 | 0 | 200 (184-217) |
| guide | 16x | warm1 | 3 | 7190 (7189-7191) | 17 / 17.1 / 50 (50-50.1) (2) | 11.3 (11.3-11.4) | 0.3 | 0.6 | 4.91 (4.9-4.91) | 63.98 (63.98-63.98) | 0 | 0 | 50 (50-50.1) |
| guide | 64x | first | 3 | 7083 (7075-7092) | 16.8 / 33.3 / 200 (184-200) (57 (55-59)) | 17.5 (17.4-17.6) | 0.3 | 3.5 (3.5-3.7) | 4.83 (4.77-4.93) | 162 (162-164) | 36.29 (35.5-37.17) | 6766 (6758-6772) | 200 (184-200) |
| guide | 64x | warm1 | 3 | 7114 (7077-7114) | 16.8 (16.8-16.9) / 33.3 (33.3-33.4) / 66.7 (50.1-83.7) (52 (51-80)) | 17.7 (17.6-17.9) | 0.3 | 5.6 (5.6-5.7) | 4.78 (4.78-4.87) | 159 (157-161) | 43.5 (42.68-44.26) | 7052 (7017-7053) | 66.7 (50.1-83.7) |
| map | 1x | map | 3 | 7179 (7172-7185) | 17 / 17.1 / 117 (117-117) (3 (2-4)) | 3.9 (3.9-4) | - | - | - | 3.99 (3.98-3.99) | 0 | 23 (23-45) | 117 (117-117) |
| map | 1x | map | 3 | 7190 (7184-7192) | 17 / 17.1 / 50.1 (50.1-99.8) (2 (1-2)) | 3.9 | - | - | - | 4 (4-4.01) | 0 | 8 (0-9) | 50.1 (50.1-99.8) |
| map | 16x | map | 3 | 7159 (7156-7164) | 17 / 17.1 / 217 (200-217) (9 (7-12)) | 10.2 (10-10.3) | - | - | - | 63.83 (63.82-63.83) | 0 | 0 | 217 (200-217) |
| map | 16x | map | 3 | 7189 (7184-7190) | 17 / 17.1 / 66.8 (66.8-100) (3 (1-3)) | 11.3 (11.2-11.3) | - | - | - | 63.97 (63.97-63.98) | 0 | 0 | 66.8 (66.8-100) |
| map | 64x | map | 3 | 7006 (6998-7008) | 16.8 / 33.4 / 200 (200-217) (110 (105-116)) | 17.5 (17.4-17.5) | - | - | - | 162 (161-162) | 36.23 (36.05-36.66) | 6694 (6689-6695) | 200 (200-217) |
| map | 64x | map | 3 | 7048 (7036-7050) | 16.8 / 33.4 / 66.8 (66.7-66.8) (92 (85-94)) | 17.5 (17.5-17.6) | - | - | - | 159 (159-160) | 43.51 (43.13-43.55) | 6987 (6975-6994) | 66.8 (66.7-66.8) |

First submission ms (guide): 435 (351-471); openMs 5.1 (4.9-5.6); peak heap bytes 75139919 (56464371-92427974)
Integrity problems: none (logs 18, revision 2eb5f363, changes 0, Chrome for Testing 159.0.8154.6, sha matches Windows reference, guide GPU Radeon RX550 verified).

The section 5 limits are 35 / 50 ms frame interval p95 / p99, 4 ms pose, 4 ms combined UI, 8 ms scheduled work and 20 ms GPU.

- Frame p95 and p99 pass at every speed (p95 16.8-17.0 ms; p99 17.1 ms at 1x and 16x, 33.3-33.4 ms at 64x).
- Pose p95 (0.3-0.4 ms) and GPU p95 (4.8-5.0 ms) pass everywhere. combinedUI p95 passes at 1x and 16x (0.6-0.8 ms); at 64x the first route passes (3.5-3.7 ms) and the warm route exceeds 4 ms (5.6-5.7 ms).
- Scheduled sim work passes at 1x (3.9-4.0 ms) and exceeds 8 ms at 16x (10.0-10.3 cold, 11.2-11.4 warm) and 64x (17.4-17.9 ms). The map control has the same sim numbers at each speed, so this cost is in the planet simulation/clock path, not the Wildlife lens.
- The clock holds 4.0 steps/s at 1x and 64 steps/s at 16x with 0 s dropped; behind is 0 at 16x. At 64x it reaches 157-164 steps/s against 256 asked, with 35.5-44.3 s dropped per 240 s route and behind 6766-7053. Map at 64x drops the same amount (36.1-43.6 s) and reaches the same rate, so the 64x shortfall is also not the lens.
- Long first-route frames of 184-217 ms appear in both guide and map at every speed (also warm 50-100 ms). The worst frames record previousSim 4-17 ms and previousPaint 0.3-1.3 ms, so the gap is outside the measured sim and pose steps.
- Startup in guide: firstSubmission 351-471 ms (median 435), openMs 4.9-5.6 ms, firstDraws p95 2.6-2.8 ms; peak heap 56.5-92.4 MB. Scene work: 7 calls, 51,662 triangles, 713,804 pixels.

Not measured: physical display refresh, a real iPhone, the 4x setting, more than three launches per setting, or a warm-only launch. Raw per-launch JSON and the tables are in `evidence/perf/`.


### Current RX 550 LUID

The DXGI LUID changes each boot. On this boot the adapters were Intel `0,52244`, Radeon RX 550 `0,53933`, Microsoft Basic Render Driver `0,53807`. CLAUDE-R482's `0,55056` worked on an earlier boot only. `dxgi-luid.ps1` in this folder prints the current decimal HighPart,LowPart pairs with `powershell.exe -NoProfile -ExecutionPolicy Bypass -File dxgi-luid.ps1`. The probe above verified `ANGLE (AMD, Radeon RX550/550 Series (0x0000699F) Direct3D11 vs_5_0 ps_5_0, D3D11)` with `T36_ADAPTER=0,53933 T36_GPU=RX550`.

## Cold first-entry breakdown at 77f9a1b5 (T36 L2 support)

New diagnostic: `tests/life-slice-1/wildlife-entry.cjs [import]`. Does not change the game or the lens. It wraps `Worker` and `HTMLCanvasElement.prototype.getContext`, observes the dialog and stamps milestones on the page clock from the click to the first painted frame. Default mode: fresh browser process, paused year-1 world at 1400x850 on the offline fixture, click Wildlife, then close and reopen twice in the same page. `import` mode runs `await import('./life/guide.mjs')` cold before clicking, so the module cost is separate.

| Run | Adapter | Click to first frame ms | WebGL2 getContext ms | getContext start ms | Worker reply after create ms | Worker build ms | Reply to first frame ms | Warm reopen ms |
|---|---|---:|---:|---:|---:|---:|---:|---|
| cold 1 | Intel UHD 630 | 350.9 | 5.9 | 57.1 | 113.2 | 93.8 | 126.9 | 55.2 / 55.3 |
| cold 2 | Intel UHD 630 | 493.1 | 134.5 | 61.0 | 117.0 | 92.6 | 134.2 | 59.2 / 60.0 |
| cold 3 | Intel UHD 630 | 487.3 | 131.1 | 60.0 | 113.4 | 88.1 | 136.1 | 54.9 / 57.0 |
| import 1 | Intel UHD 630 | 399.4 (import 52.8 first) | 118.7 | 6.8 | 117.1 | 94.1 | 111.0 | 51.5 / 47.3 |
| import 2 | Intel UHD 630 | 404.5 (import 45.1 first) | 123.4 | 6.4 | 115.6 | 92.8 | 113.2 | 56.2 / 46.0 |
| cold RX 550 | RX 550 | 466.1 | 81.0 | 91.0 | 117.4 | 94.2 | 128.7 | 48.9 / 39.4 |

Reading:

- Module import of `life/guide.mjs` and its imports costs 45-53 ms cold in `import` mode; the cold command without the pre-import is about the same amount longer than the warmed-module click.
- WebGL2 context creation is bimodal on Intel: 5.9 ms in one launch, 131-135 ms in two, and 81 ms on the RX 550. The cold click time moves with it.
- From the return of `getContext` to the dialog shell being ready is about 48 ms in every run: guide() DOM build, cove scene and habitat setup.
- The portrait worker is created 1-3 ms after that; its first reply is 113-118 ms later in every run. Inside the worker the build (`pack` plus the 256 shadow map) is 88-94 ms, so about 22-25 ms is worker start and the message hop.
- After that reply, the first painted frame takes another 111-136 ms (install geometry, dynamic rig upload, `compileAsync` materials, first render).
- A warm reopen in the same page takes 46-60 ms on Intel and 39-49 ms on the RX 550; the second request is a bank cache hit and the guide shell alone is about 11-15 ms.

Not applied, for astra to choose: start the portrait worker and first prepare before or while the WebGL context and scene are built (today the worker starts only at the end of `enter()`, so the ~115 ms worker round trip is fully serial after the ~50-135 ms context setup); prefetch `guide.mjs` on idle and/or warm a WebGL2 context to take the 45-53 ms import and the context creation off the click; the worker's 94 ms build and the 111-136 ms install/compile are the other two blocks. Raw logs: `evidence/entry-*.log`.

Caveats: three Intel cold launches, two import-mode launches and one RX 550 launch; rAF polling quantises `visible` and `painted` to the frame; the shell mark fires as a microtask after the synchronous open handler (module, guide DOM, portrait and worker start). These are browser callback timings on this host, not physical presentation.

## Prototype: idle prefetch of the Wildlife module (T38, for astra to take or drop)

Change on this support branch only: `life/watch.js` adds a `preload()` that imports `./guide.mjs` while the page is idle (`requestIdleCallback` with a 4 s timeout, `setTimeout` 1.5 s where idle callbacks are missing). The module promise is stored in `opening`, the same slot the click path awaits. A failed prefetch clears `opening` so the next click retries the import; a 15-line addition, nothing else in the game changes.

Measured with `tests/life-slice-1/wildlife-entry.cjs` (which gains `prefetched` and `settled` modes, both waiting 2 s after boot before the click). `settled` ran on the unpatched tip `dafd3083` in a separate worktree; `prefetched` ran on this branch. 1400x850, paused year-1 world, Chrome for Testing 159, Intel UHD 630, fresh browser process per launch.

| Run | Code | Click to first frame ms | Shell ready ms | WebGL2 getContext ms | Worker reply ms |
|---|---|---:|---:|---:|---:|
| settled 1 | no prefetch | 338.1 | 100.8 | 5.9 | 111.3 |
| settled 2 | no prefetch | 340.2 | 104.4 | 6.0 | 111.6 |
| settled 3 | no prefetch | 340.8 | 103.7 | 6.1 | 109.0 |
| prefetched 1 | idle prefetch | 290.6 | 59.6 | 5.5 | 110.6 |
| prefetched 2 | idle prefetch | 296.9 | 58.4 | 5.4 | 112.5 |
| prefetched 3 | idle prefetch | 291.2 | 58.6 | 5.3 | 112.3 |

- Saving from the prefetch: 45-50 ms of click to first frame (median 340.8 to 291.2 ms), which is the module import it moves off the click. Shell ready drops from ~101-104 ms to ~58-60 ms.
- The first two cold breakdowns above clicked immediately after boot and saw `getContext` take 131-135 ms in two of three launches. After a 2 s settle it took 5.9-6.1 ms in every run, patched or not. So letting the page settle before the click also removes up to ~130 ms of first-context warm-up; the fast cold launch was the exception, not the rule.
- Regression checks with the prototype (Intel, Chrome for Testing 159): `guide.cjs` desktop, touch, steps, fallback all exit 0; `wildlife-live.cjs` desktop 26/0 and touch 24/0; `guide-recovery.cjs` 20 returns exit 0.
- Failure path checked: blocking `life/guide.mjs` so the idle prefetch fails makes the first click show "Wildlife needs WebGL 2 and a web server." After Return to world and unblocking, the next click loads `guide/0/32` on the worker (log `evidence/entry-prefetch-fail.log`).

Tradeoff and limits: the module evaluation (~45-55 ms on this host) now runs during idle on the main thread after load; on a slower device it could cost one idle frame, and that was not measured on a phone or WebKit. The deeper overlap (starting the portrait worker before the WebGL context and scene) is still unapplied: it needs `portrait`/`guide.enter()` reordering, not a small patch. Raw logs: `evidence/entry-settled-*.log`, `evidence/entry-prefetch-*.log`, `evidence/entry-prefetch-fail.log`.

## Open for astra

- The 62 ms synchronous cold crowd build in `T36.md` is still mine to help with, not fixed here.
- Nothing open on the first-frame series: both adapters are measured.
- `field.cjs` `smoke` on this host is unrun; `first-frame.cjs` covers only the startup record it prints.
