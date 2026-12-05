# EXEC-PARITY stage A — exact-pin Linux qualification of `codex/exec-parity-a@d95da7f`

Run by the Director, 2026-12-05 ~00:25 CST, on Linux x64, Node v24.23.0 (`/opt/node24230/bin/node`, sha256 `20cde0b1…5ec7`), V8 13.6.233.17-node.66, Acorn 8.19.0: the pinned runtime in `tests/REFERENCE-RUNTIME.json`. Commands exactly as `tests/evidence/EXEC-PARITY-A.md` (with `--output`), in a detached worktree at `d95da7f`.

**Result: qualified.** All three invocations exit 0 (no ENV-MISMATCH; `referenceMismatch: []`). State, RNG, both execution envelopes and the terminal-only controls match at 0/48/480 successful steps for realms, mature and living.

**Cross-platform:** all nine game save hashes are identical to Codex's Windows table (Node 24.22.3): realms `2dbfffd1679a74a1` / `7da15705576833bc` / `76496b2d8bbba1df`; mature `4e9dd1f366a4f4ba` / `89e2d61c333982e6` / `307c6746a9a0e6e2`; living `456ba776eb040e76` / `eca4abe3fb7c0fe4` / `0eba78ca69ba8ac5`.

Files: `ep-a-linux.log` (full stdout incl. `git rev-parse`, versions, node and fixture sha256), `ep-a-{realms,mature,living}.json.xz` (retained authority graphs, envelopes, controls; xz-compressed, sha256 of the uncompressed JSON in `SHA256SUMS`).
