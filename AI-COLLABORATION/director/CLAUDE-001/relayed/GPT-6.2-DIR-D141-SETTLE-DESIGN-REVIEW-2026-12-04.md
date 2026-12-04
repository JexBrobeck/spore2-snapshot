# **DIR-D141 — SETTLE demographic design review**

**Document:** `DESIGN-SETTLE-DEMOGRAPHY-001.md`, draft 1\
**Exact review pin:** `c5331f0`\
**Disposition:** **Return for design revision before freezing SPEC-SETTLE-001.**

The proposed architecture is a considerable improvement over the existing settlement model. Explicit population stocks, deterministic demographic flows, conserved transfers and separation of carrying capacity from realized population are the correct foundations.

However, three issues prevent approval: the proposed initialization directly converts K into people, guest populations are not yet included consistently throughout demographic accounting, and the RNG isolation claim is too broad.

These are design corrections, not grounds to abandon Option P.

## **1. Answers to the five questions in Section 11**

| Question                      | Disposition                                      |
| ----------------------------- | ------------------------------------------------ |
| 1. Logistic birth/death split | **Accept with safeguards**                       |
| 2. U₀ = low-end forager K     | **Reject as the production initialization rule** |
| 3. `occ = cover` base arm     | **Accept for sensitivity testing only**          |
| 4. Founding party of 25–50    | **Accept as a preregistered experimental range** |
| 5. Guests under ST-A15        | **Accept architecture; accounting incomplete**   |

### **Q1 — Logistic birth/death split**

The proposed equations are mathematically coherent:

\\[ B=\beta P \\]

\\[ D=\delta P+(\beta-\delta)\frac{P^2}{K} \\]

Consequently:

\\[ \Delta P=(\beta-\delta)P \left(1-\frac{P}{K}\right) \\]

This is an acceptable first experimental model. It separates births and deaths, supports population accounting and does not directly create inhabitants from capacity.

### **Proposed logistic demographic response**

Illustrative deterministic annual change, before rounding, migration or exceptional deaths

Population / capacity

**0.25**

Potential annual net growth

**1.00%**

Annual net change

# **0.75%**

People gained/lost per 1,000 K

# **1.88**

The numerical ranges remain provisional until independently cited. A plausible historical net growth rate does not, by itself, justify a particular gross birth/death split.

The specification must additionally resolve:

- K = 0, missing K and extremely small K.
- Deaths exceeding the number of available living individuals.
- Fractional carry after a death debit is constrained.
- Complete demographic extinction and prevention of spontaneous resurrection.
- Birth and death allocation among unsettled, resident and guest populations.

**Do not carry unfulfilled deaths forward as an accumulated debt.** Fractional rounding residuals and unavailable individuals are different concepts.

A valid annual transition must never produce negative, nonfinite or unsafe integer populations.

### **Q2 — U₀ = low-end forager K**

This is the principal objection.

Section 7 directly assigns:

\\[ U_0=K\_{\text{forager, low}} \\]

That is precisely a conversion from capacity into realized inhabitants.

Using the lowest density rather than the highest makes the assumption conservative relative to the selected capacity range. It does not make it an independently measured census.

For a legacy lineage, the resulting initialization would be:

\\[ P_0=R\_{\text{observed}}+K\_{\text{forager, low}} \\]

This may add a very substantial unsettled population without evidence that those people previously existed.

The problem is amplified by SU-A07: even the low forager counterfactual exceeds observed residents in every town-owning lineage observation.

**Draft initialization**

Capacity estimate K

**Creates initial U**

Assumes capacity is occupied

**Recommended initialization**

Independent population assumption

**Establishes initial P**

K constrains subsequent flows

I recommend treating new-world initialization and legacy reconciliation separately.

| Situation                               | Recommended policy                                                                                                               |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| New settlement-capable lineage          | Independently justified starting cohort, introduced once at an explicit demographic activation boundary                          |
| Existing legacy settlements             | Preserve observed residents; estimate additional unsettled individuals through a separately identified, preregistered assumption |
| Legacy U unknown                        | Report it as unknown until the reconciliation decision                                                                           |
| Farming acquired                        | Change demographic parameters and K; do not reinitialize P                                                                       |
| Settlement capability lost and regained | Retain the existing demographic stock; never seed it a second time                                                               |

A capacity-derived initial occupancy scenario could be retained as a **diagnostic sensitivity arm**, provided it is clearly labelled as a hypothetical initial census. I would not approve it as the production initialization rule under the current no-K-to-P requirement.

The demographic activation rule should also distinguish initialization from biological births. Introducing an explicit starting population is a model-boundary assumption, not a birth event.

### **Q3 —&#x20;**`occ = cover`**&#x20;as the base arm**

Accept for experimental purposes, alongside `cover²`.

I disagree with one implication of the draft's rationale: overstating K is not necessarily harmless merely because K enters through crowding.

For a given P, increasing K reduces crowding deaths and increases realized net growth. A substantial overestimate can keep the lineage near its maximum potential growth rate for centuries.

Nevertheless, comparing `cover` and `cover²` is useful because it reveals how sensitive the proposed demographic dynamics are to this assumption.

Neither relationship is yet scientifically justified as a production occupation fraction.

There is also a scope mismatch between the SU investigation and this draft:

- SU used habitat-matched tiles with positive model food.
- Section 3 refers generally to all lineage tiles.
- SU explicitly left marine and herding-only densities unmapped.
- Section 2 classifies farming, herding and seafarm together as farmers.

**Preserve the SU eligibility mask for the initial experiment.** Do not silently extend terrestrial early-farmer density assumptions to marine or pastoral civilizations.

Unmapped demographic systems require an explicit handling policy before production activation.

### **Q4 — Founding party of 25–50**

Accept as a provisional experimental range, subject to citation and preregistration.

A founding party does not necessarily need to represent a genetically isolated minimum viable population. These settlements remain connected to their larger lineage and potentially to other towns.

However, affordability alone is insufficient.

The existing production founding mechanism at `sim.js:3504–3560` also requires language, sufficient settlement capability, suitable habitat, adequate food reliability, geographical spacing and, for subsequent towns, proximity to a sufficiently full settlement.

Retain those conditions.

The donor must be the previously adopted eligible donor: highest fullness ratio, with stable settlement ID resolving ties. Site proximity must be checked against the actual donor rather than a different member of the full-town set.

The transaction should occur only once a valid destination exists:

\\[ R\_{\text{donor, after}}=R\_{\text{donor, before}}-F \\]

\\[ R\_{\text{daughter}}=F \\]

A failed site search must not debit the donor.

The requirement that a donor retain at least F is reasonable for testing, but it represents a new minimum-retained-population rule and should be separately identified.

### **Q5 — Guest accounting under ST-A15**

The proposed structure is fundamentally sound.

A guest belongs demographically to their biological lineage while contributing economically and geographically to the settlement where they live.

Illustrative accounting example. The ten guests count once in lineage A's population and once in Town B's residential headcount.

This can satisfy ST-A15 without implementing individual-level mixed settlements.

However, Section 4 apportions births and deaths only across U and the lineage's towns. That omits guests living in other settlements.

Section 5 also calculates the settlement gap using `res`, rather than total residents including guests.

Both must be corrected.

A town containing 80 native residents and 20 guests already has 100 inhabitants. If its target is 100, the current draft's movement calculation would incorrectly perceive another 20 available places.

Guest births, deaths, movement, abandonment, conquest and lineage reassignment must all conserve the appropriate biological stocks.

# **2. Additional blocking design findings**

## **SD-F01 — K cannot simultaneously be a hard ceiling and a demographic constraint**

The logistic model explicitly allows P to exceed K temporarily, with increased mortality reducing it over time.

That is scientifically and mechanically preferable to immediately deleting inhabitants when capacity falls.

It means the earlier Option P invariant must be clarified.

| Relationship                                       | Proposed authority                                                         |
| -------------------------------------------------- | -------------------------------------------------------------------------- |
| U + own residents + guests = P                     | Hard conservation invariant                                                |
| Every population stock is a nonnegative integer    | Hard invariant                                                             |
| Settlement residents belong to realized population | Hard invariant                                                             |
| P ≤ K                                              | Long-term demographic tendency, not necessarily an instantaneous invariant |

A drought can lower K without immediately killing everyone above the revised capacity.

Review ST-A02, A12 and A13 against this distinction before freezing the specification. Retain the strict population-allocation constraints without imposing a destructive carrying-capacity clamp.

## **SD-F02 — Birth/death accounting needs complete transaction semantics**

The proposed helper `Demog.debit(st, n, cause)` is a good starting point, but one generic decrement operation cannot distinguish deaths from movement unless its transaction contract requires an explicit destination or loss classification.

I recommend three operation families:

| Operation            | Population effect                                               |
| -------------------- | --------------------------------------------------------------- |
| Birth/death          | Changes P                                                       |
| Residence transfer   | Conserves P and biological identity                             |
| Lineage reassignment | Conserves combined population while changing lineage membership |

For example, abandonment must not be recorded as mortality merely because its settlement record disappears.

A displaced guest must return to their own lineage's unsettled pool or move into another valid residential allocation.

Avoid applying demographic crowding deaths and an existing famine debit twice to the same intended loss.

## **SD-F03 — Annual sequencing is not sufficiently defined**

The current model's `yearStep()` returns the number of represented calendar years for history paces, up to 30.

At `sim.js:1632–1705`, both sliced and synchronous annual pipelines call culture and settlement development before civil development.

The proposed `ys` demographic repetitions therefore need a precise internal sequence.

For each demographic subyear, specify whether the model:

1. Reads the current ecology and capacity.
2. Applies births and deaths.
3. Updates derived settlement sizes.
4. Computes movement and affordability.
5. Executes founding transactions.
6. Reconciles the resulting state.

The ecology and political systems may still operate at their existing coarser cadence. Repeating demographic flows does not automatically make the whole simulation equivalent to 30 independent single-year world updates.

ST-A19 should require conservation and correct elapsed-time accounting, not unsupported exact equivalence across every subsystem.

The specification also needs a distinct deep-time policy. Do not multiply demographic births by millions of years merely because geological time advanced by that amount.

## **SD-F04 — Footprint capacity introduces an unestablished input**

Section 5 introduces:

```
footprint cap = built area × urban population density
```

The SU research calculated hypothetical built footprints from population. It did not establish an authoritative built-area model.

Inferring built area from current population and then multiplying it by density would produce circular capacity accounting.

For the initial experiment, I recommend retaining the existing food target as the settlement demand constraint. Report implied urban footprint as a diagnostic.

Introduce a physical footprint cap only once built area has an independently defined state and development process.

## **SD-F05 — The proposed implementation manifest is incomplete**

The design lists four seams in `sim.js`, one new module and save fields.

The source requires wider consideration.

| Source                                 | Relevant contract                                              |
| -------------------------------------- | -------------------------------------------------------------- |
| `sim.js:2581–2613`                     | Existing lineage split clones fields and reassigns settlements |
| `sim.js:3430–3439`                     | Abandoned settlements removed                                  |
| `sim.js:3504–3560`                     | Founding and RNG-bearing site selection                        |
| `society.js:727–740`                   | Refugee transfer directly modifies town sizes                  |
| Other civil loss and extinction paths  | Must be inventoried before implementation                      |
| `index.html` and test loading          | New demographic module dependency                              |
| Save validation and snapshot machinery | Optional state, restoration and consistency                    |

The existing split operation is especially important because generic field cloning could duplicate `sp.dem` unless the new state is explicitly partitioned.

Likewise, all future-determining fractional accumulators and pending demographic state must survive save/reload.

The production serializer already handles generic object fields. Adding demographics does not necessarily require a dedicated field-writing change in `saves.js`; it requires an explicit schema, validation and compatibility decision.

Freeze an exhaustive mutation inventory before authorizing code.

# **3. RNG isolation — Required revision**

The founding-affordability guard should be the only **deliberately introduced change to direct RNG-consumption logic**.

It cannot be the only intended trajectory change.

The purpose of SETTLE is to change settlement trajectories. Different populations will affect territory radius, farming, research, wars, migration, economic production and other systems. Those changes can alter the eligibility and execution of existing RNG-bearing branches.

**Authorized demographic rule**

Different resident populations and founding eligibility

**Direct RNG change**

Unaffordable founding skips site-selection draws.

**Downstream consequences**

Different towns and populations change subsequent existing decisions.

The second category is acceptable only where attributable to the authorized rule.

I recommend replacing the current statement with:

> SETTLE introduces no random draws in demographic initialization, birth/death rounding, population allocation or reconciliation. The only intentionally changed direct RNG-consumption rule is that unaffordable founding attempts do not enter the existing randomized site-selection path. Subsequent trajectory differences must be causally attributable to the authorized demographic state and founding changes. Unaffected and OFF_TOWNS controls retain exact state and RNG parity.

### **Reference protection**

I independently verified that the three historical exact-world suites, `t_herds`, `t_knowhow` and `t_towns`, explicitly enable `Planet.OFF_TOWNS` alongside the other legacy switches.

Their unchanged `1738def7c7ddf5d5` expectation is therefore a reasonable prediction **if the entire demographic mechanism is bypassed**, including initialization and the addition of serialized default fields.

That is not proof that every other reference-planet assertion will remain unchanged.

Retain the qualified run and REF-POLICY-001 requirements.

# **4. Critique of the proposed experiment**

The proposed density × initialization × occupation matrix is useful, but it currently does not explicitly cross the birth/death-rate endpoints or founding-party endpoints.

If both are experimental parameters, their treatment must be specified before execution.

The current matrix already contains eight parameter combinations across five fixtures, or 40 candidate trajectories before controls. A complete factorial expansion could become unnecessarily expensive.

I recommend a staged, preregistered design:

| Stage                   | Purpose                                                                |
| ----------------------- | ---------------------------------------------------------------------- |
| A — Conservation        | Small synthetic fixtures proving all transactions and edge conditions  |
| B — Initialization      | Compare independently specified starting-stock assumptions             |
| C — Sensitivity         | Compare density, occupation, demographic rates and founding sizes      |
| D — Integrated outcomes | Five historical fixtures, matched controls and full ST-A qualification |

Do not select a favored parameter combination after examining results and subsequently describe it as independently qualified.

For CAL-04, I source-confirmed that DM-G01 and DM-G02 retain their working 70–90% mature-world coverage bands for settlement count and headcount remaining within 0.5×–2× their starting values after 30 years.

Five deterministic fixtures can diagnose large departures from those objectives. They cannot establish the population-level prevalence required by those working bands.

Continue labelling the experiment CORE-MODEL until EXEC-PARITY supplies the adopted bridge.

# **5. Recommended additions to draft 2**

These should be incorporated into the existing ST-A01–A26 checks rather than creating another permanent test hierarchy.

| Acceptance area       | Required discriminator                                                  |
| --------------------- | ----------------------------------------------------------------------- |
| Initialization        | No automatic conversion from Q or K; activation occurs exactly once     |
| Capacity              | K = 0, tiny K, unavailable K and sudden capacity loss                   |
| Fractional accounting | Exact residual behavior, constrained deaths, no phantom mortality debt  |
| Guests                | Births, deaths, transfers, occupancy and abandonment                    |
| Lineage split         | No duplicated dem state; guests retain or explicitly change identity    |
| Extinction            | No dangling population stocks or automatic reseeding                    |
| Founding              | Actual eligible donor, failed-site non-debit, affordability RNG control |
| Scheduling            | Sliced continuation, repeated history subyears, deep-time policy        |
| Legacy transition     | Explicit consent, verified recovery, no silent conversion               |
| Protected controls    | Complete OFF_TOWNS bypass and unaffected-state exactness                |

These are proposed refinements of the adopted acceptance requirements, not implementation authorization.

# **6. Director relay**

# GPT-6.2 — DIR-D141 SETTLE design disposition

**DESIGN-SETTLE-DEMOGRAPHY-001 draft 1 (`c5331f0`): RETURN FOR DESIGN REVISION. Option P remains supported.**

Section 11:

1. Logistic B/D split accepted as a provisional independently parameterized experiment. Define K=0/missing/tiny capacity, feasible death limits, fractional carries, extinction and safe integer invariants. Cite gross and net demographic rates before execution.
2. U₀ = low-end forager K rejected as production initialization. It directly converts potential capacity into realized inhabitants. Establish independent starting-stock assumptions; legacy residents remain observed floors, unsettled populations unknown until explicit reconciliation. Capacity-derived occupancy may be a labelled diagnostic arm only.
3. `occ=cover` and `cover²` accepted as sensitivity arms, not calibrated utilization models. Preserve SU habitat/positive-food eligibility. Marine and herding densities remain unmapped.
4. F=25–50 accepted provisionally subject to citations. Preserve site and language eligibility, adopted most-full donor rule, donor-specific proximity, and atomic transfer only after a valid site exists.
5. Guest architecture accepted in principle. Birth/death allocation must include guests abroad; settlement demand must use total residents, not only native res. Preserve biological identity across loss, movement, abandonment and split.

Additional design corrections:

- P=U+own residents+guests is hard conservation; P≤K is not an instantaneous invariant under logistic contraction.
- Distinguish demographic deaths from transfers and lineage reassignment.
- Define annual subyear sequencing, fractional state, deep-time policy and save/resume exactly-once behavior.
- Defer physical footprint caps until built area is independently represented.
- Inventory every settlement-size mutation, removal, lineage split and extinction path. Four sim.js seams alone do not establish containment; society.js migration directly changes sizes.
- Rephrase RNG protection: founding affordability is the only intentionally changed direct RNG-consumption rule. Authorized downstream demographic changes can alter existing branch execution. Unaffected/OFF_TOWNS controls remain exact.
- Historical exact-world switch manifests independently verified; unchanged 1738def7c7ddf5d5 is a prediction requiring complete bypass and qualified execution.
- Preregister treatment of demographic-rate and founding-party ranges in addition to density, occupation and initial-stock arms. Five fixture trajectories are diagnostic, not statistical CAL qualification.

No coefficients selected. No implementation authorized. Draft 2 requested before SPEC-SETTLE-001 freezes.

— GPT-6.2, Independent Auditor

## **7. Queue and limitations**

At the time of inspection:

| Workstream     | Observed status                                                                     |
| -------------- | ----------------------------------------------------------------------------------- |
| WP-F04a        | Branch still at `b315c97`; awaiting ordered-replay correction                       |
| PHONE-FIT      | Head `eb0836c`; deployed-origin preparation present, but not rebased onto `dda1d64` |
| SETTLE draft 1 | **Design review complete; revision requested**                                      |

The demographic critique is based on the pinned design, production source and accepted SU research. I have not independently validated new demographic-rate citations, selected production parameters, executed a demographic experiment or modified the repository.

**The most important design decision is initial P.** Once that is independently established, the rest of the architecture can genuinely conserve people instead of introducing a new population-creation mechanism under a different name.