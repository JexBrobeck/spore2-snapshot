# QA follow-up

## MODEL-001

The spending diagnostic now reports the sum of finite, numerical treasury outlays across categories and realms present at the observed endpoint, in household-years. `works.js` documents the unit for construction costs and the UI describes the treasury in household-years of tribute. Campaigns, relief, maintenance, court and wonders draw from the same treasury. The metric is cumulative as recorded, can include fixture history, and excludes realms absent at the endpoint. It is not the spending delta during the experiment. The original malformed records remain in `knockouts-partial-raw.json`. Five focused regression checks passed with `node tests/t_knockout_metrics.js`. The diagnostic is not used by acceptance predicates.

K5 reproduced all three M5 failures on canonical main `be6c61002f4231f6db05c97392319f75af8c4c7c`. The direct conquest/sack measure was zero for control and treatment in all five seeds. Realm size rose in one seed and walls fell in none. The direct outcome lacks control events in this sample. No model changes or threshold changes were made. Run `node tests/knockouts.js` with `TIER=full`, `ONLY=K5`, `SEEDS=1,2,3,4,5`, and durable `KO_RAW`/`KO_REPORT` paths. Archived raw, report and console. Other knockout outcomes and intermittent QA-002 remain open.

## PERF-004 profiling

At QA checkout `d768e6ae32b2344f3739f189c9506d6e21c7b5f6` on the M5 delivery, repeat the dynamic scenario through `node tests/serve.js <absolute-path-to-perf004-profile.js>` with `QA_CPU_PROFILE` pointing at a durable file. Windows and Chrome settings match the prior dynamic probe. The run exited 0. First system entry peaked at 600.8 ms and first descent at 367.0 ms in the profiled run. These are attribution observations.

Chrome's sampled CPU profile attributes 413.0 ms inclusive to `refreshTextures`, 408.1 ms to its `geoTexture` subtree, and 406.2 ms to `buildPixels` within that subtree. These nested times must not be added. Its `colourAt` subtree accounted for 299.5 ms. Sampled `createSurface` was 13.7 ms inclusive. Program binding and texture binding also appeared, but these CPU samples cannot quantify shader compilation, GPU upload, or presentation costs. The profile covers the complete scenario and does not align individual work samples to specific long intervals. Preserve the independent dynamic timing baselines.

## Gameplay and future criteria

On M5, normal breadcrumb and planet-card pointer clicks completed three round trips between Ixlo and Junren at both 400×850 and 1400×850. Both runs passed 6/6 with zero page exceptions. Home seed, year and step survived each return while paused. These switches used the 2D surface route. The earlier probe mistakenly targeted a hidden legacy System button; the timeout logs are retained. Test the 3D route and track texture/resource identity separately.

Future input testing should record whether the first eligible visible tap hits the expected target and separately measure eventual success, retry count and time to successful selection. Offscreen candidates do not constitute player taps.

The extended test then opened the home globe and enabled 3D by normal pointer click. It passed 7/7 at each viewport with triangle submission confirmed. This covers reentry to 3D after switching on the surface route.

For continuous terrain streaming, verify geographic and world identity across neighboring tiles, cancellation of stale loads on rapid reversal, seam continuity, bounded resident resources, and unchanged simulation state during paused traversal. For persistent settlements, track stable building and place IDs, location and occupancy across streaming boundaries, exit/reentry and save/reload. Check that visible buildings reflect saved records and that old saves retain supported behavior.
