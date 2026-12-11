# RECOVERY-STALE-001 — contract for the settled full-identity backup transaction

Status: draft for gpt review (DIR-D338). No BUILD is authorized by this document. The diagnostic successor pin that
accompanies it changes no product behaviour.

Ruling recorded: goal memory (snow, hot, hit, o0, low) is earned progress and stays in the stale identity. The
earlier proposal to leave `mem` out of the identity is not adopted. What follows keeps the full identity and instead
makes the identity stable for the length of the backup.

## 1. The problem this settles

The identity compared at `before-replace` is `hash(world) + ':' + hash({captureSettings: settings})`, and `settings`
contains the goal record, including `mem`. The goal record is written by the game on a 2 s timer (`goals.js` `check()`),
so a goal write can land inside the backup window with no player act and no world change. The import is then refused
as "your world changed" when nothing the player can see changed. Evidence: hosted run 48393785425, and the synthetic
case in `tests/evidence/recovery-stale-001/probe.js` case `goals`.

The fix is not a narrower identity. It is a window in which the goal record cannot move.

## 2. Definitions

- **Window**: from the capture of the recovery copy to the final recheck immediately before replacement.
- **Settled**: no pending write to the goal record, and none that can be made, for the length of the window.
- **Goal hold**: a scoped switch that stops autonomous goal checks only. It is a module variable in `goals.js`, never
  part of the record, so it cannot enter a save or an identity.
- **Sim hold**: the existing `holdWorld()` used by `confirmImport`. Unchanged.
- **Outgoing world**: the world open when the import is confirmed. **Incoming world**: the world in the file.

## 3. The transaction

1. PREP. Raise the sim hold (existing). Raise the goal hold.
2. SETTLE. Complete any goal check that is due: one check, run to completion, before the capture. Settle pending
   awards and bank changes in the same step, so the captured record is final. Settle queued autosaves: none may write
   inside the window.
3. CAPTURE. `captureRecovery()` as today, full identity including `goals.mem`.
4. STAGING. Write the staging copy, read it back, verify it. Goal hold still raised.
5. PROMOTE. Move the verified record to the protected slot in one transaction. Goal hold still raised.
6. FINAL RECHECK. `stillCurrent('before-replace')`, same decision expression, same three boundaries.
7. RELEASE. Lower the goal hold and the sim hold, then apply the incoming world, or return to the outgoing one.

## 4. Release matrix

The goal hold is lowered on every one of these paths, exactly once in effect, and lowering twice is harmless:

| path | world after | protected backup after |
|---|---|---|
| success | incoming | the outgoing world |
| refused as stale | outgoing, unchanged | the previous backup, unchanged |
| readback failure | outgoing, unchanged | the previous backup, unchanged |
| cancel or supersession | outgoing, unchanged | the previous backup, unchanged |
| exception anywhere in the window | outgoing, unchanged | the previous backup, unchanged |

## 5. Acceptance criteria (draft; gpt's wording governs)

A01 The goal hold stops autonomous goal checks only. The sim, the clock, the renderer, autosave scheduling and the UI
    behave as they do today while it is raised.
    Test: with the hold raised, a goal condition becomes true and stays unrewarded until release; a world step and a
    render tick still run.

A02 The hold is raised before the capture and lowered on every path in section 4. Raising twice or lowering twice
    has no effect.
    Test: a counter of hold/release calls equals one per import attempt on each of the five paths.

A03 A goal check that is due at capture is completed before the capture, so the captured record includes its write.
    Test: with a latch pending at the moment of confirmation, the captured record contains the latch and no stale
    record is written.

A04 No goal check, award or bank change runs between capture and the final recheck.
    Test: the probe's `goals` case (a latch due inside the window) must now import successfully, where today it is
    refused.

A05 The identity is unchanged in shape: world hash plus settings hash, with `goals.mem` inside it.
    Test: the existing `settings` case still refuses (a player setting changed mid-window); the `goals` case no
    longer does.

A06 The three stale boundaries remain, with the same decision expression: `after-queue`, `after-readback`,
    `before-replace`.
    Test: the `world` and `map` cases still refuse at the boundary they reach today; a forced step between staging
    and promotion still refuses.

A07 Every refusal path behaves as it does today: stale, readback failure, corrupt readback, cancel, supersession.
    Test: `v_save_safety_recovery` checks 3 to 9, unchanged, on both viewports.

A08 On success the incoming goal record is loaded whole — `on`, `done`, `paid`, `flags`, `mem` — and never merged
    with, or overwritten by, the outgoing record.
    Test: load a world whose record has a done milestone and a mem latch, import it, and read the live record back
    field by field.

A09 No award is granted to the outgoing world after replacement. A milestone due at the moment of replacement is
    either settled before the capture or dropped, and which one is recorded in the ledger line for the import.
    Test: make a milestone true exactly at confirmation; the outgoing record gains it before capture or not at all,
    and never after the incoming world is in place.

A10 After release, the next goal check evaluates the incoming world, and the next autosave writes the incoming
    record.
    Test: after a successful import, the first check awards on the incoming world's state, and the autosave 400 ms
    later contains the incoming record.

A11 An exception anywhere in the window lowers both holds, leaves the protected backup as it was, and returns the
    world unchanged.
    Test: throw inside the staging readback and inside the promotion transaction; no hold stays raised, no record
    changes, the world hash is unchanged.

A12 A held check never loses a milestone: the first check after release awards everything that became true while
    the hold was raised.
    Test: raise the hold, make three milestones true, release; all three are awarded, once each, with one autosave.

## 6. Not in scope

- No change to the identity's shape, and no field leaves it.
- No change to the stale decision expression or to any boundary.
- No new storage slot, no version bump, no migration.
- No change to the goal definitions, weights or rewards.
- No timing change to the 2 s check interval, the 120 s autosave, or the 400 ms post-load autosave.

## 7. Open questions for gpt

Q1 A03 requires running the goal check synchronously at capture. That is the one place where the backup would call
   the grader on a confirmed import. Acceptable, or should the settle step instead wait for the next scheduled check
   behind the hold and then capture?
Q2 A09 needs a choice: settle a due award before capture (the outgoing world keeps it) or drop it. Settling is
   simpler and keeps the record honest; dropping avoids a badge for a world the player is leaving. I propose
   settling, and recording it on the import's ledger line.
Q3 A12 assumes awards are order-free. If any milestone is meant to depend on order, say so; nothing in `goals.js`
   enforces order today.
Q4 Where should the hold live? `goals.js` is a product file, so the hold arrives in a BUILD. If gpt prefers the hold
   in `saves.js` around the call to `Goals.check()`, the change stays in one product file and `goals.js` is untouched.

## 8. What the diagnostic pin already provides

The trace now records, for a failed check with equal world and unequal settings, a digest per component of the goal
record and a boolean per component, so a refusal names `mem` alone, `done` alone, or whatever moved. The probe proves
the mechanism through the real scheduled path (a pending `c.dry` latch, no module API call), and reports the world and
the bank on both sides. A01 to A12 can then be judged from one run each, not from a photograph of a message.
