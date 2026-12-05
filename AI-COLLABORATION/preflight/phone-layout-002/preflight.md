# Preflight — PHONE-LAYOUT-002 (check harness only)

**Base:** `99bb51c` (current `origin/main`; the draft was rebased from `602af10` onto it). **Branch:**
`candidate/phone-layout-002`. **Tests only:** this branch adds `check-phone-layout.js`, its baseline and the two logs. No
application file is changed, because the layout work starts after PHONE-FIT merges (DIR-D149, DIR-D156).

## What this is

An executable encoding of `SPEC-PHONE-LAYOUT-002` — L-01…L-06 as amended by **Amendment A**, plus **L-07** and **L-08**,
plus the **L-09** modal contract carried forward from PHONE-FIT, plus **L-10**, the DIR-D150 P3 that the next round has to
fix. It is run against current main here to show that it discriminates: a build that has not done the design fails it.

Run at a phone width and at the desktop width:

```
NODE_PATH=<repo>/.tools/pw/node_modules W=430 H=932 bun tests/serve.js AI-COLLABORATION/preflight/phone-layout-002/check-phone-layout.js
NODE_PATH=<repo>/.tools/pw/node_modules W=1400 H=850 bun tests/serve.js AI-COLLABORATION/preflight/phone-layout-002/check-phone-layout.js
```

**Location is by role, not by class name.** The harness never requires the implementation to invent a selector:

| Contract | How the harness finds it |
|---|---|
| the bottom bar (design §1) | `.fr-time`, else the deepest common ancestor of `#play` and `#frdt` |
| the speed control | `.fr-xcyc` (PHONE-FIT's one-button cycler) else `.fr-speed` (the four-button menu) |
| the Next chip | the smallest visible element that carries `Next: <sentence>`; the bare `Next:` label is not it |
| the event line (design §1) | `#advice`, `.fr-banners` or `.fr-story` **when it is inside the bar** |
| Tools / rail / panel | the visible control named *Tools*; `.fr-tools`; the panel is `#sheet` |
| required chrome | `#play`, speed, `#frdt`, `#advice`, Tools, `#zin`, `#zout`, `#minimap` |
| the tile card and its dismissal | `.fr-bottom:not(.empty)`; `.fr-fold` (aria-label *Hide the card*) |
| the clock's ⌄ | `.fr-tc` (PHONE-FIT's fold/expand control), else absent |
| the confirmation modal | `.fr-confirm` / `[role="dialog"][aria-modal="true"]`, opened by the first visible `[data-danger]` |

## Checks

| ID | Contract, as encoded |
|---|---|
| L-01 | unobstructed planet pixels at the same viewport and state (8 px grid, `elementFromPoint` is the map canvas) must exceed the PHONE-FIT build by > 2%; both numbers are reported |
| L-02 | every required control present, visible, unclipped and reachable — **then** no two chrome elements intersect — in three states: default, rail open, tile card open (Amendment A order and states). In the rail-open state the panel is not itself a chrome element (covering the map is its job); the bar and the Tools control must stay reachable |
| L-03 | the event line must be **in the bar**, and the bar's controls keep identical rects as it goes absent → present → long → absent |
| L-04 | the PHONE-FIT suite is re-run in a subprocess and must exit 0; INCONCLUSIVE when the build has no suite (never a pass) |
| L-05 | the chip is non-empty and ≤ 44 px, and a real touch tap opens a sheet — not the chip itself — carrying the full text, a reachable Why? and a Close |
| L-06 | desktop 1400×850 chrome bands (`top`, `crumbs`, `time`) identical to the PHONE-FIT build |
| L-07 | the bar is docked at the bottom inside the viewport, its controls are fully visible and tappable, `env(safe-area-inset-bottom)` is used, the ⌄ grows the bar **upward** with its controls still reachable, and the tile card is dismissable in both clock states |
| L-08 | the chip sits below Tools with the rail open and closed, and a 24 px grid over the upper half finds the map or a visible control — an unpainted container that swallows taps is flagged |
| L-09 | a destructive action opens `role="dialog"`, `aria-modal="true"`, with an accessible name, focus moved inside, a Tab trap (forward and back), Escape to close and focus returned to the opener |
| L-10 | **DIR-D150 P3:** after saving and returning (page reload), the **Next/advice line** must point to Load — not only the save line, and not the freshly started blank world's advice |

## Result on main `99bb51c`

| Run | Result |
|---|---|
| 430×932 Chromium | **1 passed, 7 failed, 2 INCONCLUSIVE**, exit 1 — `checks-430x932-main99bb51c.log` |
| 1400×850 Chromium | **0 passed, 2 failed**, 8 INCONCLUSIVE (phone-only contracts), exit 1 — `checks-desktop-1400x850-main99bb51c.log` |

- **L-01 FAIL:** 217,280 px² of unobstructed planet against the PHONE-FIT build's 259,392 — ratio **0.838**, 16% less.
- **L-02 FAIL:** default and rail-open states are clean, but with a tile card open the card intersects the **minimap**
  (8,712 px²) and the **Key** button (1,880 px²).
- **L-03 FAIL:** there is no event line inside the bar at all — `.fr-banners` and `#advice` are stage children, so the
  design's "event line with its Why? in the bar" does not exist yet.
- **L-04 INCONCLUSIVE:** main has no PHONE-FIT suite. Not executed, never a pass.
- **L-05 FAIL:** the Next line is 218×**60** (over 44), and a real tap expands that same card in place (`distinct: false`)
  with no Why? and no Close.
- **L-06 FAIL:** `.fr-time` sits at x **422** on main and x **418** on the PHONE-FIT build (4 px; same 514 px width, same
  top and crumbs bands). PHONE-FIT's `frame.css`/`frame.js` are not in main, which is the difference being measured.
- **L-07 FAIL:** the bar is at y 123…241 — at the top, not docked — and main has no ⌄ control. The card does dismiss in both
  clock states (`shown: true, dismissed: true`), which is recorded rather than taken as a pass.
- **L-08 PASS on main.** The chip already sits below the Tools control with the rail open and closed, and the 24 px grid
  finds no unpainted container intercepting taps (137 painted cards exempt). This check discriminates against a chip placed
  under the rail or an invisible overlay; it is not evidence that main has the design.
- **L-09 FAIL:** the modal is `role="dialog"` with `aria-modal="true"` and focus inside, but it has **no accessible name**,
  the first Tab leaves it (`active: BUTTON Tools`), and Escape closes it without returning focus to the opener.
- **L-10 FAIL — DIR-D150 P3 reproduced:** the save line after the reload reads *"Found 1 save and an autosave. Newest: Ixlo
  from just now. Tap Load to carry on."*, while the advice line reads *"Life is still in the sea. Set the clock to 1 million
  years a step…"* — it never mentions Load in 16 samples over 4 s. At 1400 it fails the same way (*"Found 1 save. Newest:
  Ixlo from just now. Tap Load to carry on."*).

## Baseline provenance

`baseline-phone-fit.json` was captured from the **PHONE-FIT head `4529ec8`** (`candidate/phone-fit-001-r2`) with `CAPTURE=1`,
Chromium, `hasTouch`/`isMobile`, DPR 2, the same settle the checks use (welcome dismissed, world paused), via the absolute
path to this harness and `BASE_OUT`. Planet pixels: 360×740 **139,328**, 390×844 **193,728**, 400×850 **201,856**,
412×915 **241,024**, 430×932 **259,392**, 1400×850 **997,568**; desktop bands `top` 8,8 1384×110 · `crumbs` 618,128
165×21 · `time` 418,10 514×106. It is a reference measurement, not an oracle.

## Not checked / limitations

- **No application code is changed here, and no layout claim is made.** The harness proves it discriminates; it does not
  show the design works.
- **Main has no PHONE-FIT frame.** `frame.css` and `frame.js` differ between `99bb51c` and the PHONE-FIT head, so L-01 and
  L-06 on main measure "before the PHONE-FIT frame" as well as "before the layout". When PHONE-FIT merges, the baseline must
  be re-captured from the merged commit with the same command, and this harness re-run on the layout branch; the four other
  phone widths and WebKit 430×932 are in the baseline and in the spec's matrix but were not run this round.
- **L-04 runs the whole PHONE-FIT matrix** in a subprocess (minutes, and it starts its own browser). On a PHONE-FIT-based
  build it is the real carry-forward check; on main it is INCONCLUSIVE.
- **L-07's safe-area item** is a geometry assertion plus a stylesheet assertion that `safe-area-inset-bottom` is used. Native
  Safari with its toolbar expanded and collapsed, and **UX-01** (the Owner's 10-minute iPhone session), remain the Owner's.
- **L-05 requires a sheet and a Close**, per the design and Amendment A. PHONE-FIT's in-place expansion (`.fr-advice.open`,
  which already carries a Why?) does not satisfy it.
- **L-10's fallback** writes slot 1 with the app's own encoder when no visible Save control exists, so a layout in progress
  cannot turn the return-line check into an infrastructure failure; on main the player's own Save button was used
  ("Saved to Slot 1: Ixlo, year 1, 914 KB"). The check is about the return line, not the save path.
- **L-08's pass on main** is reported as a pass and nothing more; see the note above.
- The chip, speed and bar locators are role-based and stated in the table; if an implementation changes what a control *is*
  for, the failure detail names the element it found, which is visible in the log.
- `checks-430x932-main.log` and `checks-desktop-1400x850-main.log` are the **draft** run on `602af10` and are kept with its
  commit; the two `-main99bb51c` logs are the delivered harness on current main.
