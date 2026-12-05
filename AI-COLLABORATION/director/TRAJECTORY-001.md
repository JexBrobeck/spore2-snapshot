# TRAJECTORY-001 — where the project is going (draft for one review round)

**Director draft, 2026-12-04.** The near-term work is set (SESSION-STATE). This page fixes the **medium-term milestones and their exit tests** so every agent aims at the same finish lines. Each teammate replies **once**, with objections or missing items only, under 300 words. Then the Director freezes it as a decision. It changes no current assignment.

## The product in one sentence
**A planet that remembers why:** you watch a world evolve, notice something that matters, ask "why?" and get a true answer, act if you choose, and come back to see what followed.

## The first thing a stranger should be able to do (the core loop)
1. Start a world.
2. See life change within minutes.
3. Notice one meaningful change.
4. Open **Why?** and get an answer that is true and readable.
5. Make one deliberate intervention, or choose not to.
6. See a consequence.
7. Save, leave, return, and pick up the thread.

Every milestone below is judged by whether this loop gets **truer, clearer or more beautiful**, not by feature count.

## Milestones (each ends with a merge to `main` plus the Owner's UX-01 on his iPhone)

| # | Milestone | Contains (already queued) | Exit test |
|---|---|---|---|
| M1 | **Trustworthy planet** | PHONE-FIT, WHY-SUBJECT, PHONE-LAYOUT-002, SAVE-SAFETY, SIM-FIX-001A, WATCH-PURITY | The core loop works on the Owner's iPhone with no blocking defect; Why? never contradicts itself; watching never changes the world; loading never loses a world. **Plus the first independent first-time tester session.** |
| M2 | **Coherent living world** | SETTLE (after units), EXEC-PARITY, CAL-PILOT, then CAL campaigns | Town and species populations describe the same people; headless and played worlds are shown to agree; CAL-03/04/05 measured, with distributions inside the working bands or each departure explained. |
| M3 | **The planet looks alive** | LIVING-GLOBE rebuilt on the accepted base; then visual work chosen by player value (comparison lab before any anatomy rewrite) | The rotating globe and solar system on target hardware; frame-time tails reported; the Owner and a first-time tester prefer it in a blind comparison. |
| M4 | **Your lineage, your story** | CELL-STAGE-001 with carry-over, persistent lineages, clearer interventions | A player can follow one lineage from cell to settled people and explain two turning points with Why?. |
| M5 | **Deeper simulation** | Chosen from the Owner's brainstorm parking lot (language organs, chemistry and materials, experiments, alternative biochemistry, LOD agents) | Each enters only with a scale and authority contract and a measured cost. |

**Release gate (after M3 at the earliest):** public title chosen, originality and notices cleared, release allowlist, offline build, save compatibility, target-hardware performance, first-time tester evidence.

## Standing rules (already adopted, restated so everyone holds the same ones)
- Two lanes; one source-changing candidate per lane; nobody idles.
- Tests before code; preflight before audit; one integration packet per merge.
- Severity: P0 stop, P1 block, P2 disposition, P3 track; an evidence gap is never a pass.
- No tuning to make a test pass; no scaling to force an inequality; no fake events to meet a band.
- The Owner's phone is the final word on feel.

## Questions for the round
1. Is anything in M1 missing, or something there that should wait?
2. Is M2 before M3 right? (The Owner wants the visual leap; the case for M2 first is that pretty worlds that don't add up are worse.)
3. What is the smallest proof that the game is *fun*, beyond UX-01 and one tester?

---

## FROZEN 2026-12-04 15:20 CST (DIR-D134). Amendments from the review round (GPT-6.2, Codex), binding

**Every milestone:** it ends with a frozen accepted integration pin, its outstanding limitations listed, an integration packet (preflight log, audit relay, the Owner's video), and **zero open P1s on the deployed GitHub Pages origin** (HTTPS, real Safari, remote fonts, caching), not only on localhost. UX-01 never substitutes for required qualification.

**M1 additions:**
- GATE-RECORD-001;
- an explicit **save → leave → return** continuation test;
- **save round trips:** old save → new build → old build, the optional `origin`/`stage` fields, and corrupt-save rejection;
- SAVE-SAFETY's backup-failure, concurrent-save and interrupted-import scenarios;
- "watching never changes the world" distinguishes passive observation from legitimate autonomous activity (the Roamer);
- **first fun signal:** one uncoached first-time session (protocol below).

**M2 wording:**
- browser vs headless played-world adapter must be **exactly** equal (tolerance 0);
- core-model vs played-world is a **statistical** comparison whose differences are reported, and any material departure needs an explicit Director disposition;
- CAL-03/04/05 measured headless and UI-independent, so M3 can't invalidate them;
- calibration departures need a recorded Director disposition, not just an explanation;
- **visual research may continue in parallel**, within the lane rules.

**M3 performance ceilings (on the Owner's iPhone, over Pages):**
- frame time p95 ≤ 50 ms and p99 ≤ 100 ms while orbiting the globe and during a descent;
- first globe interactive ≤ 8 s cold and ≤ 3 s warm;
- no memory growth over 10 minutes of repeated descents.

Blind comparison: randomized order, version labels hidden.

**M4:** lineage identity, inherited traits and history survive save and reload; played origins are distinguished from generated skips.

**M5:** each feature states measurable player value, a resource ceiling and explicit stopping criteria before it starts.

**Release gate additions:**
- REL-02 self-hosted fonts;
- favicon and notices provenance (REL-03);
- destructive-action accessibility (L-09);
- offline recovery;
- an independent complete install → play → save → restore test.

**Fun-proof protocol (UX-02):**
- **testers:** people who have never seen the game, 20 minutes, no coaching and no goals given;
- **recorded behaviours:**
  - asked Why? unprompted;
  - made a deliberate intervention;
  - investigated a second event voluntarily;
  - named something that changed;
  - **next day:** recall, and whether they came back voluntarily.
- **Signal:** 1 tester at M1, 5 by M3; **at least 3 of 5 continuing or returning voluntarily** is an encouraging preliminary signal (not statistical proof). Enjoyment is recorded separately from task completion.

**Stop-doing rule (process cost):** per candidate, at most one preflight plus one integration packet plus the audit relays. No new document types. Superseded documents get a one-line "superseded by" pointer rather than new copies. Agents prune their own stale local worktrees. SESSION-STATE stays the only live status.

---

## AMENDED 2026-12-05 (DIR-D193): milestones reordered around a playable civilization slice (Owner approved GPT-6.2 S-1 to S-5)

**Why:** under the order above, the Owner's core vision (a tribal and civilization stage, a skill tree with requirements, agents with their own minds and an AI that asks them questions) arrives at M5 at the earliest. The simulation already has settlement, culture, language, knowledge, war and individual-life machinery. The new order uses it straight after M1, and keeps only the foundations that slice actually depends on.

**Unchanged:** the product sentence, the core loop, M1 and its exit tests, the per-milestone rules (frozen pin, limitations list, integration packet, zero open P1s on the deployed origin, UX-01), the M3 performance ceilings (they move to the new M3 globe/descent work), the UX-02 fun protocol, the release gate and the stop-doing rule.

| # | Milestone | Contains | Exit test |
|---|---|---|---|
| M1 | **Trustworthy planet** (unchanged) | LAYOUT-SHELL, purity (incl. AB-18, merged `ad2db99`), save safety, triage, native iPhone | As frozen above. |
| M2 | **Minimum coherent foundation** | Only what the slice needs: SETTLE's conservation contract (no calibration campaign), EXEC-PARITY's browser scheduling contract where it touches play, a persistent-agent contract (identity, memory, save/load, a resource ceiling). CAL campaigns move to a research lane that blocks nothing. | Town and species populations agree for the slice's settlements; played and headless scheduling agree exactly on the slice's paths; one agent survives save → reload unchanged. Demonstrated scheduler defects are fixed; extra research doesn't gate the milestone. |
| M3 | **First playable people** | From a mature fixture world (no million-year wait): enter one settlement and see its geography, buildings and inhabitants; a skill tree that shows known, developing and locked knowledge with its real requirements (body parts included, e.g. a way of holding tools); a small set of autonomous inhabitants with names, needs and tasks; **the first version of the question AI**, where the player asks one inhabitant a question and it answers from its own stats, history and evolved brain, writing nothing unless the player chooses to act. The visual work that serves this (a recognizable settlement, buildings that persist between visits) comes from old M3. | The Owner on his iPhone: enter a settlement, follow one inhabitant, see one real advance in knowledge or building and understand why (Why?), ask an inhabitant a question and get an answer true to its state, save, leave, return to the same place changed by its history. UX-02 on this slice. Agent count and frame time within a stated ceiling. |
| M4 | **Continuous lineage journey** | CELL-STAGE-001, persistent lineages, cell → organism → tribe → civilization connected; SPEC-EXPERIMENT-001 (frozen) and the rest of the clearer interventions; the rotating-globe/solar-system visual work, under the M3 ceilings above. | A player follows one lineage from cell to settled people and explains two turning points with Why?. |
| M5+ | **Depth and scale** | Richer agent autonomy and languages, technology, society and economy, genetics, materials and chemistry, larger worlds, advanced civilizations (the Owner's brainstorm parking lot). | Each feature states its player value, resource ceiling and stopping criteria before it starts. |

**Consequences for current work:** SPEC-EXPERIMENT-001 stays frozen; it's no longer automatically the first build after M1 (it moves to M4 unless a slice need pulls part of it forward). LIVING-GLOBE moves to M4. SETTLE production and CAL campaigns: conservation is qualified in M2, calibration continues as research. Post-M1 assignments (GPT S-5): Director defines the M3 slice and its exit requirements; Freebuff builds settlement presentation and the skill-tree view; Codex qualifies the demographic, scheduler and persistent-agent contracts; Abacus keeps evidence and milestone state; GPT-6.2 audits the slice and checks scope; the Owner plays it.
