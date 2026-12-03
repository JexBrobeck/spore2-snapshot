# FRONTDOOR-001 — implemented (code complete, captures pending H-A2)

**Assignment:** F-A1 (Freebuff), branch `integration/frontdoor-001`, cut from `main` `5011a3c`, first commit the merge
of `visual-005-living-atlas-interface` `810af9c3`.

**Scope as issued:** the 19-item spec in `TEAM-ASSIGNMENTS.md` at `fe2ebe4` (CL-004 is item 14 there). The relay of
2026-12-03 says F-A1 is being re-cut to 14 items with CL-004 as item 14; that text was not yet in the repository when
this was written, so the table below keeps the issued numbering. No item was dropped.

**Status:** code complete. No browser, capture or test process has run — the host was Codex's until the relay, and
H-A2 is requested, not taken silently.

| # | Item | Where it now lives | Verdict |
|---|---|---|---|
| 1 | Atlas as-is | merge of `810af9c3` | In. |
| 2 | CL-001 welcome card | `index.html` `#welcome` | Deck text: "Welcome to your planet", four steps, **Start watching**. Names only controls that exist, and its deep-time target is the same 1 million the Next hint uses. |
| 3 | CL-002 views and labels | `frontdoor.js`, `frontdoor.css` | The real `#views` buttons, reordered **Solar system · Globe · Map · Close-up · Cells**, beside the zoom, current one highlighted. Rail tools use the deck's names and one-liners on hover and focus; touch shows the same in the tool card. |
| 4 | CL-003 close-up | `frontdoor.js` | Opens live when Play is on (the loop's rule is unchanged); when it opens paused, the deck's overlay says **Paused — Press Play to watch them live.** |
| 5 | CL-004 3D button | `frontdoor.js`, `vis3d-loader.js` | On the map the button asks **"3D isn't available on the map. Switch to Globe?"** with **Switch** / **Stay**; Switch goes to the globe and engages. Missing WebGL keeps the existing message. Toasts are pointer-transparent and kept clear of the camera column. |
| 6 | CL-007 clock grammar | `ui.js` `deepYears` | "lived 10 years (10 million years)"; singular/plural from `Number`: 1 year, 2 years. |
| 7 | CL-008 recent events | `frontdoor.js` | Handle reads **Recent events ({n})**; expanded it lists the last **20** ledger entries, newest first, each opening the existing Why? sheet. |
| 8 | CL-009a Evolve/Devolve | `frontdoor.css`, `powers.js` | Fixed two positions for every component; both buttons always present and named. |
| 9 | CL-012 technology | `ui.js` `techWhy` | **Known · works at {q}% · learned {year}** / **Within reach** / **Needs A and B** / **Blocked: {reason}**. "Within reach at 100%" is retired. |
| 10 | CL-014 template grammar | `frontdoor.js` `tidy` | Display-only: duplicate "Place: Place:", "in 1 years", "Built a …s", "Gripper galkorholm grew into a village" → "Galkorholm grew into a village", and "… an idea of their own took hold" → "The … had an idea of their own". |
| 11 | CL-018 destruction | `index.html`, `frontdoor.js` | **Danger** group; wipe, replace planet and replace system ask **"This can't be undone. {Action}?"** with **Cancel** (focused) and the action. |
| 12 | CL-006 doc | `PLAYTEST-CHARTER.md` Annex A2 | Names the paste box and says no renaming is needed. |
| 13 | **Item 13 (DIR-D08)** | `saves.js` `decode` | `Choose file` accepts `S2W:` text; content decides, never extension. Refusal text is the deck's exact line. |
| 14 | CL-004 (as above) | — | Same item as row 5; kept in the issued numbering. |
| 15 | PH-01 frame the land | `frontdoor.js` | Centres on the densest land window on first entry and after a deep-time change, only when no land is under the camera. |
| 16 | PH-03 phone chrome | `frontdoor.css`, `frontdoor.js` | Bounded bottom sheet, compact top bar, tool column behind one Tools toggle. |
| 17 | PH-04 speed row | `frontdoor.css` | Fixed 44 px speed buttons (40 px phone) and fixed-width Deep time. |
| 18 | PH-05 orbit builder | `start.js` | Rendered only when "Create custom star system" is chosen. |
| 19 | PH-07 units | `units.js` | `en-US` locale starts in Fahrenheit; an explicit choice wins. |

## Copy-deck adjustments (allowed only to fit space, listed per the deck)

1. **Breadcrumb wording is unchanged.** The switcher says "Solar system"; the trail still uses the renderer's own
   scale names. Changing `render.js` wording is outside F-A1's presentation set and would touch tested strings.
2. **Cells note** appears as the button's title and accessible name ("Cells: cell stage"), not a visible sub-label.
3. **Kill species** stays the map tool with Atlas's armed notice (the map is where it acts), rather than a Danger
   modal. Wipe / replace planet / replace system use the new confirmation.
4. **Close-up is not forced to auto-play.** It runs live when Play is on; the deck's paused overlay covers the other
   case, and the planet clock keeps its existing view rule.
5. **Armed notice** now reads exactly "{Tool} is armed: the next tap changes the world." — the old per-tool target
   sentence moved into the tool card's one-line.

## Verified here

- All touched scripts parse (bun): `frontdoor.js`, `frame.js`, `saves.js`, `ui.js`, `units.js`, `start.js`,
  `vis3d-loader.js`, `powers.js`.
- **Item 13 data layer:** `living`, `settled`, `mature`, `wartorn` each decode to one fingerprint from pasted text,
  from file bytes and from gzip (`living` = `20ccf6624731da8c`); unknown bytes are refused with the deck's line.
- No change to `sim.js`, `tests/`, `reference/`, `storage.js` or any save-schema field.

## Verified on the host (H-A2, 3 Dec, 1400×850 and 400×850)

Run against this branch at `67419ab` served on `127.0.0.1:8731` in the packaged Chromium. No console messages were
recorded at any point.

- **Item 1/2, welcome:** the card draws first over a running world with the deck's title, four steps and
  **Start watching**; it closes for good and does not return.
- **Item 3, the switcher:** `View: solar system, globe, map, close-up or cells` sits beside the zoom, in deck order,
  with Map pressed; at 400 px it keeps its labels and does not overlap the zoom column.
- **Item 14, 3D (CL-004):** pressing 3D on the map shows "3D isn't available on the map. Switch to Globe?" with
  **Stay** focused and **Switch** available. Switch sets `view=globe`, `body.using3d`, and the WebGL layer comes up
  (3 geometries, 29,120 triangles). Every screenshot shows the banner strip clear of the 3D and zoom controls.
- **Close-up (CL-003):** opening it while Play is on hides the overlay and the local scene advances
  (10.89 → 12.43 in one second) while the planet clock stays paused; pausing shows "Paused — Press Play to watch
  them live." and its Play resumes.
- **Recent events (items 9/10):** the handle carries the live count (`Recent events (7)`, `(53)` later) even while
  shut, opens to the newest rows first, and ends the row with a Why? control; `mature`'s seven entries read as tidy
  sentences ("Galkorholm built a harbour").
- **Danger (item 6):** Wipe out all life opens "This can't be undone. Wipe out all life?" with **Cancel** focused
  and the action inside the panel; Cancel returns with the world untouched.
- **Item 13, UI half:** `mature.s2w.txt` (1.73 MB of `S2W:` text) goes through Import → check → preview
  ("Ixlo, year 148, 14 plants, 8 fungi, 12 animals · 1 people, 9 towns") → Load, and the world comes up at year 148.
- **Real-time continuation (ACCEPTANCE-STATE-001 §3):** from `mature`, Play at ×4 without `__runSteps` ran
  149 → 151 in 5.5 s (clock reached ×4.02) with no page errors.
- **Model tier:** `bun tests/run.js --only t_loadorder` — 5 checks, 0 failed.
- **Phone (400 px):** the rail becomes two rows, speed keys keep their widths, the tap card opens from the map
  with climate and the Hide card control, and the Game sheet scrolls inside its own panel.

## Not verified yet

- No 10-minute page-exception run at either size; the session so far is a few minutes per viewport.
- The per-item capture matrix for all 19 items at both sizes (only welcome, world, close-up and 3D states were
  captured), and the base `5011a3c` before-captures to pair with them.
- The reference suite (`tests/ref_planets.js`) was not run here; C-A2's base run is the pin to compare against.
- CL-014 covers banners and the tray; the Peoples feed and Why? sheet still draw recorded text as recorded.


## R1–R13 — revision 1 status (consolidated relay 001)

Corrections: `AI-COLLABORATION/director/CLAUDE-001/FRONTDOOR-001-CORRECTIONS-R1.md`. Item numbers are the
original 19. This branch's pins: `dc4a540` (19 items), `67419ab` (copy deck), `f9c6f48` (pre-R1 evidence),
`6290d62` (intermediate — closed most rows but carried a latent ReferenceError in the R5 helper), and
**`bed1499`** = the successor to re-audit. Evidence was gathered in the host browser on `127.0.0.1:8731`
(dev rendering).

| Correction | Item(s) | Status | Location | Evidence | Remaining limitation |
|---|---|---|---|---|---|
| R1 (P1) | 5 | **Closed** in `bed1499` | `ui.js` `lineageList` / `lostBlock`; `deepYears` deleted from `orgCard` | A retained death record injected into the live archive renders under deep time: "R1 test line … lived 28 years", the panel builds 4,395 characters, no ReferenceError | The record used for coverage was injected into the page (never saved); the shipped fixtures have no death archive entries |
| R2 | 11 | **Closed** in `bed1499` | `index.html` (`kill`, `newp`, `newsys`), Danger block; `frontdoor.js` `ask()` | Rail Kill species → "This can't be undone. Kill species?" with **Cancel** focused and the tool unarmed after Cancel; New planet / New solar system sit in the Danger group with the same question | The replacement confirmations were opened but not accepted (destructive) |
| R3 | 3 | **Closed** in `bed1499` | `frontdoor.css` `#views.fr-views` | 1400×850: five buttons, 48 px tall, widths 51/41/31/45/35, no label clipping, group inside the stage. 400×850: 186 px, two columns, 48 px tall, no clipping | — |
| R4 | 15, 16 | **Closed** in `bed1499` | `frontdoor.js` `largestLand`, `centreInView`, Play collapse; `frontdoor.css` toggle | Largest 4-connected landmass (1,170 tiles) placed at the centre of the visible area (591,485), delta 0,0, inside the rect; toggle at y=686 vs Next card y=289; Play at 400 folds the rail and the toggle restores it; a replaced world re-frames | Visible-area measurement taken at 1400; the 400 framing was verified by its own call, not by the automatic first-entry timer |
| R5 | 8 | **Closed** in this revision (1a) | `insight.js` `tech()`; `ui.js` `skills()` | `wartorn`: Peoples > Technology lists 31 rows for each of the 2 peoples with no page exception; the `z` ReferenceError in the first helper is fixed. `mature`: 4 within reach, all with known prerequisites, 17 blocked | No fixture has a body-eligible skill whose prerequisite is unknown, so the blocked path is verified by construction |
| R6 | 6 | **Closed** in `bed1499` | `frontdoor.js` `paintRecent` + row click | 7 rows carrying ledger ids 7, 6, 5; clicking the first opens the Why? sheet for that exact entry | — |
| R7 | 5 | **Closed** in `bed1499` | `ui.js` `lostBlock` | With deep time at 1,000,000 a step and a retained record, the panel shows the lifetime in calendar years plus "(deep-time span not recorded)" and invents no span; no schema change | — |
| R8 | 9 | **Closed** in this revision (1a) | `frontdoor.js` `tidy`; `frame.js` `banner()`; `ui.js` `whyfeed` + Peoples feed | Deck §8 strings exact in the page, and the Peoples why feed and found feed render "Built storage pits" and "Gripper Belosshore grew into a village" instead of raw ledger text | — |
| R9 | 13 | **Closed** in `bed1499` | `saves.js` `decode` | Pasted text and encoded text files share the stricter pre-decode limit (`MAX_FILE`); no limit relaxed | Limit boundary not exercised at size |
| R10 | 1, 14 | **Closed** (`67419ab`; 3D in `67419ab`) | `index.html` welcome; `frontdoor.js` 3D handler | Welcome ends with the Close-up invitation; Map 3D → "3D isn't available on the map. Switch to Globe?" → Switch sets `view=globe` and `using3d`; rate and Deep time button do not wrap | — |
| R11 | 3 | **Closed** in `bed1499` | `frontdoor.js` long-press; `frontdoor.css` `.fr-tool.lp` | Synthetic touch pointerdown on a rail tool shows its label ("Add life") after 450 ms and clears on release | Verified with synthetic pointer events, not a physical touchscreen |
| R12 | 7 | **Closed** in `bed1499` | `frontdoor.css` `.ed-btns` | Computed layout: `grid`, two 157 px columns, 44 px buttons on one row, so Evolve/Devolve keep their positions for every component | Stylesheet measured with test buttons; the editor grid itself was not opened in this run |
| R13 | all | **Closed** in `bed1499` | `frontdoor.js` toggle always created; `frontdoor.css` | `?frame=0` still boots the old layout with no console errors; resizing to 400 px exposes the toggle with no overlap on the Next card | — |

**Formal captures are not in this run.** They run on `bed1499` after GPT-6.2's G-A2b re-audit, at 1400×850 and
400×850, against `5011a3c`.

### Revision 1a (FD-R1-01, FD-R1-02)

Exercised on `wartorn` at year 446 in the host browser, no console errors.

- **FD-R1-01 (P1), item 8:** Peoples > Technology, selecting each of the two peoples lists 31 skills and raises no exception. The `z is not defined` fault from the first known-prerequisite helper (present in `6290d62`) is fixed.
- **FD-R1-02, item 9:** the R8 formatter now covers the Peoples why feed and the found feed, not just banners and the tray: no raw "Built a storage pits"; town sentences read "Gripper Belosshore grew into a village". Ledger text is unchanged.
- Re-checked on this version: Recent tray 20 rows, ids like `21`, Why? opens the entry; R3/R4/R11/R12 measurements are unaffected.
