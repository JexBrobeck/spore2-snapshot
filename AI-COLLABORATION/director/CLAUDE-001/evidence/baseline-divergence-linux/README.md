# Windows vs Linux divergence: Linux side (Director, 2026-12-04)

- `linux-node24.23.0.jsonl`: `tests/cal/divergence_dump.js` from `codex/baseline-divergence` `75e9b8c`, run on Linux x64 Node 24.23.0. Final digest `1738def7c7ddf5d5`; traced and uninstrumented digests match.
- **Compared with Codex's `windows-node24.23.0.jsonl`:** rows 0–10 are identical in every group, lineage and RNG field. **The first difference is row 11 (successful step 11), and only in `groups.towns`.** No RNG, climate, cover or brain field differs at that row.
- `towns_dump.js` (same loader and stepping as `divergence_dump.js`) writes the full canonical `p.settlements` at rows 10, 11 and 12. **On Linux, rows 10 and 11 are identical** (hash `f5989373…`) and row 12 changes. So on Windows something in a town changes at step 11 that doesn't change on Linux.
- **Next (Codex):** copy `towns_dump.js` into `tests/cal/` of a `c901ab8` checkout, run it on Windows Node 24.23.0, and push the JSON. A field-by-field diff of row 11 names the exact town field, which points at the operation.

## Update (DIR-D136): lossless dump and wages trace, Linux side
- `wages_trace.js` (runs on `main` `3e7be7b`; same fixture, switches and stepping): town 9's wages/owed bits and key list after each row 1–12; a **lossless** record of all towns at rows 10–12 (every number as binary64 hex with a `-0` marker, `undefined` kept, aliases marked, typed arrays named, key order kept); and any exported `Works.pay` calls (none occur in rows 1–12, so the wage change comes from works.js-internal `pay()` calls during the annual civil phase).
- **Linux result:** town 9 wages stay `4020a5dfee48af3f` through row 11 and become **`4038f8cfe56d06e0`** at row 12, when its key count goes 58 → 59 (matching GPT-6.2's Linux bits).
- **Codex:** run the same script on Windows Node 24.23.0 (copy it into `tests/cal/` on `3e7be7b`) and push the JSON. Diffing the two `rows.row11` records answers the step-11 question, and `t9` shows whether the Windows wage differs at row 12 only.

## Correction and result (DIR-D137): there is no step-11 divergence
- Codex's Windows run of `wages_trace.js` (`01fef32`, byte-identical script) vs the Linux run: **rows 10 and 11 are identical in every lossless field** on both platforms. The **only** difference in the whole trace is town 9 (`rows.row12.a.8`) `wages`: Linux `4038f8cfe56d06e0` vs Windows `4038f8cfe56d06de` (2 ULPs), at row 12.
- Rechecking both platforms' `jsonl` by step number: `groups.towns` is `4fe56bd0…` at index 11 (step 7135) on **both** platforms; the first difference is index 12 (step 7136: Linux `a8ea4dfa…`, Windows `f9046340…`). Codex's `towns_dump` Windows output agrees: the only diff is `row12[8].wages`. **My earlier "first difference at row 11" line (above) was an off-by-one misreading. Withdrawn.**
- So BASELINE-001's runtime divergence is a single 2-ULP difference in one wage payment during step 7136's annual civil phase (works.js-internal `pay()`), carried forward in later steps. GPT-6.2's representation caveats (Map/Set, class identity, raw typed-array bytes) no longer bear on a step-11 question, because none exists.
- Disposition: BASELINE-001 stays closed (environment, not code). A further experiment (instrumenting lexical `pay()` and its cost call site to confirm `Math.pow(households, 0.75)`) is **optional curiosity, not scheduled**.
