# BUILD compliance matrix — RECOVERY-STALE-001, findings F4 to F13

Pin: the commit that carries this file (BUILD, against contract revision 4 at `e78e032`).
Scope of the change: `saves.js` (the import window, its lease, settlement call and release order), `goals.js` (owned hold tokens,
one settlement entry, the hold-aware evaluation), `tests/run.js` (registration) and `tests/v_recovery_stale.js` (the new page suite).
`tests/evidence/recovery-stale-001/probe.js` is adapted as the repaired path's positive control.
Nothing else changes. RST-F05 is removed from `saves.js` (F15); the read-only `staleTrace` that `main` already has stays exactly as
`main` has it.

| finding | requirement | where it is met | how it is proved | state |
|---|---|---|---|---|
| F4 (closed at f7f14f9) | each refusal claims only what it keeps: before promotion the previous backup survives; after promotion the verified capture is held and no rollback is claimed | `renderImport` has one wording per exit: `failed` / `failed-capture`, `busy`, `unsettled`, `stale`, `stale-promoted`, `failed-apply`. `stale-promoted` says the copy "now holds the world as it was when this import started" and that no replacement was made | A07 pre-promotion and post-promotion rows; A17 wording row (`Nothing was changed` and `could not be removed` must be absent from the post-promotion text) | met |
| F8 (closed at f7f14f9) | the goal hold stops autonomous evaluation only: the world still steps, the goal record does not | `goals.js check(token)`: one guard, `holds.length && token !== settleToken` returns. The 2 s timer, `award` and the Lab/Export listeners still run; the flag write happens before the deferred evaluation | A01 rows: `Goals.check()` and `__runSteps(2)` under a hold; the record is identical, the calendar moved; after release the next evaluation runs. The probe's adapted goals case | met |
| F9 P0 | order in one synchronous task: lease and holds, check ownership, settle synchronously, check ownership, capture the full identity; A03 and A09 must prove the order | `confirmImport`: `beginWindow(request)` (world hold, goal token, settlement capability), request check, `Goals.settle(win.goalCap)`, request check, `captureRecovery()`. No `await` runs between the first line and the capture; `saveRecovery` is called only after the capture exists | A03: the record `settle` returns equals the promoted copy's `settings.goals` (mem included) and the copy's bank equals the bank at settlement; with a record that has nothing done, the copy cannot hold awards unless the settlement ran first. A09: one settle call, bank at capture = bank after settlement, no second payment. A01's settle row | met |
| F10 P0 | owned nested hold tokens; settlement only for the valid lease owner with exactly one applicable hold; duplicate release harmless and never another token; null, foreign, consumed and wrong-phase refused; no general settling flag; A15 with real overlapping tokens | `goals.js`: `issue` (opaque frozen tokens, registered in a WeakSet), `hold`, `release`, `settle`, `held`, `holdsOf`. Release removes only its own token and marks it used. `settle` refuses anything not issued, not the settlement phase, already settled, or whose owner does not hold exactly one token. `settleToken` is set only for the length of that one evaluation and cleared in a `finally`; there is no boolean that lets a general check through | A15 (15 capability results): two tokens from two owners live at once, a duplicate release of one leaves the other, a settle for one owner works only with its own single hold, consumed/foreign/null/wrong-phase refused, no bank or hold change | met |
| F11 P0 | exception-safe acquisition; each resource tracked separately and released once, only if taken; a failed cleanup is not a balanced release; test exceptions during acquisition, settlement, capture, staging, promotion and apply | `beginWindow` takes the world hold and the goal token in separate guarded steps and keeps a token only after `Goals.hold` returns true. `endWindow` is idempotent, clears each handle before its one release, and returns `false` when a release throws or the owner still owns a token. `win.balanced` is used: a success with an unbalanced release says so in the status line; a refusal with one shows the cleanup warning | F11 rows: six injected exceptions. Each asserts the world hold is back to 0, `Goals.held()` false, the world and the previous copy unchanged (apply excepted), and the panel offers a retry. The apply row asserts the status line and that it does not claim the world is still open | met |
| F12 P1 | after promotion a cancel or supersession cannot claim nothing was written; it keeps the verified outgoing snapshot at capture; no claim of a staging removal that failed; the newer request stays actionable; an explicit unbacked replacement cannot bypass an active lease; the confirmed unbacked load stays when no lease conflicts | `saveRecovery` still returns `stale` only before promotion; `confirmImport` turns a failed `before-replace` into `stale-promoted` and its wording names the kept copy. The stage cleanup in `saveRecovery` is silent and claims nothing. A superseded attempt returns before any render. `confirmImport(request, true)` refuses when `importWindow` is open, and the unbacked control is disabled while a window is open. The unbacked load still works when no window is open | A07 post-promotion row (the copy is the outgoing capture, the world is unchanged), A17 wording, A13 (superseded attempt replaces nothing; the newer request is enabled and imports), F12 unbacked row | met |
| F13 P0 | register `v_recovery_stale` for phone and desktop; run `node tests/run.js --full --pages --only v_recovery_stale,v_save_safety,v_goals,v_ssa_guard,v_ssa_st`, then the full page tier and the model tier before integration | `tests/run.js` PAGES.full: `['v_recovery_stale']` (phone) after `v_save_safety_recovery`, and `['v_recovery_stale', D]` (desktop 1400×850) after its desktop entry | 27 checks across A01 to A17, F11, F12 and A13, plus one fallback row per group so a throw is a named failure and not a missing row | registration done; the run is the director's |

| F14 P0 | the targeted Linux run failed 10 of 27 checks per width in `v_recovery_stale` | the suite, not the product: the attempt helper accepted panel text left by the previous attempt, three groups compared a record against the wrong expected state, and one control read the bank after the load had already paid | the helper, the three groups and the control, see the table below; no product file changes | the 17 checks that passed still pass, and every repaired check asserts the same property as before | fixed |
| F15 P1 | the build branch carried the RST-F05 block (DIR-D331) in `saves.js`, which gpt-R17 forbids in the product build | the RST-F05 comment and its `rec.goals` block inside `staleTrace` (`saves.js:502` before this commit) | removed; `staleTrace` now matches `main` byte for byte in that function, and nothing else in the file changed | no test reads `rec.goals`; the probe's goals case uses the product path, and the trace's other fields are unchanged | fixed |

## gpt-R17 notes and where each is answered

- `Goals.load` resets `primed` and calls `setOn`: the incoming restoration still runs under the hold, and the first evaluation after
  release is quiet, so no duplicate payment. A08 checks the live record after replacement; A12 checks the path payment once.
- The flag and settings writes are never swallowed: the listeners write `G.flags` before the deferred `check()`, and A14's Export
  row proves the flag makes the import stale.
- Each `Goals.load` mutation is compared before the stale decision: A14 has a `Goals.load` row and the mem rows written both ways.
- Bounded forced half-steps with pending-owner evidence: A14's half-step row stops at the first `false` from `__test.step()` and
  leaves `_half` set; its paired row runs a completed step.
- A real slow autosave for A16: every `auto` put is delayed 450 ms in the test's own `idb` wrapper while the import runs.
- An adapted positive control for the repaired timer case: the evidence probe's goals case now expects the import to succeed and the
  promoted copy to carry the settlement's record. The old expectation (a settings-only stale refusal) is gone.
- The old probe's stale expectation is not treated as successor success: the probe's other cases still assert the trace, and the new
  suite asserts the product behaviour without the trace.

## What was checked on this machine, and what was not

- `node --check` passes for `saves.js`, `goals.js`, `tests/run.js`, `tests/v_recovery_stale.js` and the probe.
- Model tier: `t_saves_model` 16 passed, 0 failed; `t_halfsteps` 5 passed, 0 failed. `t_loadorder` is INCOMPLETE here only because
  `acorn` is not installed in this environment; its 3 other checks pass.
- No page suite ran here: Playwright is not installed on this Windows machine. Every page claim in this matrix is a design claim, not
  an observed one. The Linux qualification run below is what turns them into observations.
- After this successor: `t_saves_model` 16 passed and `t_halfsteps` 5 passed again, and `staleTrace` now diffs clean against the
  same function on `main`. The page suite still has not run here; its 27 rows are unchanged apart from the fixes in the table.
- Known external pin: `tests/exec-parity-b-browser.js` asserts a sha256 of `saves.js` and `goals.js`. This product change invalidates
  those hashes. That harness is in no tier and is not edited here; it needs a re-pin before it is used again.

## The Linux commands

    git fetch dir '+refs/heads/freebuff/recovery-stale-001:refs/remotes/dir/rb'
    git checkout -b build-recovery-stale-001 dir/rb
    node tests/run.js --full --pages --only v_recovery_stale,v_save_safety,v_goals,v_ssa_guard,v_ssa_st
    node tests/run.js --only v_recovery_stale,v_save_safety_recovery --pages
    node tests/run.js --only t_saves_model,t_halfsteps
    node tests/serve.js tests/evidence/recovery-stale-001/probe.js

Record one run with `--build N` (a new number) for the admission record: it carries the commit, the tree state and the per-suite
counts. Report each exit code and the sha256 of its log. If the page tier cannot run, say so and give the model result only.

## F14: the ten failures, one row each

The director's run (9b1370f, `evidence/recovery-stale-001-build-c4b725c/targeted.log`): 17 passed, 10 failed, the same 10 at both
widths. Every cause is in the suite. No product file changed for F14; `saves.js` changed only for F15.

| check | cause | file:line (before this commit) | fix | why the assertion is still as strict |
|---|---|---|---|---|
| A01: the settlement is the only evaluation under the hold, and the next one runs after release | the test settled a freshly restarted world against a record that already held every milestone the opening world had reached, so the evaluation had nothing to write, and the post-release evaluation had nothing to add | tests/v_recovery_stale.js:88-96 | plant an empty record under the helper hold before the hold test, and again before the post-release check | it still requires the record to be identical under the hold and to change only when a settlement or a released evaluation runs; an evaluation must now write at least this planet's memory entry |
| A03: the settlement runs before the capture (mem included) | the outgoing world was a bare restart with no life, so the settlement reached nothing and the extra condition `done` non-empty could not hold | tests/v_recovery_stale.js:110-130 | the outgoing world is the living fixture, the incoming is mature, and the copy is compared with the settled record and against the planted empty record, which it must differ from | stronger: if the capture came first the copy would be the planted empty record, so the comparison now proves the direction by content |
| A08: separately, the copy holds the outgoing record and the live record is the incoming one | the copy's record was compared with the record read before the settlement, which the settlement legitimately changes; the copy was not required to differ from the incoming record | tests/v_recovery_stale.js:141-143 | the live record must be the incoming one (switch and every incoming done key), and the copy's record must differ from the incoming one | each side is compared with its own expected state, and the copy can no longer pass by being the incoming record |
| F12: the refused request stays usable, and a retry imports | the attempt helper returned as soon as the panel still showed the previous refusal's text, so the retry was still in flight when the next check ran | tests/v_recovery_stale.js:55-62 | the helper waits for the button to disable and then for the window to close, the button to come back, the unbacked option, or a failure in the status line; panel text from an earlier attempt is never read as an outcome | the retry must still import, and the helper now observes the window itself, not text |
| A07: a promotion followed by a change is refused (twice, both widths) | the in-flight retry above still held the window, so the next attempt was refused as busy: the product was right, the test asked too early | tests/v_recovery_stale.js:55-62, 187 | same helper, plus an idle wait at the start of every group | the post-promotion case must still see its own injected promotion and its own wording |
| A17: the post-promotion message keeps the verified copy | same in-flight cause: the panel showed the busy refusal, not a post-promotion refusal | tests/v_recovery_stale.js:55-62, 213-215 | same helper | the wording checks are unchanged and still require the kept-copy sentence and no staging-removal claim |
| A07: the promoted copy is the outgoing capture | same in-flight cause: the copy read was the earlier import's copy | tests/v_recovery_stale.js:55-62, 216-218 | same helper | the copy must still equal this attempt's outgoing capture |
| A12: done, paid, flags, mem and the path payment are the same under the hold | `Goals.load` runs `setOn(G.on)` and then `check()`, so the load itself paid before the control read the bank; the control's delta was 0 while the settlement's was 900 | tests/v_recovery_stale.js:226-227 | read the bank before `Goals.load` | the control and the settlement must still agree exactly on the record and on the delta, and the path must still be paid |

Nothing was weakened: no assertion was removed, no bound was widened, and no check was skipped. The one condition that was replaced
(A03's `done` non-empty) is now a content comparison that is harder to satisfy.
