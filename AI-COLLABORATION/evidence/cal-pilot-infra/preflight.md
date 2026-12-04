# CAL-PILOT throughput preflight

Base c901ab8, branch codex/cal-pilot-infra. The evidence commit records candidate identity and the file-by-file line counts. Under tests/cal the delta adds the Rev 2 planning template, separate six-arm manifest, runner, matrix, controls and usage notes. This folder adds cost CSV, per-attempt metadata and JSONL, checkpoint hashes, the five-cycle resume checkpoint and this report. The protected-path comparison is empty outside the added runner and evidence files.

Reproduce with `node tests/cal/pilot-throughput-matrix.js <new-directory>` and `node tests/cal/pilot-throughput-controls.js`. The captured host used Windows x64 Node 24.23.0. Six separate serial arm processes used one manifest seed each. Every arm recorded 10, 50 and 100 cumulative model cycles. These are engineering timings on c901ab8, with no calibration judgments.

| Family, 100 cycles | Wall s | CPU s | Peak RSS KiB | Bytes/cycle |
|---|---:|---:|---:|---:|
| N-E | 39.19 | 37.80 | 129812 | 28200 |
| F-L | 46.58 | 43.70 | 139128 | 44805 |
| F-S | 57.85 | 53.56 | 203952 | 43832 |
| F-M | 59.53 | 53.31 | 203608 | 46185 |
| F-W | 70.01 | 61.03 | 197252 | 51109 |
| F-R | 68.82 | 62.00 | 208740 | 55995 |

At 100 cycles the median was 0.587 wall seconds/cycle and the worst was 0.700. Raw 10-, 50- and 100-cycle costs are in throughput.csv. Timings include trace and snapshot writes after initialization. They give a local engineering estimate only.

- **PASS CP-A07** F-M instrumented and uninstrumented runs have identical authoritative digest, planet RNG and clock at ten cycles.
- **PASS CP-A08** synthetic ledger control records exactly the two observed events and their recorded cause; out-of-scope appends and post-detach events add no trace records.
- **PASS local checkpoint control** F-M censored at five cycles, then resumed to the same digest, RNG and clock as the uninterrupted ten-cycle arm. This exercises Windows resume; qualified CP-A09 remains incomplete.
- **PASS CP-A12** 18 measured rows at the requested endpoints. TIMEOUT and CENSORED attempts were retained, and the strict mode recorded ENV-MISMATCH (exit 2).
- **INCOMPLETE CP-A02 / ENV-MISMATCH** Windows is outside the exact-world qualified environment. Actual pilot metrics, denominator validation, ecological interventions and EXTINCT and ERROR live cases were not exercised.

Audit the runner's identity, status and resume checks, observational fidelity and raw cost arithmetic. Scope is infrastructure and throughput only. All committed fixtures, simulation code, thresholds and reference expectations remain the same.
