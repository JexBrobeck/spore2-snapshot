# BUILD compliance matrix — RECOVERY-STALE-001, findings F4 to F16

Pin: the commit that carries this file (BUILD, against contract revision 4 at `e78e032`).
Scope of the change: `saves.js` (the import window, its lease, settlement call and release order), `goals.js` (owned hold tokens,
one settlement entry, the hold-aware evaluation), `tests/run.js` (registration) and `tests/v_recovery_stale.js` (the new page suite).
`tests/evidence/recovery-stale-001/probe.js` is adapted as the repaired path's positive control.
Nothing else changes. RST-F05 is removed from `saves.js` (F15); the read-only `staleTrace` that `main` already has stays exactly as
`main` has it.

| finding | requirement | where it is met | how it is proved | state |
|---|---|---|---|---|
| F4 (closed at f7f14f9) | each refusal claims only what it keeps: before promotion the previous backup survives; after promotion the verified capture is held and no rollback is claimed | `renderImport` has one wording per exit: `failed` / `failed-capture`, `busy`, `unsettled`, `stale`, `stale-promoted`, `failed-apply`. `stale-promoted` says the copy "now holds the world as it was when this import started" and that no replacement was made | A07 pre-promotion and post-promotion rows; A17 wording row (`Nothing was changed` and `could not be removed` must be absent from the post-promotion text) | met |
| F8 (closed at f7f14f9) | the goal hold stops autonomous evaluation only: the world still steps, the goal record does not | `goals.js check(token)`: one guard; with a hold open it returns unless the capability of the settlement that is running right now is passed (F16 form). The 2 s timer, `award` and the Lab/Export listeners still run; the flag write happens before the deferred evaluation | A01 rows: `Goals.check()` and `__runSteps(2)` under a hold; the record is identical, the calendar moved; after release the next evaluation runs. The probe's adapted goals case | met |
| F9 P0 | order in one synchronous task: lease and holds, check ownership, settle synchronously, check ownership, capture the full identity; A03 and A09 must prove the order | `confirmImport`: `beginWindow(request)` (world hold, goal token, settlement capability), request check, `Goals.settle(win.goalCap)`, request check, `captureRecovery()`. No `await` runs between the first line and the capture; `saveRecovery` is called only after the capture exists | A03: the record `settle` returns equals the promoted copy's `settings.goals` (mem included) and the copy's bank equals the bank at settlement; with a record that has nothing done, the copy cannot hold awards unless the settlement ran first. A09: one settle call, bank at capture = bank after settlement, no second payment. A01's settle row | met |
| F10 P0 | owned nested hold tokens; settlement only for the valid lease owner with exactly one applicable hold; duplicate release harmless and never another token; null, foreign, consumed and wrong-phase refused; no general settling flag; A15 with real overlapping tokens | `goals.js`: `issue` (opaque frozen tokens, registered in a WeakSet), `hold`, `release`, `settle`, `held`, `holdsOf`. Release removes only its own token and marks it used. `settle` refuses anything not issued, not the settlement phase, or already settled, and it refuses unless exactly one hold is active in total and that hold is the capability's own. `settleToken` is set only for the length of that one evaluation and cleared in a `finally`; there is no boolean that lets a general check through | A15 (15 capability results): two tokens from two owners live at once, a duplicate release of one leaves the other, a settle for one owner works only with its own single hold, consumed/foreign/null/wrong-phase refused, no bank or hold change | met |
| F11 P0 | exception-safe acquisition; each resource tracked separately and released once, only if taken; a failed cleanup is not a balanced release; test exceptions during acquisition, settlement, capture, staging, promotion and apply | `beginWindow` takes the world hold and the goal token in separate guarded steps and keeps a token only after `Goals.hold` returns true. `endWindow` is idempotent, clears each handle before its one release, and returns `false` when a release throws or the owner still owns a token. `win.balanced` is used: a success with an unbalanced release says so in the status line; a refusal with one shows the cleanup warning | F11 rows: six injected exceptions. Each asserts the world hold is back to 0, `Goals.held()` false, the world and the previous copy unchanged (apply excepted), and the apply row asserts the status line, that it does not claim the world is still open, and that the panel reports the failure after `apply` cancelled its own request (`saves.js:775`) | met |
| F12 P1 | after promotion a cancel or supersession cannot claim nothing was written; it keeps the verified outgoing snapshot at capture; no claim of a staging removal that failed; the newer request stays actionable; an explicit unbacked replacement cannot bypass an active lease; the confirmed unbacked load stays when no lease conflicts | `saveRecovery` still returns `stale` only before promotion; `confirmImport` turns a failed `before-replace` into `stale-promoted` and its wording names the kept copy. The stage cleanup in `saveRecovery` is silent and claims nothing. A superseded attempt returns before any render. `confirmImport(request, true)` refuses when `importWindow` is open, and the unbacked control is disabled while a window is open. The unbacked load still works when no window is open | A07 post-promotion row (the copy is the outgoing capture, the world is unchanged), A17 wording, A13 (superseded attempt replaces nothing; the newer request is enabled and imports), F12 unbacked row | met |
| F13 P0 | register `v_recovery_stale` for phone and desktop; run `node tests/run.js --full --pages --only v_recovery_stale,v_save_safety,v_goals,v_ssa_guard,v_ssa_st`, then the full page tier and the model tier before integration | `tests/run.js` PAGES.full: `['v_recovery_stale']` (phone) after `v_save_safety_recovery`, and `['v_recovery_stale', D]` (desktop 1400×850) after its desktop entry | 31 checks across A01 to A17, F10, F11, F12, F16 and A13, plus one fallback row per group so a throw is a named failure and not a missing row | registration done; the run is the director's |

| F14 P0 | the targeted Linux run failed 10 of 27 checks per width in `v_recovery_stale`, then 8 per width at 291d30c | the suite, not the product, for all but the failed-apply panel: records were shared with `Goals.load`, the outgoing hash was taken before the settlement, and the helper treated a status line written before the holds were given back as the end of the window | the helper, the records, the two hash baselines, and one product exit for the failed-apply panel (`saves.js:775`); see the table below | 27 of 27 at 400x850 and 1400x850 locally; every repaired check asserts the same property, and A01 was corrected to the contract's direction | fixed locally; the director's rerun is the acceptance |
| SENTINEL-R12-F1 P3 | a test must assert the no-token `Goals.check` behaviour while a hold is open | the guard in `goals.js` had no named check of its own; A01 reached it only through one plain call whose result was mixed into the world-step check | `tests/v_recovery_stale.js`, A01: a helper hold, then `Goals.check()` with no token, a null token, a foreign string and an unowned settlement capability; the record must be byte-identical after all four | the four forms are all refused, so the guard is asserted directly and not inferred; the settlement remains the only caller that writes under a hold |
| SENTINEL-R12-F2 P3 | release order must be the documented reverse order, with the rule named, or explained | `endWindow` released the goal token then the world hold without naming the rule | the comment at `endWindow` now names the rule (reverse of acquisition: goal hold, then world hold, contract 3.7 and 3.8) and says why it is safe: the apply and `Goals.load` have returned before it runs, and a failed goal release still gives the world hold back | no behaviour changed; the code already followed the rule, and the next reader no longer has to infer it |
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

## F14, round 2: the eight failures left by 291d30c, one row each

The director's run (530d295, `evidence/recovery-stale-001-build-291d30c/targeted.log`): 19 passed, 8 failed, the same 8 at both
widths. Seven causes are in the suite; one is a product defect in the import panel's failed-apply exit. Reproduced and fixed on
this machine with the director's own command (Playwright is present locally): 27 of 27 at 400x850 and at 1400x850.

| check | cause | file:line (at 291d30c) | fix | why the assertion is still as strict |
|---|---|---|---|---|
| A01: the settlement is the only evaluation under the hold, and the next one runs after release | `Goals.load` adopts the object it is given (`Object.assign(fresh(true), g)`), so the planted `EMPTY` literal and the live record shared `mem`; the settlement wrote its planet entry into `EMPTY` itself, and the later plain check found nothing left to write. The equality was also backwards: the one settlement under the hold is allowed to write | tests/v_recovery_stale.js:88-118 | one `blank()` factory per load, `plant` stores a deep copy, and the check requires the record to change at the settlement (`st2 !== st1`) and again at the first released evaluation (`st3 !== st4`) | a plain check under the hold must still write nothing, the settlement must write, and a released evaluation must write again; nothing may write outside those |
| A03: the settlement runs before the capture (mem included) | the same aliasing: the planted record was the live record, so the settled record equalled the planted state and `settled !== planted` could never hold | tests/v_recovery_stale.js:127-136 | plant `blank()` as a copy and compare the settled record with that planted copy | the copy must still equal the settled record exactly and differ from the planted record, so it cannot pass by being the pre-settlement state |
| A05: the verified copy is the outgoing capture, not the incoming world | the outgoing hash was taken before the settlement, but the settlement pays the outgoing world's due awards, so the capture's bank legitimately differs from it | tests/v_recovery_stale.js:128, 139-140 | `wrapSettle` records `worldHash()` immediately after the settlement (the capture follows in the same task), and the copy must equal that and still differ from the live incoming world | the copy must be the world at the capture, after settlement and before the replacement, and it can no longer be the incoming world |
| A12: done, paid, flags, mem and the path payment are the same under the hold as in a plain evaluation | the same aliasing: the control's evaluation wrote into the `planted` literal (path paid), so the settlement found the path already paid and paid +0 | tests/v_recovery_stale.js:241-255 | `planted` is a factory; the control and the settlement each get their own copy | control and settlement must still agree on the whole record and on the bank delta, and the path must still be paid |
| F11: staging and apply leave a hold behind | the helper returned as soon as the status line showed "Could not ...", which `say` writes before the `finally` gives the holds back; staging then measured the hold with its own window still open and apply never ran | tests/v_recovery_stale.js:61-69, 343-409 | the window ends only when the panel closes, the unbacked option appears, or the button is usable again (renderImport re-enables it only after `endWindow`) | the same six exceptions must still leave hold 0 and no token, with the world and the previous copy unchanged |
| F11: an exception during apply makes no claim about the world on screen | consequence of the row above: the text read was the capture case's. The panel also stayed stuck, because `apply` cancels the request and the failure branch returned without rendering | tests/v_recovery_stale.js:61-69, 399-409; saves.js:775 | the helper above, and `importRequest === null` after a failed apply is now that request's own exit, so `failed-apply` renders | the status line must say the load did not finish and must not say the world is still open; the panel now offers the retry it claims |
| F12: an unbacked load is offered after a failed backup, and out of reach while a window is open | (a) the helper above, so the option was read while the window was still open; (b) "world kept" was measured after the test's own retry, which is allowed to import | tests/v_recovery_stale.js:61-69, 417-440 | the helper; the world's record is settled before the case, so the one settlement pays nothing; the kept measurement is taken at the failed backup, before the retry | the unbacked option must appear after a failed backup, be disabled while a window is open, and the failed backup must leave the world exactly as it was |
| A13: a superseded attempt replaces nothing, and the newer request stays enabled and imports | the retry was clicked while the superseded window still held its lease (the newer panel was already enabled), so it was refused as busy | tests/v_recovery_stale.js:61-69, 455-463 | the helper; the retry waits until the superseded window has ended (world hold 0, no token) | the newer request must stay enabled while the old window closes and must import after it |

The one product change is the failed-apply exit at `saves.js:775`: `apply` cancels the request it serves, so a failed apply left
`importRequest` null and the failure branch returned before rendering — the Load button stayed disabled and the panel showed no
message. A null request is now treated as this request's own exit; a newer request (a different object) is still never overwritten.

The evidence probe's goals case (`tests/evidence/recovery-stale-001/probe.js`) asked for `dryDuring === false`, which is the
opposite of contract 3.2: the settlement writes that latch itself, under the hold and before the capture. It now requires the latch
to be present while the window is held, the import to succeed with no stale record, and the promoted copy to carry that latch
(`copyHasLatch`). The case failed at 291d30c as well, so it was stale, not a regression; the probe now passes 6 of 6.

Nothing was weakened: no assertion was removed, no bound was widened and no case was skipped. A01's equality was corrected to the
contract's direction (section 3.2: the settlement writes), not relaxed.

The local run on this host (node v22.13.0, Playwright from a temp folder; the director's command, both widths), exit 0:

    v_recovery_stale 27/0 and 27/0, v_save_safety 12/0 and 12/0, v_save_safety_recovery 9/0 and 9/0,
    v_goals 16/0 and 16/0, v_ssa_guard 31/0 and 31/0, v_ssa_st 14/0 and 14/0
    model: t_saves_model 16/0, t_halfsteps 5/0

The director's Linux rerun at the successor pin remains the acceptance evidence.

## F10 and F16 (gpt-R28): the two predicates, tests first

Both findings are real in the source at 895aa2a. `settle` tested `holdsOf(token.owner) !== 1`, the caller's own count, so two
owners with one hold each let either owner's capability settle across the other's hold; and `check` tested
`token !== settleToken` with no settlement running, so `check(null)` (or any argument equal to null) evaluated under a hold.

The red commit `be4921d` adds the cases and nothing else. It fails 3 of 31 checks at both widths, for the right reason: the
owner-local count settles with 2 grants while both holds are up, and `Goals.check(null)` writes the record and pays 2 grants.

| finding | change | product line | test |
|---|---|---|---|
| F10 P0 | `settle` requires exactly one active hold in total and that hold owned by the settling capability. Issuance, phase, single use, the consumed check and no consumption on refusal are kept, in the same order, so a refused settlement consumes neither the capability nor the hold | `goals.js` `settle`: `if (holds.length !== 1 || holds[0].owner !== token.owner) return { refused: 'capability' };` | A15: two owners hold one token each, the capability is refused with 0 grants, the record, the bank and both tokens are unchanged; after the other release it settles once (8 done, 2 paid, 2 grants), a second settle is refused with 0 grants and no write |
| F16 P0 | the guard admits only the settlement that is running now; with no hold the no-token evaluation is unchanged | `goals.js` `check`: `if (holds.length && (settleToken === null || token !== settleToken)) return;` | A01: under a hold `undefined`, `null`, a foreign object, a hold token, a used capability and an unowned capability leave the record, the bank, the payment count and the autosave count untouched; after release the due award pays once (2 grants) and a second check pays 0; a settlement pays it once and is then used up |

Red to green, same command, this host (node v22.13.0, Playwright from a temp folder), both widths:

    be4921d (tests only)   v_recovery_stale 28 passed, 3 failed at 400x850 and at 1400x850, exit 1
    0cb1106 (the two predicates)   v_recovery_stale 31 passed, 0 failed at both widths, exit 0

The product diff of 0cb1106 is `goals.js` only: 7 insertions, 3 deletions, two predicates and their comments. `saves.js`, the
suite's existing 28 rows and every other product file are unchanged.

Planted controls, each run at 400x850 with the director's command and reverted with `git checkout -- goals.js`:

| planted predicate | result | what failed, and why that is the right row |
|---|---|---|
| the owner-local count back in `settle` | 30 passed, 1 failed, exit 1; log sha256 27b3d7160f2ae58f3cbdca0dc6fcc2566f435fcb07b7a967914b174fdc123691 | only A15: `cross undefined (2 grants), record kept false, bank kept false, holds 1/1` — the capability settled across the other owner's hold and paid twice, and every other row stayed green |
| the null-token guard back in `check` | 29 passed, 2 failed, exit 1; log sha256 2644fb463a63a5145a5b0ee56153ad6716aa15d22a90136c829d89b03cc014d4 | only the two A01 rows: `record kept false, bank kept false, grants 2` — `check(null)` wrote the record and paid under the hold; A15 stayed green |

Wider run on the same tree, `node tests/run.js --full --pages --only v_recovery_stale,v_save_safety,v_goals,v_ssa_guard,v_ssa_st`:
12 of 12 suites, 226 checks passed, 0 failed, exit 0 — `v_recovery_stale` 31/0 and 31/0, `v_save_safety` 12/0 and 12/0,
`v_save_safety_recovery` 9/0 and 9/0, `v_goals` 16/0 and 16/0, `v_ssa_guard` 31/0 and 31/0, `v_ssa_st` 14/0 and 14/0.
Model, `--only t_saves_model,t_halfsteps`: 2 of 2 suites, 21 checks, exit 0.

The two green runs above are byte-identical (log sha256 139a40fc5d5551b2c3e69546b17b16cfb82e799ac0c6a8cef50be36528e08100), so the
width makes no difference to which checks run.

The payment seam is `window.__grant`, counted in the test for the length of the block; this host runs the suite in a mode where
`__grant` returns false, so the bank does not move and the grant count is the honest measure of a payment. The record's own
`paid` map is asserted beside it.
