# UX01B-F1 P2: a fruit tree in the side view could not be tapped

CLAUDE-R351 reports the owner's iPhone finding: in the close-up's side view, standing here, taps on the large fruit
trees in the foreground opened no panel, while an earlier tap in the same view opened a small plant's card. GPT-ASTRA-R29
(CLAUDE-R354) adds the design ruling: every visible plant opens its own lineage panel from its crown, trunk or attached
fruit, Inspect stays active, no world change, and the frontmost painted shape at the displayed transform wins.

## What the tap returned

Probe `tests/v_ux01b_f1_plant_pick.js`, Windows, Node v26.15.0, Playwright 1.63.0, runner `tests/serve.js`, 430x932,
mature fixture, one run each, failures kept, each case a real touch. It stands on a land tile where a fruiting plant
(Junglewood, stem 3) is drawn, then taps the centre of the crown, the trunk and the fruit of that tree, and records the
returned kind, the returned id and the card actually shown.

| Pin | Crown centre | Trunk | Fruit | Counts |
|---|---|---|---|---|
| `21abb50` (control) | card opens, and a Place tray comes up with it | finger lands on `ls-b-place`; pick null | finger lands on `ls-trayhead`; pick null | 10 passed, 12 failed, 3 skipped |
| `61bf502e` (this branch, after the fix) | card opens | card opens | card opens | 27 passed, 0 failed, 0 skipped |

An earlier, shorter form of the same probe gave 10 passed and 12 failed at `c1be45ce`, the branch before the fix.

## The cause

Not the pick geometry. The tap list holds every drawn plant, and the drawn picture of the tree lies inside the circle
the tap used (measured: the art reaches 1.06 size units up and 0.51 to each side, the circle covers 0.9 up and 0.9 to
each side). The cause is the phone shell:

1. The organism card lives in the Place tray body (`#ls-b-place`), so a card can only be seen with that tray up.
2. `frame.js` raises the Place tray when an organism card opens, and on any tap the product counts as an activation.
3. The tray covers the bottom half of the stage, and the side view draws its trees low. After the first tap the trunk and
   the fruit of the foreground trees are behind `ls-b-place` and the tray head: the finger never reaches the map,
   `Ground.hit` is never asked, and no panel opens. A small plant drawn higher up still opens its card, which is the tap
   the owner saw work. A correct hit with no card is a panel defect, and this is the panel defect.

## The fix

Two parts, both local to the side view on a phone.

The shell keeps the field clear (`frame.js`, `frame.css`, `input.js`): while the view is `ground` on a phone the organism
card docks at the top of the stage where the wide layout already docks it, the Place tray is not raised by a card or by a
tap, no tray sits over the side view when it opens, and the beat that re-homes the card into the tray leaves it docked.
The docked card sits under the top line at 34 vh and scrolls inside, over the sky, so the ground band stays tappable.
On the way into the side view a sheet is closed, as it already was for the close-up and the cell stage.

The pick follows the painting (`ground.js`), as Astra rules: each plant and fungus hit carries the picture the frame
drew and the sway it was drawn with, and a tap is answered by the frontmost picture whose pixel under the finger is
painted, read at that transform. A transparent gap lets the plant behind it be hit. Only if no painted pixel is under
the finger is a ring of up to 6 px tried, and only a shape that is really there can be taken, so a visibly different
target is never chosen. Animals and huts have no picture and keep their own circle.

## Counts after the fix

Same probe, same pin, 430x932, one run: **27 passed, 0 failed, 0 skipped**. The card opens on the crown, the trunk and
the fruit and names the same plant each time (box `[8, 108, 414, 317]`, over the sky); the map is under the finger at all
three points; no tray rises; a second tap with a card up still picks the frontmost painted plant and shows its card; a tap
where a plant is painted in front returns that plant; a tap through a transparent gap returns the plant behind it; a small
plant opens its own card; empty sky opens nothing.

At the control `21abb50` the same probe fails exactly where the owner's report points: the first tap opens the card and
the Place tray together, the trunk and the fruit then sit under the tray, `__lastGroundTap` is null, and no card opens.
That pin records no picture with a plant, so its three painted-shape cases skip.

Regression runs at the fixed pin, one run each at 430x932: `tests/v_ground.js` 7 passed, `tests/v_design_001_inspect.js`
27 passed, `tests/v_ux01_f3_viewfill.js` 19 passed, all 0 failed, no page errors.

Not run: the iPhone itself (the only place the tray, the safe areas and real touches meet), a landscape phone, the wide
layout beyond those probes, and the sway at its largest (the probe records the sway value of each picture it taps,
measured between -0.05 and +0.05, and reads its points at the transform of the frame it taps). Two limits are recorded
and left alone: a press held 700 ms and a tap that moves 12 px are not taps.
