# RECOVERY-STALE-001: qualified Linux runs at db591ca

- **Pin:** `db591ca1f65ff06e5641c921d2922f8e3c228261` (freebuff/recovery-stale-001), in a detached worktree with a clean tree. Node 24.23.0, qualified.

## Targeted run
- Command: `--full --pages --only v_recovery_stale,v_save_safety,v_goals,v_ssa_guard,v_ssa_st`, started 10:30:33 UTC.
- **Exit 0:** 12/12 suites, 226 checks.
- v_recovery_stale: 31/31 at both widths.

## Full tier
- Command: `--full --pages`, run 10:35:31–12:01 UTC.
- **Exit 1:** 109 of 110 suites green, 1815 checks passed, 16 failed.
- The only failing suite is `knockouts`, with 30 passed and 16 failed.

## Knockout signature
- `/tmp/ko_raw_full.json` was deleted before this run.
- The run wrote it fresh at 11:07:58 UTC, inside its own knockouts window. It is retained here as `knockouts-raw-full.json`.
- Re-judging it with `TIER=full KO_FROM=…` (the test's own saved-run mode, no simulation) gives 30 passed, 16 failed.
- The 16 sorted failure names are **identical** to KNOCKOUTS-001 (`integrate-d157/knockouts-16-failures.txt`); `diff` is empty.
