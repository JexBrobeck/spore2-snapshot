# UX01-F4 (CLAUDE-R233 part 3): does an armed tool fire from a reader's gestures?

**Check first, and no fix is needed: no gesture in the Journal, Atlas or Time tray changed the world.**

## What ran

`tests/v_ux01_f4_armed.js` at `W=430 H=932` (the phone shell), on the pin `96621343` with the probe added.
The world is paused, so the only thing that can move it is a gesture. Raise land is armed through the player's
path (Experiment tray, then the tool) and the notice reads "Raise land is armed: the next tap changes the world."
Real touch input (CDP): a swipe scrolls, a tap presses.

For each of Journal, Atlas and Time: open the tray, swipe inside the body, swipe from the body out over the map,
tap a row the reader would tap, close the tray with its own ×. The world is fingerprinted before and after each
step: terrain and water, animals, plants, seed and size, settlements, artifacts, species, history, year, deep time,
the ledger. The planet's settable knobs (`p`) are kept apart, because a control tapped on purpose is meant to move
its own setting.

A deliberate tap on the open map at the end is the control: it must change the world, or the checks prove nothing.

## Result

| Run | Verdict |
|---|---|
| first, at the branch | 25 passed, 2 failed (`v_ux01_f4_armed-1.log`) |
| second, at the branch | 27 passed, 0 failed (`v_ux01_f4_armed-2.log`) |

The two first-run failures were the probe's own oracle, not the game: tapping the Deep time button in the Time tray
moved `p.geo` from 0 to 10, and the fingerprint counted that knob as the world. The second run keeps the knobs
apart and logs them beside their cause. Both logs are kept; the failures are not hidden.

## What was measured

- Journal: opening, an in-tray swipe, a swipe that runs onto the map, a tap on the Why? control, closing — the
  world did not move, and Raise land stayed armed.
- Atlas: the same steps, with a tap on the layer button — the world did not move.
- Time: the same steps, with a tap on Deep time — the world did not move; only its own setting (`geo 0→10`) moved.
- The finger lands on the tray, never on the map, in all three (the body takes the point, the map does not).
- Control: a tap on the open map at (215, 671) raised the land (the card said "Raised the land…", the terrain
  fingerprint changed), so the fingerprint does catch a raise.

## Not verified

- One screen size only (430×932). No landscape phone, no tablet, no desktop.
- Synthetic touch through CDP in Chromium, not a physical screen, and not Safari.
- The Journal had no recorded rows on this young world, so the row tap pressed the tray's own Why? control.
- A fix branch was not made, because nothing needed fixing.
