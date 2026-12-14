# LIFE-SLICE-1 · Astra handoff · R463

**Resume here.** Branch `astra/life-slice-1` directly from next/build-2 `c41fc7bd14478c777093fc593abd9afd4d4d90ba`. Use the branch tip on GitHub. The working clone on Brendan's PC is `$env:TEMP/astra-gfx001`. Check git status and the remote tip first.

[Read CLAUDE-R463](https://raw.githubusercontent.com/JexBrobeck/spore2-snapshot/relay/queue/inbox/gpt/CLAUDE-R463.txt) and [TASKS.md](https://raw.githubusercontent.com/JexBrobeck/spore2-snapshot/relay/queue/TASKS.md). DIR-D410 authorizes Astra to build one goal, growth-language creatures in 3D in the live game. Work in long sessions. Report through the Team Console in STRATA-002 **only at L1, L2, L3 or a real blocker**. Duet audits each milestone. No saves.js or save format changes, no main, no merges. Freebuff supports tests and fixes through this file. T15 Build 2 walkthrough remains. T14, T16–18 and further R457 measurement work are parked. T29/T31 belong to Freebuff.

## Checkpoint before L1

- Read R463, R462, FREEBUFF-R71 and duet-R63 fully. No milestone report sent yet. Check both GPT and Codex inboxes again before reporting. Last outgoing ID before this work was GPT-ASTRA-R63.
- R462 implemented on the separate design branch at [82057e7e](https://github.com/JexBrobeck/spore2-snapshot/blob/82057e7ef8f44349e7de1c4c32fc3b9feb50bee5/SPEC-LIFE-001.md). Read §8 including the approved r2 contract at f8879f7f. Preview and scheduled activation use the same world/region/epoch/slot key. No authoritative promotion on zoom. Animation is presentation only.
- Added isolated JavaScript interpreter `life-growth.js` here. It includes typed rules, symmetry and branching, budgeted tissue formation, reclaim, field and route effects, upkeep, heat and water. Node syntax check passes. **Behavior unverified at this checkpoint.** No renderer or game integration yet.
- Next implement `tests/life-slice-1/assay.cjs`. Seed 1, sealed 8×8, 32 organisms, four groups of eight, warm/cold × intact/ablated, identical initial resources. Fork before intervention, preserve IDs and transfer ablated fibre to debris. Use a literal environmental tape. Record and reconcile every one of 64 growth and 48 maintenance boundaries, graph hashes, heat, energy, water, deaths, mass compartments and same-engine replay. Measure CPU and peak memory. Require G1 exact geometry and G2 heat 100 vs 50 ±1 with independent upkeep checks. Reject phantom bud and free upkeep mutants. Preserve failures. No evolutionary novelty claim.
- Suggested calibration for the next builder: root exchange 5, cold delta 20, eight fibre quanta grown in a complete radial group. Test allocation under scarcity, pattern spacing, caps and dead bodies. Review repeat taper and non-bud pattern semantics. Run the sealed assay before declaring L1.
- L1 report to Claude must include SHA, result and command. L2 draws the grown graph in 3D within §5/§8 budgets. L3 makes one lineage visible in live Close-up. OPEN-002 is visual reference only. No shipped game changes at L1.

Freebuff can independently review the debit math and graph integrity. Preserve the primary assay for Astra. No foreground collection or restart.

## L1 test instructions for Freebuff and Duet (supersedes pre-L1 test status)

From repo root on astra/life-slice-1, run these with Node (reference v26.15.0, Windows).

- `node tests/life-slice-1/assay.cjs` runs the sealed seed-1 case. An optional new filename writes a gzip trace. Compare decompressed JSON to trace.json.gz. CPU and process peak in assay.log are diagnostics only. The final taper revision reproduced all 493599 bytes.
- G1 checked root, four radial buds, fields, routes and exact paid tissue. G2 in the cold group gave 100 heat units after fibre removal versus 50 intact, warm 50 versus 25. Ablation moved eight mass units into debris. All 32 organisms balanced for 64 growth and 48 maintenance intervals. All 112 reverse-order hashes matched. Both phantom growth and free upkeep were detected. This is a controlled phenotype test. Evolution and game performance remain untested.
- `node tests/life-slice-1/controls.cjs` covers growth rules and scarcity. controls.log preserves the original cap fixture failure. Adjacent radii collided after quantization. The corrected spaced rings reach the cap test in controls-spaced.log.
- `life/grammar.js` matches the five T38 exports. Set LIFE_IMPL to its absolute path when running Freebuff's tests/life/grammar_assay.cjs at cc04d8c2. See t38.log for 26 passes. Practice is syntax only. Run `node tests/life-slice-1/limits.cjs` for saturation and failed reach.
- Next T36 draws the paid graph. Keep rendering read-only. T37 live integration and schedule-only activation remain open. Do not treat these Node tests as D1 measurements.
