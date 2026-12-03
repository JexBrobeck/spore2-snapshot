# VISUAL-005 — Living Atlas interface, revision 1

Branch `visual-005-living-atlas-interface`, from `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Cloud browser only; no native measurement.

## Changed files

| File | Why |
| --- | --- |
| `frame.js` | Atlas status rail, armed-tool notice with Cancel, panel dialog role + Escape + focus return, top-bar offset sync for the floating cards. |
| `frame.css` | Styling for the rail, armed notice, 44 px close target, crumb selection chip, phone/narrow layout, reduced-motion rule. |
| `view.js` | The breadcrumb text lives here: travel titles, `aria-current` on the current scale, and a "selected" chip when the selected tile is not where the camera is. No other change. |

No simulation, scheduler, save, renderer, terrain or geometry file was touched. `node --check frame.js`, `node --check view.js` pass.

## Verified in the cloud browser

- 1400×850, 400×850, 360×800: status rail renders, and its bounding box does not intersect the time controls; crumbs likewise.
- Rail reads "World running"; pausing via the existing Pause button reads "World paused by you"; deep time 10 reads "deep time 10 yr a step".
- Arming Earthquake (or Impact) shows "… is armed: the next tap on the map changes the world." with Cancel; Cancel disarms the existing tool button (`aria-pressed=false`) and hides the notice.
- Panel opens with `role="dialog"`, `aria-modal="false"`; close target 44×44; Escape closes it and returns focus to the icon that opened it (`planet`).
- Selecting a tile away from the camera centre adds the "selected" crumb chip and the tile panel opens; crumb ancestors carry travel titles and the current scale has `aria-current="page"`.
- Start screen opens over the framed stage; `?frame=0` still falls back cleanly (no rail, no armed notice, no `framed` class).
- Globe view works with the rail present.

## Not verified / known limits

- No screen-reader pass, no keyboard-only traversal of the whole sheet, no native performance or mobile device test.
- The rail's "asked ×N, reaching ×M" line was not observed live (no sustained load in this session).
- Screenshots capture layout at one instant; animation and focus rings were not exhaustively photographed.
- `fr-pausebadge` is intentionally hidden below 900 px because the rail states the same pause with its reason; that is a visible behaviour change from build 52.
