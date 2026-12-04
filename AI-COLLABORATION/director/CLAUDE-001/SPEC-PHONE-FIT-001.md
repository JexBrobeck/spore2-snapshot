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

## Amendment B (2026-12-03 16:50 CST, Owner screen recording, DIR-D103)

**Device facts from the recording:** iPhone, **Safari (WebKit)**, about **430×932 CSS** with the bottom URL bar, playing at `jexbrobeck.github.io` (GitHub Pages, latest `main`). Chromium emulation alone is not enough. Add **430×932** to the viewport list and run the touch checks in **Playwright WebKit with an iPhone device profile** as well as Chromium.

New Owner findings, observed in the 2-minute recording (recording and contact sheets: `evidence/owner-iphone-2026-12-03/`):

| ID | Finding | Severity |
|---|---|---|
| PF-05 | **Lifting a finger after a scroll or pan counts as a tap**: the tile/organism card opens where the finger was. Every scroll needs close → scroll → close. | **P1** |
| PF-06 | **Dead zone:** taps do nothing in the area below the time panel, above Layer/Key and left of the +/− buttons. Something invisible sits on top of the map there. | **P1** |
| PF-07 | A long press **selects page text** and shows iOS Copy / Translate / Find, highlighting UI panels blue. | P2 |
| PF-08 | Event toasts ("…re away", "…n idea", "planet Why?") appear **behind** the Next card and breadcrumb, and are cut off. | P2 |
| PF-09 | The left tool rail covers the **Tools** button ("ools") when open. | P3 |

| Check | PASS condition |
|---|---|
| PF-A10 | Touch drag of ≥ 10 CSS px on the map/globe, then lift: **no** tile/organism card opens and no tool acts; a still tap (< 10 px, < 400 ms) still selects. Both engines. |
| PF-A11 | A grid of points every 24 CSS px across the visible map area returns the map surface (canvas) from `elementFromPoint`, except where a **visible** control is painted. No transparent container may intercept. Both panel states, all phone viewports. |
| PF-A12 | Long press (700 ms) on any UI panel or map shows no text selection (`window.getSelection()` empty), and the game chrome sets `user-select:none` and `-webkit-touch-callout:none`. Text fields stay selectable. |
| PF-A13 | Every toast is fully visible and topmost at its centre while shown, and is not covered by the Next card, breadcrumb or time panel. |
| PF-A14 | With the tool rail open, the Tools button (or its close equivalent) stays fully visible and tappable. |

**Negative control:** PF-A10 and PF-A11 must FAIL on the base in at least one engine, or be recorded **INCONCLUSIVE — physical-device confirmation required**. The Owner rechecks all of PF-01…09 on his iPhone before merge.

## Amendment C (DIR-D108, from HYPER-AUDIT-001 F-02)

| ID | Finding | Severity |
|---|---|---|
| PF-10 | The project's iPhone rule (2026-11-14: never rewrite or move page content while a finger is down) is not followed by `frame.js`, `frontdoor.js` or `story.js` timers: clock rate, Atlas rail, armed-tool line, minimap, banner watch, Recent-events label, and Story strip text plus the `--st` offset that moves cards under the finger. | P2 |

| Check | PASS condition |
|---|---|
| PF-A15 | Each periodic rewrite in those three files returns early while `fingerBusy()` (or an equivalent shared guard). With a 600 ms touch hold on the event Why?, the Next Why?, Pause and a tool button while every timer fires, a MutationObserver on `#stage` records **0** mutations and **0** layout shifts of the held element until the finger lifts. Negative control: a non-zero count on the base. |

## Amendment D (DIR-D109): PF-A15 strengthened per GPT-6.2

PF-A15 must show, across held-touch trials (600 ms holds), that:
- every affected callback was **due** during at least one hold: the Atlas rail, save-hold poll, armed-tool line, minimap, probe observer/refresh, **banner appearance, expiry and removal**, event watch, close-up prompt check, Recent events and the Story strip;
- the guard also covers the **350 ms after release**;
- there is no unsolicited periodic rewrite, and the held control keeps its position, hit target and identity;
- release activates **exactly once**;
- Why? opens the subject shown **when the touch began**;
- a banner never disappears under an active touch;
- deferred updates resume afterwards;
- **simulation time keeps running** throughout (presentation is held, never the world).

Mutations caused by the player's own action (for example the Pause label) are allowed.

## Amendment E (DIR-D119): Owner iPhone results on `8a37f38`

The Owner confirmed on his iPhone that the original problems are resolved (evidence `evidence/owner-iphone-2026-12-04-phone-fit/`). Fix these regressions or remaining defects in the current correction round (all small, layout only):

| ID | Defect | Severity | Check |
|---|---|---|---|
| OW-01 | The Tools / Hide tools toggle draws over sheets (Game, Peoples), the organism card and other panels. PF-09's z-index went too high. | P2 | With any sheet or card open, the toggle is neither topmost nor visible above it; with nothing open, PF-A14 still holds. |
| OW-02 | The tool rail's icons shift and crop while the world runs. | P2 | Over 20 s at ×64 with the rail open and no touch, each tool's rect stays fixed (±1 px). |
| OW-03 | The collapsed clock row re-centres Pause when no event line is showing. | P2 | Pause/speed/Deep time/⌄ keep identical rects whether or not an event line is shown; reserve the event slot. |
| OW-04 | The open tool rail covers the Next card's text. | P2 | Rail and Next card rects don't intersect, at all four phone sizes. |
| OW-05 | The bottom tile card overlaps the Tools button. | P2 | No intersection between the tile card and the toggle. |

Design changes the Owner suggested (Next card placement and size, clock row at the bottom) go to **PHONE-LAYOUT-002**, the next lane-A candidate, so this one can merge.
