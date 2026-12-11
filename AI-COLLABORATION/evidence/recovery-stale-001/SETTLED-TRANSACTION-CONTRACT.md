# RECOVERY-STALE-001 — contract for the settled full-identity backup transaction

Revision 2 (CLAUDE-R5). Supersedes revision 1 at 4cb273b. Draft for gpt review; no BUILD is authorized by this document.
Rulings Q1 to Q4 are incorporated as decisions. Findings F4 to F8 are answered in the text and in the criteria; they are not
closed here, because only the finder or the auditor closes a finding.

## 1. What is being fixed, and what is not

The identity compared at the last boundary is `hash(world) + ':' + hash({captureSettings: settings})`, and `settings`
contains the goal record, `mem` included. The goal record is written by the game on a 2 s timer (`goals.js` `check()`,
`goals.js:112`), so a goal write can land inside the backup window with no player act and no world change, and the import
is then refused as "your world changed".

The fix is a window in which the goal record cannot move, with one authorized settlement at its start. The identity keeps
its shape and `mem` keeps its place in it. Nothing is excluded and nothing is weakened.

## 2. Definitions

- **Window**: from the acquisition of the goal hold to its release, spanning settlement, capture, staging, promotion and
  the final recheck.
- **Settlement**: exactly one goal evaluation, run synchronously, authorized by the hold mechanism itself, against the
  world that is about to be captured.
- **Goal hold**: an ownership-safe hold owned by `goals.js`. A token or reference count, never a bare boolean.
- **Commit point**: the promotion of the verified staging record into the protected slot. Before it, the previous backup
  is untouched. After it, it is not.
- **Outgoing world**: the world open at confirmation. **Incoming world**: the world in the file.

## 3. The transaction

1. PREP. Raise the sim hold (existing `holdWorld()`). Acquire the goal hold and keep the token. Check the request
   identity, `request === importRequest`, before any asynchronous step.
2. SETTLE. Run the one authorized goal evaluation synchronously, under both holds. It bypasses only the goal hold it
   owns; every other rule is unchanged: `G.on`, per-milestone eligibility, the `ALL` iteration order, and the existing
   payment semantics. Due awards are paid and notified in the normal way. The goal record and the bank are now final for
   the window. Recheck the request identity after settlement, before the capture (Q1, Q2).
3. CAPTURE. `captureRecovery()` as today: full identity, `mem` included. The capture runs in the same task as the
   settlement or immediately after it, never after an await that a timer could use.
4. STAGING. Write the staging copy, read it back, verify it. Recheck the request identity after every await, as today.
5. PROMOTION. Move the verified record into the protected slot in one transaction (`saves.js:507`). This is the commit
   point.
6. FINAL RECHECK. `stillCurrent('before-replace')`, same expression, same boundary (`saves.js:674`).
7. RELEASE. Release the goal token and the sim hold, then apply the incoming world or return to the outgoing one.

## 4. What each refusal actually guarantees (F4)

Revision 1 said the previous backup survives every refusal. It does not: promotion happens before the final recheck, so a
`before-replace` refusal occurs after the protected slot has already been replaced. The guarantee splits at the commit
point, and the contract now says so.

| outcome | current world | protected slot | what may be claimed |
|---|---|---|---|
| refusal before promotion: after-queue, after-readback, readback error, corrupt readback, cancel, supersession, exception | unchanged | unchanged: the previous backup | the previous backup survives |
| refusal after promotion: before-replace fails | unchanged | holds the verified outgoing copy | the slot holds a verified copy of the world that is still open; no rollback of the slot is claimed or attempted |
| success | incoming | the outgoing world | the outgoing world is recoverable |

The only promotion guarantee is the one the code already keeps: a record reaches the protected slot only after it read
back exactly. No rollback path, no second slot, no storage redesign is proposed. The UI already names the slot "Before
last import", and after a post-promotion refusal that name still describes the world that remains open, so the label stays
true.

## 5. Hold ownership (Q4, F5)

- `goals.js` owns the hold: `acquire()` returns an opaque token and increments a count; `release(token)` decrements it
  once, and a second release with the same token is a no-op. The count reaching zero is the only thing that lets
  autonomous evaluation resume.
- Autonomous evaluation checks the count: the 2 s timer (`goals.js:112`), the `spore2:lab` and `spore2:export` listeners
  (`goals.js:110-111`), and any future entry point. Settlement passes its own token, which is the only bypass, and it
  bypasses only this hold.
- `saves.js` acquires exactly one token per import attempt, holds it through the synchronous replacement, and releases it
  in the existing `finally`.
- Nested holds: two import attempts, or a test that acquires a second token, keep the count above zero, and the record
  cannot move until both are released.
- Overlapping requests: the second attempt finds `request !== importRequest`, does nothing, and releases its own token.
- Player actions stay authoritative: a player-visible settings change, a world step or a bank change is still detected
  and still refuses, with the hold raised or not.
- Incoming-world restoration keeps working: after replacement, `Goals.load(incoming)` replaces the record whole, and the
  first evaluation after release evaluates the incoming world.

## 6. Autosave contract (F7)

- An autosave due during the window is either drained before the capture or deferred with its trigger recorded. Nothing
  is awaited that needs the goal hold released.
- A settled award may queue an autosave (`goals.js:71`). Because settlement happens before the capture, that save is
  drained in the same settlement step, not left pending across the window.
- After replacement, every autosave writes the incoming record. An outgoing-world save must never overwrite the incoming
  world's newer autosave: the post-load save at `saves.js` (400 ms after `apply`) is ordered by a generation counter, not
  by wall-clock time.
- Exactly one autosave is not a requirement (Q3). Only the ordering and the world it describes are.

## 7. Acceptance criteria

A01 The goal hold stops autonomous goal evaluation only. With the hold raised and the sim hold down, the world still
    steps (the world hash moves) and the goal record does not. The two holds are proven apart (F8).
A02 The hold is acquired before settlement and released on every path in section 4. Acquisition and release counts
    match one per attempt on each path; a duplicate release changes nothing.
A03 Settlement is synchronous, happens before the capture, and runs exactly one evaluation. It never waits for the 2 s
    timer and never skips eligibility: `G.on`, per-milestone needs, `ALL` order and payment semantics are unchanged.
A04 No autonomous evaluation runs between the capture and the final recheck. The probe's `goals` case, which is refused
    today, must import successfully afterwards; the synthetic case never substitutes for the negative controls in A14.
A05 The identity keeps its shape: world hash plus settings hash, with `goals.mem` inside it. The `settings` control still
    refuses when only a player setting moves.
A06 The three boundaries remain, with the same decision expression: after-queue, after-readback, before-replace.
A07 Every refusal path behaves as today: stale, readback failure, corrupt readback, cancel, supersession. Both viewports.
A08 On success the incoming record is loaded whole: `on`, `done`, `paid`, `flags`, `mem`. It is never merged with, or
    overwritten by, the outgoing record.
A09 A due award is settled before the capture, so the backup carries the resulting record and the resulting bank (Q2).
    Normal accounting and notification hold. A test receipt is enough; no new ledger contract. Cancellation or failure
    after settlement must not pay the same award twice.
A10 After release, the next evaluation runs against the surviving world, and the next autosave describes that world.
A11 An exception anywhere in the window releases both holds, leaves the protected slot as section 4 describes, and
    returns the world unchanged.
A12 Equivalence on the surviving world (F8, Q3): for the world that is still open, one evaluation after release gives the
    same `done`, `paid`, `flags`, `mem` and bank as uninterrupted evaluation would have, including simultaneous majors,
    path completion and repeat awards. No claim is made that every transient condition held during the hold can be
    recovered afterwards.
A13 Pre-promotion and post-promotion refusals are distinguished in the trace, the message and the evidence, and each
    claim in section 4 is tested (F4).
A14 Negative controls, each refused at its existing boundary, with the refused component named (F6):
    - `mem`: one latch added, and one latch changed in place, written past the hold so the control is not the timer;
    - `on`: true to false and false to true;
    - `done`: one added, and a same-count swap of two entries;
    - `paid`: one added, and a same-count swap;
    - `flags`: one added and one removed;
    - settings: `spore2.player` and `speed`;
    - bank: plus 100;
    - pending work: a queued autosave that would write during the window.
    The timer case is a mechanism reproduction and never replaces the `mem` control.
A15 Nested and overlapping holds (F5): two tokens held, neither releases the hold; a second import attempt is inert and
    releases only its own token; the duplicate release does not resume evaluation early.
A16 Autosaves during and after the window follow section 6: drained or deferred with its trigger, none awaited against
    the hold, and none from the outgoing world overwriting the incoming world's newer save.
A17 A post-promotion refusal leaves the world open and the promoted copy verified and loadable. It is not described as a
    preserved previous backup anywhere: message, trace or evidence.

## 8. Negative-control matrix (detail for A14)

Each row is one mutation made inside the window, with the hold raised, written past the hold so that autonomous
evaluation cannot absorb it. Each must refuse, and the trace must name the component that moved.

| mutation | expected verdict | expected component |
|---|---|---|
| mem: add a latch | refuse | mem |
| mem: change a latch in place | refuse | mem |
| on: true to false | refuse | on |
| on: false to true | refuse | on |
| done: add one | refuse | done |
| done: swap two, same count | refuse | done |
| paid: add one | refuse | paid |
| paid: swap two, same count | refuse | paid |
| flags: add one | refuse | flags |
| flags: remove one | refuse | flags |
| settings: player name | refuse | settings.player |
| settings: speed | refuse | settings.speed |
| bank: plus 100 | refuse | world hash (bank is inside it) |
| autosave queued | refused or drained by contract | pending-work line |

## 9. Not in scope

- No change to the identity's shape; no field leaves it.
- No change to the stale decision expression or to any boundary.
- No second slot, no rollback path, no migration, no version bump.
- No change to goal definitions, weights or rewards.
- No change to the 2 s evaluation interval, the 120 s autosave, or the 400 ms post-load autosave, other than the ordering
  in section 6.
- No product file is touched by the pin that carries this revision.

## 10. Open items

- RST-R3-F2 and RST-R3-F3 remain open as diagnostics on the test side; this revision does not address them.
- F4 to F8 are answered here; closing them needs the finder or the auditor, at a pin.
- A14's "written past the hold" needs a test seam that exists only in tests: a direct write to the goal record through
  `Goals.state()` and back through `Goals.load` would be absorbed by the hold only if the hold were a boolean over the
  record, which it is not. The seam must be named in the BUILD, not invented here.

## 11. Provenance

- Revision 1: 4cb273bb3364610ab0334afb8ff876c8c1df1f92, reviewed by gpt, findings F4 to F8 raised at CLAUDE-R5.
- Revision 2: this document, on branch freebuff/recovery-stale-001, no product change.
- Evidence of the mechanism: probe case `goals`, refused at 4cb273b, passing the scheduled-path reproduction.
