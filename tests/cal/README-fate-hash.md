# Death-archive hash diagnostic: what is committed here, and why

`fate_hash_cause.js` explains why `t_herds`, `t_knowhow` and `t_towns` measure `1738def7c7ddf5d5` where their stored
reference world hashes to `ecec09ef88056d09` (baseline at `38da612`, recorded in `AI-COLLABORATION/MODEL-GATE-BASELINE-108.md`).

It is committed for the same reason as `select.js` and `select-baseline.json`: the baseline states the cause, and the
experiment that demonstrates it must be re-runnable rather than described. The other scripts in this directory are
developer diagnostics and stay untracked.

## Reproduce

Run from the game directory. No `NODE_PATH` and no installed packages are needed; this diagnostic uses only the game's
own modules:

    node tests/cal/fate_hash_cause.js

The run takes a few seconds. The world is the one the three suites hash: the mature fixture grown 10 years with every
leap switch off. It is hashed twice from the same state — as it is, and with `planet.deadLines` deleted — and the archive
field is put back before the process ends. The world itself is not restored: it stays grown. Exit code 0 means the death
archive alone accounts for the difference; the script sets exit code 1 and says so if it does not.

## What it establishes, and what it does not

It establishes that the mismatch is the death archive entering the snapshot, not a change in what the simulation does:
removing that one field reproduces the stored reference bit for bit. It does **not** decide whether the reference
constants should be re-cut — that is a separate, dated change to the three suites, and it has not been made.
