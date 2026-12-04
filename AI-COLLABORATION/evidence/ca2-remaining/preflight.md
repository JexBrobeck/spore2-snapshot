# C-A2 evidence preflight

The test source was the clean tracked checkout at `c901ab89116c6135627f7c175d3f9ad5c46d5ec5`. The runner checks the commit and tracked status before starting. The host was Windows x64 with Node 24.23.0 and V8 13.6.233.17-node.66.

`full-tier.txt` records the historical C-A2 suite inventory. `run.cjs` removes the 13 suites already covered and executes each of the remaining 27 test scripts with `TIER=full` and `GAME` set to the pinned checkout. Two workers run the ordinary suites beside the five-seed knockout run. The runner records exit status, assertion counts, and a separate raw log for each suite. The knockout JSON files preserve the raw and reported results.

To repeat the run, place the runner and manifest at this path in a clean checkout of the pinned commit and invoke `node AI-COLLABORATION/evidence/ca2-remaining/run.cjs <empty-output-dir>`. Run `summarize.cjs` beside the output files, passing the prior Windows Node 24.23.0 merged knockout log from evidence commit `e0740b2` to compare the ordered PASS/FAIL lines and NUMBERS payload with seconds excluded.

See `suites.md` for the verdicts and `knockouts-comparison.json` for parity with the previous Windows run. Exact-world suites are outside this remaining inventory. Linux qualification is separate. The branch adds evidence files only.
