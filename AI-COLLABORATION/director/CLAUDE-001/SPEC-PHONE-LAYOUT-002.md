# SPEC — PHONE-LAYOUT-002: the phone screen belongs to the planet (Owner design)

**Source:** the Owner's design suggestions after his iPhone check (2026-12-04, `evidence/owner-iphone-2026-12-04-phone-fit/`). **Lane A, after PHONE-FIT merges** (after WHY-SUBJECT, which is small). Presentation only.

**Owner's asks:** (1) the Next box takes too much screen, so move it below the Tools / Hide tools button; (2) move the deep-time ⌄ row to the bottom of the screen.

**Director design (phone widths only; desktop unchanged):**
1. **Bottom control bar:** Pause · speed · Deep time · ⌄ in one row docked at the bottom, above Safari's toolbar (safe-area aware). ⌄ expands **upwards**. The event line with its Why? sits in that bar as a single truncated line.
2. **Next becomes a chip:** a one-line "Next: …" pill on the left **below the Tools button**; tapping it opens the full text in a sheet with its Why?. It is never more than 1 line or about 44 px tall when collapsed.
3. **Top stays light:** energy/status card and the breadcrumbs only; the globe gets the freed space.
4. The bottom tile card and the bottom bar never overlap: the tile card sits above the bar and is dismissable.

**Acceptance (PASS/FAIL, all four phone sizes plus WebKit 430×932, plus Owner iPhone):**
- L-01: the planet's visible area at 430×932 is larger than on the PHONE-FIT build (measure the canvas region not covered by chrome); report both numbers.
- L-02: no two chrome elements intersect (clock bar, Next chip, Tools toggle, rail, tile card, view switcher, zoom buttons, minimap/Key), with and without the rail open and with a tile card open.
- L-03: the bar's controls keep identical rects whether or not an event line shows.
- L-04: all PF-A checks still pass (rerun the PHONE-FIT suite).
- L-05: the Next chip opens its full text and Why?; it is never taller than 44 px collapsed.
- L-06: the desktop 1400×850 C-A3 suite is unchanged.
- **UX-01:** the Owner's 10-minute iPhone session.

## Amendment A (DIR-D120, from GPT-6.2's spec review): these checks supersede L-01…L-06 where they differ
- **L-01:** same fixture, camera, viewport, browser and UI state on both builds. Measure **unobstructed planet pixels**, not canvas size. Every required control must stay available.
- **L-02:** first assert that each required control exists and is visible, unclipped and tappable; then check that none intersect.
- **L-03:** walk the event line through absent → present → long → absent, and compare each control's rect throughout.
- **L-04:** keep every applicable PHONE-FIT functional contract, OW-01…05 included. Only placement assumptions this design explicitly supersedes may change.
- **L-05:** the collapsed chip is non-empty and ≤ 44 px; a real tap opens the full matching advice, with a reachable Why? (correct subject) and a working Close.
- **L-06:** compare individual C-A3 results, keeping the accepted Recent-events exception.
- **L-07 (new):** the bottom bar sits within the actual visible viewport, safe-area aware, with Safari's toolbar both expanded and collapsed. Its controls are fully visible and tappable; ⌄ expands upward with every control reachable; tile and organism cards stay dismissable in both clock states. Native Safari behaviour is confirmed on the Owner's iPhone.
- **L-08 (new):** the Next chip sits below Tools with no overlap, with the rail open and closed. The reclaimed upper area has no invisible tap interceptors (24 px grid; visible controls exempt, never containers).
- **Matrix:** Chromium 360×740, 390×844, 400×850, 412×915, 430×932, plus WebKit 430×932 (labelled non-native), plus desktop 1400×850, plus **UX-01**.
