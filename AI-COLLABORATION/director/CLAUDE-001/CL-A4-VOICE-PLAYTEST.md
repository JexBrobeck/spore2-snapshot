# CL-A4 — The voice, the language and the mind: playtest of the signature feature

**Pin:** `main` `5011a3c` (clean worktree). **Date:** 2026-12-03, about 10:35 CST. **Environment:** as INDUCTION-REPORT
(headless Chrome 158, software GL, 1440×900, disposable profile `/tmp/s2prof-voice`). **World:** `mature` fixture
loaded by paste (Ixlo, year 149). **Route:** map → town of Zelverholm → Game › Jump to › Close-up → Play → tap a
villager. No external AI endpoint configured, so the built-in voice was used.

## What exists (observed)

1. **A living town.** Top-down Close-up of Zelverholm: houses, a fire, Gripper villagers going about their day, red
   Stalkers prowling. It's the most charming screen in the game. (`voice/v03`)
2. **An evolved language, spoken aloud.** Speech bubbles in the people's own tongue with translations:
   "**Hei dihip meh.** — *A sharp stone bound to a stick strikes from further away.*" and "**Chichei mi dihip?** —
   *What did you see?*" Knowledge-sharing, made visible. (`v03`, `v09`)
3. **Questions generated from the individual.** Tapping a villager: "Cheieim of the Yeiren line, a gatherer of
   Zelverholm. Questions it would be glad to be asked": *Why do you not fear danger as the others do? · Tell me of
   your household. · Are you hungry? · What was the call you heard?* (`v04`) **This is the project brief's AI ("generate
   questions based on the individual agent's stats, history and neural network"), implemented.**
4. **Answers grounded in state, with provenance.**
   - "Hei ye eide. — *I do not feel the fear the others feel.*" (its brain is bolder than most of its kind: caution
     reads lower than its kind's by 0.14)
   - "Hei pedih yeche yei. — *I am Cheieim, of the Yeiren line: 6 households, one of the richest lines of Zelverholm,
     which has 22 lines. I am 12, and I work as a gatherer.*" (drawn from the households of Zelverholm…)
5. **The brain, live.** "Its mind, at work" draws this individual's network: labelled senses (food ahead, danger to the
   side, own hunger, kin ahead, a call from it…) through 6 hidden cells to *turn −0.79* and *drive 0.56*. Line colour
   and brightness show push/hold and current flow, with a plain caption ("6 hidden cells of 8 a fuller brain would
   have… Strongest sense now: always on"). (`v09`)
6. **An external-AI hook.** "Copy for my AI" and Game › "Your AI voice" (an endpoint taking {dossier, question, prompt}).

## Findings

| ID | Category | Sev | Conf | Finding |
|---|---|---|---|---|
| VO-01 | UX | **P1** | High | **The conversation panel is see-through and grows without bound.** Its transcript renders as faint text over the scene, covers the left third of the screen and the speech bubbles, and runs past the canvas into the black band. After three questions it's unreadable. (`v06`, `v08`, `v09`) |
| VO-02 | UX | P2 | High | The panel grows upward as the transcript lengthens, so the question buttons move between taps. |
| VO-03 | UX | P2 | High | "Its mind, at work" is **blank while paused** and draws only during Play. Paused is exactly when a player opens it. A second, unlabelled network view also appears top-right during play. |
| VO-04 | DESIGN | P2 | High | **Free-typed questions fall back to a generic self-introduction.** "Who taught you to make a spear?" got Cheieim's name, line, governance and temperament, with no acknowledgement that it couldn't answer. The suggested questions are excellent; the open box over-promises. |
| VO-05 | UX | P3 | High | Player-facing provenance names a source file: "(drawn from the households of Zelverholm (**folk.js**)…)". |
| VO-06 | UX | P3 | Medium | The speech bubble clips at the left edge of the canvas. The canvas leaves a black band at the bottom at 1440×900. |
| VO-07 | OBSERVATION | P4 | High | Close-up presents differently by place: a 3D low-poly forest (wild tile) vs a top-down 2D town. Both work. The switch isn't explained, and art direction B (DIR-D07) should eventually reconcile them. |

## What this changes in my direction

**THE-VOICE-001 was scheduled as Phase E, as if it were future work. It isn't future work: it exists, and it's the
project's identity.** The product promise (DIR-D09, "…and ask it what happened") is already deliverable. What blocks it
is presentation, the same disease as the front door.

Decisions (recorded in DECISION-REGISTER as DIR-D23–D25):
1. **New Phase A2 candidate, CONVERSE-001** (presentation only, after FRONTDOOR, beside DESIGNER-001): an opaque,
   bounded conversation sheet with its own scrolling transcript (bottom sheet on phone); question buttons at fixed
   positions; the mind view draws its current state when paused, and one brain view only, labelled; provenance kept
   but collapsed behind "how it knows" without file names; an honest fallback for unmatched questions ("I have no
   words for that yet", plus the nearest questions it can answer). **No change to brain, language, dossier
   generation or any simulation state.** Text-source stop rule as in F-A1.
2. **Phase E is redefined as THE-VOICE-002:** an optional large-language-model voice behind the existing endpoint,
   **grounded strictly in the existing dossier** (it may phrase, never invent facts the dossier lacks), with the
   built-in voice remaining the default and fallback. This is where the owner's "Claude writes the AI" lives.
3. **Discoverability:** FRONTDOOR's welcome rewrite (item 1) should end with one line pointing to this feature:
   "Tap someone in Close-up to ask them a question."
