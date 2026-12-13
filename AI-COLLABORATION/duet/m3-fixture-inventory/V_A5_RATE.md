# tests/v_a5_rate.js: P-A5 r2 section 3 probe (CLAUDE-R378)

Written by duet as a developer under DIR-D399. Probe only: no product file changed.

- **Rate mode:** for each speed x1, x4, x16, x64, a fresh load paused, the fixture applied, Part 1's start checked (fixture sha256, step_, year), the speed set with the speed menu (`.fr-speed [data-x]`), Play pressed on `#play`. Every second it samples `__planet.step_` and the wall clock for SECS (180). It reports the mean completed steps per second over seconds 30 to 180, the narrowest 10-second window, page errors, and the projection against Part 1's steps.
- **Identity:** every animation frame checks that `__planet` is the same object, that `step_` never goes back, and at the end that the steps from load equal the clock's own counted steps (one half step allowed). An advance, if seen, must be Part 1's people and skill, with Part 1's step between the two frames that bracket it and the skill record's year equal to Part 1's.
- **Confirm mode:** one speed, from the fixture to the recorded advance, capped at 1200 s.
- **Any people (r2, CLAUDE-R405):** the watch also records the first new skills of every people whose skill record's year is at or after the load year, with the step and year, and logs them after each run. It judges nothing; it names an advance that lands on another people or after Part 1's step instead of reporting only "no advance".
- **Plant read-back (r2):** with `CONTROL=edited`, the first frame that has stepped reads the planted learning back. If the people no longer learns the planted skill and does not have it, "the planted learning held" fails, so a lost plant can no longer look like a plain run (CLAUDE-R401-F2).
- **Planted controls:** `CONTROL=stall` replaces `Clock.frame` after Play so nothing steps; the clock-advanced check must fail. `CONTROL=edited` sets the people's learning to the expected skill at 0.98 before Play; the advance comes far before Part 1's step and the step check must fail.

## ABACUS-R71 and the roamer divergence (r2)

ABACUS-R71 ran the three runs at 21abb50 on Windows, x64, 60 s. The stall control failed on the clock check as expected. The plain run (97.3 steps/s, 5955 steps) and the edited control (99.3 steps/s, 5979 steps) both saw no advance and failed on "no advance before Part 1's step".

The plain failure is real, not a watch defect. The watch reads people 16, and people 16 is Part 1's people (healers at step 5000, year 252). Part 1 stepped the world with `planet.step()` alone. The page steps it through `stepAll()` in loop.js, which after every whole step also runs that world's unwatched roamer (`roamerOf(planet).step(6)`, closeup.js `Roamer`). The roamer draws from the planet's own random stream (`Roamer.rand` is `P.rand()`) and runs a tile of brains that can have ideas and teach skills, so from the first step the page's world is a different world from Part 1's.

`pagepath.js` (here, run with Node 24 against a 21abb50 worktree) loads mature.s2w.txt through `tests/lib.js` `openFixture` and steps it four ways:

| Mode | Step path | Result |
|---|---|---|
| node | `planet.step()` only (Part 1's path) | healers on people 16 at step 5000, year 252 (`pp-node.txt`) |
| half | sliced half steps, no roamer | healers on people 16 at step 5000, year 252 (`pp-half.txt`) |
| roam | whole steps plus `Roamer.step(6)` | no healers in 5100 steps; people 16 learning spear (`pp-roam.txt`) |
| page | sliced half steps plus `Roamer.step(6)`, as `stepAll()` does for the watched world | healers on people 16 at step 9126 from load, year 338 (`pp-long.txt`) |
| page, edited | as page, with people 16 set to learn healers at 0.98 before the first step | healers at step 11 (`pp-edit.txt`) |

So on the page path Part 1's premise (healers at step 5000) does not hold: the emulation reaches it at step 9126, and the abacus runs stopped near 5960. The 9126 is the emulation's figure; a page run in confirm mode would show whether the page agrees (prediction: healers on people 16 between the two frames around step 9126 from load, year 338, if nothing else on the page draws from the planet's stream).

The edited control advances at step 11 in the emulation, but on the page it did not advance at all. Why is not yet known: something on the page may replace or reset people 16's learning between the plant and the first step. The r2 plant read-back check now reports it.

## Part 1 remeasured on the page path (r3, CLAUDE-R417)

`part1page.js` steps each fixture's one claimed world as `stepAll()` does (sliced half steps, then `Roamer.step(6)` per whole step) and records the first new skill of any people after load. The probe's PART1 table now holds these; the first Part 1 stays in it as nodeSkill, nodeSteps, nodeYear.

| Fixture | Page path (now expected) | Node path (first Part 1) | Evidence |
|---|---|---|---|
| mature | healers on 16 (Gripper) at step 9126, year 338 | healers at 5000, year 252 | p1-mature.txt |
| settled | healers on 16 at step 9222, year 237 | writing at 12198, year 299 | p1-settled.txt |
| realms | healers on 16 at step 9082, year 1731 | healers at 5867, year 1664 | p1-realms.txt |

All three land near step 9100 on the page path although their node figures differ widely; that is what was measured, not explained. The emulation assumes nothing else on the page draws from the planet's stream while the map view runs; MODE=confirm on a real page is the check.

## Runs (owner's PC through abacus, pin 21abb50 with this file copied in)

| Run | Command | Expected |
|---|---|---|
| stall control | `FX=mature SPEEDS=64 SECS=60 CONTROL=stall node tests/serve.js tests/v_a5_rate.js` | FAIL on "the clock advanced" |
| edited control | `FX=mature SPEEDS=64 SECS=60 CONTROL=edited node tests/serve.js tests/v_a5_rate.js` | PASS on "the planted learning held", then FAIL on "the advance is Part 1's" (an early advance); a FAIL on "held" names what removed the plant |
| short real run | `FX=mature SPEEDS=64 SECS=60 node tests/serve.js tests/v_a5_rate.js` | all PASS (about 5960 steps in 60 s, before step 9126, so no advance is expected) |
| page confirmation | `FX=mature MODE=confirm SPEED=64 node tests/serve.js tests/v_a5_rate.js` | PASS: healers on people 16 between the two frames around step 9126, year 338 |

The qualified Part 2 itself is the director's, on the Linux host. Part 2 is now judged against the page-path figures above.
