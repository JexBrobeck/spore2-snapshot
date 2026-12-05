# SPEC-PHONE-LAYOUT-003: planet first (layout shell and Experiment flow)

**Author:** Claude, Development Director. **Date:** 2026-12-04. **Authority:** DIR-D162, D164, D165, D166 (Owner approval; pinch to zoom required).
**Supersedes:** the *placement* requirements of SPEC-PHONE-LAYOUT-002 (L-01–L-08). **Keeps:** L-09 (destructive-modal accessibility), L-10 (returning-player guidance), the PL-H01 status rules (PASS / FAIL / N/A / INCONCLUSIVE; an applicable INCONCLUSIVE blocks green), the strict hit grid, and every PHONE-FIT contract.
**Design reference:** LAYOUT-DIRECTION-001 and the Owner-approved mockup (`evidence/layout-mockup-001/`, https://claude.ai/artifact/T5wGLtkmJHCe1ReZzgLQ5r). The mockup fixes structure and flow, not pixel values or colours.
**Status: candidate A FROZEN (DIR-D169)**, GPT-6.2 freeze confirmation; Amendment A overrides any conflicting original wording (notably A2's "scoped" tool language and A3's unconditional pinch language). Candidate B: outline only, not authorized.

---

## Candidate A: LAYOUT-SHELL-001 (Freebuff, after WHY-SUBJECT r3 merges)

Presentation only: no simulation, save-format or RNG change. Existing features move; none are deleted, except the green tool rail (a mirror of `#tools`) and the old tool sheet's entry point, which stay reachable through World until candidate B replaces them.

### A1. Permanent screen (phone, width ≤ 520 px)
| Region | Contents | Limits |
|---|---|---|
| Top line | planet name · year · season; the hold reason only when held | ≤ 44 px tall, read-only; the whole line is one button that opens **World** |
| Bottom dock | **Time · Journal · Atlas · Experiment**, each icon plus label | 4 targets ≥ 48 × 48 px; dock ≤ 64 px plus `env(safe-area-inset-bottom)` |
| Everything else | the planet (map or globe) | no permanent rails, cards, grids or minimap |

Transient: one banner line at most (non-intercepting outside its own box, auto-expires, and is copied into the Journal).

### A2. Trays (one at a time)
- Opening any tray closes the open one. Trays rise from above the dock, start at ≤ 36 % of the usable height, may grow to ≤ 75 %, and scroll inside.
- Close: the tray's ✕ (≥ 44 px), Escape, or tapping the same dock button again. Focus moves into the tray on open and returns to the opener on close (L-09 rules for modals; trays are non-modal but keep focus order).
- **Time:** play/pause (one tap; the Time dock button itself also toggles play with a long press), speed, deep time, and the hold/lag explanation.
- **Journal:** the top entry is the current **Next** advice (or, on a return with saves present, "Your saved world is here — Load", which is L-10); then events newest first, **each with a Why? that opens the existing WHY-SUBJECT sheet for that subject**. New entries put a dot on the dock button.
- **Atlas:** views (Solar system, Globe, Map, Close-up, Cells, with existing capability checks); layers plus the active layer's key (today's `#legend` town and battle detail moves to the place tray); a **tappable minimap ≥ 300 × 120 px**, flying the camera as today; zoom − / + buttons.
- **World:** Life, Peoples, Planet, Goals, Save & Load, settings: today's tab panels, unchanged inside.
- **Place tray:** opened by a tap on the map or globe (the existing probe), or by an organism. It shows the existing tile or organism content, plus **Why?** and **Experiment here** (in A, "Experiment here" opens the old tool sheet scoped to that tile; B replaces it).

### A3. Gestures (hard requirement, DIR-D166)
Pinch zooms; drag pans the map or orbits the globe; double-tap descends (event-timestamp 400 ms, LIVING-GLOBE contract); a tap opens the place tray only when it isn't part of a drag or pinch (the PHONE-FIT discriminator); the 350 ms post-release guard; exactly-once buttons; **no DOM rewrite under a finger** (tray content updates are deferred like the PHONE-FIT writers). Opening a tray never blocks gestures on the visible planet above it.

### A4. Desktop (width > 520 px)
The same structure is allowed but not required. The C-A3 desktop checks must still pass individually (Recent-events exception kept). No desktop regression.

### A5. Acceptance (harness: rewrite PHONE-LAYOUT-002's under PL-H01 rules; semantic locators first)
| ID | Check |
|---|---|
| S-01 | Permanent chrome = top line plus dock only: no other element painted over the planet outside them, at 360, 390, 400, 412 and 430 widths (Chromium) and 430 WebKit; the strict hit grid finds no invisible interceptors |
| S-02 | Visible planet area ≥ **70 %** of the viewport with no tray open (measured as painted, unobstructed pixels, not hit tests), and ≥ the PHONE-FIT baseline + 2 % (DIR-D159 margin) |
| S-03 | Exactly one tray at a time: opening each tray from every other state closes the previous; ✕, Escape and dock-toggle close; focus enters and returns |
| S-04 | Each tray reaches its contents: Time (play, speed, deep time), Journal (Next entry, each event's Why? opens the right subject), Atlas (each view, each layer and key, a minimap tap flies the camera, zoom buttons), World (each existing panel and Save/Load), place tray (Why? and Experiment here) |
| S-05 | **Gestures:** pinch changes zoom with no tray opened and no selection; drag pans/orbits without a tap; double-tap descends to the first tapped cell; a tap opens the place tray exactly once; all under a held finger, without DOM rewrites (PHONE-FIT A15 family re-mapped) |
| S-06 | Dock targets ≥ 48 px, fully inside the viewport above the safe area, stable rectangles across tray open/close, banner present/absent and play/pause |
| S-07 | Banner: at most one, outside the dock and the top line, never intercepting outside its box, copied to the Journal |
| S-08 | L-10: after Save → reload, the Journal's top entry and the dock dot direct the player to Load, sampled over ≥ 3 advice refreshes; cleared after Load or "start a new world" |
| S-09 | L-09 destructive modals: keyboard-first, a name, focus trap with a check after every Tab and Shift-Tab, Escape, focus return, cancel commits nothing; every distinct confirmation path |
| S-10 | Carry-forward: a requirement-level mapping of each PF-A / OW check (unchanged, superseded with its S-ID, or native-only); `v_continue`, `v_save_safety*` and `v_watch_purity` stay green |
| S-11 | Desktop: individual C-A3 assertions unchanged (Recent-events exception) |

Planted-defect controls: a second permanent panel (fails S-01); a transparent interceptor (S-01); two trays open (S-03); pinch swallowed by a tray layer (S-05); a moving dock button (S-06); a banner over the dock (S-07); stale advice on return (S-08).
Native: the Owner's iPhone (UX-01) checks pinch, drag, double-tap, trays and the Safari toolbar states.

---

## Candidate B: EXPERIMENT-001 (after A; assignment set with this review)

Replaces "tools" with subject-first Experiments (LAYOUT-DIRECTION-001 §3). This touches authority (input targeting, powers/energy cost, ledger), so it gets its own spec section and audit before code. Outline only, to be expanded after GPT's review of A:
- **Families:** Reshape, Introduce, Signal. No direct extinction in the first release; existing tool *effects* are re-used behind new verbs only where the mapping is one-to-one and documented.
- **Flow:** subject → question → footprint (area, route or audience) → preview (immediate change, cost, watched measures) → **Apply once** (an exactly-once authoritative action, ledgered with starting measurements) → Journal follow-up (measured deltas at set intervals; "unknown" when unmeasurable; WHY-SUBJECT's suspected-vs-cause labelling).
- **Authority:** previewing and cancelling never change the world (observation purity); Apply is the single intervention; save/load round-trips pending follow-ups (`dem`-style namespace, no write when unused).
- **Originality:** new verb names, glyphs, grouping and act, with no tile catalogue; the old tool sheet is retired from player view when B ships. Legal clearance is the Owner's.

## Process
GPT-6.2 reviews this spec, then freeze. Freebuff writes A's harness first (failing-first on main, with planted controls) for a quick audit, then builds A. Codex's SETTLE work continues in lane B; B's assignment is decided at freeze.

---

## Amendment A (DIR-D168): GPT-6.2 audit LS-F01–F08 adopted; binding on candidate A

**A-1, metric (LS-F01).** S-02 reads: *with no tray or transient message open, unobstructed rendered-world viewport area ≥ 70 % of the usable visual viewport, and ≥ 2 percentage points above the matched PHONE-FIT baseline.* Space around a globe inside its rendered scene counts; space outside the world viewport doesn't. Fixture, camera, layer, viewport, DPR, browser chrome and fonts are matched; report the absolute value and the improvement. Painted obstruction is measured separately from hit interception (S-01). Controls: a painted non-intercepting overlay; passes 70 % but fails +2; passes +2 but fails 70 %.

**A-2, gestures (LS-F02).** S-05 covers, in both renderer paths where supported:
- pinch in and out, including across scale boundaries, and with the Atlas, Journal and Place trays open;
- no unintended selection, intervention or tray when a pinch ends (a deliberate pinch-driven view transition may set that view's context);
- one finger released while another stays held beyond 350 ms (the single `fingerDown` boolean in `input.js:96–103` must become pointer-counted);
- pointer cancellation and recovery; out-and-back drags;
- double-taps at different processing delays, proving event-time discrimination, with exactly one descent to the first cell;
- a fresh tap after each gesture is honoured.

**Adopted gesture-contract correction inside A:** one event-timestamp, first-cell, 400 ms double-tap for both the ordinary canvas (`view.js:96–101`, today 320 ms with second-tap coordinates) and 3D (`vis3d-loader.js`), as a bounded input/navigation change that alters no tool effect. Controls: early multi-touch guard release, post-pinch selection, duplicate activation, second-cell descent, swallowed pinch.

**A-3, armed tools stay visible (LS-F03). Director decision: keep the legacy armed mode in A.** While a legacy tool is armed, the dock shows a conditional **armed state** with the tool's name ("Next tap changes the world: Raise land") and a ≥ 44 px **Cancel**, replacing the `frame.js:167–213` warning. It is excluded from the S-02 measurement and tested in S-01, S-04 and S-05. **S-05's pinch guarantee applies when no tool is armed;** with a tool armed, the legacy `pick()` path (`view.js`, surface) keeps its existing semantics, and the spec claims no unconditional pinch safety there. Making every intervention gesture-safe is part of candidate B. A control: arm a tool, close every tray, and the armed state and Cancel must still be visible and work.

**A-4, functional oracles (LS-F04).** S-04 requires observable outcomes:
- Time: play state, actual advancement, selected speed, geological pace;
- Journal: distinct subjects open their own explanations;
- Atlas: view and layer identity change; the legend matches the layer; the minimap reaches the intended cell (asymmetric cells, both sides of the longitude seam, finite zoom afterwards); zoom changes the camera;
- World: powers, energy, designer, settings and save all reachable and working;
- Place: correct tile, town, organism or person identity; existing actions reachable and correctly gated;
- interim Experiment: opens the legacy tools without arming or applying anything.

Fixtures: a real mature world (towns, lineages, realms, events, saves), a barren world and an unclaimed planet for capability gating. S-03 covers every ordered transition, including World and Place with their own dismissals. When Why?, a confirmation or the designer opens from a tray, the tray yields foreground and focus returns to a connected, visible opener. Controls: a no-op control, the wrong Why subject, a wrong minimap destination, a missing capability restriction, wrong focus return, failed Escape.

**A-5, the `#legend` host and `mapui` initialization (LS-F04/F05).** `#legend` is a live, multipurpose host. **Move the element itself; never copy its HTML.** Required host mapping for every view: Solar system controls, Close-up and Cells panels, town and battle controls, realm chronicles, layer keys, each to its tray (Atlas for layer keys and system controls, Place for town, battle and chronicle, the view's own tray for Close-up and Cells), with delegated listeners intact. `mapui.js:10` waits for `.fr-tools`: decouple that prerequisite before removing the rail, relocate Add Life, artifact interaction and organism-card decoration explicitly, and leave no unbounded init retry. Control: a planted missing init path must fail.

**A-6, the Journal is a read-only projection (LS-F06).** Recorded events use their stable event id; existing inferred observations keep their structured subject; an unattributable banner says "no cause was recorded" (`story.js:298–315`). No text matching to invent causes. Banner copies live in a bounded, presentation-local history, never in the planet ledger or the save. S-07 adds ordering, expiry and exactly-once copying (controls: a duplicate entry; a banner that never expires).

**A-7, "Experiment here" in A (LS-F07).** It opens the legacy tool interface with the selected place shown as context only. It doesn't arm, scope, spend or apply; a later deliberate legacy action keeps its existing targeting and execution.

**A-8, containment (LS-F08).** "Presentation only" means **no change to existing authoritative action semantics**. Permitted: DOM placement and visibility, tray state and focus, gesture discrimination, camera navigation, the read-only Journal, existing save-status presentation, unchanged action routing. Reserved for B: new targeting, any Apply transaction, changed effects or costs, persistent experiment records, new ledger writes, save schema, preview/cancel redesign. **A file allowlist** is declared in the preflight; any diff to mixed-ownership files (`input.js`, `powers.js`, `places.js`, `mapui.js`, `view.js`, `story.js`) gets a line-by-line justification. S-10 adds: on matched paused worlds, opening, closing and browsing every tray leaves authoritative state, energy and RNG identical (`Saves.hash(Saves.snapshot())` plus energy plus RNG state); deliberate legacy actions produce the same state as on main. Control: a tray open that consumes RNG or changes a field must fail. Every planted control earns credit only when its matched clean control passes and the intended assertion fails.

**B, direct extinction.** When EXPERIMENT-001 ships, "kill species" disappears from **every player-facing path**, not only the Experiment flow. Developer/lab tools are out of scope and labelled as such. B's full spec will cover atomic Apply, target and affordability revalidation, exactly-once identity, pure preview, cancel, measured follow-ups, save/reload, honest multi-cause uncertainty, and the first-tap mutation in move-land and move-plants (`powers.js:99–100`).

## Freeze notes for the harness (DIR-D169, binding; from GPT-6.2's confirmation)
- **Precedence:** Amendment A overrides conflicting original text.
- **Armed mode:** Cancel disarms; it does **not** roll back an already-committed first stage of a legacy two-step action (move land, move plants), and the copy must not imply it does. After disarming, ordinary pinch navigation works again (test it).
- **Carried-over planted controls**, accepted earlier and still required: S-06 dock clipped or entering the safe area during a Safari toolbar change; S-08 advice reverting on the third refresh, and guidance not clearing after a successful load; S-09 keyboard focus escaping, and Cancel performing the destructive action; S-11 one desktop assertion false while the aggregate looks fine.
- **Time long press:** toggles play **exactly once**, with no tray opening afterwards and no second toggle.
