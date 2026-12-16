# T36 · Tidal shallows

This isolated field study uses the paid growth interpreter. Four illustrative genomes give the residents different tissue mixes and branching rules. Their arrangement, sand, plants, water and rock fragments are a deterministic rendering fixture. The scene makes no claim about habitat selection, behavior or population dynamics. The live scheduler, frame recorder, simulation rules, saves and main branch are outside this change.

Serve the repository locally and open `tests/life-slice-1/field.html`. Drag or use the arrows to orbit. Pinch, scroll or use + and − to zoom. Enter reads the selected root. Select a visible site to inspect its tissue counts. Growth replays the selected fixture from its starting program. Remove fibre transfers it to debris in a private copy. Group lets you pick another resident. The selected body retains full detail. Shared batches retain per-instance identity and transforms.

## Developer collection plan

Use a clean branch pin on the owner's Windows PC. Run the full project Chrome for Testing binary, SHA-256 9b5b0b9d91b08bc432f53ddf9946aaec7ab100b3f887819656c2ee63cde1757e, headless and offline. Windows 11 Pro build 26300, i5-9500, 16 GB, Balanced power, primary display reported at 1920 × 1080 and 59 Hz. The RX 550 uses driver 31.0.21927.6001. Verify the WebGL adapter inside each run. No temperature lock or exclusive host window. These are development measurements.

From the repository root use Node 26.15.0, Playwright 1.65.2 and the Windows setup in [T36-WINDOWS](T36-WINDOWS.md). Use `T36_BROWSER=cft`, `T36_GPU=RX550` and the current Radeon LUID in `T36_ADAPTER`. Run the following with `node tests/life-slice-1/field.cjs`.

- `worker 40 120 2` in each of three independent launches. Each launch includes empty render caches, timed context and fixture creation, first build, asynchronous shader compilation, uploads, first submission, next callbacks, a 120-second route and a second warm route of 120 seconds. Keep all results. Camera yaw starts at 0.35 radians and moves at 0.7 radians per second. The worker probe exercises the renderer without the UI. It includes every scene pass. Record timer validity, frame spacing, late frames, CPU submissions, GPU time and buffer releases.
- `cycles 40`, `cycles 16`, `cycles 50`, `cycles 75` and `leak 40` once each. The independent ID pass preserves solid depth, excludes transparent water and shadows, and requires at least one pixel per resident from four angles. A retained mesh per visit must trip the same 20-visit test. Check post-disposal counts and the final five against the first empty warmed state. Leaked controls release their objects after rejection.
- Separate 15-second worker diagnostics at 1, 16, 50 and 75 residents. One and 40 are distinct workloads. The 16-resident trial uses the phone pixel envelope on this PC. Treat 50 and 75 as independent scale probes. No simulated-year or D1 throughput claim.
- Run `smoke` and `inline` to exercise the worker and fallback UI at four sizes. Use the Node layer, geometry, crowd, growth and reservation controls alongside these.

Compare intervals with the proposed 35 / 50 ms p95 / p99 limits, pose and submission with 4 ms each and GPU with 20 ms. Report startup separately even when expensive. The desktop limits are 900,000 internal pixels, 120 calls and 240,000 triangles. Count vertex, index and instance buffers from WebGL calls, with the field sharing the land and water tile. Texture and target estimates include the contact map and sampled framebuffer storage. Snapshot bytes are a UTF-16 estimate for the unique serialized render descriptions. CPU geometry and upload bytes count payloads. These figures exclude runtime object overhead, JIT, browser and driver memory.

The study has no simulation speed, work queue or year debt. A hardware phone run, live game feedback, foreground presentation, thermal control and normal / fast play still need independent evidence. A callback is not proof of physical display.

## Windows results · 14 December 2026

The six 120-second routes at [b44651dc](https://github.com/JexBrobeck/spore2-snapshot/commit/b44651dc3045682f7d9903e6fafb67cf6c7ee165) produced 43,138 frames of the complete 40-resident scene. All six met the proposed frame, pose, submission and GPU percentile targets during rotation. Cold builds and submissions exceeded 4 ms. The longest interval during rotation was 116.8 ms. Seven intervals exceeded 1/30 second.

Each frame used 899,363 pixels, 14 calls and 105,521 triangles. The bodies used 31,996 triangles. The field accounted for the remaining 73,525. The WebGL buffer meter counted 1,238,740 bytes at full load. Tracked payloads totaled 35,881,058 bytes, including 32,377,068 for estimated framebuffer storage. Full process pressure and transient JS heap peaks remain unmeasured.

### First and warm routes

All times are milliseconds. Late counts use the 1/30 second threshold. The GPU column reports timer queries for the full frame. Pose and draw submission ran in the worker. The UI was outside the timed route. The worker saw no missing, skipped or disjoint GPU queries.

| Launch and route | Frames | Interval p50 / p95 / p99 / max | Late | Pose / submit p95 | GPU p95 |
|---|---:|---:|---:|---:|---:|
| [40-a](windows-b44651dc/b44651dc-40-a.json) first | 7,192 | 16.7 / 17.0 / 17.1 / 33.4 | 1 | 0.1 / 0.8 | 7.38 |
| A warm | 7,194 | 16.7 / 17.0 / 17.1 / 17.4 | 0 | 0.1 / 0.5 | 15.79 |
| [40-b](windows-b44651dc/b44651dc-40-b.json) first | 7,184 | 16.7 / 17.0 / 17.1 / 100.2 | 3 | 0.1 / 0.6 | 12.18 |
| B warm | 7,194 | 16.7 / 16.8 / 16.8 / 18.4 | 0 | 0.1 / 0.7 | 7.48 |
| [40-c](windows-b44651dc/b44651dc-40-c.json) first | 7,186 | 16.7 / 16.8 / 17.0 / 100.0 | 2 | 0.1 / 0.8 | 7.50 |
| C warm | 7,188 | 16.7 / 16.8 / 17.0 / 116.8 | 1 | 0.1 / 0.7 | 7.37 |

### Startup

The first three time columns give elapsed times from renderer initialization in the worker. Build and pose, first submission and longest submission are individual durations. The raw samples retain fixture, terrain, planning, compilation, upload, following callback and teardown measurements.

| Launch | Context setup | First subject | Whole group | Max build and pose | First submission | Longest submission |
|---|---:|---:|---:|---:|---:|---:|
| A | 606.3 | 778.5 | 912.8 | 6.5 | 17.2 | 45.3 |
| B | 382.5 | 536.1 | 669.1 | 6.3 | 15.5 | 46.5 |
| C | 432.6 | 605.2 | 766.5 | 5.4 | 18.2 | 56.4 |

### Separate 15-second checks

| Residents | Pixels | Calls | Triangles | Tracked MiB | p95 / p99 ms | GPU p95 ms | Steady limits exceeded |
|---|---:|---:|---:|---:|---:|---:|---|
| [load1](windows-b44651dc/b44651dc-load1.json) | 899,363 | 6 | 81,223 | 33.72 | 17 / 17.1 | 6.25 | none |
| [load16](windows-b44651dc/b44651dc-load16.json) | 359,214 | 13 | 52,926 | 14.44 | 17 / 17.1 | 3.20 | none |
| [load50](windows-b44651dc/b44651dc-load50.json) | 899,363 | 14 | 109,333 | 34.22 | 17 / 17.1 | 7.37 | none |
| [load75](windows-b44651dc/b44651dc-load75.json) | 899,363 | 14 | 118,879 | 34.23 | 17 / 17.1 | 7.60 | none |

### Visibility, release and controls

Every resident covered at least one pixel from each of four angles in the solid ID pass. The tests recorded [cycles16](windows-b44651dc/b44651dc-cycles16.json) with a minimum of 40 pixels, [cycles40](windows-b44651dc/b44651dc-cycles40.json) with a minimum of 36 pixels, [cycles50](windows-b44651dc/b44651dc-cycles50.json) with a minimum of 26 pixels, [cycles75](windows-b44651dc/b44651dc-cycles75.json) with a minimum of 27 pixels. Each normal series returned to zero tracked buffers, geometries and textures on all 20 exits. Two cached programs remained between visits. Final disposal released them. The [leak control](windows-b44651dc/b44651dc-leak.json) found a retained geometry per visit, rejected the series at 20 and then released those resources.

The [worker](windows-b44651dc/b44651dc-smoke.json) and [inline fallback](windows-b44651dc/b44651dc-inline.json) each passed four viewport checks. [Node checks](t36-mixed-node.log) exercise geometry, state and growth. Run `node AI-COLLABORATION/astra/life-slice-1/windows-b44651dc/verify-mixed.cjs` at repository root to check the 14 recordings. The verifier reports threshold misses separately from invalid runs.

This is a development result for the isolated renderer. Keep T36 open for the full Windows gate. T37, simulated years, active play, foreground presentation and Safari on hardware remain outside the evidence.
