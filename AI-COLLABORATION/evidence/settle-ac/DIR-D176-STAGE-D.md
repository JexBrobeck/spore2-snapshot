# SETTLE Stage D · DIR-D176

This is the isolated CORE-MODEL experiment authorized by SPEC-SETTLE-001 §13. The experiment uses the accepted A–C production pin `ce61a55`, the preregistered production parent `051d63b` for the baseline, and the candidate with DEMOG off for the reverted control. The rule, defaults, fixtures, reference hashes and A–C results are unchanged.

## Reproduce on the qualified Linux runtime

Use the pinned runtime in `tests/REFERENCE-RUNTIME.json` (Linux x64, Node 24.23.0, V8 13.6.233.17-node.66, Acorn 8.19.0). Run from the Stage D checkout.

```sh
git worktree add --detach ../settle-d-reference 051d63b
node tests/t_settle_d.js ../settle-d-reference ../settle-d-evidence
node tests/run.js --full --only t_loadorder,t_settle_landing,t_settle_transactions,t_settle_resume,t_settle_a,t_settle_sack,t_settle_exposure,t_settle_d_controls
```

The last command selects the mechanism and mutation controls. Run the qualified shared full tier separately for ST-A26. The matrix accepts a new output directory and the five checked-in fixture names only. It records its environment and exits 2 when the host is unqualified and the assertions pass. A true assertion failure exits 1.

## Measurement

- **Inputs and D-1.** The harness verifies byte equality against the baseline fixtures and copies the bytes to `originals/`. Each arm independently restores the selected current Planet. All arms finish the saved, in-flight legacy year job with DEMOG off before entering the experiment. The enabled arm's manifest records exact as-loaded observations and exact post-job observations separately. Reconciliation leaves the latter town sizes intact, assumes founding-lineage ancestry, and records only initialized U as initialization. Lineages without a mapped density keep their unmapped status. Eligible lineages without towns still activate through the ordinary production path if they qualify later.
- **Arms and checkpoints.** Shipped fixture pace is retained. Each arm advances through 1, 5, 10 and 30 calendar years after the common checkpoint 0. Baseline and reverted compare complete save-tree SHA-256 and the game save hash for the current Planet, together with exact planetary RNG words and the rain/wind arrays. Enabled starts diverging at the authorized initialization. A diagnostic observer records subsequent demographic transactions without changing their results.
- **Per-lineage diagnostics.** Arm records include K, unavailable/verified-zero classification and stale way, P, U, native and guest stocks, targets, settlement fraction, donor maximum, founding counts and gate, ordinary births and deaths, exceptional deaths, transfers, boundary attempts, retirements and reconciliation assumptions. Counts are cumulative. Land eligibility is measured before site selection. Maritime eligibility begins at the funding gate after viable arrival. Gross ordinary flows are model diagnostics checked against each lineage's net census transition. The independent arithmetic oracle remains the hand table in `t_settle_exposure`. Unmapped populations have unknown census values. Observed opportunities without exposure have zero counts.
- **Bands.** Year-30 headcount and town-count ratios are diagnostic individual-world checks against 0.5×–2×; the five fixtures do not estimate the 70–90% population-level coverage targets. P/K is reported where defined to retain the large separation between territory capacity and local settlement scale.

## ST-A01–A26 evidence map

| IDs | Evidence and scope |
| --- | --- |
| A01–A03 | Matrix ancestry budget/carry checks at subyears and stock invariants at checkpoints. Independent arithmetic in `t_settle_exposure`. |
| A04–A08 | `t_settle_a`, `t_settle_landing`, and `t_settle_exposure` drive first and daughter funding, 69/70, guests, site failure, alternate donor proximity and ledger identity. |
| A09–A14 | Productive territory exposure, registered growth/debit/replay controls, verified-zero loss and recovery with recalculated rank. Matrix records actual township stocks and targets. |
| A15–A18 | `t_settle_sack`, `t_settle_transactions`, `t_settle_a`, `t_settle_exposure` and the stale-capacity and split controls. The matrix records exposure to each exceptional stock transaction; general calamity, civil and ecological behavior is covered by the shared model tier. |
| A19–A20 | Clean paired paces 1/2/5/10/30 and accelerated replay control. `t_settle_resume` verifies OFF_TOWNS and disabled state. |
| A21–A23 | Legacy load rewrite control, disposable manifest, interrupted-save continuation in `t_settle_resume`, and actual founding/migration ledger entries. Reconciliation and founding-funding amounts are recorded by the harness alongside ledger identities; the existing land-founding ledger has no headcount field. |
| A24–A26 | Matrix baseline/reverted state and RNG, enabled differences and production-path controls; qualified shared tier and pinned reference assertions retain the final qualification verdict. |

The seven registered mutants are unbounded target growth, missed donor debit, insufficient people, repeated donor budget, stale capacity after cover loss, duplicated U on split and silent load-time rewriting. `t_settle_d_controls` runs every defective case alongside a passing clean twin. The authorized supplement's additional mixed-ancestry and migration mutants remain in `t_settle_exposure`.

## Windows characterization

All 15 arms ran through year 30. Baseline and reverted matched in state and RNG at all 25 checkpoints, including the five starting states. The mechanism selection passed 89 checks, including all seven registered mutants and the clean recovery/rank check. The matrix was run on Windows Node 24.22.3 with Acorn 8.19.0 and reported ENV-MISMATCH for the Linux pin.

| Enabled fixture | Towns, start → 30 | Town headcount, start → 30 | Max native donor | Eligible / affordable / refused / successful |
| --- | ---: | ---: | ---: | ---: |
| Settled | 3 → 10 | 523 → 4,256 | 1,623 | 13 / 13 / 0 / 7 |
| Mature | 9 → 10 | 5,522 → 7,417 | 737 | 2 / 2 / 0 / 2 |
| Wartorn | 14 → 15 | 7,379 → 10,744 | 804 | 56 / 56 / 0 / 2 |
| Realms | 18 → 30 | 10,225 → 15,533 | 1,162 | 50 / 50 / 0 / 12 |
| Ancient | 12 → 13 | 7,389 → 9,915 | 316 | 30 / 9 / 21 / 1 |

Settled exceeded 2× on both band diagnostics. The other four fixtures remained within both. The integrated run exposed four settled and three realms refugee transfers, all within lineage. It exposed zero mapped/unmapped crossings, guest residents, or demographic retirements. The synthetic controls cover those paths independently. At year 30 a mapped lineage had K between about 670,598 and 172,751,882 across the five enabled runs, so the territory-to-settlement scale difference remains visible.

This package reports the experiment. Production activation remains a separate decision.
