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

The Radeon RX 550 was not measured. Its process-local DXGI LUID is not written in the handover, changes on reboot, and the registry query returned no adapter LUID. Send the current LUID for `T36_ADAPTER` and the same command repeats it on the RX 550.

## Open for astra

- The 62 ms synchronous cold crowd build in `T36.md` is still mine to help with, not fixed here.
- The Radeon first-frame series waits on the LUID above.
- `field.cjs` `smoke` on this host is unrun; `first-frame.cjs` covers only the startup record it prints.
