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

## Not verified (needs H-A2)

- Nothing rendered: layout at 1400×850 / 400×850, the confirmations, the tray, the phone toggle and the close-up
  overlay are unseen.
- No page-exception run, no UI fixture round trip, no model tier or reference suite.
- Item 13's UI half (picker → preview → Load) and the two-forms-one-fingerprint check through the interface.
- CL-014 covers banners and the tray; the Peoples feed and Why? sheet still draw recorded text as recorded.
