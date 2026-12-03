# SPEC — NEWGAME-001: our own New Game (design + spec, draft 1)

**Status:** Director design (DIR-D73, originality finding OR-02). Implementation after FRONTDOOR-001 merges, as its own
candidate. **Presentation only:** world generation, modes, goals and saves behave exactly as today.

## 1. Why

`start.js` line 1: *"laid out as Planetary Life's New Game panel"*. It's one of the two highest-priority originality
surfaces (ORIGINALITY-AUDIT-001). It's also the very first thing a player sees, and today it reads as a form of red
error tiles (CL induction, first impressions). We replace the **expression** (flow, composition, wording, look) and
keep every **capability**.

## 2. Identity

The game's identity is *a planet that remembers why*. So New Game is **opening a new record**: the first page of a
history that hasn't happened yet. Calm, unhurried, phone-first. Low-poly star art (art direction B, DIR-D07).

## 3. Flow (one column, one decision per screen on phone; side-by-side on desktop)

**Screen 1: "Begin a new world"**
- Big primary: **Choose a star**. Secondary: **Build a star system** · **Open a saved world** (the existing import).
- A small line beneath: *"Life will find its own way. You decide how much to help."*

**Screen 2a: Choose a star** (replaces "Find a star")
- A dark field with a slowly turning low-poly star. One line describes the system the existing generator would make
  ("A steady yellow star · five worlds · one with oceans").
- **This star** starts it. **Another star** re-rolls. The preview **must be** the system the game will actually create:
  if the generator can't produce a side-effect-free preview from a seed, ship a single **Surprise me** button instead
  and record the limitation.

**Screen 2b: Build a star system** (replaces the orbit dropdown grid)
- A horizontal **orbit diagram** (star on the left). Tap a planet to edit it in a small sheet: kind (rocky / ocean),
  size (small / medium / large), moons (0 / 1 / 2), and temperament: **Settled** (ready for life) or **Restless**
  (volatile, likely barren). These are our own player-facing words; the internal values stay `balanced` true/false.
- "+ world" / "− world" (1–6), with the existing phone-performance note for large worlds.

**Screen 3: "How will you shape it?"** (replaces Game mode / Goals tiles)
- **Steward**: power grows over time and is spent on interventions (internally `normal`).
- **Unbound**: everything open, unlimited power, shown as ∞ (internally `unlimited`).
- A toggle: **Milestones** on/off (internally `goals`). Copy: *"Optional markers in six paths. They never change the
  world."*
- Optional field: **"Whose record is this?"** (player name; internally the same `spore2.player`).
- Primary: **Begin**.

## 4. Look and interaction rules

- No red for unselected options. Selection is a filled accent chip with a check. Unselected options are neutral.
- 44 px minimum targets; one primary button per screen; Back is always top-left.
- Uses the shared FRONTDOOR tokens and fonts (later THIRD-PARTY-NOTICES records them).
- No layout, wording or colour carried over from the current panel.

## 5. Hard boundaries

- `window.__newGame({mode, name, goals, star, slots…})` receives **identical arguments** for identical choices.
  World generation, RNG use and save format are untouched. Persisted keys (`spore2.player`, `spore2.started`) are kept.
- "Open a saved world" routes to the existing, already-qualified import (item 13 behaviour).
- `?nostart` behaviour unchanged.

## 6. Acceptance

1. For each combination (both modes × milestones on/off × chosen-star / built-system with 1, 3 and 6 worlds), the
   `__newGame` arguments are identical to the old screen's for the same choices (captured and compared).
2. With Choose a star: the started world's system equals the preview (or, with the fallback, "Surprise me" behaves
   exactly like today's Find a star).
3. Phone 400×850: each screen fits without scrolling, except the orbit sheet with 6 worlds. Desktop 1400×850 fits.
4. Zero page exceptions. Model tier and reference results identical to base.
5. Originality check: GPT-6.2 confirms no carried-over layout, wording or colour from the audited panel.

## 7. Verification and rollback

Codex executes. GPT-6.2 audits invariance and originality. Claude playtests unprompted on phone and desktop.
Rollback: revert the merge; the old panel returns.
