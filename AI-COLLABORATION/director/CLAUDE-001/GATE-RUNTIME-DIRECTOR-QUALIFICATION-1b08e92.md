# GATE-RUNTIME-001 `1b08e92`: qualified-runtime execution (Director, Linux)

Environment: Linux x64, Node 24.23.0, V8 13.6.233.17-node.66 (binary sha256 `20cde0b1…35ec7`, matches the manifest), acorn 8.19.0 via `NODE_PATH=/tmp/ac/node_modules`. Transcripts: `evidence/gate-runtime-1b08e92/`.

| Check | Result |
|---|---|
| `t_gate_runtime.js` | 9 passed, exit 0 |
| **GR-A01** `run.js --only t_herds,t_knowhow,t_towns,t_loadorder` | **PASS, exit 0**, environment `qualified:true`; all three exact-world hashes = `1738def7c7ddf5d5` |
| **GR-A04** planted wrong expectation in `t_towns.js` (scratch copy) | **exit 1 (FAIL), not ENV-MISMATCH**: correct |
| **GR-A02** Node 22 | **exit 2**, exact-world assertion SKIP/ENV-MISMATCH before execution, 4 behavioural checks still pass |

## Findings (P3, fix in this candidate before merge)
- **GR-F1:** `tests/reference-runtime.js` detects acorn with `require('acorn')` only, while `t_loadorder.js` also tries `/tmp/ac/node_modules/acorn`. Without `NODE_PATH`, the qualified Linux runtime was declared `acorn:null` → ENV-MISMATCH even though `t_loadorder` found acorn. One shared resolver, documented in the manifest (e.g. `npm i --prefix /tmp/ac acorn` or a pinned dev dependency).
- **GR-F2:** with the planted expectation (`…d6` in `t_towns.js`), the failure line printed `expected 1738def7c7ddf5d5, measured 1738def7c7ddf5d5`. The exit code is right, but the message shows the manifest value instead of the expectation actually compared. The FAIL text must print the real expected and measured values.
