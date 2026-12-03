# FRONTDOOR-001 — implemented (code complete, captures pending H-A2)

**Assignment:** F-A1 (Freebuff), branch `integration/frontdoor-001`, cut from `main` `5011a3c` and merged with
`visual-005-living-atlas-interface` `810af9c3`.
**Status:** all 19 items are in the working tree and committed. Nothing is merged to `main`.

This record lists where each item lives and what could not be checked without the shared host. The host was
Codex's for H-A1b while this code was written; no browser, capture or test process was run here.

| # | Item | Where it now lives | Verdict |
|---|---|---|---|
| 1 | Atlas as-is | merge of `810af9c3` | In (merge commit is the branch's first commit). |
| 2 | CL-001 welcome card | `index.html` `#welcome` | Rewritten: no "Fast forward" (there is no such control), the deep-time target is `1 million yr` and matches the Next hint, one next action, and the panels are named where they actually are. |
| 3 | CL-002 views and labels | `frontdoor.js` (`#views` → `.fr-views`), `frontdoor.css` | The real Map/Globe/System/Close-up/Cells buttons now sit beside the zoom. Rail tools state their names on hover and keyboard focus, and the existing tool card names them on tap. |
| 4 | CL-003 close-up paused | `frontdoor.js` `.fr-closeplay` | Close-up shows an unmistakable paused card with one Play action; pressing it clicks the existing Play control, and the planet clock stays paused in that view. |
| 5 | CL-004 3D button | `vis3d-loader.js` | In World view the button moves to the globe and then engages; a layer that cannot start says why (existing messages) instead of doing nothing. Toasts are pointer-transparent and sit under the top bar. |
| 6 | CL-007 clock grammar | `ui.js` `deepYears` | A lineage's "lived N years" in deep time also states the geological span ("(10 Myr of deep time)"). |
| 7 | CL-008 recent events | `frontdoor.js` `.fr-recent` | A Recent tray beside the time controls lists the last six ledger entries from the ledger itself; every row opens the existing Why? sheet. |
| 8 | CL-009a Evolve/Devolve | `frontdoor.css` `.dline`, `powers.js` | Fixed two positions for every component (`minmax(72px,96px) 44px 1fr 44px`), with both buttons always present and named in their labels and titles. |
| 9 | CL-012 "within reach" | `ui.js` `techWhy` | "Within reach" stays for a skill whose forerunners are known; a body-capable skill whose forerunners are missing says "needs X". |
| 10 | CL-014 template grammar | `frontdoor.js` `tidy` | "Galkora: Galkora:", "in 1 years", "Built a …s" and the subjectless "an idea … took hold" are corrected **as displayed**. Recorded event text is not rewritten: that keeps save bytes, the world fingerprint and every reference expectation untouched (see the stop rule). |
| 11 | CL-016 Next card | `frontdoor.css` | Three lines fit; the card no longer clips its last line at either viewport width. |
| 12 | CL-018 destructive action | `index.html` `.fr-danger` | "Wipe out all life" is out of the plant row, in its own bordered Danger block, still behind the two-tap confirm. |
| 13 | CL-006 doc | `AI-COLLABORATION/PLAYTEST-CHARTER.md` Annex A2 | The import route now names the paste box and says no renaming is needed. |
| 14 | **Item 13 (DIR-D08)** | `saves.js` `decode` | `Choose file` accepts the `S2W:` text form. The reader decides by content, never by extension: text → base64 → gzip/JSON, a gzip file, or raw JSON. Same validation, no schema change. |
| 15 | PH-01 frame the land | `frontdoor.js` `frameLand` | On first entry and after a deep-time change, the map centres on the densest land window (summed-area table) **only when no land is already under the camera**. Phones use a wider framing. |
| 16 | PH-03 phone chrome | `frontdoor.css`, `frontdoor.js` | On a phone the tile card is a bounded bottom sheet, the tool column folds behind one Tools toggle, and the top bar is compacted. |
| 17 | PH-04 speed row | `frontdoor.css` | Speed buttons are a fixed 44 px (40 px on phones) and Deep time a fixed width, so the row cannot shift under a tap. |
| 18 | PH-05 custom system editor | `start.js` | The orbit builder is rendered only when "Create custom star system" is chosen, so Start is above the fold. |
| 19 | PH-07 °F default | `units.js` | A browser whose locale is `en-US` starts in Fahrenheit; an explicit earlier choice wins, and the toggle is unchanged. |

## What was verified here

- Every touched script parses (`bun` on `saves.js`, `units.js`, `start.js`, `ui.js`, `vis3d-loader.js`,
  `powers.js`, `frontdoor.js`; `index.html` is markup, not checked as JS).
- **Item 13, data layer:** `tests/fixtures/{living,settled,mature,wartorn}.s2w.txt` each decode identically from
  (a) the pasted text, (b) the file's bytes as `Choose file` now supplies them, and (c) a gzip export of the same
  world — one fingerprint for all three (`living` = `20ccf6624731da8c`). Bytes that are neither a world nor
  `S2W:` text are refused with a readable reason.
- No change to `sim.js`, `tests/`, `reference/`, `storage.js` or any save-schema field; the only change in
  `saves.js` is the reader's input handling.

## What is not verified (needs H-A2)

- Nothing was rendered. Layout at 1400×850 and 400×850, overlap, the phone toggle, the close-up card and the
  Recent tray are **unseen**; CSS-only items (11, 17, 18) are reasoned, not observed.
- No page-exception run, no fixture round trip through the real UI, no model tier, no reference suite — H-A2
  deliverables.
- Item 14's acceptance also needs the **UI** route (file picker → preview → Load) and a fingerprint comparison
  through two forms of one world in the browser. The data-layer half is proven; the UI half is not.
- CL-014's display-time fix covers banners and the Recent tray. The Peoples feed and Why? sheet still draw the
  recorded text as recorded; widening the tidy is a follow-up, not a silent change to data.
