# PERSIST-AUD-01 — text-readable audit export (derived, not a rerun)

- **Source:** the retained evidence of the qualified Linux execution at harness `99d1a7b`. The durable archive is `evidence-archive/persist-001` at `eb89066f9be133ad3580e066095caccb7ae4a104`. Original per-file digests are in `../EVIDENCE-SHA256SUMS`.
- **Derivation:** `derive.py` (included). Command: `python3 -I derive.py EVIDENCE-LINUX EVIDENCE-SHA256SUMS out`. It runs no simulation and changes no original file.
- **`records/*.ndjson`:** every purity (96), attribution (144), performance (576) and control/order/identity record, complete and at full precision. Each line is `{file, sha256 of the original file, record}`.
- **`purity-pairs.csv`:** one row per cell, original against instrumented. Columns cover trajectory equality (probe fields removed, as in run.js `compare`), first completion, checkpoint counts, saved-state equality, reload and Roamer comparisons, the bank-plant control, and `all_comparisons_equal`.
- **`purity-checkpoint-receipts.csv`:** 718 checkpoint comparisons. Each retained .gz was decompressed and its content re-hashed. The CSV gives the declared digest, the recomputed digest, the gz-file digest, and equality.
- **`attribution.csv`:** all scalar fields flattened (overhead, frameOverhead, resolution, resolved, attributionValid, failed, and the base/timed/passive/frameOnly blocks).
- **`performance.csv`:** each trial's summary scalars and `invalidReasons`.
- **`support-by-cell.csv`:** trials and invalid trials for each cell and variant, with reason counts.
- **`EXPORT-SHA256SUMS`:** digests of every export file.

Derivation output: `pairs 48 all-equal 48 receipts 718 receipt-mismatch 0 attribution 144 performance 576`.
