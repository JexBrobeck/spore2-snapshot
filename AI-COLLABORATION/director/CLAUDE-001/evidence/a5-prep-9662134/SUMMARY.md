# P-A5 r2 Part 1 (preparatory): model inventory on 9662134

- **Host:** the Director's qualified Linux host (env.txt). Worktree at 9662134, clean.
- **Method:** `a5prep.js`, the method of continue.js. Two independent processes per fixture, each from a fresh load, capped at 300 years.
- **Status:** preparation only (GPT-R53 ruling 2). No fixture is adopted from this.

| Fixture (sha256) | Start (year, step_) | First new skill after load | Completed steps | Chain? | Reproducible (run 1 = run 2: advance, steps, fpInitial, fpFinal) |
|---|---|---|---|---|---|
| settled `ae996424…` | y45, 2180 | Gripper: **writing**, y299 | 12,198 | no | yes |
| realms `43539b9b…` | y1542, 74036 | Gripper: **healers**, y1664 | 5,867 | yes | yes |
| mature `a2649aae…` | y148, 7124 | Gripper: **healers**, y252 | 5,000 | yes | yes (matches M3-READY-01, DIR-D253) |

Every §7 field that `a5prep.js` reads is in the per-run JSON:
- identity, known skills with quality, learning target and progress;
- culture.check for tools, fire, pottery and healers;
- settlements with houses and works, and the cast count;
- geo, fpInitial and fpFinal, Node path and version.

**Fields not located in this pass**, carried to Part 2: kept-life capacities, and the ledger record of the last advance (the ledger keys differ from continue.js's guess; `ledgerLearned` is empty or null).

**What the numbers mean for the playable window** (20 minutes = 1,200 s; screen only, not a verdict): mature needs about 4.17 completed steps/s, realms about 4.89, settled about 10.2 (and its advance is not in the chain). Part 2 measures the real rates after the freeze.
