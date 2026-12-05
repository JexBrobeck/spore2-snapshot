# Stage B–C execution manifest

Authorized by DIR-D170. The parameter values and matrix are in the frozen PREREG. The synthetic core-model harness uses four fixtures: the same small and large habitat geometries for forager and farmer. The two capacity extremes are compared within each way. Ecology stays fixed; the harness calls the production settlement stage. Neither combat nor cross-lineage migration is scheduled, so guest and crossing fields are recorded with zero exposure. This is the synthetic B–C assay. The integrated Stage D campaign is outside this run.

Checkpoints are initial, 1, 5, 10 and 30 subyears. All 30 subyears are recorded and checked. N₀ is the initial U for these town-free fixtures. For the labelled hypothetical initial census, apply nearest-integer rounding to K for integer stocks and record raw K alongside U. The nondefault rates are passed only by the explicit harness.

Run from the candidate worktree with Node 24.23.0 on Windows. Command: node tests/t_settle_bc.js. The command writes results.json once. For replay, give SETTLE_RESULTS a new path. The output includes the full settings of every run.

## Recorded results

Harness revision: 431360c. Windows x64, Node 24.23.0. Stage B completed 16 runs. Stage C completed 40 one-factor runs and 36 interaction-control runs. All 2,760 post-initial subyears passed the stock invariants and P-before plus births minus deaths check. The targeted Stage A regression gate passed 59 checks.

Final P at subyear 30:

| Synthetic fixture | N₀ 1,000 | N₀ 3,160 | N₀ 10,000 | Hypothetical U = K | Stage C one-factor range |
|---|---:|---:|---:|---:|---:|
| Forager small | 961 | 2,426 | 4,652 | 660 | 1,381–3,036 |
| Forager large | 1,077 | 3,338 | 9,972 | 9,666 | 3,151–3,487 |
| Farmer small | 1,332 | 4,108 | 12,066 | 29,541 | 3,608–4,662 |
| Farmer large | 1,346 | 4,248 | 13,372 | 432,510 | 3,666–4,919 |

Every run founded one initial town and recorded 29 daughter-founding refusals. The party-size arms exercised first-town funding and the refusal threshold; they provided zero successful daughter-foundings. Guests and blocked crossings were zero with no cross-lineage exposure. Results contain the interaction rows, all annual records, and all registered checkpoints. The run left the frozen values unchanged.

The superseded Windows full-model comparison was interrupted during the main leg as directed. Linux Stage A qualification is the Director's run.
