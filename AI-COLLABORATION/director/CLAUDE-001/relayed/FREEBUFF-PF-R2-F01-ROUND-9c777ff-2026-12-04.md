Starting with the code and the existing recovery test.

Fix and a focused control. Writing both now.







The control discriminates: old code ends on the stale "Slot 1", new code publishes only "Slot 2". Now the protected recovery suite at both widths.

Recovery suite is 9/9 at both widths. Committing the fix, then running the matrix under the new head SHA.

Matrix at `7f537ce`: 360/430/desktop exit 0, WebKit exit 2 by design, but 400 failed PF-A15e/g. Re-running 400 to see whether that reproduces.

Two clean re-runs of 400 (60/60), so the earlier failure was a flake, not the fix. Collecting the results for the record.




The pre-fix control just passed where it failed before — that means my control is phase-dependent. Checking the actual log.

The control was phase-dependent (it depended on write latency). Making the invariant deterministic: the fixed build publishes exactly one status — the newest.




Deterministic now: fixed 3/3 twice, pre-fix fails F01b twice. Amending the unpushed commit and re-running everything under the new SHA.




Two flakes this round: recovery 1400 failed its snapshot-hash check, and 360 went inconclusive on A15h/i. Waiting for the rest, then re-running both.

Recovery 1400 passes twice on re-run (that failure was the pre-existing world-tick race). The 360 hold checks flake, so I'm running the same size on the pre-fix build to see whether that is a regression from my change.

The pre-fix build flaked on the same 360 hold check — so it is not a regression. Waiting for the last two runs.

All runs in. Recording the round in the preflight with every non-passing run kept, then committing and pushing.




The heredoc swallowed the rest of the command; the edit applied but the commit and push did not. Running them now.

Pushed as a fast-forward (`6ac13a1..9c777ff`). Now rebasing WHY-SUBJECT r2 onto the new head.

All four viewports 9/9 after the rebase. Updating the WHY-SUBJECT record and pushing.




The rebase means the remote branch must move; using force-with-lease pinned to the exact old value that this branch held (`a82034d`).

DIR-D151 is done and both branches are pushed.

## PF-R2-F01 — fixed in `saves.js` (`940e76f`)

`say()` now takes a rising token when it is called and publishes only while it still owns the line:

```js
let saySeq = 0;
const say = (t, kind) => {
  msgEl = msgEl || $('savemsg'); if (!msgEl) return;
  const token = ++saySeq;
  const publish = () => {
    if (token !== saySeq) return;                       // a superseded retry is dropped
    if (window.__fingerBusy && window.__fingerBusy()) { setTimeout(publish, 350); return; }
    msgEl.textContent = t; msgEl.dataset.kind = kind || '';
  };
  publish();
};
```

The 350 ms wait, the `__fingerBusy` guard, the recovery transaction, storage, snapshot capture and schema are unchanged; the diff is `saves.js` only (16 lines around `say()`).

## Focused control — `check-status-defer.js`

Two statuses are put behind the same lift, so two retries exist; exactly one may publish, and it must be the newer one.

| Control | `940e76f` | pre-fix `6ac13a1` |
|---|---|---|
| F01a no `savemsg` mutation while the guard is active | PASS — 0 mutations | PASS |
| F01b a newer status supersedes an older deferred one | **PASS** — exactly one publish, `Slot 2` | **FAIL** — both publish (`Slot 2`, then the older `Slot 1`) |
| F01c the latest message is on screen after release | PASS | passed in these runs — the phase happened to leave the newer last, so F01b is the discriminator |

Two runs per build: 3/3 twice on `940e76f`, 2/3 (F01b) twice on `6ac13a1`. `v_save_safety_recovery`: **9/9 at 400×850**, and **9/9 at 1400×850 on both re-runs** — the first 1400 run lost the snapshot-hash check because the world ticked between capture and staging (captured hash identical to every other run); log kept as `checks-recovery-1400x850-940e76f.log`.

## Matrix at `940e76f`, logs named for that head SHA

| Run | Result |
|---|---|
| 400×850 | 60/0/0 |
| 430×932 Chromium | 60/0/0 |
| 430×932 WebKit | 56/0/4 INCONCLUSIVE (non-native A15e/g/i/A10d), exit 2 |
| 1400×850 | 12/0/0 |
| 360×740 | clean in 3 of 5 runs: 58/0/2 INC (A15h/i), 58/2 FAIL (A15e/g), then three clean |

Every non-passing run is the A15e/g/h/i hold cluster — no status-line check. **The same 360 run on the pre-fix head `6ac13a1` failed the same way** (59/1, A15g), so it is the harness's hold-window timing, not this fix (which can only write *less* under a hold). All runs kept, including the failing ones.

## Pushes

- `candidate/phone-fit-001-r2`: fast-forward `6ac13a1 → 9c777ff` (`940e76f` fix + `9c777ff` logs/preflight).
- `candidate/why-subject-001-r2`: rebased cleanly (two commits, no conflicts) onto `9c777ff` → `3836219`, `2ac46fe`; all four viewports 9/9 at the new head; preflight base updated to `9c777ff` / head `2ac46fe`; protected files confirmed unchanged against `9c777ff`.

One judgement call to flag: the rebase moved a branch that already existed on the remote, so its push was rejected as non-fast-forward. I pushed it with `--force-with-lease=candidate/why-subject-001-r2:a82034d`, pinned to the exact old value, rather than leaving the remote showing the stale base — effective if that is what DIR-D151 intended, and reversible from `a82034d`.