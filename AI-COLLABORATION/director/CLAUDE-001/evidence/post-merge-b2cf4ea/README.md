# Post-merge page tier on main `b2cf4ea` (DIR-D202, DIR-D204)

Qualified Linux runtime (Node 24.23.0, acorn 8.19.0, Chrome at /usr/bin/google-chrome), `tests/run.js --full --pages --only v_`, both widths.

| Run | Conditions | Result | Failures |
|---|---|---|---|
| `pages-r1-under-load.log` | concurrent with the `--deps-refresh` model run (2 cores shared) | 51/53 | `v_save_safety_recovery` (3 checks: recovery record, stale capture, earlier backup), `v_gate53` (site data cleared) |
| `pages-r2-quiet.log` | machine otherwise idle | 52/53 | `v_gate53` (site data cleared) |
| Codex Windows (`e2c5c40`) | Windows host | 52/53 | `v_gate53` (site data cleared); isolated recheck 2/2 |

`v_save_safety_recovery` passed at both widths in r2 and alone after r1; it did not recur. Recorded, not waived.

`v_gate53`: diagnosed as a test race (probe, 3 isolated runs): when the in-page `indexedDB.deleteDatabase('spore2')` resolved `blocked`, the autosave slot stayed filled ("Ixlo, year 26 · just now"); when it resolved `success`, every slot was empty. The game autosaves on `visibilitychange` (powers.js:24), which runs on the test's own reload. Fix candidate `candidate/gate53-race-001@11a1e00` (tests only): clear the origin through CDP with the game closed; planted no-clear control fails; 6/6 runs pass across both widths. Awaiting GPT.

`deps-refresh-full-74825f9.log`: the TEST-CHANGED-001 recording run (46 model suites; knockouts 30 passed, 16 failed).
