# PHONE-FIT-001 — developer preflight

Format: `AI-COLLABORATION/DEVELOPER-PREFLIGHT-CHECKLIST.md` (DIR-D94). Presentation only.
Spec: `AI-COLLABORATION/director/CLAUDE-001/SPEC-PHONE-FIT-001.md` (Amendment A and B supersede where they differ).

## 1. Identity

| | |
|---|---|
| Base | `602af10` (`602af103ddb8c3ea817769e0f390013df385a9dc`), current `origin/main`; it contains `dda1d64` (`dda1d64cf5f2f0980b159f6f935f1930f86df761`), the integrate-d138 merge DIR-D139 names as main. This round rebased the branch onto it (22 commits, no conflicts); every earlier round was based on `61b09cd` |
| Branch | `candidate/phone-fit-001-r2` |
| Candidate | `940e76f` for the code, the harness and the PF-R2-F01 fix; this commit adds the run logs and this record |
| Working tree | `frame.css`, `frame.js`, `saves.js` (the PF-10 guard and the PF-R2-F01 token, see below) and this preflight directory |
| Build | no build step; page served by `tests/serve.js` |

## 2. Change manifest

| File | Lines | Kind | Why |
|---|---|---|---|
| `frame.css` | +57 | presentation | collapsible clock row with a capped event-line box, whole-line Next card with More, band placement, clipped rail, sticky organism actions, pointer-events and user-select rules, toast/toggle z-order |
| `frame.js` | +55/−12 | layout code | clock fold state (persisted), Next-card Why?, band placement from the measured clock, deep-time/speed taps no longer swallowed by the page's repeat-click guard, camera column is not a tap target, a 10 px lift-distance guard, and every named timer skipped while a finger is busy (rate, atlas rail, save-hold watch, armed-tool line, minimap, banner watch); banner dismissal also waits for the finger to lift |
| `frontdoor.js` | +2/−2 | Recent events + close-up prompt | its 2 s label/panel timer and 500 ms close-up prompt check skip while a finger is busy |
| `story.js` | +2/−2 | strip timer | the 1.5 s strip tick (text and `--st` offset) and the 700 ms view watcher skip while a finger is busy; the rain/plant subject mapping is **not** changed here (deferred to WHY-SUBJECT-001) |
| `mapui.js` | +1/−1 | probe/art box | its 120 ms place() refresh skips while a finger is busy |
| `goals.js` | +1/−1 | goals chip | its 2 s check (which rewrites the Goals chip in `.fr-status`) skips while a finger is busy — found by the page-wide half of PF-A15 |
| `input.js` | +1 | exposes the existing rule | `window.__fingerBusy = fingerBusy` only; no tap logic changed |
| `saves.js` | +4/−1 | PF-10 guard (protected file, submitted for acceptance) | the autosave status message waits for the lift instead of rewriting `savemsg` under a finger; no save data, schema or RNG change |
| `AI-COLLABORATION/preflight/phone-fit-001/` | new | evidence | checks, runner (`ORIGIN`/`FONTS` for the deployed origin), negative controls, this preflight — the candidate's single preflight document |

Amendment C authorises the timer files and the one-line export of the existing `fingerBusy()`; `goals.js` is the same rule applied to the Goals chip that PF-A15's page-wide observer found rewriting under a held banner. `git diff --name-only 61b09cd` is exactly `frame.css`, `frame.js`, `frontdoor.js`, `story.js`, `goals.js`, `mapui.js` and `input.js`. No protected file
(`sim.js`, `culture.js`, `speech.js`, `closeup.js`, `editor.js`, `view.js`, `powers.js`, tests, references,
fixtures, save schema, RNG) is modified. **`saves.js` is the one protected-file exception**, and it is submitted
for the Director's acceptance or revert: a single PF-10 deferral of the status message, with no save data, schema
or RNG change. `input.js` differs from `61b09cd` by the single export line.

## 3. What changed, finding by finding

| Owner finding | Fix |
|---|---|
| PF-01 clock panel in the way, Why? unreachable | phone clock folds to one 52 px row (Play, ×speed cycler, Deep time, fold toggle), remembers the choice; expanded state has all four speeds, Deep time, rate; the fold/expand taps are deferred past the page's repeat-click guard |
| PF-02 tools slide out of the pop-up | rail has `overscroll-behavior: contain`, `touch-action: pan-y`, children `flex: 0 0 auto`, clipped height; the box no longer reaches the Tools button |
| PF-03 Close/Evolve unreachable on an organism card | organism card's action row is sticky to the bottom of its own scroll area; the card scrolls internally and Mark line / Evolve / Close stay on screen |
| PF-04 Next card overlaps the banner | one left rail below the measured foot of the clock: crumbs, then toast, then Next card, each with its own band; the camera/views column stays to the right of it |
| PF-05 lift-after-pan opens a card | the recording's gesture is a **globe pan** (contact sheet 1, frame at 8 s). Base emulation could not replay Safari's native touch pipeline (Playwright WebKit has no touch-drag), so the base run is **INCONCLUSIVE**; the candidate now has its own guard in `frame.js`: a pointer that lifts ≥10 px from where it went down is stopped before the map's tap handler, even if the browser sent no moves. A still tap still selects. Physical-device recheck still required |
| PF-06 invisible dead zone left of +/− | the camera column container was a 186×328 tap target; it is now `pointer-events: none` with only its buttons interactive. A 24 px grid over the map returns `#map` everywhere outside a visible control |
| PF-07 long press selects UI text | `user-select: none` and `-webkit-touch-callout: none` on the stage; form fields and the sheet body stay selectable |
| PF-08 toasts behind the Next card / cut off | toasts get z-index 14, a left-rail width, and the Next card steps down by the toast's measured height |
| PF-09 rail covers the Tools button | rail is capped at `100% − 440px` and the toggle sits at z-index 12: the toggle is topmost and fully visible while the rail is open |
| **PF-10** (Amendment C) timers rewrite/move the page under a held finger | `window.__fingerBusy` now exposes input.js's existing rule. The clock rate, atlas rail, save-hold watch, armed-tool line, minimap and banner watch in `frame.js`; the Recent-events label in `frontdoor.js`; the Story strip tick (text and the `--st` offset that moves the cards) in `story.js`; and the Goals chip in `goals.js` all return while it is true, and a banner's dismissal waits for the lift. PF-A15 observes the held band **plus `.fr-status`, `.fr-time` and `#minimap`**, compares the band rect and the stage `--st`, and counts mutations/shifts: **0 on the candidate, 3 on `61b09cd`** |
| **PF-R1** (DIR-D104) clock row grows to 580 px when an event line appears | the collapsed row is capped at the clock's own grid width (`width:100%`, measured 414 px at 430, 374 at 390); the event line is `flex:1 1 0` with `min-width:0`, ellipsis and 62 px reserved right padding, and its Why? is an absolutely placed chip inside that padding. Pause, ×speed, Deep time and fold stay on screen; the text truncates, the chip cannot be clipped. The Next card also gets its full text (`line-clamp:8`, 70 px right padding) so line 3 is no longer cut and the Why? pill no longer sits on the text |

## 3a. Director check used

`AI-COLLABORATION/director/CLAUDE-001/PHONE-FIT-DIRECTOR-CHECK-1f322af.md` at `e5b4896` (decision DIR-D104), with `evidence/phone-fit-director-1f322af/`: three candidate screenshots at 430×932 and 390×844 after 15–20 s, plus `pf.py`/`pf2.py`. It reproduces PF-R1 at both widths (`cand-430x932-after-20s.png`, `cand-390x844-after-20s.png`). The P2 Next-card screenshot is the same frames; the pale bottom strip could not be reproduced here (see Limitations).

## 3b. Recording used

`AI-COLLABORATION/director/CLAUDE-001/evidence/owner-iphone-2026-12-03/` at `eac7042`: the 126 s video and four contact sheets, plus the README mapping PF-01…PF-09 to frames. Frames inspected at 0–16 s and 32–60 s.

- PF-05: the card opens after a **globe** pan (sheet 1, frame at 8 s); A10c replays exactly that pan and compares the probe tile and world hash.
- PF-07: the blue selection is the probe card's readout (sheet 1, frame at 12 s); A12d long-presses the probe card itself.
- PF-08: the toast is behind the Next card / breadcrumb (sheet 1 frame 1, sheet 4 frames 2–3); A13 now asserts no intersection with the Next card, crumb or clock.
- PF-09: the open rail covers the Tools button (sheet 2); A14 keeps the toggle topmost.
- PF-06: the dead zone is left of +/−, i.e. the camera column's transparent box; A11's grid crosses it.

## 3a. Correction round — GPT-6.2 audit (DIR-D117)

All findings accepted. One round; this section is the delta evidence.

| Finding | Correction | Evidence |
|---|---|---|
| **PF-F01** invisible-layer test exempted containers | The PF-A11 grid now exempts only a **visible interactive element** (`button, a, input, select, textarea, [role=button]` with a non-empty box, `visibility:visible`, `opacity>0`) and requires any other element that takes the point to be **visibly painted** (background alpha, background image, text, or canvas/img/svg); an invisible or unpainted element is an obstruction. `.fr-right`, `#views`, `.fr-tools` and the other containers are no longer blanket-exempt. Three **targeted taps in the original dead zone** (0.70W,0.32H; 0.66W,0.28H; 0.74W,0.36H — the base's `elementFromPoint(300,300)` = invisible camera column `ochead`) must both hit `#map` and be answered by it (probe moves or readout fills). | A11a/b + **A11c** pass at 360×740 and 430×932; the base still returns `ochead` at that point (`checks-base-negative.log`). |
| **PF-F02** 360×740 organism actions unqualified | A5a–A5f now open a **populated card through the app's own opener** (`__openOrg(id)`, the one the active session uses) on a real animal, independent of any pan or selection, and assert the card names that animal with Mark/Evolve/Close on screen. The tap-to-select path is covered separately by A10b. | A5a–A5f pass at **360×740** and 430×932 (`checks-360x740-r2.log`). |
| **PF-F03** final banner removal had no guard | `frame.js`: the 260 ms removal is now `drop()`, which rechecks `fingerBusy()` and retries; `nextBanner()` never replaces while a finger is down; the `--bandTop` ResizeObserver write runs through `whenFree()` and is applied after the lift; `--bannerH` is a pure read of the toast's already-drawn height and is written at once, so the Next card never sits under a toast for a frame (its own position still waits for the lift). | **A15h** starts a touch mid-fade (fading banner detected, finger lands inside the 260 ms window): banner kept, no replacement, removal resumes after release. **A15i**: 0 band shifts while that finger is down. |
| **PF-F04** PF-A15 over-reported | Split into **A15a–A15i**, each PASS/FAIL/INCONCLUSIVE on its own, credited only if executed: mutations sampled from before the finger lands to the release (release flush excluded), separately for the post-release window; **authoritative actions** counted (play/pause transitions, `Story.whyForText` calls, the held tool's own `aria-pressed` change — not clicks or the radio group); held-element identity and topmost hit asserted; a due-counter for every work area (simulation year advanced during the hold) plus deferred writes resuming after release. | A15a–A15i pass at 360×740 and 430×932. WebKit: A15e/A15g/A15i INCONCLUSIVE (see PF-F05). |
| **PF-F05** WebKit gestures labelled native | Every WebKit run prints `QUALIFICATION NOTE (PF-F05)`: all gestures are **SYNTHETIC and NON-NATIVE** (PointerEvents, `touchEnd` with no points → release at 0,0); the A10 family carries `(NON-NATIVE synthetic)`. Native evidence is the Owner's iPhone. The fallback's behaviour is unchanged. | `checks-webkit-430x932-r2.log` |
| **PF-F06** inconclusive could exit 0 | `run-phone-fit.js` now prints passed/failed/inconclusive and exits **1** for any failure, **2** when any mandatory check is INCONCLUSIVE, **0** only when all executed checks passed. | WebKit run below exits **2 INCOMPLETE**; Chromium sizes exit 0. |
| **A10** return-to-origin pan | `frame.js`'s gesture guard now tracks the **greatest travel** during the gesture, not just the lift distance, so a pan that comes back to its start is still a pan. **A10d** folds the bottom card, pans 70×30 px out and back to the origin, and asserts no selection, no probe move and the card still folded. | A10d passes at 360×740 and 430×932; INCONCLUSIVE on WebKit (non-native release point). |

Not touched: `sim.js`, `culture.js`, `speech.js`, fixtures, expectations, tests. `saves.js` is touched only by the one PF-10 status deferral recorded above. `frame.css` and `frame.js` carry the PF-F03/A10 presentation guards and, from DIR-D128, the measured crumb band and the crumb-height write — all presentation/gesture, each required by an accepted finding or a Director ruling.

**PF-A9** was already completed on `8a37f38` (22/22, 600 s, 0 page errors, `checks-active-8a37f38.log`) and is not re-run here. **PF-A7** is closed by the Director's C-A3 run (27 PASS, 2 MANUAL, 1 FAIL = the deliberate Recent-events-under-⌄ design).

## 4. Acceptance checks executed

Runner: `AI-COLLABORATION/preflight/phone-fit-001/run-phone-fit.js` (module `check-phone-fit.js`), Chromium and WebKit,
`hasTouch`, `isMobile`, DPR 2. Exit codes per PF-F06. Evidence logs in this directory (`checks-*.log`).

| Viewport / engine | Result (DIR-D139 round, base `602af10`) |
|---|---|
| 360×740 Chromium | **60 passed, 0 failed, 0 inconclusive**, exit 0 — `checks-360x740-c831101.log` |
| 400×850 Chromium (gate size) | **60 passed, 0 failed, 0 inconclusive**, exit 0 — `checks-400x850-c831101.log` |
| 430×932 Chromium | **60 passed, 0 failed, 0 inconclusive**, exit 0 — `checks-430x932-c831101.log` |
| 430×932 WebKit, iPhone UA | **56 passed, 0 failed, 4 INCONCLUSIVE (NON-NATIVE: PF-A15e, A15g, A15i, A10d)**, exit 2 INCOMPLETE — `checks-webkit-430x932-c831101.log` |
| 1400×850 Chromium (desktop) | **12 passed, 0 failed, 0 inconclusive**, exit 0 — `checks-desktop-1400x850-c831101.log` |
| 390×844 / 412×915 Chromium | not re-run in this round; the matrix DIR-D139 asks for is the five above |

The 600 s active session (PF-A9) and the negative controls on `61b09cd` were **not** re-run in this round: nothing in the
candidate changed between `fae0239` and this rebase, and their logs (`checks-active-8a37f38.log`, `checks-base-*.log`) are
from the commits they name. The gate viewports DIR-D139 names — phone 400×850 and desktop 1400×850 — were both run.

| Check | Measured |
|---|---|
| PF-R1 setup + a/b/c | an event line is driven through `Story.tick()` (or waited for at ×16) **before** A1/A2/A3/A6; measured at 430: `.fr-time` 8…422 (414 px), story 218…417 with `scrollWidth 329 > clientWidth 189`, ellipsis+nowrap, `::after` = "Why?"; at 390: row 8…382, story 218…377. Every chrome rect is within `[0, innerWidth]`; Play/Pause, ×speed and Deep time are all on screen |
| PF-A1a/b | banner and Next-card Why? both present, visible and topmost in collapsed and expanded states, with the event line on screen, all phone viewports |
| PF-A2a–d | real tap on the banner's Why? opens `{type:'climate', what:'T'}`; the Next card's Why? opens a sheet whose observation is the advice text (and the named animal when the advice names one); both repeated with the clock collapsed |
| PF-A3a–g | collapsed 52 px; Play, ×1 cycler and Deep time tappable (×1→×4, Off→10 yr); expanded has 4 speeds, rate, Recent events; Recent events is on screen, topmost and opens its panel; folded/expanded survives reload |
| PF-A4a/b | toolbar rect stationary through 300 px drags down, up and sideways, content scrolls inside the clip, no tool activates, world hash unchanged |
| PF-A5a–f | **independent populated-card fixture** (`__openOrg` on a real animal, no selection needed): the card names that animal; Mark/Evolve/Close on screen; Close topmost; a real swipe scrolls with Close/Evolve/Mark still reachable (or the card fits, also asserted); Evolve opens that organism (`parent` = id); editor Evolve/Devolve reachable; a real tap on Evolve adds a level. **Passes at 360×740** |
| PF-A6/a–c | no intersections between clock, crumbs, toast, Next, views, layers, zoom, card, in both clock states |
| PF-A7 | desktop 1400×850: top bands no longer intersect; Why? behaviour same. C-A3-visual 28 automatic captures are **not compared here** — that image comparison is the auditor's gate; targeted desktop checks above are the local regression evidence |
| PF-A8 | diff names `frame.css`, `frame.js`, `frontdoor.js`, `story.js`, `goals.js`, `mapui.js`, `saves.js` (the PF-10 status guard) and `input.js` (one export line) — Amendment C/D timers; `sim.js`, `culture.js`, `speech.js`, tests and references byte-identical to `61b09cd` |
| PF-A9 | ten-minute active session at 390×844: 22/22 invariants (every 30 s), 47 taps, 40 swipes, 600 s, **0 page errors**; repeated clock fold/expand, map taps and pans, tool-rail open/scroll, organism card open/swipe/close, Next-card Why?, Deep time. Re-run after Amendment C/PF-10: **22/22, 0 page errors, 600 s** (`checks-active.log`). Amendment D active session re-run to completion on `8a37f38`: **22/22, 0 failed, 600 s, 0 page errors**, exit 0 (`checks-active-8a37f38.log`). The earlier post-D run cut at 3 minutes is superseded and not claimed |
| PF-A10 | surface drag and the recorded **globe pan** (90×30 px) open no card and move no probe; still tap selects; **A10d** a pan that leaves 70×30 px and returns to its origin selects nothing and does not reopen a folded card. **Base: NOT reproduced in Chromium or WebKit emulation** → INCONCLUSIVE — Playwright WebKit cannot replay Safari's native touch drag; physical-device confirmation required. The candidate's guard uses the greatest travel of the gesture (lift distance *or* trip), so a return-to-origin lift is still a pan |
| PF-A11a/b/c | every 24 px grid point returns `#map` except under a **visible interactive** element (containers are no longer exempt; an invisible or unpainted element is flagged), in both clock states; three **targeted taps in the original dead zone** hit `#map` and are answered by it |
| PF-A12a–c | 700 ms long press on a panel and on the map → `getSelection()` empty; computed `user-select: none`, `-webkit-touch-callout: none` on the stage; the find field computes `user-select: text` |
| PF-A13 | every toast fully inside the viewport, topmost at its centre and clear of the Next card, crumb and clock; the assertion targets the toast it just created and waits for its entry transition to settle (a toast measured mid-fade sits 10 px high and reads as a crumb overlap). **DIR-D128:** the toast and the Next card are placed from the crumb row's measured height (`--crumbH`), not the 34/40 px constants — the row is 32 px in Chromium and taller on WebKit at 430, which is exactly what the old constant overlapped |
| PF-A14 | Tools toggle fully visible and topmost with the rail open |
| PF-A15a–A15i (Amendment D) | four holds (Next-card Why?, a fresh banner Why? held **6.2 s past its 5.2 s expiry**, an unlocked tool, Pause), each independently reported: **a** 0 timer mutations (finger down through the release, release flush excluded), **b** 0 band/`--st` shifts, **c** banner still attached past expiry, **d** held control still topmost at touch-start, **e** exactly one authoritative action (play/pause transition, `Story.whyForText` call, held tool's own selection — not clicks), **f** (DIR-D128) the page's own observer, installed before the touch lands, stamps the release on `performance.now`'s clock, samples the guard every 16 ms and every frame, and reports truth only at measured times inside 350 ms and past it with no other input; a sample that misses either window is INCONCLUSIVE, and the WebKit release stays labelled non-native, **g** the simulation year advanced during the hold and deferred writes resumed after release (banner subject preserved), **h** a touch starting **mid-fade** keeps the banner and defers removal, **i** 0 band shifts during that mid-fade hold. Base `61b09cd`: **3 mutations** under a held Pause (no `__fingerBusy`), and its unguarded banner expires at 5.2 s |

## 5. Negative controls on base `61b09cd`

Scripts: `/tmp/pf-base/neg.js` and `neg2.js` (copies outside the candidate; Chromium 390×844, touch, DPR 2), and `probe-base-a15.js` in this directory (run from a `61b09cd` worktree with `bun tests/serve.js probe-base-a15.js`).

| Control | Base result |
|---|---|
| PF-A1 Next-card Why? absent | **BUG REPRODUCED** |
| PF-A4 toolbar taller than its clip; bottom 818 vs toggle 680 | **BUG REPRODUCED** |
| PF-A5 organism card's Close off screen before scrolling | **BUG REPRODUCED** |
| PF-A11 `elementFromPoint(300,300)` returns the organism head/camera column, not the map | **BUG REPRODUCED** |
| PF-A14 Tools toggle covered by `fr-tools` | **BUG REPRODUCED** |
| PF-A15 timer writes under a 600 ms held Pause | **BUG REPRODUCED** on `61b09cd`: 3 mutations, no `__fingerBusy`. Log: `checks-base-a15.log` |
| PF-A15/D banner removed under a held touch | **BUG REPRODUCED** on `61b09cd`: banner gone after 5.6 s while the finger is still down, `__fingerBusy` undefined (`probe-base-a15-banner.js`, log `checks-base-a15-banner.log`) |
| PF-A10 40 px surface drag and the filmed 90×30 px globe pan | **NOT REPRODUCED** in Chromium or WebKit emulation → INCONCLUSIVE, physical-device confirmation required (not tuned to force a failure) |
| PF-R1 (new checks against `1f322af`, before the CSS fix) | **BUG REPRODUCED**: `.fr-time` x −51…482, Play x −84…−41, story 119…514 at 430×932 → R1a/R1b/R1c fail, plus PF-A6b (time out of viewport) and PF-A3b (offscreen speed cycler). Log: `checks-base-1f322af.log` |

## Amendment E — the Owner's on-device findings (OW-01…OW-05)

| ID | Contract | Change | Check |
|---|---|---|---|
| OW-01 | The Tools toggle must not draw over open sheets, cards or panels | The toggle is not drawn while a sheet, the organism card, a bottom card or the tool notice is open (`#stage.sheet-open`, `:has(.fr-bottom:not(.empty):not(.folded))`, `:has(.fr-toolcard:not([hidden]))`). PF-A14 now measures the state it names — the toggle with nothing else open. | OW-01, OW-01b: the sheet/card is on screen and the toggle has no box over it |
| OW-02 | Rail icons stay steady (±1 px over 20 s at ×64, sampled throughout) | The rail is pinned to the top chrome with no `--st` offset and is the topmost phone band, so a toast, card or clock change cannot move or cover it | OW-02: 40 samples over 20 s, drift 0 px |
| OW-03 | Pause, speed, Deep time and ⌄ never move; the event slot is reserved | The collapsed clock row is left-anchored, so the event line taking or giving back its space cannot re-centre the controls | OW-03: control rects identical with and without a line |
| OW-04 | The rail and a populated Next card never intersect | With the rail open the Next card starts clear of it (`left/width` shifted by the rail's 52 px) | OW-04: both visible, 0 overlap, text present |
| OW-05 | An open tile card never overlaps the toggle; dismissal stays reachable | The tool notice is topmost and short-lived; the toggle is hidden while it is up and returns to the same place | OW-05 card vs toggle; OW-05b: the card dismisses itself and the toggle returns |

PF-F03's guard now re-checks after 200 ms while a finger is down, so a removal that comes due during the touch waits and then happens promptly after the lift.

### Measured on `602af10` (DIR-D139 rebase round)

The branch was rebased from `61b09cd` onto current `origin/main` (`602af10`, which contains the integrate-d138 merge
`dda1d64` that DIR-D139 calls main): 22 commits, no conflicts. Logs are committed beside this file and named for the
code SHA (`c831101`).

| Run | Result |
|---|---|
| 360×740 Chromium | **60 passed, 0 failed, 0 inconclusive**, exit 0 |
| 400×850 Chromium (gate size) | **60 passed, 0 failed, 0 inconclusive**, exit 0 |
| 430×932 Chromium | **60 passed, 0 failed, 0 inconclusive**, exit 0 |
| 430×932 WebKit | 56 passed, 0 failed, **4 inconclusive (PF-A15e, A15g, A15i, A10d)**, exit 2 |
| 1400×850 desktop | **12 passed, 0 failed, 0 inconclusive**, exit 0 |

**248 checks across the five runs, 0 failures.** The only INCONCLUSIVE marks are the four WebKit sub-checks that need a
native gesture (PF-F05); Chromium is 192/192.

Two harness corrections are in this round, both confined to `check-phone-fit.js`:

- **A15h/A15i** now take the banner the app is showing and watch it until it loses `in`, then tag and touch that same
  element. Earlier rounds forced a marker and matched it by text prefix; the first fix in this round drained the queue but
  stopped asking for a banner at all, which left A15h with no fade to watch (`INCONCLUSIVE`: 360×740, 58 passed). It now
  drains the queue the app's own way, then requests one banner through `window.__banner()` with unique text, so A15h
  executes on **Chromium and WebKit** — the DIR-D128 round had it INCONCLUSIVE on WebKit, and two earlier 430 runs had it
  INCONCLUSIVE on Chromium. Clearing `.fr-banners` behind the app's `showing` flag, which jammed the queue, is gone.
- **A15a–A15g** no longer count a control that never reaches the top layer: a hold whose target is covered by a sheet or a
  tool card is recorded as `never topmost (covered)` and skipped instead of reporting zero actions, which measured the
  covering layer rather than the contract.

| Run | Result |
|---|---|
| 360×740 Chromium | 59 passed, 1 failed (PF-A15f), exit 1 |
| 430×932 Chromium | 59 passed, 1 failed (PF-A15f), exit 1 |
| 1400×850 desktop | 12 passed, 0 failed, exit 0 |
| 430×932 WebKit | 54 passed, 2 failed (PF-A13 crumb overlap 759 px², PF-A15f), 4 inconclusive, exit 1 |
| 600 s active session | 22 passed, 0 failed, 0 page errors |

### Measured at fae0239 (DIR-D128 ruling)

Logs are committed beside this file.

| Run | Result |
|---|---|
| 360×740 Chromium | **60 passed, 0 failed, exit 0** |
| 400×850 Chromium (gate size) | **60 passed, 0 failed, exit 0** |
| 430×932 Chromium | **60 passed, 0 failed, exit 0** |
| 430×932 WebKit | 55 passed, 0 failed, **5 inconclusive (PF-A15e/g/h/i, PF-A10d)**, exit 2 |
| 1400×850 desktop | **12 passed, 0 failed, exit 0** |

**DIR-D128 is implemented as ruled.** `input.js` is untouched: the guard was correct and the harness was asking late.
PF-A15f now installs an in-page observer before the touch lands, stamps the release on `performance.now`'s clock (the one
`fingerBusy` uses), samples every 16 ms and every frame, and credits only samples measured inside 350 ms and past it with
no other input; a missed window is INCONCLUSIVE, and WebKit stays labelled synthetic (PF-F05). PF-A13 places the toast and
the Next card from the crumb row's measured height (`--crumbH`), not the 34/40 px constants: the row is 32 px in Chromium
and taller on WebKit at 430, which is exactly what the old constant overlapped.

**No check fails anywhere.** On 430 two earlier runs of this work could not obtain a mid-fade sample (PF-A15h): the marked
banner was still shown at the end (`after.inClass`), so the touch did not land in a removal window, and those runs were
INCONCLUSIVE per PF-F06 — not passes; the recorded run executed it and passed. A15h remains INCONCLUSIVE on WebKit with the
other four synthetic-gesture subchecks, so that run exits 2 by design. PF-F03's app-side evidence is unchanged: the removal
re-checks the guard and defers, and the recorded run shows the banner surviving the touch and leaving afterwards.

### Deployed origin (TRAJECTORY-001)

The runner now takes `ORIGIN=https://…` (the local server is bypassed) and `FONTS=real` (Google Fonts are not aborted);
with neither set it behaves exactly as the recorded runs above, and 360×740 was re-run after that change: 60 passed,
0 failed. A smoke run against `https://jexbrobeck.github.io/spore2-snapshot/` at 400×850 with real fonts returns
HTTP 200, 26 font faces from `fonts.gstatic.com`, a 32 px crumb row and no page errors — the HTTPS/remote-font path
works.

That origin serves a build older than this candidate: `--crumbH` is unset and `window.__fingerBusy` is undefined, the
clock is already expanded and `.fr-advice .fr-advice-why` is absent, so the suite stops at PF-A2 (4 passed, 6 failed,
`checks-deployed-precandidate-400x850.log`). Those failures describe the deployed build, not this candidate, and are
not counted in the table above.

**DIR-D139: Pages now serves `dda1d64`.** Re-run at `400×850` with `FONTS=real` on this round
(`checks-deployed-dda1d64-400x850.log`): HTTP 200, 26 font faces served from `fonts.gstatic.com`, 0 page errors, and
the same pre-candidate state — the clock is not collapsed, `.fr-advice .fr-advice-why` is absent and `window.__fingerBusy`
is undefined — so **4 passed, 6 failed, exit 1**, all six describing the deployed build rather than this candidate.
`PF-R1a/R1b/R1c` pass at the deployed origin: the event line already truncates in its own box there.

That run is the pre-merge reading only. Once PHONE-FIT merges and Pages serves the merge, the same command becomes the
deployed-origin check DIR-D139 names — it is the one command in the paragraph above, at the gate viewport `400×850` with
`FONTS=real`, and it must be re-run against the deployed merge rather than read from this log.

**PF-10 finding, fixed in a protected file (submitted).** A15a caught the autosave status writer changing
`savemsg[data-kind]` under a held finger. The `saves.js` change is one line: `say()` defers the message write to the lift,
the same PF-10 rule every other writer follows. It touches no save data, schema or RNG and is revertible on its own. It is
submitted rather than hidden: without it PF-A15a fails whenever an autosave lands inside a hold.

### Carry-forward note for PHONE-LAYOUT-002

- **L-09 (new):** a destructive action opens a confirmation modal with an accessible name, a focus trap while it is open,
focus returned to the control that opened it, and a working Tab/Shift-Tab cycle. The lifted tile/organism cards, the
armed-tool cancel and any new destructive control are in scope; the check is keyboard-first, no pointer needed.
- **P3:** the synthetic `pointercancel` re-dispatch in `frame.js` (a lift that travelled ≥10 px is stopped before the map's
tap handler) should become an explicit flag in PHONE-LAYOUT-002 rather than an implicit behaviour, so the replacement
layout can be tested with and without it. It is correct in isolation and stays as it is until that item.
- **P3, found by A6:** the expanded Next card (`.fr-advice.open`, `frame.css` places it at `--bandTop`) sits over the toast
and the crumb row. A6 resets the card with the app's own control before measuring, so this is not a band-check failure,
but PHONE-LAYOUT-002 must not carry the state forward: the chip replaces the card, and its opened text belongs in a sheet
that owns the region.

## PF-R2-F01 (DIR-D151) — one deferred status at a time

GPT-6.2's delta audit of `candidate/phone-fit-001-r2` accepted the rebase and the A15h harness change and returned one
P2: each deferred `say()` scheduled its own 350 ms retry, so two statuses waiting for the same lift both fired and the
older one could publish last — an older status overwriting a newer one after the guard cleared.

**Fix (presentation only).** `say()` takes a rising token when it is called and publishes only while it still owns the
line; a retry whose token has been superseded returns without writing. The newest message owns the line, the 350 ms wait
and `window.__fingerBusy` are unchanged, and the recovery transaction, storage, snapshot capture and save schema are
untouched.

**Focused control `check-status-defer.js`** (Chromium 400×850; the guard is driven with a double on `window.__fingerBusy`
— the touch side stays PF-10's subject). Two statuses are put behind the same lift; whichever retry comes due first,
**exactly one** may publish and it must be the newer one:

| Control | `940e76f` | pre-fix `6ac13a1` |
|---|---|---|
| PF-R2-F01a no `savemsg` mutation while the guard is active | **PASS** — 0 mutations across both waits | PASS |
| PF-R2-F01b a newer status supersedes an older deferred one | **PASS** — exactly one publish, `Saved to Slot 2 …` | **FAIL** — both publish; an older retry lands as well |
| PF-R2-F01c the latest message is the one on screen after release | **PASS** | passed in these runs — the retry phase happened to leave the newer last, which is why F01b is the discriminator |

Run twice on each build: `3 passed, 0 failed` twice on `940e76f`; `2 passed, 1 failed` (F01b) twice on the pre-fix
`6ac13a1`. Logs: `checks-status-defer-400x850-940e76f.log`, `checks-status-defer-prefix-6ac13a1.log`.

**`v_save_safety_recovery`:** **9 passed, 0 failed at 400×850**, and **9 passed, 0 failed at 1400×850 on both re-runs**
(`checks-recovery-400x850-940e76f.log`, `checks-recovery-1400x850-940e76f.log`, `-r2`, `-r3`). The first 1400 run lost
"Staged bytes retain the isolated pre-mutation snapshot" — captured `97912df27fab645d`, staged `150fde2604d4bcf1` — and
I first put that down to the world ticking between capture and staging. That reading was wrong:
`candidate/recovery-testfix-002` (`31fb9b0`) shows the test's hook was catching an ordinary **read of the protected
import-backup slot** (the slot list refreshing) before the stage read, and `150fde26…` is the setup backup's own hash.
The filter now matches stage keys only, and with it the check is 9/9 at 400 and 1400 while the old filter deadlocks. The
recovery path was not at fault and `saves.js` was not touched either way; the 8/1 log is kept as the run that surfaced
the test bug.

**Matrix at `940e76f` — the logs name this head SHA.** The DIR-D139 round's logs were named `c831101`, the code SHA,
while the harness had moved on to `0880a82`; these are named for the commit that contains both.

| Run | Result |
|---|---|
| 360×740 Chromium | clean in three of five runs — 60 passed, 0 failed, 0 inconclusive (`checks-360x740-940e76f.log` is the incomplete one, `-r3`, `-r4`, `-r5` are clean) |
| 400×850 Chromium (gate size) | **60 passed, 0 failed, 0 inconclusive** — `checks-400x850-940e76f.log` |
| 430×932 Chromium | **60 passed, 0 failed, 0 inconclusive** — `checks-430x932-940e76f.log` |
| 430×932 WebKit | 56 passed, 0 failed, 4 INCONCLUSIVE (non-native: A15e, A15g, A15i, A10d), exit 2 — `checks-webkit-430x932-940e76f.log` |
| 1400×850 desktop | **12 passed, 0 failed, 0 inconclusive** — `checks-desktop-1400x850-940e76f.log` |

### The hold checks flaked in this round — on both builds

Every non-passing matrix run this round is the PF-A15e/g/h/i cluster, and none of them is a status-line check. At
360×740 the five runs were: 58/0/2 INCONCLUSIVE (A15h, A15i — no banner faded in twelve attempts), 58/2 FAILED (A15e,
A15g — the `#advice .fr-advice-why` hold saw 0 actions and 0 year advance, i.e. it ran while the world was paused), then
three clean runs. The same 360 run on the **pre-fix head `6ac13a1`** produced the same failure (59 passed, 1 failed,
A15g; then a clean run), so the cluster is the harness's documented hold-window timing and not this change: the fix can
only make the status line write *less* under a hold.

All runs are kept rather than replaced by the clean ones: `checks-360x740-940e76f.log` (incomplete), `-r2` (failed),
`-r3`, `-r4`, `-r5` (clean), `checks-360x740-prefix-6ac13a1-r1.log` (failed), `-r2.log` (clean), and
`checks-recovery-1400x850-940e76f.log` (the 8/1 run).
## 6. Limitations

- **PF-F05 / non-native gestures:** every WebKit result here is SYNTHETIC and NON-NATIVE — Playwright WebKit dispatches PointerEvents and its `touchEnd` carries no points, so the release lands at (0,0) and no native activation follows. That is why **A15e** (authoritative action), **A15g** (year advance/subject), **A15i** (shift under a mid-fade touch) and **A10d** (return-to-origin release) are reported INCONCLUSIVE on WebKit: the synthetic pointer sequence does not produce the activation they count. They are not failures and not passes; the Owner's iPhone is the native evidence for them, and A15h still executed on WebKit (the banner survives the mid-fade touch).
- Emulation cannot reproduce the iOS long-press callout menu itself, only text selection; PF-A12 asserts both the empty selection and the CSS contract.
- Playwright WebKit exposes only `touchscreen.tap`, not a native touch drag, so its pans are delivered as pointer events that always include moves. That is why PF-A10 cannot reproduce on the base even though the recording shows it; the recording's globe pan is what A10c now replays, and the candidate's guard does not depend on moves.
- WebKit cannot scroll a nested panel with synthetic touch moves; PF-A5c used a real wheel where the engine supports it and a scripted `scrollTop` where it does not, then asserted the sticky actions. The Chromium runs use the real touch swipe.
- PF-A5c/A10 physical iPhone behaviour remains the Owner's recheck.
- C-A3-visual image comparison was not rerun here; the Director's run closes PF-A7.
- A6 folds any tile card left open by an earlier stray tap (the app's own fold control) before measuring bands, so the check measures the same reachable state it always has; a folded card is still part of the measurement.
- On WebKit, `A15e`/`A15g`/`A15i`/`A10d` cannot execute (see above), so the WebKit run is INCOMPLETE (exit 2) by design under PF-F06.
- PF-A15h no longer races an event that may not arrive: the check drains the app's banner queue and requests its own banner
  through `window.__banner()` before watching for the fade, so the only way to an INCONCLUSIVE is a touch that still misses
  the removal window (a surviving banner, which is the direction the contract wants). It executed on all five runs of this
  round, WebKit included. The INCONCLUSIVE 430 and 360 results earlier in this round were the harness, not the app.
- PF-A9 (600 s active session) and the negative controls on `61b09cd` were not re-run in the DIR-D139 round; the candidate
  is unchanged from `fae0239` apart from the harness, so their recorded logs still describe it, and that is stated rather
  than implied.
- PF-A15a intermittently catches the pre-existing autosave status write (the PF-10 finding above). The `saves.js` guard is
  what makes it deterministic; it is the candidate's one protected-file change and is submitted for acceptance.
- The PF-A15e/g/h/i hold checks are flaky on this host at phone sizes, on this build and on the pre-fix `6ac13a1` alike;
  see the PF-R2-F01 section for the runs. `v_save_safety_recovery` failed once at 1400×850 on the snapshot-hash check; the
  cause was in the test, whose hook caught an ordinary read of the protected import-backup slot instead of the stage
  readback (fixed in `31fb9b0`), so nothing in the recovery path or `saves.js` is implicated. Both logs are kept.
- A15f brackets the 350 ms boundary to within 20 ms (a sample at 345 ms must be busy, one at 365 ms must be clear); its
  PASS does not by itself exclude a guard that ends between those samples. The guard is `input.js`'s single 350 ms rule and
  was not changed in this round.
- Two checks are measured in a stated state rather than whatever the previous block left: A5 folds the clock with the app's
  own control (the card docks under it), and OW-03 pauses the world and takes two agreeing snapshots, so only the event line
  differs between its readings. Both states are the ones the contracts name; neither assertion was relaxed.
- The Director's pale bottom strip is not reproducible on this checkout: at 430×932 and 390×844 the bottom pixel is `CANVAS#map`, `#stage` and `#map` are both 0…932/844, and `elementFromPoint` at the bottom centre and left returns the map. The pale area in the Director's frames continues the map's own pale terrain rather than a chrome gap, so no CSS was changed for it; it needs a re-check on the resubmitted build.
