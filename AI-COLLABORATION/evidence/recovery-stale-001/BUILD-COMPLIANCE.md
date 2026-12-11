# BUILD compliance matrix — RECOVERY-STALE-001, findings F4 to F13

Pin: the commit that carries this file (BUILD, against contract revision 4 at `e78e032`).
Scope of the change: `saves.js` (the import window, its lease, settlement call and release order), `goals.js` (owned hold tokens,
one settlement entry, the hold-aware evaluation), `tests/run.js` (registration) and `tests/v_recovery_stale.js` (the new page suite).
`tests/evidence/recovery-stale-001/probe.js` is adapted as the repaired path's positive control.
Nothing else changes. RST-F05 and the other diagnostics are not added by this build.

| finding | requirement | where it is met | how it is proved | state |
|---|---|---|---|---|
| F4 (closed at f7f14f9) | each refusal claims only what it keeps: before promotion the previous backup survives; after promotion the verified capture is held and no rollback is claimed | `renderImport` has one wording per exit: `failed` / `failed-capture`, `busy`, `unsettled`, `stale`, `stale-promoted`, `failed-apply`. `stale-promoted` says the copy "now holds the world as it was when this import started" and that no replacement was made | A07 pre-promotion and post-promotion rows; A17 wording row (`Nothing was changed` and `could not be removed` must be absent from the post-promotion text) | met |
| F8 (closed at f7f14f9) | the goal hold stops autonomous evaluation only: the world still steps, the goal record does not | `goals.js check(token)`: one guard, `holds.length && token !== settleToken` returns. The 2 s timer, `award` and the Lab/Export listeners still run; the flag write happens before the deferred evaluation | A01 rows: `Goals.check()` and `__runSteps(2)` under a hold; the record is identical, the calendar moved; after release the next evaluation runs. The probe's adapted goals case | met |
| F9 P0 | order in one synchronous task: lease and holds, check ownership, settle synchronously, check ownership, capture the full identity; A03 and A09 must prove the order | `confirmImport`: `beginWindow(request)` (world hold, goal token, settlement capability), request check, `Goals.settle(win.goalCap)`, request check, `captureRecovery()`. No `await` runs between the first line and the capture; `saveRecovery` is called only after the capture exists | A03: the record `settle` returns equals the promoted copy's `settings.goals` (mem included) and the copy's bank equals the bank at settlement; with a record that has nothing done, the copy cannot hold awards unless the settlement ran first. A09: one settle call, bank at capture = bank after settlement, no second payment. A01's settle row | met |
| F10 P0 | owned nested hold tokens; settlement only for the valid lease owner with exactly one applicable hold; duplicate release harmless and never another token; null, foreign, consumed and wrong-phase refused; no general settling flag; A15 with real overlapping tokens | `goals.js`: `issue` (opaque frozen tokens, registered in a WeakSet), `hold`, `release`, `settle`, `held`, `holdsOf`. Release removes only its own token and marks it used. `settle` refuses anything not issued, not the settlement phase, already settled, or whose owner does not hold exactly one token. `settleToken` is set only for the length of that one evaluation and cleared in a `finally`; there is no boolean that lets a general check through | A15 (15 capability results): two tokens from two owners live at once, a duplicate release of one leaves the other, a settle for one owner works only with its own single hold, consumed/foreign/null/wrong-phase refused, no bank or hold change | met |
| F11 P0 | exception-safe acquisition; each resource tracked separately and released once, only if taken; a failed cleanup is not a balanced release; test exceptions during acquisition, settlement, capture, staging, promotion and apply | `beginWindow` takes the world hold and the goal token in separate guarded steps and keeps a token only after `Goals.hold` returns true. `endWindow` is idempotent, clears each handle before its one release, and returns `false` when a release throws or the owner still owns a token. `win.balanced` is used: a success with an unbalanced release says so in the status line; a refusal with one shows the cleanup warning | F11 rows: six injected exceptions. Each asserts the world hold is back to 0, `Goals.held()` false, the world and the previous copy unchanged (apply excepted), and the panel offers a retry. The apply row asserts the status line and that it does not claim the world is still open | met |
| F12 P1 | after promotion a cancel or supersession cannot claim nothing was written; it keeps the verified outgoing snapshot at capture; no claim of a staging removal that failed; the newer request stays actionable; an explicit unbacked replacement cannot bypass an active lease; the confirmed unbacked load stays when no lease conflicts | `saveRecovery` still returns `stale` only before promotion; `confirmImport` turns a failed `before-replace` into `stale-promoted` and its wording names the kept copy. The stage cleanup in `saveRecovery` is silent and claims nothing. A superseded attempt returns before any render. `confirmImport(request, true)` refuses when `importWindow` is open, and the unbacked control is disabled while a window is open. The unbacked load still works when no window is open | A07 post-promotion row (the copy is the outgoing capture, the world is unchanged), A17 wording, A13 (superseded attempt replaces nothing; the newer request is enabled and imports), F12 unbacked row | met |
| F13 P0 | register `v_recovery_stale` for phone and desktop; run `node tests/run.js --full --pages --only v_recovery_stale,v_save_safety,v_goals,v_ssa_guard,v_ssa_st`, then the full page tier and the model tier before integration | `tests/run.js` PAGES.full: `['v_recovery_stale']` (phone) after `v_save_safety_recovery`, and `['v_recovery_stale', D]` (desktop 1400×850) after its desktop entry | 26 checks across A01 to A17, F11, F12 and A13, plus one fallback row per group so a throw is a named failure and not a missing row | registration done; the run is the director's |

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
