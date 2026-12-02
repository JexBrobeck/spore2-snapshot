# PERF-003 Candidate 4 · bounded shader readiness

Candidate 9a2bdc8eb153923cdee5e6c81774c8058256353f. Parent evidence tip 318e524a8afec0f6492b125a8e114973981197b8, unchanged staged implementation 857332b23fdb8a6b0d64a71ff5006e55fa115dd0. Candidate 3 remains published at b7795f2f70c61cc01f31134c22690dde701fa5e6, including its corrected adapter and exploratory runs. Frozen and warm-reuse comparators remain unchanged.

## Implementation

The completed, unpublished CloseUp scene is passed to Three.js compile using its actual scene, camera and materials. When KHR_parallel_shader_compile and the bundled renderer's program readiness records are available, the normal frame loop polls those programs. The bundled compileAsync owns its own uncancellable timer, so this uses its equivalent readiness query without leaving a callback that can outlive a cancelled or disposed renderer. Polling observes a one-second lifecycle deadline. A blocking native compile cannot be interrupted mid-call and is checked immediately on return. Missing capability uses an explicit synchronous compile/normal submission path. The first normal Three.js render keeps shader validation and error reporting enabled.

An unchanged scene waits without reconstruction or advancing the local presentation clock. The first complete frame advances it once at the established capped/default dt. Planet, world, structural and tier changes cancel pending work and restart with the new presentation identity. An exit, context loss or renderer disposal stops readiness queries and releases partial ownership. Status, mechanism, elapsed time, polls, program count and cancellation or failure reason are observable. Three.js program-record access is deliberately pinned to the bundled contract, with fallback if those records cannot be polled.

## Functional verification

22/22 model and unit checks, including fallback, timeout, thrown errors, multiple program variants, presentation equivalence, ownership and replacement. The final real browser lifecycle gate passed 4/4 for save replacement, eight rapid exits, WebGL loss and renderer disposal. Both 400×850 and 1400×850 passed 26/26 rendered-frame checks and 11/11 context-loss checks. Page-error logs remain clear. The first lifecycle attempt found missing cancellation telemetry on exit and is preserved. Final evidence uses the committed correction.

## Native comparison

Run run.ps1 with RepositoryRoot, CandidateSha and a fresh OutputPrefix. Browser startup verifies the approved Chrome 158.0.8127.89 executable hash, software versions, ANGLE Intel UHD 630 D3D11, 400×850, DPR 2, and applies CDP ×4. The settled fixture, pause, selected tile, camera and presentation time are controlled. Three matched minimally instrumented sets rotate four conditions. One separate detailed set supports diagnosis. Cold and warm entries are kept separate. The longest interval includes the first rAF timestamp after submission, and the independent 40-timestamp standing sample does not extend that interval. Fixed camera RGBA, emitted geometry and both world fingerprint phases are compared outside the timed observations.

## Rollback

Use the unchanged staged implementation at 857332b23fdb8a6b0d64a71ff5006e55fa115dd0, or revert implementation commit 9a2bdc8eb153923cdee5e6c81774c8058256353f on an isolated worktree. The rollback removes readiness and its two focused test additions without touching saves or model rules. Evidence can remain archived independently. No default integration, threshold change or formal acceptance.

### Minimally instrumented measurements

Three observations per row, median / worst in milliseconds. Full per-entry values and startup-ready time are in summary.json. The one detailed set is separate.

| Entry | Arm | Longest interval | Trigger to complete submission | Normal render span |
| --- | --- | ---: | ---: | ---: |
| Cold | Unchanged staged | 517.2 / 633.9 | 694.2 / 777.7 | 318.4 / 441.6 |
| Cold | Hold | 333.5 / 333.6 | 688.3 / 723.8 | 319.3 / 332.2 |
| Cold | Synchronous compile | 333.7 / 350.3 | 628.1 / 657.1 | 110.5 / 158.4 |
| Cold | Parallel readiness | 266.9 / 283.6 | 666.6 / 669.5 | 61.6 / 107.8 |
| Warm | Unchanged staged | 133.5 / 150.1 | 185.5 / 204.6 | 105.8 / 105.9 |
| Warm | Hold | 116.7 / 116.8 | 199.4 / 205.6 | 114.4 / 118.8 |
| Warm | Synchronous compile | 83.3 / 116.8 | 163.5 / 258.7 | 38.2 / 68.7 |
| Warm | Parallel readiness | 66.7 / 100.2 | 180.2 / 187.9 | 26.4 / 31.6 |

Parallel readiness lowered median and worst measured interruptions in both entry strata. It reached submission sooner than unchanged staging at the medians, while synchronous compile had the faster completion median. These observations cover one fixture and browser/hardware configuration. The cold interruption remains above the 100 ms criterion. CPU-side times are independent of actual GPU elapsed time or physical display presentation.

Across 32 entries, all eight four-way conditions matched exact fixed-camera decoded RGBA, geometry attributes and before/after world and patch fingerprints. Every independent standing sample had at least 40 distinct timestamps. The parallel path compiled four programs. Minimal cold readiness waited 180.6–193.5 ms across 8–9 polls, and warm readiness waited 64.4–88.4 ms across 2–3 polls. In the separate detailed cold case, begin took 55.5 ms and complete shader readiness required 149.5 ms. Individual readiness queries took 0.0–0.9 ms, after which normal render submission could proceed. No preparation work was started before the trigger. Startup-ready values for candidate cold contexts were 1691, 2121 and 2686 ms, with control values ranging 1759–2520 ms across the same three orders. The small startup sample does not establish a startup difference.

Three.js reported 28 active geometries and 2 textures for each arm. After warm exit each arm retained 27 geometries. Full disposal reported 16 geometries and zero textures, identically across the observations. These are renderer object counters rather than measured GPU memory bytes. Independent pending lifecycle evidence tracks partial cleanup directly.

A separate WebGL handle observer recorded 32 program creations and 32 deletions across eight pending-exit cycles. Every cycle returned to the starting handle count. Final counters were zero program handles, geometries and textures in that separate, never-submitted scene. This verifies API ownership events within the observed context. The initial setup without the bootstrap preload failed and is retained separately.
