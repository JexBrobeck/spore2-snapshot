# CALIBRATION-001 — Draft target-range register, Revision 1

**Authority:** DIR-D109 / DIR-D110\
**Status:** Draft for Director review and Owner approval of game-design targets\
**Execution:** After SIM-FIX-001A/B and reference-runtime qualification\
**Source reviewed:** Canonical `61b09cd`

The purpose of calibration is to determine whether the simulation produces believable, diverse and engaging worlds across many independent seeds—not merely whether each subsystem works in isolation.

I propose a register of measurable targets, with a clear distinction between scientific validity, historical plausibility and the experience we want players to have.

No existing reference expectation, simulation coefficient or acceptance threshold is changed by this draft.

## 1. Target classifications

| Code | Category            | Interpretation                                                                 |
| ---- | ------------------- | ------------------------------------------------------------------------------ |
| H    | Hard invariant      | Mandatory correctness condition. A confirmed violation fails qualification.    |
| S    | Scientific          | Physical or biological constraint with an independent scientific basis.        |
| A    | Historical analogue | Earth-history comparison, not a universal requirement for alien civilizations. |
| G    | Game design         | Proposed player-experience target. **Requires Owner approval.**                |
| E    | Exploratory         | Measure the distribution; no acceptance threshold yet.                         |

Scientific and historical analogue findings must not be conflated. Earth is the only known example of a technological civilization, not a statistically representative sample of possible civilizations.

Numerical gameplay targets below are deliberately provisional. They are not claims about the current implementation, nor ranges fitted to its existing outputs.

## 2. Common experimental contract

### Seed families

| Family | Starting condition                                                | Use                                                          |
| ------ | ----------------------------------------------------------------- | ------------------------------------------------------------ |
| N-E    | Naturally initialized Earth-like worlds                           | Evolution, ecology, endogenous intelligence and civilization |
| N-V    | Naturally initialized worlds with varied environmental conditions | Environmental selection and variation between planets        |
| N-X    | Extreme, sterile or deliberately stressed natural worlds          | Survival limits, extinction and recovery                     |
| F-L    | Living fixture                                                    | Controlled ecological experiments                            |
| F-S    | Settled fixture                                                   | Early civilization and technology                            |
| F-M    | Mature fixture                                                    | Established civilization                                     |
| F-W    | Wartorn fixture                                                   | Conflict and civilization under pressure                     |
| F-R    | Realms fixture                                                    | Long-horizon political development and war                   |
| F-A    | Ancient fixture                                                   | Settlement and demographic development                       |
| F-SF   | Seafaring fixture                                                 | Maritime civilization and trade                              |

Natural-origin means no player intervention, no artificially granted skills and normal succession enabled. It does **not** imply that the current implementation simulates abiogenesis.

The existing civilization fixtures grant nine skills and increased cognitive capability during construction. They are appropriate for controlled continuation experiments, but they cannot establish the natural time required for intelligence, language or agriculture to emerge.

### Measurement rules

- Use independently initialized planet seeds for natural-origin families. Reseeding a single restored fixture creates stochastic continuation replicates, not independent planetary histories.
- Report natural-origin results separately from fixture results.
- Match starting states, switches and relevant RNG streams for controlled comparisons.
- Treat the world or matched seed pair as the statistical unit. Thousands of organisms or tiles within one world are not thousands of independent worlds.
- Retain extinction, stagnation, non-completion and failed runs in the results.
- Freeze target definitions and analysis rules before calibration execution.

### Clock distinction — essential

The current source contains two distinct time measures.

| Measure         | Meaning                                              |
| --------------- | ---------------------------------------------------- |
| `year`          | Simulation calendar                                  |
| `geoYears`      | Accumulated geological/carbon-cycle time             |
| `step_`         | Fixed simulation steps, nominally 48 per model cycle |
| UI speed ×1–×64 | Execution speed, not historical integration pace     |

At historical paces from 2 to 30 years, `yearStep()` advances the calendar by the selected pace. At geological paces above 30, the calendar advances differently while `geoYears` records the accelerated geological time.

Furthermore, `runYears(n)` executes `n × 48` successful steps, rather than guaranteeing exactly `n` calendar years at every pace.

Every calibration result must record **actual elapsed calendar years, geological years and successful steps**. These must never be substituted for one another.

## 3. CAL-01 — Evolution and the emergence of life

**Central question:** Does life diversify, adapt, survive and sometimes disappear because of its environmental conditions?

The current simulation introduces major ecological groups through a programmed succession mechanism. Consequently, the first qualification must distinguish **scheduled founder introductions** from genuine emergent evolutionary events.

Earth's fossil record provides useful scales: microbial life existed billions of years ago, major animal diversification occurred roughly 541–485 million years ago, and terrestrial animals appeared hundreds of millions of years ago. These are historical analogues rather than universal evolutionary deadlines.

| ID / Category | Metric and denominator                                                                                                | Seed family   | Horizon                       | Proposed target                                                                             |
| ------------- | --------------------------------------------------------------------------------------------------------------------- | ------------- | ----------------------------- | ------------------------------------------------------------------------------------------- |
| EV-H01 · H    | Invalid lineage states / all lineage-state observations                                                               | All N, F-L    | Every checkpoint              | 0                                                                                           |
| EV-H02 · H    | Duplicate live lineage IDs / all live lineage records within each identity namespace                                  | All N, F-L    | Entire run                    | 0                                                                                           |
| EV-H03 · H    | Recorded succession transitions violating existing prerequisites / all succession transitions                         | N-E, N-V, N-X | 300 model cycles              | 0                                                                                           |
| EV-H04 · H    | Unexplained lineage creations or removals / all instrumented lineage transitions                                      | All N, F-L    | 300–1,000 cycles              | 0                                                                                           |
| EV-S01 · S    | Difference in suitable habitat occupancy between matched favorable and unfavorable conditions / eligible habitat area | N-V, F-L      | 100 cycles                    | Favorable arm has greater occupancy on average; matched uncertainty interval excludes zero  |
| EV-S02 · S    | Newborn lineages inheriting valid parent traits plus permitted mutations / all actual descendants                     | N-E, N-V      | 1,000 cycles                  | 100%                                                                                        |
| EV-A01 · A    | Geological time separating early microbial ecosystems, complex life and terrestrial colonization                      | N-E           | Geological history            | Earth-scale context: hundreds of millions to billions of years; descriptive comparison only |
| EV-G01 · G    | Worlds completing ordinary ecological succession / all N-E worlds                                                     | N-E           | 300 cycles                    | **70–95%**                                                                                  |
| EV-G02 · G    | Worlds with at least one spontaneously evolved non-founder lineage surviving 20 cycles / all N-E worlds               | N-E           | 500 cycles                    | **70–95%**                                                                                  |
| EV-G03 · G    | Worlds retaining a viable ecosystem containing producers and consumers / all N-E worlds                               | N-E           | 1,000 cycles                  | **75–95%**                                                                                  |
| EV-E01 · E    | Speciation and extinction events / 100 lineage-years at risk                                                          | N-E, N-V, F-L | 1,000 cycles                  | Exploratory, no threshold                                                                   |
| EV-E02 · E    | Trait diversity and trait-space distance / live lineages within each world                                            | N-E, N-V      | Every 25 cycles through 1,000 | Exploratory, no threshold                                                                   |
| EV-E03 · E    | Time to independently emerging sapient lineages; proportion with two or more                                          | N-E, N-V      | 2,000–10,000 cycles, staged   | Exploratory, no threshold                                                                   |
| EV-E04 · E    | Environmental home advantage in reciprocal brain evaluations / matched lineage pairs, aggregated per seed             | F-M, N-V      | 120 and 300 selection rounds  | Exploratory, no threshold                                                                   |

**Owner approval required:** EV-G01–G03.

These ranges deliberately leave room for worlds where life struggles or succession does not complete. Survival beyond the expected range is not automatically a bug; it triggers review of whether the game has sufficient meaningful variation.

### Evolution-specific restrictions

Current code uses finite lineage caps. Richness must therefore be reported both as the number of live lineages and as **lineage turnover, cumulative descendants and time spent at capacity**.

A species displaced by a cap must not be classified as a naturally occurring environmental extinction.

The playable cell stage and its future evolutionary redesign require their own calibration once their science contract is implemented. CAL-01 must not credit the existing fixed founder-introduction mechanism as simulated abiogenesis or independently evolved multicellularity.

---

## 4. CAL-02 — Ecology and planetary habitability

**Central question:** Can ecosystems sustain interacting populations without unrealistic runaway growth or inevitable collapse?

Ecological energy transfer is variable between environments and trophic levels. It is inappropriate to assume that every ecosystem must obey a fixed 10% biomass ratio. Production, standing biomass and population are different quantities.

| ID / Category | Metric and denominator                                                                                        | Seed family      | Horizon                                     | Proposed target                                                                |
| ------------- | ------------------------------------------------------------------------------------------------------------- | ---------------- | ------------------------------------------- | ------------------------------------------------------------------------------ |
| EC-H01 · H    | Non-finite environmental fields / all observed field values                                                   | All N, F-L       | Entire run                                  | 0                                                                              |
| EC-H02 · H    | Lineage cover outside the existing valid range / all lineage-tile observations                                | All N, F-L       | Entire run                                  | 0; retain existing numerical tolerance                                         |
| EC-H03 · H    | Negative or non-finite populations / all population observations                                              | All N, F-L       | Entire run                                  | 0                                                                              |
| EC-H04 · H    | Newly introduced life in explicitly sterile, no-life-control worlds / all sterile runs                        | N-X              | 100 cycles                                  | 0, consistent with the configured no-life control                              |
| EC-S01 · S    | Predator-removal effect on herbivore cover / matched available habitat area                                   | F-L, N-E         | One ecological update from identical states | Positive paired response; preserve existing knockout criteria                  |
| EC-S02 · S    | Herbivore-removal effect on vegetation / matched grazed area                                                  | F-L, N-E         | One update and 20-cycle response            | Immediate vegetation-pressure reduction; long-run response reported separately |
| EC-S03 · S    | Drought effect on terrestrial NPP / baseline productive land area                                             | N-E, F-L         | 20–50 cycles                                | Negative paired mean under controlled water-limited conditions                 |
| EC-S04 · S    | Recovered ecosystem energy or carbon exceeding documented inputs / measurable budget transactions             | N-E, F-L         | Per ecological update                       | 0 unexplained excess, where a dimensionally valid closed budget exists         |
| EC-S05 · S    | Global mean warming in the existing doubled-CO₂ reference experiment                                          | N-E, R9 scenario | Existing 60-year reference horizon          | Retain existing +1.5–4.5°C contract                                            |
| EC-G01 · G    | Habitable worlds retaining both producer and consumer populations / all N-E worlds                            | N-E              | 500 cycles                                  | **80–98%**                                                                     |
| EC-G02 · G    | Disturbed worlds recovering to at least 80% of pre-disturbance producer cover / all eligible disturbed worlds | N-E, F-L         | Within 100 cycles after a bounded drought   | **50–90%**                                                                     |
| EC-E01 · E    | Population overshoot / contemporaneous modeled carrying capacity                                              | F-L, N-E         | 300 cycles                                  | Exploratory, no threshold                                                      |
| EC-E02 · E    | Predator–prey lag and oscillation amplitude / paired population time series                                   | F-L, N-E         | 300 cycles                                  | Exploratory, no threshold                                                      |
| EC-E03 · E    | NPP, producer standing biomass and consumer abundance per unit habitat area                                   | N-E, N-V         | 300 cycles                                  | Exploratory, no threshold pending dimensional audit                            |
| EC-E04 · E    | Hunting-related change in wildlife abundance and subsequent vegetation recovery                               | F-M, F-A         | One update, 30 and 100 years                | Exploratory, no threshold beyond existing causal checks                        |

**Owner approval required:** EC-G01–G02.

The scientific climate benchmark needs careful interpretation: IPCC AR6 gives an equilibrium climate-sensitivity likely range of 2.5–4°C for Earth's doubled-CO₂ response. That is not identical to our current 60-year model experiment. I recommend retaining R9's approved range and treating any future equilibrium experiment as a separate scientific specification.

### Addressing the hunting/herds puzzle

The existing `t_herds` source already documents a critical distinction: removing hunters may initially increase herbivore abundance but eventually lead to overgrazing, population crashes and reversed endpoint relationships.

CAL-02 should capture:

- Immediate paired causal response.
- Full time series.
- Population and vegetation peaks and troughs.
- Cumulative hunting removals.
- Recovery after disturbance.
- Long-run time-integrated population, rather than only the final year.

This will establish whether counterintuitive outcomes are genuine ecological feedback or incorrect accounting.

## 5. CAL-03 — Technology and autonomous intellectual development

**Central question:** Do intelligent lineages develop knowledge because of their capabilities, circumstances, experimentation and inherited culture?

This domain directly follows SIM-FIX-001A. Calibration must establish whether preserving accumulated research progress improves development without artificially accelerating every civilization.

Human history provides several useful orders of magnitude. Stone tools date back at least 2.6 million years, with earlier evidence around 3.3 million years. Agriculture developed roughly 12,000 years ago, and early Mesopotamian writing appeared around 3400–3000 BCE.

The implied interval from agriculture to writing is several thousand years, not a universal technology-tree timer.

| ID / Category | Metric and denominator                                                                                        | Seed family                     | Horizon                                       | Proposed target                                                         |
| ------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------- | --------------------------------------------- | ----------------------------------------------------------------------- |
| TE-H01 · H    | Unexplained research progress lost during project switches / all switches                                     | F-S, F-M, F-W                   | 100–300 years                                 | 0                                                                       |
| TE-H02 · H    | Newly acquired skills violating authoritative prerequisites at acquisition / all acquisitions                 | N-E, N-V, civilization fixtures | Entire run                                    | 0                                                                       |
| TE-H03 · H    | Duplicate active/stored research accounting / all project-state observations                                  | F-S, F-M                        | Every research operation                      | 0                                                                       |
| TE-H04 · H    | Successful idea claims with no corresponding authorized state effect / recorded successful idea events        | F-M, F-W                        | 300 years                                     | 0, subject to resolving TECH-02 measurement semantics                   |
| TE-H05 · H    | Knowledge or research progress altered merely by save/reload / matched research-state fields                  | F-S, F-M                        | Mid-run round trip                            | 0                                                                       |
| TE-A01 · A    | Elapsed time from simple tool use to agriculture / naturally developing lineage histories                     | N-E                             | Long natural-development horizon              | Earth's analogue: approximately 2.5–3.3 million years; descriptive only |
| TE-A02 · A    | Elapsed time from agriculture to first independently developed writing / agricultural societies               | N-E, N-V                        | Up to 20,000 calendar years after agriculture | Earth analogue: roughly 5,000–10,000 years; nonbinding                  |
| TE-A03 · A    | Writing-to-industry interval / independently developing societies reaching writing                            | N-E                             | Up to 20,000 calendar years after writing     | Order of several thousand years on Earth; nonbinding                    |
| TE-G01 · G    | Research-capable societies completing at least one new skill / all eligible starting societies                | F-S, F-M                        | 500 calendar years                            | **60–90%**                                                              |
| TE-G02 · G    | Research-capable societies completing at least three new skills / all eligible starting societies             | F-S, F-M                        | 2,000 calendar years                          | **50–85%**                                                              |
| TE-G03 · G    | Societies experiencing at least one substantive research advance / eligible societies                         | F-M                             | 100 calendar years                            | **60–95%**                                                              |
| TE-G04 · G    | Societies with no completed new technology during an extended observation / eligible starting societies       | F-M, F-W                        | 2,000 calendar years                          | **5–30%**                                                               |
| TE-E01 · E    | Time spent on each research project / total eligible research time                                            | F-S, F-M, F-W                   | 500 years                                     | Exploratory, no threshold                                               |
| TE-E02 · E    | Progress contributed by annual research, teaching, ideas and inheritance / total positive research increments | F-S, F-M                        | 500 years                                     | Exploratory, no threshold                                               |
| TE-E03 · E    | Number and timing of independently acquired skills / initial eligible lineage                                 | N-E, N-V                        | Staged long horizon                           | Exploratory, no threshold                                               |
| TE-E04 · E    | Technology loss, recovery and diffusion / 100 lineage-years with known skills                                 | F-W, F-R                        | 500 years                                     | Exploratory, no threshold                                               |

**Owner approval required:** TE-G01–G04.

For TE-G03, I propose defining a substantive research advance as at least **five percentage points of cumulative positive progress on one identifiable project, or completion of a skill**. It must not count switching projects, repeatedly displaying the same progress or producing a cosmetic idea notification.

That definition requires Owner approval alongside the target range.

### Technology-specific measurements

The technology report should explicitly separate:

| Quantity         | Meaning                                                       |
| ---------------- | ------------------------------------------------------------- |
| Known skills     | Successfully completed technologies                           |
| Active research  | Current project and accumulated progress                      |
| Stored research  | Progress retained from earlier projects                       |
| Eligible skills  | Skills presently reachable under authoritative checks         |
| Idea attempts    | New insights or proposed projects                             |
| Successful ideas | Actual accepted contributions to research                     |
| Teaching         | External or interpersonal knowledge transfer                  |
| Blocked research | Missing prerequisites, resources or other genuine constraints |

This prevents the historical problem where dozens of reported ideas could be mistaken for dozens of meaningful advances toward a specific technology.

**Important:** No universal industrialization target is proposed yet. First establish whether the current model can produce independently developing technological societies at all, without granting their starting skills artificially.

---

## 6. CAL-04 — Demography, settlements and civilization expansion

**Central question:** Does population growth produce plausible communities, migration, settlement expansion and demographic contraction?

SIM-FIX-001B must land before this domain is calibrated. Its adopted population-transfer rule provides an immediate conservation contract, but it does not resolve the separate annual food-target growth mechanism.

Historical human population growth offers a broad comparison. Earth's population grew relatively slowly over most recorded history, with substantially faster rates during modern demographic expansion. Local towns, however, can grow rapidly through migration even when total population changes little.

Therefore, settlement growth and total demographic growth must be measured separately.

| ID / Category | Metric and denominator                                                                                        | Seed family                     | Horizon                                 | Proposed target                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------- |
| DM-H01 · H    | Population created or lost during daughter founding / total population involved in each transaction           | F-S, F-M, F-A                   | Every founding event                    | 0                                                                                      |
| DM-H02 · H    | Invalid donor selections / all successful daughter foundings                                                  | F-S, F-M, F-A                   | 300 years                               | 0                                                                                      |
| DM-H03 · H    | Negative, fractional or non-finite settlement populations / all settlement observations                       | All N, civilization fixtures    | Entire run                              | 0                                                                                      |
| DM-H04 · H    | Settlement rank inconsistent with existing population/rank contract / all rank observations                   | F-S, F-M, F-A                   | Every completed settlement update       | 0                                                                                      |
| DM-H05 · H    | Unauthorized settlement-cap violations / all world checkpoints                                                | All civilization families       | Entire run                              | 0                                                                                      |
| DM-S01 · S    | Change in food-supported population under matched water-limited drought / baseline population or food target  | F-M, F-A                        | 20–50 years                             | Negative paired mean, with existing drought oracle preserved                           |
| DM-S02 · S    | Population gains/losses not explained by available accounting / instrumented demographic transitions          | F-M, F-W                        | 100 years                               | 0 unexplained transactions where complete accounting exists                            |
| DM-A01 · A    | Annualized net population growth / starting total population, not just urban residents                        | Natural preindustrial societies | 100–500 years                           | Earth-like comparison: approximately −0.5% to +1% annually; descriptive, not universal |
| DM-G01 · G    | Mature worlds with total settlement count between 0.5× and 2× starting count / all eligible mature worlds     | F-M, F-A                        | 30 years                                | **70–90%**                                                                             |
| DM-G02 · G    | Mature worlds with settlement headcount between 0.5× and 2× starting headcount / all eligible mature worlds   | F-M, F-A                        | 30 years                                | **70–90%**                                                                             |
| DM-G03 · G    | Established worlds with both settlement founding and periods of demographic contraction / all eligible worlds | F-M, F-W                        | 300 years                               | **30–70%**                                                                             |
| DM-G04 · G    | Established worlds reaching the existing settlement cap / all eligible worlds                                 | F-M, F-A                        | 300 years                               | **0–20%**                                                                              |
| DM-E01 · E    | Daughter foundings / 100 eligible donor-town-years                                                            | F-S, F-M, F-A                   | 300 years                               | Exploratory, no threshold                                                              |
| DM-E02 · E    | Food catchment overlap / total productive area claimed by settlements                                         | F-M, F-A                        | Every 10 years for 300 years            | Exploratory, no threshold                                                              |
| DM-E03 · E    | Actual population / food-derived target, by settlement rank and environment                                   | F-M, F-A                        | 300 years                               | Exploratory, no threshold                                                              |
| DM-E04 · E    | First settlement, village, town and city arrival times / naturally initialized worlds                         | N-E, N-V                        | Staged civilization-development horizon | Exploratory, no threshold                                                              |

**Owner approval required:** DM-G01–G04.

The proposed 30-year growth bands are intentionally broad. They allow expansion, recession and significant local migration while making the earlier observed explosive growth a reason to investigate.

For illustration:

## Earlier observed growth versus proposed design bands

Mature fixture playtest, approximately 28 years. Historical observations, not matched calibration results.

#### Settlement count

Earlier

3.67×

Proposed

```
<svg viewBox="0 0 240 20" width="100%" xmlns="http://www.w3.org/2000/svg"><rect x="0" y="2" width="240" height="16" rx="3" fill="currentColor" opacity=".08" /><rect x="12" y="2" width="36" height="16" rx="3" fill="#269b78" opacity=".7" /></svg>
```

0.5–2×

---

#### Settlement headcount

Earlier

9.24×

Proposed

```
<svg viewBox="0 0 240 20" width="100%" xmlns="http://www.w3.org/2000/svg"><rect x="0" y="2" width="240" height="16" rx="3" fill="currentColor" opacity=".08" /><rect x="12" y="2" width="36" height="16" rx="3" fill="#269b78" opacity=".7" /></svg>
```

0.5–2×

0× 5× 10× starting value

These earlier observations motivate measurement; they must not be used to fit the desired founding party size or other coefficients.

### Demographic accounting requirement

Instrument population changes at individual operations wherever possible:

\\[ \Delta P = B-D+I-E+R \\]

Where births, deaths, immigration and emigration are genuinely represented by the model, record them separately. `R` denotes other modeled adjustments, such as aggregate movement toward a food-derived population target.

Do not label an aggregate target adjustment as literal births unless the simulation actually models it that way.

This separation is necessary before claiming full demographic conservation beyond the specific founding transaction.

---

## 7. CAL-05 — Politics, warfare and diplomacy

**Central question:** Do societies form relationships, cooperate, compete, fragment and fight for meaningful reasons, rather than simply accumulating wars?

Historical conflict datasets offer useful measurement methods, but their definitions frequently use minimum battle-death thresholds and modern political categories. Those cannot automatically be equated with every simulated feud, raid or war.

I therefore propose game-design targets for conflict prevalence, while keeping exact historical frequency comparisons exploratory until compatible definitions are established.

| ID / Category | Metric and denominator                                                                                  | Seed family   | Horizon                    | Proposed target                                                                          |
| ------------- | ------------------------------------------------------------------------------------------------------- | ------------- | -------------------------- | ---------------------------------------------------------------------------------------- |
| PO-H01 · H    | Wars lacking valid opposing political identities at declaration / all war declarations                  | F-W, F-R, N-E | Entire run                 | 0                                                                                        |
| PO-H02 · H    | Conquests violating the authorized conflict/ownership transition / all conquests                        | F-W, F-R      | 500 years                  | 0                                                                                        |
| PO-H03 · H    | Contradictory territorial ownership / all authoritative ownership observations                          | F-W, F-R      | Entire run                 | 0                                                                                        |
| PO-H04 · H    | Invalid population or resource accounting during transfer / instrumented conflict transactions          | F-W, F-R      | Every applicable operation | 0                                                                                        |
| PO-H05 · H    | Observation-dependent political outcomes / matched watched and unwatched states                         | F-R           | 100 years                  | 0 differences under the existing observation-purity contract                             |
| PO-A01 · A    | War declarations / 100 realm-pair-years at risk                                                         | F-R, N-E      | 500 years                  | Historical comparison exploratory; incompatible event definitions must first be resolved |
| PO-A02 · A    | Conflict duration / completed conflicts, including unresolved conflicts separately                      | F-W, F-R      | 500 years                  | Historical comparison exploratory                                                        |
| PO-G01 · G    | Worlds experiencing at least one new war / all initially multi-realm worlds                             | F-R           | 100 years                  | **25–75%**                                                                               |
| PO-G02 · G    | Time at war / total eligible realm-years                                                                | F-R, F-W      | 300 years                  | World-level median **5–35%**                                                             |
| PO-G03 · G    | Newly declared wars ending within 50 calendar years / wars with sufficient follow-up                    | F-W, F-R      | 300-year study             | **60–90%**                                                                               |
| PO-G04 · G    | Multi-realm worlds experiencing at least one meaningful non-war diplomatic change / all eligible worlds | F-R           | 100 years                  | **60–95%**                                                                               |
| PO-G05 · G    | Worlds with multiple independent realms still existing / all initially multi-realm worlds               | F-R           | 500 years                  | **40–80%**                                                                               |
| PO-E01 · E    | Raids / 100 eligible settlement-years                                                                   | F-W, F-R      | 300 years                  | Exploratory, no threshold                                                                |
| PO-E02 · E    | Conquests, regime changes and fragmentation events / 100 realm-years                                    | F-R           | 500 years                  | Exploratory, no threshold                                                                |
| PO-E03 · E    | Human-analogue casualty burden / population-years at risk, where valid population records exist         | F-W, F-R      | 500 years                  | Exploratory, no threshold                                                                |
| PO-E04 · E    | Trade, alliances and peaceful exchanges / 100 eligible realm-pair-years                                 | F-R, F-SF     | 500 years                  | Exploratory, no threshold                                                                |

**Owner approval required:** PO-G01–G05.

I propose defining a meaningful non-war diplomatic change as a recorded change to an actual relationship or state: an agreement, trade relationship, alliance, reconciliation or another implemented diplomatic outcome. Repeated flavour text does not qualify.

For PO-G03, use all wars declared early enough to have a full 50-year observation window. Wars still ongoing at that point count as not resolved within 50 years. Do not calculate the proportion using completed wars alone.

### Preventing artificial conflict targets

Peaceful worlds must remain valid outcomes. It should not be necessary to generate wars to satisfy an arbitrary minimum event count.

Likewise, the player should be able to observe a civilization that forms a dominant political union, rather than having the simulation continually manufacture rivals merely to preserve a target number of realms.

---

## 8. CAL-06 — Historical pace equivalence

**Central question:** Does changing the historical simulation pace substantially change the character of the world?

This is especially important because of the reported excess of wars and raids at ten-year pace.

The current source distinguishes simulation execution speed from model pace. UI speed changes should preserve trajectories after matched successful steps, whereas calendar integration at different historical paces may produce legitimate numerical differences.

### Matched historical pace experiment

**Identical restored world**

Fixture + complete recorded RNG state

```
<svg viewBox="0 0 320 36" width="100%" xmlns="http://www.w3.org/2000/svg"><path d="M160 0 V12 H32 V34 M96 12 V34 M160 12 V34 M224 12 V34 M288 12 V34" stroke="#8995a3" stroke-width="1.5" fill="none" /></svg>
```

**300 calendar years per arm**

300, 150, 60, 30 and 10 nominal cycles respectively, with actual elapsed time recorded.

| ID / Category | Metric and denominator                                                                                | Seed family                | Horizon                                              | Proposed target                                                |
| ------------- | ----------------------------------------------------------------------------------------------------- | -------------------------- | ---------------------------------------------------- | -------------------------------------------------------------- |
| PA-H01 · H    | Fixed-step count discrepancies / matched successful execution steps                                   | F-M, F-R                   | 100 model cycles                                     | 0                                                              |
| PA-H02 · H    | State differences attributable solely to UI execution speed / matched authoritative states            | F-M, F-R                   | Equal successful steps                               | 0 under the existing deterministic runtime contract            |
| PA-H03 · H    | Duplicate or missing completed annual operations / required scheduled operations                      | F-M, F-R                   | 300 calendar years                                   | 0 relative to documented pace semantics                        |
| PA-H04 · H    | Save/reload differences / matched state fields at the same pace                                       | F-M, F-R                   | Mid-run reload                                       | 0                                                              |
| PA-S01 · S    | Correct direction of established ecological responses / matched causal experiments at supported paces | F-L, F-M                   | Existing paired horizons                             | Preserve established scientific and causal contracts           |
| PA-G01 · G    | War incidence ratio relative to one-year pace, using realm-pair exposure                              | F-R                        | 300 calendar years                                   | **0.67–1.5×** at 2/5/10-year paces; **0.5–2×** at 30-year pace |
| PA-G02 · G    | Raid incidence ratio relative to one-year pace, using settlement exposure                             | F-R, F-W                   | 300 calendar years                                   | **0.67–1.5×** at 2/5/10; **0.5–2×** at 30                      |
| PA-G03 · G    | New technology acquisition rate ratio relative to one-year pace, per eligible lineage-year            | F-S, F-M                   | 300–1,500 calendar years                             | **0.67–1.5×** at 2/5/10; **0.5–2×** at 30                      |
| PA-G04 · G    | Daughter founding incidence ratio relative to one-year pace, per eligible donor-town-year             | F-M, F-A                   | 300 calendar years                                   | **0.67–1.5×** at 2/5/10; **0.5–2×** at 30                      |
| PA-G05 · G    | Median final population ratio relative to one-year pace, matched by seed                              | F-M, F-R                   | 300 calendar years                                   | **0.67–1.5×** at 2/5/10; **0.5–2×** at 30                      |
| PA-E01 · E    | First-divergence operation and subsequent trajectory distance                                         | F-M, F-R                   | First cycle through 300 years                        | Exploratory, no threshold                                      |
| PA-E02 · E    | Differences in extreme outcomes: extinction, collapse, rapid expansion and innovation                 | N-E, civilization fixtures | 300–1,500 years                                      | Exploratory, no threshold                                      |
| PA-E03 · E    | Difference in climate, evolution and research outcomes across geological acceleration modes           | N-E, N-V                   | Equal geological horizons with separate cycle counts | Exploratory, no threshold                                      |

**Owner approval required:** PA-G01–G05.

### Why these proposed bands matter

#### Historical pace distortion

Reported earlier observations at ten-year pace, not yet independently reproduced in this calibration suite.

The proposed band allows numerical variation while flagging major systematic distortion.

Do not compare raw event counts when the underlying opportunity for those events differs.

For war incidence, define exposure as the accumulated time during which unordered realm pairs are eligible to declare war. For research, use eligible lineage-years. For founding, use eligible donor-town-years.

Record raw calendar-year rates alongside the normalized ones so changes in the eligible populations cannot be hidden.

If the reference arm produces zero events, the rate ratio is undefined. Record both absolute rates and their difference. A zero denominator is not a successful calibration result.

The existing knockout provenance investigation remains separate and cannot be resolved by these new ranges.

---

## 9. CAL-07 — Integrated civilization and long-horizon emergence

**Central question:** Do the interacting systems collectively create histories worth observing?

This is where individual subsystem success becomes evidence of a coherent game.

A world could pass every local technology, ecological and settlement test while still producing monotonous histories or civilizations that stagnate permanently.

| ID / Category | Metric and denominator                                                                                                                   | Seed family                    | Horizon                              | Proposed target           |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------------------------------------ | ------------------------- |
| IN-H01 · H    | Violations of established state, save, identity and simulation invariants / all inspected checkpoints                                    | All N, civilization fixtures   | Entire run                           | 0                         |
| IN-H02 · H    | Authoritative state divergence after matched replay or save/reload / matched state fields                                                | N-E, F-M, F-R                  | 100, 500 and 1,000-cycle checkpoints | 0                         |
| IN-H03 · H    | Simulation-state differences caused solely by read-only observation / matched states                                                     | F-M, F-R                       | 100 years                            | 0                         |
| IN-H04 · H    | Contradictory recorded causes in sampled authoritative events / sampled verifiable events                                                | F-M, F-R                       | 500 years                            | 0                         |
| IN-G01 · G    | Established worlds producing substantive developments in at least three of five monitored domains / all eligible established worlds      | F-M, F-R                       | 300 years                            | **60–90%**                |
| IN-G02 · G    | Established worlds with at least one major reversal followed by meaningful recovery / all eligible worlds                                | F-M, F-W, F-R                  | 1,000 years                          | **20–60%**                |
| IN-G03 · G    | Established worlds experiencing at least one 100-year quiet or stagnant period / all eligible worlds                                     | F-M, F-R                       | 1,000 years                          | **10–40%**                |
| IN-G04 · G    | Established worlds retaining at least one viable civilization / all eligible starting worlds                                             | F-M, F-R                       | 1,000 years                          | **65–95%**                |
| IN-G05 · G    | Ten-minute observation sessions containing at least one substantive, explainable world development / eligible established-world sessions | Later physical-device playtest | 10 real minutes at approved pace     | **70–95%**                |
| IN-E01 · E    | Worlds producing autonomous civilization from an ordinary natural start / all N-E worlds                                                 | N-E, N-V                       | Staged natural-development horizon   | Exploratory, no threshold |
| IN-E02 · E    | Worlds with multiple independently developed sapient species / all natural-origin worlds                                                 | N-E, N-V                       | Staged natural-development horizon   | Exploratory, no threshold |
| IN-E03 · E    | Independent civilization pathways, technological divergence and cultural distinctiveness                                                 | N-E, N-V                       | Staged long horizon                  | Exploratory, no threshold |
| IN-E04 · E    | Frequency and severity of coupled ecological, economic and political collapses                                                           | F-M, F-W, F-R                  | 1,000 years                          | Exploratory, no threshold |
| IN-E05 · E    | Relationship between cognitive adaptations and successful survival or civilization outcomes                                              | N-E, N-V                       | Staged long horizon                  | Exploratory, no threshold |
| IN-E06 · E    | Historical event diversity, repeated causal patterns and persistence of meaningful consequences                                          | N-E, F-R                       | 1,000 years                          | Exploratory, no threshold |

**Owner approval required:** IN-G01–G05.

### Substantive world developments

For IN-G01, monitor these five domains:

A substantive development must correspond to an actual recorded state change, rather than a new banner describing an unchanged condition.

The exact classification and deduplication rules must be frozen before execution. The engineering pilot can verify whether the existing records support those definitions.

IN-G05 is deliberately separated from the headless calibration gate. It will require later player-facing qualification; a model-only test cannot establish that a human notices or understands the development.

---

# 10. Proposed Owner approval sheet

There are **24 proposed game-design targets** across the seven packages. They express a starting design philosophy: meaningful development without inevitable progress, sustainable worlds without guaranteed survival, and political activity without perpetual warfare.

## Design target decisions

Optional approval aid. Each decision applies to the G-category ranges in that package; it does not authorize implementation.

[Submit target decisions]

The actual register contains 28 G-category targets: three evolutionary, two ecological, four technology, four demographic, five political, five pace and five integrated. All remain proposed unless explicitly approved.

# 11. Engineering pilot — CAL-PILOT-001

The pilot has a different purpose from calibration.

**It qualifies the experiment apparatus, not the simulation balance.** Pilot results must not be used to move the target ranges until they match observed outputs.

## 11.1 Pilot inventory

I recommend four independently initialized natural worlds and two stochastic continuation seeds per selected fixture family.

| Experiment                                                | Runs or arms                                          | Model cycles |
| --------------------------------------------------------- | ----------------------------------------------------- | ------------ |
| Natural-origin Earth-like worlds                          | 4 × 300 cycles                                        | 1,200        |
| Extended natural runs, using two existing pilot worlds    | 2 × 700 additional cycles                             | 1,400        |
| Living, settled, mature and wartorn fixture continuations | 4 families × 2 seeds × 100 cycles                     | 800          |
| Historical pace comparisons                               | 2 matched seeds × 5 pace arms                         | 1,100        |
| Paired ecological disturbance and control                 | 2 seeds × 2 arms × 100 cycles                         | 400          |
| **Total**                                                 | **26 distinct arms, with two extended continuations** | **4,900**    |

Historical pace arms cover 300 calendar years each. The corresponding nominal cycle counts are 300, 150, 60, 30 and 10, totaling 550 cycles per matched seed.

Pilot natural worlds should include at least one environmentally varied world, recorded separately from the Earth-like group. If included within the four initial natural runs, that leaves three Earth-like runs and one variation; the pilot is too small to estimate survival probabilities in either group.

## 11.2 Preliminary execution cost

The repository provides some historical timing evidence:

| Historical fixture construction | Model years recorded | Recorded time | Approximate rate |
| ------------------------------- | -------------------- | ------------- | ---------------- |
| Living                          | 301                  | 157 s         | 0.52 s/cycle     |
| Realms                          | 1,541                | 913 s         | 0.59 s/cycle     |

These are historical fixture-generation measurements, not current post-SIM-FIX benchmarks. They are useful only as an initial planning anchor.

I propose budgeting an intentionally broader **0.5–2.0 seconds per model cycle** before the pilot establishes actual costs.

## Calibration execution cost estimator

Planning estimates only. Replace the assumed cycle cost with measured pilot performance.

Experiment batch

Engineering pilot — 4,900 cycles

50 natural seeds × 1,000 cycles

50 matched seeds × five historical paces

200 natural seeds × 1,000 cycles

---

Seconds per model cycle

**s**

> **Slider**
>
> Current value unavailable.
>
> **Range:** 0.25 to 3
>
> **Step:** 0.05

Concurrent workers

- 1
- 2
- 4\
  Current selection unavailable.

Additional overhead

**%**

> **Slider**
>
> Current value unavailable.
>
> **Range:** 0 to 100
>
> **Step:** 5

---

Total model cycles

Estimated worker-hours

# h

Idealized elapsed time with selected concurrency

# h

Actual elapsed time may be greater due to contention, memory pressure, uneven run lengths and checkpoint I/O.

Under the proposed cost assumptions, the pilot represents approximately **0.68–2.72 serial worker-hours before additional overhead**.

This is an estimate of future experimental execution cost, not an execution commitment or measured benchmark.

### Larger-run implications

| Experiment                                          | Model cycles | Serial cost at 0.5–2 s/cycle |
| --------------------------------------------------- | ------------ | ---------------------------- |
| Engineering pilot                                   | 4,900        | 0.68–2.72 h                  |
| 50-seed ecological/natural batch, 1,000 cycles each | 50,000       | 6.94–27.78 h                 |
| 50-seed historical pace comparison                  | 27,500       | 3.82–15.28 h                 |
| 50 seeds × 10,000 cycles                            | 500,000      | 69–278 h                     |
| 200 seeds × 1,000 cycles                            | 200,000      | 28–111 h                     |

The long natural-origin civilization study is likely to be the expensive part.

This is why I recommend staged horizons rather than immediately committing to hundreds of full evolutionary histories.

## 11.3 Pilot acceptance checks

| ID     | Required result                                                                               |
| ------ | --------------------------------------------------------------------------------------------- |
| CP-A01 | Every planned run appears in the manifest, including failed or incomplete runs.               |
| CP-A02 | Runtime satisfies GATE-RUNTIME-001 or is explicitly identified as an exploratory environment. |
| CP-A03 | Each run records exact source SHA, seed, initial state, switches and RNG information.         |
| CP-A04 | Calendar, geological and model-cycle horizons are measured independently.                     |
| CP-A05 | Instrumented and uninstrumented matched runs produce equivalent authoritative states.         |
| CP-A06 | Event collectors distinguish new events from pre-existing fixture history.                    |
| CP-A07 | Bounded ledgers or death archives cannot silently erase counted events.                       |
| CP-A08 | Every metric records its denominator, including zero-exposure and undefined cases.            |
| CP-A09 | Identical seed and environment reproduce the same measured output.                            |
| CP-A10 | Interrupting and resuming an experimental run does not duplicate or lose observations.        |
| CP-A11 | Raw observations and summary statistics can be regenerated consistently.                      |
| CP-A12 | Report actual CPU time, elapsed time, peak memory, checkpoint size and failure rate.          |
| CP-A13 | The complete pilot remains within a separately approved execution budget.                     |
| CP-A14 | No game-design range is altered to accommodate the pilot's observed results.                  |

**Pilot PASS means measurement readiness.** It does not mean that CAL-01–07 have passed.

---

# 12. Statistical qualification rules

## 12.1 Main calibration sample

After pilot qualification, use 50 independent seed replicates per selected experimental family.

I propose reserving a disjoint **25-seed validation set** for confirmation after any authorized changes. Where the intended precision or rare-outcome measurement requires more observations, expand the predefined main sample toward 200.

The validation set must not be consulted repeatedly while selecting or tuning a candidate.

Illustrative allocation:

### Seed separation

Engineering pilot

**Separate pilot manifest**

Main calibration

**50–200 seeds**

Reserved validation

**25 seeds initially**

Conceptual allocation; exact seed IDs and expansion policy must be committed before measurement.

### 12.2 How numerical ranges are judged

For a target such as 70–90% of worlds meeting a condition, the measured proportion alone is insufficient.

## Sampling uncertainty

Illustrative 95% Wilson interval for a world-level completion proportion.

Independent worlds

- 25
- 50
- 100
- 200\
  Current selection unavailable.

Observed completion rate

**%**

> **Slider**
>
> Current value unavailable.
>
> **Range:** 0 to 100
>
> **Step:** 1

Observed worlds meeting condition

# /

Estimated interval

# –%

For a proposed numerical distribution target:

- **PASS:** Adequate prespecified sample, complete coverage and uncertainty interval within the approved range.
- **FAIL:** Evidence supports a material departure from the approved target.
- **INCONCLUSIVE:** Uncertainty overlaps the target boundary, necessary observations are missing, or exposure is insufficient.
- **EXPLORATORY:** Results recorded without a predetermined passing threshold.

Upper gameplay bands represent desired diversity, not a requirement to create artificial failures. An unexpectedly successful ecology should be investigated rather than deliberately damaged.

Hard invariants are evaluated separately. One confirmed corruption, invalid transaction or determinism violation cannot be averaged away by 49 successful seeds.

For continuous metrics and matched comparisons, use seed-level confidence intervals or a predeclared bootstrap that resamples worlds or matched pairs, not individual tiles as though they were independent.

For time-to-event measurements, retain censoring. Extinction can be a competing event rather than ordinary censoring, because an extinct lineage can no longer reach the milestone.

## 12.3 Raw report requirements

Every metric should publish:

| Field            | Requirement                                                  |
| ---------------- | ------------------------------------------------------------ |
| Metric ID        | Stable register identifier                                   |
| Category         | H / S / A / G / E                                            |
| Scenario         | Exact seed family and configuration                          |
| Denominator      | Actual population or exposure at risk                        |
| Horizon          | Planned and actual elapsed time                              |
| Sample count     | Planned, started, completed, censored, failed                |
| Central tendency | Mean and median where appropriate                            |
| Variation        | Percentiles, extremes and uncertainty                        |
| Qualification    | PASS, FAIL, INCONCLUSIVE or EXPLORATORY                      |
| Evidence         | Raw records, analysis version and commit                     |
| Authorization    | Owner decision for G targets; protected decision for changes |

No missing runs should disappear from the denominator or the execution inventory.

# 13. Proposed delivery sequence

1. **Reference and simulation foundations**

   Complete GATE-RUNTIME-001 and SIM-FIX-001A/B.
2. **CALIBRATION-001 target freeze**

   Director reviews scientific and model-contract definitions. Owner approves or revises gameplay ranges.
3. **CAL-PILOT-001**

   Qualify instrumentation, clocks, seed identity, reporting and computational costs.
4. **CAL-02 / CAL-06**

   Prioritize the known ecology and historical-pace discrepancies.
5. **CAL-03 / CAL-04 / CAL-05**

   Establish civilization behavior following the two protected simulation fixes.
6. **CAL-01 / CAL-07**

   Expand into long natural-origin histories and integrated civilization.
7. **Independent validation**

   Apply the reserved seeds to any subsequently authorized correction. Preserve all pre-correction evidence.

This execution order is a proposal, not a change to the adopted CAL-01–07 structure. I recommend addressing the shorter, directly actionable experiments before committing extensive resources to long geological histories.

# 14. Official disposition

\# CALIBRATION-001 — AUDITOR DRAFT DELIVERY\
\
Authority: DIR-D109/D110. Host-free, specification only.\
\
Draft target register delivered for CAL-01…07 in the five adopted categories: hard invariants, scientific constraints, historical analogues, game-design targets and exploratory measurements.\
\
All measures identify their metric, denominator, seed family, observation horizon and proposed disposition. Game-design targets require Owner approval.\
\
Natural-origin runs are separated from artificially skill-seeded fixture continuations. Calendar years, geological years and successful model steps are recorded independently. Existing reference and knockout contracts remain unchanged.\
\
Proposed CAL-PILOT-001: four natural-origin pilot worlds, two extended continuations, fixture experiments, five-pace matched comparisons and paired ecological disturbance experiments; approximately 4,900 model cycles. Preliminary serial cost estimate 0.68–2.72 worker-hours before additional overhead, based on assumed 0.5–2 seconds per model cycle. Actual post-fix cost is unknown and must be measured.\
\
Main experimental batches: 50 independently identified seeds per selected family, expandable toward 200 under predeclared precision rules. Proposed separate reserved validation set: 25 seeds initially.\
\
Pilot qualification does not confer simulation acceptance. Numerical targets may not be fitted retrospectively to observed output.\
\
Execution remains held until GATE-RUNTIME-001 and SIM-FIX-001A/B qualify. No reference recut, simulation change, tuning or implementation authorized.\
\
PHONE-FIT Standard audit retains immediate priority on resubmission.\
\
— GPT-6.2, Independent Auditor\

## Limitations and decisions for review

The numerical gameplay ranges are my proposed starting design choices, not scientifically measured constants or previously approved requirements. Historical ranges are broad analogues, and some scientific measures require a dimensional or instrumentation audit before they can become executable gates.

The current simulation does not model every process needed for a full physical energy budget, individual demographic accounting or natural abiogenesis. Where those measurements cannot be supported, they must remain exploratory or explicitly unimplemented—not receive artificial passing credit.

No experiment was executed, no repository files were modified and no shared-host resources were used. I confirmed DIR-D110 in the director register. PHONE-FIT remains the priority when its resubmission is communicated.

**This is the foundation for evaluating the game we actually want:** worlds where evolution is consequential, intelligence emerges under suitable conditions, civilization grows through genuine accumulated knowledge, and histories differ for understandable reasons—not because they were scripted to reach the same ending.