# Playtest scenario matrix

Eleven sessions for an independent AI playtester, prepared 29 November 2026 against build 108 (`f82dae3` at the time of
writing). Read `PLAYTEST-CHARTER.md` first: it defines the role, the categories, the severities and the reporting format.
This file is the scenario library the charter's §8 refers to.

The point of the matrix is that Thursday is not spent deciding what to do. Each scenario below states the question, the
exact starting world, the pace, what to read at which checkpoint, what the systems should be doing to each other, the
signals that would make it a finding, and what evidence to keep. Where a prior audit has already measured something, it
says so, so that a known calibration result is not filed as a new discovery.

---

## 1. How to run a session

1. Pick one scenario. Do not merge two.
2. Record the environment first: commit (`git rev-parse --short HEAD`), date, browser and version, platform, and the
   game mode (Normal or Unlimited). The page shows no build number; the commit is the identifier.
3. Start the world named in the scenario, **pause**, write the starting state down, then run.
4. Take checkpoints **paused**, at the calendar years named. Pausing is what makes two runs comparable; a free-running
   world is not a matched world (audit decision D-006).
5. If the page itself fails — blank, crash, renderer death — record it as **PERFORMANCE / STABILITY** and stop the
   scenario. It is not evidence about a simulation system.
6. Write one report file per session: `PLAYTEST-YYYY-MM-DD-S<nn>.md`, using the finding card in §8. If you cannot write
   to the repository, return the same text in the chat and the developer will commit it.

**One scenario, one session, one file.** Findings do not go into `AUDIT-LEDGER.md`; the auditor opens those. Getting a
finding into the ledger is the developer's and auditor's job, not the playtester's.

---

## 2. Prior evidence: what is already measured, and must not be re-reported as new

| Already established | Where | What it means for a playtest |
| --- | --- | --- |
| Hunting at 1–8% a year is exact but has almost no ecological leverage over a decade; 99.8% of what towns take is predator cover, and no `overhunt` event fires | AUD-007, `9bce139` sweep | "Hunting changes nothing" is **known**. What is open is whether the player can see the loop, and whether the `overhunt` wording mislabels prey (already recorded as wording to correct) |
| Environmental selection on brains is positive but small, does not accumulate, and adaptation is **not** established; most accepted variants gain on their own two-day objective and about nothing on unseen days | AUD-009, AUD-013, `/tests/cal/select.js` | "Evolution is mostly noise" is **not a finding**. File only what you can distinguish: trait consequences, lineage identity, whether the UI claims more than the measurement |
| The model suite is green (300 checks, 0 failed); the knockout tier is 30 of 46, with sixteen expected links the model does not show | AUD-010, AUD-014, `DEV-006` §2 | A dead-looking mechanic may be one of the sixteen. Cite it before filing |
| The game page renders in the cloud browser (year 2, canvas 1095 × 822, no console errors) and **segfaults only in this VM's local Chromium** (`SEGV_MAPERR`) — an environment fact, not a defect in the page | `DEV-015`, `1fffe39`; AUD-010/014/016 rows still say otherwise and predate the evidence | Rendering is **expected**, not surprising. What has never happened is a *timed* run of the game page, so frame-rate claims remain unmeasured — say that, not "it crashed" |
| **Mark line** and **Stop following** have never been clicked | AUD-016 items 1 and 4 | Scenario **S0** closes them with clicks, no harness needed |
| The lineage marker is display-only; no simulation code reads it, and an unmarked world's save has no `markLine` field | AUD-016, `t_lineage` 19/19 | If marking seems to change the world, that is a P1 invariant finding — stop and save both worlds |

---

## 3. Paces, and what a checkpoint costs

One year is 48 steps. At ×1 that is about **12 seconds a year**; ×4, ×16 and ×64 divide it.

| Deep time | Calendar per year's work | Geological years added per year | 100 calendar years costs (×1 / ×4 / ×16 / ×64) |
| --- | --- | --- | --- |
| **Off** | 1 year | 0 | 20 min / 5 min / 75 s / 19 s |
| **10** (history pace) | **10 years** | 0 | 10 stages: 2 min / 30 s / 8 s / 2 s |
| **100** | 1 year | 100 | 20 min / 5 min / 75 s / 19 s |
| **10,000** | 1 year | 10,000 | 20 min / 5 min / 75 s / 19 s (and +1 Myr of geological change) |
| **1 million** | 1 year | 1,000,000 | the same, and +100 Myr of geological change |

Two traps, both of which will ruin a session's numbers:

- **100 is not a history pace.** Only **10** advances the calendar ten years a stage. The larger settings add
  geological years alongside a calendar that still moves one year a stage.
- The **"years a minute"** line under the clock follows the deep-time multiplier. At 10,000 it reports geological
  years. The calendar year is in the clock line (`Year 302, northern spring · 2.40 Myr`). Copy both.

The clock also eases itself down by itself: to 100 when a people starts farming, to one year a step at industry, with a
message under the Game tab. Record the message and the year it appeared. Do not undo it silently; if a scenario needs a
fixed pace, say in the report that the easing fired and what it did.

---

## 4. Checkpoints: the fields to copy every time

Write these down at every checkpoint, in this order, before touching anything:

| Group | Fields |
| --- | --- |
| Clock | Calendar year; season; geological years (Myr/Gyr) if any; "years a minute"; paused or running |
| Climate | Mean temperature; land temperature; coldest/hottest; land rainfall; ice cover; habitable land |
| Air and water | Oxygen %; oxygen pressure; CO2 ppm; ocean cover; tide; largest river |
| Life | Plant lineages living/extinct; fungus lineages; animal lineages; animal population; plant cover; land and sea growth; living mass |
| Peoples | Peoples; languages; settlements and largest kind; realms; money; walls and towers; famines/raids/conquests/sacked; wars; rules and codes; skills forgotten; ideas unwatched; trade routes; fossil carbon |
| Planet | Plates; volcanism; weathering; core heat; magnetic field; month; tilt; deep time elapsed |
| Page | Any banner, advice line, or clock message since the last checkpoint |

Screenshots are for the reader; the numbers above are the evidence. A finding that says "populations declined" without
the three numbers before, during and after is not yet a finding.

---

## 5. The scenarios

Priority is the order to run them in on a first Thursday, not their importance to the project.

---

### S0 — The lineage marker · Priority 1 · ~5 minutes · closes AUD-016 items 1 and 4

**Question.** Does the display-only marker work when a player actually presses it: does **Mark line** show the line,
does it survive a save and reload, and does **Stop following** clear it?

**Start.** Import `tests/fixtures/living.s2w.txt` (year 302: 10 animal lineages, 14 plants, 10 fungi, no peoples).
Pause before touching anything. Unlimited mode is fine; no tools are needed.

**Steps, with the assertion after each.**

1. Tools tab › Map tool › **Inspect** (so a map tap reads rather than acts).
2. Tap the map on land where animals live. The tile panel lists species as chips; if it shows only plants, tap another
   spot (the **Animals** layer shows where animal cover is).
3. Tap the animal chip with the largest percentage. The organism card replaces the tile panel.
4. Press **Mark line** at the bottom of the card. *Assert:* the card does not error, and Life › Lineages now begins with
   a **Marked line:** paragraph naming that lineage, with counts of living lines, animals, plants and fungi, animal
   population, and percentage of plant cover; a **Stop following** button sits at its end.
5. Copy the bar's text. Game › Saves › **Save** to Slot 1 (tap twice), then **Load** it (tap twice). *Assert:* after the
   reload, Life › Lineages shows the same marked line with the same counts. If a count differs, record the year before
   and after the save, and whether the world ran between them: a mark that survives but a world that advanced is a
   different observation from a mark that was lost.
6. Press **Stop following**. *Assert:* the bar disappears immediately.
7. Save to Slot 2 and load it. *Assert:* the bar is still gone after the reload.
8. Optional, and worth it: mark a line again on a world with a peopled history (`ancient`) and read Peoples ›
   Chronicle › **Download (Markdown)**. *Assert:* a **## The marked line** section exists and its sentence matches the
   bar.

**Failure signals.** Mark line does nothing (no bar, no error); the bar names a different lineage from the card; the
mark is lost by save and reload; Stop following leaves the bar or the mark behind after a reload; any of the counts in
the bar disagree with Life › Lineages for the same lineages; the Chronicle section contradicts the bar.

**Evidence.** The bar's text before saving, after loading, and after Stop following; the two save slot lines; the
Chronicle Markdown; one screenshot of the bar and one of the card with the button.

**Do not.** Do not open the console, do not use `__openOrg`, do not edit a save. The point is that a player can do this.

---

### S1 — The untouched world · Priority 2 · ~12 minutes

**Question.** Left entirely alone on the fastest deep time, does life appear, diversify, come ashore, and produce a
peopled world — or does the world sit still while the clock races?

**Start.** Start screen → **New game…** → **Find a star** → **Start**, with goals **off** (goals never change the world,
but they add noise to the page). Note the planet's name from the header and its starting state as it settles. Do not
choose a custom system; the point is the ordinary case.

**Pace.** Deep time **10,000**, speed ×16. No tools, no interventions, no view changes except one look at the Life tab
and the map each checkpoint.

**Checkpoints.** Geological **1 Myr, 5 Myr, 20 Myr** (0.00 → 1.00 → 5.00 → 20.00 Myr on the clock), plus the calendar
years those land on. Read §4's fields each time; the interesting ones are oxygen, CO2, ice, plant lineages, animal
lineages, animal population, plant cover, settlements.

**What should be interacting.** Plants raise oxygen and draw down CO2 through weathering; succession takes sea life
ashore; animals need a few per cent oxygen before they can arise; peoples need animals with wits, skills and tools; deep
time at 10,000 is where this is meant to happen. Nothing here is under player control, which is exactly the test.

**Failure signals.** After 5 Myr of deep time the world still has no plant lineage, or no animal lineage where oxygen
is above a few per cent; the readouts freeze while geological time advances; a number reads `n/a`, `NaN` or negative;
plant cover is 100% from the first checkpoint with no animal lineage to eat it; a settlement appears on the map while
Settlements still reads 0; "years a minute" reads 0 while the clock advances.

**Evidence.** Three screenshots (start, 5 Myr, 20 Myr), the §4 field block at each, and the Chronicle if any people
speak.

**Budget note.** 1 Myr is about 100 stages: 75 s at ×16. If the planet is still bare at 5 Myr (about 6 minutes), that
is the finding — do not push on to 20 Myr hoping for one.

---

### S2 — The struggling ecosystem · Priority 3 · ~10 minutes

**Question.** When the food supply is cut, does the ecosystem respond, recover, or collapse — and is the response
visible in the readouts a player has?

**Start.** Import `living` (year 302, 10 animal lineages, no peoples). Pace **10**. Unlimited mode, because the tool
must work.

**Intervention, once.** Tools › **Kill species**, then tap a spot where the **dominant plant** lives (use the Plants
layer, then the tile panel to identify it). One kill only.

**Checkpoints.** The year of the kill, +10 years, +50, +100, +300 (pace 10: 100 years is 10 stages, about 2 minutes at
×1 or 30 s at ×4). Record plant cover, plant lineages living/extinct, animal population, animal lineages, land growth.

**What should be interacting.** Plant cover falls → the plant-eaters that depend on it fall or switch → predators follow
their prey → fungi follow the dead plant matter. The readouts should show a trough and some rebound, or a defensible
reason it stayed down.

**Failure signals.** The kill reports success but plant cover is unchanged at the next checkpoint; the world goes to
zero animal population and stays at zero for 300 years with no extinction entry in **What happened, and why**; plant
cover and animal population move in the same direction for no recorded reason; any lineage list shows a living lineage
whose cover is zero everywhere.

**Evidence.** The three checkpoints' fields, the ledger entries for the kill and any extinction, and the Animals layer
before and after.

---

### S3 — Predator pressure · Priority 4 · ~10 minutes, authorizes the Lab once

**Question.** Do predators actually hold plant-eaters down, and can a player see the trophic link?

**Start.** Import `living`. Pace **10**. Unlimited.

**Part A, the player's view.** Look at the **Animals** layer and the tile panel at three rich tiles: record which
lineages are predators and which are grazers, and their percentages. Run 100 years at pace 10; record the same three
tiles and the §4 life fields.

**Part B, the authorized instrument.** Game › Developer › **Open the Lab** → Experiments → System **Predators**, Years
**10** → **Run the switch-off**. This is the one Lab use this scenario permits: it compares two copies of the same
world, so the difference is caused by predators alone. The live world is paused and unchanged. Copy the whole table
(mean temperature, plant cover, animal lineages, animals, towns, people) into the report.

**What should be interacting.** With predators removed, plant-eaters should rise in the near term and plant cover should
fall; with them present, grazing should stay bounded. The model already measures this direction (predators off → next
year's plant eaters rise, `t_herds`), so a table showing no difference at all is a real disagreement between the page
and the model.

**Failure signals.** The Lab's predators-off table is identical to predators-on in every row; grazer cover rises but
plant cover does not fall over 100 years; removing predators changes nothing about extinction; the game's own readouts
call a lineage a predator while its diet says otherwise.

**Evidence.** The Lab table verbatim, the three tiles before and after, and a note on whether the direction matched
`t_herds`. If the Lab and the model disagree, file it as **INVESTIGATION** with both numbers, not as a new bug.

---

### S4 — Environmental catastrophe · Priority 6 · ~12 minutes

**Question.** Can a major physical shock reorganise a living, peopled world without simply deleting it — and does the
record explain what happened?

**Start.** Import `mature` (year 148: 9 towns, 2 realms, 1 people, 12 animal lineages). Pace **10**. Unlimited.

**Intervention, once.** Tools › **Impact** → *Icy comet*, *Large*, *Fast*; tap land within about ten tiles of a town
but not on it. If the tool asks for a second tap, that is the confirm guard working.

**Checkpoints.** Before; +1 year; +10; +50; +100; +300. Record dust (if visible on the map or in events), mean and land
temperature, plant cover, animal population, town count, town population, famine/raid counts, and every ledger entry in
**What happened, and why** that the impact produces.

**Second, cheaper route (optional, if time).** At pace 10 with a farming people, run 100–300 years and watch for a
**drought** entry: the drought code only runs at history paces of 30 years a step or less, so pace 10 is the only pace
where it can fire. Record harvest percentages in the entry against the towns' later state.

**What should be interacting.** Dust dims the sun for a year or two → temperature falls → plants suffer → grazers
suffer → towns' harvests fall → famine, migration or rebuilding, each answered by the people as their means allow and
recorded.

**Failure signals.** The impact leaves no dust, no temperature change and no ledger entry; towns lose no one and no
building while the map shows a crater; the world loses every lineage (record it as a stress result, not automatically a
defect — a large impact on a small world may legitimately do this); a drought entry reports harvests below 70% while
the town's own figures say otherwise; an "How they answered" entry describes stores, prayers or rebuilding that never
shows up in anything later.

**Evidence.** The impact site screenshot, the six checkpoints' fields, the full ledger slice for the event, and the
Chronicle chapter covering the year.

---

### S5 — Evolutionary emergence · Priority 7 · ~12 minutes

**Question.** Do lineages change in ways that matter — new parts, new levels, new leaf types, new parents — or is the
change only numeric drift and new names?

**Start.** Import `living` (302 years of evolution already behind it). Pace **10**. Unlimited. Mark the largest animal
lineage (S0's steps 1–4) so the session has a through-line.

**Checkpoints.** Year 302 (start), 400, 500, 700, 1000. At each: Life › Lineages, and copy for the five largest animal
lineages their population, part levels, size class, energy cost and capacity, and the parent named after "from". Also
copy plant levels and leaf types, the living/extinct counts, and the marked-line bar.

**What should be interacting.** Lineages split into daughters when ranges are cut; plant lines step up levels (roots,
stem, branch, leaves, seeds, flowers, fruit); animals gain parts (fins, legs, wings, lungs, size, senses) at an energy
cost; traits should be paid for, so a bigger or sharper lineage should show a higher cost against its capacity.

**Failure signals.** New lineages appear with no parent anywhere; a lineage's parts improve while its cost and capacity
stay identical; every lineage splits constantly with no change in share or range; the extinct count rises while the
lineage list still shows those lineages; the marked line's descendants change identity (name, id) with no parent link
between them; the page's language claims adaptation that no number supports.

**Do not report "evolution is just noise."** That is AUD-009's measured result. Report instead *which trait* changed,
*what it cost*, and *whether the lineage's range or share followed*.

**Evidence.** The five-lineage table at each checkpoint, the marked-line bar at each, and any ledger `split` or
`extinct` entries.

---

### S6 — The rise of civilisation · Priority 5 · ~12 minutes

**Question.** From three towns, do settlements, realms, money, works, languages, wars and wonders develop in ways that
are connected to food and people — or does the Peoples tab accumulate decoration?

**Start.** Import `settled` (year 45: 3 towns, 1 people, 9 animal lineages). Pace **10**, speed ×16 (500 years is 50
stages, about 37 s). No interventions.

**Checkpoints.** Year 45, 100, 200, 350, 500. Copy the whole Peoples group from §4, plus the peoples list (names,
population, largest town), technology known, and the first 5 lines of **What happened, and why**.

**What should be interacting.** Towns grow to the size their hinterland feeds; daughter towns appear when a town
outgrows its ground; routes, craft and money follow surplus; realms form from several towns; works and wonders are built
from parts over years; skills are learned by need and forgotten when a people is too few to keep them.

**Failure signals.** Town population grows while its food figures do not; money appears with no markets or routes;
a realm contains one town; a wonder is finished with no building parts or years; settlements vanish from the count while
the map still shows them; skills are "learned" with no change in what the people do; wars are declared but never end;
the peoples list and the settlements count disagree.

**Evidence.** The Peoples group at each checkpoint, the technology list, one town card from the town view, and the
Chronicle Markdown at year 500.

---

### S7 — Civilisation under pressure · Priority 8 · ~12 minutes

**Question.** Do war, drought, famine and sickness cascade through a peopled world, or do they fire as isolated lines of
text?

**Start.** Import `wartorn` (year 446: 12 towns, 5 realms, 2 peoples, 1 war in progress). Pace **10** (needed: the
calamity code is off above 30 years a step). Speed ×16. No interventions.

**Checkpoints.** Year 446, 500, 600, 700. Copy the Peoples group, every war entry, and every `drought`, `deluge`,
`eruption`, `famine`, `plague`, `sack`, `conquest`, `abandoned` and `migrated` entry in the ledger for those years.

**What should be interacting.** A drought cuts harvests → stores or migration → the next lean year is different; a sack
takes people and breaks works; a long war costs both sides; sickness travels routes and crowds; abandoned towns leave
ruins that later cards describe.

**Failure signals.** A war is declared and never ends across 250 years; a sack leaves the town's population unchanged;
a famine appears with no change in town size or deaths; a drought entry exists but no later "answered" entry and no
change in stores or worship; a plague reaches no named town; migration moves people from a town that still has the same
population.

**Evidence.** The full ledger slice for the period (this is the best single artifact: it is the cause record), the
Peoples group at each checkpoint, and the Chronicle chapters for years 400–700.

---

### S8 — Deep time and long-run coherence · Priority 10 · ~8 minutes, authorizes the Lab at the end

**Question.** Over millions of years, does the world stay numerically and behaviourally coherent — or does it drift into
`NaN`, impossible states, or a frozen page?

**Start.** Import `realms` (year 1542: the oldest fixture, 17 towns, 8 realms). Pace **10,000**, then **1 million**,
speed ×16.

**Checkpoints.** Geological 1 Myr, 10 Myr, 50 Myr. Record §4's fields, plus: plates, volcanism, weathering, sea level
against ice (the sea must follow the ice), CO2, oxygen, and whether the **History** scrubber still moves through a
sensible range.

**Then, authorized instrument.** Game › Developer › **Open the Lab** → **Run the checks**. This is the one Lab use here.
Copy the verdicts of the two stability checks: *No broken numbers in the world you are playing* and *A copy runs a year
and stays healthy*. Stop after those; do not use the switch-offs.

**What should be interacting.** CO2 drifts toward the balance of volcanism and weathering; oxygen follows buried plant
carbon; ice and sea level move together; plate motion changes mountains slowly; life keeps adapting under the
approximation.

**Failure signals.** Any `n/a`, `NaN`, negative population or cover above 100%; the sea rising while ice grows; the
calendar resetting or the geological counter stalling; towns and realms disappearing with no `abandoned` entries; the
History scrubber empty or frozen; the page becoming unresponsive (report as PERF/STABILITY with the wall-clock time).

**Evidence.** The three field blocks, the Lab's verdict table, the History chart screenshot, and the browser's memory
figure from its own task manager if it is visible.

---

### S9 — The player's intervention · Priority 9 · ~10 minutes

**Question.** When a player spends energy to change the world, is the consequence visible, recorded, and proportionate —
and is the cost a real constraint?

**Start.** Import `young` (year 7: 7 animal lineages, no peoples) for the physical half; then `settled` for the cultural
half. Pace **Off** (one year a stage), speed ×4. **Normal** mode, deliberately: the energy economy and the powers tree
are half of what is being tested.

**Part A, physical (on `young`).** Use three tools in turn, pausing between: **Raise land** on a shallow sea tile;
**Impact** (icy comet, small) on dry land; **Sow seeds** on barren land. Record the energy charge, the tool's message,
and at +1 and +10 years: coastline or biome at that tile, plant cover, and every ledger entry with kind `intervene`.

**Part B, cultural (on `settled`).** Use **Send an omen** (choose a kind) on a town, then **Send a dream** on one
person if the town view offers it. Record what the town or person remembers, whether a belief or a work changes in
the following 50 years, and the ledger entries (`omen`/`told`/`belief`/`prayer`).

**What should be interacting.** Every intervention should cost energy, appear in the ledger with its measured cause,
and show in the world: a raised coast, a crater and dust, seeds that take only where the place suits them, a sign that
eases a fear or steadies a town.

**Failure signals.** A tool charges energy and changes nothing observable and nothing in the ledger; a tool reports
success while the tile is unchanged ten years later; an omen is sent but nothing is remembered and no belief moves; a
tool is offered but refuses silently; the cost is charged twice; a tool works in Normal mode without enough energy.

**Evidence.** The energy figure and message for each use, the ledger slice for `intervene`, the tile before and after,
and the town card after the omen.

---

### S10 — The historian · Priority 3 · ~10 minutes, no simulation needed

**Question.** After centuries, can the Chronicle, the Why? feed and the History scrubber explain what happened — and
does every sentence match a recorded cause and a number?

**Start.** Import `ancient` (year 443: 11 towns, 2 realms, 1 people) and read; then `realms` (year 1542). Pause. No
running is needed for most of this; a few years helps check that a live chapter updates.

**Steps.**

1. Peoples › **Chronicle** → **Download (Markdown)**. Read it as a book.
2. For five chapters, take each factual sentence and find the ledger entry behind it in **What happened, and why**.
3. Compare the Chronicle's numbers with **All the numbers** for the same year: settlements, wars, peoples, CO2.
4. Move the **History** slider across the whole range; does the world's shape at each stop match the stats at that year?
5. Mark a lineage (S0) and read the **The marked line** section against the lineage bar.
6. Let the world run 20 years at pace 10 and re-download: does the newest chapter appear, and is its title the greatest
   event of those years?

**What should be interacting.** Ledger → Chronicle chapters → chapter titles → Why? explanations → History scrubber →
town cards. All of them read the same record; they should never disagree.

**Failure signals.** A Chronicle sentence with no ledger entry behind it (invented history — a P1 if it is a factual
claim); a number in the Chronicle that disagrees with the stats for the same year; Why? saying "no clear cause recorded"
for most major events (the ledger's own target is 95% of major events with a cause); the History scrubber empty or
disagreeing with the year labels; a chapter dated a century off; the marked-line section disagreeing with the bar; the
newest chapter not appearing after a run.

**Evidence.** The two Chronicle Markdown files (one per fixture), the ledger slice for one chapter, a screenshot of the
History scrubber, and a short table of "sentence → ledger entry id".

**Why this is cheap and valuable.** It is read-only, it needs no pacing, and it tests the thing the whole project exists
to produce: a history that feels earned. Run it early.

---

## 6. A first Thursday, in order

Ninety minutes, six sessions. Stop when the time is gone; a finished session is worth more than a fourth partial one.

| Slot | Scenario | Minutes | Why this order |
| --- | --- | --- | --- |
| 1 | **S0** lineage marker | 5 | Closes two open audit items with clicks; also proves the page renders |
| 2 | **S10** historian | 10 | Read-only, no pacing, highest value per minute |
| 3 | **S6** civilisation | 12 | Fixtures make the whole arc reachable in under a minute of running |
| 4 | **S1** untouched world | 12 | The foundational question: does the world live on its own |
| 5 | **S3** predators | 10 | One authorized Lab comparison against a measured model result |
| 6 | **S2** struggling ecosystem | 10 | One intervention, one recovery curve |

Then, in later sessions, in this order: **S7** civilisation under pressure, **S5** evolution, **S4** catastrophe, **S9**
intervention and energy, **S8** deep time. S7 and S8 are the two that most need a fast, stable machine.

If the page fails before S0 finishes, that is Thursday's result: file the stability finding with the browser, the
platform and the failure mode, and the rest of the matrix waits for a working page. Nothing above is worth guessing at.

---

## 7. What not to do

- Do not use the Lab outside S3 and S8, the console, or `window.__*` handles.
- Do not edit a save, and do not paste modified world text into Import.
- Do not run two scenarios in one session; state carried in a live world makes the second one unmatched.
- Do not describe a value as causal because it moved at the same time. That is what the checkpoints and the ledger are
  for.
- Do not write into `AUDIT-LEDGER.md`, `DEV-RESPONSE.md` or any source file.
- Do not mark anything `Verified`. That column belongs to the auditor.
- Do not pad a report with praise or with a summary of the game's design. The report is evidence.

---

## 8. Finding card

Use this for every finding, one card each. The `Prior evidence checked` line is what keeps a playtest from re-filing a
known measurement as a discovery.

```
### F-<nn> — <one line, the observation, not the diagnosis>

Scenario: S<n> · Build: <commit> · Date: <date> · Browser: <name + version> · Mode: Normal | Unlimited
Start: <fixture or new world>, year <year> · Pace: <deep time>, ×<speed>
Wall clock: <minutes> · Ran to: year <year> (<x.x> Myr)

Category: BUG | DESIGN | BALANCE | UX | EMERGENT | PERF/STABILITY | INVESTIGATION
Severity: P0 | P1 | P2 | P3 | P4        Confidence: High | Medium | Low

Observation:   <what happened, with the numbers read and the year they were read>
Interpretation:<what I think caused it — kept separate>
Hypothesis:    <the mechanism that would explain it>
Verification:  <the smallest test that would tell this apart from the alternatives>

Expected:      <what the game or its documentation made me expect, and where that comes from>
Steps:         1. <...>  2. <...>  3. <...>
Repeated:      <no | yes — fresh world | yes — reloaded save | yes — second run, same fixture>
Matched:       <no | the pair, and how they were held identical>
Prior evidence checked: <AUD-xxx / DEV-xxx / test name that already covers this, or "none found">
Evidence:      <screenshots, Chronicle .md, ledger slice, export .s2w>
```

Close every session file with the charter's §10 headings — session summary, world state, major events, findings,
emergent stories, system assessment, unanswered questions, recommended follow-up — even when a heading is "none".

---

## 9. Limits of this preparation, stated plainly

- The scenario numbers are read from the fixtures' own metadata and from the code's clock and pace rules. They have not
  been re-measured in a browser, because this environment has never rendered the game page.
- The wall-clock estimates assume a device that keeps up. The page says when it does not; record that line rather than
  trimming a checkpoint.
- `S3` and `S8` rely on the Lab behaving as its code says it does (copies, paused world, no change to the live world).
  If the Lab changes the world, that is a P1 finding and the session stops.
- Nothing here asks for a code change. If a scenario cannot be run because a control is missing (no seed field on the
  start screen, no way to reach a fixture, no way to pause), that is a **UX** finding worth filing — it is also the
  fastest route to a repository change, and it should be filed before anything is changed.
