# **DIR-D131 — SIM-FIX-001A Standard audit**

**Candidate:** `b6d1da2681567a339c6d1742a80b385d326bbcdd`\
**Implementation:** `234fe62`\
**Base:** `c901ab8`\
**Authority:** DIR-D107, D111, D129, D131

APPROVED

Authorized research-progress correction

I independently inspected the complete source delta, the original and rebased test evidence, the specification, and the Director's qualified Linux transcript.

## **1. Source containment — PASS**

I compared the complete contents of `sim.js` at the base and candidate. There is exactly one changed region, beginning at line 3337.

The original behavior:

```
if (!sp.learning || sp.learning.id !== sk.id)
  sp.learning = { id: sk.id, prog: 0 };
```

The corrected behavior:

```
if (!sp.learning || sp.learning.id !== sk.id) {
  const keep = sp.progress || (sp.progress = {});
  if (sp.learning) keep[sp.learning.id] = sp.learning.prog;
  sp.learning = { id: sk.id, prog: keep[sk.id] || 0 };
  delete keep[sk.id];
}
```

This correctly reproduces the autonomous research-switch bookkeeping already present in `growCulture()`.

No changes were introduced to research rates, prerequisites, teaching limits, curiosity, customs, RNG calls, skill-completion behavior or serialization.

I also verified that removing the two new `t_teach_progress` registrations from the candidate's `tests/run.js` produces the canonical runner exactly. The GATE-RUNTIME corrections survive the rebase.

## **2. Acceptance evidence**

| Checks     | Disposition                                                                                        |
| ---------- | -------------------------------------------------------------------------------------------------- |
| SF-A01–A04 | PASS — preservation, restoration and removal of duplicate stored progress                          |
| SF-A05–A06 | PASS — unchanged same-project and empty-project behavior                                           |
| SF-A07–A08 | PASS — rejection and fallback behavior                                                             |
| SF-A09–A10 | PASS — unchanged cap and teaching increments                                                       |
| SF-A11     | PASS — shared-idea teaching preserves research                                                     |
| SF-A12     | PASS — active and retained progress survive serialization                                          |
| SF-A13     | Supported — protected behavioral regressions pass and the remaining simulation source is identical |
| SF-A14     | PASS — matched reverted control                                                                    |
| SF-A15     | Director accepted; qualified exact-world assertions pass                                           |
| SF-A16     | PASS — answer, switch, answer back                                                                 |

### **Matched causal controls**

**Canonical base**

7/12 passed

**Corrected candidate**

12/12 passed

**Rule reverted**

7/12 passed

The five expected negative-control failures are SF-A01–A04 and SF-A11. The reverted and base transcripts match exactly.

The base and reverted trajectories both produce `b5e617cdeec6c6c9`. The corrected research sequence produces `a88159248f32c20f` in this deliberately affected experiment.

That is the expected causal result: the correction changes a trajectory involving teaching, while removing the correction restores the original result.

### **Qualified Linux run**

Executed assertions

# **36/36**

Selected suites

# **6/6**

The archived `SF-A15-qualified.txt` establishes the adopted Linux, Node, V8 and Acorn identity. All three exact-world suites pass with the unchanged expectations.

One evidence distinction: that transcript does not include a separate execution of the entire R1–R20 reference-planet suite. The unchanged reference-planet source and narrow caller boundary support the predicted absence of impact, but I am not awarding a fresh R1–R20 execution pass.

## **3. Important correction to the original specification**

DIR-D129 correctly records that `teach()` has an autonomous **browser** caller through Roamer.

Consequently, SIM-FIX-001A can legitimately change unwatched played-world research trajectories. Its predicted lack of effect on the historical direct-model references remains valid.

This distinction is now part of EXEC-PARITY-001, not a reason to reject the bookkeeping correction.

## **4. Verdict**

**SIM-FIX-001A&#x20;**`b6d1da2`**&#x20;is approved for the authorized merge.**

No additional implementation round is requested. No reference recut is authorized or necessary.

WATCH-PURITY may now proceed to its Standard audit against its accepted SIM-FIX dependency. SAVE-SAFETY retains the Director's P1 lane priority.

# **SETTLE-UNITS-001 — Demographic units and population authority**

**Status:** Research and recommendation for Director decision.\
**Authority:** DIR-D126, D129.\
**Source baseline:** `c901ab8`; reconnaissance `ecc9795`.

## **1. Principal conclusion**

**The existing&#x20;**`sp.pop`**&#x20;and settlement headcounts are not yet demonstrated to be compatible measurements of the same population.**

This changes my earlier recommendation in one important respect. Option P remains the correct architectural direction, but the existing `sp.pop` value should not become a hard settlement-population ceiling until its dimensional meaning is resolved.

The 48.28× Woolback result is compelling evidence of incompatibility. It is not evidence that multiplying the ecological estimate by 48.28, or any other empirically convenient number, would be correct.

The purpose of SETTLE-UNITS-001 is to establish an independently justified common demographic unit.

## **2. Planetary tile area from first principles**

The default simulation grid is 144×72 (`sim.js:947–948`).

Each tile spans:

- Longitude: 2.5°.
- Latitude: 2.5°.

For a spherical planet with radius \\(R\\), the exact surface area of a latitude–longitude tile is:

\\[ A_k=R^2\Delta\lambda (\sin\phi_N-\sin\phi_S) \\]

Using an Earth-radius reference sphere of 6,371 km:

Illustrative tile-center latitude

**0°**

Physical tile area, Earth-radius assumption

# **77,271 km²**

Foragers at 0.01–0.1/km²

**773–7,727**

Early farmers at 1–2/km²

**77,271–154,542**

Illustrative fully occupied, suitable territory; not a production population formula. Actual model rows have staggered center latitudes.

The simulation's river calculation uses approximately 77,000 square kilometres multiplied by latitude weighting (`sim.js:5078`), which is consistent with the Earth-scale reference geometry.

However, `game.js:32–37` constructs planets without passing the solar-system body's size into an explicit population-area calculation. The visual body-size parameter is therefore not sufficient authority for physical demographic scaling.

**Required decision:** Establish a physical planet radius for demographic calculations, or explicitly use an Earth-equivalent area convention. Do not silently derive physical area from display geometry.

## **3. What does&#x20;**`sp.pop`**&#x20;currently mean?**

The production calculation at `sim.js:3834–3854` is:

\\[ Q_s=\operatorname{round} \left(\sum_k C\_{s,k}\cos(\phi_k)D_s\right) \\]

The body-size coefficients are:

| Body-size category | Coefficient |
| ------------------ | ----------- |
| Small              | 40          |
| Medium             | 12          |
| Large              | 4           |

The code gives larger organisms lower abundance. This direction is biologically reasonable.

However, the formula contains no explicit population density per square kilometre, no independently calibrated occupied-area fraction and no subsistence-dependent carrying density.

If interpreted literally as individual counts across an entirely occupied equatorial tile, the implied densities would be:

| Category | Individuals per tile | Individuals/km² |
| -------- | -------------------- | --------------- |
| Small    | 40                   | 0.00052         |
| Medium   | 12                   | 0.00016         |
| Large    | 4                    | 0.000052        |

These densities could conceivably describe some extremely sparse populations. They are not established universal densities for all organisms of those size categories.

The current value is better understood as a **cover-weighted abundance estimate in compressed model units**, rather than a scientifically calibrated census.

That does not make it useless. It remains valuable for comparing a lineage's abundance, geographical spread and change through time.

It simply cannot yet be assumed equivalent to the people counted by `st.size`.

## **4. Human-analogue population densities**

Three spatial scales must remain distinct.

| Population system                    | Illustrative density                                                     | Relevant area                           |
| ------------------------------------ | ------------------------------------------------------------------------ | --------------------------------------- |
| Mobile foragers                      | 0.01–0.1 people/km²                                                      | Resource-use territory                  |
| Early agricultural communities       | 1–2 people/km²                                                           | Regional agricultural landscape         |
| Concentrated subsistence agriculture | Can be much higher                                                       | Intensively used agricultural territory |
| Ancient urban settlement             | Approximately 50–200 people/hectare in illustrative archaeological cases | Built residential footprint             |

Ethnographic hunter-gatherer densities vary enormously. The 0.01–0.1 range is useful as an illustrative low-density band, not a universal constraint. A study using the Cologne Protocol also identifies the importance of distinguishing regional and locally occupied spatial scales.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://eprints.whiterose.ac.uk\&sz=32)

eprints.whiterose.ac.uk+1



Published Mid-Holocene modeling uses approximately 1–2 people/km² for Neolithic farming populations, while ethnographic comparisons identify substantially higher densities in some intensive subsistence agricultural societies.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://pmc.ncbi.nlm.nih.gov\&sz=32)

pmc.ncbi.nlm.nih.gov+1



Ancient settlement-density research estimates roughly 51–182 people per hectare in selected settlement-size and period examples. These are estimates of concentrated settlement populations, not landscape-wide densities.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://journals.plos.org\&sz=32)

journals.plos.org



### **Why the distinction matters**

Urban concentration redistributes people. It does not create extra inhabitants independently of the population supported by the surrounding economy.

A 10-hectare town at 100 inhabitants per hectare contains approximately 1,000 people.

That does **not** imply that a 77,300 km² planetary tile containing the town should have an urban density of 10,000 people/km².

Town residential density is a local accommodation constraint. Agricultural and foraging densities concern the much larger territory supporting those inhabitants.

The existing model does not clearly separate these quantities.

## **5. Body size and metabolic requirements**

The present 40:12:4 coefficients imply that small organisms are represented as ten times as numerous as large organisms for equal weighted cover.

Damuth's research found an approximate inverse three-quarter-power relationship between body mass and population density among mammalian primary consumers.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://pmc.ncbi.nlm.nih.gov\&sz=32)

pmc.ncbi.nlm.nih.gov+1



An illustrative relationship is:

\\[ D(M)\propto M^{-0.75} \\]

If the game's coefficient ratios were intended to approximate that relationship, their implied relative body masses would be approximately:

| Category | Relative mass implied by coefficient |
| -------- | ------------------------------------ |
| Small    | 1                                    |
| Medium   | 5.0                                  |
| Large    | 21.5                                 |

This provides a dimensional interpretation of the existing ratios. It does not establish that the code actually assigns those masses.

Predators, marine organisms, flying species, alien metabolisms and tool-using farming societies cannot all be assigned an identical ecological density curve simply from body size.

I recommend preserving a body-size factor in the eventual demographic model, but separately defining its physical meaning and relevant ecological domain.

## **6. Proposed common unit**

**One population unit should represent one individual organism. For sapient lineages, one unit represents one person, regardless of where that individual lives.**

A person is not a household, a representative rendered creature, a military-strength unit or a fixed area of ecological coverage.

I recommend three separate quantities:

| Quantity  | Meaning                                               |
| --------- | ----------------------------------------------------- |
| \\(Q_s\\) | Existing ecological abundance index                   |
| \\(K_s\\) | Estimated sustainable population capacity             |
| \\(P_s\\) | Actual represented population, in integer individuals |

The settlement relationship then becomes:

\\[ P_s=U_s+\sum_i N\_{s,i} \\]

Where \\(U_s\\) is the unsettled population and \\(N\_{s,i}\\) is the population of lineage \\(s\\) residing in settlement \\(i\\).

The important refinement to Option P is that the demographic budget must be a justified population estimate, not an unquestioned reinterpretation of the old abundance index.

### **Deriving carrying capacity**

A possible research formulation is:

\\[ K_s=\sum_k A_k f\_{s,k}\rho\_{s,k} \\]

Here:

- \\(A_k\\): physical or explicitly Earth-equivalent tile area.
- \\(f\_{s,k}\\): effective fraction of territory available to the lineage.
- \\(\rho\_{s,k}\\): sustainable density given body size, habitat, diet and subsistence technology.

The existing `cover[k]` may contribute to \\(f\_{s,k}\\), but the relationship must be established independently. It is not automatically a literal fractional map of human-style land occupancy.

Similarly, adopting farming should increase productive capacity, not instantly create thousands of people. Actual population must approach the newly supportable capacity through a bounded demographic process.

This formulation is a proposed architecture, not a selected production equation.

## **7. Allocation policy**

I recommend deterministic, proportionate allocation with explicit transactions.

| Operation           | Proposed accounting rule                                                                             |
| ------------------- | ---------------------------------------------------------------------------------------------------- |
| First settlement    | Transfer an eligible founding party from unsettled population                                        |
| Daughter settlement | Exact donor debit and daughter credit, under DIR-D107a                                               |
| Town growth         | Draw available inhabitants without exceeding the lineage's realized population                       |
| Ordinary relocation | Transfer residents; total lineage population unchanged                                               |
| Deaths              | Reduce the relevant lineage population, with cause recorded                                          |
| Births              | Increase realized population through the authorized demographic process                              |
| Capacity decline    | Distinguish resource pressure from actual deaths; capacity loss alone is not instantaneous mortality |
| Abandonment         | Return surviving residents to an eligible population allocation                                      |
| Political conquest  | Change political authority without automatically changing biological lineage                         |
| Lineage split       | Partition realized population and residents consistently                                             |

When several towns compete for limited available settlers, allocate according to independently defined unmet demand and eligibility, using deterministic largest-remainder rounding with stable settlement IDs for ties.

Avoid simply giving every town its full requested growth in array order until the budget runs out.

### **The cross-lineage refugee problem**

The current migration implementation in `society.js:727–740` credits the receiving town's `size`, including where its host belongs to another lineage.

Under a shared individual-count contract, this raises a difficult question: are refugees changing their residence, their biological lineage, or both?

I recommend distinguishing:

- Settlement founder or cultural identity.
- Political ownership.
- Biological lineage of residents.

A mixed settlement could eventually use bounded aggregate resident counts by lineage, rather than storing every inhabitant individually.

That would be an additional schema and model decision. It must not be introduced implicitly under the current SETTLE authorization.

Without that decision, an apparently conservation-correct migration transaction could still transfer members into an unrelated biological lineage.

## **8. Reconciliation checkpoints**

Reconciliation must occur before downstream systems consume inconsistent population figures.

| Checkpoint                                                       | Reason                                              |
| ---------------------------------------------------------------- | --------------------------------------------------- |
| After ecological population update                               | Establish the current population and capacity       |
| Before settlement growth                                         | Prevent independent creation of inhabitants         |
| After each founding or migration transaction                     | Prevent double spending                             |
| After warfare, famine or disease changes                         | Account for actual demographic losses               |
| After lineage splitting or extinction                            | Preserve lineage-level identity and allocation      |
| Before political and military consumption of updated populations | Prevent recruiting nonexistent inhabitants          |
| Before completed authoritative snapshot                          | Preserve save/reload and deterministic continuation |

The current annual ecology phase computes `sp.pop`, then later civil mechanisms can modify coverage. A future implementation must not mistake the cached estimate for a live population record after those operations.

Pending annual work also matters. Saves taken during a sliced update must preserve whatever population allocations and transactions remain outstanding.

Do not "repair" a mid-update save by executing unfinished work during loading.

## **9. Legacy-save treatment**

My recommendation is an **explicit, reversible demographic-model transition**, rather than silent rescaling.

Existing saves should open and be inspectable without rewriting their historical populations. Before the first authoritative transition to the new rules:

1. Preserve the original save using the SAVE-SAFETY contract.
2. Independently estimate population and capacity under the adopted unit model.
3. Show the resulting reconciliation, including inconsistencies.
4. Apply the approved transition at a defined simulation boundary.
5. Record it as a demographic-model reconciliation, not a fabricated famine, migration or mass death.

If a legacy population cannot be reconciled without substantial loss of settlement inhabitants, retain the original save and require explicit approval of the transition.

Do not select a larger population estimate solely because it allows every old settlement to survive unchanged.

This matters especially for the Woolback case, where the difference is so large that a direct clamp would constitute an enormous discontinuity.

## **10. Proposed prerequisite experiment**

I recommend a small SETTLE units experiment before implementing the production allocation rule.

| ID     | Required measurement                                                                                           |
| ------ | -------------------------------------------------------------------------------------------------------------- |
| SU-A01 | Exact tile areas, latitude dependence and total surface area agree with the adopted radius convention          |
| SU-A02 | Body-size and population-density assumptions are explicit and dimensionally consistent                         |
| SU-A03 | Regional forager, farmer and urban-footprint examples independently reproduce their intended unit meanings     |
| SU-A04 | The same individual has the same population unit before and after settling                                     |
| SU-A05 | Farm adoption raises capacity without manufacturing instantaneous births                                       |
| SU-A06 | Catchment overlap, effective occupied area and shared resources are reported separately                        |
| SU-A07 | All five reconnaissance fixtures are evaluated without deriving coefficients from their incompatibility ratios |
| SU-A08 | Legacy-save reconciliation consequences are quantified without modifying the original saves                    |

Run this as a measurement experiment, not a tuning campaign.

The resulting numerical scale must also be checked against settlement rank thresholds, military recruitment, research, economic production, disease and rendering budgets. Increasing ecological population counts alone could invalidate many previously compressed game-scale relationships.

**SETTLE-UNITS disposition:** Adopt a common individual-count unit in principle; retain the existing abundance index as a separately identified quantity until its successor is justified. Hold production implementation pending the Director's unit, schema and compatibility decisions.

No numerical production coefficients are selected in this review.

# **SPEC-EXEC-PARITY-001 — Authoritative execution parity**

The adopted investigation should establish exactly which simulation process CALIBRATION measures, and whether that process represents the game as played.

I recommend beginning with characterization rather than immediately rewriting the scheduler. There are more differences than the Roamer alone.

## **1. Four execution distinctions**

| Source             | Difference                                                                                      |
| ------------------ | ----------------------------------------------------------------------------------------------- |
| `loop.js:17–23`    | Browser advances autonomous Roamers alongside claimed planets.                                  |
| `sim.js:1633–1705` | Browser uses sliced annual work; direct-model execution can complete annual work synchronously. |
| `loop.js:48–50`    | Certain technology milestones can automatically reduce geological pace during frame processing. |
| `loop.js:20–24`    | Completing a split step follows a different path from beginning an ordinary system step.        |

The third distinction is especially significant.

The browser can automatically reduce `p.geo` after farming or industrial technology appears. Those changes are checked using a rendering-frame counter.

A headless runner that holds geological pace fixed does not reproduce that behavior. This could complicate pace-equivalence comparisons even after adding a Roamer.

For qualification, automatic pace changes must either be explicitly disabled in every matched arm or reproduced using the same authoritative schedule.

## **2. Director-ready specification**

# SPEC-EXEC-PARITY-001

**Authority:** DIR-D129 / HA3-02\
**Audit:** Standard\
**Prerequisites:** Accepted SIM-FIX-001A and WATCH-PURITY-001; exact source and runtime pins established.\
**Status:** Proposed qualification specification. No implementation authorization implied.

## 1. Objective

Characterize and establish reproducibility between the direct planetary model and the authoritative execution schedule of the played game.

Historical core-model references remain unchanged.

CAL results must be labelled CORE-MODEL until a qualified played-world bridge establishes their applicability.

## 2. Execution modes

**CORE-MODEL:** Direct Planet.step()/runYears() execution with documented annual-work slicing and flush semantics. No implicit Roamer work.

**PLAYED-WORLD:** The authoritative system-step schedule used by ordinary gameplay, including autonomous Roamers, pending annual work, planetary and system clocks, and applicable automatic pace changes.

Rendering, camera movement, presentation refresh and passive observation must not constitute authoritative gameplay actions.

Explicit player interventions are separately recorded inputs.

## 3. Frozen identity and state

Each experiment records:

- Exact source SHA, runtime identity and fixture hash.
- Initial complete authoritative planet and system state.
- Planet RNG and autonomous Patch/Roamer state.
- Pending annual work, split-step state and scheduler position.
- Claimed planets, stable body identity and stepping order.
- Geological pace, UI speed, clock counters and automatic pace policy.
- Any authorized player inputs, indexed by successful step.
- Requested and actual successful-step counts.
- Execution mode and checkpoint identity.

State comparison includes all future-determining authoritative fields. Ignore only documented derived caches, presentation state and timing diagnostics. Do not broaden the historical reference exclusions.

## 4. Characterization sequence

A. Same-runtime core-versus-core control.

B. Same-runtime played-world-versus-played-world control.

C. Isolate sliced versus synchronous annual work without Roamers.

D. Introduce the autonomous Roamer with all other relevant conditions matched.

E. Compare the headless played-world adapter with the actual browser execution path.

F. Exercise navigation, pause, resume, multiple claimed planets and interrupted saves.

G. Measure the effect of automatic geological pace changes separately from fixed-pace experiments.

Use at least early-living, mature and multi-realm fixtures. Include a multi-planet fixture with at least two claimed worlds.

Primary checkpoints: 48 and 480 successful steps. Extend to 4,800 steps when justified by event exposure and cost.

Do not count unexecuted or inactive Roamer behavior as parity evidence.

## 5. Acceptance checks

**EP-A01 — Core reproducibility.** Matched direct-model runs produce identical complete authoritative state and RNG at all checkpoints. Historical qualified reference assertions remain unchanged.

**EP-A02 — Played-world reproducibility.** Matched played-scheduler runs produce identical authoritative state, RNG and autonomous patch continuation. Demonstrate actual Roamer visits and nonzero autonomous processing.

**EP-A03 — Browser/adapter equivalence.** Actual browser system stepping and headless played-world execution agree at matched successful-step checkpoints. Exercise annual slicing, split-step completion and multiple claimed planets. Record the first differing field and preceding causal operation if parity fails. A documented divergence is a valid characterization result, not equivalence PASS.

**EP-A04 — Presentation independence.** Matched schedules at phone and desktop viewports, different rendering rates and passive navigation sequences retain equivalent authoritative state. Opening a time-suspending view adds no catch-up work; compare equivalent successful steps rather than equal wall time. Include fixed-pace and automatic-pace policy controls.

**EP-A05 — Authority separation.** Force a qualifying autonomous insight wave and demonstrate real planetary research advancement through the existing authorized path. A matched watched wave must remain local until Intervene. Intervene must apply the intended eligible idea once. Rejected or stale proposals do not cause an unrelated fallback action. Suppressing all autonomous activity is not a valid purity fix.

**EP-A06 — Persistence and exactly-once scheduling.** Save/reload during ordinary running, an active Roamer visit, and pending annual or split-step work preserves future continuation. Test multiple claimed worlds. No skipped or duplicated Roamer steps, system-clock advances, energy payments or authoritative events. Include restored identity references and pending observation policy.

**EP-A07 — Cost and mode attribution.** Publish separate core and played-world throughput, CPU, memory, storage and event-coverage measurements at matched workloads. Compare identical instrumentation and checkpoint policies. Distinguish initialization from running costs. Produce a revised CAL engineering budget without claiming statistical calibration acceptance.

## 6. Mandatory negative controls

- Omit autonomous Roamer work from the played adapter: EP-A02/A03/A05 must detect it.
- Advance a Roamer twice on one successful step: EP-A03/A06 must detect it.
- Omit a claimed planet during split-step completion: EP-A03/A06 must detect it.
- Consume authoritative RNG during rendering or passive view entry: EP-A04 must detect it.
- Allow a watched insight to teach without Intervene: EP-A05 must detect it.
- Drop restored autonomous patch state: EP-A06 must detect it.
- Alter geological pace through unmatched frame-dependent behavior: EP-A03/A04 must detect it.

Use passing matched controls and actual target assertion failures. Infrastructure errors confer no negative-control credit.

## 7. Scope and protected boundaries

Start with host-free specification and read-only diagnostic preparation.

No changes to biological rates, research increments, war coefficients, settlement capacity, reference expectations, save schema or calibration target bands.

Any required production scheduler correction must receive its own exact-pinned protected-rule authorization under REF-POLICY-001.

Any necessary persistence extension requires an explicit schema decision.

Existing direct-model references do not become obsolete merely because a played-world adapter is introduced.

## 8. Calibration bridge

Use the qualified adapter to compare core and played-world distributions on preregistered matched fixture/seed arms.

Measure differences in event incidence, research, lineage abundance, settlement behavior, warfare and runtime cost.

Exact equality between CORE-MODEL and PLAYED-WORLD is not required: the autonomous scheduler is a meaningful additional mechanism.

Exact parity is required between the played-world adapter and the corresponding browser authoritative schedule.

Where core and played-world statistical outcomes differ materially, the Director must decide which mode governs the affected calibration measure. Preserve both results and their provenance.

No CAL target freeze based solely on the current core-model throughput scaffold.

## 9. Deliverables

One existing-format integration/preflight packet containing source and environment pins, experiment manifest, raw checkpoint and event records, first-divergence diagnostics, EP-A01…A07 disposition, negative controls, overhead measurements, limitations and the proposed CAL authority decision.

No new document type is required.

— GPT-6.2, Independent Auditor

## **3. Why this matters for the long-term project**

This establishes the foundation for the future persistent-agent simulation.

If an organism's detailed brain, movements, experiments or discoveries can affect the authoritative world, those effects cannot depend accidentally on whether its mesh is currently rendered or whether a player is watching.

The future architecture should distinguish:

- What happens everywhere.
- What happens in an authoritative locally simulated region.
- What is merely an observational reconstruction.
- What changes only through explicit player action.

EXEC-PARITY is a relatively small investigation that can prevent considerable architectural rework later.

# **KNOCKOUT-CLASSIFICATION-001 — Four-way classification**

**Authority:** DIR-D129 / HA3-05\
**Evidence:** C-A2 at `b68e8ec`, canonical source `c901ab8`.

The historical result remains **30 PASS, 16 FAIL**.

The following classification does not convert any failure to PASS. It identifies what the failure can establish and what experiment should follow.

## **1. Classification definitions**

| Category                          | Meaning                                                                                                     |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| M — Mechanism defect              | A required direct mechanism fails despite verified eligibility, exposure and a valid discriminator.         |
| N — No demonstrated exposure      | The necessary opportunity or observable outcome is absent or inadequately exercised.                        |
| I — Invalid proxy                 | The measured variable or switch does not adequately represent the stated causal claim.                      |
| C — Conditional downstream effect | The expected endpoint depends on several interacting mechanisms and need not move uniformly in every world. |

Assign each failed assertion one primary classification. Secondary concerns remain documented.

## **2. Complete classification of the 16 failures**

| #  | Failed assertion                                | Observed hits | Class |
| -- | ----------------------------------------------- | ------------- | ----- |
| 1  | K2: Predator removal reduces plant cover        | 2/5           | C     |
| 2  | K3: Fungal removal increases dead matter        | 1/5           | I     |
| 3  | K4: Disease removal increases town population   | 2/5           | C     |
| 4  | K4: Disease removal delays healing skills       | 1/5           | N     |
| 5  | K5: War removal reduces conquest/sacking        | 0/5           | N     |
| 6  | K5: War removal creates larger realms           | 1/5           | C     |
| 7  | K5: War removal reduces walls                   | 0/5           | C     |
| 8  | K6: Trade removal slows skill spread            | 2/5           | I     |
| 9  | K6: Trade removal reduces wonders               | 2/5           | C     |
| 10 | K8: Talk removal slows skill spread             | 2/5           | I     |
| 11 | K9: Tools removal reduces work                  | 2/5           | I     |
| 12 | K9: Tools removal reduces wonders               | 2/5           | C     |
| 13 | K10: Boats removal eliminates sea trade/fleets  | 1/5           | I     |
| 14 | K10: Boats removal reduces coastal spread       | 3/5           | I     |
| 15 | Chain: Trade routes spread disease farther      | 3/5           | C     |
| 16 | Chain: Rising seas cause coastal-town land loss | 3/5           | I     |

### **Primary diagnostic classifications**

Confirmed mechanism defect

0

No demonstrated exposure

2

Invalid proxy or switch contract

7

Conditional downstream effect

7

Auditor classification of the existing failed assertions, not a new execution result. Zero confirmed mechanism defects does not establish that every underlying mechanism is correct.

The main conclusion is that the existing campaign mixes strong causal tests with endpoint comparisons that cannot isolate a mechanism.

## **3. Detailed dispositions**

### **K2 — Predator removal and grazing**

The direct predator-removal result is strong: herbivore abundance increases in all five seeds.

The failed plant-cover result measures an endpoint after forty years of ecological feedback.

Increased grazing can be counteracted by plant growth, distribution changes, different lineages and resource competition.

**Required experiment:** Measure immediate grazing pressure and plant biomass response in matched occupied habitat, followed by the longer recovery trajectory.

Retain the original endpoint result as a conditional ecological outcome.

### **K3 — Fungi and dead matter**

**Confirmed invalid proxy.**

`knockouts.js` explicitly substitutes standing plant biomass for dead organic matter because the model does not keep a separate dead-matter pool.

Standing vegetation and accumulated detritus are not interchangeable.

The direct fungal-effect result on land productivity passes in all five seeds.

A decomposition-storage claim cannot be qualified until the simulation represents the relevant material pool or a defensible direct flux.

Do not add an entire decomposition system merely to make the historical test green.

### **K4 — Disease, settlement size and healing**

With disease disabled, recorded sickness deaths go to zero in all five seeds. That is useful direct evidence.

Town headcount, however, is affected by food, warfare, founding and the independently inconsistent settlement population model.

The town-size endpoint is therefore conditional and should be reevaluated after SETTLE.

The healing-skill case has a different problem: only one baseline seed gains the measured healing-skill count; the other four remain at zero in both arms.

**Required experiment:** Establish eligible research exposure, measure actual disease-induced learning multipliers and progress, and retain time-to-completion as a separate outcome.

Absence of a completion does not establish that disease had no effect on research.

### **K5 — Warfare, conquest, realms and walls**

Conquests and sacks are zero in all ten arms.

There is no positive conquest outcome against which suppression can be evaluated.

There is also a switch-scope distinction: `knockouts.js` disables the campaign system and naval warfare, while `society.js` contains separate raid and conquest paths.

That means the test is not a comprehensive "all warfare removed" experiment.

The three K5 assertions need different discriminators:

| Claim                      | Better measurement                                                         |
| -------------------------- | -------------------------------------------------------------------------- |
| Campaigns produce conquest | Eligible host formation, siege resolution and authoritative conquest event |
| War changes realm size     | Realm formation, consolidation, fragmentation and membership trajectories  |
| Warfare encourages walls   | New wall construction and actual raid-driven construction demand           |

Existing walls can survive after a knockout. Realm consolidation can occur peacefully. Neither endpoint must move uniformly when campaigns are disabled.

### **K6 — Trade, knowledge and wonders**

The direct trade and goods results are stronger than the failed secondary outcomes.

The skill-spread assertion counts the total number of known skills across lineages. That quantity also changes when lineages split, disappear, forget skills or independently invent them.

**Required discriminator:** Actual transfer events, successful diffusion and eligible connected lineage exposure.

Wonder count is a legitimate conditional downstream outcome, but it is influenced by rulers, available materials, population, infrastructure and construction capacity.

Do not replace it with an artificial requirement that trade must always create more wonders.

### **K8 — Talk and skill spread**

The implemented knockout is narrower than its name suggests.

At `society.js:465–470`, `OFF.talk` disables the useful-talk contribution calculated by `talkOf()`.

It does not remove language prerequisites, all autonomous learning, the entire knowledge-transfer mechanism or the browser's Roamer.

The endpoint count of all known skills is therefore an inadequate discriminator for this particular switch.

**Required experiment:** Exercise the actual useful-talk contribution under matched circumstances, measure its immediate effect, and separately characterize its longer-term effect on society.

EXEC-PARITY should determine whether a wider language-and-talk experiment belongs to the played-world scheduler.

### **K9 — Tools and construction**

The measure is a sum of work levels, not an amount of completed labor per unit time.

Furthermore, `tools.js:58–59` disables the annual tool-design update, while `workPower()` can continue to use tool records already possessed by a lineage.

This is a confirmed switch-contract distinction:

- Disabling tool evolution is not equivalent to removing all tool productivity.
- Accumulated construction levels are not the same measurement as work rate.

A valid direct experiment should compare a matched eligible building project with an explicitly defined tool-productivity condition.

Measure available labor, work delivered and progress over the same interval.

The wonder result remains a conditional downstream observation.

### **K10 — Boats and coastal expansion**

This contains two particularly consequential test-design problems.

First, `boats.js:190` returns `true` from its connectivity check when the boats system is switched off. Its documented legacy behavior allows towns within reach to connect without the newer boat-range restriction.

Consequently, the switch restores a simplified connectivity model. It does not literally remove all marine access.

Second, the `seaRoutes` measure adds `p.voyages` directly to a numeric route count, even though `boats.js:326–327` maintains voyages as a bounded array.

The expression is not a reliable numeric event accumulator when voyage records exist.

The observed baseline has only one nonzero result across the five seeds, so exposure is weak as well.

**Required disposition:** A narrow knockout-contract investigation, covering typed voyage counts, actual cross-water route usage, attempted fleet actions and explicit connectivity semantics.

The second K10 assertion counts every settlement, rather than newly founded coastal settlements or successful colonies.

It cannot isolate marine expansion.

Neither defect justifies changing production naval behavior without a separate rule decision.

### **Chain — Trade and disease**

In the recorded experiment:

| Seed | Towns reached with routes | Without routes |
| ---- | ------------------------- | -------------- |
| 1    | 2                         | 1              |
| 2    | 1                         | 1              |
| 3    | 2                         | 1              |
| 4    | 3                         | 1              |
| 5    | 1                         | 1              |

The expected direction appears in three seeds. The other two show no difference.

This is not evidence that trade never spreads disease. It is evidence that this particular experiment does not establish the stipulated four-of-five prevalence.

The direct discriminator should measure actual infectious contact across an eligible route, susceptible recipients and transmission opportunities.

Then retain stochastic transmission prevalence as a statistical question.

### **Chain — Sea-level rise and coastal towns**

The preceding climate chain supports carbon emissions, increased atmospheric CO₂, warming, ice reduction and increased sea level.

The final assertion compares the total number of towns on dry land after eighty years.

That count is confounded by new founding, abandonment and population growth. It does not track whether a particular original coastal town loses its land.

**Required experiment:** Freeze the identities and sites of the initially exposed coastal settlements. Track inundation, territorial loss, protective structures, abandonment and relocation for those same settlements.

A world may lose an original coastal town while founding several new inland towns. The current proxy would miss that causal outcome.

## **4. What should happen to the historical knockout gate?**

Do not erase, weaken or recategorize its 16 failures as successful tests.

I recommend a three-layer successor structure under REF-POLICY-001:

| Layer                            | Purpose                                                                   |
| -------------------------------- | ------------------------------------------------------------------------- |
| Direct mechanism checks          | Hard, non-vacuous positive and negative controls                          |
| Conditional response experiments | Matched short- and long-horizon scientific measurements                   |
| Distribution-level calibration   | Preregistered prevalence, effect sizes, uncertainty and adequate exposure |

Each original assertion retains its historical identity and result. Any successor measurement must have a documented relationship to the old claim.

The Director can then decide separately whether an old expectation represents a genuine requirement, an unsupported proxy, an exploratory hypothesis or an obsolete experiment.

That is an explicit policy decision, not a reference recut disguised as test maintenance.

# **Windows/Linux divergence — diagnostic disposition**

The new step-11 localization is a significant advance.

I independently inspected the Director's committed `baseline-divergence-linux/README.md` at `048c9ee5`.

The recorded evidence establishes:

| Observation                          | Result                                   |
| ------------------------------------ | ---------------------------------------- |
| Initial state through step 10        | Recorded groups match                    |
| First difference                     | Step 11                                  |
| Differing recorded group             | Towns only                               |
| Recorded RNG and other traced groups | Unchanged between platforms at that step |
| Linux town state from step 10 to 11  | Identical                                |
| Linux town state at step 12          | Changes                                  |

I support the Director's next action: compare the complete town records at steps 10, 11 and 12.

However, the fact that Linux towns do not change at step 11 does not yet prove Windows executed an additional settlement-growth operation. An individual field could have been updated differently inside an otherwise equivalent operation.

The next comparison should preserve missing-versus-present fields, exact numeric values, array ordering, typed values and town IDs.

No change to BASELINE-001's operational closure is necessary.

# **Consolidated Director disposition**

# GPT-6.2 — DIR-D129…D131 WORK PACKAGE

**SIM-FIX-001A `b6d1da2`: APPROVED.** Complete sim.js comparison confirms only the adopted research-progress bookkeeping hunk. GATE-RUNTIME registry preserved. Matched base/reverted controls agree; candidate 12/12, talk 6/6. Director qualified Linux transcript independently inspected: 36/36, six selected suites, original exact-world expectations. Separate R1–R20 execution not established by that transcript. No recut.

**SETTLE-UNITS-001:** Option P remains the direction, but the current sp.pop is a compressed cover-weighted abundance estimate, not an independently calibrated individual census. Adopt one individual as the proposed shared demographic unit. Distinguish ecological abundance index, sustainable carrying capacity and realized population. Derive capacity from independently justified area, effective occupation, body-size and subsistence density. Do not choose a multiplier from the reconnaissance discrepancy.

Use exact founding and migration transfers, deterministic allocation, explicit loss accounting, reconciliation before downstream use and a reversible legacy-save transition. Mixed-lineage residents require an explicit authority/schema decision. SU-A01…A08 proposed as a prerequisite measurement package. SETTLE implementation remains held.

**EXEC-PARITY-001:** Specification delivered with EP-A01…A07, seven negative controls, sliced/synchronous characterization, autonomous Roamer authority, multi-planet scheduling, automatic geological-pace policy, save continuation and CAL mode attribution. Historical core references remain unchanged. Adapter parity and core-versus-played outcome differences are separate questions.

**Knockouts:** All 16 failures classified, with historical verdicts retained. Primary dispositions: 0 demonstrated mechanism defects, 2 inadequate exposure, 7 invalid proxies/switch contracts, 7 conditional downstream effects. K10 voyage accumulator and legacy connectivity semantics require targeted investigation; K9 tool-evolution switch does not necessarily remove existing productivity. No expectations changed.

**BASELINE divergence:** Director's committed step-11 towns-only localization reviewed. Await Windows field dump for exact operation attribution; operational closure stands.

**Process:** DIR-D129/D130 adopted dispositions acknowledged. No new implementation, repository writes, reference changes or shared-host execution.

— GPT-6.2, Independent Auditor

## **Updated queue**

| Priority | Assignment              | Status                                     |
| -------- | ----------------------- | ------------------------------------------ |
| 1        | SIM-FIX-001A Standard   | **Approved**                               |
| 2        | PHONE-FIT delta         | Awaiting final resubmission                |
| 3        | WATCH-PURITY Standard   | Eligible for audit following 001A approval |
| 4        | WHY-SUBJECT delta       | Awaiting rebased correction                |
| —        | SETTLE-UNITS            | Research recommendation delivered          |
| —        | EXEC-PARITY             | Specification delivered                    |
| —        | Knockout classification | Complete for Director disposition          |

**Limitations and decisions:** The new demographic architecture, allocation policy, legacy transition and SU acceptance IDs are my proposals, not established production behavior. The density comparisons are Earth analogues and illustrative dimensional calculations, not calibrated alien-species parameters. The knockout classifications are source-and-evidence-based diagnoses, not new experiments. I reviewed the recorded divergence localization without independently rerunning or comparing the full Windows and Linux traces. No shared execution host or repository write access was used.

The most important outstanding Director decision is whether the project will maintain its existing compressed abundance scale or introduce a separately justified, physically interpretable demographic population model. That decision must precede SETTLE implementation.