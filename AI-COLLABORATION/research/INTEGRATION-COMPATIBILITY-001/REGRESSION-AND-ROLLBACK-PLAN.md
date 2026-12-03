# Regression and rollback plan

## Before any proposed landing

Record exact comparison and candidate SHAs, clean or explicitly fingerprinted source, full diff scope, launcher and browser version, actual renderer, viewport/DPR, loaded fixture/synthetic save and exact commands. Freeze originals and report incomplete runs, expected failures and infrastructure errors separately. Confirm the test inventory and assertion counts before interpreting exit status.

## Gates

1. After host release run canonical and Atlas cold launches on 1400×850 and 400×850, and Atlas narrow 360×800 where its gate requires it. Use a clean Playwright context per launch. Observe the actual readiness condition, open and close the start screen and verify progression while playing. Use only synthetic/disposable saves, including reload/resume and world identity. Continue with M5 exact-pin readiness before broader environment qualification.
2. For changes to UI, exercise keyboard focus, modal behavior, actual pointer hit areas, pause combinations and cancellation before/after committing a world change. Verify save hold and wall-clock progression independently.
3. For world rendering changes, test original 3D, context loss and rendered-frame gates. Record console and page exceptions, selected body, stable paused clock, rendered matrices and sampled pixels. Test worker output and lifecycle, including stale response and replacement of a same-seed world.
4. For landscape, sample real emitted positions and indices over common genuine domains. Exercise boundary-only rebuilds, multiple neighbors and rebases, eviction and final shutdown. Distinguish authoritative field, triangulation approximations and seam disagreement. Require out-of-domain and altered-vertex negative controls.
5. For content use authentic fixtures and separately marked synthetic fixtures. Check organism admission, ground/water placement, observation usability, silhouette and motion, allocation bounds, stable IDs and no phantom organisms. Verify direct pixels separately from descriptors.
6. For performance rotate matched exact candidate runs. Separate diagnostic instrumentation and formal timing, report every observation and worst interval, preserve the original criteria, and account for all new preparation and readiness waits. Physical hardware and viewport emulation are separate. Retain all failures and document unavailable GPU timings.
7. Run applicable model and save regressions and compare stored RNG/authoritative state, including historical reference discrepancies without recutting. Mutation detections require a matched unmodified control and a unique PASS→FAIL assertion. Preserve calibrated runner provenance.

## Rollback

Stop promotion for startup, save identity, world-state, lifecycle or approved acceptance failures. Retain previous playable artifact and pin. Preserve affected fixtures and before/after evidence. For renderer failures return to the last qualified 2D/3D combination. For tooling failures return to prior runner by SHA. Test rollback on disposable save copies before exposing builds to users. No automatic downgrade of a save that has been written in another build, no adjustment to gate thresholds, and no replacement of historical evidence.
