# COLLAB-001 — VISUAL-002 M1 frozen evidence checkpoint

Frozen SHA: `2caed7592d12c417c87a0affb346bd037c8e2f56`

## Regression

- Full campaign: 36/40 suites; 697 checks passed, 4 failed.
- Unchanged reference mismatches: `t_herds`, `t_knowhow`, `t_towns`; expected `1738def7c7ddf5d5`, actual `58b00dc47b11db82`.
- `knockouts`: unsuccessful execution with no result line after 1066.4 s; preserve as environmental/tooling disposition, not a confirmed model regression.
- Focused seven-suite subset: 175/175 passed.
- Rendered-frame diagnostics: 43/43 passed.
- Browser surface gates: 26/26 passed at 400x850 and 1400x850.

## PERF-001 matrix

Three 10-second samples per condition, Intel UHD Graphics 630 / ANGLE D3D11 / Chrome 158.

| Condition | R1 p99 | R2 p99 | R3 p99 |
|---|---:|---:|---:|
| 2D paused | 17.5 ms | 17.0 ms | 17.1 ms |
| 3D paused | 17.5 ms | 17.2 ms | 17.3 ms |
| 2D playing | 100.5 ms | 100.2 ms | 100.1 ms |
| 3D playing | 33.4 ms | 17.1 ms | 33.5 ms |

Two failed external audit utilities are preserved in `C:\tmp`: `codex-perf-matrix-r3.js` and `codex-trace.js`. Their Node syntax errors are audit-tool failures, not performance measurements.

## Evidence

Primary folder: `C:\Users\Brendan\AppData\Local\spore2-audit-deps\evidence\visual-002-m1-2caed75`

Contains fresh C1 high/low, D1, D2, D3, D5 plus submitted-frame JSON, D6, D8, phone descent/tile, M2, and browser-gate captures. Historical failures remain in earlier sibling evidence folders and are not qualifying frozen-SHA evidence.

## Outstanding

- Browser trace awaits independently reviewed standalone utility from Freebuff.
- Controlled memory lifecycle and transition timing remain pending.
- D4 and authentic D7 remain incomplete; D7 must not be staged by mutating world state.
- Physical mobile hardware remains unverified.
