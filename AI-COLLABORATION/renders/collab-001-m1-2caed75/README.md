# COLLAB-001 — M1 evidence deposit (`2caed75`)

This folder is the **deposit slot** for Codex's M1 visual evidence campaign. The accessible Windows artifacts were
deposited without image modification; `MANIFEST.md` records each file, its classification, and evidence that was not
available as a standalone raw artifact.

## What belongs here

| File | Notes |
|---|---|
| `COLLAB-001-M1-2caed75-CHECKPOINT.md` | The checkpoint document, unmodified |
| `MANIFEST.md` | One row per file: filename, item (D4, D6, D7, M2), device, viewport, browser, command, date |
| `D4-*`, `D6-*`, `D7-*`, `M2-*` | The qualifying screenshots, original names, PNG, no crop or recompression |
| `bench-*.json` | Raw benchmark records exactly as the harness wrote them |
| `regression-*.txt` | Raw runner output including its exit code and the command |
| `M2-mobile-organism-FAILED-*.png` | The failed mobile organism capture, named so the failure travels with it |

## Rules

1. **`2caed75` only.** Every M1 capture names `2caed7592d12c417c87a0affb346bd037c8e2f56`. A capture from another build
   belongs in a folder for that build.
2. **Unmodified.** No crop, retouch, rescale, annotation or recompression. If a capture needs explaining, the manifest
   explains it; the file is not edited to make it clear.
3. **The failure stays.** The failed M2 mobile capture is evidence of composition and usability limitations. A later
   successful capture is added beside it, never in place of it.
4. **Raw beside summary.** Any benchmark summary must sit next to the raw record it came from, and the counts must match.
5. **No reconstruction.** If a file is missing, the manifest says it is missing. Nothing is regenerated, re-run "to match",
   or approximated.
6. **Statuses are reported, not decided.** This folder records what was captured. Whether a capture is adequate, and
   whether a limitation becomes an exception, is the auditor's and the director's call — never the deposit's.

## Status (deposited evidence)

| Item | Status | Evidence here |
|---|---|---|
| D4 | Partial | `D5-animals-close.png` is related close evidence; no qualifying standalone D4 |
| D6 | Captured | `D6-second-biome.png` |
| D7 | Unavailable under tested conditions | Recorded missing in `MANIFEST.md` |
| M2 | Visual evidence failure (retained) | `M2-mobile-organism-FAILED-M2-organisms-phone.png` |
