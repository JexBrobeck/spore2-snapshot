# R2 source map — pinned `15906d9d6eabf4a82be04e2616980b7f793bd9ab`

Repository: https://github.com/JexBrobeck/spore2-snapshot

| Path / source lines | Relevance |
|---|---|
| `buildings.js` 569–625 | houseStyle uses historical version (or fallback), default form and current class overlay; capOf explicitly represents several households per house. |
| `buildings.js` 706–803 | construction appends records without explicit persistent id or location, reuse/renovation updates dates, vacancy/ruin/footing states. |
| `buildings.js` 804–864 | ownership is family line, not individual household/person; summary excludes footing from ruin tally. |
| `buildings.js` 882–919 | ruined settlements aggregate records and resettlement reconstructs old footings without individual links. |
| `town.js` 19–144 | layout seeded by settlement and world, depends on viewport, count, roads, topographic flags; not permanent geographic truth. |
| `wealth.js` 73–186 | family-line ids, household weights, branching; aggregate demographics. |
| `folk.js` 54–65 | snapshot/year-dependent generated citizen names and keys. |
| `lives.js` 37–73 | tracked lives are saved and intentionally noncausal. |
| `saves.js` 137–169 | S2W decode, tagged JSON, gzip and migration. |
| `tests/lib.js` 1–38 | actual headless `openFixture`, `fp`, fixture restore path. |
| `tests/fixtures/settled.s2w.txt` | source blob `ade447c82c76a586f4e0829b33981a89130d2a92`, source extract included; host gate pending. |
| `tests/fixtures/settled.json` | recipe records 3 towns, summary year 45, fixture hash `b35d2399d43d9bce` (not recomputed here). |

## Explicit decision boundaries

Research projection is compatible with the R1 distinction between authoritative structures and presentation representatives, but cannot populate R1 without invented metadata. No legacy migration, stable building key, physical geometry, ownership reassignment, per-person dwelling allocation or simulation write is implemented. Exact site geography is a new future model contract, not data recovered from town.js.
