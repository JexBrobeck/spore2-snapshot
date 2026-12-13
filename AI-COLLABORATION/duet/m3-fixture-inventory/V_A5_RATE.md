# tests/v_a5_rate.js: P-A5 r2 section 3 probe (CLAUDE-R378)

Written by duet as a developer under DIR-D399. Probe only: no product file changed.

- **Rate mode:** for each speed x1, x4, x16, x64, a fresh load paused, the fixture applied, Part 1's start checked (fixture sha256, step_, year), the speed set with the speed menu (`.fr-speed [data-x]`), Play pressed on `#play`. Every second it samples `__planet.step_` and the wall clock for SECS (180). It reports the mean completed steps per second over seconds 30 to 180, the narrowest 10-second window, page errors, and the projection against Part 1's steps.
- **Identity:** every animation frame checks that `__planet` is the same object, that `step_` never goes back, and at the end that the steps from load equal the clock's own counted steps (one half step allowed). An advance, if seen, must be Part 1's people and skill, with Part 1's step between the two frames that bracket it and the skill record's year equal to Part 1's.
- **Confirm mode:** one speed, from the fixture to the recorded advance, capped at 1200 s.
- **Planted controls:** `CONTROL=stall` replaces `Clock.frame` after Play so nothing steps; the clock-advanced check must fail. `CONTROL=edited` sets the people's learning to the expected skill at 0.98 before Play; the advance comes far before Part 1's step and the step check must fail.

## Not yet run

The cloud host duet works on cannot download Playwright's browser, so none of this has run yet. The syntax check passes (`node --check`). The runs below go to a host with Chrome (the owner's PC through abacus or its Claude Code session), at the frozen pin 21abb50 with this file copied in:

| Run | Command | Expected |
|---|---|---|
| stall control | `FX=mature SPEEDS=64 SECS=60 CONTROL=stall node tests/serve.js tests/v_a5_rate.js` | FAIL on "the clock advanced" |
| edited control | `FX=mature SPEEDS=64 SECS=60 CONTROL=edited node tests/serve.js tests/v_a5_rate.js` | FAIL on "the advance is Part 1's" |
| short real run | `FX=mature SPEEDS=64 SECS=60 node tests/serve.js tests/v_a5_rate.js` | all PASS, advance at step 5000 |

The qualified Part 2 itself is the director's, on the Linux host.
