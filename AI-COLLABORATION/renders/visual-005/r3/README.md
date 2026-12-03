# VISUAL-005 r3 — evidence

Candidate: branch `visual-005-living-atlas-interface`, based on `a9146b4`, with four changes and no new features.

## Browser readings (cloud browser, dev server on port 3000, cache-busted)

| Width | rail ∩ clock | rail ∩ crumbs | crumbs ∩ clock | positive control | negative control | landmark |
| --- | --- | --- | --- | --- | --- | --- |
| 1400 × 850 | no | no | no | detects | ignores | `navigation` / "Location trail" |
| 400 × 850 | no | no | no | detects | ignores | `navigation` / "Location trail" |
| 360 × 800 | no | no | no | detects | ignores | `navigation` / "Location trail" |

Two-stage armed reading at 400 px:

> Move land is armed: pick a tile, then tap where it goes. That tap changes the world. Cancelling now stops the remaining tap; it cannot undo a land move already made.

Cancel button name: "Cancel Move land: stops the remaining tap (Escape)". After Escape: `aria-pressed="false"`, year unchanged, energy unchanged.

Save hold: a 260 ms hold was reported during the hold (`reasons: ["while a save is written"]`), where the previous 800 ms beat would usually have missed it.

## The superseded assertion

Revision 2's page test asserted `rail.bottom > clock.top` only — a vertical test that can pass while the rail and the clock still intersect horizontally. r3 replaces it with a real rectangle intersection (`a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b`) and proves the assertion can fail with a positive control (an element against itself must be flagged) and a negative control (an element against a zero-size rectangle must not be). The earlier result is kept here as superseded, not deleted.

## Known limitation

A save hold shorter than the 200 ms watch can still pass unannounced. The watch is a presentation fix only; scheduler semantics are untouched, and nothing is simulated to produce the message.

Screenshots: `r3-desktop.png`, `r3-phone.png`, `r3-narrow.png`, `r3-phone-armed.png`.
