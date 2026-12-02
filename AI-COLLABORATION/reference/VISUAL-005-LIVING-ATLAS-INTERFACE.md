# VISUAL-005 — The Living Atlas interface, first working slice

**Branch:** `visual-005-living-atlas-interface`, from canonical main `5011a3c`. **Evidence:** `AI-COLLABORATION/renders/visual-005/r1/`. Not merged, not accepted.

## What changed

| File | Change | Why this file |
| --- | --- | --- |
| `frame.js` | Atlas status rail (playing / paused by you / suspended by the current view / deep-time step / behind requested speed) reading the existing play button, `#geoRow`, `__sys().view` and `Clock.reached()`; armed-tool notice with a Cancel that presses the existing tool button; the panel sheet is a labelled dialog that closes on Escape and returns focus; top-bar height is published as `--st`. | The frame already owns the screen chrome. |
| `frame.css` | Rail and notice styling, 44×44 close target, "selected" crumb chip, responsive rules at 900 px and 420 px, reduced-motion rule for new transitions. | Same module. |
| `view.js` | Breadcrumb ancestors become travel targets, the current scale carries `aria-current="page"`, and a "selected" chip appears when the selected tile is not where the camera is. | Breadcrumb text is written there. |

No simulation, scheduler, save, terrain, renderer or representative code was touched. No dependency was added.

## Verified in the cloud browser

At 1400×850, 400×850 and 360×800: the rail clears the time controls and breadcrumbs; it reads "World running", then "World paused by you" after the real Pause button, and reports the deep-time step. Arming Earthquake shows "Earthquake is armed: the next tap on the map changes the world." and Cancel returns the tool to `aria-pressed="false"` without applying an effect. Escape closes the panel and focus returns to the panel icon. Selecting an off-centre tile adds the "selected" chip while the camera stays put. Start screen, globe view and `?frame=0` still work. `node --check` passes on `frame.js` and `view.js`; `tests/rendered-frame.js` exits 0 (output in the evidence directory).

## Known defects and unverified work

- The old pause badge is hidden below 900 px because the rail states the same pause with a reason; this is a visible behaviour change and is flagged for review.
- The "asked ×N, reaching ×M" behind-speed case never appeared live, so that branch is unproven.
- No screen-reader test, no full keyboard-only traversal, no native device and no performance measurement. Cloud screenshots are not performance qualification.
- The full `tests/run.js` suite exceeded the four-minute command limit and did not complete; only `tests/rendered-frame.js` was run.
- The left-hand zoom buttons sit close to the map-tool column at desktop width; that is pre-existing and was left alone.
