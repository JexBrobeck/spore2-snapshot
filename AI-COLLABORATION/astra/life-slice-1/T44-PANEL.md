# T44 · Shoreline cohort panel

## Design before scoring

The pinned study code and `tests/life-slice-1/shore-panel.mjs` in this commit define the exploratory series. Start from a clean checkout and run `node tests/life-slice-1/shore-panel.mjs NEW-FILE.ndjson` outside the repository. Preserve the first exception with the state and stop. The planned comparisons follow SPEC-LIFE-001 §7. A short engineering run during development used seed 1 for eight annual exchanges at the reference setting. The primary question is whether environmental pressure changes the reproductive history while the appearance code is absent.

Take all integer world keys 1 through 24, region 100, 48 paid intervals per ordinary year, 100 generations, one founding cohort per run. Keep 25–48 unopened. Each year three sites can receive one offspring apiece at intervals 4, 9 and 14. No replacement draws. The resident set is at most three parents and three young. After first exposure, temperature and resources are held fixed to remove climate noise. These are model inputs, separate from the live planet.

| Condition | Thermal difference | Flow axis | Food mass | Energy | Water in Q16 units | Mutation |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Reference | 3 | x | 295 | 2140 | 102400 | on |
| Cold | 15 | x | 295 | 2140 | 102400 | on |
| Scarce | 3 | x | 148 | 1070 | 51200 | on |
| Crossflow | 3 | z | 295 | 2140 | 102400 | on |
| Copies | 3 | x | 295 | 2140 | 102400 | off |

Use the same addressed stream for each pair. Adult opportunities depend on the share of a finite supply intercepted by paid exchange sites, transport, water, heat, maintenance costs and earlier reproductive payments. Hatching transfers 384 mass, 2600 energy and 2 water. One of eight proposal draws copies without editing. Otherwise a bud instruction can change its reach, rate, tissue mixture, timing or branching. Store the old and new value including neutral outcomes. No label, supplied visual class or complexity score is in this decision. A 48-rule, 128-zone, 64-interval or four-depth rejection costs an opportunity. Never reroll it. Stop a study cell if its cumulative technical rejection rate exceeds one percent. Near means at least 116 potential zones or 44 rules.

Report completed generations, proposed and paid births, technical stops, empty sites, ecological losses, retirement and terminal founder counts by condition. Retain every seed and its paired differences in viable young and ecological losses relative to reference. Count the pairs with a different sequence of annual surviving **founder counts**, using each pair's full record including truncation. Report offspring whose paid graph differs from the observed parent at birth among surviving annual recruits. Compare site positions, parent ordinal, mass and rule number using identical coordinates. This includes environmental effects. Do not infer that a particular edit caused the difference. An edited locus present means it produced a surviving site. Its absence does not mean the edit had no effect.

Each track entry stores young counts in Shore, Current, Reef order plus surviving rows. Each row is id, parent id, founder index, age, number of sites, lost mass, heat spent and a parent-comparison flag. Audit the conservation ledger at every year end and early stop. Preserve the complete event counts, closed histories, counts of zero opportunities, and the terminal digest even for extinctions. The run has no practice or invention system. No test of substrate friction, full G2, Safari, deep time, persistence, independent novelty or scaled populations is claimed. A change of current is a flow intervention only.
