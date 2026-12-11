# PERSIST-001 Windows execution: text-readable audit export (derived, not a rerun)

- **Source:** Abacus's packet, branch `abacus/persist-001-windows-run-99d1a7b`, commit `e08248c7029f264d4915133bc6ed168fd6c46e2a`, path `evidence/persist-001-windows-run-99d1a7b/run/`.
- **Integrity check:** the Director cloned that commit fresh. `run-SHA256SUMS` (sha256 `2c442af092953377390953b7caee6bb1829ec7b3b870de961ef87cbfbf4c2b18`) verifies 2403 of 2403 files and is byte-identical to the copy the Owner relayed. A copy sits beside this directory.
- **Derivation:** `derive.py`, the Linux script plus one change: `desktop-verdicts.json` is added to the "other" records when present. Command: `python3 -I derive.py run run-SHA256SUMS out`. No simulation was run and no original file was changed.
- **Derivation output:** `pairs 48 all-equal 48 receipts 718 receipt-mismatch 0 attribution 0 performance 432`.
  - The desktop arm has no attribution records and no instrumented performance variant (frame-only, passive and original only), as in run.js.
- **Contents:** the same files and meanings as the Linux export at `../../persist-001-linux-execution-99d1a7b/audit-export/README.md`. `records/other-00.ndjson` also carries `desktop-verdicts.json`.
