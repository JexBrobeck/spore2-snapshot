# SIM-THREAD-FEASIBILITY-001 — evidence index

Research and design only. 2026-12-10.

| Field | Value |
|---|---|
| base pin | `4dc39a828d4179ed114985a6391d5a3d6cd37180` |
| branch | `research/sim-thread-feasibility-001` |
| runtime used | none: no code was executed for this package |
| production files changed | none |
| existing files modified | none |

## What was inspected

Source at the pin, read only: `sim.js` (scheduling, step, snapshot and restore, RNG), `loop.js`
(tick, stepAll, endStep, handles), `clock.js`, `game.js` (system build and claim), `saves.js`
(capture, hold, queue, identity), `closeup.js` (Patch, Roamer, feedBack, agent cap), `lives.js`,
`persons.js`, `input.js`, `frame.js`, and the existing determinism and atomicity tests
(`tests/t_determinism.js`, `tests/t_exec_parity_a.js`, `tests/exec-parity-b-*.js`,
`tests/evidence/system-step-atomicity-001/`).

## What this record establishes

1. Which object owns each part of simulation state and time, with source anchors.
2. Ten concrete dependencies that block a Worker move, each with the smallest honest change.
3. A proposed command and frame contract, with ordering, epoch, staleness and failure rules.
4. A measurement plan with seven separated metrics and a protocol for each.
5. A bounded spike specification with exact equivalence and seven negative controls.

## What was not done

- No Worker was written. No page or browser was run. No timing, memory or transfer number exists.
- No production file, test runner, CI workflow, save format or integration branch was touched.
- No close-up or multi-world decision was made; both are left as explicit spike choices.

## Limits

- Windows reading only; no qualified Linux runtime.
- The scale envelope (50 to 75 visible creatures, desktop-first) was supplied with the assignment
  and was not found in the pinned tree; it is treated as a requirement.
- Line numbers will drift with later commits.

## Where the documents are

`research/sim-thread-feasibility-001/`: `README.md`, `SIM-AUTHORITY-INVENTORY.md`,
`WORKER-CONTRACT.md`, `SCALE-AND-MEASUREMENT.md`, `ACCEPTANCE-AND-SPIKE.md`, `RISK-REGISTER.md`.
