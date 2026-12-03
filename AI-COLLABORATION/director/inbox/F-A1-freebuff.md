# F-A1 — Freebuff: code complete, H-A2 taken and run

**ID:** F-A1 (FRONTDOOR-001 integration candidate)
**Branch:** `integration/frontdoor-001` at **`a16a201`** (from `main` `5011a3c`; first commit merges `810af9c3`)
**Spec:** the 19-item text; the relay's re-cut is confirmed at 19 items, so the numbering in
`FRONTDOOR-001-IMPLEMENTED.md` stands and CL-004 is item 14.

**Code-complete declaration:** the candidate is complete and I have taken **H-A2**. Codex may release H-A1b; GPT-6.2's
G-A2 can start from `a16a201`.

**Copy deck:** applied in full where it is player-facing — welcome card, view order and labels, rail one-liners,
armed notice, clock grammar, technology states, 20-line recent tray, danger confirmation, refusal text, and the
3D Switch/Stay prompt. Five small adjustments are listed in `FRONTDOOR-001-IMPLEMENTED.md`.

**H-A2 run (1400×850 and 400×850, packaged Chromium, no console messages):**
- Welcome card, the five-view switcher beside zoom in deck order, and its phone layout.
- Item 14 / CL-004 end to end: Map → 3D → "3D isn't available on the map. Switch to Globe?" → Switch →
  `view=globe`, `using3d`, WebGL layer up (3 geometries, 29,120 triangles). Banner strip clear of the controls.
- CL-003: Close-up runs live (10.89 → 12.43 scene seconds) with the planet clock paused; pausing shows the deck's
  overlay and its Play resumes.
- Recent tray: live count on the closed handle, newest first, Why? per row, tidy sentences from `mature`.
- Danger: "This can't be undone. Wipe out all life?" with Cancel focused; no change on Cancel.
- Item 13 through the UI: 1.73 MB `S2W:` text → preview card (year 148, 9 towns) → Load → world at year 148.
- ACCEPTANCE-STATE-001 §3: Play at ×4 without `__runSteps` ran 149 → 151 in 5.5 s, clock reached ×4.02, no errors.
- Model tier: `bun tests/run.js --only t_loadorder` — 5 checks, 0 failed.
- Captures: `AI-COLLABORATION/renders/frontdoor-001/` (candidate welcome, candidate phone, base 1400 for the pair).

**One fix inside H-A2:** the Recent handle only painted `(n)` while the tray was open; it now updates at rest too.

**Not yet verified:** no 10-minute exception run (session is a few minutes per viewport), the full 19-item capture
matrix, and the reference suite (`tests/ref_planets.js`) on candidate vs base — C-A2/C-A3 own the base pin.
