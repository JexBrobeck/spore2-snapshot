# SPEC — PHONE-FIT-001: the phone screen must not fight the player

**Source:** Project Owner's first play session on `main` (2026-12-03 16:13 CST, his own phone). **Base:** `main` `ddc9503`. **Priority:** next candidate, **ahead of LIVING-GLOBE** (the Owner plays mainly on phone). Presentation only: CSS/DOM layout in `frame.css`, `frontdoor.css`, and layout code in `frame.js`/`frontdoor.js`/`index.html` if needed. **Protected:** `sim.js`, `culture.js`, `saves.js`, `speech.js` logic, tests' expectations, references, save schema, RNG.

## Owner findings (verbatim meaning)

| ID | Finding | Severity |
|---|---|---|
| PF-01 | The deep-time / time control panel is very much in the way; with it up, **Why? can't be tapped**, and taps seem obstructed by it. | **P1** (core function unreachable on primary platform) |
| PF-02 | Tools in the pop-up toolbar can be **slid out of the box**; they don't stay where they belong. | P2 |
| PF-03 | After tapping an organism, he **can't scroll down to the Close / Evolve buttons**. | **P1** (panel can't be closed or used) |
| PF-04 | (Smoke, Director) Next card overlaps the green event banner (was FD-POST-04, folded in here). | P2 |

## Required behaviour

1. **Time panel on phone is compact and collapsible.** At phone widths it shows one row (Play/Pause, current speed, Deep time state) plus a control to expand the rest; collapsed state persists per device. It never covers the event banner's Why?, the Next card's Why?, or the view switcher.
2. **No element covers another element's tap target.** Every visible button/link in the top area, banner, Next card, view switcher and open panels is the topmost element at its own centre.
3. **Tool pop-up is fixed.** Its buttons cannot be dragged or scrolled outside its box; if it overflows, it scrolls **inside** the box on one axis only with the box edge clipping (no rubber-band drift out of view, `overscroll-behavior: contain`, no page drag through it).
4. **Organism panel reaches its actions.** On any phone height, the panel either fits or scrolls internally so **Close and Evolve/Devolve are reachable**; Close stays visible (sticky header or footer) regardless of scroll.
5. Desktop 1400×850 layout unchanged except where a rule is shared and verified.

## Executable acceptance (each prints PASS/FAIL; Playwright, touch input, DPR 2)

Viewports: **360×740, 390×844, 412×915** (common phones) **and 400×850**; desktop **1400×850** for regression.

| Check | PASS condition |
|---|---|
| PF-A1 | With time panel in its default phone state, `elementFromPoint` at the centre of every visible Why? control returns that control (or its child). |
| PF-A2 | A real `tap` on the banner's Why? opens the Why? sheet, at every phone viewport. |
| PF-A3 | Time panel collapsed height ≤ 64 CSS px at phone widths; expand → all speed buttons and Deep time reachable; collapse restores. |
| PF-A4 | Tool pop-up: after a touch drag of 300 px in each direction inside it, every tool button's rect stays within the pop-up's rect (child-rect assertion), and the page did not scroll. |
| PF-A5 | Open an organism panel (fixture world): Close is visible and tappable without scrolling; after internal scroll, Evolve and Devolve are each topmost at their centre and tappable. |
| PF-A6 | No two of {time panel, banner, Next card, view switcher, layer button, zoom buttons} intersect at phone widths (child rects, not containers). |
| PF-A7 | 1400×850: existing C-A3-visual 30-check script still passes (28 auto + 2 manual unchanged). |
| PF-A8 | Diff touches only presentation files listed above; protected files byte-identical to `ddc9503`. |
| PF-A9 | 10-minute zero page-error run at 390×844. |

**Negative control required:** run PF-A1, PF-A4, PF-A5 against `ddc9503`; they must FAIL there (proves the checks catch the Owner's findings). If any passes on `ddc9503`, the check is wrong or the finding is not reproduced: report it, don't hide it.

## Process

Freebuff implements with the Developer Preflight Checklist (DIR-D94), commits the check script, and requests a **Standard** audit. Director verifies at phone sizes, **then the Owner re-checks on his own phone before merge** (that's the acceptance that matters). Codex is not needed unless the auditor asks.

## Amendment A (2026-12-03 16:25 CST, from GPT-6.2 spec review, DIR-D102). These checks supersede PF-A1…A9 above where they differ.

**Base is now `main` `61b09cd`** (= `ddc9503` + docs-only notices merge; game source identical). Negative controls may run on either.

| Check | Amended PASS condition |
|---|---|
| PF-A1 | **Both** expected Why? controls (event banner and Next card) are **present simultaneously**, visible, topmost at their centre, in **both collapsed and expanded** time-panel states, at all four phone viewports. An empty or hidden set is a FAIL, not a pass. |
| PF-A2 | A real tap on each opens the **correct subject's** Why? sheet (the banner's own event / the Next card's own subject), both panel states. |
| PF-A3 | Collapsed ≤ 64 CSS px **and** Play/Pause, current speed and Deep-time state are readable and tappable while collapsed; expanded reaches every speed button, Deep time and **Recent events**; collapsed/expanded choice **survives reload**. |
| PF-A4 | Outer toolbar's rect stationary through 300 px touch drags in each direction; content scrolls only inside it; every tool reachable by touch scrolling; **no tool painted or tappable outside the clip** (`elementFromPoint` just outside the box never returns a tool); the swipe **activates no tool and does not terraform** the map (world state fingerprint unchanged). |
| PF-A5a | Select a living animal through the real player interface on a populated fixture with a long card (including Skills). |
| PF-A5b | The organism card's **Close** stays visible and tappable throughout scrolling. |
| PF-A5c | A real vertical **touch swipe** scrolls the card internally and reaches **Evolve** (and Mark line). `scrollIntoView()` alone is not proof. |
| PF-A5d | Tapping Evolve opens **that organism's** editor. |
| PF-A5e | In the editor, Evolve and Devolve controls are reachable by touch scrolling and tappable. |
| PF-A6 | Visible surfaces and hit targets of {time panel, banner, Next card, view switcher, layer button, zoom buttons} don't intersect, with banner and Next card present together, both panel states. |
| PF-A7 | Existing C-A3-visual script unchanged result **plus** targeted 1400×850 checks of the time panel, toolbar and organism card. |
| PF-A8 | Diff vs `61b09cd` touches presentation files only; protected files byte-identical. |
| PF-A9 | 10-minute zero page-error run at 390×844 **with active interaction**: repeated expand/collapse, tool scrolling, organism select/scroll/close. |

**Negative-control policy:** run PF-A1, A4, A5 on the base. If an Owner finding can't be reproduced in emulation, record **INCONCLUSIVE — physical-device confirmation required**. Never tune a check until the base fails. **The Owner's phone recheck before merge stays mandatory.**
