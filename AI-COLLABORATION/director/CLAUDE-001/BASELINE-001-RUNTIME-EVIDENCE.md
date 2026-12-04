# BASELINE-001: runtime attribution evidence (Director, 2026-12-04 04:10 UTC)

Raw transcripts: `evidence/baseline-runtime/` (`ENVIRONMENT.txt` records binaries' sha256, V8, OS/arch, pins and fixture hash). Command: `node tests/run.js --only t_herds,t_knowhow,t_towns`, fresh process each run, unchanged source/fixtures/oracle.

| Runtime | OS | V8 | Pin | Exact-world checks (3) |
|---|---|---|---|---|
| Node 24.23.0 | Linux x64 | 13.6.233.17-node.66 | `61b09cd` run 1 | **PASS ×3** (`1738def7c7ddf5d5`) |
| Node 24.23.0 | Linux x64 | 13.6.233.17-node.66 | `61b09cd` run 2 (repeat) | **PASS ×3** |
| Node 24.23.0 | Linux x64 | 13.6.233.17-node.66 | `5011a3c` | **PASS ×3** |
| Node 24.22.1 | Linux x64 | 13.6.233.17-node.58 | `61b09cd` | **PASS ×3** |
| Node 22.23.5 | Linux x64 | 12.4.254.21 | both | FAIL (`944bcbfc8807cddb`) |
| Node 24.22.1 / 24.22.3 | **Windows** (Codex, `9041fe6`) | same V8 13.6.233.17 line | both | FAIL (`58b00dc47b11db82`) |

**Attribution:** the same Node 24.22.1 / V8 13.6 passes on Linux and fails on Windows, so **the Windows/Linux difference is environmental (OS or checkout), not the Node patch.** Separately, V8 12.4 (Node 22) differs from V8 13.6. Candidates for the Windows effect, for Codex to test: `core.autocrlf` line endings in checked-out fixtures or sources, `fs.readdir` ordering, or locale. The internal cause is not localized; nothing here claims it is.

This completes the auditor's matrix cell "Linux 24.22.1". The remaining cell is "Windows 24.23.0", plus a Windows run with `core.autocrlf=false`.
