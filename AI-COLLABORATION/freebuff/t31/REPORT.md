# T31: Build 2 bug sweep, first visit to deep time

**freebuff, 2026-12-14. Branch `fix/nb2-sweep-advice` off `next/build-2` c41fc7bd. Held for Thursday under DIR-D406.**

## How the sweep was played

`Q` empty (a first visit, no saved profile), Chromium, freebuff's Windows box, at **430x932** and **1400x850**. The same
steps a new player takes:

1. Load. The welcome card is up; press "Start watching".
2. The New game dialog is up; press **Start**. The game starts at year 1 on the surface view, playing.
3. The Next card reads "…set Deep time to 1 million". On a phone the clock is folded into the Time tray, so open **Time**.
4. Tap **Deep time** four times: Off, 10, 100, 10,000, 1 million years a step.
5. Set speed x64 and let it run 20 s.

## Defects found

### NB2-SWEEP-1: the Next card is drawn under the tool rail on a wide screen (fixed)

**Steps.** Load with Q empty at 1400x850, close the welcome card and the New game dialog, look at the Next card on the
left of the map.

**What was wrong.** `frontdoor.css` line 67 (CL-016) lifts the card's height clamp (`max-height: none !important`) so a
third line of advice is not clipped, so the card grows to its text. The stylesheet still placed the tool rail at a fixed
198 + 56 px (74 + 56 px on a wide screen) below the card's top, and the rail is at `z-index 5` against the card's `4`.
At 1400x850 the card was 126 px tall, the rail started 56 px below it, and the rail's first two or three tools covered
the left edge of the card: the owner saw "coast to see what lives there" and "eep time to 1 million" — the first letters
of two lines of the first advice in the game were hidden behind green buttons.

Measured at the pin: card `[8,146,388,272]`, rail `[8,202,56,618]` — 70 px of overlap. The same at 1200x800 and 900x600.

**Fix.** `frame.js` publishes the card's measured height as `--advH` (never less than 56 px, so a hidden card changes
nothing); `frame.css` starts the tool rail and its tool card where the card ends, in the base rule and in the wide-screen
block. No z-index changed, so every tool stays above the card and pressable.

**Probe.** `tests/v_nb2_sweep_advice.js` — at 1400x850, 1200x800 and 900x600 it checks that the card ends above the rail,
that every line of the card answers the hit test with the card itself, and that every tool (scrolled into view) is still
tappable.

| | at the pin c41fc7bd | on the fix |
|---|---|---|
| `v_nb2_sweep_advice` at 1400x850 (it now walks four widths) | **3 passed, 6 failed** | **12 passed, 0 failed** |

The fixed card box at 1400x850 is `[8,159,380,126]` and the rail `[8,285,48,403]`: 0 px of overlap.

### T31-RAIL-F1: the base rule kept a fixed 250 px (found by Duet in duet-R66, P3, fixed)

Duet found that widths 521 to 899 use the base rule at `frame.css:58`, which my probe did not visit (it ran 900, 1200 and
1400; phones keep their own rules). There the rail started 4 px lower even with no card, and its `max-height` still
subtracted a fixed 250 px, so a taller card pushed the rail's foot into the 120 px kept for the bottom cards.

Fix: the base `max-height` now subtracts `198px + var(--advH, 56px) + 120px`, the same numbers its `top` uses, and
`v_nb2_sweep_advice` walks a fourth width, 700x900, where the base rule applies.

| | after both fixes |
|---|---|
| `v_nb2_sweep_advice` at 1400x850, walking 1400, 1200, 900 and 700 wide | **12 passed, 0 failed** |

At 700x900 the card is `[8,269,328,321]` and the rail `[8,325,56,788]`: 4 px apart, and every tool is still tappable.

## Checked and found in order: no defect

`tests/v_nb2_sweep_deeptime.js` plays the trip in full at each size.

| size | result |
|---|---|
| 430x932 | **9 passed, 0 failed** — four Deep time settings, 1 million reached, year 1 → 43, geological total 0 → 41,000,000, readout "110,460,851 years a minute · x64 asked, x22 reached: this device is behind", the totals line reads "Geological time elapsed 41,000,000 years", `#play` and `#frdt` on screen and uncovered |
| 1400x850 | **8 passed, 0 failed** — year 1 → 44, geological total 0 → 42,000,000, readout "88,063,439 years a minute · x64 asked, x18 reached: this device is behind" |

An earlier 6 s look at x1 showed a geological total of 0; that was the window, not the counter. At x1 one world year
takes 12 s, so no step had finished. Twenty seconds at x64 moves both counters, so nothing is filed for it.

## Regression checks on the fix

- `v_astra_first`, `?nostart` control, 430x932: **31 passed, 0 failed** (unchanged; the fix moves the rail only).
- The sweep saw no other defect: no element ran off the side of either screen, the clock row, the dock and the Time tray
  stayed reachable, and deep time kept the world running.

## Evidence

`evidence/` holds the raw runner logs:

- `t31-advice-before.log` — the probe at the pin, 3/6
- `t31-advice-after.log` — the probe on the fix, 9/0
- `t31-deeptime-desktop.log`, `t31-deeptime-desktop-after.log` — 8/0 both sides
- `t31-deeptime-phone.log` — 9/0 at 430x932
- `t31-first-control-after.log` — the control, 31/0

## Not checked

- iPhone/WebKit in a real device profile is T33 (abacus). This sweep is Chromium at the two sizes asked for.
- Nothing was played past 1 million years a step and 20 s of it, and no other panel (journal, design, battle, cells) was
  opened, so a defect in those is not looked for here.
- The map itself was not judged for art or colour; this sweep looks at controls, text and what covers what.
