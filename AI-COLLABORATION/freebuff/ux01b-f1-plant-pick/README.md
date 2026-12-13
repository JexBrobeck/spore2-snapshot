# UX01B-F1 P2: a fruit tree in the side view could not be tapped

CLAUDE-R351 reports the owner's iPhone finding: in the close-up's side view, standing here, taps on the large fruit
trees in the foreground opened no panel, while an earlier tap in the same view opened a small plant's card.

## What the tap returned at the pin

Probe `tests/v_ux01b_f1_plant_pick.js`, Windows, Node v26.15.0, Playwright 1.63.0, runner `tests/serve.js`, 430x932,
mature fixture, one run each, failures kept. It stands on a land tile where a fruiting plant (Junglewood, stem 3) is one
of the plants drawn, then sends real touches at the centre of the crown, the trunk and the fruit of that tree.

| Pin | Crown centre | Trunk | Fruit | Counts |
|---|---|---|---|---|
| `21abb50` (control) | card opens; a Place tray comes up with it | finger lands on `ls-b-place`; pick null | finger lands on `ls-trayhead`; pick null | 10 passed, 12 failed |
| `c1be45ce` (this branch, before the fix) | card opens; a Place tray comes up with it | finger lands on `ls-b-place`; pick null | finger lands on `ls-trayhead`; pick null | 10 passed, 12 failed |

## The cause

Not the pick geometry. The ground view's hit list holds every drawn plant, and the drawn picture of the tree is inside
the circle the tap uses (measured: the art reaches 1.06 size units up and 0.51 to each side, the circle covers 0.9 up
and 0.9 to each side). The cause is the phone shell:

1. The organism card lives in the Place tray body (`#ls-b-place`), so a card can only be seen with that tray up.
2. `frame.js` raises the Place tray when an organism card opens, and on any tap that the product counts as an activation.
3. The tray covers the bottom half of the stage, and the side view draws its trees low, so after the first tap the trunk
   and the fruit of the foreground trees are behind `ls-b-place` and the tray head. The finger never reaches the map, so
   `Ground.hit` is never asked and no panel opens. A small plant drawn higher up still opens its card: that is the tap the
   owner saw work.

## The fix

The side view is a field the player taps, so the shell keeps it clear:

- `frame.js`: while the view is `ground` on a phone, the organism card docks at the top of the stage (`fr-orgdock`, the
  dock the wide layout already uses) instead of the Place tray, the Place tray is not raised by a card or by a tap, no
  tray sits over the side view when it opens, and the beat that re-homes the card into the tray leaves it docked.
- `frame.css`: on a phone that docked card sits under the top line, over the sky, at 34 vh and scrolls inside, so the
  ground band and every plant the side view draws stay free.
- `input.js`: the existing rule that closes a sheet on the way into the close-up or the cell stage now covers the side
  view too, for the same reason it was written.

Nothing changes on a wide screen, and no other view changes: outside the side view the card goes back to the Place tray
exactly where the phone shell already keeps it.

## Counts after the fix

Same probe, same pin, 430x932, one run: **22 passed, 0 failed**. The card opens on the crown, the trunk and the fruit
(its box is `[8, 108, 414, 317]`, over the sky), the map is under the finger at all three points, no tray rises, and a
second tap while a card is open still picks the plant and leaves the card in place.

Regression runs at the same size on the same command: `tests/v_ground.js` 7 passed, `tests/v_design_001_inspect.js`
27 passed, `tests/v_ux01_f3_viewfill.js` 19 passed, all 0 failed, no page errors.

Not run: the iPhone itself (the owner's device is the only place the tray, the safe areas and real touches meet), a
landscape phone, the wide layout beyond the probes above, and the two limits the probe records and leaves alone (a press
held 700 ms and a tap that moves 12 px are not taps). The raw runner logs of the two probe runs were not kept; the probe
prints its own counts and the table above is those counts.
