# CLAUDE-R364 part 1: the base merge

Main `21abb50b13cd59fc2c147c20161c0e650763c529` is merged into `next/build-2` as the merge commit
`150b3857`, from the packet pin `cc7bf55f`. No conflicts. Nothing was resolved by deleting a test: the merge brings
`tests/v_recovery_stale.js` from main (the M1 oracle test) and adds the oracle record and its evidence under
`AI-COLLABORATION/freebuff/ux01-f1-oracle/`.

Checks at the merge, Windows, Node v26.15.0, Playwright 1.63.0, one run, 430x932:
`tests/v_recovery_stale.js` **31 passed, 0 failed**, no page errors. F11's apply case is in that run and passes.

Not run here: the desktop size for this probe (it is registered in `tests/run.js` at phone size only), and the whole
sweep, which is part 4.

## Part 3 note added with this commit

`tests/run.js` now registers `ls_journal` and `ls_authority_scope` at the desktop size (`D`, 1400x850) beside the phone
runs, so LIMITATIONS v7 L7-19 can close. Measured once each at 1400x850 on this commit: `ls_journal` **18 passed,
0 failed**, `ls_authority_scope` **13 passed, 0 failed**, no page errors.
