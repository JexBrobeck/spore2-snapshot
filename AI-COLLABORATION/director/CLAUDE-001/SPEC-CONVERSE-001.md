# SPEC — CONVERSE-001 (Phase A2, F-A4)

**Status:** Director specification (DIR-D23, criteria DIR-D26). Implementation starts on the FRONTDOOR-001 successor
SHA once F-A1 revision 1 is published. Evidence: `CL-A4-VOICE-PLAYTEST.md`.

## 1. Objective

Make the existing conversation with an individual readable and trustworthy on phone and desktop, without changing what
the individual is, thinks or does.

## 2. Source facts (`5011a3c`)

- UI: the ask box (`#askbox` in `index.html`), `closeview.js` (asking, external voice via `spore2.voiceUrl`).
- Voice logic: `speech.js`, whose exported API is
  `{dossier, prompt, voice, thoughts, leanings, exchange, feedback, teach, lost, understanding, reply, ASK, LEVELS, questions, replyDyn, ask}`.
- **`exchange`, `feedback`, `teach`, `voice`, `thoughts`, `leanings`, `understanding` are used by the simulation**
  (animals talking and teaching each other). They are out of bounds.
- `ask()` already has an honest fallback ("I do not understand what you ask."). The spear question failed because the
  `who` keyword rule caught it first.

## 3. Scope

| # | Finding | Required |
|---|---|---|
| C1 | VO-01 | Opaque, bounded conversation **sheet**: a right-side panel at desktop, a bottom sheet at phone, max 60% height. The transcript scrolls inside its own region. Never transparent over the scene. Never extends past the canvas. |
| C2 | VO-02 | Suggested-question buttons sit at **fixed positions** (top of the sheet). The transcript grows below them. |
| C3 | VO-03 | "Its mind, at work" draws the **current** network state when paused (a read of existing values only). One brain view, labelled. The duplicate top-right view is removed or merged. |
| C4 | VO-04 | Matching in `ask()` prefers the closest suggested question over generic keyword rules. A generic keyword answer requires the question's **topic** to match, not only an interrogative ("who", "why"). Unmatched questions get the existing honest fallback **plus up to three nearest suggested questions** as buttons. |
| C5 | VO-05 | Provenance stays one tap away ("How it knows") and never shows file names. |
| C6 | VO-06 | Speech bubbles stay inside the canvas. The canvas fills its area (no black band) at 1440×900 and 400×850. |
| C7 | VR-001 #4 | **Transcript isolation:** the conversation transcript is keyed by the individual's stable identity (world + individual, not patch-local animal ID), so one individual's transcript can never appear under another's. |
| C8 | VR-001 #6 | **Single logical submission:** the Ask button and Enter take the same route. One question produces one answer (external if configured and healthy, otherwise built-in), never both. |
| C9 | VR-001 #5, #7 (minimum only) | With an external endpoint configured: bounded wait (timeout), late or stale replies dropped when the individual, patch or world has changed, and a malformed reply rejected, all falling back to the built-in voice with a one-line notice. **Nothing more of the external voice is redesigned here** (that's THE-VOICE-002). |

## 4. Boundaries (hard)

- **Only `ask()` may change inside `speech.js`.** **Every byte outside `ask()`, including private helpers and `lost()`
  (also simulation-facing, per VOICE-RESEARCH-001), stays identical**, and the auditor verifies this by diff. If C4 can't
  be done within `ask()`, stop and report.
- No change to brain, network weights, language generation, dossier contents, the `spore2-voice/1` contract, the
  prompt text, persons, lives, folk or any simulation state.
- Text-source stop rule as in F-A1.

## 5. Acceptance (DIR-D26 plus the above)

1. Opening, closing and re-opening the paused mind view leaves the **world fingerprint and RNG state identical**.
   Asking questions may change **only** the existing observational conversation memory (`Lives.spoken()` records for
   the followed individual); the permitted delta is exactly those records, and everything else stays identical.
2. At 400×850, after a **20-question** exchange, every control is reachable and the transcript is readable.
3. "How it knows" reachable on every answer.
4. An unsupported question gets the honest fallback and nearest-question buttons, never an unrelated answer. The test
   set includes "Who taught you to make a spear?"
5. Fully usable with **no** external endpoint configured. With an endpoint configured and failing, it falls back to the
   built-in voice with a one-line notice.
6. `speech.js` exports other than `ask` byte-identical. Model tier and reference results identical to base.
7. Zero page exceptions over 10 minutes at each viewport.

## 6. Verification and rollback

Codex executes (its own window). GPT-6.2 audits the diff and the function-identity boundary. Claude playtests the same
villager route as CL-A4. Rollback: revert the merge; the conversation reverts to the current panel.
