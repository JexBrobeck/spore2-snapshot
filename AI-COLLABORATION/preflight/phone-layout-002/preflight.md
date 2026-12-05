# Preflight — PHONE-LAYOUT-002 (check harness only)

**Base:** `602af10` (current `origin/main`). **Branch:** `candidate/phone-layout-002`.
**Scope:** tests only — this commit adds `check-phone-layout.js` and its baseline. **No application file is changed**, because
the layout work starts after WHY-SUBJECT (DIR-D149).

## What this is

A draft harness that encodes SPEC-PHONE-LAYOUT-002 (L-01…L-08 plus the spec's matrix) and the PHONE-FIT carry-forward
**L-09** modal contract, so the layout work has an executable target before it starts. It is run against current main here
to show that it discriminates: a build that has not done the design fails it.

**Location is by role, not by name.** The harness does not require the implementation to invent class names:

| Contract | How the harness finds the thing |
|---|---|
| the bottom bar (§1 of the design) | the deepest common ancestor of `#play`, `#frdt` and `.fr-tc`, then: is it docked (`bottom ≥ innerHeight − 24`, top half of the screen)? |
| the Next chip | the smallest visible element whose text starts "Next" and is longer than "Next:", then ≤ 44 px and a tap that opens a sheet |
| required chrome | `#play`, `.fr-xcyc`, `#frdt`, `.fr-tc`, `.fr-time`, `#crumbs`, `#tools`/`.fr-tools`, `#views`, `#zin`, `#zout` |
| the confirmation modal | `.fr-confirm` (`role="dialog"`, `aria-modal="true"`) opened by whichever `[data-danger]` control exists |

## Checks

| ID | Contract, as encoded |
|---|---|
| L-01 | unobstructed planet pixels at 430×932 (8 px grid, `elementFromPoint` = `#map`) must exceed the PHONE-FIT build by > 2%; both numbers are reported |
| L-02 | every required control present, visible, inside the viewport, topmost at its centre, and no two chrome rects intersect (Amendment A order: existence first, then intersection) |
| L-03 | the bar controls keep byte-identical rects as the event line goes absent → present → long → absent |
| L-04 | the PHONE-FIT suite is re-run in-process and must exit 0 (INCONCLUSIVE when the build has no suite) |
| L-05 | the chip is non-empty, ≤ 44 px, and a real tap opens a sheet with a reachable Why? and a Close |
| L-06 | desktop 1400×850 chrome bands (`top`, `crumbs`, `time`) unchanged from the PHONE-FIT build |
| L-07 | the controls are docked in a bottom bar inside the visible viewport (Amendment A's safe-area item needs the Owner's iPhone; see Limitations) |
| L-08 | the chip sits below Tools with no overlap, and a 24 px grid over the upper half returns `#map` or a visible control — no invisible tap interceptors |
| L-09 | a destructive action opens a modal with an accessible name, focus moved inside, a Tab trap, Escape to close and focus returned to the opener |

## Result on main `602af10` (this commit's evidence)

| Run | Result |
|---|---|
| 430×932 Chromium | **0 passed, 7 failed, 2 INCONCLUSIVE**, exit 1 — `checks-430x932-main.log` |
| 1400×850 Chromium | 0 passed, **1 failed**, 8 INCONCLUSIVE (phone-only contracts), exit 1 — `checks-desktop-1400x850-main.log` |

At 430 every phone contract fails, each for a reason that names the missing design: no docked bar (L-03, L-07), no
≤ 44 px chip that opens its text (L-05, L-08), a planet area **16% smaller** than PHONE-FIT — main has no PHONE-FIT
reclaimed space — (L-01), no visible Tools toggle (L-02), and a confirmation modal with `role="dialog"`,
`aria-modal="true"` and focus inside, but **no accessible name, no focus trap, no Tab cycle and no focus return** (L-09).
L-04 is INCONCLUSIVE because main has no PHONE-FIT suite to run; that is "not executed", never a pass.

At 1400 only L-06 applies. It fails by **4 px**: `.fr-time` sits at x 418 on main and x 422 on the PHONE-FIT reference —
main lacks PHONE-FIT's clock-row change. On a layout-002 build based on PHONE-FIT the same comparison is the desktop
regression guard, and this is the number it will compare from.

## Baseline provenance

`baseline-phone-fit.json` was captured from `6ac13a1` (`candidate/phone-fit-001-r2`) with `CAPTURE=1` at 430×932 and
1400×850, after the same 1,200 ms settle the checks use, Chromium, `hasTouch`/`isMobile`, DPR 2: planet area **259,392 px²**
at 430×932 and 996,032 px² at 1400×850, plus the desktop chrome bands. It is a reference measurement, not an oracle.

## Not checked / limitations

- **No app code is changed here, and no layout claim is made.** The harness proves it discriminates; it does not show the
  design works.
- **WebKit 430×932 and the four other phone widths** (360×740, 390×844, 400×850, 412×915) are in the spec's matrix but were
  not run in this draft: the layout does not exist yet, and the fail set is identical at every phone width by construction.
  The matrix runs when the implementation exists.
- **UX-01 (the Owner's 10-minute iPhone session)** and the native Safari toolbar states in L-07+Amendment A cannot be
  produced here; L-07 asserts the viewport-relative part and the Owner's iPhone is the native evidence.
- **L-09's destructive control** is `#wipe` (the first `[data-danger]` element). If the layout work moves or renames it, the
  check follows the attribute, not the id.
- L-06 compares the desktop *chrome bands* as a proxy for "the C-A3 suite is unchanged"; the C-A3 image comparison is the
  Director's gate, not this harness.
