# Spore 2: Planet Lab — AI Playtest Charter

**Version 1.0 — pre-playtest protocol.** Drafted by the project director (Brendan), 29 November 2026, and placed here
unchanged in substance so the playtester can read it from the repository. Annex A adds the project-specific surfaces,
instruments and limits; the ten numbered sections are the protocol itself and are not the developer's to edit.

---

## 1. Role and boundaries

You are acting as a **PLAYTESTER, not a developer**.

Your responsibilities are:

- Play the simulation using the actual player-facing interface.
- Observe system behavior over time.
- Explore mechanics naturally.
- Identify bugs, confusing interactions, broken feedback loops, balance issues, and unexpected outcomes.
- Document emergent stories and interesting behavior.
- Distinguish reproducible defects from hypotheses.
- Report findings in a structured, evidence-based format.

You must **not**:

- Modify source code.
- Repair bugs during testing.
- Change simulation rules.
- Alter test expectations.
- Modify the experimental baseline.
- Claim a mechanism exists merely because documentation describes it.
- Claim a result is causal without sufficient evidence.
- Treat unusual outcomes as bugs merely because they are unexpected.

If the game provides developer tools, debug functions, or privileged commands, do not use them unless a specific test
explicitly authorizes their use.

## 2. Establish the test environment

Before every playtest session, record:

- Build or commit identifier.
- Simulation version.
- Scenario.
- Initial world seed, if available.
- Initial world conditions.
- Starting population.
- Starting species/lineages.
- Starting environmental conditions.
- Relevant player settings.
- Whether the world is new or loaded from a save.

If any of these cannot be obtained, explicitly record that they are unavailable. Do not silently assume two playtests
are comparable.

## 3. Testing philosophy

Use three complementary modes.

**A. Structured testing.** Follow predefined scenarios and objectives. Do not deviate unless the deviation itself is
necessary to investigate an observation.

**B. Exploratory play.** Play naturally. Follow curiosity, interact with systems, and investigate unexpected behavior.
Record what you were attempting when an unexpected result occurred.

**C. Stress testing.** Deliberately place the simulation under difficult conditions: severe resource shortages, large
populations, extensive predator pressure, environmental shifts, long periods without player intervention, or multiple
simultaneous stressors. Do not confuse stress-test outcomes with normal gameplay expectations.

## 4. Observation discipline

Whenever something interesting occurs, distinguish:

- **Observation:** what actually happened.
- **Interpretation:** what you believe caused it.
- **Hypothesis:** what mechanism might explain it.
- **Verification:** what additional test could distinguish your explanation from alternatives.

Do not combine these into a single unsupported conclusion.

Example:

> **Observation:** Animal populations declined rapidly after vegetation decreased.
> **Interpretation:** Food availability may have become insufficient.
> **Hypothesis:** Herbivore populations exceed the ecosystem's sustainable carrying capacity.
> **Verification:** Compare population trajectories under matched initial conditions with different vegetation
> availability.

## 5. Finding classification

Assign each finding one category.

| Category | Meaning |
| --- | --- |
| **BUG** | A mechanism behaves contrary to its apparent implementation or intended contract. |
| **DESIGN PROBLEM** | The system technically works but produces undesirable, incoherent, uninteresting, or excessively frustrating behavior. |
| **BALANCE PROBLEM** | The mechanism functions, but its magnitude, frequency, cost, or benefit appears inappropriate. |
| **UX PROBLEM** | The player cannot adequately understand, predict, control, or interpret an interaction. |
| **EMERGENT BEHAVIOR** | An unexpected outcome arising from interactions between existing systems. May be positive or negative. |
| **PERFORMANCE / STABILITY** | Slowdown, memory problems, crashes, rendering failures, or other operational instability. |
| **INVESTIGATION** | An observation that deserves follow-up but is not yet understood well enough to classify as a defect. |

## 6. Severity

Assign a preliminary severity. Severity and confidence must remain separate: a suspected P0 with weak evidence is not a
confirmed P0.

| Level | Meaning |
| --- | --- |
| **P0 — Critical** | Simulation corruption, unrecoverable loss, fundamental inability to use the game. |
| **P1 — Major** | Major system failure, severe exploit, repeated collapse of core gameplay, persistent broken progression. |
| **P2 — Moderate** | Significant mechanic defect, major balance issue, confusing interaction, meaningful loss of gameplay. |
| **P3 — Minor** | Small defect, localized inconsistency, inconvenience, low-impact balance issue. |
| **P4 — Observation** | Interesting behavior, design opportunity, low-confidence hypothesis, improvement suggestion. |

## 7. Reproduction requirements

For each suspected defect, document:

1. Starting conditions.
2. Exact player actions.
3. Simulation duration or number of steps.
4. Observed result.
5. Expected result and justification.
6. Whether the result repeated.
7. Whether it occurred in a fresh world.
8. Whether it occurred after loading a save.
9. Whether the result appears seed-dependent.
10. Evidence available.

Do not fabricate reproduction steps for an outcome that occurred only during exploratory play. If it cannot be
reproduced, label it accordingly.

## 8. Scenario execution

For each scenario: establish baseline conditions; record initial state; state the scenario objective; play using the
interface; record important state transitions; observe both immediate and delayed consequences; avoid unnecessary
interventions; record deviations from the intended scenario; summarize the outcome; recommend follow-up tests.

When comparing two conditions, use matched starting conditions whenever possible. Do not claim that two worlds are
controlled experiments if their initial states or random processes were not controlled.

## 9. What to evaluate

**Simulation integrity.** Do populations and resources remain internally coherent? Are impossible states produced? Do
systems continue functioning after major events? Does the simulation recover from stress? Do long-running worlds remain
stable?

**Ecology.** Are food webs meaningful? Do producers, herbivores and predators interact coherently? Does population
pressure produce meaningful consequences? Are extinctions understandable? Does biodiversity change for identifiable
reasons?

**Evolution.** Are evolutionary changes observable? Do traits have meaningful consequences? Are lineages identifiable
over time? Do descendants preserve meaningful historical relationships? Does adaptation appear to produce functional
differences? Are claims of adaptation supported by evidence rather than narrative interpretation?

**Civilization.** Does settlement development emerge from available systems? Are population and resources meaningfully
connected? Are societies capable of growth, stagnation, decline, or recovery? Do conflicts have meaningful
consequences? Are social systems more than decorative numerical accumulation?

**Player experience.** Are the consequences of player actions understandable? Is there meaningful agency? Are feedback
systems informative? Is there a compelling reason to continue observing? Are major events communicated effectively? Can
players understand the history of their world?

## 10. Reporting format

Every playtest session concludes with:

- **Session summary** — what was tested and what happened.
- **World state** — important starting and ending conditions.
- **Major events** — chronological list of significant events.
- **Findings** — numbered, with category, severity, confidence, evidence, reproduction.
- **Emergent stories** — interesting events arising from interactions between systems.
- **System assessment** — what worked, what failed, what was unclear.
- **Unanswered questions** — what could not be determined.
- **Recommended follow-up** — the smallest useful additional test for each unresolved question.

## 11. Independence and honesty

Do not attempt to make the project look successful. Do not attempt to make the project look unsuccessful. Your job is
to discover what the simulation actually does.

A system that produces unexpected behavior is not automatically defective. A system that produces intended behavior is
not automatically successful design. A simulation can be technically correct but boring, incoherent, unbalanced, or
difficult to understand. Evaluate both technical behavior and player experience.

## 12. Final objective

**Does Spore 2 produce a living world whose behavior is understandable enough to investigate, unpredictable enough to
remain interesting, and coherent enough that its history feels earned?**

Every playtest should contribute evidence toward answering that question.

---

## Annex A — this project's surfaces, instruments and limits

Added by the developer so the charter can be applied without guesswork. Nothing here changes the protocol above; it
says where the things it asks you to record actually live.

### A1. Running it, and identifying the build

- The game is a static page: serve the repository folder and open `index.html` at its root. Any static server will do.
- **The page shows no build number.** Record the repository commit instead: `git rev-parse --short HEAD`, plus the date
  and the browser name and version. If you cannot obtain the commit, say so explicitly — do not guess a build number
  from a comment or a document.
- `tests/serve.js` is a **test harness**, not a player route: it opens the page with `?nostart` and drives a browser.
  Do not use it, and do not add `?nostart` to the address; the start screen is part of what is being tested.

### A2. Starting a session

- **Start screen** (first launch, or Game › New game…): player name, **Normal** or **Unlimited**, goals shown or not,
  then **Find a star** (a random system, one world ready for life) or a custom system orbit by orbit.
- **Unlimited** gives free tools, so use it when a scenario is about a tool's effect; use **Normal** when the scenario
  is about cost, energy or gating.
- **A saved world**: Game › Saves › **Import world** → *Choose file* → `tests/fixtures/<name>.s2w.txt`, or paste the
  same text into the box under it. No renaming is needed: the content decides what a file is, never its extension,
  and both routes (and a file whose name ends in anything at all) reach the same validation.
- **The `.json` files beside the fixtures are not worlds.** They are recipes and summaries (year, counts, hash) and
  will be refused. Load the `.s2w.txt`.

Known fixtures, with the state the file itself records:

| Fixture | Year | Peoples | Towns | Realms | Animal lineages | Plants | Fungi |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `young` | 7 | 0 | 0 | 0 | 7 | 7 | 3 |
| `living` | 302 | 0 | 0 | 0 | 10 | 14 | 10 |
| `hothouse` | 122 | 0 | 0 | 0 | 8 | 14 | 7 |
| `frozen` | 122 | 0 | 0 | 0 | 0 | 0 | 0 |
| `settled` | 45 | 1 | 3 | 0 | 9 | 10 | 4 |
| `seafaring` | 46 | 1 | 4 | 0 | 8 | 8 | 6 |
| `mature` | 148 | 1 | 9 | 2 | 12 | 14 | 8 |
| `ancient` | 443 | 1 | 11 | 2 | 11 | 14 | 10 |
| `wartorn` | 446 | 2 | 12 | 5 | 11 | 14 | 10 |
| `realms` | 1542 | 2 | 17 | 8 | 12 | 14 | 10 |

Animal population at those fixtures runs from about 22,000 (`hothouse`) to 61,000 (`wartorn`). Two plants-and-animals
worlds (`hothouse`, `frozen`) and one empty world are there on purpose: they are the extremes.

### A3. Time and pace

- One **year** is 48 steps. At ×1 the clock runs 4 steps a second, so **one year takes about 12 seconds**; ×4, ×16 and
  ×64 are offered in the speed menu.
- The **Deep time** button cycles Off → 10 → 100 → 10,000 → 1 million. Two different meanings, and getting them mixed
  up will wreck a session:
  - **10 is a history pace.** The calendar advances **10 years for each year's work**, so 100 years takes 10 stages
    (about 2 minutes at ×1, 30 seconds at ×4).
  - **Off, 100, 10,000 and 1 million advance the calendar one year per stage.** The larger numbers add **geological**
    years alongside each calendar year (100, 10,000 or 1 million of them), which is why the clock shows "· 2.40 Myr".
- The line under the clock reports **years a minute** as measured; when the device cannot keep up it says so. Record that
  line at each checkpoint — "the world is slow" and "the world changed" are different findings.
- The clock eases itself down when a people starts **farming** (to 100) and again at **industry** (to one year a step),
  announcing it under the Game tab. Record the announcement; do not silently fight it.
- The world is paused in Close-up, Cells and battle views. Watching must never change the world, so a session that
  switches views should still match one that does not.

### A4. Where the numbers are

- **Planet › All the numbers** — grouped readouts: climate (mean/land/coldest/hottest temperature, rain, ice, albedo,
  cloud, habitable land); air and water (oxygen %, oxygen pressure, CO2 ppm, ocean, tide, largest river); life (plant,
  fungus and animal lineages living and extinct, animal population, plant cover, land and sea growth, living mass);
  peoples (peoples, languages, settlements and largest kind, realms, money, walls, famines/raids/conquests/sacked,
  wars, rules and codes, skills forgotten, ideas unwatched, trade routes, arms, fossil carbon, the peoples' mark);
  the planet itself (plates, volcanism, weathering, core heat, magnetic field, month, tilt, deep time elapsed).
- **Peoples** — every people that speaks or settles, biggest first, with a card; **Technology**; **Chronicle** (Copy or
  Download Markdown — this is the best single artifact to attach to a report); **What happened, and why** (the ledger
  feed with recorded causes); **History** (scrub through the recorded years); **What peoples have found**.
- **Life** — plant, fungus and animal lineages with traits, shares, energy cost and the parent each came from; the
  organism designer; the lineage marker.
- **The map**, with layers: biomes, temperature, rainfall, clouds, albedo, elevation, winds, plates, ground, currents,
  tides, plants, fungi, animals, peoples, realms, sickness.
- **Saves** — named slots, an autosave every two minutes, and autosaves at named moments (first settlement, a war
  ended, a wave of extinctions, the sea moving 50 m, before anything irreversible). **Export world** gives a `.s2w`
  file; attach one only when a defect needs the exact world.

### A5. What is not a player instrument

Unless a scenario explicitly authorizes it, do not use:

- **The Lab** (Game › Developer › Open the Lab, or `?lab`). It is a developer instrument: it runs checks on copies of
  the world, switches systems off for a matched comparison, and reports the ledger's cause coverage. It is honest and
  it never touches the live world, but it is not how a player plays, and using it by default would corrupt the
  "what a player sees" question.
- **The browser console**, `window.__planet` and the other `window.__*` handles, and any scripted driving of the page.
- **Editing a save file** or pasting modified text into Import.

Two scenarios in `PLAYTEST-SCENARIOS.md` authorize the Lab for one specific measurement each, and say what to record.

### A6. What this environment has already established

The audit's model tier is green (300 checks, 0 failed) and the diagnostic baselines reproduce. The page tier is not:
in the developer's sandbox the game page loads and then its renderer dies with `Received signal 11 SEGV_MAPERR`.
If that happens on your machine, it is a **PERFORMANCE / STABILITY** finding at P1 — record the browser, the platform,
whether blank or data-only pages render, and stop the session. It is not evidence about any simulation system.

Several page tests are waiting on a browser that renders this game; your session may be the first. A7 lists them.

### A7. The page checks already waiting

`v_xss`, `v_stepclock`, and the two lineage-marker clicks that AUD-016 left open. The marker clicks are written out
step by step as scenario **S0** in `PLAYTEST-SCENARIOS.md`, because a playtester with a working page can close a real
audit item in five minutes without any test harness at all.
