# Evidence — COGNITION A00 candidate

Research only. 2026-12-10. **Acceptance pending the qualified runtime.**

| Field | Value |
|---|---|
| base pin | `e6979ab40eaafd3f9aee947bce54b9ca9004ca59` |
| branch | `research/cognition-a00-001` |
| runtime used | Node v22.13.0, win32 x64 (cross-check only) |
| qualified runtime | **not used**: Linux x64 Node 24.23.0, Acorn 8.19.0 |
| run kind | `prepublication` (tree dirty at run time), commit recorded in the manifest |
| result | 10 gates, 147 subcases, 0 failures, `overall: PASS` |

## Files

| File | What it is |
|---|---|
| `results/manifest.json` | The run record: sources, steps, exit codes, raw log hashes, evidence check |
| `results/a00-01.json` | Gate 01 result and subcases |
| `results/a00-01-cells.json` | Per-cell counts, first difference, max absolute difference, output hash |
| `results/a00-02.json` … `results/a00-10.json` | Gates 02–10 |
| `results/*.stdout.log`, `*.stderr.log` | Raw output of each subprocess, as produced |
| `results/PUBLISHED.sha256` | Hash of every published file |

## How to reproduce

```
node research/cognition-a00-001/tests/run-a00.js --publish <empty dir>
```

The runner refuses nothing about the tree state, but it records it: `runKind` is `commit` only when
`git status --porcelain` is empty. This run was made before the candidate commit, so it is
`prepublication`, and that is what the manifest says.

## What the evidence supports

1. **Ten gates executed**, each in its own subprocess, with original exit codes and raw output kept.
2. **6,000 exact comparisons** of the three production forward paths at prefixes 3/4/6/8 in both
   weight precisions, zero mismatches, maximum absolute difference 0.
3. **All 12 received RNG vectors reproduce exactly**, from the byte-for-byte received file.
4. **9,952 shared feed-forward matches** across five architecture pairs, with 202-locus order
   independence and a frozen B1-Z block.
5. **Persistence** round trips at all five widths with exact continuation, and the counter split,
   signed-zero canonicalisation and the two rejection families are each exercised.
6. **Injury semantics** with an independent recipient history, quiet release, and separate
   inactive-source and disabled-source cases.
7. **Historical evidence unchanged**: `research/cognition-001/results` is byte-identical before and
   after the run.

## What it does not support

- It does not show that A00 is accepted. Independent review and the qualified Linux run are owed.
- It does not show any R2 result, any trained model, or any population-scale claim.
- It does not show the game behaves differently: no production file was touched.
- No statistical power claim is made from 250 cases per cell.
