# Claude evaluation protocol

**Purpose:** give Claude a repeatable way to compare worlds, creatures, landscapes and interfaces without
being told which answer is expected.

**Status:** protocol only. Claude remains an independent playtester under `PLAYTEST-CHARTER.md`; this document
does not grant code, gate, acceptance or direction authority. No production change is authorized.

---

## 1. What is being evaluated

Two related but separate questions:

1. **Experience:** playing the current build, what does the world communicate, where is it confusing, and
   what would make it more worth exploring?
2. **Candidates:** shown matched alternatives (art directions, creature representations, interface patterns),
   which reads better and why?

Do not merge the two into one score. A candidate can look better in a still and be worse to play.

---

## 2. Session setup

- Use a pinned build SHA and record it.
- Same planet/seed/year, mode, goals setting, viewport and device for every comparison.
- Desktop 1400×850 and phone 400×850 where possible; record actual viewport.
- Audio off for the first pass; note if audio is later included.
- Fresh save for the first-session task; a prepared save for the return task.
- No developer explanation of features before the session. The facilitator may confirm controls only when
  the participant is stuck, and records that help.
- 40–60 minutes for the experience session; 20–30 minutes for a candidate comparison.
- Think-aloud optional. Do not correct the participant's interpretation during the task.
- Stop if the participant is tired, frustrated or unable to continue; record the stop, do not push through.

### 2.1 Protocol dependencies

- A build that can be pinned and run on the chosen device/viewport.
- A prepared save for the return task, and a fresh save for the first-session task.
- A facilitator who follows the script and records interventions.
- Consent for any audio/video capture and a data-handling rule for the notes.
- A way to present matched candidates without revealing the team's preference.

### 2.2 Source basis

- `PLAYTEST-CHARTER.md` for the existing playtest authority and reporting rules.
- The pinned build's own UI, evidence and runtime notes; do not rely on this package's summary alone.
- [PLAYER-EXPERIENCE-REGISTER.md](PLAYER-EXPERIENCE-REGISTER.md) for the activities and known limitations.
- [ARTISTIC-DIRECTION-CANDIDATES.md](ARTISTIC-DIRECTION-CANDIDATES.md) and
  [VISUAL-COMPARISON-LAB-PROPOSAL.md](VISUAL-COMPARISON-LAB-PROPOSAL.md) for the candidate/comparison material.

---

## 3. Experience session

### 3.1 Opening (no task)

> Open the game and spend a few minutes doing whatever you like. Then describe what you think this world is,
> what you can do, and what you would do next.

Record:

- first action;
- what they notice first;
- what they try that does not work;
- what they ask the facilitator;
- whether they find pause, inspect, close-up/cells, layers and save.

### 3.2 Task set

Ask one task at a time. Do not prescribe the exact clicks unless the task is about discoverability.

| # | Task | What to observe |
|---|---|---|
| T1 | Start a world and find something alive. | Can they begin without help? Do they recognize life vs terrain? |
| T2 | Choose one organism and explain what it is, what it needs, and how it is related to something else. | Do they read the card? Is the language understandable? Do they find lineage/fate? |
| T3 | Move from orbit to the surface, then return to the same place. | Is scale continuous? Do they know where they are? Can they get back? |
| T4 | Compare two places or habitats and describe the difference. | Do they use layers/lenses? Is the difference visible or only textual? |
| T5 | Advance time until something changes, then explain why it changed. | Do they find deep time? Is the change visible? Is the cause legible? |
| T6 | Save, leave, and return; find the thing you were following. | Is there a return thread? Do they remember? Does the UI help? |
| T7 | Visit a settlement and find one piece of its history. | Is the town legible? Is history linked to place? |
| T8 | Make a small intervention. Predict what will happen, do it, then find out what happened. | Is cost/target/uncertainty clear? Is there a receipt? |

### 3.3 After each task

Ask, in this order:

1. "How easy or hard was that?" (1 = very hard, 7 = very easy)
2. "How confident are you that you understood what happened?" (1–7)
3. "What did you expect? What actually happened?"
4. "What, if anything, surprised you?"
5. "Where did you hesitate or get stuck?"

Do not ask "Did you like it?" immediately after a difficulty question; separate usability from preference.

### 3.4 Open questions (end of session)

Ask neutrally, and accept "none" or "I don't know":

- Describe a moment, if any, when the world felt alive to you. What produced it?
- Which organisms could you tell apart, and by what cues? Which could you not tell apart?
- Where, if anywhere, did the appearance of a creature, plant or landscape disagree with what the game said
  about its biology?
- Did moving between scales feel like the same place? What broke the continuity, if anything?
- Did the interface invite you to explore, or did it hold you back? What specifically?
- What did you do without being told? Where did you stop, and why?
- Which parts felt like a technical demonstration rather than a world? What made them feel that way?
- Which visual improvement would most increase your sense of immersion? Why that one?
- Which feature or visual effect contributes least to your enjoyment? Would you remove it?
- What would you keep exactly as it is?
- If you could change one thing before the next session, what would it be?

Avoid "Don't you think…", "Most players…", "The problem is…" and any mention of the candidate the team
prefers.

---

## 4. Candidate comparison

Use this for the three art directions or the creature representations. The lab supplies matched captures and,
where possible, a live orbit/pose control.

### 4.1 Presentation

- Same fixture, camera, light, background, phase and viewport.
- Randomise the order (A/B/C) per participant; do not label the intended winner.
- Show the candidates without names first; reveal names only after the first judgement.
- Include the current build as a control, clearly identified as "current" after judging, not before.
- Do not show cost or implementation difficulty until the visual judgement is recorded; then show it and ask
  whether the tradeoff changes their view.

### 4.2 Questions

For each candidate, ask:

- What do you think this is? (recognition, unprompted)
- What, if anything, looks alive about it? What looks assembled or artificial?
- Does the body/plant/landscape look like it belongs together? Why?
- Which details do you trust as biological, and which look decorative?
- Where does your eye go first? Is that the right place?
- Would this hold up if you walked around it? What would you expect to break?

Then compare:

- Which reads more as a living organism/world? Why?
- Which is more coherent as a single visual language? Why?
- Which would you choose for a full game, if the cost were equal? Why?
- Now that you know the relative cost, does your choice change? Why or why not?
- What is the strongest feature of each? What is the weakest?
- Is there a hybrid you would prefer? Describe it, not just "combine the best".

Do not ask "Which one is best?" without asking for reasons; a preference without a reason is not actionable.

### 4.3 Scale and motion

If the comparison includes a live build:

- Orbit slowly around the subject; watch the joints, feet and silhouette.
- Walk or fly a short path; observe contact, gait and LOD changes.
- Move from near to far; note when the representation changes and whether it pops.
- Pause and inspect; does the still hold up?

Ask:

- At what distance did the representation stop working? What changed?
- Did the motion make the form more or less believable?
- Did the feet/fins/wings/roots meet the world? Where not?

---

## 5. Facilitator rules

- Do not explain a feature before the participant tries to find it.
- Do not say "that's a bug" or "that's intentional" during the task; record the observation and clarify after.
- Do not finish the participant's sentence or supply the intended word.
- If they ask "what should I do?", answer "whatever you would do next" unless they are unable to proceed.
- Record exact quotes for confusion and delight; paraphrase is weaker evidence.
- Note the difference between a defect (something broken), a usability problem (hard to discover/understand)
  and a taste judgement (I prefer this).
- Do not collect personal data beyond what the participant volunteers for the report.
- Stop and ask for consent before recording audio/video.

---

## 6. Evidence and reporting

For each session, record:

- build SHA, branch, fixture/seed/year, mode, goals, viewport, device, browser, renderer, input method;
- session duration and tasks completed/stopped;
- screenshots or clips for each task (with timestamps);
- questionnaire responses and exact quotes;
- observed defects with reproduction steps;
- what the facilitator clarified and when;
- limitations (fatigue, prior knowledge, environment, missing feature).

Report structure:

1. **What was tested** (build, fixtures, viewports, duration).
2. **What happened** (task-by-task observations).
3. **What helped or hindered** (specific UI/visual moments).
4. **What was confusing or broken** (defect/usability separated).
5. **What the participant preferred and why** (taste separated).
6. **Candidate comparison** (per-candidate strengths/weaknesses, order, cost reaction).
7. **What remains unknown**.
8. **Recommendations** (optional, clearly the tester's view, not acceptance).

Do not report a single "immersion score" as if it were a validated metric. If a scale is used, report the
question, anchors and sample size.

---

## 7. Analysis

- Keep failed, confusing and abandoned sessions; they are the most useful evidence.
- Group observations by theme (orientation, scale continuity, visual legibility, information, performance,
  trust).
- Separate:
  - **defect** — broken behaviour;
  - **usability** — discoverability/understanding;
  - **visual quality** — readability/coherence;
  - **taste** — preference without a functional claim.
- A repeated confusion across participants is stronger than one strong opinion.
- Do not treat a small panel as statistically representative; report it as diagnostic.
- Do not attribute a change in experience to a visual change if other variables (camera, fixture, performance)
  also changed.

---

## 8. Questions the protocol must not answer for Claude

Do not tell Claude:

- which art direction the team prefers;
- which creature representation is expected to win;
- that a technical demo "should" feel less enjoyable;
- that a low-poly or high-poly style is inherently better;
- that a particular interface pattern is the approved one.

The purpose is to surface Claude's observations, not to confirm a predetermined conclusion.

---

## 9. Deliverables

A Claude report should contain:

- a short session log with build/fixture/viewport;
- task observations and exact quotes;
- a candidate comparison with reasons;
- a list of visual/UX problems ranked by impact on the player;
- what was not tested;
- optional recommendations, explicitly labelled as opinion.

Acceptance, priority and implementation remain with the Director.

---

## 10. Unresolved questions

1. Will Claude see the current build and the candidates in the same session, or separate sessions? Order
   effects matter.
2. Which device/viewport is primary for the induction? Desktop and phone may produce different judgements.
3. Is a facilitator present? If so, the facilitator script and interventions must be recorded.
4. How many candidates can be compared before fatigue? Three directions plus the current build may be the
   limit.
5. Should Claude see cost before or after the visual judgement? This protocol recommends after, to separate
   taste from tradeoff.
6. What constitutes enough evidence for the Director to act? This protocol does not set that threshold.
