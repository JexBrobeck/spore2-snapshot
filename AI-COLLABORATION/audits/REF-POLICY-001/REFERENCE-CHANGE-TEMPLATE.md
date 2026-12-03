# REF-CHANGE-<ID> — <rule / reference>

Status: proposed / held / authorized rule only / expectation approved / verified / accepted / rejected.

| Field | Record |
|---|---|
| Issue and protected rule decision | |
| Exact base, rule-only candidate, scratch-control patch/hash | |
| Expected affected paths / direction; negative controls | |
| Independent execution and audit identities / dates | |
| Environment, Node/V8, OS, dependencies, clean source manifests | |
| Commands, tier, seeds, switches, durations, cwd and GAME | |
| Fixture paths, Git blobs and SHA-256; original inputs | |
| Initial typed state, pending work, clock, all RNG streams | |
| Old-oracle raw results (base/candidate/control) | |
| First divergent operation/field/time and causal explanation | |
| Downstream differences and unaffected checks | |
| BASELINE-001 exact parity (three assertions + diagnostic) | |
| New tests and paired discriminator results | |
| Proposed expectation decision / approving authority | |
| Separate expectation-only commit; final integration SHA | |
| Complete final execution evidence and audit | |
| Rollback and unresolved findings | |

## Per-reference table (one row per changed expectation)

| Suite / unique assertion ID / original file & line | Old committed expectation | Observed base | Rule-only result | Revert/control result | Proposed expectation | Independent justification | Raw evidence SHA | Approval ID |
|---|---|---|---|---|---|---|---|---|
| | | | | | | | | |

## Coverage register

List every expected suite; each actual result, exit status, passed/failed counts, assertion inventory and not-run/infra reason. Preserve original old-oracle failures. Record any added, missing, renamed or duplicate assertion. Record full model and page gates separately. Do not call exact inherited failure parity a green gate.

## BASELINE-001 guard

Expected 1738def7c7ddf5d5; measured 58b00dc47b11db82; without archive 9f6852e4b03a6e85; historical target ecec09ef88056d09; diagnostic exit 1. All three protected tests and frozen scenario unchanged. Actual independently observed: _____. If different or unrun, HOLD. Do not fill measured cells from the expected record.
