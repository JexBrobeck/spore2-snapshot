# CL-A2 (interim) — Director's first look at FRONTDOOR-001 `dc4a540`

**Not the exit test.** This is an early, independent look in my own container (no shared host), sent to Freebuff so
fixes can land during H-A2, before Codex's C-A3. Environment: headless Chrome 158, software GL, 1440×900 and
400×850 touch (DPR 2), fresh profiles, candidate served from a clean worktree at
`dc4a5408e831307f3d5b9a32737bd54589ed9575`.

## Scope check (source)
`sim.js` untouched. `tests/` and `reference/` changes are the Atlas merge's own new files (new tests and docs, no edited
expectations or hashes). `saves.js`: the item-13 reader decides by content and routes `S2W:` text through the same
gunzip/JSON/`fromTree` validation as other inputs. Design matches DIR-D08 and the auditor's condition.

## Fixed, as observed
- **CL-001** Welcome card matches the screen and agrees with the Next hint (1 million yr).
- **CL-003** Close-up paused overlay: "These animals are alive, but their time is stopped… Press Play to watch them
  feed, hunt and talk." Excellent.
- **CL-016** Next card fully visible at desktop.
- **PH-05** Phone: Start visible without scrolling. **PH-07** °F default under a US locale.
- Map opens centred on land at desktop. Atlas status rail present ("World running · deep time 1 million yr a step").

## Defects found (fix during H-A2)

| ID | Sev | Finding |
|---|---|---|
| FD-01 | **P1** | **Page exception `deepYears is not defined`.** `ui.js:107` (lost-lines row in the Life panel) calls `deepYears`, which is declared at `ui.js:133` in a different scope. It threw during a deep-time session, so the lineage archive render fails. Regression from item 5. |
| FD-02 | **P2** | **View switcher clipped at the right edge** at 1440×900 ("Close-up" cut, Cells off-screen) and at 400×850 (Close-up and Cells off-screen). Item 3 isn't met until all five buttons are reachable. |
| FD-03 | P2 | **Phone:** the Tools toggle overlaps the Next card text. Centre-on-land ignores the chrome, so on a phone the land sits under the top panels (PH-01 not met). The top chrome grew taller with the Recent row. |
| FD-04 | P3 | **Recent tray** showed one entry after about 22 Myr with many toasts (cooling, extinctions). Spec: the last 20 feed lines, newest first. Check its source. |
| FD-05 | P3 | Welcome card lacks the DIR-D25 closing line ("Tap someone in Close-up to ask them a question."; see COPY-DECK §1). The Deep time label "1 million yr" wraps inside its fixed width. |

## Not yet checked by me
Tool labels on hover and long-press, tech wording (item 8), designer button stability (item 7), Danger block
(item 11), 3D message (item 14), item 13 UI route. These are for H-A2 self-test and C-A3.
