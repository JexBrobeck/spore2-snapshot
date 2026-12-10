# R2a evidence packet — delivery record

**Research only. Instrument validation. No training, no architecture comparison, no superiority
claim.**

## Pins

| Pin | Value |
|---|---|
| Base: accepted A00 implementation | `de7ba31eb2b5a4642b3dbd4a1467e3eaf33949f8` |
| R2a implementation | `c10076ad5b00058a7738ad0ef351fd56aa6e8d70` |
| Publication | the commit that adds this packet |
| Branch | `research/cognition-r2a-001` |

The accepted A00 implementation is unchanged since the base pin: `git diff --name-only
de7ba31eb2b5a4642b3dbd4a1467e3eaf33949f8 -- research/cognition-a00-001` is empty, and the gate
checks it. The six accepted dependency files are pinned by canonical hash in
`research/cognition-r2a-001/fixtures/r2a-dependencies.json`.

## Contents

| File | Contents |
|---|---|
| `results/manifest.json` | execution identity, runtime, 24 source records, per-step records |
| `results/r2a-01.json` … `r2a-04.json` | the four gate records |
| `results/*.stdout.log`, `results/*.stderr.log` | raw output of each gate subprocess |
| `results/PUBLISHED.sha256` | the declared inventory of this packet |

## Execution identity

- Disposable execution copy: 24 files exported with `git show c10076a:<path>`, no `.git`.
- Copy hashed before and after execution; verified unchanged; removed after the green run.
- Copy receipt: `60e4eeca9732bb38c34cecf01c6d724dc5da3e8d21548ca932277762a1da81c1`.
- Runtime: Node v22.13.0, win32 x64. `runtimeQualified: false` — platform is win32, not linux;
  node is v22.13.0, not v24.23.0; no glibc identity. **A qualified Linux run is still owed.**

## Result

Four gates, 66 subcases, all PASS.

| Gate | Subcases | Key measured facts |
|---|---|---|
| R2A-01 | 16 | 3072 episodes; exact 128/128 labels per cell; 96 independently built matched comparisons accepted; 4 no-information controls accepted |
| R2A-02 | 27 | 16 ceiling checks; 4096 decisions scored; the informed latch is 1.0 at every delay and the ceiling is refused for it by name |
| R2A-03 | 12 | 12 clean cells, 60 clean detector runs; 5 one-line plants, 5 named detections; 1 zero-edit no-op, 0 detections |
| R2A-04 | 11 | 6 dependency pins, 24 source records with pinned object ids, 21 changed paths, all inside the R2a tree |

## Verify

    node research/cognition-r2a-001/tests/verify-evidence.js AI-COLLABORATION/evidence/cognition-r2a-001/results

Read-only. The run that produced this packet reported `ok: true` with 13 declared and 13 actual
files, no changed, missing or unexpected entries.

## What this packet does not show

It does not show that any architecture is better, that a trained network finds the latch, that the
task resembles the production ecology, or that a Windows run is a qualified runtime. The task is a
new research instrument; the recurrent latch is a hand-set known-answer control. R2b is not started.
