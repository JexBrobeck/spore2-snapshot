# Preflight — PHONE-LAYOUT-002 (check harness)

**Base:** `051d63b` — `integrate-d157`, the merged-main candidate: PHONE-FIT-001 r2 (`4529ec8`, code `940e76f`) plus
RECOVERY-TESTFIX-002 (`31fb9b0`). **Branch:** `candidate/phone-layout-002-r2` (the harness from `eb70705` rebased onto it).
**Tests only:** this branch adds `check-phone-layout.js`, its baseline and the two logs. No application file is changed,
because the layout implementation starts after WHY-SUBJECT merges (DIR-D156).

## What this is

An executable encoding of `SPEC-PHONE-LAYOUT-002` — L-01…L-06 as amended by **Amendment A**, plus **L-07** and **L-08**,
plus the **L-09** modal contract carried forward from PHONE-FIT, plus **L-10**, the DIR-D150 P3 the layout has to fix. It is
run on the merged build here, which is the layout's starting point: everything that needs the design still fails on it.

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

**One parked state for every measurement.** The harness pauses the world, dismisses the welcome card and waits 1,400 ms —
longer than the atlas rail's 800 ms repaint — before capturing or comparing bands. At desktop the clock cell is centred in
a `1fr` column between the status card and the icon strip, so a status card whose text has not settled moves `.fr-time`'s x
by 4 px; that is why the capture and the check must read the same text (see *Baseline provenance*).

## Checks

| ID | Contract, as encoded |
|---|---|
| L-01 | unobstructed planet pixels at the same viewport and state (8 px grid, `elementFromPoint` is the map canvas) must exceed the merged build by > 2%; both numbers are reported |
| L-02 | every required control present, visible, unclipped and reachable — **then** no two chrome elements intersect — in three states: default, rail open, tile card open (Amendment A order and states). In the rail-open state the panel is not itself a chrome element (covering the map is its job); the bar and the Tools control must stay reachable |
| L-03 | the event line must be **in the bar**, and the bar's controls keep identical rects as it goes absent → present → long → absent |
| L-04 | the PHONE-FIT suite is re-run in a subprocess and must exit 0; INCONCLUSIVE when the build has no suite (never a pass) |
| L-05 | the chip is non-empty and ≤ 44 px, and a real touch tap opens a sheet — not the chip itself — carrying the full text, a reachable Why? and a Close |
| L-06 | desktop 1400×850 chrome bands (`top`, `crumbs`, `time`) identical to the merged build |
| L-07 | the bar is docked at the bottom inside the viewport, its controls are fully visible and tappable, `env(safe-area-inset-bottom)` is used, the ⌄ grows the bar **upward** with its controls still reachable, and the tile card is dismissable in both clock states |
| L-08 | the chip sits below Tools with the rail open and closed, and a 24 px grid over the upper half finds the map or a visible control — an unpainted container that swallows taps is flagged |
| L-09 | a destructive action opens `role="dialog"`, `aria-modal="true"`, with an accessible name, focus moved inside, a Tab trap (forward and back), Escape to close and focus returned to the opener |
| L-10 | **DIR-D150 P3:** after saving and returning (page reload), the **Next/advice line** must point to Load — not only the save line, and not the freshly started blank world's advice |

## Result on the merged build `051d63b`

| Run | Result |
|---|---|
| 430×932 Chromium | **2 passed, 7 failed, 1 INCONCLUSIVE**, exit 1 — `checks-430x932-051d63b.log` |
| 1400×850 Chromium | **2 passed, 1 failed**, 8 INCONCLUSIVE (phone-only contracts), exit 1 — `checks-desktop-1400x850-051d63b.log` |

- **L-01 FAIL:** 259,392 px² of unobstructed planet against the same 259,392 — ratio **1.000**. This is the reference
  build, so the design's gain has to come from the layout; the check is the bar the implementation has to clear.
- **L-02 FAIL:** default and rail-open states are clean; with a tile card open the card intersects the **minimap**
  (8,712 px²) and the **Key** button (1,880 px²).
- **L-03 FAIL:** there is still no event line inside the bar — `.fr-banners` and `#advice` are stage children.
- **L-04 PASS:** the PHONE-FIT suite re-runs green on the merged build — **60 passed, 0 failed, 0 inconclusive** at 430×932
  and **12 passed, 0 failed, 0 inconclusive** at 1400×850. The carry-forward contract holds where the layout starts.
- **L-05 FAIL:** the Next card is 220×**111** (over 44), and a real tap expands **that card in place** (`distinct: false`).
  It does offer a reachable Why? (*"Why this advice?"*) — PHONE-FIT's addition — but there is no sheet and no Close, which
  is what the design and Amendment A ask for.
- **L-06 PASS:** the desktop bands are identical to the re-captured baseline. That is the point of L-06 — on the reference
  build it must not disagree, and on the layout build it is the regression guard.
- **L-07 FAIL:** the bar is at y 123…175 — at the top, not docked. The ⌄ exists (*"Show all clock controls"*) and does grow
  the bar (`grew: true`), but it grows **downward** (`upward: false`, `bottomStable: false`) because the bar is not at the
  bottom. The card dismisses in both clock states.
- **L-08 PASS.** The chip already sits below the Tools control with the rail open and closed, and the 24 px grid finds no
  unpainted container intercepting taps. This check will discriminate against a chip placed under the rail or an invisible
  overlay; it is not evidence that the design is done.
- **L-09 FAIL:** the modal is `role="dialog"` with `aria-modal="true"` but has **no accessible name**, focus is not inside
  (`active: BODY`), the first Tab leaves it, and Escape does not return focus to the opener.
- **L-10 FAIL — DIR-D150 P3 still present:** after the Save button and a reload, the save line reads *"Found 1 save and an
  autosave. Newest: Ixlo from just now. Tap Load to carry on."* while the advice line reads *"Life is still in the sea. Set
  the clock to 1 million years a step…"* — no Load in 16 samples over 4 s. Same at 1400×850 (*"Found 1 save. Newest: Ixlo
  from just now. Tap Load to carry on."*).

**Earlier runs on main `99bb51c`** are kept with their logs (`checks-430x932-main99bb51c.log`,
`checks-desktop-1400x850-main99bb51c.log`): 1 pass, 7 fail, 2 INCONCLUSIVE at 430 and 2 fail at 1400. There main had no
PHONE-FIT frame at all, so L-01 read 0.838 and L-06 disagreed by 4 px. Those two numbers were the *frame*, not the layout;
on the merged build both build-level differences are gone.

## Baseline provenance

`baseline-phone-fit.json` is captured from the **merged build `051d63b`** with `CAPTURE=1`, Chromium, `hasTouch`/`isMobile`,
DPR 2, in the same parked state as the checks (welcome dismissed, paused, 1,400 ms wait). Planet pixels: 360×740 **139,328**,
390×844 **193,728**, 400×850 **201,856**, 412×915 **241,024**, 430×932 **259,392**, 1400×850 **996,032**. Desktop bands
`top` 8,8 1384×110 · `crumbs` 618,128 165×21 · `time` 422,10 514×106. The values above 430 match the earlier capture from
`4529ec8`, which is what a merge of that commit should give.

**The 4 px note.** The first capture of this round recorded `.fr-time` at x **418** and the check then measured 422 on the
same build: the capture read the status card before its text had settled, and the card's width shifts the centred clock
cell. The parked state above fixes that in both directions — a re-capture gives 422, the run gives 422, and L-06 compares
equal. Nothing was loosened: the check still demands identical rects.

## Not checked / limitations

- **No application code is changed here, and no layout claim is made.** The harness proves it discriminates; it does not
  show the design works.
- **Only 430×932 and 1400×850 were run this round.** The other four phone widths and WebKit 430×932 are in the baseline and
  in the spec's matrix; they run when the implementation exists.
- **L-04 runs the whole PHONE-FIT matrix** in a subprocess and starts its own browser, so a layout run takes minutes. That is
  deliberate: L-04 is the carry-forward contract, not a spot check.
- **L-07's safe-area item** is a geometry assertion plus a stylesheet assertion that `safe-area-inset-bottom` is used. Native
  Safari with its toolbar expanded and collapsed, and **UX-01** (the Owner's 10-minute iPhone session), remain the Owner's.
- **L-05 requires a sheet and a Close**, per the design and Amendment A. The merged build's in-place expansion — which now
  carries a Why? — does not satisfy it; the failure detail records the Why? so the improvement is visible.
- **L-08 passes on the merged build**, as it did on main; reported as a pass and nothing more.
- **L-10's fallback** writes slot 1 with the app's own encoder when no visible Save control exists, so a layout in progress
  cannot turn the return-line check into an infrastructure failure. On the merged build the player's own Save button was
  used ("Saved to Slot 1: Ixlo, year 1, 914 KB").
- The chip, speed and bar locators are role-based and stated in the table; if an implementation changes what a control *is*
  for, the failure detail names the element it found, which is visible in the log.
- `checks-430x932-main.log` and `checks-desktop-1400x850-main.log` are the **first draft** run on `602af10` and are kept with
  its commit; `-main99bb51c` are the main runs above; `-051d63b` are the merged-build runs this preflight reports.
