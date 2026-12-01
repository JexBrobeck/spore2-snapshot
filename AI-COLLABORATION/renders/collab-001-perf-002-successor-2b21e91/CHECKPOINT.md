# COLLAB-001 — PERF-002 Successor Verification Checkpoint

## Identities

- Execution checkout: `3919125fb2997d1188e3505818800f57f0c50d4d`
- Frozen successor production: `2b21e91bb0c05656c61cf00b2b518e388a6a0550`
- Authorized tooling: `bb90dec29e1508250095fda075e37901bad7467f`
- Acceptance-criteria source: `2caed7592d12c417c87a0affb346bd037c8e2f56`
- Verification worktree: separate clean detached checkout
- Production, tests, tooling, diagnostics, thresholds, fixtures, and hashes modified: **No**

## Environment

- Windows; Chrome/HeadlessChrome 158; Playwright browser launch through the delivered runner
- Viewport: 1400 x 850; DPR 2; CPU throttle x1; approximately 60 Hz observed cadence
- GPU: ANGLE (Intel UHD Graphics 630, Direct3D 11); WebGL 2; maximum texture size 16384
- Logical processors reported by browser: 6; device memory: 16 GiB
- Quality-tier field: `null`/not exposed by this build (environment limitation)
- Browser page errors in all executed utilities: 0

## Prerequisites and preflight

- Syntax: all eight authorized audit-tool JavaScript files passed; readiness adapter passed.
- Delivered self-test: **90 passed, 0 failed**, exit 0.
- Git identity guard: production identified as identical to the frozen successor, not unknown or different.
- Readiness adapter observed saves, readable finite `__sys().frame`, planet/3D APIs, cleared splash, and usable start screen before invoking each utility.
- Desktop preflight: **1 passed, 0 failed**, exit 0; fixture 9 animals/3 settlements; living tile 4615 with 6 land lineages; globe 29,120 triangles/4 calls; close-up 56,467 triangles/22 calls; 22 simulated agents, 15 rendered, 7 cropped.

## Command pattern

The Windows executions used process-local environment variables and the documented runner. The readiness adapter was the runner target and invoked the unchanged authorized module named by `AUDIT_MODULE`:

```powershell
node --check <each authorized audit-tool .js file>
node AI-COLLABORATION/reference/audit-tools/self-test.js
node tests/serve.js <evidence-dir>/readiness-adapter.js
```

The final command was run separately for `preflight.js`, `perf-closeup.js` (first with profiling/tracing disabled, then enabled), `memory-cycles.js`, and `transitions.js`. The transcripts preserve the exact process-local values, result paths, exit codes, and runner output.

## Standing performance

The primary acceptance sample was uninstrumented (`AUDIT_PROFILE=0`, `AUDIT_TRACE=0`).

| Mode | Frames | Median | p95 | p99 | Maximum | Result |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| 3D playing | 563 | 16.7 ms | 33.3 ms | **33.4 ms** | 66.7 ms | **FAIL**: p99 > 33 ms |
| 2D playing | 155 | 66.7 ms | 83.5 ms | 100.1 ms | 100.2 ms | Comparative evidence only |

The profiled/traced sample independently reproduced the narrow 3D miss: median 16.7 ms, p95 33.3 ms, p99 **33.6 ms**, maximum 66.7 ms. Its 2D p99 was 100.3 ms. Population and patch state changed during each playing sample; the 2D and 3D samples therefore show a reproducible comparative pattern but are not a causal equivalence experiment.

## CPU and trace attribution

For the 3D profile (11,917.734 ms total), the strongest named costs were:

| Contributor | Time | Share |
| --- | ---: | ---: |
| `patch.step` | 1,694.188 ms | 14.216% |
| `reliefKey` | 591.783 ms | 4.966% |
| Garbage collection | 76.634 ms | 0.643% |
| `updateAnimals` | 75.024 ms | 0.629% |
| `patchCard` | 53.039 ms | 0.445% |
| Rendered-frame recorder submit | 40.550 ms | 0.340% |
| Surface frame | 35.543 ms | 0.298% |
| Pose matrices | 33.981 ms | 0.285% |
| Renderer submit | 8.745 ms | 0.073% |

`other` (30.572%), idle (26.294%), and program (22.792%) remain broad profile buckets. `drawPatch` was absent in the 3D named attribution and is therefore **unattributable, not measured as zero**.

Trace aggregation found 3D animation callbacks/function calls dominating recorded main-thread activity (6,791.301/6,715.552 ms respectively), while style/layout/paint were small: PrePaint 60.597 ms, UpdateLayoutTree 9.435 ms, Layout 7.327 ms, Paint 5.989 ms. No separately attributable raster/GPU event was exposed by this trace selection.

**Actionable finding:** F-02/repeated terrain identity (`reliefKey`) is a material measured CPU contributor and is the smallest clearly identified corrective opportunity. Simulation stepping is larger. WebGL submission, DOM layout/paint, recorder submission, and GC were not dominant in this sample. This supports bounded investigation of terrain-key reuse; it does not authorize or prove a particular correction.

## Controlled memory lifecycle

- Two warm-up cycles plus 20 recorded cycles; all 20 rows had finite natural heap, retained heap, geometries, and textures.
- Baseline: natural 8,079,796 bytes; retained 7,400,616 bytes; 13 geometries; 0 textures.
- Final exit: natural 10,404,804 bytes; retained 8,214,628 bytes; 13 geometries; 0 textures.
- Natural growth: 2,325,008 bytes (2.325 MB; about 2.217 MiB).
- Controlled retained growth: 814,012 bytes (0.814 MB; about 0.776 MiB), below the 10 MB budget.
- Geometry delta 0; texture delta 0; no monotonic heap, geometry, or texture accumulation.
- Result: **PASS**.
- `measureUserAgentSpecificMemory` was unavailable; the delivered controlled-GC measurement is retained as the applicable evidence.

## Transition timing

- 3D descent: source-estimated 1,725 ms observation window; camera completion was not observed.
- Descent intervals: 67 frames; median 16.7 ms; p95 33.3 ms; p99/max **550.6 ms**; one interval exceeded 100 ms.
- M1 descent criterion: **FAIL** (maximum descent interval > 100 ms).
- Post-descent standing: 110 frames; median 16.7 ms; p99 32.2 ms; maximum 33.3 ms.
- Climb-out completion observed in 518.5 ms; 28 frames; median 16.7 ms; p99/max 33.4 ms.
- 2D control is preserved in raw evidence but is not substituted for the 3D acceptance measurement.

The raw 550.6 ms interval is preserved. The utility's 1,725 ms descent window is source-derived rather than proof of camera completion, exactly as qualified by the authorization.

## Verdict and limitations

PERF-002 successor verification is **FAIL** against the existing performance thresholds because:

1. The primary uninstrumented 3D standing p99 was 33.4 ms (budget <=33 ms).
2. The descent maximum was 550.6 ms (budget <=100 ms).

Memory lifecycle passes. No browser integration failure, page exception, WebGL failure, or identity-guard failure occurred. No acceptance threshold was changed. Raw JSON, profiles, traces, transcripts, adapter, and hashes are archived beside this checkpoint.

