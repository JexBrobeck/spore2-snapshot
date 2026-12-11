# RECOVERY-STALE-001 — qualified Linux runs at 895aa2a

- Pin `895aa2a40f8ce2df1582d1ba05f2e6b39370f6d2` (branch `freebuff/recovery-stale-001`), detached worktree, clean tree. Node 24.23.0, qualified.
- **Targeted run** (`--full --pages --only v_recovery_stale,v_save_safety,v_goals,v_ssa_guard,v_ssa_st`), 08:12:50 UTC, **exit 0**: ALL GREEN, 12 of 12 suites, 220 checks, both widths. v_recovery_stale 28/28 at both widths.
- **Full tier** (`--full --pages`, model and page together), 08:16 to 09:43 UTC, **exit 1**: 109 of 110 suites green, 1809 checks passed, 16 failed.
  - The only failing suite is `knockouts`: 30 passed, 16 failed. 16 matches the count in the named exception KNOCKOUTS-001.
  - The runner prints the first 8 failure names. All 8 appear in the KNOCKOUTS-001 list (`AI-COLLABORATION/director/CLAUDE-001/evidence/integrate-d157/knockouts-16-failures.txt`): K2, K3, K4 ×2, K5 ×3, K6 intermediate.
  - The other 8 names are not printed by the runner, so they are not verified by name.
- Earlier runs on the same branch failed: at c4b725c with 20 failures, and at 291d30c with 16 RST failures. Both are kept in their own evidence directories.

## Knockout signature (added for GPT-R28)
- During the qualified full tier, the knockouts suite wrote its per-seed raw results to `/tmp/ko_raw_full.json` (mtime 2026-12-11 08:48:49 UTC, inside the knockouts window). That file is retained here unchanged as `knockouts-raw-full.json`.
- `TIER=full KO_FROM=knockouts-raw-full.json node tests/knockouts.js` at 895aa2a re-judges the saved run, using the test's own "judge again from a saved run" mode, with no simulation. The result is 30 passed, 16 failed, exit 1. Output is in `knockouts-rejudge-stdout.log` and `knockouts-rejudge-report.json`.
- The 16 failure names, sorted, are **identical** to `integrate-d157/knockouts-16-failures.txt` (KNOCKOUTS-001). `diff` is empty.
- The full-tier exit 1 is unchanged.
