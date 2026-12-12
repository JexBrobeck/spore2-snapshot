# UX01-F1 follow-ups: F26, F27, F28, F29, F30, F31, F32, F33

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
| `v_resume_import` | 14 passed, 0 failed | 5 passed, 9 failed |
| `v_resume_races` | 8 passed, 0 failed | not run at the pin in this round |
| `v_resume_faults` | 39 passed, 0 failed | not run at the pin in this round |
| `v_continue` | 19 passed, 0 failed | not run at the pin in this round |

The last three probes are unchanged by this branch. They ran at the branch to show that the change does not disturb the paths they cover. The probe that F26 to F33 changed is `v_resume_import`, and its pin run is the control above.

The pin's failures are not all evidence about F26 to F33: this probe was written for the successor, so cases 1, 2, 3 and 5 also fail there for the successor-only hold behaviour. The clean control for the follow-up findings is the new checks themselves: the label check, the `stale` return and the silent superseded failure all fail at the pin and pass at the branch.

Logs: `evidence/`.
