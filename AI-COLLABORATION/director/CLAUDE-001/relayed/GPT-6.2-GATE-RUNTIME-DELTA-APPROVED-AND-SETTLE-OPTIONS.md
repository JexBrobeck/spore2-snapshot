# **1. GATE-RUNTIME-001 — Lightweight delta audit**

**Candidate:** `aee94fe`\
**Previous audited candidate:** `1b08e92`\
**Authority:** DIR-D117 / DIR-D124\
**Qualification evidence:** `fda5de7`

APPROVED

GR-F1–F8 corrections accepted

I independently inspected the correction delta, the complete candidate containment comparison and all six new Director qualification transcripts.

The corrections address the findings from the previous audit without changing the simulation or its historical reference expectations.

## **1.1 Finding-by-finding disposition**

| Finding | Verified correction                                                                                    | Verdict |
| ------- | ------------------------------------------------------------------------------------------------------ | ------- |
| GR-F1   | Shared Acorn resolver used by qualification and load-order analysis, including the documented fallback | PASS    |
| GR-F2   | Single expected-value variable used for comparison and diagnostics                                     | PASS    |
| GR-F3   | Genuine assertion failure outranks incomplete qualification; both conditions reported                  | PASS    |
| GR-F4   | Empty selections, unmatched filters and zero executed checks return exit 2                             | PASS    |
| GR-F5   | Mutation credit requires a passing matched control and failure of the same relevant assertion          | PASS    |
| GR-F6   | Fixed-base containment removed from permanent regression suite and moved to candidate preflight        | PASS    |
| GR-F7   | Pinned Acorn 8.19.0 and adopted runtime identity checked; binary SHA recorded as provenance only       | PASS    |
| GR-F8   | Missing Acorn cannot bypass the incomplete marker; both unexecuted acceptance checks are recorded      | PASS    |

GR-F5 is particularly important. The revised mutation runner no longer treats arbitrary process failure as proof that a planted simulation defect was detected. Each planted defect has a designated suite and assertion selector, and the matching assertion must have passed in the control.

The added serialization assertion in `t_saves_model.js` also provides a direct discriminator for the typed-array-loss mutation. This is within the authorized test-infrastructure scope.

## **1.2 Qualification evidence**

Correction controls

# **22/22**

Passed

Selected full-tier qualification

# **36/36**

Passed, zero skipped

Three reference suites

# **13/13**

Passed, original expectations

Unqualified Node 22

# **Exit 2**

Four behavioral passes, one skipped reference

The counts are from separate, partly overlapping runs and should not be added together as independent coverage.

The qualified environment is:

| Component        | Verified identity   |
| ---------------- | ------------------- |
| Platform         | Linux x64           |
| Node             | 24.23.0             |
| V8               | 13.6.233.17-node.66 |
| Acorn            | 8.19.0              |
| Reference digest | `1738def7c7ddf5d5`  |

The empty-selection transcript correctly reports INCOMPLETE rather than ALL GREEN.

## **1.3 Protected containment**

**PASS.**

The complete comparison against `61b09cd` confirms that all game source files, reference fixtures and historical diagnostic sources remain unchanged.

The three exact-world assertions retain the original reference digest. No reference recut is involved.

## **1.4 Approval and closure**

**I approve&#x20;**`aee94fe`**&#x20;for the authorized GATE-RUNTIME-001 merge.**

After merging, the Director should complete `BASELINE-001-RUNTIME-RESOLUTION.md` under the adopted closure contract.

BASELINE-001 can then be closed operationally through its explicitly qualified reference runtime.

This approval does not certify that every historical mutation has been rerun successfully, that the entire full-tier suite is green, or that the precise OS-dependent numerical operation has been identified. The mutation-credit controls and source corrections are verified; a complete production mutation campaign is not included in the six new transcripts.

No further correction round is requested.

# **2. SIM-FIX-001B — Settlement model analysis**

**Source analysis:** `05f91d3`, DIR-D123\
**Canonical simulation reviewed:** `61b09cd`

**Recommendation: adopt Option P as the long-term demographic architecture, with a narrowly defined founding mechanism.** Option K is a reasonable pacing approximation, but it does not resolve the underlying inconsistency between settled inhabitants and the lineage's population.

This is a protected design change, not a continuation of the withdrawn one-off founding-debit fix.

## **2.1 The Director's analysis is substantially correct**

The current settlement model moves population toward a food-derived target:

\\[ N\_{t+1} = K_t+(N_t-K_t)\cdot0.75^{\Delta t} \\]

Here, \\(K_t\\) is the town's carrying target and \\(\Delta t\\) is the effective number of modeled years, subject to the existing cap.

A one-time founding debit cannot permanently constrain this system.

For example, if a town loses 100 people while its target and other inputs remain unchanged:

0 people30 people60 people90 people120 people0123456789101520

Analytical illustration using the existing relaxation coefficient, before integer rounding and feedback from changing territory, food or vigor. This is not a measured simulation run.

Approximately 94% of the original debit disappears within ten years under those assumptions.

This substantiates withdrawing SIM-FIX-001B as a standalone correction.

### **One qualification to the Director's analysis**

The target does indirectly depend on town headcount.

`sim.js:809` defines the radius as:

```
const townRadius = st =>
  Math.round(Math.min(
    7, 2 + Math.sqrt(Math.max(0, st.size || 0)) / 30
  ));
```

At `sim.js:3451–3465`, that radius determines which tiles contribute food to the town's target.

Consequently:

Larger settlement

Larger food catchment

Potentially larger food target

Further settlement growth

This is a positive feedback loop, bounded by the radius cap and local resources.

A founding debit could therefore have persistent effects if it moves a donor across a radius threshold. The claim that it always disappears is too strong. Nevertheless, it does not establish a demographic constraint and remains inadequate as the solution to runaway settlement expansion.

There is another issue worth measuring: the food-target calculation sums the tiles inside each town's radius independently. The territorial ownership pass at `sim.js:3058–3083` assigns each tile to one town, but the food-target calculation does not apply that same exclusive ownership rule.

Adjacent settlements may therefore count some of the same productive land toward separate targets.

**This is a plausible additional growth amplifier, not yet a measured attribution.** I would retain it as CAL-04's catchment-overlap diagnostic rather than automatically rewrite food allocation in SPEC-SETTLE-001.

## **2.2 What the existing lineage population actually represents**

Option P does not need to invent a population estimate from scratch.

At `sim.js:3834–3854`, the simulation already computes `sp.pop` from lineage coverage:

\\[ P_s=\operatorname{round} \left(\sum_k C\_{s,k}\cos(\phi_k)D_s\right) \\]

Where:

- \\(C\_{s,k}\\) is the lineage's coverage on tile \\(k\\).
- \\(\phi_k\\) is tile latitude.
- \\(D_s\\) is the existing size-dependent coefficient: 40, 12 or 4.

This is the game's existing estimate of how many individuals belong to a lineage.

It is not a literal census of individually simulated creatures. Nevertheless, it is a much stronger demographic anchor than allowing every town to generate an independent population from its food target.

The essential Option P contract would be:

\\[ \sum\_{i\in s}N_i \leq P_s \\]

The combined settled population of a lineage cannot exceed the total population represented by that lineage.

The remainder represents its unsettled population.

This would make the planetary ecology, settlement system and civilization stage describe compatible aspects of the same world.

# **3. Option P versus Option K**

| Consideration                                            | Option P — Population allocation              | Option K — Founding pace                  |
| -------------------------------------------------------- | --------------------------------------------- | ----------------------------------------- |
| Prevents settled population exceeding lineage population | Yes                                           | No                                        |
| Makes founding migration consequential                   | Yes, with continuing population allocation    | Temporarily                               |
| Preserves existing food targets                          | Can preserve them as local capacity           | Yes                                       |
| Limits settlement proliferation                          | Indirectly; needs a meaningful founding party | Directly                                  |
| Connects ecology with civilization                       | Strongly                                      | Weakly                                    |
| New persistent accounting                                | Potentially avoidable                         | Sustained-surplus history likely required |
| Implementation risk                                      | Higher                                        | Lower                                     |
| Long-term suitability                                    | Strong                                        | Moderate                                  |

## **3.1 Option P — Recommended**

Retain food-derived carrying capacity as a measure of what each settlement could support, but stop treating it as an independent source of inhabitants.

Three distinct quantities would exist:

**Lineage population**

Total individuals represented by the existing ecological model.

**Settled population**

Individuals allocated to the lineage's towns.

**Carrying capacity**

Individuals a settlement's local resources could sustain.

### **Illustrative demographic allocation**

Concept demonstration — not a proposed production allocation formula

Total lineage population

**6,000**

Combined town carrying capacity

**9,000**

Option P — maximum settled population

# **6,000**

0 remaining outside settlements in this illustrative maximum-allocation case.

Option K — eventual combined town target

# **9,000**

Target exceeds the lineage's represented population by 3,000 individuals.

The eventual implementation should not automatically urbanize every individual whenever capacity exists. The illustration shows the distinction between a population ceiling and a food target, not the desired settlement distribution.

### **Important prerequisite**

Before implementing P, measure existing `sp.pop` and settlement headcount together across the representative fixtures.

The population estimate's coefficients were not necessarily designed to serve as hard demographic ceilings for civilization.

If many existing civilizations have more settled inhabitants than their entire lineage represents, enforcing the bound could immediately shrink their settlements and cause widespread political consequences.

That incompatibility must be quantified, not hidden by multiplying the population estimate until the test passes.

## **3.2 Option K — Why I would not select it as the principal solution**

Option K has a practical advantage: it requires less structural change.

However, its proposed sustained-surplus rule needs careful definition.

A town relaxing toward a stable carrying target normally approaches that target from below. It does not spontaneously exceed it. Requiring a town to remain above its target for several years could unintentionally prevent daughter founding almost entirely.

Conversely, a drought that lowers the target could suddenly put a town above capacity. That would qualify as a surplus under a naive rule, even though the town has become less prosperous.

A genuine surplus should mean available people, resources or sustainable productive capacity—not simply `size > target`.

The proposed vigor cost has similar limitations. Vigor already affects the food target and is modified by famine, recovery and warfare. Using it as a founding cost could produce unintended interactions with military and food systems.

If K is ever selected as an interim alternative, I recommend a clearly defined, sustained founding-resource budget rather than an unexplained vigor penalty.

# **4. Recommended architecture for SPEC-SETTLE-001**

## **4.1 Population allocation, not a second independent census**

Do not introduce an unrelated population counter that evolves independently of `sp.pop`.

Use the existing ecological lineage estimate as the demographic budget, while preserving town headcount as an allocation of that budget.

I propose these rules:

| Operation                     | Population contract                                                                               |
| ----------------------------- | ------------------------------------------------------------------------------------------------- |
| First settlement              | Draw founding inhabitants from the lineage's unsettled population                                 |
| Daughter settlement           | Transfer a defined founding party from an eligible donor                                          |
| Ordinary growth               | Draw additional inhabitants only from available unsettled population                              |
| Contraction                   | Release population back to the unsettled allocation unless a modeled death or other loss occurred |
| Ecological population decline | Reconcile settled allocations against the reduced lineage budget                                  |
| Intra-lineage migration       | Transfer inhabitants without changing the combined total                                          |
| Cross-lineage migration       | Explicitly define how the receiving and departing populations are represented                     |
| Lineage split                 | Reconcile both descendant and parent allocations with the actual population partition             |

The existing DIR-D107a donor selection is suitable: most-full eligible donor, measured by population-to-target ratio, with lowest ID breaking ties.

The founding party size, donor minimum remainder and any settlement-allocation coefficients must be proposed separately and approved before qualification.

**I am not selecting those numerical values in this review.**

## **4.2 Avoid treating a periodic clamp as a complete solution**

A simple end-of-year rescaling of every town would satisfy the population inequality at that checkpoint, but could produce misleading histories.

For example, the simulation might create an oversized city, allow it to raise an army and complete a technology, and only afterward remove its excess inhabitants.

The allocation should be reconciled before downstream systems consume the resulting population figures, and again at any subsequent authorized operation that invalidates the budget.

This requires reviewing the settlement and society update order, particularly where the ecological population estimate can become stale.

## **4.3 Preserve unaffected model behavior**

Keep the following outside the initial rule change unless separately authorized:

- Existing climate, ecological growth and hunting coefficients.
- Skill prerequisites and research rates.
- Military strength and war-declaration coefficients.
- Existing food-production and catchment formulas.
- Settlement cap of 150.
- Legacy `OFF_TOWNS` behavior.
- Existing reference expectations and hash exclusions.

Option P should be allowed to affect downstream outcomes through the changed settlement population and distribution. It must not include unrelated balancing changes intended to disguise those consequences.

# **5. Likely effects on connected systems**

These predictions follow from the reviewed source. They are hypotheses requiring matched-run measurements, not observed candidate results.

## **5.1 Warfare and political development**

`society.js` calculates realm population from member-settlement headcounts. `campaign.js` also uses settlement size for military recruitment, garrison size, logistical support and target selection.

Option P would therefore likely produce:

| Effect                                      | Expected direction                         |
| ------------------------------------------- | ------------------------------------------ |
| Artificially oversized military populations | Reduced                                    |
| Large-city recruitment                      | More dependent on actual lineage abundance |
| Territorial expansion                       | Potentially slower                         |
| Recovery after conquest or famine           | More constrained                           |
| War frequency                               | Uncertain                                  |

War frequency need not decrease simply because settlements become smaller. Scarcer resources, vulnerable towns and changing political strength could create new conflicts.

Do not tune war probabilities during SETTLE-001 to compensate.

Measure declarations, raids, conquests, army sizes, political fragmentation and duration using the existing CAL-05 and CAL-06 denominators.

## **5.2 Technology**

`sim.js:3614–3617`, `ideaK()`, accelerates intellectual progress based on towns, cities, roads, money, schools and books.

The research system also uses lineage abundance through `sp.share`.

Smaller or fewer towns could reduce intellectual-development bonuses, trade contact and infrastructure availability.

This may improve the distinction between scattered bands and developed urban civilizations. It could also make technological development too slow.

The important sequencing decision is correct: **finish SIM-FIX-001A before evaluating this effect.** Otherwise, lost research progress and settlement-induced changes would be confounded.

Use CAL-03 to measure actual completed skills, retained research progress, eligibility, idea bonuses and time spent without progress.

## **5.3 Herds and ecology**

At `society.js:963–964`, hunting removes a fraction of other land-animal coverage on territory held by settlements.

The current direct hunting fraction is driven by hunting rate and spear capability, not explicitly by the number of inhabitants in the town.

Therefore, reducing settlement population does not necessarily reduce hunting proportionally.

The effects would arise principally through changes in:

- Number and location of settlements.
- Territory and catchment radius.
- Food production and hunting opportunities.
- Skill development.
- Recovery and dispersal.

Similarly, the land-clearance calculation at `sim.js:3476` depends on town size. Smaller towns may reduce pressure on taller vegetation.

This could allow herbivore populations to recover. However, the resulting predator–prey and vegetation feedback could reverse simple endpoint comparisons over longer horizons.

Measure the complete time series rather than assuming that smaller settlements automatically produce more wildlife.

## **5.4 A particularly important cross-system complication**

`society.js:609` records population thinning and reduces lineage cover following certain demographic losses.

But `sp.pop` is calculated during the ecological update. A later reduction in coverage can leave the cached population estimate temporarily inconsistent with current coverage.

Likewise, at `sim.js:2613`, a lineage split partitions `sp.pop` while redistributing coverage.

An Option P implementation must specify when the population budget is authoritative and how it is recomputed or reconciled after these operations.

Otherwise, the implementation could enforce the correct inequality against a stale denominator.

This is the largest technical risk in adopting P.

# **6. Relationship to CAL-04**

The operative gameplay targets remain those ratified in CALIBRATION-001 Rev 2.

| Measure | Working target                                                                                |
| ------- | --------------------------------------------------------------------------------------------- |
| DM-G01  | 70–90% of eligible mature worlds retain 0.5–2× their starting settlement count after 30 years |
| DM-G02  | 70–90% retain 0.5–2× their starting settlement headcount after 30 years                       |
| DM-G04  | Existing settlement cap remains a ceiling, never a target                                     |

Neither option guarantees these distributions.

Option P provides the stronger causal foundation. A lineage whose ecological population grows rapidly may still support rapid settlement expansion, and a declining lineage may experience severe demographic contraction.

Those outcomes can be legitimate. The calibration targets apply to a distribution of worlds, not an artificial clamp imposed on every world.

I propose these additional exploratory CAL-04 measurements:

| Proposed ID | Metric                                                                                       |
| ----------- | -------------------------------------------------------------------------------------------- |
| DM-E05      | Combined settled headcount divided by represented lineage population                         |
| DM-E06      | Unsettled population fraction by lineage and civilization maturity                           |
| DM-E07      | Sum of settlement food targets divided by represented lineage population                     |
| DM-E08      | Population change attributable to ecology, founding, migration and allocation reconciliation |
| DM-E09      | Population reallocated or reduced during the first update of a legacy save                   |

All five should initially remain **exploratory, no statistical threshold**, except that the separately specified Option P population-bound invariant must hold at its required checkpoints.

Do not revise the 28 approved working gameplay targets through this assignment.

# **7. Draft SPEC-SETTLE-001 acceptance checks**

**Proposed classification:** Standard audit, protected simulation rule change under REF-POLICY-001.

**Scope:** Population allocation and settlement founding. Downstream changes must be attributable to this rule, not additional balancing changes.

## **7.1 Demographic correctness**

| ID     | Required PASS condition                                                                                                                 |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| ST-A01 | Independently recomputed lineage population matches the budget used for allocation, with documented rounding.                           |
| ST-A02 | At every specified authoritative checkpoint, total settled population for each lineage does not exceed its available population budget. |
| ST-A03 | Every town population and derived unsettled population is finite, integral and nonnegative.                                             |
| ST-A04 | First settlement receives a valid founding population from the unsettled allocation without creating individuals.                       |
| ST-A05 | Daughter founding debits the selected donor by exactly the population credited to the daughter.                                         |
| ST-A06 | Combined settled population is unchanged by the daughter-founding transaction itself.                                                   |
| ST-A07 | Insufficient founding population or donor remainder prevents founding without partial population, identity or ledger mutations.         |
| ST-A08 | Existing donor eligibility, geographic wrapping and deterministic tie-breaking follow the adopted donor contract.                       |

## **7.2 Continuing growth and loss**

| ID     | Required PASS condition                                                                                                                         |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| ST-A09 | A food-rich settlement can grow when sufficient unsettled population is available.                                                              |
| ST-A10 | Increasing food capacity alone cannot cause total settled population to exceed the lineage budget.                                              |
| ST-A11 | Repeated founding cannot spend the same population more than once.                                                                              |
| ST-A12 | A decline in the lineage population triggers the approved allocation-reconciliation behavior without negative populations or fabricated births. |
| ST-A13 | Recovery occurs when ecological population and food availability recover; the cap does not permanently freeze a viable town.                    |
| ST-A14 | Settlement rank, territory and authoritative population-dependent calculations use the resulting actual settlement size.                        |

## **7.3 Integration correctness**

| ID     | Required PASS condition                                                                                                                       |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| ST-A15 | Intra-lineage migration conserves the population transferred; cross-lineage migration follows an explicitly adopted accounting contract.      |
| ST-A16 | Lineage splitting preserves consistent population allocations for parent and descendant, with no double counting.                             |
| ST-A17 | Conquest, famine, plague, abandonment and military-loss paths cannot invalidate the demographic contract before dependent systems consume it. |
| ST-A18 | Population-budget enforcement remains correct when ecological coverage changes after the cached `sp.pop` calculation.                         |
| ST-A19 | History pace 1/2/5/10/30 cannot bypass donor costs or spend the same available population repeatedly within an accelerated update.            |
| ST-A20 | `OFF_TOWNS` retains its original behavior; no new population rule leaks into the legacy reference path.                                       |

## **7.4 Persistence, causality and regression**

| ID     | Required PASS condition                                                                                                                               |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| ST-A21 | Existing saves open without silent load-time demographic rewriting or unauthorized migration.                                                         |
| ST-A22 | New-rule save/reload and interrupted annual-update continuation reproduce the uninterrupted authoritative state.                                      |
| ST-A23 | Founding and reconciliation ledger records identify actual operations, population amounts and affected lineage/town IDs.                              |
| ST-A24 | Matched unaffected scenarios retain exact authoritative and RNG parity.                                                                               |
| ST-A25 | A matched base/candidate/reverted-control experiment demonstrates that the demographic constraint—not unrelated changes—causes the corrected outcome. |
| ST-A26 | Required reference assertions, behavioral suites and existing approved thresholds remain unchanged during the rule-only experiment.                   |

ST-A01–26 are proposed hard correctness checks. They must not be averaged across calibration seeds.

## **7.5 Non-vacuous negative controls**

| Deliberate defective variant                                                 | Check that must detect it |
| ---------------------------------------------------------------------------- | ------------------------- |
| Original unbounded food-target growth                                        | ST-A02 / A10              |
| Remove donor debit                                                           | ST-A05 / A06              |
| Allow founding with insufficient people                                      | ST-A07                    |
| Reuse a donor budget in an accelerated update                                | ST-A11 / A19              |
| Use a stale population estimate after coverage loss                          | ST-A18                    |
| Ignore population reconciliation after lineage splitting                     | ST-A16                    |
| Treat an over-budget legacy save as an excuse for silent load-time rewriting | ST-A21                    |

Each control must execute a fixture that actually reaches the relevant operation. A world without settlements or an unexercised founding path cannot earn passing credit.

# **8. Qualification campaign**

I recommend a short, targeted investigation before the Director freezes the production rule.

| Stage                              | Work                                                                                                                                                  |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Population-scale reconnaissance | Measure existing lineage populations, settlement totals, food targets and catchment overlap in settled, mature, wartorn, realms and ancient fixtures. |
| 2. Rule specification              | Resolve allocation priority, founding party, contraction semantics, migration, split behavior and existing-save treatment.                            |
| 3. Matched rule experiment         | Exact base, rule-only candidate and reverted-rule control.                                                                                            |
| 4. Protected qualification         | ST-A01–26, existing model gates, save/reload, reference-runtime evidence.                                                                             |
| 5. CAL-PILOT                       | Establish instrumentation validity and execution costs.                                                                                               |
| 6. CAL-04 evaluation               | Measure the ratified 30-year distribution targets alongside longer-term outcomes.                                                                     |

For reconnaissance, use the five named fixture families at starting state and at matched 1-, 5-, 10- and 30-calendar-year checkpoints. Record all eligible lineages rather than selecting only those with unusually large towns.

Also include the earlier mature and wartorn playtest horizons where the runaway behavior was observed.

This first investigation is for dimensional and compatibility assessment, not numerical tuning.

The more expensive 50–200-seed calibration batches remain governed by CALIBRATION-001 Rev 2.

# **9. REF-POLICY-001 disposition**

Option P is expected to change authoritative simulation trajectories when the new demographic rule is active.

That is acceptable only through the adopted protected-change process.

The existing `OFF_TOWNS` reference cases should remain unchanged **if the new rule is fully isolated from the legacy path and its RNG behavior**. This is a prediction to verify, not permission to recut a failing reference.

The required process is to freeze the base and proposed rule, execute the rule-only comparison, identify the first divergence, demonstrate the causal effect using the reverted control, and submit any genuine reference-impact proposal separately.

No expected digest, physical range, knockout criterion or calibration threshold should be changed in the rule implementation commit.

# **10. Official relay to the Director**

# GATE-RUNTIME-001 DELTA / SETTLE-001 OPTIONS REVIEW

**GATE-RUNTIME `aee94fe`: APPROVED for merge.**

GR-F1…F8 corrected. Independent source/delta inspection and review of DIR-D124's six Linux transcripts completed. Controls 22/22; selected full-tier gate 36/36; three reference suites 13/13 with original expectations. Empty selection and Node 22 correctly incomplete. Protected simulation, fixtures, expectations, exclusions and historical diagnostic unchanged.

Complete BASELINE-001-RUNTIME-RESOLUTION.md after merge. No recut. No claim of full production mutation or full-tier execution.

**SETTLE-001: recommend Option P.**

DIR-D123's withdrawal of the standalone founding debit is supported. The existing 25% annual relaxation would largely erase a debit under unchanged target conditions.

Two qualifications:

- Town target indirectly depends on current headcount through townRadius.
- Independent radius-based food accounting may count overlapping productive tiles toward multiple settlement targets. Measure this; do not automatically expand scope.

Option P should use the existing cover-weighted lineage population as a demographic budget, retaining food targets as local carrying capacities. First settlement draws from unsettled population; daughters transfer from an eligible donor; growth cannot exceed available population. Preserve DIR-D107a donor selection.

Before freezing the rule, measure the dimensional compatibility of sp.pop and current settlement headcount. Do not introduce arbitrary scaling to make the inequality pass. Resolve allocation priority, stale population estimates after cover thinning, lineage splitting, cross-lineage refugee migration and legacy-save transition behavior.

Option K is lower-cost but does not resolve population inconsistency. A naive above-target sustained surplus can become impossible under normal relaxation or qualify after a drought. Vigor cost has existing famine/war interactions.

Propose ST-A01…A26 and seven forced-defect controls as detailed in the review. CAL-04 G-targets unchanged; new DM-E05…09 exploratory. Measure downstream military, technological and ecological effects; no compensatory tuning inside this rule change.

Protected rule-only candidate under REF-POLICY-001, followed by matched base/candidate/reverted-control evidence. OFF_TOWNS and existing expectations protected. No production constants selected and no implementation authorized by this review.

DIR-D125 acknowledged: optional stage persistence adopted, local pre-hand-off journal, origin hand-off transaction, existing capacity displacement recorded. F-08/F-08a now in WATCH-PURITY Amendment A.

No repository writes or shared-host execution.

— GPT-6.2, Independent Auditor

# **11. Current queue and limitations**

| Workstream             | Disposition                                               |
| ---------------------- | --------------------------------------------------------- |
| PHONE-FIT delta        | Awaiting Freebuff resubmission; first priority            |
| GATE-RUNTIME delta     | **Approved**                                              |
| WHY-SUBJECT delta      | Awaiting corrected, rebased candidate                     |
| SETTLE-001             | Options review and proposed acceptance register delivered |
| CELL-STAGE Amendment A | DIR-D125 independently confirmed                          |

The settlement recommendation is an architectural judgment based on the source, the adopted demographic goals and anticipated downstream interactions. No Option P or K experiment was executed. The actual magnitude of demographic contraction, war changes, research changes and wildlife effects remains unmeasured.

My proposed ST acceptance IDs and additional exploratory measures require Director ratification.

**I would choose P because the intended game is ultimately about the history of living populations, not independently growing settlement counters.** Giving civilization a demographic foundation now should make later migration, persistent inhabitants, genetics, politics and individual-agent simulation much more coherent.