# WORLD-PERSISTENCE-001 R5 — Autonomous citizen agency

**Status:** isolated research candidate, 2026-12-03. Author-generated evidence, independent review pending. No game source, canonical save format, simulation rule, reference hash or gate changes. No production integration authorized. The owner authorized R5 research; this experiment deliberately uses a fixed synthetic cohort rather than implementing population-wide gameplay.

## Question and result

Can persistent individual identities have causal needs, resource competition and reciprocal social behavior while execution is sliced independently of presentation? Yes, within the small rule system exercised here. R5 preserves an exact copy of R4's ledger and places a new deterministic agency layer over an isolated, frozen population snapshot. All 27 R5 checks and 40 original R4 checks pass on Linux Node 22.16.0. Twelve offline scale runs (1,000 / 100,000 / 1,000,000 slots; 1,000 / 10,000 slots per pump; two fresh processes per combination; four epochs each) agree on the final fingerprint within each population size. This does not establish real-time browser performance or convincing human behavior.

## Run locally (no packages or network needed)

From this directory, with Node 22+ (verify also on project Node 24):

```sh
node --test tests/agency.test.mjs
node --test reference/r4/tests/population.test.mjs
node tests/settled-scenario.mjs
node tests/experiment.mjs
```

Capture new outputs in a separate independent evidence directory, not over `evidence/`. The last command creates twelve serial child processes and retains all slice timings; it should be coordinated with the host owner before native execution. Verify `SHA256SUMS` first (Linux `sha256sum -c SHA256SUMS`, or compare each hash with PowerShell `Get-FileHash -Algorithm SHA256`). No external dependency installation needed.

## Model and contract

- The R4 `Population` supplies world-scoped IDs, living/dead status, settlement, lineage, family and occupation. `Agency` copies its serialized ledger; edits to the caller's ledger cannot change the experiment. The cohort cannot grow, migrate or die during R5. Deceased slots stay present but do not act.
- Each living citizen has integer hunger, energy, isolation, one mutual bond, last action and denial reason. Initial needs are deterministic from world and ID, or explicitly supplied for a matched scenario. Priorities choose eat, rest, socialize, work or wait. Occupation 1 is a synthetic food-producing role, not an existing game occupation code.
- An epoch reads only committed state and rotates the first claimant by epoch modulo lifetime slots. Each settlement has shared stock, job slots and a storage cap. One meal costs one stock unit. A completed work action produces three units, usable only next epoch. Work reservations and food consumption cannot exceed available capacity. Overflow is reported as waste. Fixed within-settlement partners must both choose social action independently to strengthen a symmetric bond.
- `begin()` starts an unpublished epoch; `pump(maxSlots)` processes at most 1–10,000 lifetime slots. `person`, `observe`, `resources`, and `last` expose detached committed records, not draft state. A barrier swaps buffers and publishes group results only after every slot is visited. `cancel()` discards the pending plan without changing committed causal state. Retrying writes every slot again. The caller must drive the scheduler; there is no background worker or timer.
- Save is an offline research boundary, not S2W. `WPI5` contains a versioned header, exact R4 snapshot, six committed bytes/slot and SHA-256. Restore rebuilds indexes and draft state. Mid-epoch save is refused; cancel/restart is explicit. The previous epoch summary is diagnostic and is not serialized. Checksum detects accidental damage; it does not authenticate untrusted input. Structural checks are limited, not a full hostile-import audit.

## Evidence

See `RESULTS.md` for measurements and interpretation, `SOURCE-MAP.md` for pinned authority boundaries, `INDEPENDENT-REVIEW.md` for the proposed review protocol. `evidence/` preserves original test logs, independent-of-game experimental output, stderr, and the fixture-derived scenario. `reference/r4/` holds byte-identical source, fixture and test copied from the delivered R4 package; the duplicated `prototypes/population-r4.mjs` and `fixtures/settled-extract.json` match exactly. `evidence/r4-regression-repack.txt` is a second regression execution against the packaged copies.

## Limitations and decisions

No evolving neural networks, language model, dialogue, navigation, individual inventory, multi-party social graph, inheritance of personality, realistic economic price formation, labor contracts, health, aging, reproduction, migration, death from hunger, durable event journal, or player possession. Needs and action rates are illustrative hypotheses, not calibrated human biology. A fixed partner is not a spouse or kinship inference. Rotating slot order is deterministic but not a proof of fairness. All lifetime slots are scanned every epoch, including deceased slots. Pump units are bounded, not elapsed time; initialization, index rebuild, serialization, census and whole-epoch completion are not frame-bounded. The snapshot copies the full ledger, so typed-array byte counts are not process memory. The experiment has at most 128 resource groups; it is not a planet-wide settlement scheduler. One million citizens here means one million simple state machines, not one million neural networks. No production authority adapter or time-unit mapping is defined. R5 cannot feed back into canonical wealth, persons, lives or other models without a deliberate model-authority decision.

## Archival instructions

Suggested branch `research/world-persistence-001-r5` from canonical `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`, under `research/world-persistence-001-r5/`. Keep original archive files byte-identical; `.gitattributes` disables text normalization within the package. Check for an existing branch, do not overwrite a divergent remote, publish only this research directory, and report exact parent/head and diff scope. Archive does not accept the research. No merge, schema change, threshold change or integration.
