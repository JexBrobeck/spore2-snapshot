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
