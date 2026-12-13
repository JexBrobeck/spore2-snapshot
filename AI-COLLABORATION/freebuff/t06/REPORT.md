# T06 — phone deep-time speed

CLAUDE-R398 part 6. Base `f6e7f825` (next/build-2). Branch `freebuff/deeptime-speed`.

The simulation step was profiled at x64 on the mature and realms fixtures at 430x932 with
`CPU=4` and `CPU=1` in `tests/serve.js`, and the hottest paths were made cheaper without
changing the arithmetic. Nothing was merged.

## What changed

`sim.js`, in `Planet.step`:

- the radiation loop reads its arrays and its settings once, and each tile's height once;
  the two heat-capacity factors `DT/C` and `1 + DT*B/C` are found once a step instead of per tile;
- the east-west mixing and the ocean-current loops step to the next tile without a modulo;
- the water cycle's wind belt, uplift and storm fit depend on the row alone, so they are
  worked out once a step instead of eight times (once per sub-step);
- a tile with no rain this sub-step adds exactly zero from the rain term, so its `exp` is skipped.

Every change is a hoist or an index rewrite: the same numbers, in the same order.
No random draw moved, no array changed type, no formula changed.

## Steps per second, fixed 480-step run (10 batches of 48)

| Profile | Fixture | Before | After | Change |
|---|---|---|---|---|
| CPU ÷4 | mature | 32.0 steps/s (31.23 ms a step) | 37.6 steps/s (26.62 ms) | +17.5% |
| CPU ÷4 | realms | 23.3 steps/s (42.85 ms) | 30.9 steps/s (32.40 ms) | +32.6% |
| CPU ÷1 | mature | 173.8 steps/s (5.75 ms) | 204.7 steps/s (4.89 ms) | +17.8% |
| CPU ÷1 | realms | 125.2 steps/s (7.98 ms) | 163.4 steps/s (6.12 ms) | +30.5% |

The clock's own measure at x64, on the production frame path (the number the Time panel
shows), moved less, because the frame also draws and the clock stops each frame at its
12 ms budget:

| Profile | Fixture | Before | After |
|---|---|---|---|
| CPU ÷4 | mature | 20.6 steps/s, reached x5.1 | 20.3 steps/s, reached x5.1 |
| CPU ÷4 | realms | 13.7 steps/s, reached x3.4 | 11.3 steps/s, reached x2.8 |
| CPU ÷1 | mature | 128.7 steps/s, reached x32.2 | 152.4 steps/s, reached x38.1 |
| CPU ÷1 | realms | 82.1 steps/s, reached x20.5 | no reading (the probe logged 0) |

Run-to-run noise on this measure is large: the same after code read 23.4, 21.2 and 20.4
steps/s for mature at CPU ÷4 in other runs. The fixed-step table is the reliable one.

## The result is byte-identical

The fixed 480-step hash is the same before and after, for both fixtures:

- mature `1afcd6bbcf64b453`
- realms `e60884d5e503bf91`

`TIER=full node tests/t_determinism.js`: 6 passed, 0 failed both sides; NUMBERS identical:
`det.y1 f4b435e53184f26e`, `det.y10 15032a9d18b078b3`, `det.y100 601f8514ed51123e`.

`TIER=full node tests/ref_planets.js`: 62 passed, 0 failed both sides (seeds 7, 12 and 42);
NUMBERS identical except its `seconds` timing field (450 s before, 330 s after).

Logs of every run are in `evidence/`.

## Found but not changed

The remaining step cost is the water cycle's eight sub-steps (about 40% of the step), the
unwatched Roamer's `Patch.step` (about 15%) and the year's work (about 13%). Further gains
there need either fewer sub-steps, a different animal-neighbour search or a change to
`Math.hypot`, and each of those changes a result. They stay out of this branch.
