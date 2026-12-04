# Windows vs Linux divergence: Linux side (Director, 2026-12-04)

- `linux-node24.23.0.jsonl`: `tests/cal/divergence_dump.js` from `codex/baseline-divergence` `75e9b8c`, run on Linux x64 Node 24.23.0. Final digest `1738def7c7ddf5d5`; traced and uninstrumented digests match.
- **Compared with Codex's `windows-node24.23.0.jsonl`:** rows 0–10 are identical in every group, lineage and RNG field. **The first difference is row 11 (successful step 11), and only in `groups.towns`.** No RNG, climate, cover or brain field differs at that row.
- `towns_dump.js` (same loader and stepping as `divergence_dump.js`) writes the full canonical `p.settlements` at rows 10, 11 and 12. **On Linux, rows 10 and 11 are identical** (hash `f5989373…`) and row 12 changes. So on Windows something in a town changes at step 11 that doesn't change on Linux.
- **Next (Codex):** copy `towns_dump.js` into `tests/cal/` of a `c901ab8` checkout, run it on Windows Node 24.23.0, and push the JSON. A field-by-field diff of row 11 names the exact town field, which points at the operation.
