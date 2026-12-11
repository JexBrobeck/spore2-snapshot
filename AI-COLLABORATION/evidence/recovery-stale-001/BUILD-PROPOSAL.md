# BUILD proposal — RECOVERY-STALE-001, against contract revision 4 (e78e032)

Status: proposal only. This pin changes no product file. Product admission is the director's and gpt's, at this pin.
Scope: the settlement transaction of an import, its ownership, and the tests that prove it. The stale decision itself does not
change (contract section 1), and no refusal path gets weaker.

## 1. Production files and their job

| file | job | change |
|---|---|---|
| saves.js | owns the import window, the stale identity, the protected slot and the per-slot save queue | window lease, settlement call, corrected release order |
| goals.js | owns the goal record, its evaluation, its reward and its hold | hold token, one settlement entry, hold-aware check |
| index.html | loads the parts | none; goals.js and saves.js keep their order (index.html:462) |
| powers.js | `window.__save` host API (snapshotGame, restoreGame, idb, livePlanets) | none |
| loop.js, frame.js | read `window.__saveHold` and let the clock wait | none |
| input.js, sim.js | keep `_half` and refuse world-set changes while a half step is owed | none |

No other part changes. Diagnostics stay out: the RST-F05 additions (staleTrace, `window.__recoveryStale`, the goals parts in the
trace) live only on the diagnostic pin `4cb273b` and are not part of the product commit.

## 2. saves.js — the window, in code

State, beside `holdWorld()` (saves.js:374):

    let importWindow = null;   // { attempt, request, goalCap, simRelease, closed }

    function beginWindow(request) {
      if (importWindow) return null;                       // a second attempt does not enter
      const attempt = ++windowSeq;
      const goalCap = Object.freeze({ attempt, phase: 'settle', kind: 'goal' });
      const simRelease = holdWorld();                      // window.__saveHold, the existing mechanism
      importWindow = { attempt, request, goalCap, simRelease, closed: false };
      if (!window.Goals || !Goals.hold(goalCap)) { endWindow(importWindow); return null; }
      return importWindow;
    }

    function endWindow(win) {
      if (!win || win.closed) return;                      // idempotent: a second release changes nothing
      win.closed = true;
      try { if (window.Goals) Goals.release(win.goalCap); } catch (e) {}
      try { win.simRelease(); } catch (e) {}
      if (importWindow === win) importWindow = null;
    }

`confirmImport` (saves.js:664) becomes, in this order:

1. Guard: `request !== importRequest || request.confirming` returns. A superseding request is a different object, so an older
   attempt never touches the newer one's fields.
2. `const win = beginWindow(request);` If null, refuse with "another import is in progress" and leave `request.confirming` false,
   so this request stays usable.
3. `const capture = captureRecovery();` Unchanged (saves.js:502). The identity expression is unchanged (saves.js:453).
4. Settlement: `const settled = Goals.settle(win.goalCap);` Synchronous, one evaluation, before the capture is written. A refusal
   (foreign or used capability) ends the window and refuses the import; it does not touch the store.
5. The protected recovery transaction, unchanged in substance: stage key, write, read back, compare, promote in one transaction,
   then `stillCurrent('before-replace')`. The three boundaries and the decision expression are unchanged. No autosave is drained
   or awaited here (contract section 6).
6. On `saved`: `apply(request.opened, 'the world from ' + request.label)` **while both holds are held**, then, after it returns,
   release the goal hold with `Goals.release(win.goalCap)` through `endWindow`. `apply` (saves.js:537) already calls
   `Goals.load` before it returns, so no evaluation can run against the incoming world with the outgoing record (section 3).
7. The 400 ms post-load autosave stays where it is (saves.js:703) and runs after the window has closed.
8. Every exit above runs `endWindow(win)` in one `finally`. `apply` itself is never wrapped so that its own exception skips the
   release.

Superseding request: a newer `check()` replaces `importRequest`. The older attempt sees `request !== importRequest` at its next
boundary, returns without touching the store, and its `finally` releases only its own window. The newer request keeps
`confirming` false until it starts its own window, so it is never stranded.

## 3. goals.js — the hold and the one settlement entry

    let holdCap = null;
    const usedCaps = new WeakSet();
    function held() { return holdCap !== null; }
    function hold(cap) { if (holdCap) return false; holdCap = cap; return true; }
    function release(cap) { if (cap !== holdCap) return false; holdCap = null; return true; }   // idempotent
    let settling = null;
    function settle(cap) {
      if (cap !== holdCap || usedCaps.has(cap)) return { refused: 'capability' };              // foreign or used
      usedCaps.add(cap); settling = cap;
      try { check(); } finally { settling = null; }
      return { record: state() };
    }

`check()` (goals.js:74) gains one line: `if (held() && !settling) return;`. Everything else in it is unchanged: `primed`, the
per-planet memory, the `award` order and the reward amounts.

What keeps running under the hold, unchanged:
- `spore2:lab` (goals.js:110) and `spore2:export` (goals.js:111) still write `G.flags` first and then call `check()`, which
  returns early. The flag write is a player action and is never dropped; only the evaluation is deferred.
- The 2 s timer (goals.js:112) still fires and still returns early.
- `award` (goals.js:64) is unchanged, including its `Saves.autosave('', true)` after a reward. During settlement that autosave is
  invoked inside the window, so it captures the outgoing world and commits in invocation order (contract section 6).

`Goals` gains `hold`, `release`, `settle`; `state`, `load`, `setOn`, `reset` stay as they are.

Result: while a window is open, the goal record cannot change except through `settle`, and `settle` needs the window's own
capability. Autosave never needs the hold.

## 4. Ownership and release on every exit path

| exit | goal hold | sim hold | lease | store |
|---|---|---|---|---|
| success | released after `apply` returns | released with it | closed | incoming world live; recovery copy promoted |
| stale at after-queue or after-readback | released in `finally` | released | closed | nothing written |
| stale at before-replace | released in `finally` | released | closed | recovery copy promoted, no replacement |
| backup failed (verification or storage) | released in `finally` | released | closed | no new recovery copy; stage removed |
| exception in capture, settle, save or apply | released in `finally` | released | closed | per contract section 4; an exception during apply makes no claim about the active world |
| player cancels mid-window | released when the next boundary refuses | released | closed | nothing written |
| a newer check supersedes the attempt | older releases its own window only | released | closed | nothing written by the older attempt |
| second confirm tap | none taken | none taken | not opened | untouched |
| load without a backup | none taken | none taken | not opened | untouched |

One rule covers all of them: `endWindow` in one `finally`, idempotent, and it releases nothing it did not take.

## 5. Identity and boundaries (unchanged, restated for the reviewer)

- Identity: `hash(world) + ':' + hash({captureSettings: settings})` (saves.js:453). The settings hash carries the whole goal
  record, `mem` included.
- Boundaries: `after-queue`, `after-readback`, `before-replace`, each the same expression, the last one immediately before
  `apply` (saves.js:688 of the current tree).
- Identity is complete: no field leaves it. The world hash still skips `when`, `settings`, `meta` (SKIP_TOP, saves.js:316).

## 6. Test-only seams, named

No new global seam is added by this build. The seams already exist:

1. Forced half-step: `window.__test.step()` (loop.js:45) returns false when a system step is left half done. Call it until it
   returns false to force one, and until it returns true for the completed-step control. The pending owner is
   `planet._half`, which the snapshot carries.
2. Goal mutations: `Goals.load(state)` (goals.js:113) writes the whole record and calls `setOn`; `check()` returns early under
   the hold, so `load` is a real mutation path that the hold does not cover. Every row of the negative-control matrix that
   writes the goal record uses it, with the record read from `Goals.state()` and edited.
3. Hold observation: `window.__saveHold` (saves.js:375) is read before and after each case to prove it is balanced.
4. Slow save: the test wraps `__save.idb` around the staging readback, as `tests/evidence/recovery-stale-001/probe.js:31`
   already does. Test-side only.
5. Settlement and the hold are reached through `Goals.settle`, `Goals.hold` and `Goals.release`, which are product API used by
   saves.js, not a test hook.

## 7. Tests

New page suite `tests/v_recovery_stale.js`, run at the phone size and the desktop size:

| group | asserts |
|---|---|
| A01, A10 | with the goal hold up the world steps and the record does not; after release the next evaluation runs and the next autosave describes the surviving world |
| A02, A15 | hold counts before and after each case; a foreign or used capability is refused; a second attempt does not enter; the older attempt leaves the store untouched; no release breaks the other window |
| A03, A09 | settlement is one synchronous evaluation before the capture; the backup goal record (mem included) and the bank equal the live ones at capture; no double payment on cancel or failure |
| A04, A06 | no evaluation between capture and recheck; the three boundaries keep their expression |
| A05, A08 | the identity keeps its shape; the backup goal record decoded from the protected slot is compared with its own expected outgoing capture, and the live record after replacement with its own expected incoming state, separately |
| A07, A11, A13, A17 | every refusal path, an exception path, pre- and post-promotion wording |
| A12 | equivalence on the surviving world for done, paid, flags, mem and bank, including simultaneous majors and path completion |
| A14 | the negative-control matrix: mem (added, changed in place, written through `Goals.load` under the hold), on both ways, done, paid, flags, a forced half-step, a completed step as the paired control, name and speed, bank plus 100, pending work, and one real Export event |
| A16 | four planted cases: slow outgoing save past the replacement, settlement-triggered autosave, cancelled attempt, successful replacement; snapshot contents per case, commit order per slot, incoming autosave last, no circular wait, no leaked hold, one award |

Also: `tests/v_save_safety.js`, `tests/v_save_safety_recovery.js` and `tests/v_goals.js` must pass unchanged; they cover the
existing refusals and the goal rewards. The evidence probe `tests/evidence/recovery-stale-001/probe.js` is rerun as evidence: its
goals case is refused today and must import after the build.

## 8. How the director runs it on Linux

Prerequisites: Node 18 or newer; `npm i playwright && npx playwright install chromium` for the page suites. This machine has no
Playwright, so page suites cannot be run here; the Linux run is the qualification.

    git fetch dir '+refs/heads/freebuff/recovery-stale-001:refs/remotes/dir/rb'
    git checkout -b build-recovery-stale-001 dir/rb        # clean tree, pin recorded
    node tests/run.js --only v_recovery_stale,v_save_safety_recovery --pages
    node tests/run.js --only v_save_safety,v_goals
    node tests/run.js --only t_saves_model,t_halfsteps
    node tests/serve.js tests/evidence/recovery-stale-001/probe.js

The first two commands are the ones that matter: the new suite plus the shipped save-safety suites, at both viewport sizes. The
third shows the model tier is untouched (save format, half steps). The fourth is the evidence probe.

For the admission record, run the same set once as a recorded run with `--build N` (a new number) so the artifact carries the
commit, the tree state and the per-suite assertion counts. Report the exit code of each command and the sha256 of its log. If
the page suites cannot run, say so and give the model suites' result only; a page claim without a page run is not made.

## 9. Not in it

No generation counter. No lease-gated autosave snapshot and no autosave drain inside the window (contract section 6). No store
redesign, no second slot, no migration, no format or version change. No change to the identity or to any boundary. No change to
weights, rewards or the 2 s interval. No diagnostics from the diagnostic pin. No hosted dispatch and no product change to the
stale decision. Nothing here weakens a refusal.

## 10. Open items

- The contract asks for a receipt rather than a banner for A09; the suite records the settled record and bank instead of reading
  the screen.
- A16's first case needs a delay in the test's own IndexedDB wrapper; if the platform makes that unreliable, the case is
  reported as not run rather than passed.
- F2 and F3 stay open on the test side; this build does not touch them.
