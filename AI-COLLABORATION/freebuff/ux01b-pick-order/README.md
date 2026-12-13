# UX01B-PICK-F1 and F2: an animal in front of a plant is picked where it is drawn

Claude's review of `FREEBUFF-R47` (CLAUDE-R374) found that the pick asked for painted pixels first, so a hit with no
picture (an animal or a hut) was reached only when no plant ink lay within 6 px, and the ground tap then opened the plant
behind it. Branch `fix/ux01b-pick-order`, off the pin `69a22f90`.

## The fix (`ground.js`)

One walk, front to back. A hit holds the point where its ink is when it has a picture, and inside its own drawn shape's
circle when it is an animal or a hut. A plant or a fungus that carries no picture at that frame was not drawn at that
frame, so it holds nothing and can never take a point from a plant that is painted. The 6 px finger ring is tried only
after that walk misses, and it walks the same rule, so it never takes a target that is plainly elsewhere. The old final
step, a nearest-circle pass for hits without a picture, is gone: the single walk replaces it.

## The probe (`tests/v_ux01b_f1_plant_pick.js`)

- F2, a case for the animal: `atTile` looks for an animal whose drawn point no later hit covers and which stands over a
  plant's ink, and the case taps that point and requires the animal and its card.
- F2, one expectation taken from the drawn frame instead of the product's own formula: `__pk.onScreen` reads the pixel the
  page drew at the point and compares it with the pixel each candidate picture holds there, so the expected pick comes from
  the composited frame. When the layers do not yield one picture at the point, the case says so in a note and is not
  checked; it never passes on the product's own test.
- The tile scan also prefers a tile that has both a fruiting plant and an animal.

## Counts

Host: Windows, Node v26.15.0, Playwright 1.63.0, runner `tests/serve.js`, 430x932, one run per pin, failures kept.

| Probe | This branch | Control `69a22f90` |
|---|---|---|
| `tests/v_ux01b_f1_plant_pick.js` | 28 passed, 0 failed, 1 skipped | 27 passed, 0 failed, 1 skipped |
| `tests/v_ground.js` | 7 passed, 0 failed | not run |
| `tests/v_design_001_inspect.js` | 27 passed, 0 failed | not run |
| `tests/v_ux01_f3_viewfill.js` | 19 passed, 0 failed | not run |

## What this does not show

The animal case **skipped** on both pins: no animal stood over a plant on any of the 60 tiles the probe tried in this
world, and none after the living fixture was loaded either. So the plant cases are unchanged at both pins, and the case
that F1 is about has not yet been seen to pass. The fix is therefore written and its plant path is proven unchanged, but
the animal path is not proven by a passing run. The camera also never saw the change: no screenshot of an animal being
picked is in this record.

Not run: the desktop size, and the iPhone.
