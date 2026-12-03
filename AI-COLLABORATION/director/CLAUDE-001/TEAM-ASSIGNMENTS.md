# CLAUDE-001 — Team assignments: Campaign Phase A

**Campaign:** FRONTDOOR (Phase A of `PRIORITIZED-ROADMAP.md`).
**Supersedes:** nothing. The Wave 0 directives (DIR-W0-F1, DIR-W0-C1, DIR-W0-G1) are recorded in `DECISION-REGISTER.md`.
C1 and G1 are complete. F1 is narrowed below.
**Authority:** these are director assignments under DIRECTOR-001. They authorize work on **isolated branches only**.
No merge, simulation-rule change, save-schema change, reference recut, threshold change or acceptance is authorized.
GPT-6.2's independence is unaffected. Its item is a request.

There are no overlapping implementation responsibilities: **Freebuff implements, Codex executes and verifies, GPT-6.2
audits and researches, Claude specifies and playtests.**

---

## Host schedule (explicit ownership and release)

| Window | Holder | Work | Starts when | Ends with |
|---|---|---|---|---|
| **H-A1** | Codex | GPU-QUAL-001 on canonical and M5 | Now (H1 is free since Codex's `6d99d39` release) | Codex release note |
| **H-A2** | Freebuff | FRONTDOOR-001 before/after captures and self-test | Codex H-A1 release **and** candidate code complete | Freebuff release note |
| **H-A3** | Codex | FRONTDOOR-001 independent execution | Freebuff H-A2 release | Codex release note |

Freebuff codes FRONTDOOR-001 **without** the shared host during H-A1. Claude never needs the shared host, because its
sessions run in an isolated cloud container. GPT-6.2 needs no host. A release note names the window, the commits run,
the verdicts, and confirmation that every browser, capture and test process has exited.

---

## Freebuff — Lead Developer

### F-A1 · FRONTDOOR-001 integration candidate

| Field | Content |
|---|---|
| **Objective** | One integration candidate that makes the first hour truthful and navigable without changing world behaviour. |
| **Starting commit** | `main` `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Branch `integration/frontdoor-001`. First commit: merge `visual-005-living-atlas-interface` `810af9c3d999968911fcbd886d040f8771bbeb72` (a descendant of canonical). |
| **Scope** | (1) Atlas as-is. (2) **CL-001** welcome card rewritten to match the actual controls, with one next action, and consistent with the Next hint. (3) **CL-002** visible view switcher (Map/Globe/Close-up/System/Cells) beside zoom; labels on every rail tool (tooltip on desktop, long-press on touch). (4) **CL-003** Close-up opens with its local scene playing, or shows an unmistakable paused state with a Play prompt. The planet clock stays paused either way. (5) **CL-007** one clock grammar: any duration shown in calendar years during deep time also shows geological time. (6) **CL-008** a recent-events tray on the map that reads the existing ledger and keeps "Why?" reachable. (7) **CL-009a** Evolve/Devolve controls keep fixed positions across components. (8) **CL-012** "within reach" shown only when prerequisites are known; body-capable but locked shows "needs X". (9) **CL-014** template grammar. (10) **CL-016** Next card fits; no overlaps at 1400×850 or 400×850. (11) **CL-018** destructive actions visually separated and confirmed. (12) **CL-006 doc**: correct PLAYTEST-CHARTER **Annex A** (the developer annex, never §1–12) to name the paste route for `S2W:` fixtures. (13) **DIR-D08**: Import › Choose file also accepts the `S2W:` text form (same validation, no schema change). (14) **CL-004** (Codex-confirmed `7994a98`): in World view the 3D button engages the globe or states why not; toasts never cover controls. Loader/UI feedback only, no renderer change. (15) **PH-01** frame the land on first entry and after deep time (centre on the largest landmass, or start phones on the globe). (16) **PH-03** on phone, collapse chrome during play; tile card as a dismissible bottom sheet. (17) **PH-04** fixed-width speed controls. (18) **PH-05** custom-system editor shown only when chosen. (19) **PH-07** °F default when the browser locale is US (toggle unchanged). See `CL-A1-PHONE-BASELINE.md`. |
| **Copy** | Exact wording and two source notes (existing `#views` switcher; `sim.js` log strings are untouchable, so grammar goes in the display formatter) are in [FRONTDOOR-001-COPY-DECK.md](FRONTDOOR-001-COPY-DECK.md). Codex verifies against it. |
| **Exclusions** | Any simulation rule, RNG use, save field or schema; reference hashes; thresholds; CL-009b (limb chain, an owner decision); CL-010/011/013 (with GPT); M2–M5 code; 3D renderer; continuous zoom; new art. |
| **Stop rule** | If any text change (CL-014, CL-007) alters a saved field, a fingerprint or a reference-test result, **stop, revert that item, and report it.** That's evidence the text is authoritative data, and it becomes an owner decision. |
| **Dependencies** | None to start coding. H-A2 for captures. |
| **Deliverables** | Branch + SHA; per-item before/after captures at 1400×850 and 400×850; model-tier output on the candidate **and** on `5011a3c` with the same command; fixture round trip through the UI (`living`, `settled`, `mature`); `FRONTDOOR-001-IMPLEMENTED.md` listing every changed file and item. |
| **Player-visible benefit** | A new player can start, understand, find every view, watch Close-up live, follow events at speed, and read units correctly. |
| **Acceptance criteria** | All 19 items demonstrably present at both viewports. Model tier identical to base. Reference-hash results identical to base, BASELINE-001 mismatch reproduced exactly. No save-schema diff. Zero page exceptions in a 10-minute session at each viewport. Atlas's own verified behaviours still hold. Item 13: text, gzip and pasted inputs reach the same authoritative validation path; file extension never decides validity; both forms of one world give the same fingerprint (VIS review G-A3). |
| **Independent verification** | Codex C-A3 executes. GPT-6.2 audits the diff for invariance. Claude playtests unprompted. Owner phone check. |
| **Rollback** | Candidate is isolated; `main` untouched. If merged and later failed, revert the merge commit. No schema change, so saves stay compatible both ways. |

### F-A2 · BRANCH-MAP-001 (narrowed from DIR-W0-F1)

INTEGRATION-COMPATIBILITY-001 `52b6fdf` already maps the visual, terrain, fauna, PERF and persistence pins. Deliver only
the **coverage delta**: every `git ls-remote --heads origin` entry not in IC-001's inventory, with the same fields and an
**archive-candidate** column. Delete and rename nothing. Lower priority than F-A1. Documentation only, no host.
Acceptance: union of IC-001 and the delta equals the live head list, dated.

---

## Codex — Independent Engineering Verification and Performance

### C-A1 · GPU-QUAL-001 (window H-A1)

| Field | Content |
|---|---|
| **Objective** | Classify Claude's three software-GL investigations on real hardware. |
| **Starting commits** | Canonical `5011a3c`. M5 `13f407ca6f6ebe1e5cec0d5fe1871afd8dea84d2` for CL-017 comparison only. |
| **Scope** | **CL-004**: 3D button in World view, paused and playing; record whether `using3d` engages, any message, any console warning. **CL-005**: tap-to-follow in Close-up with **real pointer events** (not automated element clicks), paused and playing. **CL-017**: canonical vs M5 globe at the same tile, layer and time. All at 1400×850 and 400×850 (touch emulation), and on a phone-class device if available. |
| **Exclusions** | No code change. No fix. No PERF timing claims. |
| **Deliverables** | Release note with environment (GPU, driver, browser, DPR), per-item verdict **Reproduced / Not reproduced / Environment-only**, screenshots, console logs. |
| **Player-visible benefit** | Decides whether three player-facing issues are real before anyone spends implementation time on them. |
| **Acceptance criteria** | Each item has a verdict with evidence at both viewports. Pointer mode named. |
| **Independent verification** | Claude reviews against its original observation. Disagreements are recorded, not discarded. |
| **Rollback** | N/A (read-only). |

### C-A3 · FRONTDOOR-001 verification (window H-A3)

Execute on Freebuff's candidate SHA. Run the model tier and reference suite on candidate and base with the same
command and compare. Do fixture round trips through the UI with real pointer events (the save adapter's automated
load click is not enough, per ACCEPTANCE-STATE-001). Check every F-A1 item at both viewports, check zero page
exceptions over 10 minutes per viewport, and re-check Atlas's verified behaviours. Record the post-load continuation
mode explicitly (real-time Play vs `__runSteps`, per ACCEPTANCE-STATE-001 §3). Release note with verdicts.
**Codex does not fix anything it finds.** Findings go back to Freebuff.

---

## GPT-6.2 — Independent Auditor and Architectural Researcher (requests)

### G-A1 · SIM-INVESTIGATION-001

Read-only source research at `5011a3c`. For each item: what the code does, file and line, whether it reads as an
intended rule, and the smallest experiment that would settle it. **No tuning proposals are binding.**
- **CL-010**: is there a hard animal-lineage cap (12)? Where? What happens at the cap?
- **CL-011**: why does `mature` show eight skills learned in year 41 at 80%? Fixture recipe or emergence?
- **CL-013**: settlement and population growth on `mature`, years 148–176. Are "3,780" (people panel at load) and
  "34,915" the same measure?
- **CL-009b**: the designer's Feet → Hooves → Hands ordering against the owner's recorded intent (siblings from legs).

Deliverable: `SIM-INVESTIGATION-001.md`, relayed per the README rules.

### G-A2 · FRONTDOOR-001 invariance audit

When Freebuff publishes the candidate: audit the diff for any change to simulation, RNG consumption, saved fields or
reference expectations. Name the verification mode. Independent of Codex's execution.

### G-A3 · Review of director decisions

The D-VIS-01/02 text is now in `DECISION-REGISTER.md` on this branch. Review it, and any other DIR-D decision, by the
criteria in ACCEPTANCE-STATE-001's Director disposition. Disagreements are recorded additively.

---

## Claude — Development Director

| Item | Content |
|---|---|
| **CL-A1 Phone playtest of canonical** | 400×850 touch-emulated session on `5011a3c` before FRONTDOOR captures, so there's a phone baseline. Own container, no shared host. |
| **CL-A2 FRONTDOOR exit test** | Unprompted first-10-minute session on the candidate at both viewports. Report against the exit test in DEVELOPMENT-DIRECTION §9. |
| **CL-A3 Specs for Phases B–C** | LIVING-GLOBE-001 integration spec (with IC-001's worker/cache contract list) and ONE-CAMERA-001 spec, for owner approval before Phase A closes. |
| **CL-A4 Owner relay** | Present FRONTDOOR evidence to the owner for a merge decision. Claude doesn't merge. |

---

### C-A2 · FRONTDOOR verification kit and base-pin record (added 2026-12-03 10:40 CST)

| Field | Content |
|---|---|
| **Objective** | Make C-A3 a comparison, not an investigation: record the base pin's results now and prepare the per-item checks. |
| **Starting commit** | `main` `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Evidence on `codex/codex-007-qualification` (or a new `codex/frontdoor-verify` branch). |
| **Scope** | (1) **Base-pin record:** model tier and reference suite on `5011a3c` with the exact commands C-A3 will reuse; archive full output, assertion inventory and BASELINE-001 values as observed. (2) **Verification kit:** a written check procedure (and any harness scripts **outside** game files) for F-A1 items 1–19 at 1400×850 and 400×850, using real pointer and touch events, stating pass/fail evidence per item. (3) **Dry-run the kit on `5011a3c`** to record each item's *before* state, which is expected to fail for most items. (4) **Real-time continuation:** load `living`, `settled`, `mature` through the UI, press Play (no `__runSteps`), run 2 in-game years, record page exceptions and fixture identity. This answers ACCEPTANCE-STATE-001 §3's caveat. |
| **Exclusions** | No game-code change, no fix, no PERF timing claims, no edits to `tests/` expectations. `tests/serve.js` stays Codex-owned and unchanged in behaviour. |
| **Host** | **H-A1b:** Codex may take the shared host now for (1), (3) and (4). **Freebuff's H-A2 has priority**: when Freebuff declares code-complete, Codex finishes its current run, releases within 15 minutes, and resumes later. |
| **Deliverables** | Release note with base-pin outputs, the kit, the dry-run before-state table and the continuation results. |
| **Player-visible benefit** | Faster, fairer FRONTDOOR verification, plus closure of a save-qualification gap players depend on. |
| **Acceptance criteria** | Base-pin commands reproducible by GPT-6.2 from the note. Every item 1–19 has a check with explicit pass evidence. Continuation run records mode = real-time Play. |
| **Independent verification** | GPT-6.2 reviews the kit for coverage of the 19 items before C-A3 runs. |
| **Rollback** | N/A (evidence only). |

---

### G-A4 · TECH-AND-GROWTH-PACE-001 (request, added 2026-12-03 10:50 CST)

Read-only source research at `5011a3c`, like G-A1. Evidence: `CL-A5-LATE-CIVILIZATION.md`.
- **LG-01:** how do ideas become skills (thresholds, rates, gating)? Why are `wartorn` peoples still at the fixture's
  nine skills after about 430 years, with writing's 30th idea unconverted? Intended pace, or a block (prerequisite,
  population, writing gate, fixture state)?
- **LG-02 / CL-013:** what drives founding rate (12 → 42 settlements in 27 years on `wartorn`; 9 → 33 on `mature`)?
  Is there a saturation or carrying-capacity term?
- **LG-05:** do settlement-tier thresholds re-evaluate on load, producing a burst of "grew into a town"?
- For each: file and line, intended-or-not reading, the smallest discriminating experiment. **No binding tuning
  proposals.** Deliverable `TECH-AND-GROWTH-PACE-001.md`, relayed per README rules. No host needed. G-A2 keeps priority
  when the FRONTDOOR candidate arrives.

---

### C-A5 · SIM-EXP-001 (added 2026-12-03 11:00 CST; replaces C-X1/C-X2)

| Field | Content |
|---|---|
| **Objective** | Turn three read-only investigations into measured facts before any simulation decision. |
| **Starting commit** | `main` `5011a3c`; fixtures as committed (hashes untouched). |
| **Scope** | Execute, unchanged code, in scratch state: SIM-INVESTIGATION-001's CL-010 cases (11→12; 12 + eligible victim; 12 + no victim; gain vs neutral; `designAnimalAt` 12→13?; `splitPeoples` count and conservation), and TECH-AND-GROWTH-PACE-001's **TECH-T1** (does `teach()` lose progress?), **GROW-T1**, **GROW-T2** (does founding deduct from the donor?), **LOAD-T1**. Positive and negative controls for each, as the reports specify. |
| **Exclusions** | No code change, no fix, no fixture regeneration, no reference edits, no tuning proposals. |
| **Host** | Model-level parts are host-free. LOAD-T1's UI part needs a window, scheduled after H-A3. |
| **Deliverables** | One release note: per experiment, the verdict (Confirmed / Refuted / Inconclusive), commands, outputs, controls. |
| **Acceptance** | Each experiment's verdict is reproducible by GPT-6.2 from the note. |
| **Order** | After C-A2. **C-A3 (FRONTDOOR verification) always has priority.** |

### G-A5 · REF-POLICY-001 draft (request)

Draft a policy for how reference expectations may be updated, with provenance, **after** an authorized simulation-rule
change. It must stay separate from BASELINE-001's unexplained mismatch, which remains no-recut. Include: who
authorizes, the evidence required (matched before/after, causal attribution to the authorized change only), how old
expectations are preserved, and how BASELINE-001's open state is carried forward unchanged. G-A2 keeps priority.

---

### G-A6 · VOICE-RESEARCH-001 (request, added 2026-12-03 11:30 CST)

Read-only research at `5011a3c` to prepare THE-VOICE-002 (Phase E) and audit CONVERSE-001's boundary in advance.
1. **Inventory the dossier** (`speech.js:dossier`, contract `spore2-voice/1`): every field, its source, whether it's
   authoritative state or derived, and anything that could leak another individual's private state (cross-individual
   leakage).
2. **Map the built-in voice**: `questions`, `reply`, `replyDyn`, `ask`. Which questions are grounded in which fields,
   and where `ask()` matching can return an unrelated answer (for example, the `who` rule).
3. **Confirm the simulation boundary**: which `speech.js` exports the simulation calls, so CONVERSE-001's
   "only `ask()` changes" fence is correct and complete.
4. **Draft the THE-VOICE-002 test battery** from your own five families (identity, knowledge boundaries,
   contradictory questions, cross-individual leakage, external-service failure), as concrete cases against the
   existing contract and prompt.
Deliverable `VOICE-RESEARCH-001.md`, relayed per README rules. No host. **Priority: G-A2b > G-A5 > G-A6.**

---

### C-A6 · BASELINE-RESOLVE-001 (added 2026-12-03 11:50 CST; after C-A3)

Execution half of DIR-D53. Starting pins per REF-POLICY-001 §5 (`b11e7f9aab349564991d7b01232bc36bfcd81bee`,
`b63eb2eae130b9139f1f852a86da28d8110b1612`) and canonical `5011a3c`. Reproduce the historical committed diagnostic in
its original environment where possible (reported Node 24.22.1), record every input listed in DIR-D53, and diff
against the preserved `91170885` state trees to the earliest divergent field and year. **No recut, no fixture change,
no expectation edit.** Deliverable: release note with divergence report and raw state dumps. Verdict: Cause located /
Not located / Historical evidence unrecoverable.

### G-A7 · BASELINE-RESOLVE-001 analysis (request; after C-A6 evidence)

Attribute the first divergence and propose (not apply) a counterfactual test. If unrecoverable, draft the options for a
prospective oracle under a separate protected-policy record for the Director.

---

### G-A8 · ORIGINALITY-AUDIT-001 (request, added 2026-12-03 12:00 CST)

Context: the owner now targets **independent release** (OWN-REL-1). Read-only audit of `main` `5011a3c` and the project
documents:
1. **Planetary Life–derived expression:** names, terms, UI labels and layouts, artifact or power names and effects,
   stage structure, numeric rules or constants, and comments that state a feature copies Planetary Life
   (for example `cells.js` "as in Planetary Life"). For each: location, what it is, and **class**:
   *mechanic/idea* · *specific expression (text, names, art, layout)* · *uncertain*.
2. **"Spore" usage** anywhere player-facing or in package metadata (trademark exposure).
3. **Third-party material:** vendored code (`vendor/three`), fonts, any images, sounds or data, with licence and
   attribution status.
4. **Recommendations:** what to rename, redesign or attribute, ranked by exposure. **Not legal advice**; it's a map for
   counsel.
Deliverable `ORIGINALITY-AUDIT-001.md`, relayed per README rules. No host. Priority G-A2b > G-A8 > G-A6.

---

### G-A9 · POWERS-REVIEW-001 (request, added 2026-12-03 12:10 CST; DIR-D74)

Read-only, `5011a3c`. Build a comparison matrix of **our** player interventions (`powers.js`, `sim.js` artifacts and
energy, map tools, omens/dreams, town interventions such as Fallen star / Landslide / Good years) against **public**
Planetary Life material (store page, developer announcements). Per item: our name, cost, effect, presentation;
nearest public counterpart, if any; overlap class (*idea only* · *same mechanic* · *same name/presentation*);
recommendation (keep · rename · redesign presentation · redesign mechanic). Any value change is flagged for
REF-POLICY-001, never proposed as a quiet edit. Also note which interventions are **distinctively ours** (omens,
dreams, town-level events, the cause ledger), as candidates to feature. Yields to G-A2d (the 1a-9/1a-10 diff).

### G-A10 · CELL-SCIENCE-001 (request; after G-A9)

Research brief for our own cell stage (DESIGN-CELL-STAGE-001): the real biology of (1) phototrophy, osmotrophy and
phagotrophy, including mixotrophs and how lineages commit; (2) how real colonies become multicellular (Volvox,
choanoflagellates, slime moulds, snowflake yeast experiments): what actually sets a size or specialisation
threshold; (3) which early "parts" are defensible game abstractions (eyespot, flagellum, wall, chloroplast,
extrusomes, adhesion molecules). Goal: give our colony threshold and kingdom-commitment rule a **scientific
rationale of our own** (OR-05), with sources. No game-design decisions; that's the Director's job.
