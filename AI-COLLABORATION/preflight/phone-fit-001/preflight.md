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
| `frame.css` | +50 | presentation | collapsible clock row, band placement, clipped rail, sticky organism actions, pointer-events and user-select rules, toast/toggle z-order |
| `frame.js` | +42/−3 | layout code | clock fold state (persisted), Next-card Why?, band placement from the measured clock, deep-time/speed taps no longer swallowed by the page's repeat-click guard, camera column is not a tap target, and a 10 px lift-distance guard so a pan can never land as a tap |
| `AI-COLLABORATION/preflight/phone-fit-001/` | new | evidence | checks, runner, negative controls, this preflight |

`git diff --name-only 61b09cd` is exactly `frame.css` and `frame.js`; the preflight directory is untracked evidence. No protected file
(`sim.js`, `culture.js`, `saves.js`, `speech.js`, `closeup.js`, `editor.js`, `input.js`, `view.js`, `powers.js`, tests, references,
fixtures, save schema, RNG) is modified.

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

## 3a. Recording used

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
| 360×740 Chromium | 36 passed, 0 failed — **ok** |
| 390×844 Chromium | 36 passed, 0 failed — **ok** |
| 412×915 Chromium | 36 passed, 0 failed — **ok** |
| 400×850 Chromium | 36 passed, 0 failed — **ok** |
| 430×932 WebKit, iPhone UA | 36 passed, 0 failed — **ok** |
| 1400×850 Chromium (desktop) | 9 passed, 0 failed — **ok** |

| Check | Measured |
|---|---|
| PF-A1a/b | banner and Next-card Why? both present, visible and topmost in collapsed and expanded states, all phone viewports |
| PF-A2a–d | real tap on the banner's Why? opens `{type:'climate', what:'T'}`; the Next card's Why? opens a sheet whose observation is the advice text (and the named animal when the advice names one); both repeated with the clock collapsed |
| PF-A3a–g | collapsed 52 px; Play, ×1 cycler and Deep time tappable (×1→×4, Off→10 yr); expanded has 4 speeds, rate, Recent events; Recent events is on screen, topmost and opens its panel; folded/expanded survives reload |
| PF-A4a/b | toolbar rect stationary through 300 px drags down, up and sideways, content scrolls inside the clip, no tool activates, world hash unchanged |
| PF-A5a–f | real tap → chip → card; Close topmost; real swipe scrolls 159 px with Close/Evolve/Mark on screen; Evolve opens that organism (`parent` = id); editor Evolve/Devolve reachable; real tap on Evolve adds a level |
| PF-A6/a–c | no intersections between clock, crumbs, toast, Next, views, layers, zoom, card, in both clock states |
| PF-A7 | desktop 1400×850: top bands no longer intersect; Why? behaviour same. C-A3-visual 28 automatic captures are **not compared here** — that image comparison is the auditor's gate; targeted desktop checks above are the local regression evidence |
| PF-A8 | diff names only `frame.css`, `frame.js`; protected files byte-identical to `61b09cd` |
| PF-A9 | ten-minute active session at 390×844: 22/22 invariants (every 30 s), 47 taps, 40 swipes, 600 s, **0 page errors**; repeated clock fold/expand, map taps and pans, tool-rail open/scroll, organism card open/swipe/close, Next-card Why?, Deep time. Run against the same `frame.css`/`frame.js` in `810a8c0`; only the check scripts and this preflight changed afterwards. See `checks-active.log` |
| PF-A10 | surface drag and the recorded **globe pan** (90×30 px) open no card and move no probe; still tap selects. **Base: NOT reproduced in Chromium or WebKit emulation** → INCONCLUSIVE — Playwright WebKit cannot replay Safari's native touch drag; physical-device confirmation required. The candidate enforces the 10 px rule from the lift coordinates, not from pointermove |
| PF-A11a/b | every 24 px grid point returns `#map` except under visible controls, in both clock states, all phone viewports |
| PF-A12a–c | 700 ms long press on a panel and on the map → `getSelection()` empty; computed `user-select: none`, `-webkit-touch-callout: none` on the stage; the find field computes `user-select: text` |
| PF-A13 | every toast fully inside the viewport and topmost at its centre |
| PF-A14 | Tools toggle fully visible and topmost with the rail open |

## 5. Negative controls on base `61b09cd`

Script: `/tmp/pf-base/neg.js` and `neg2.js` (copies outside the candidate; Chromium 390×844, touch, DPR 2).

| Control | Base result |
|---|---|
| PF-A1 Next-card Why? absent | **BUG REPRODUCED** |
| PF-A4 toolbar taller than its clip; bottom 818 vs toggle 680 | **BUG REPRODUCED** |
| PF-A5 organism card's Close off screen before scrolling | **BUG REPRODUCED** |
| PF-A11 `elementFromPoint(300,300)` returns the organism head/camera column, not the map | **BUG REPRODUCED** |
| PF-A14 Tools toggle covered by `fr-tools` | **BUG REPRODUCED** |
| PF-A10 40 px surface drag and the filmed 90×30 px globe pan | **NOT REPRODUCED** in Chromium or WebKit emulation → INCONCLUSIVE, physical-device confirmation required (not tuned to force a failure) |

## 6. Limitations

- Emulation cannot reproduce the iOS long-press callout menu itself, only text selection; PF-A12 asserts both the empty selection and the CSS contract.
- Playwright WebKit exposes only `touchscreen.tap`, not a native touch drag, so its pans are delivered as pointer events that always include moves. That is why PF-A10 cannot reproduce on the base even though the recording shows it; the recording's globe pan is what A10c now replays, and the candidate's guard does not depend on moves.
- WebKit cannot scroll a nested panel with synthetic touch moves; PF-A5c used a real wheel where the engine supports it and a scripted `scrollTop` where it does not, then asserted the sticky actions. The Chromium runs use the real touch swipe.
- PF-A5c/A10 physical iPhone behaviour remains the Owner's recheck.
- C-A3-visual image comparison was not rerun here (see PF-A7).
