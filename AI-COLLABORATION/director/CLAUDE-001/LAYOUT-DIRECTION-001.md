# LAYOUT-DIRECTION-001: the planet first (Director synthesis, DIR-D164)

**Inputs:** the Owner's iPhone verdict on `051d63b` (DIR-D162); independent answers from GPT-6.2 (`relayed/GPT-6.2-DIR-D162-LAYOUT-DIRECTION-2026-12-04.md`) and Codex (`relayed/CODEX-DIR-D162-LAYOUT-DIRECTION-4b933fb.md`). They agree on almost everything; where they differ, the choice is noted.
**Status:** direction for an Owner mockup review. **No production code until the Owner has tapped through the mockup and said yes.**

## 1. Principle
You are watching a living planet, not operating a panel board. The planet fills the screen. **Four permanent buttons** in one bottom dock, plus one slim read-only line at the top. Everything else appears on demand, **one tray at a time**, and closes back to the planet.

## 2. The screen (iPhone, about 430 × 932)
- **Top line (about 40 px, read-only; tap opens World):** planet name · year · season, and the hold reason only when the world is held ("Paused by you").
- **Bottom dock (56 px plus the home inset): Time · Journal · Atlas · Experiment.** 48 px targets.
  - **Time:** play/pause in one tap. The tray holds speed, deep time and the lag/hold explanation.
  - **Journal:** the story. "Next" becomes the top entry; then recent changes, newest first, **each with its own Why?** Banners become Journal entries. A dot on the button means something new happened.
  - **Atlas:** views (Solar system, Globe, Map, Close-up, Cells), layers with the active layer's key, a **large tappable minimap (about 200 × 100 or more)**, and accessible zoom buttons as well as pinch.
  - **Experiment:** see §3.
- **World** (from the top line): Life, People, Planet, Goals, Save and Load, settings. This takes over today's six-icon grid and status card.
- **Tapping the map** opens a **place tray** (today's tile card) with **Why?** and **Experiment here**. An organism opens in the same tray.
- **Gone from the permanent screen:** the status card, the six-icon grid, the breadcrumb row, the Next card, the green tool rail, the right-hand zoom column, the view grid, the layer grid, the Key button and the always-on minimap.
- **Trays** start at no more than about a third of the screen height, can be dragged taller, and never stack. Save feedback, errors and confirmations stay inside the flow they belong to.

## 3. Experiments replace tools (originality for independent release)
**From "pick a brush and paint" to "change a condition and see what follows".** The workflow, the grouping, the look and the follow-up all change, not just the names.

**Three experiment families** (Codex's three, with GPT's Regulate and Relocate folded in):
- **Reshape:** change physical conditions (raise or sink ground, open or close a strait, warm or cool a region, add or calm a disturbance).
- **Introduce:** bring something in or move it (seed a life form, move a population along a route you draw, place a lasting object).
- **Signal:** give a people something they may remember (a sign, a dream, an idea). It replaces "omen" and "dream" as brushes.
- **Left out of the first release:** direct extinction ("kill species"), as Codex recommends.

**The act, subject first:** choose **where or who** (a place or a lineage) → choose **a question** ("What if this coast rose?") → mark **the footprint** (area, route or audience) → **preview** (what changes now, the cost, and what the planet will watch) → **Apply** once → the Journal records it with starting measurements, then **follows up** later with what was measured ("Inland rainfall since your experiment: −12 %"), or says the effect is still unknown. A suspected link stays labelled as a suspicion, never as a proven cause (WHY-SUBJECT's rules).

**Visual identity:** footprint, route and speech glyphs; no tool rail; no grid of tool tiles; no copied names or icons. Legal clearance stays the Owner's decision; our job is a design that is clearly ours.

## 4. What stays
PHONE-FIT's touch contract (the 350 ms guard, exactly-once buttons, no DOM rewrites under a finger), observation purity, SAVE-SAFETY, WHY-SUBJECT's subject-specific Why, L-09 modal accessibility, L-10 returning-player guidance (the Journal's top entry says "Your saved world is here — Load"), and the PHONE-LAYOUT harness status rules and anti-overlap grid. PHONE-LAYOUT-002's placement assertions are **superseded**.

## 5. Next steps
1. **Interactive mockup** (Director, now): fictional data and a static planet picture, no simulation. The Owner taps through: inspect a change → Why? → use the Atlas minimap → preview and cancel an experiment → apply a second one → see its Journal follow-up → find Save and Load.
2. The Owner reacts, and we revise.
3. Only then: a spec (PHONE-LAYOUT-003) and a staged build. The layout shell is cheap; the subject-first experiment flow (targeting, cost, ledger follow-up) is the expensive part (Codex's estimate) and gets its own candidate.
