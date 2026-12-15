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

Astra's own checks at 77f9a1b5 also pass here with Chrome for Testing 159.0.8154.6 (sha matches the Windows reference), Node v26.15.0, Playwright 1.65.2: `stance.mjs`; `guide.cjs` desktop, touch, steps, fallback; `guide-recovery.cjs` 20 returns. The long `game-perf.cjs` results follow in a separate section.

### Current RX 550 LUID

The DXGI LUID changes each boot. On this boot the adapters were Intel `0,52244`, Radeon RX 550 `0,53933`, Microsoft Basic Render Driver `0,53807`. CLAUDE-R482's `0,55056` worked on an earlier boot only. `dxgi-luid.ps1` in this folder prints the current decimal HighPart,LowPart pairs with `powershell.exe -NoProfile -ExecutionPolicy Bypass -File dxgi-luid.ps1`. The probe above verified `ANGLE (AMD, Radeon RX550/550 Series (0x0000699F) Direct3D11 vs_5_0 ps_5_0, D3D11)` with `T36_ADAPTER=0,53933 T36_GPU=RX550`.

## Open for astra

- The 62 ms synchronous cold crowd build in `T36.md` is still mine to help with, not fixed here.
- Nothing open on the first-frame series: both adapters are measured.
- `field.cjs` `smoke` on this host is unrun; `first-frame.cjs` covers only the startup record it prints.
