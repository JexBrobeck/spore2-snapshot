# PERF-003 Candidate 2 · presentation clock and native qualification

Correction 857332b23fdb8a6b0d64a71ff5006e55fa115dd0, parent a3337ea66bc3cc9daebe86e10d4ca470ed2b99c9. Production change for PERF-C2-01 is one restored increment and its policy comment. The synchronous path keeps the capped/default presentation delta before the existing animation steps. A pending preparation callback advances nothing. The first complete staged frame advances once using its own delta. The authoritative world clock is never used or changed by this local time policy.

## Correctness

Native Node 24.22.3: 15/15 tests. The matched presentation checks compare successive camera, plant and fungus instance matrices, water opacity and recorder timestamps under the original delta cap and default. An extended fixed-delta sequence reaches the part of the existing sky cycle where sky, fog and both light intensities vary. The same sequence is identical for staged and synchronous presentation at equal elapsed time. Planet serialization remains unchanged.

The test-only module hook in freeze-clock.cjs removes the increment from served Node module bytes. Both targeted tests fail in this control, while the production file on disk is unchanged. Browser pending checks pass 3/3. A real save replacement after the first work unit restarts construction, releases two old geometries and completes the replacement. Eight rapid entries and exits release sixteen distinct partial geometry objects. WEBGL_lose_context clears an actually pending preparation and releases its two geometries. Browser test uses the actual renderer with controlled calls, so context loss is triggered precisely between work units. Warming, disposing and caching are also checked directly by the model tests. The initial pending probe before game readiness is preserved.

## Native qualification

Chrome 158.0.8127.89, SHA-256 7438b8758a49df9e4c414a252e100069cc9ef8571eff92741d38425e44ea31f8. Playwright 1.65.1, Node 24.22.3, headless, 400×850, DPR 2, no emulated rAF, Intel UHD 630 ANGLE Direct3D11 with hardware compositing and WebGL. The native qualification recorded actual startup flags from chrome://version and CDP GPU data in qualification.json. The CPU ×4 command and subsequent reset completed, with 55 distinct rAF timestamps in the qualification sample. The previous Chrome 158.0.8127.38 version-stop remains in the earlier archive. In the new qualification, Browser.getBrowserCommandLine was unavailable without the automation flag, and that attempt is preserved as well. No browser flags or system preferences were changed to obtain the diagnostics.

## Comparison contract

Baseline 2b21e91bb0c05656c61cf00b2b518e388a6a0550, warm reuse f8f443652e3b893576cba68ce5b07a4062549b4f, staged correction 857332b23fdb8a6b0d64a71ff5006e55fa115dd0. Run-matrix.ps1 uses three rotated orders, fresh contexts, the same fixture, pinned native Chrome binary and CDP ×4. Timing records the first complete normal render submission and frame interval through the first following timestamp. Instrumented render wrappers report CPU observations, without direct GPU execution or physical display timings. Minimal mode omits nested CPU and WebGL wrappers. Detailed data is attribution evidence and is reported separately. A separate standing window retains the 40 distinct timestamp requirement within a six-second bound. Those standing frames do not enter the descent prefix. No formal M1 timing gate is evaluated here.

Controlled camera and time-2 PNGs and geometry signatures are captured outside each measured window. Exact pixel comparison uses decoded RGBA bytes. Geometry and texture object counts use Three.js telemetry and are not measured memory bytes. The audited immutable saved-world fields are hash, year and playback. Transient CloseUp patch state is recorded, and compared between variants at equivalent phases. The first comparison setup was stopped for an insufficient combined-window count. The next setup stopped because its fingerprint guard compared a missing pre-entry patch with the patch initialized on successful entry. Both attempts remain archived.

## Matched diagnostic results

Minimally instrumented medians, three observations per row, in milliseconds.

| Variant | Entry | Pending preparation | First callback | Submission callback | Trigger to complete submission | Longest entry interval |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Frozen | Cold | — | 553.3 | 553.3 | 611.2 | 567.2 |
| Warm reuse | Cold | — | 729.2 | 729.2 | 797.0 | 750.7 |
| Staged | Cold | 296.1 | 110.9 | 534.6 | 707.5 | 533.8 |
| Frozen | Warm | — | 98.4 | 98.4 | 224.5 | 116.8 |
| Warm reuse | Warm | — | 110.1 | 110.1 | 161.4 | 116.7 |
| Staged | Warm | 32.0 | 12.9 | 116.5 | 157.6 | 116.8 |

The staged capture shows two preparation callbacks per sampled entry and a shorter cold longest-interval median than either comparator. Individual comparisons vary and the staged longest cold interval reached 734 ms. Cold first complete submission took longer than for the frozen baseline median. Warm staged timing was similar to warm reuse. The first complete render callback is still a major cold interruption. No formal performance pass is established.

All six minimally instrumented matched triplets have exact decoded RGBA and geometry signature equivalence, plus matching saved-world and transient-patch fingerprints at equivalent points. Active resource counts were 28 geometries and two textures, and immediately after climb-out the frozen variant reported 17 geometries while each caching variant reported 27. Cold to warm cache geometry IDs remained the same for both caching variants and changed in the baseline. Full renderer disposal left the same resource counters in all variants, 16 geometries and zero textures. These counters alone establish neither actual GPU memory bytes nor complete GPU release.

Detailed attribution completed separately, with a Windows-safe served-source adapter. A failed insertion caused by checkout CRLF remains archived. The reissued detailed series has three observations per variant and entry class, and all 12 matched triplets across both series preserve exact RGBA, geometry and phase-matched fingerprints. All 36 entries provided at least 40 distinct timestamps in the independent standing window. Cold detailed medians for terrain construction were 81.1, 79.3 and 67.4 ms for frozen, warm-reuse and staged variants. Vegetation and fungi were 187.5, 170.0 and 142.7 ms. CPU-side first render submission was 362.6, 356.2 and 343.1 ms. These spans have separate boundaries from the callback totals and cannot be added to overlapping parent spans. They demonstrate substantial work remaining in the render callback without resolving driver versus GPU execution. Summary and raw nested timestamps are preserved. No changes to acceptance criteria or approved baseline identities.
