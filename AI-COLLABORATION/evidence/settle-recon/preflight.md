# SETTLE-001 population reconnaissance preflight

Base c901ab8, branch codex/settle-recon. Reproduce from the repository root with `node AI-COLLABORATION/evidence/settle-recon/recon.cjs`. The captured run used Windows x64 Node 24.23.0. Git records the evidence commit identity and file line counts. The only changed directory is this one: the script records measurements, both CSVs preserve raw ratios and totals, inputs.json records hashes and runtime, and checks-final.log contains the command's verdicts.

**PASS** all five fixtures at 0, 1, 5, 10 and 30 calendar years, plus mature 28 and wartorn 27. The 27 fixture rows and 38 lineage rows record actual calendar, geological and step counters. The fixture denominator sums the populations of the lineages with towns, once each. DM-E05 is settled headcount divided by that population and DM-E07 uses the sum of recorded food targets. A missing target contributes nothing to the sum and is counted separately. In particular, year-zero zeros represent unavailable targets in these fixture saves.

**PASS** observed and uninstrumented mature continuations have identical authoritative fingerprints after one year. Catchments use the positive-food, habitat-matched disk at the most recent settlement update for extant towns whose targets were computed there. Overlap counts unique productive tiles used by at least two towns within the row's scope. At year zero only a saved-state reconstruction is possible. None of these saves held recorded targets, so zero measured overlap at year zero has no retrospective coverage.

| Fixture at +30 y | DM-E05 | DM-E07 | Productive overlap tiles |
|---|---:|---:|---:|
| settled | 2.663 | 3.023 | 44 |
| mature | 3.265 | 3.625 | 35 |
| wartorn | 2.398 | 2.515 | 23 |
| realms | 3.395 | 3.641 | 109 |
| ancient | 2.419 | 2.629 | 43 |

At the playtest horizons, mature +28 was 3.030 / 3.521 with 34 overlapping tiles, and wartorn +27 was 2.283 / 2.435 with 20 overlapping tiles. These are descriptive measurements, with no tuning or population scaling applied.

**PASS** protected-path diff is empty against c901ab8 outside this evidence directory. No browser, exact-world qualification, further seeds, or model tuning was attempted. The missing historical targets are an evidence gap. Audit the c901ab8-to-evidence delta for state observation, denominator correctness, catchment geometry, and raw coverage.
