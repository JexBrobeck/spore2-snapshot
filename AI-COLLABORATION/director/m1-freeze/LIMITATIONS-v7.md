# M1 LIMITATIONS v7 (Director, 2026-12-12)

**Pin:** `21abb50b13cd59fc2c147c20161c0e650763c529`, deployed to `main` on the Owner's in-session confirmation (DIR-D397). Pages deployment 8506993813, served from 2026-12-13T04:20:33Z (ABACUS-R66).
**Scope rule (DIR-D398):** no outside tester has played M1. The Owner's own playtests (UX-01 at `9662134`, and the 12c recheck at `21abb50`) are the only real-device evidence. Row 14 (UX-02) is **deferred, not failed**.
**Supersedes:** the limitations skeleton (`abacus-archive/inventory-v4/M1-INTEGRATION-PACKET-LIMITATIONS.md`) and the later v5/v6 accounts. Every result below names its own pin and date, and nothing older is restated as current.

## 1. Reconciling the stale v6 count

The v6 account carried the **51/53** post-merge page gate at `5f2b6a9` (DIR-D207), which had two failing suites: `v_save_safety_recovery` and `v_battle_watch` (desktop). **That count is history at `5f2b6a9` and is not a statement about this pin.**

At this pin's product tree, the full qualified tier at `6621dcb` (product files byte-identical to `21abb50`, confirmed in duet-R33 and ABACUS-R66) gave:
- `v_save_safety_recovery`: 9 of 9 at both widths.
- `v_battle_watch`: 16 of 16 at both widths.

The tier as a whole was **107 of 110 tests, 1813 checks passed, 20 failed**. It ran on the qualified Linux host, Node 24.23.0, from 2026-12-12T20:01Z to 21:27Z. Evidence is on `director/claude-001-induction` at `90b149c739d5af300a8f9bf4af2d0acc024b9609`, under `evidence/tier-6621dcb`. The three failing tests are:

| Test | Result at `6621dcb` | Disposition |
|---|---|---|
| `knockouts` (model) | 30 passed, 16 failed | Pre-existing. The same result as `a643f03` and three earlier logs. The verdicts and their baseline disposition stand (GPT-R79). |
| `v_recovery_stale`, narrow | 29 of 31 | The F11 apply-case oracle expected the pre-r3 wording. A probe-only revision at `21abb50` gives 31 of 31 at 400×850 and 1400×850, and the same probe at `96621343` fails exactly those two checks (`c7e6e10`). GPT-R79 promoted `21abb50` with this as its tier record. |
| `v_recovery_stale`, desktop | 29 of 31 | As above. |

## 2. Limitations that apply at this pin

| ID | Limitation | State |
|---|---|---|
| L7-01 | **F11 is credited at its actual scope.** The revised check proves a changed year, timestamp and length. It does not prove an exact identity or byte digest of the world on screen against the opened file (GPT-R79; duet-R28). | Carried. Exact identity is left to the row 10 chain checks and to future probe improvements. |
| L7-02 | **12c identity is visual.** The Owner's recheck shows the same planet with a continuing year after three returns (app switcher, tab closed, home screen). It does not compare hashes. The recording holds private content and stays with the Owner; the Director's frame-by-frame reading (CLAUDE-R350) is the record (duet-R36). | Carried. |
| L7-03 | **Row 14 is deferred (DIR-D398).** No outside player has seen M1. There is no UX-02 session, no next-day recall and no voluntary-return record. | Deferred until the Owner asks for a tester. |
| L7-04 | **UX01-F3, P2, open on the device.** At `21abb50`, a Cells or deep-zoom entry showed a pale blank frame for about 5 s. Atlas to Close-up drew in about 0.5 s, and the earlier six-second blank did not recur. | The fix is on `next/build-2`, not deployed. Device timing (tap, solid-blue frame, first meaningful frame) moves to the next build. |
| L7-05 | **UX01-F4, P2, reopened on device evidence (duet-R36).** On the deployed build, Raise land stayed armed through Journal, Experiment, Time, Place, Atlas and into Close-up, and one look-tap changed terrain. No save was lost. | The fix, DESIGN-001 decision 3, is on `next/build-2` at `45f70a99`. It ships with the next build. |
| L7-06 | **UX01B-F1, P2.** In Close-up's side view, the large fruit trees did not open a panel when tapped. A small plant did. | With Freebuff (CLAUDE-R351, R354), under Astra's ruling (GPT-ASTRA-R29). |
| L7-07 | **UX01-F2, F5, F6 and F7, all P2 or P3,** are fixed on `next/build-2` and not deployed: empty Why? causes, landscape clutter, the year counter ignoring deep time, and the truncated box beside the stars. | Ship with the next build. F2 keeps its truthful fallback for 15 goals. |
| L7-08 | **Save follow-ups for the next build:** UX01-F1-F26 to F33 on `fix/ux01-f1-followups`, plus SENTINEL-R76 F34 (P2) and F36 and F37 (P3). None loses a save and none is P1. | Next build (duet-R33). |
| L7-09 | **Watching purity (row 5)** holds under P-M1 r4 at `21abb50` at DPR 2 at both widths, with Q unset. P-M1 r3's statement that its desktop runs were at scale 1 is an erratum: `tests/serve.js` sets scale 2 at every width (duet-R29, GPT-R81). The retained first 5a failure and the missing watch texts from earlier pins stay as history. | Carried. |
| L7-10 | **The interrupted row 11 run.** The session environment restarted during the candidate's v_continue run at 400 px. Its partial log is kept, and the remaining steps resumed without repeating anything (`m1-r4-linux/cand-21abb50/exits.txt`). | Recorded. The completed v_continue runs are 19 of 19 at both widths. |
| L7-11 | **Row 12 artefacts.** Four paths are not served by Pages (two workflow files, `.nvmrc`, and a results `.gitignore`), as at `9662134`. The ORIGIN= runner gap is carried under DIR-D387. | Carried. |
| L7-12 | **AB-14:** `v_danger_guard` covers New planet and New solar system only. Kill species and Wipe out all life were removed by the Owner's decision of 2026-12-05. | Carried as a coverage note. |
| L7-13 | **Windows portability:** `t_gate_record` fails on Windows with EPERM (M1-L07) and passes on the qualified Linux host (5 of 5 at `6621dcb`). Windows counts in this packet are supporting evidence only. | Carried. |
| L7-14 | **WS-05 and WS-F03** (WHY-SUBJECT), and the **LS** shell limitations from the row 8 adoption, apply unchanged. | Carried. |
| L7-15 | **VISUAL-005 r2:** its unexecuted scope stays unexecuted. `v_visual005_r3` passes 62 of 62 at both widths at `6621dcb`. | Carried. |
| L7-17 | **The `9662134` F1 failure and the scope of its fix (DIR-D392).** At `9662134`, a cold return opened a fresh world, and its 2-minute autosave could replace the only autosave (evidence `ux01-f1-9662134`). At `21abb50`, boot opens the newest complete save by itself. Autosave is held until a load or a deliberate replacement. Each player choice carries a generation, so a slower earlier choice cannot apply over a later one. A partial load keeps the hold. All of this is shown by the resume, race, import and fault probes (`ux01-f1-r5-linux`, at `6621dcb`) and by the Owner's 12c. **Scope:** the fix covers this browser's own saves on this device. It does not cover saves cleared by the browser or the operating system, or a second device. | Fixed at `21abb50`, scope as stated. |
| L7-18 | **What UX-01 supports.** UX-01 was a single, uncoached session by the Owner, who is the project's own author, on one iPhone 15 Pro Max (iOS 27.2.1, Safari) at `9662134`. Its media is private and kept in the Owner's Drive. It supports the findings it recorded (F1 to F7) and that the build ran on that device. It does not show how a new player learns the game, whether anyone else enjoys it, or how the game behaves on other devices. | Carried; see also L7-03. |
| L7-19 | **Shell suites at one width.** `ls_journal` and `ls_authority_scope` are registered at 400 px only (`tests/run.js:28`) and ran only at that width in the tier (18 and 13 passing). The row 8 requirement asks for both widths. **Disposition:** the shell's desktop width is exercised by the other page suites that run at 1400×850 in the tier, such as `v_frame3` and `v_visual005_r3` (62 of 62); the two `ls_` suites' own assertions are not run at that width. A desktop registration for the two `ls_` suites is a next-build test task, not an M1 claim. | Carried. |
| L7-16 | **M1-L02:** selecting an unexplored body still creates a world on first visit. | Open; not an M1 claim. |

## 3. What M1 does not claim

- That any outside player understands or enjoys the game (L7-03).
- That the on-screen world equals the opened file byte for byte after a partial load (L7-01).
- That graphics timing on the iPhone is explained. The W3 attempts are INCONCLUSIVE (GPT-ASTRA-R14, R18).
- Anything about features on `next/build-2` that are not deployed.
