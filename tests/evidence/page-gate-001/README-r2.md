# PAGE-GATE-001 r2 — AUD-D211 harness conditions

Tests only: `tests/v_battle_watch.js`, `tests/v_save_safety_recovery.js`. No production change. Predicates preserved; setup predicate strengthened.

## Battle watch
- PG-A01: absolute 600 s wall ceiling beside the 15 s no-progress watchdog (maxTime 900 battle-s = 360 s wall at watch speed). Each exposure records `wait.end` (over / stall / past-maxTime / wall-ceiling) and `wait.ms`.
- PG-A02: each exposure records the battle object before the trigger and requires a NEW, unfinished one at time < 1 (`fresh.ok`) as part of the completion check (full watch and both Watch-again).
- PG-A03: the diagnostic frame callback (and any plant) is torn down in `finally`, on every path.
- Diagnostics read `fight.B.time`; no `B.t` reads remain.

| run | result |
|---|---|
| 430×932 | 16/16 (replays end `over` at 66 s, 99 s, 46 s wall; all `fresh.ok`) |
| 1400×850 | 16/16 |
| planted `BW_PLANT=frozen` (Battle.step no-op after trigger) | FAIL: full watch ends `stall` at 15.1 s (then the Watch-again wait throws) |
| planted `BW_PLANT=stale` (Watch again not pressed; finished battle still in hand) | FAIL: Watch again 1 and 2, `fresh.isNew=false` although `over`/`done` are true — the old predicate would have passed |

## Recovery setup
Setup now passes only when this backed import ended with the import panel closed (`outcome=imported`), the protected record's hash equals the exact pre-import world hash (polled up to 5 s), and the world was replaced. A refused import (`unbacked-offered`), a stale-world rejection (`world-changed`) or no outcome (`timeout`) fails setup and is named in the detail, separating application refusal from harness timing.

| run | result |
|---|---|
| 430×932 | 9/9 (twice) |
| 1400×850 | 9/9 |
| planted `RC_PLANT=stale` (an earlier backup of another world exists; this import never runs) | FAIL setup: `outcome=timeout`, prior record 8b6e…≠ pre 9db9…; dependent checks fail with it |

Plants are env-gated (`BW_PLANT`, `RC_PLANT`) and never set by the runner. Chromium, Linux, Node 24.23.0.
