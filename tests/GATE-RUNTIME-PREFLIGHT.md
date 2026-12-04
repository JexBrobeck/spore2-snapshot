# GATE-RUNTIME-001 candidate preflight

The qualified exact-world runtime is Linux x64, Node 24.23.0, V8 13.6.233.17-node.66 and Acorn 8.19.0. Use the dependency version and search order in REFERENCE-RUNTIME.json. The Acorn pin matches the Director's qualified run at 1b08e92. The gate also records the actual Node binary SHA-256 and the manifest keeps the original reference binary SHA-256. Both binary hashes are provenance only. Qualification compares platform, architecture, Node, V8 and Acorn version.

- Run `node tests/preflight-gate-runtime.js` from the candidate checkout for the fixed 61b09cd containment comparison. This candidate-only check is outside the full suite and planted runs.
- Run `node tests/t_gate_runtime_controls.js` for the negative controls. The aggregate runner reports both FAIL and INCOMPLETE when both occur, with exit 1 taking precedence. Empty selections and runs with zero checks exit 2.
- Run `node tests/run.js --only t_climate,t_slices,t_health,t_saves_model --planted` for the paired plants. The selected simulation suites exercise the same scratch tree, before and after the plant. Credit requires the matched control to pass the named assertion and the mutant to fail it. A crash, environment skip, inherited failure or containment check supplies no credit.
- On qualified Linux run `node tests/run.js --full --only t_gate_runtime,t_loadorder`. GR-A01 and GR-A04 require the actual qualified environment. When it is unavailable, the suite names both checks as skipped and exits 2 unless another assertion genuinely failed.

The committed exact-world hash, fixture files and diagnostic are preserved.
