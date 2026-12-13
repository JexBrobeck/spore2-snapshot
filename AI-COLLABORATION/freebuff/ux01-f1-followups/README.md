# UX01-F1 follow-ups: F26, F27, F28, F29, F30, F31, F32, F33, F34, F36, F37

Branch `fix/ux01-f1-followups`, from the M1 pin `6621dcb59f3116d664bad0c4c562d7328162f198`. For the next build, not the M1 candidate. The pin is not moved.

Sources: SENTINEL-R74 F26 to F30, duet-R26 F31 to F33 (numbers carried by CLAUDE-R288), and GPT-R74's ruling that F25 is answered.

## What changed in `saves.js`

| Finding | Change |
|---|---|
| F26 P2 | A copy promoted by an import a later choice overtook is kept, because it holds a real world the player had on screen. The slot now says so: `Before last import (from an import a later choice overtook)`, kept in `spore2.backupNote` so it survives a reload, and cleared when an import completes and its copy becomes the current one. Nothing is said at the moment it happens, so the later choice keeps its own status. |
| F27 P2 | `apply` returns `'stale'` for a refusal, not `false`. `loadFrom` returns `'stale'` after its post-read check and in its catch. The unbacked import stops on `'stale'`. The backed import maps it to `stale-choice`, never to `partial`. No caller reads a refusal as an empty slot or a partial load. |
| F31 P3 | The recovery-copy failure message is said only while this import still owns the choice: `choiceGen === gen` and the world is still the captured one. |
| F32 P3 | The import panel repaints only while this import owns the choice (`choiceGen === mine`), so a stale failure cannot repaint over a later Load. |
| F33 P3 | Both 400 ms autosaves after an import check the generation first, so a later choice's warning is never overwritten by an earlier choice's write. |
| F25 | Not taken: GPT-R74 rules it answered by the post-read generation check. |
| F34 P2 | The whole recovery-copy catch speaks only while this import still owns the choice (`choiceGen === mine`), so a failure a later choice cannot see is not said over it. The kept-copy label is written with the generation that set it, and an older generation never writes over a newer label. |
| F37 P3 | The label belongs to one copy, so it is cleared when that copy is replaced (the promotion in `saveRecovery`), and no label describes a copy that is gone. If the import is then overtaken, the new label is set with its own generation. The delete path is not reachable in the panel: the import copy is read-only and has no clear button, so nothing is added there; that half of F37 is put to the Director. |
| F36 P3 | Every `apply` now carries a generation: the two player paths already passed one, boot passes the scan's own generation, and `Saves.apply` passes the one it takes. Boot's check and its apply also run in one task, and the comment says why the generation still makes it safe if a later change puts an await between them. |

F34 and F36 change code, not an observable message in a stageable order: the catch runs synchronously, so a later choice cannot land inside it, and no apply is left without a generation. Their evidence is the source change and the unchanged passing checks. F37 has a staged check in the probe (case 8).

## What changed in `tests/v_resume_import.js`

- F28: the stored identity of slot1 is verified immediately before case 5 races on it.
- F29: the header states that case 5's slow read is a scheduling control, and why that order is legal for IndexedDB.
- F30: case 2 records that the backed path leaves a recovery copy before it replaces anything, and the header says why its speed is never at risk.
- F26, F27, F31, F32, F33: new cases 6 and 7. Case 6 has a control (a failing copy write still speaks when it owns the choice) and a superseded case (the copy is kept and labelled, the message is not said, no delayed write). Case 7 shows a superseded manual load returning `stale`.
- The probe also runs at the pin now: `Saves.holding` and `Saves.commitReplacement` are guarded, so an older build fails checks instead of throwing.

## Counts

Host: Windows, Node `v26.15.0`, Playwright 1.63.0, runner `tests/serve.js`, one run each, no rerun of a pass.

| Probe | Branch | Pin 9662134 (control) |
|---|---|---|
| `v_resume_import` | 15 passed, 0 failed | 11 passed, 4 failed at `6621dcb`; 14 passed, 1 failed at `b595454e` |
| `v_resume_races` | 8 passed, 0 failed | not run at the pin in this round |
| `v_resume_faults` | 39 passed, 0 failed | not run at the pin in this round |
| `v_continue` | 19 passed, 0 failed | not run at the pin in this round |

The last three probes are unchanged by this branch. They ran at the branch to show that the change does not disturb the paths they cover. The probe that F26 to F33 changed is `v_resume_import`, and its pin run is the control above.

The pin's failures are not all evidence about F26 to F33: this probe was written for the successor, so cases 1, 2, 3 and 5 also fail there for the successor-only hold behaviour. The clean control for the follow-up findings is the new checks themselves: the label check, the `stale` return and the silent superseded failure all fail at the pin and pass at the branch.

`b595454e` is the control for F37: it has F26, so the label is present, and case 8 fails there because the label survives a replaced copy (`14 passed, 1 failed`). At the branch the same check passes. At the M1 candidate `6621dcb` case 8 fails for a different reason: that build never writes the label at all, so the precondition is not met, and its count is reported as it stands.

Logs: `evidence/`.

## SENTINEL-R72-F11, F14 and F16 (CLAUDE-R364 part 2, in the order the Director gave)

The three findings the Director ordered first, each with its own probe case in `tests/v_resume_followups.js`, and a
control at `21abb50` for every case. One run per pin, failures kept.

- F11: `saveTo` refused an autosave while the hold was up, but the refusal ran before the queue, so a write that was
  already waiting its turn ran its own checks later and wrote to the auto slot. The rule now runs again at the moment of
  the write, and once more immediately before the record is stored, so nothing reaches the auto slot while a world is
  still owed. The probe slows only the writes, so the hold goes up long before the queued write's turn comes.
- F14: a release of the hold now says so where it happens. A complete load ends its message with "Autosave is running
  again.", and a confirmed replacement says "Autosave is running again: <reason> replaced the world that was waiting."
- F16: `commitReplacement` keeps the reason it is given in `Saves.lastReplacement()` (`why`, `when`, `released`), so the
  audit trail the path list describes exists in the code and a probe can read it.

Counts, 430x932, one run each:

| Probe | This branch | Control `21abb50` |
|---|---|---|
| `tests/v_resume_followups.js` | 10 passed, 0 failed | 5 passed, 5 failed |
| `tests/v_save_safety.js` | 12 passed, 0 failed | not run (covers the same store, unchanged by this commit) |
| `tests/v_save_safety_recovery.js` | 9 passed, 0 failed | not run |
| `tests/v_resume_faults.js` | 39 passed, 0 failed | not run |
| `tests/v_continue.js` | 19 passed, 0 failed | not run |

At the control the five failures are the three findings themselves: the queued write reports success and adds a record
after the hold went up, the plain load's message has no release in it, the replacement's message names nothing, and
`Saves.lastReplacement` does not exist.

Not started in this session: SENTINEL-R73-F22, F23, F24. Not run: the desktop size for the new probe, and the whole
sweep on this branch.

### The oracle test at this branch

This branch was older than the oracle commit, so its own `tests/v_recovery_stale.js` expected the older import message:
it gave **29 passed, 2 failed** at `fd2123a6`, and both failures were that older copy of the test, which asks for
"Could not finish loading the world" where the import now reports a partial load. Main `21abb50` is merged into this
branch as `55e405a1`, and with the oracle's own test the branch gives **31 passed, 0 failed** (430x932, one run). The two
failures are recorded as a stale test, not a product bug, and the test is the oracle's copy, not edited here.
