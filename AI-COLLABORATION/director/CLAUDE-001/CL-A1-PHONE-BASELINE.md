# CL-A1 — Phone-width playtest baseline (canonical)

**Pin:** `main` `5011a3c` from a clean worktree. **Date:** 2026-12-03, about 10:20 CST.
**Environment:** headless Chrome 158, software GL (llvmpipe), **400×850 CSS at DPR 2, touch emulation, mobile UA**,
fresh profile `/tmp/s2prof-phone`. Input was taps and swipes only (CDP touch events), with screenshots as my only view
(`evidence/phone/phone-input-driver.py`). Not a physical phone; the owner's phone check stays required.
**Session:** Find a star → Normal → about 8 minutes: tile inspect, deep time 1 Myr ×16, zoom ladder, globe, solar system.

## What a phone player experiences

1. **Start dialog.** Start sits below the fold, under the custom-system editor, which is shown even with Find a star
   selected. You have to scroll past three orbit editors to begin. (`p01`, `p02`)
2. **First screen.** Chrome (energy card, six tool icons, speed row, toast, breadcrumb, Next card) covers the top
   **≈33%**. The left rail covers the left edge. The welcome card still says "tabs at the bottom". (`p03`)
3. **Tile card.** Readable and informative, but it covers **≈35%** of the screen. The usable map is a strip.
   (`p05`)
4. **Deep time, the game's best moment, is invisible.** After 45 s at 1 Myr ×16 the visible map was **open ocean**.
   The greening continents showed only in the minimap. (`p06`)
5. **Panning.** Two swipes moved the view only slightly and also selected a tile. A minimap tap didn't jump the view.
   (`p07`) *Low confidence; CDP touch synthesis.*
6. **The scale ladder exists.** − steps **Map → Planet (globe) → Solar system**, labelled under the zoom buttons. The
   globe rotates on swipe and renders clearly at its default zoom. The Solar system view shows a live planet card
   (tilt, temperature, water, N₂/O₂/CO₂/CH₄, sunlight, moons, population, species), with an honest note that orbits
   are simplified. (`p09`–`p11`) **This is the Planetary Life zoom the owner asked for, in steps.**
7. **But only outward.** From Solar system, + returned to the globe and then kept zooming the globe. It never came
   back to the map or Close-up. The zoomed-in globe is where the grey veil appears. (`p13`) Codex reproduced CL-017 at
   the same kind of state (`7994a98`).
8. **Speed row shifts.** When the Deep time label widens ("Off" → "1 million yr") the Play/Pause and speed buttons slide
   left, and my next tap hit ×1 instead of Pause.
9. **Units.** Celsius by default. The owner has said he prefers Fahrenheit. A toggle exists under Game.

## Findings

| ID | Category | Sev | Conf | Finding |
|---|---|---|---|---|
| PH-01 | UX | **P1** (phone) | High | The default map framing leaves the land off-screen, so deep time's payoff is invisible on a phone unless the player discovers − to globe. |
| PH-02 | UX | P2 | High | Zoom ladder works outward (Map → Planet → System) but not back inward to Map and Close-up. |
| PH-03 | UX | P2 | High | Chrome and cards cover about two-thirds of the phone screen during normal play. |
| PH-04 | UX | P2 | High | Speed-row controls change position when the Deep time label changes width, causing mis-taps. |
| PH-05 | UX | P3 | High | On phone, Start is below the fold under the custom-system editor. |
| PH-06 | INVESTIGATION | P3 | Low | A rotate/pan swipe also selects a tile, and minimap tap doesn't navigate. Needs a physical-touch check. |
| PH-07 | OBSERVATION | P4 | High | Temperature defaults to °C. The owner prefers °F. |

**Revisions to induction findings:** CL-002 is softened, since Globe and Solar system are reachable through −, but
Close-up and Cells still aren't obvious, and the inward path fails (PH-02). CL-017 is condition-dependent: clear at
default globe zoom, veiled when zoomed in.

## Disposition

- **Into FRONTDOOR-001** (presentation-only): PH-01 (frame the land: on first entry and after deep time the map
  centres on the largest landmass, or phones start on the globe), PH-03 (collapse chrome on phone; tile card as a
  draggable sheet), PH-04 (fixed-width speed controls), PH-05 (custom editor shown only when chosen), PH-07 (°F when
  the locale is US).
- **Into ONE-CAMERA-001 (Phase C):** PH-02 and PH-06. A symmetric, continuous zoom ladder with pinch is exactly that
  milestone's subject.
