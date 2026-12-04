# C-A6 · BASELINE-RESOLVE-001

**Verdict: Not located.** The committed diagnostic did not reproduce its historical result under the reported Node version. BASELINE-001 stays open with no recut.

| Result | Check | Evidence |
|---|---|---|
| PASS | Matched historical inputs | b11e7f9, b63eb2e and 5011a3c all use mature fixture blob d64fbc662872278968007c6ea8f1107a77b6bde0 and SHA-256 a2649aaedbe243c39021ddd7540f4b156c9e5f415ec1cf597f4b2735a2af2bd6. |
| FAIL | Original diagnostic result | Both historical pins and canonical 5011a3c under Node 24.22.1 measured 58b00dc47b11db82 full and 9f6852e4b03a6e85 without the death archive. Canonical on Node 24.22.3 produced the same pair. All four diagnostic invocations exited 1. The historical report gave 1738def7c7ddf5d5 full and ecec09ef88056d09 without the archive. |
| PASS | Between-run parity | All serialized fields included in the digest matched across 20 checkpoints, spanning the initial state, first annual stages, yearly records, and final state. The raw state files record input identity, switches, persisted RNG data and checkpoints. |
| PASS | Comparison with 91170885 | Both canonical endpoints matched the archived canonical endpoint. The two historical endpoints differed only in the excluded ledger. The legacy deferred-start capture matches all four runs. A separate immediate start is now serialized before stepping. |
| GAP | Earliest divergence from the historical reported state | No historical raw tree associated with the reported pair was available. The matched reproduced trees contain no differing measured field or year to localize. The exact historical OS and full environment were unavailable. |

Run with PowerShell from the workspace root using `./ca6-evidence/run.ps1`. The official Windows x64 Node 24.22.1 executable was verified against the release SHA-256 list. The subsequent b63eb2e diagnostic was loaded unchanged against the b11e7f9 modules because the diagnostic file was not yet committed at b11e7f9. Raw diagnostic exits, field comparisons and state captures are in this directory. There were no edits to fixture bytes, expectations, application code or reference policy.

Runtime provenance: Windows x64 Node 24.22.1 was obtained from the official Node release archive at `https://nodejs.org/dist/v24.22.1/win-x64/node.exe`. The SHA-256 is recorded in `runtime-sha256.txt`. The evidence branch carries the runtime provenance and capture outputs.
