# SPEC — ONE-CAMERA-001 (Phase C)

**Status:** Director specification under DELEG-001. Design only until LIVING-GLOBE-001 is merged.
**Origin:** the owner's request of 25 Nov 2026 for "one continuous mouse-wheel zoom camera instead of separate map
modes (as in Planetary Life)". Phone findings PH-02 and PH-06.

## 1. What exists today (canonical, observed)

- A **discrete scale ladder**: Map ("World") ↔ Planet (globe) ↔ Solar system, driven by the +/− buttons and labelled
  beneath them. Close-up ("Ground") and Cells are reached through Game › Jump to.
- **Outward works, inward doesn't** (PH-02): from Solar system, + reaches the globe and then keeps zooming the globe.
- Wheel zoom on the desktop globe didn't step scales in my session. Pinch is untested.
- Gestures conflict: a rotate/pan swipe can also select a tile (PH-06).

## 2. Objective

One camera, one gesture vocabulary, across **Solar system → Planet → Region → Ground**, in both directions, on mouse,
trackpad and touch. Cells stays a separate mode, since it's a different game stage, not a scale.

## 3. Player-visible benefit

Scroll or pinch from a single animal out to the solar system and back without menus. You always know where you are
(the breadcrumb and the scale label agree), and you never lose your place (zooming back in returns to where you
zoomed out from).

## 4. Design (decided)

1. **Scale is a single number.** The camera owns a continuous altitude. Each rung (System, Planet, Region, Ground) is
   a band of that number. Renderers subscribe to bands. This is IC-001's "shared transition commands with one
   navigation state owner".
2. **Transitions may be staged, not seamless** (PLAYER-002 finding 5). Crossing a band boundary is an explicit, quick
   transition (fade, heading and light preserved), not a pretend continuous morph between different
   representations. Honesty over illusion.
3. **Inputs.** Wheel and trackpad pinch change altitude. Touch pinch changes altitude. One-finger drag pans or rotates.
   Tap selects only if the finger moved less than a small threshold and lifted within a short time. Double-tap zooms
   one band in on the tapped point. +/− buttons step one band.
4. **Return path.** Zooming out records the focus point. Zooming back in returns to it unless the player panned.
5. **Ground entry** happens at the focused tile, and Close-up's own clock rules apply there (the planet pauses while
   watching, as now).
6. **No simulation coupling.** The camera reads world state and never writes it. Changing scale never advances,
   pauses or reseeds the world except through the existing Close-up pause rule.

## 5. Scope and exclusions

**In:** navigation state owner, input mapping, band transitions, breadcrumb sync, return path, Jump to retained as an
accessibility shortcut. **Out:** new renderers, M6 streaming terrain (Ground stays canonical Close-up until a later
phase), Cells, any simulation, save or reference change.

## 6. Acceptance criteria

- System → Planet → Region → Ground → Region → Planet → System by wheel, by pinch and by buttons, at 1400×850 and
  400×850, ending where it started.
- Tap-vs-drag discrimination: 20 rotate swipes select nothing; 20 taps select the tapped tile.
- Breadcrumb and scale label agree at every band.
- World fingerprint identical before and after 50 scale changes with the world paused.
- Phase gates as in `PRIORITIZED-ROADMAP.md`. Physical-phone report required.

## 7. Verification and rollback

Codex executes, including a physical touch device. GPT-6.2 audits "camera never writes world". Claude playtests
unprompted. Rollback: revert the merge; buttons and Jump to keep working throughout.
