# PHONE-FIT-001 — Director check of `1f322af` (Chromium, touch, mobile)

**Result: RETURNED to Freebuff. One new P1. Not ready for the Owner's iPhone recheck.**

Scope verified: diff vs `main` `61b09cd` touches only `frame.css` and `frame.js` (+ preflight docs); `main` is an ancestor.

| Check | Base `61b09cd` | Candidate `1f322af` |
|---|---|---|
| Next-card Why? topmost at 430×932 | **not topmost** (reproduces PF-01) | topmost |
| Page errors (15–20 s run) | 0 | 0 |

## PF-R1 — P1: collapsed clock row overflows once an event line appears

Fresh load (≤ 6 s, before any event line): `.fr-time` = x 103…327 at 430 wide; Pause at x 108. **After ~15–20 s, when the event line ("Rain on land falling: 684 mm → 603 mm…") appears inside the collapsed row, `.fr-time` grows to x −75…505 (580 px wide, centred)**:
- **Pause/Play is off-screen left** (x −91…−35) at 430×932 and 390×844.
- The event text runs off the right edge, so **its Why? is off-screen**: zero banner Why? controls are visible.

Screenshots: `evidence/phone-fit-director-1f322af/cand-430x932-after-15s.png`, `cand-430x932-after-20s.png`, `cand-390x844-after-20s.png`. Scripts `pf.py`, `pf2.py` in the same folder.

**Why the preflight missed it:** the checks run before the first event line arrives. PF-A1 requires *both* Why? controls present, and here the banner's Why? isn't present at all, so it should FAIL rather than pass.

**Also seen (P2):** the Next card clips its third line and the Why? pill overlaps the text at 430 wide; a pale empty strip runs under the map at the bottom of the screen at 430×932.

## Required before resubmission

1. Fix the row so the collapsed clock never exceeds the viewport. The event line wraps or truncates inside its own box **with its Why? always visible**; Play/Pause, speed and Deep time stay on screen.
2. Checks must **wait until at least one event line is shown** (or drive one), then run PF-A1/A2/A3/A6 at every viewport, and also assert that every chrome rect lies within `[0, innerWidth]`.
3. Re-run the negative controls and the active 10-minute session. Then I re-check and send the build to the Owner.
