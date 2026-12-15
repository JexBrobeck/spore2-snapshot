# T36 · Full growth surfaces in a mixed scene

## Protocol before the long runs

On 14 December 2026, the Windows builder is on Windows 11 Pro build 26300, i5-9500, 16 GB, Balanced power. The attached displays report 1920 × 1080 at 59 Hz. RX 550 driver 31.0.21927.6001. Verify adapter and Chrome binary on each launch. Chrome for Testing 159.0.8154.6, Node 26.15.0 and Playwright 1.65.2. No exclusive desktop or temperature lock. A process-local DXGI LUID chooses the Radeon. Preserve failed attempts and each output separately.

Use a clean commit containing this protocol. The command prefix is `node tests/life-slice-1/field.cjs`. The richer route serves only its named inputs over a random loopback port. The older intercepted route could not load a worker inside another worker. The new path puts the WebGL context in the render worker and contour extraction in a separate worker. The UI and game simulation are outside this diagnostic. This route cannot test fast simulation, year debt, a real iPhone, or the physical display.

1. Run `worker 40 120 2 offspring` in each of three independent launches. Each starts from cold renderer caches. Include context creation, fixture preparation, terrain, planning, asynchronous growth mesh work, first submission, each upload through completion, and the following callbacks. Then collect 120 seconds rotating the whole patch at 0.7 radians per second, and one further 120-second warm pass. Use the existing timer query, scene counter, byte meter and disposal checks. Keep long gaps. Report camera speed separately from any future simulation speed setting.
2. Use `cycles 40 1 1 offspring`, `cycles 40 1 1 shared`, `cycles 16 1 1 shared` and `leak 40 1 1 shared` in separate launches. Require every body to contribute pixels from four views. Twenty re-entries must keep the warmed bank stable and release all draw resources. Retaining one focus geometry per visit must trigger the control. Use `worker 16 10 1 shared` as a narrow-layout diagnostic on the same PC.
3. Run `node tests/life-slice-1/stream.mjs` with the other Node controls. Cover snapshot ownership, refusal under limits, stale worker events, instance picking and focus replacement. The cached arrays may be shared. The report counts bank payload again as a conservative cache estimate. Include all actual GL uploads, peak packet transfer and the largest sampled scalar, attribution and contour grids in tracked staging. JS scratch arrays, VM overhead and process pressure require separate evidence.

The offspring profile draws the first 40 growth-step-32 descendants in generation, birth-slot and founder order from the three seed-1 edge trials. No derivative is filtered by survival or visual cost. A shared profile repeats the unmodified mature founders. Both include the same plants, water, objects, contact shadows and terrain. The desktop terrain remains the previous 112 by 112 grid. A phone-sized profile reserves up to 69,000 of its 90,000 triangles for the 16 bodies and uses a 44 by 44 grid for both ground and water. Every resident remains present.

The proposed desktop thresholds are 35 / 50 ms p95 / p99 frame interval, 4 ms each for pose with upload and for UI with submission, 20 ms GPU, 900,000 pixels, 120 draws and 240,000 triangles. The isolated renderer has no UI cost in its timed routes. Report cold preparation and full first draws separately even if expensive. Keep the measurements as development evidence while live integration and independent review are pending.

## Windows results, 15 December 2026

Measured code at 8e34eee38672ede90ec1bf338bcd9b74d4aaf120. Three clean Chrome for Testing launches on the RX 550 using the protocol above. The session ended during the original B launch, leaving an empty file. That attempt is excluded. B and C ran in a separate output directory on the same pin and adapter.

| Run | Frames | Interval p95 / p99 ms | Max ms | Late | GPU p95 ms | Submit p95 ms |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| A first | 7193 | 17 / 17.1 | 19.1 | 0 | 12.80 | 0.9 |
| A warm | 7193 | 16.9 / 17.1 | 33.4 | 1 | 12.07 | 0.9 |
| B first | 7192 | 17 / 17.1 | 33.4 | 1 | 15.26 | 0.8 |
| B warm | 7190 | 17 / 17.1 | 66.4 | 1 | 7.90 | 0.6 |
| C first | 7193 | 17 / 17.1 | 18.2 | 0 | 8.01 | 0.6 |
| C warm | 7188 | 16.9 / 17.1 | 100.2 | 1 | 8.09 | 0.5 |

Pose p95 was 0.1 ms throughout. First submission CPU times were 24.3, 23.1 and 22.9 ms. Full group submission timestamps were 1596.2, 1582.9 and 1543.3 ms from startup. Steady intervals exclude startup. The scene used 45 calls, 179,515 triangles and 899,363 pixels. Each run tracked 46,570,816 bytes and released all 340 GL buffers.

All three 20-visit series showed every body in four views. The positive control rejected retained geometries. The narrow 600-frame desktop test gave 17 / 17.1 ms p95 / p99. Stream, pack, skin, assay and atlas controls passed.

The long runs supersede the short preview sample for this scene. The occasional long stalls, cold costs and unmeasured process peak remain open. In-game normal and fast simulation, background/resume and physical phone coverage require separate tests. This is renderer evidence only.
