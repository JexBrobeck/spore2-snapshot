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

## Re-check of `ca1d538` (2026-12-03 ~21:30 CST)

- **PF-R1 fixed.** After 20 s with an event line: `.fr-time` = x 8…422 (430), 8…382 (390), 8…352 (360); Pause at x 13; event text ellipsised with its Why? chip visible; a tap on the chip opens a Why? sheet. 0 page errors. (`pf-cand2.png`, `pf-why-tap.png`)
- **New PF-R2 (P2): wrong subject.** On the candidate, tapping the event line "Rain on land falling: 658 mm → 627 mm…" opens **"Global mean temperature: rising"** (4 of 4 taps, desktop and phone). That fails PF-A2 ("opens the correct subject"). On base, the sampled line ("The sea is rising") opened its own subject ("Sea level: rising"), but the worlds differ, so provenance isn't settled. Script `pf4.py`.
- **P3:** the Next card at 430 still cuts its last line under the clamp (8 lines shown, the 9th partly visible).
- The pale strip is not a chrome gap: it's map terrain (agreed with Freebuff).

## PF-R2 provenance settled at source (Director, 21:40 CST)

`story.js` is **byte-identical** on `5011a3c` and the candidate. In `story.js` `candidates()` (line 239–240 at `ca1d538`) the "ordinary change" lines for **Plant cover** and **Rain on land** are both hard-wired to `sub: { type: 'climate', what: 'T' }`, so their Why? always explains global temperature. The strip's click (`build()`, line 264) faithfully opens `cur.sub`. **PF-R2 is pre-existing Story content, not a PHONE-FIT regression.** It's split out as **WHY-SUBJECT-001** (P2) so PHONE-FIT stays a layout candidate. For PHONE-FIT, PF-A2 is satisfied when the tap opens the subject Story assigned to that line (`window.__story.sub` matches `window.__lastWhy.sub`).
