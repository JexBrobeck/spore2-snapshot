# RECOVERY-STALE-001 — contract for the settled full-identity backup transaction

Revision 3 (CLAUDE-R14). Supersedes revision 2 at f7f14f9. Draft for gpt review; no BUILD is authorized by this document.
Q1 to Q4 stand. F4 and F8 are closed at f7f14f9 and their wording is applied here. F5, F6 and F7 are answered in the text and
in the criteria; closing them belongs to the finder or the auditor, at a pin.

## 1. What is being fixed, and what is not

The identity compared at the last boundary is hash(world) plus hash of the captured settings, and the settings contain the
goal record, mem included. The goal record is written by the game on a 2 s timer (goals.js, check(), goals.js:112), so a goal
write can land inside the backup window with no player act and no world change, and the import is then refused as "your world
changed".

The fix is a window in which the goal record cannot move, with one authorized settlement at its start. The identity keeps its
shape and mem keeps its place in it. Nothing is excluded and nothing is weakened. A refusal never replaces the open world and
never rolls back a legitimate player change.

## 2. Definitions

- **Window**: from the acquisition of the import window lease to its release, spanning settlement, capture, staging,
  promotion, the final recheck and, on success, the application of the incoming world.
- **Import window lease**: the right to act in the window. It has one owner, the attempt id that acquired it. Only the owner
  may settle, capture, stage, promote, recheck or apply. It is separate from the goal hold.
- **Settlement**: exactly one goal evaluation, run synchronously, authorized by a single-use settlement capability that
  carries the owning attempt id and the phase. It is not authorized by holding a token alone.
- **Goal hold**: an ownership-safe hold owned by goals.js. A token or reference count, never a bare boolean.
- **Commit point**: the promotion of the verified staging record into the protected slot. Before it, the previous backup is
  untouched. After it, it is not.
- **Outgoing world**: the world open at confirmation. **Incoming world**: the world in the file.
- **Verified outgoing snapshot at capture**: the promoted backup copy, verified byte for byte at the moment it was staged. It
  describes the outgoing world at the capture. It does not contain any player change made after the capture, and in
  particular it does not contain the change that caused a post-promotion refusal.

## 3. The transaction

1. PREP. Acquire the import window lease for this attempt. Raise the sim hold (existing holdWorld()). Acquire the goal hold
   and keep its token. Check request identity, request === importRequest, before any asynchronous step.
2. SETTLE. Run the one authorized goal evaluation synchronously, under both holds, using the settlement capability for this
   attempt and this phase. It bypasses only the goal hold it owns, and it is refused if the goal hold count is above one or if
   the capability's attempt is not the lease owner. Every other rule is unchanged: the goals-enabled setting, per-milestone
   eligibility, the evaluation order, and the existing payment semantics. Due awards are paid and notified in the normal way.
   The goal record and the bank are now final for the window. Recheck the request identity after settlement, before the
   capture.
3. CAPTURE. captureRecovery() as today: full identity, mem included. The capture runs in the same task as the settlement.
4. STAGING. Write the staging copy, read it back, verify it. Recheck the request identity after every await, as today.
5. PROMOTION. Move the verified record into the protected slot in one transaction (saves.js:521). This is the commit point.
6. FINAL RECHECK. stillCurrent('before-replace'), same expression, same boundary (saves.js:688).
7. ON REFUSAL OR FAILURE. Release the goal token, then the sim hold. The outgoing world is unchanged and stays open. No
   replacement happens and nothing is applied.
8. ON SUCCESS. Apply the incoming world while both holds are still held: restoreGame(incoming), then Goals.load of the incoming
   record, then the incoming settings, then the post-load autosave at 400 ms. Release the goal token only after Goals.load has
   returned, and release the sim hold after that. The order of section 8 is the correction to revision 2, which released both
   holds before applying (F5).
9. EXCEPTION. Any exception in steps 1 to 8 releases both holds in a finally, releases the lease, and reports failure. If the
   exception came from applying the incoming world, the attempt says so and makes no claim about which world is open.

## 4. What each refusal actually guarantees (F4 wording applied)

Promotion happens before the final recheck, so a before-replace refusal occurs after the protected slot has been replaced.

| outcome | current world | protected slot | what may be claimed |
|---|---|---|---|
| refusal before promotion: after-queue, after-readback, readback error, corrupt readback, cancel, supersession, exception | unchanged | unchanged: the previous backup | the previous backup survives |
| refusal after promotion: before-replace fails | unchanged, including the player change that caused it | the verified outgoing snapshot at capture | a verified snapshot of the world as captured is held; no rollback of the slot is claimed; the player's later change is preserved in the open world |
| success | incoming | the outgoing world | the outgoing world is recoverable |

The only promotion guarantee is the one the code keeps: a record reaches the protected slot only after it read back exactly. No
rollback path, no second slot and no storage redesign is proposed.

## 5. Ownership, serialization and holds (F5)

5.1 Lease. One attempt owns the window at a time. The lease is taken at PREP and released at the end of the path. A second
attempt that finds the lease held does not enter the window: it marks the current attempt superseded and returns without
touching the holds, the store or the world.

5.2 Supersession direction. The newer attempt wins. The older attempt is the stale one: at its next identity check it sees
request !== importRequest, releases its own token and its lease, and exits. Revision 2 said this backwards and is corrected
here.

5.3 Settlement capability. Settlement takes a single-use capability carrying the attempt id and the phase. It is refused if
the lease owner is a different attempt, if the goal hold count is not exactly one, or if the phase is not the settlement
phase. A second token therefore cannot authorize mutation inside another attempt's capture window, and a settlement cannot
cross another attempt's hold.

5.4 Goal hold ownership. goals.js owns the hold: acquire() returns an opaque token and increments a count; release(token)
decrements once, and a second release of the same token is a no-op. The count reaching zero is the only thing that resumes
autonomous evaluation. saves.js acquires exactly one token per attempt, for the lease it owns, and releases it in the path of
section 3.7, 3.8 or 3.9.

5.5 What keeps running. The autonomous timer (goals.js:112) and every future autonomous entry point respect the count. The
player-originated listeners for the Lab and for Export (goals.js:110-111) write their flag first and then call check(): a hold
may defer the evaluation, but it must never drop the flag write, which is a player action. Player actions stay authoritative
and detectable with the hold up or down.

5.6 Incoming-world restoration. After replacement the record is replaced whole by Goals.load, and the first evaluation after
release evaluates the incoming world. The hold is not released until that load has returned, so no evaluation can run against
the incoming world with the outgoing record.

## 6. Autosave ordering (F7, revision 4)

One strategy, the code's own, kept unchanged: saveTo (saves.js:409) takes the snapshot when it is invoked, under holdWorld,
and queueSave (saves.js:424) orders the commits per slot, first in first out, with writeSave (saves.js:431) awaiting the
previous entry before it writes. No lease gate is added, no queue is drained inside the window, and there is no generation
counter and no new storage.

The rules, in order:

1. SNAPSHOT AT INVOCATION. An autosave describes the world at the moment it was invoked. A pre-action autosave keeps that
   meaning: it captures the world before the action runs.
2. COMMIT ORDER IS INVOCATION ORDER, PER SLOT. That is what queueSave already gives, and this document adds nothing to it.
3. NOTHING WAITS FOR THE LEASE OR THE HOLDS. No autosave takes its snapshot only when the lease is free, and no task in the
   import window awaits a save queue, so there is no circular wait between PREP, settlement, capture and autosave.
4. SETTLEMENT DOES NOT DRAIN. Settlement runs before the capture as one synchronous task and does not await, drain or
   inspect a queue. When a due award settles, the game may queue its normal outgoing autosave where it already does; that
   save stays an outgoing save even if it commits after the replacement, because it captured the outgoing world.
5. THE INCOMING POST-LOAD AUTOSAVE IS LAST. It is invoked after the incoming world is applied (saves.js:703) and it is
   invoked with force, so the in-flight check at saves.js:411 does not drop it. Its snapshot is the incoming world, and
   because the queue is per slot and first in first out it commits after the outgoing save and cannot be overtaken.
6. NO STALE LIVE-WORLD REFERENCE. A delayed or deferred trigger reads the live state when it fires; it holds no reference to
   a world that a replacement has closed. If it fires after the replacement, it describes the incoming world, and if it
   fires before, it describes the outgoing world.
7. CANCELLATION. The lease is released and queued saves commit as invoked. Each describes the world it captured, and that
   world was shown.

Ownership is still rechecked after any asynchronous step, as after any other await.

## 7. Acceptance criteria

A01 The goal hold stops autonomous goal evaluation only. With the goal hold raised and the sim hold down, the world still steps
    and the goal record does not. (F8, closed)
A02 Acquisition and release are balanced on every path of section 3, one per attempt; a duplicate release changes nothing.
A03 Settlement is synchronous, runs exactly one evaluation, happens before the capture, and never waits for the 2 s timer.
    Eligibility, order and payment are unchanged.
A04 No autonomous evaluation runs between the capture and the final recheck. The probe's goals case is refused today and must
    import after the BUILD; it never substitutes for A14.
A05 The identity keeps its shape: world hash plus settings hash, with mem inside it. The settings control still refuses.
A06 The three boundaries remain, with the same decision expression.
A07 Every refusal path behaves as today, on both viewports.
A08 On success the incoming record is loaded whole: on, done, paid, flags and mem. The comparison is made on the complete
    backup goal record decoded from the protected slot and the live record after replacement, not on counts (F6).
A09 A due award is settled before the capture: the complete backup goal record, including mem, and the bank in the backup equal
    the live record and bank at capture. Normal accounting and notification hold; a test receipt is enough; no award is paid
    twice on cancellation or failure.
A10 After release, the next evaluation runs against the surviving world, and the next autosave describes that world.
A11 An exception releases both holds and the lease, and leaves the store as section 4 describes.
A12 Equivalence on the surviving world: after release, one evaluation gives the same done, paid, flags, mem and bank as
    uninterrupted evaluation would, including simultaneous majors, path completion and repeat awards.
A13 Pre-promotion and post-promotion refusals are distinguished everywhere, and each claim in section 4 is tested.
A14 Negative controls, each refused at its existing boundary with the refused component named (F6):
    - the goal record: mem (one latch added, one changed in place, written past the hold), on (both directions), done (one
      added; two swapped with the same count), paid (one added; two swapped), flags (one added, one removed);
    - the world: a forced half-step, simulation pending and the world not yet advanced; and a completed world step as the
      paired control, which must refuse on the world hash;
    - player settings: name and speed;
    - bank: plus 100;
    - pending work: the existing pending-work comparison, unchanged;
    - one real player-event path: an Export event, which writes flags.export and then calls check(), so the flag write happens
      under the hold and the evaluation is deferred, not dropped.
    Autosave queueing is not tested here; it belongs to A16. The timer case is a mechanism reproduction and never replaces the
    mem control.
A15 Ownership and serialization: two tokens held keep the count at two and neither releases it; a settlement with a foreign or
    used capability is refused; a second attempt does not enter the window and releases only what it took; the older attempt
    detects supersession and exits without touching the store; neither an older release nor a newer settlement invalidates
    another protected window.
A16 Autosave ordering and contents, four planted cases in one test: a slow outgoing save whose completion is delayed past
    the replacement; a settlement-triggered autosave in the same window; a cancelled attempt; and a successful incoming
    replacement. Assert in each case: the snapshot contents match the world at invocation, so the outgoing save holds the
    outgoing world and the incoming autosave holds the incoming world after load; the commit order on each slot matches
    invocation order, with the incoming autosave last and never overtaken; the run completes with no circular wait, because
    no task in the window awaits a save queue; no hold is leaked and none is released early; the settled award appears once;
    and the final autosave describes the incoming world.
A17 A post-promotion refusal says: no replacement, the player's change preserved, and a verified outgoing snapshot at capture.
    It is never described as a preserved previous backup, in message, trace or evidence.

## 8. Negative-control matrix (detail for A14)

| mutation | expected verdict | expected component |
|---|---|---|
| mem: add a latch, written past the hold | refuse | mem |
| mem: change a latch in place | refuse | mem |
| on: true to false | refuse | on |
| on: false to true | refuse | on |
| done: add one | refuse | done |
| done: swap two, same count | refuse | done |
| paid: add one | refuse | paid |
| paid: swap two, same count | refuse | paid |
| flags: add one | refuse | flags |
| flags: remove one | refuse | flags |
| Export event under the hold: flags.export written, evaluation deferred | refuse on the next boundary, flag preserved | flags |
| forced half-step: simulation pending, world not advanced | refuse | world hash |
| completed world step | refuse | world hash |
| settings: player name | refuse | settings.player |
| settings: speed | refuse | settings.speed |
| bank: plus 100 | refuse | world hash |
| pending work queued for the old world | refuse | pending-work line |

## 9. Not in scope

- No change to the identity's shape; no field leaves it.
- No change to the stale decision expression or to any boundary.
- No second slot, no rollback path, no migration, no version bump.
- No change to goal definitions, weights or rewards.
- No change to the 2 s evaluation interval, the 120 s autosave, or the 400 ms post-load autosave.
- No product file is touched by the pin that carries this revision.

## 10. Open items

- RECOVERY-STALE-001-F2 and F3 remain open on the test side; this revision does not address them.
- F5, F6 and F7 are answered here; closing them is the finder's or the auditor's, at a pin.
- A14 needs a test-only seam to write past the hold and to force a half-step; the seam is named in the BUILD, not invented here.
- A BUILD proposal may be drafted against this revision once it is reviewed; product admission waits for F5, F6 and F7 to close.

## 11. Provenance

- Revision 1: 4cb273bb3364610ab0334afb8ff876c8c1df1f92. Revision 2: f7f14f98d96576be786b92c75a66fa36641dbc41. Revision 3: 99258b763388b9cc2f4025ab2d93bce7f8a161b0. Revision 4 is the commit that carries this text.
- gpt closed F4 and F8 at f7f14f9, and F5 and F6 at 99258b7; F7 stays open until this revision is reviewed. Q1 to Q4 stand.
- This revision changes the document only, on branch freebuff/recovery-stale-001.
