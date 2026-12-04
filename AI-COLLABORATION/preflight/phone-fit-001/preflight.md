# PHONE-FIT-001 — developer preflight

Format: `AI-COLLABORATION/DEVELOPER-PREFLIGHT-CHECKLIST.md` (DIR-D94). Presentation only.
Spec: `AI-COLLABORATION/director/CLAUDE-001/SPEC-PHONE-FIT-001.md` (Amendment A and B supersede where they differ).

## 1. Identity

| | |
|---|---|
| Base | `61b09cd` (`61b09cdb61d834e1af5ff11ba3599bfeef07932b`), the THIRD-PARTY-NOTICES-001 merge; `ddc9503` verified ancestor |
| Branch | `candidate/phone-fit-001` |
| Candidate | this commit (see the push note in the audit request) |
| Working tree | `frame.css`, `frame.js`, and this preflight directory only |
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
| `AI-COLLABORATION/preflight/phone-fit-001/` | new | evidence | checks, runner, negative controls, this preflight |

Amendment C authorises the timer files and the one-line export of the existing `fingerBusy()`; `goals.js` is the same rule applied to the Goals chip that PF-A15's page-wide observer found rewriting under a held banner. `git diff --name-only 61b09cd` is exactly `frame.css`, `frame.js`, `frontdoor.js`, `story.js`, `goals.js`, `mapui.js` and `input.js`. No protected file
(`sim.js`, `culture.js`, `saves.js`, `speech.js`, `closeup.js`, `editor.js`, `view.js`, `powers.js`, tests, references,
fixtures, save schema, RNG) is modified; `input.js` differs from `61b09cd` by the single export line.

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

## 4. Acceptance checks executed

Runner: `AI-COLLABORATION/preflight/phone-fit-001/run-phone-fit.js` (module `check-phone-fit.js`), Chromium and WebKit,
`hasTouch`, `isMobile`, DPR 2. Evidence logs in this directory (`checks-*.log`).

| Viewport / engine | Result |
|---|---|
| 360×740 Chromium | 38 passed, 0 failed; PF-A5a is INCONCLUSIVE at this short height (no card fits under the clock), a pre-existing limitation — **ok** |
| 390×844 Chromium | 44 passed, 0 failed — **ok** |
| 412×915 Chromium | 44 passed, 0 failed — **ok** |
| 400×850 Chromium | 44 passed, 0 failed — **ok** |
| 430×932 Chromium | 45 passed, 0 failed — **ok** |
| 430×932 WebKit, iPhone UA | 44 passed, 0 failed, PF-A15c INCONCLUSIVE (WebKit's synthetic touch does not generate the release activation/deferred state this check needs) — **ok** |
| 1400×850 Chromium (desktop) | 12 passed, 0 failed — **ok** |

| Check | Measured |
|---|---|
| PF-R1 setup + a/b/c | an event line is driven through `Story.tick()` (or waited for at ×16) **before** A1/A2/A3/A6; measured at 430: `.fr-time` 8…422 (414 px), story 218…417 with `scrollWidth 329 > clientWidth 189`, ellipsis+nowrap, `::after` = "Why?"; at 390: row 8…382, story 218…377. Every chrome rect is within `[0, innerWidth]`; Play/Pause, ×speed and Deep time are all on screen |
| PF-A1a/b | banner and Next-card Why? both present, visible and topmost in collapsed and expanded states, with the event line on screen, all phone viewports |
| PF-A2a–d | real tap on the banner's Why? opens `{type:'climate', what:'T'}`; the Next card's Why? opens a sheet whose observation is the advice text (and the named animal when the advice names one); both repeated with the clock collapsed |
| PF-A3a–g | collapsed 52 px; Play, ×1 cycler and Deep time tappable (×1→×4, Off→10 yr); expanded has 4 speeds, rate, Recent events; Recent events is on screen, topmost and opens its panel; folded/expanded survives reload |
| PF-A4a/b | toolbar rect stationary through 300 px drags down, up and sideways, content scrolls inside the clip, no tool activates, world hash unchanged |
| PF-A5a–f | real tap → chip → card; Close topmost; real swipe scrolls 159 px with Close/Evolve/Mark on screen; Evolve opens that organism (`parent` = id); editor Evolve/Devolve reachable; real tap on Evolve adds a level |
| PF-A6/a–c | no intersections between clock, crumbs, toast, Next, views, layers, zoom, card, in both clock states |
| PF-A7 | desktop 1400×850: top bands no longer intersect; Why? behaviour same. C-A3-visual 28 automatic captures are **not compared here** — that image comparison is the auditor's gate; targeted desktop checks above are the local regression evidence |
| PF-A8 | diff names `frame.css`, `frame.js`, `frontdoor.js`, `story.js`, `goals.js`, `mapui.js` and `input.js` (one export line) — Amendment C/D timers; `sim.js`, `culture.js`, `saves.js`, `speech.js`, tests and references byte-identical to `61b09cd` |
| PF-A9 | ten-minute active session at 390×844: 22/22 invariants (every 30 s), 47 taps, 40 swipes, 600 s, **0 page errors**; repeated clock fold/expand, map taps and pans, tool-rail open/scroll, organism card open/swipe/close, Next-card Why?, Deep time. Re-run after Amendment C/PF-10: **22/22, 0 page errors, 600 s** (`checks-active.log`). Amendment D active session re-run to completion on `8a37f38`: **22/22, 0 failed, 600 s, 0 page errors**, exit 0 (`checks-active-8a37f38.log`). The earlier post-D run cut at 3 minutes is superseded and not claimed |
| PF-A10 | surface drag and the recorded **globe pan** (90×30 px) open no card and move no probe; still tap selects. **Base: NOT reproduced in Chromium or WebKit emulation** → INCONCLUSIVE — Playwright WebKit cannot replay Safari's native touch drag; physical-device confirmation required. The candidate enforces the 10 px rule from the lift coordinates, not from pointermove |
| PF-A11a/b | every 24 px grid point returns `#map` except under visible controls, in both clock states, all phone viewports |
| PF-A12a–c | 700 ms long press on a panel and on the map → `getSelection()` empty; computed `user-select: none`, `-webkit-touch-callout: none` on the stage; the find field computes `user-select: text` |
| PF-A13 | every toast fully inside the viewport, topmost at its centre and clear of the Next card, crumb and clock; the assertion now targets the toast it just created rather than the first live banner |
| PF-A14 | Tools toggle fully visible and topmost with the rail open |
| PF-A15 (Amendment D) | four 600 ms holds (Next-card Why?, banner Why? held **6.2 s past its 5.2 s expiry**, an open-rail tool, Pause) with a **page-wide `#stage` MutationObserver**; checks 0 timer mutations, 0 band/`--st` shifts, the banner still attached, one release action, the banner Why? subject captured at touch-start, and simulation year advancing during every hold. PF-A15b checks `fingerBusy` is still true 250 ms after release and false later, so the guard covers the 350 ms afterglow; PF-A15c asserts Pause changes state exactly once and does not toggle again, and deferred timer updates resume after release. Candidate: **0 mutations, 0 shifts**, banner alive, time advanced. Base `61b09cd`: **3 mutations** under a held Pause (no `__fingerBusy`), and its unguarded banner expires at 5.2 s |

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

## 6. Limitations

- Emulation cannot reproduce the iOS long-press callout menu itself, only text selection; PF-A12 asserts both the empty selection and the CSS contract.
- Playwright WebKit exposes only `touchscreen.tap`, not a native touch drag, so its pans are delivered as pointer events that always include moves. That is why PF-A10 cannot reproduce on the base even though the recording shows it; the recording's globe pan is what A10c now replays, and the candidate's guard does not depend on moves.
- WebKit cannot scroll a nested panel with synthetic touch moves; PF-A5c used a real wheel where the engine supports it and a scripted `scrollTop` where it does not, then asserted the sticky actions. The Chromium runs use the real touch swipe.
- PF-A5c/A10 physical iPhone behaviour remains the Owner's recheck.
- C-A3-visual image comparison was not rerun here (see PF-A7).
- The Director's pale bottom strip is not reproducible on this checkout: at 430×932 and 390×844 the bottom pixel is `CANVAS#map`, `#stage` and `#map` are both 0…932/844, and `elementFromPoint` at the bottom centre and left returns the map. The pale area in the Director's frames continues the map's own pale terrain rather than a chrome gap, so no CSS was changed for it; it needs a re-check on the resubmitted build.
