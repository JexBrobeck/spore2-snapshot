# DIR-D173 supplemental SETTLE A–C exposure

This supplement addresses SET-BC-F01, SET-BC-F04 and SET-BC-F05 from the combined audit. The 92 runs and 2,760 subyears published at `29332ae` remain the original B–C matrix. Its `results.json` Git blob is `72a507c079bb1a1594b2d01064ba753800b30341`. This package adds controlled mechanism exposure. Stage D remains held for the Director.

## Natural expansion under the production target

`tests/t_settle_exposure.js` starts each 24-subyear arm with the default unsettled cohort and no towns. The 43×15 contiguous habitat has land, NPP 1, established cover and clear sites. The forager has pottery at quality 0.675 and the farmer has farming at quality 0.25. These are fixture skills consumed by the existing local-food calculation. The production target, default demographic rates, F = 35 and the 70-native threshold apply throughout.

The harness drains `Planet._settlementDemography(true)` once per year. Its production preparation sets town targets, `Demog.subyear` applies vital events and local transfers, and `growSettlements('active')` advances founding. No resident stock is seeded or increased by the harness in either productive arm. Each first town is founded from U with 35 natives. Each daughter transfer is measured at the funding boundary and checked for donor −35, daughter +35, unchanged lineage P and a founding ledger entry. The seed and ecology are controlled; this demonstrates exposure on productive territory and leaves prevalence in representative worlds open.

| Territory | Food targets by town ID | Max natives before daughter preflight | Eligible / affordable / successful | First daughter | Further subyears |
| --- | --- | ---: | ---: | ---: | ---: |
| Forager | 80, 80, 37, 80, 55 | 77 | 15 / 4 / 4 | 7 | 17 |
| Farmer | 135, 135, 62, 135, 94, 94, 94, 135 | 131 | 13 / 8 / 8 | 7 | 17 |

An eligible attempt is a lineage-year with an existing town meeting the production fullness rule (at least 85% of target) and room under the town cap. An affordable attempt has an adopted donor with at least 70 natives. A success also reaches a viable site, transfers the party and creates a ledgered daughter. The counts exclude first-town founding. The first daughter donors had 71 and 118 natives, respectively.

| Territory | Lineage-wide K | P at year 24 | U at year 24 | Residents at year 24 |
| --- | ---: | ---: | ---: | ---: |
| Forager | 4,809,510.74 | 3,375 | 3,089 | 286 |
| Farmer | 215,210,385.74 | 4,012 | 3,315 | 697 |

The lineage capacity and local settlement scale still differ substantially on these synthetic territories (SET-BC-F02). The original interaction rows include deterministic repeats (SET-BC-F03). Legacy census reconciliation (SET-BC-F06) remains outside this supplement.

## Threshold and production migration

The controlled founding cases use the same open site and production target 80. A 69-native donor refuses and a 70-native donor pays 35. A town with 35 natives and 35 guests also refuses. Both refusals leave ancestry stocks and U intact, increment the refusal counter once and ledger the refusal against the donor.

The migration fixture relocates a foreign haven within flight range in a fresh wartorn world and supplies a deterministic campaign sack outcome. The actual path is `growCivil → Society.year → conquer → sackPopulation → migrate`. The source has 296 natives before the sack. The loss ledger records 30 deaths, and 40 of the 266 survivors move into the receiving town's guest pool. From immediately before to immediately after flight, world totals by ancestry are 266 and 6,459 in both snapshots. The 80 host natives remain in the host pool and both U pools are unchanged during flight. The remaining 226 source natives return to their own U on abandonment.

The legacy twins start with one unmapped town and one mapped town. Both route directions reach the real migration guard. Stock snapshots bracket the transfer decision, after any sack deaths and before abandonment. Each direction records one `migration-blocked` entry with source and destination IDs, zero `migrated` entries and one `blocked.sack` increment on the mapped lineage. Both population buckets and both observed town sizes are unchanged across the blocked transfer.

| Planted defect | Detection on the same fixture |
| --- | --- |
| Missing donor debit | Daughter and ledger still appear. Lineage P increases by 35. |
| Insufficient natives | The 69-native twin wrongly founds a daughter even though aggregate stock still balances. |
| Guest-funded party | The 35-native/35-guest twin wrongly founds. Native ancestry gains 35 and guest ancestry loses 35. |
| Migration counted as death | The transfer ledger still appears. The refugee lineage loses 40 extra people. |
| Refugees rewritten to host ancestry | The transfer ledger and global P balance. The source lineage loses 40 and the host gains 40. |
| Allowed mapped/unmapped crossing | Both directions wrongly move stocks and ledger success. The mapped counter stays zero. |

Every planted run is paired with a passing clean run. Planting is confined to test-scoped callbacks or methods restored at the end of each case.

## Independent mixed-town arithmetic

The receiving town continues with the actual 80 host natives, 40 refugees and the two post-sack U pools. The continuation isolates this town from other host towns and controls the town target to expose both local transfers. Capacity is unavailable in both subyears. The fixed default birth multipliers are 0.03275 (host forager) and 0.04 (refugee farmer). Baseline mortality is 0.03. Each allocation below uses the start-of-subyear weights and largest remainders. Tuples are ordered as (U, town bucket). The test compares the measured post-vital state on a copy with the target absent, then compares the full target-enabled state with the table.

| Subyear and ancestry | Start | Raw births → allocated | Raw deaths → allocated | End carries (birth, death) | After vital events | After local transfer |
| --- | --- | --- | --- | --- | --- | --- |
| 1 host | (20, 80) | 3.275 → (1, 2) | 3.00 → (1, 2) | (0.275, 0) | (20, 80) | (23, 77) |
| 1 refugees | (226, 40) | 10.64 → (8, 2) | 7.98 → (6, 1) | (0.64, 0.98) | (228, 41) | (230, 39) |
| 2 host | (23, 77) | 3.55 → (1, 2) | 3.00 → (1, 2) | (0.55, 0) | (23, 77) | (17, 83) |
| 2 refugees | (230, 39) | 11.40 → (9, 2) | 9.05 → (8, 1) | (0.40, 0.05) | (231, 40) | (231, 40) |

In subyear 1, the town has 121 people after vital events. Target 101 sends five people out, allocated three host natives and two refugees. They enter their respective U pools. Derived size is 116 and lineage totals are 100 and 269. In subyear 2, the town has 117 after vital events. Target 141 draws six from host U into the native pool. Refugee U and guest identity are preserved through settling. Derived size is 123 and lineage totals are 100 and 271. The expected values are literals derived from this table. The test never calls `D.flow()` to compute expected results.

## Reproduction

Run `node tests/t_settle_exposure.js` for the 17 supplemental checks and the full numerical observations. The suite is registered in the full model tier.

The targeted full-tier selection below passed 81 checks across seven suites on Windows (Node 24.22.3, V8 13.6.233.17-node.63 and Acorn 8.19.0). The Director will run the exact-pin Linux tier on the final candidate.

```
node tests/run.js --full --only t_loadorder,t_settle_landing,t_settle_transactions,t_settle_resume,t_settle_a,t_settle_sack,t_settle_exposure
```
