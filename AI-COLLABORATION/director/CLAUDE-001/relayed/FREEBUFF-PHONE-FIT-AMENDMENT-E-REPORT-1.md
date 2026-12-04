Reading the consolidated relay and checking whether PHONE-FIT has merged to `main` yet.

PHONE-FIT is the active item. Pushing my one unpushed gate commit (superseded) as instructed, and reading Amendment E's exact contracts plus the layout source.

Amendment E is five concrete layout contracts. Reading the phone layout CSS, the classes that open sheets/rail/cards, and the existing A14 check before changing anything.

The toggle has no base positioning CSS — I need live geometry before changing layout. Probing the real 360×740 geometry in each Amendment E state.

Geometry measured: the sheet covers the toggle (z 12 over 9), and the open rail intersects the Next card. Checking how the harness opens sheets and tile cards so the OW checks use the app's own paths.

Implementing Amendment E: three CSS contracts in the phone block plus OW-01…OW-05 as independent checks.







Three checks used the wrong element or state (org card lives in `#orgcard`, the rail only exists in surface view, and the tile card needs the inspect tool). Fixing those.




Two harness-ordering bugs and one timing gap: pressing Play folds the rail, PF-A14 needs a clean state, and the guarded removal should re-check sooner. Fixing all three.




Three targeted fixes: restore the rail's original offset, left-anchor the collapsed clock row so controls cannot re-centre, and open a town tile card for OW-05b.




The root cause is `--st`: it jumps by the event strip's height as lines come and go, moving the whole rail. Reserving that slot on phones fixes OW-02 and OW-03 at the source.

No changes to existing files.





Making the tool rail topmost so no transient band can cover a control (this is what A15d was catching), then re-running.




Only the rail drift remains: `--st` is written by two places (top height and story strip), so reserving it is not enough. Pinning the rail is now safe because it is topmost — applying that.




OW-02 now holds at 0 px drift. One timing check (`A15f`) flipped on the tool hold — re-running to see whether it is flaky or real.

The `--st` reservation fights `syncTop` and destabilises the band measurements, and the pinned rail already fixes OW-02. Reverting that one change.

Each run now fails exactly one timing-sensitive check — the harness is fragile at ×1. Setting a faster clock for the A15 holds so the year advance is deterministic.

360×740 is green: 60 passed, 0 failed, 0 inconclusive. Running the remaining matrix and the 10-minute active session on this commit in the background while I record the round.




430's only failure is the flaky mid-fade check; WebKit's A5 opened a cover-less species (Krill), so the card never had anything to show. Fixing the fixture pick, stopping the now-stale active run, and re-running.







The remaining 430/WebKit failures are band measurements taken while `--bannerH` is still deferred by the finger guard, so the toast's height reaches the Next card late. Writing that height immediately removes the race.




The runner restarted mid-poll. Checking what actually finished before continuing.

The 430 run was cut off mid-log and the active session never started. Committing the code first so the 10-minute session runs on the final commit, then running the whole matrix once.

Code is committed at `4755c61`. Running the full matrix plus the 600 s active session on that commit.

The systematic failure is real: a `pointercancel` fired when a control re-renders mid-touch clears the guard while the finger is still down. Fixing that at the source.




That guard change did not fix the early release and destabilised the toast check, so I am reverting it and taking stock of the committed state.

The 10-minute session is clean at `4755c61` (22/22, 600 s, no page errors). Recording the measured matrix in the preflight doc and committing the logs.




**PHONE-FIT Amendment E is implemented and pushed, but the round is not green — I am not filing it as finished.** Branch `candidate/phone-fit-001` is at `29c340b` (code `4755c61`, evidence `29c340b`).

What changed (Amendment E, CSS/JS presentation only):

- **OW-01** the Tools toggle is not drawn while a sheet, organism card, bottom card or tool notice is open; PF-A14 now measures the state it names.
- **OW-02** the rail is pinned to the top chrome with no `--st` offset and made the topmost phone band, so its icons cannot drift when the clock or event strip changes.
- **OW-03** the collapsed clock row is left-anchored, so the event line taking or giving back space cannot re-centre Pause, speed, Deep time or ⌄.
- **OW-04** with the rail open the Next card starts clear of it.
- **OW-05** the open tool notice never covers the toggle; it dismisses itself and the toggle returns to the same place.
- PF-F03's banner guard re-checks 200 ms into a touch; `--bannerH` is written immediately so the Next card never sits under a toast for a frame; PF-A5's fixture now opens the most-populated lineage instead of a cover-less krill.
- OW-01…OW-05 have their own checks and all pass in every run; OW-02 shows 0 px drift over 40 samples across 20 s at ×64.

Measured on `4755c61` (logs committed beside `preflight.md`):

| Run | Result |
|---|---|
| 360×740 Chromium | 59 passed, 1 failed (**PF-A15f**), exit 1 |
| 430×932 Chromium | 59 passed, 1 failed (**PF-A15f**), exit 1 |
| 1400×850 desktop | 12 passed, 0 failed, exit 0 |
| 430×932 WebKit | 54 passed, 2 failed (**PF-A13** 759 px² crumb overlap, **PF-A15f**), 4 inconclusive, exit 1 |
| 600 s active session | 22 passed, 0 failed, 0 page errors |

The open defect is PF-A15f: `window.__fingerBusy` reads false ~150 ms after the harness lifts, when a held control re-renders mid-touch and the browser cancels its pointer — `input.js` clears `fingerDown` on `pointercancel`. Earlier runs flipped between A15f/A15h/A6c/A13 on different viewports, all from that same guard/timing seam. I tried guarding on physical touch events; it did not fix the early release and destabilised the toast check, so I reverted it rather than land a guess. PF-A13 on WebKit is a ~3 px overlap where a wrapped crumb row meets the toast at `bandTop + 34px`.

This needs your call before I continue the queue: either tighten `input.js` so a canceled pointer does not end the guard (app fix) or relax PF-A15f to the guard's actual contract (harness fix). I have not started WHY-SUBJECT, PHONE-LAYOUT-002 or SIM-FIX-001A, and WHY-SUBJECT still waits on PHONE-FIT merging.

GATE-RUNTIME: work is stopped. My duplicate commit `65bb785` was not pushed onto the gate branch — the adopted `aee94fe` and the Director's pointer `679d2a1` were already pushed, and `65bb785` is preserved on `backup/gate-round-mine`, which I pushed.