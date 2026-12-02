# PERF-003 Candidate 3 · first submission isolation

Frozen baseline 2b21e91bb0c05656c61cf00b2b518e388a6a0550, warm geometry reuse f8f443652e3b893576cba68ce5b07a4062549b4f, and staged preparation 857332b23fdb8a6b0d64a71ff5006e55fa115dd0 are preserved. The intervention is an external test adapter served only to audit contexts on the staged implementation. Existing evidence 318e524a8afec0f6492b125a8e114973981197b8 provides the three attribution comparators.

## Diagnostic design

Chrome 158.0.8127.89, Playwright 1.65.1, Node 24.22.3, qualified Intel UHD 630 ANGLE/D3D11, headless, 400×850 DPR 2, CDP CPU ×4. Qualification settings and executable SHA-256 are verified before each browser run. Fresh contexts load the same settled save and keep simulation paused. Cold entry runs before warm reentry. Intervention order alternates by pair and minimal measures are separate from the detailed call attribution.

Both arms hold the completed scene for one renderer callback. During that callback the compile arm calls Three.js renderer.compile with the same scene, camera, materials and renderer. The next callback submits the same prepared scene without a second scene update. The adapter requires two staged preparation callbacks and rejects additional construction in this interval. The control holds without compiling. This compares against the cost of an equivalent hold, while the historical no-hold observations are separate context.

The first exploratory adapter held the draw but left a production readiness transition incomplete. That caused another two preparation callbacks in both arms. Those runs are preserved under the original hold/compile prefixes with the original adapter and exploratory summary. They do not support the corrected diagnostic's timing conclusion. Use fixed-prefixed runs for the controlled comparison.

A separate 40-distinct-frame standing window remains excluded from the entry interval. The longest entry interval includes the first rAF timestamp following submission. Fixed-camera, time-2 RGBA and geometry buffers are compared outside timing, along with paused world and phase-matched patch fingerprints.

The precompile phase occurs only after the descent trigger. It adds no intentional startup or pre-entry workload. Bootstrap time, the held callback, the compile span, the first normal submit span and trigger-to-submit completion are available independently. Call categories count measured program-related WebGL calls, explicit buffer and texture uploads, draw calls, and scene matrix traversal. Unclassified time can contain JavaScript, Three.js bookkeeping, scheduling or driver time. CPU spans cannot establish GPU execution or attribute a synchronous driver's internal work.

## Minimally instrumented timing

Three observations per row. Values are medians in milliseconds. Cold denotes entry from a globe-rendered context with fresh CloseUp resources. Warm denotes reentry after a normal exit in the same context.

| Entry | Arm | Synchronous compile span | First normal render CPU span | Trigger to complete submission | Longest entry interval |
| --- | --- | ---: | ---: | ---: | ---: |
| Cold | Hold | — | 361.5 | 744.1 | 367.0 |
| Cold | Compile | 59.9 | 104.0 | 505.4 | 250.2 |
| Warm | Hold | — | 121.4 | 188.4 | 116.7 |
| Warm | Compile | 49.4 | 48.1 | 167.5 | 83.3 |

Cold improvement survives accounting for the added compile span and the full trigger-to-submit window in this fixture. Warm benefit is smaller when counting the compile span and full window. The cold longest interval remains above the existing descent budget, with construction work still present. The diagnostic is not a formal acceptance run.

## Detailed attribution

Three observations per row. These CPU medians are independent of the minimally instrumented timing series.

| Cold first normal render | Hold | Compile |
| --- | ---: | ---: |
| Render span | 348.2 ms | 117.3 ms |
| Program-related calls | 237.3 ms | 55.8 ms |
| getProgramInfoLog alone | 222.5 ms | 47.9 ms |
| Explicit uploads | 6.9 ms | 6.0 ms |
| Draw API calls | 0.5 ms | 0.5 ms |
| Scene matrix traversal | 0.6 ms | 0.1 ms |
| Unclassified | 98.3 ms | 48.1 ms |

Per-sample accounting avoids overlapping rows. Independent medians need not sum. Detailed compile spent a median 41.4 ms in the precompile call. Only 0.4 ms of that span was captured as measured program-related calls, so assigning the entire preparation span to shader compilation would overstate the available attribution. Program counts rose 4 to 8 on every cold and warm compile entry. In the normal render, the cold upload count stayed 143 and the warm count stayed 46 across arms, with 22 draw calls in both conditions. This isolates a large reduction in program-query wait while upload call counts and draw submission stay comparable. The vendor source calls getProgramInfoLog during shader error diagnostics. The timing is consistent with deferred work or synchronization in that call, but the trace cannot distinguish those mechanisms.

Bootstrap-ready observations overlapped across arms, with 1.843–2.625 seconds from page creation. This is a small operational sample. The intervention never ran before the trigger, and the later synchronous compile cost is included in the end-to-end measurement. Cold and warm performance conclusions are specific to the tested fixture, renderer and throttled Windows system.

All 24 corrected entries completed, including an independent 40-timestamp standing sample per entry. All 12 matched pairs agree byte-for-byte in decoded RGBA and in geometry signatures, save and patch fingerprints. They also match the published comparator captures by those measures. Raw observations, including the exploratory run, and both adapters are archived separately.

The strongest implementation candidate for independent review is preparation of the exact completed CloseUp shader set before first normal submission. Compare a bounded readiness or asynchronous completion variant against the existing scheduling control, preserve shader validation and capture every wait and cancellation. Warm-entry reuse of compatible program or material ownership is a separate hypothesis to review. The upload measurements do not support prioritizing buffer pre-upload for this fixture. The cold interruption still exceeds 100 ms, so formal acceptance remains held.
