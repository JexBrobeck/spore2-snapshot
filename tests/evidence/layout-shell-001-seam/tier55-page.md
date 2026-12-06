# LAYOUT-SHELL-001 seam — page tier at 55 entries (`0176d90`)

Log of the first page-tier run after `s1_seam` and `v_l09` were registered (`tests/run.js`, 53 → 55). The run is
recorded in `tier55-page.log`; this note says what was run, what it reported, and what the three failing suites are.

## Command (Git Bash, from the repo root)

```
"$FREEBUFF_BUN" tests/run.js --full --pages --only "$(cat /tmp/pagenames.txt)"
```

`/tmp/pagenames.txt` holds the 39 page suite names as one comma-separated list, extracted from the `PAGES` block of
`tests/run.js`. Those 39 suites are the 55 page-tier entries (some carry the `D` desktop variant and/or options).
`--only` restricts the run to them so `MODEL.full` (~30 min) stays out.

## Result

**52 of 55 tests, 670 checks passed, 8 failed, 0 skipped. Exit 1.**

The two newly registered suites are green in the tier:

| Suite | Result | Checks | Time |
|---|---|---|---|
| `s1_seam` | ok | 25 / 25 | 127.3 s (phone 400×850) |
| `v_l09` | ok | 4 / 4 | 9.1 s (phone 400×850) |

`v_3d`, `v_3d (desktop)`, `v_3d_surface`, `v_3d_surface (desktop)`, `v_3d_loss`, `v_battle_watch` and
`v_battle_watch (desktop)` are all green; the tier ran every suite at its own registered size.

## The three failing suites

None of them is a change in this branch's product or test code.

- **`v_save_safety_recovery` — 3 failed.** The branch carries a stale copy of `tests/v_save_safety_recovery.js`
  (never touched on this branch). `main`'s copy passes 9/9 in isolation on this host; the failures are the setup and
  the two downstream checks that depend on it. The merge takes `main`'s copy.
- **`v_stepclock` — 4 failed in the tier, 10/10 in isolation.** It runs immediately after the two long
  `v_battle_watch` suites (362.5 s and 299.6 s); under that load the split-step checks time out. Reproduced as
  flaky, not deterministic: a watch item, not a branch defect.
- **`v_shape (desktop)` — 1 failed, reproducible.** `expected p90 < 40 ms a frame, measured median 16.8 ms, p90
  43.4 ms (frame wait)`. The suite and the product code it measures are identical to `main` on this branch
  (`git diff main..HEAD` shows no product diff), so the frame budget fails on this host, not because of the seam work.

## Notes

- The log's first line carries the runner's environment report, including `"qualified":false` (platform win32,
  node 26.3.0, acorn not installed on this host). It is left in as it was produced; the suites above ran, but the
  qualified-run claim is not being made from this run.
- This folder is evidence, not a tier member: nothing here is registered in `tests/run.js`.
