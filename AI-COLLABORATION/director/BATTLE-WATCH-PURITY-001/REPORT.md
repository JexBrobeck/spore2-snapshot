# BATTLE-WATCH-PURITY-001 — AB-18 (DIR-D186)

**Finding** (Abacus AB-18, confirmed by GPT-6.2 as a P2 M1 row-5 defect): when a watched battle finished, `battleDone()` (places.js) wrote a record to `planet.battles` and an event into the defending town's history. Watching wrote to the world.

**Change** (places.js only):
- `battleDone()` keeps the replay's result in the presentation session (`fight.shown`) and writes nothing to the planet. `planet.fightLog` is left as the raid made it. Battle records already in old saves are kept; nothing is deleted after the fact. Nothing else in the code reads or writes `planet.battles`.
- The battle card says the replay is a reconstruction whose casualties are illustrative and that watching writes nothing.
- If the seed search could not reproduce the recorded winner (`fight.matched` false), the card says the recorded result stands.

**Test**: `tests/v_battle_watch.js`, registered in the full page tier at 400×850 and 1400×850. It uses the war-torn fixture, battle 1:
1. partial watch, then leave; full watch; Watch again ×2 (through the card's button), all driven by the page's own frame loop;
2. the replay is shown to advance (the fighters move) and to finish;
3. after every exposure the world hash, RNG hash and exact energy are unchanged;
4. `fightLog`, `planet.battles` and the defending town's events are unchanged;
5. 48 more steps of the watched world equal 48 steps of the never-watched world;
6. negative control: the pre-fix writes are restored in the page, and the purity check fails on `world`, `battles` and `events`;
7. an unmatched replay shows "The recorded result stands".

**Results** (Linux, qualified runtime node 24.23.0, acorn 8.19.0, Chrome):

| Pin | 400×850 | 1400×850 |
|---|---|---|
| candidate | 16/16 | 16/16 |
| main `2fa2022` (failing first) | — | 6/16: every purity check fails (world, battles, events change) and the 48-step continuation diverges (`aa8f5d98606b9856` vs `5f1e4652b3f1e48d`) |

Limitations: the `done`/`shown` checks follow the new session fields, so on main they fail by construction; the meaningful discrimination is the purity, continuation and negative-control rows. The run covers one fixture battle, a raid (`kind` from the fixture); host battles (`menA`/`menB`) take the same `battleDone()` path. The full page tier runs at merge.
