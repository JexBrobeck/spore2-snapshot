# **DIR-D172 — Combined SETTLE A–C audit**

**Candidate:** `candidate/settle-ac-001` at [`29332ae`](https://github.com/JexBrobeck/spore2-snapshot/commit/29332ae6b46d12bd0c5a22ab9cc94cef4ca7ea33?utm_source=chatgpt.com)



Recorded conservation results confirmed

Stage D remains held



I agree with the Director's observation. The results demonstrate integer-population conservation across the tested initialization and sensitivity cases, but they do not yet demonstrate a functioning settlement expansion model across those cases.

There is an important difference between **conserving population** and **producing credible settlement behavior**. Stage B–C establishes considerably more confidence in the former than the latter.

## **1. Independent verification of the B–C results**

I retrieved the complete `results.json`, parsed all 92 runs and independently recalculated the population identities and annual accounting equations from their recorded values.

Fixture-arm runs

# **92**

Completed subyears

# **2,760**

Recorded arithmetic violations

# **0**

Refused daughter foundings

# **2,668**

| Campaign                   | Required | Recorded |
| -------------------------- | -------- | -------- |
| B — Initialization         | 16       | 16       |
| C — One-factor sensitivity | 40       | 40       |
| C — N₀ × K                 | 12       | 12       |
| C — K × net rate           | 8        | 8        |
| C — N₀ × F                 | 8        | 8        |
| C — Mortality at fixed net | 8        | 8        |
| **Total**                  | **92**   | **92**   |

The recorded matrix matches the preregistered structure.

Every recorded subyear satisfies:

\\[ P=U+\sum res+\sum guest \\]

and:

\\[ P\_{t+1}=P_t+B_t-D_t \\]

This is independent verification of the arithmetic in the published result file. It is not an independent execution of the simulation or its invariant assertions.

### **Source and parameter identity**

I compared the complete Git trees at the Stage A checkpoint `c85a975`, execution revision `431360c`, and published package `29332ae`.

| Comparison                | Verified differences                               |
| ------------------------- | -------------------------------------------------- |
| `c85a975` → `29332ae`     | `demog.js`, `sim.js`, new B–C harness and evidence |
| `431360c` → `29332ae`     | Four evidence files only                           |
| Frozen default parameters | Unchanged                                          |

The production changes after Stage A introduce explicit parameter passing through capacity, initialization, demographic flow and founding-party funding. They preserve the declared defaults.

The published package therefore contains the same implementation and harness that generated the B–C results.

One important qualification: the Director's Linux full-model comparison was performed at `c85a975`, before these two production files changed. That evidence remains valid for Stage A, but a final exact-pin qualified run is still needed.

## **2. Stage A — conservation and compatibility**

Accepted within experimental scope

I independently retrieved the Stage A tests, the resave comparison implementation and results, the targeted Windows gate, and the Director's qualified Linux logs.

### **Qualified Linux comparison**

I parsed both complete model-tier logs and compared every shared suite's recorded passed and failed counts.

| Measurement                    | Main `051d63b` | Stage A `c85a975` |
| ------------------------------ | -------------- | ----------------- |
| Model suites                   | 45             | 50                |
| Passing suites                 | 44             | 49                |
| Passing checks                 | 825            | 879               |
| Failing checks                 | 16             | 16                |
| Shared suite count differences | —              | **0**             |
| New SETTLE checks              | —              | **54/54**         |

The five new suites all pass. The archived knockout failure-name lists are identical.

The full model tier is not entirely green, but **no new model-suite failures are demonstrated**.

Both Linux logs identify the qualified Node 24.23.0 environment and matching runtime binary digest.

### **Stage A mechanism coverage**

| Requirement                             | Evidence assessment                              |
| --------------------------------------- | ------------------------------------------------ |
| Maritime landing and RNG preservation   | Accepted targeted evidence                       |
| Native-only daughter funding            | Production `growSettlements('active')` exercised |
| Failed-site non-debit                   | Tested                                           |
| Donor-specific proximity                | Tested                                           |
| Guest births, deaths and redistribution | Tested in controlled multi-lineage fixtures      |
| Mapped/unmapped boundary                | Blocked transfer tested                          |
| Absorption preserving ancestry          | Tested through production `_absorb()`            |
| Roster replacement preflight            | Tested                                           |
| Exactly-once retirement                 | Wrapper and sliced generator tested              |
| Integrated sack                         | Production society callback exercised            |
| Pace-change save/resume                 | Actual mature-world annual scheduler exercised   |
| Disabled-mode compatibility             | Five matched byte comparisons                    |

The daughter-founding Stage A fixture is particularly useful: the adopted donor starts with 80 natives, contributes 35, retains 45, and the alternate donor and U remain unchanged.

Consequently, successful daughter founding is **not wholly untested in the combined package**. It is unexercised in B–C's repeated demographic trajectories.

That distinction matters when defining the next assignment.

### **Disabled-mode resaves**

The five recorded comparisons cover settled, mature, wartorn, realms and ancient.

The implementation in [`tests/settle-resave.js`](https://github.com/JexBrobeck/spore2-snapshot/blob/29332ae/tests/settle-resave.js?utm_source=chatgpt.com) performs a direct byte comparison between the baseline and candidate canonical trees and encoded saves, rather than relying exclusively on fingerprints.

I accept the recorded results as evidence of disabled-mode compatibility for those five fixtures. I have not regenerated the bytes independently.

### **Integrated sack**

The Stage A integrated wartorn fixture invokes the production conquest callback through a controlled campaign outcome.

## **Population conservation during sack**

Before

# **42,139**

After

# **42,065**

Deaths

−74

Survivors transferred

**101**

Deaths incorrectly including migration

−175

The planted migration-as-death defect reduces the population to 41,964 and is correctly rejected.

The test includes mixed ancestry in the sacked town. It supports the transaction mechanism and total conservation, although an explicit destination-by-ancestry reconciliation would strengthen the cross-lineage evidence.

**I uphold the Director's Stage A acceptance and the authorization already granted for B–C.**

## **3. Stage B — initialization and population trajectories**

The results show that the initialized cohort and environmental capacity are now distinct quantities, as intended.

## **Population after 30 subyears**

Static habitat, frozen default rates, different initial cohorts

N₀ = 1,0003,16010,000

Forager · small

2,426

-23.2%

Forager · large

3,338

+5.6%

Farmer · small

4,108

+30.0%

Farmer · large

4,248

+34.4%

Recorded campaign results, not extrapolated forecasts.

The direction of change is coherent with the intended demographic equations.

- Small forager habitats contract when initialized above capacity.
- Large forager habitats permit modest growth below capacity.
- Farmer populations grow more rapidly at the frozen potential rates.
- Increasing N₀ does not automatically increase habitat capacity.

This is a meaningful improvement over treating ecological abundance, population initialization and settlement size as interchangeable quantities.

However, almost all of this population remains outside settlements.

## **4. Why every daughter founding was refused**

### **SET-BC-F01 — Settlement exposure failure (P2, Stage D blocker)**

The source explains why the Director observed identical founding outcomes in all 92 runs.

The synthetic habitat in [`tests/t_settle_bc.js`](https://github.com/JexBrobeck/spore2-snapshot/blob/29332ae/tests/t_settle_bc.js?utm_source=chatgpt.com) consists of isolated productive cells:

- Two cells in the small fixture.
- Eight cells in the large fixture.
- Productive cells spaced seven columns apart.
- One eligible lineage per fixture.
- Fixed ecological conditions.

The production town-demand calculation in [`sim.js:3531–3545`](https://github.com/JexBrobeck/spore2-snapshot/blob/29332ae/sim.js?utm_source=chatgpt.com#L3531-L3545) depends on food within the town's local radius.

Consequently, these fixtures can support a large lineage-wide carrying capacity while still giving individual towns very little local food demand.

At the default founding-party size:

\\[ F=35,\qquad 2F=70 \\]

The initial settlement receives 35 people, but its low local demand causes subsequent residents to return to U.

## **Default cohort: population distribution after 30 subyears**

**Forager small**

2,426 people

Unsettled: 2,419

Town: 7 (0.29%)

**Forager large**

3,338 people

Unsettled: 3,331

Town: 7 (0.21%)

**Farmer small**

4,108 people

Unsettled: 4,086

Town: 22 (0.54%)

**Farmer large**

4,248 people

Unsettled: 4,226

Town: 22 (0.52%)

Unsettled U

Town residents

The resulting 7-person forager camps and 22-person farmer settlements never reach the donor threshold.

**This is a fixture exposure problem with a potentially important underlying design implication.** It is not evidence that the founding transaction itself is broken.

The question that now needs answering is whether representative productive terrain regularly permits a settlement to accumulate 70 native residents under the frozen rules.

If it does not, SETTLE could conserve people perfectly while preventing meaningful civilizational expansion.

Do not lower F, increase food demand or change the donor threshold in response to these results. First establish whether the mechanism works under a deliberately exposing habitat.

## **5. The U = K diagnostic deserves explicit attention**

### **SET-BC-F02 — Large hypothetical censuses (P2, interpretation limitation)**

The diagnostic results are substantial:

## **Capacity-derived hypothetical initial census**

Logarithmic bar scale · raw K rounded to the nearest person for initialization

Forager small

660

Forager large

9,666

Farmer small

29,541

Farmer large

432,510

Largest diagnostic relative to default cohort

## **136.9×**

The farmer-large result follows from the implemented capacity formula:

\\[ K=\rho\sum_k A_k\\,occ_k \\]

The fixture's occupied-equivalent area is approximately 305,877 km². At 1.414 people/km², that yields approximately 432,510 people.

This is consistent with the formula rather than an obvious arithmetic overflow or accidental multiplication.

But the diagnostic illustrates three problems with treating capacity as a census:

| Quantity                   | Farmer-large diagnostic |
| -------------------------- | ----------------------- |
| Initial population         | 432,510                 |
| Final population           | 432,510                 |
| Final unsettled population | 432,488                 |
| Final town residents       | 22                      |
| Births over 30 subyears    | 519,012                 |
| Deaths over 30 subyears    | 519,012                 |

The model creates enormous demographic turnover while its settlement geography remains almost unchanged.

Approximately **99.995% of the population remains unsettled**.

This reinforces the original design decision to keep U = K as a diagnostic only. K estimates potential support under the assumed occupation and density model; it does not independently establish that these people exist.

### **Capacity and settlement demand are different scales**

The capacity calculation uses physical tile area and density. The local town food-demand calculation uses the existing gameplay food function.

Those two quantities are not automatically calibrated to each other.

That mismatch was already a concern in the settlement-demography research. B–C now exposes it particularly clearly.

I recommend that Stage D eventually report, separately:

- Lineage-wide K.
- P and U.
- Town residents and settlement fraction.
- Individual town food targets.
- Maximum native donor population.
- Number of eligible, affordable and successful daughter attempts.

**Do not normalize away the 432,510 result.** Preserve it as evidence of why capacity-derived initialization is unsuitable for production under the current assumptions.

## **6. Stage C — sensitivity findings**

### **Population sensitivity at N₀ = 3,160**

## **One-factor sensitivity**

Final population after 30 subyearsForager small

Default

2,426

Density low

1,471

Density high

3,036

Cover squared

1,381

Net growth low

2,991

Net growth high

2,058

Mortality 2%

2,425

Mortality 4%

2,426

Party 25

2,426

Party 50

2,426

### **Findings**

**Density and occupation matter most in crowded habitats.** Squaring occupation reduces the small-forager capacity from approximately 660 to 188, with substantial additional population contraction.

**Potential growth rate interacts with crowding.** Higher potential growth produces faster contraction in the over-capacity small-forager fixture. This is consistent with the registered equation's crowding term, rather than necessarily indicating inverted birth logic.

**Mortality at fixed net growth barely changes final population.** This is mathematically expected when births and baseline deaths change together. It does not establish that gross turnover is unimportant for settlement composition, ancestry or exceptional losses.

**Founding-party sensitivity remains unqualified.** Changing F from 25 to 50 does not alter final lineage population in these fixtures. That is not surprising for a conservative transfer. But because successful daughter foundings never occur, the results cannot establish how F affects settlement expansion.

### **SET-BC-F03 — Interaction rows are deterministic repeats, not independent samples (P3)**

I grouped all 92 records by fixture and complete parameter configuration.

Unique configurations

# **60**

Repeated configurations

# **32**

All repeated configurations produce identical complete recorded subyear sequences.

The repeats are legitimate under the preregistered matrix and provide useful consistency evidence.

Nevertheless, 92 executions should not be presented as 92 independent parameter configurations or stochastic replications. All arms use the same registered starting RNG seed.

No matrix correction or parameter change is required.

## **7. Accounting oracle limitations**

### **SET-BC-F04 — Common-mode arithmetic risk (P2)**

The B–C harness obtains its expected births and deaths using `D.flow()`, then calls the production demographic stage, which also uses `D.flow()`.

```
const expected = D.flow(people.dem, stock, before.K, rates);
```

That is a useful check that production scheduling does not create unexplained net population changes.

It is not an independent verification of the demographic formula itself. A shared defect in `D.flow()` could affect both the expected and actual values and still satisfy the accounting assertion.

The recorded P is also constructed directly from U, residents and guests, rather than coming from an independent population counter.

The Stage A mechanism tests partly mitigate these concerns, but the next exposure package should add independent arithmetic for selected cases, including fractional carries, birth/death allocation and local redistribution.

No need to duplicate the entire simulation. A small, independently calculated expected-results table would suffice.

### **SET-BC-F05 — Cross-lineage accounting is not exposed in B–C (P2)**

The B–C fixtures contain exactly one lineage. Cross-lineage transfer, guest births and blocked mapped/unmapped crossings therefore cannot happen.

All zero guest and blocked-crossing values must be described as **zero exposure**, not successful validation of those mechanisms.

The combined Stage A package has positive guest and transfer tests, but B–C does not establish that these behaviors remain conserved through repeated demographic subyears alongside settlement expansion.

Furthermore, checking only global P would permit a defect that transfers ancestry between lineages while conserving the global headcount.

The next fixture needs a **per-lineage** accounting oracle.

## **8. Required supplemental exposure before a Stage D decision**

I recommend an append-only supplemental A–C exposure package. Preserve `29332ae` and its entire preregistered result matrix unchanged.

This is not a new calibration campaign. It is a targeted qualification of mechanisms that the original fixtures did not exercise.

| Fixture                      | Required exposure                               | Required evidence                                                    |
| ---------------------------- | ----------------------------------------------- | -------------------------------------------------------------------- |
| Productive forager territory | At least one successful daughter founding       | Exact donor debit, daughter credit, unchanged lineage P              |
| Productive farmer territory  | At least one successful daughter founding       | Same, followed by further demographic subyears                       |
| Founding threshold pair      | Native stock 69 versus 70 at F = 35             | Refusal versus success under otherwise identical eligible conditions |
| Mixed-ancestry donor         | Total size sufficient but natives insufficient  | Refusal; guests never fund founding                                  |
| Two mapped lineages          | Actual production migration between their towns | Per-lineage P preserved; guest identity retained                     |
| Mapped/unmapped pair         | Attempted crossing in both directions           | Blocked transfer, unchanged stocks, correct ledger/counter           |
| Mixed town after migration   | Subsequent births, deaths, leaving and settling | Correct per-ancestry allocations and derived town size               |

For the productive terrain fixtures, use contiguous habitat with suitable local food supply and available daughter sites. Keep the actual production town-target calculation enabled.

An established donor may be seeded explicitly for a controlled threshold test, but at least one expansion fixture should demonstrate that a town grows naturally from its initialized founding party into an affordable donor.

### **Required controls**

The exposure report should identify the exact source path and show that the fixture rejects:

- Founding without debiting its donor.
- Founding with insufficient native residents.
- Funding a party from guests.
- Counting migration as mortality.
- Changing a migrant's ancestry to the destination town's owning lineage.
- Allowing a mapped/unmapped crossing.

The relevant clean controls must pass before these mutants earn detection credit.

### **Exact-pin regression**

After any necessary harness-only additions, run the qualified Linux shared model tier against the final A–C candidate. Verify the disabled-mode resave comparisons again if production source changes.

The existing comparison at `c85a975` remains valid historical evidence; it should not silently stand in for qualification of the later parameterized implementation.

## **9. Stage D and production boundaries**

### **SET-BC-F06 — Legacy transition remains a separate requirement**

The current `Demog.subyear()` correctly marks previously settled eligible lineages as legacy with U unknown. It does not silently reinterpret existing town populations as a fully reconstructed census.

That is the correct safety behavior for the current experiment.

However, the eventual explicit, backed-up legacy transition required by SPEC-SETTLE-001 §8 has not been qualified by that unknown-state test. Before Stage D exercises enabled demography on existing saves, the experimental initialization or reconciliation policy must be clearly specified and disclosed.

Production migration, consent and save-transition acceptance remain separate from the A–C experiment.

## **Final audit register**

| ID         | Finding                                               | Severity | Required disposition                             |
| ---------- | ----------------------------------------------------- | -------- | ------------------------------------------------ |
| SET-BC-F01 | No successful daughter founding in B–C                | P2       | Supplemental exposure                            |
| SET-BC-F02 | Capacity-derived census and settlement-scale mismatch | P2       | Preserve diagnostic; investigate exposure        |
| SET-BC-F03 | 32 repeated configurations                            | P3       | Correct interpretation                           |
| SET-BC-F04 | Shared flow oracle                                    | P2       | Independent arithmetic controls                  |
| SET-BC-F05 | No B–C cross-lineage exposure                         | P2       | Multi-lineage production-path qualification      |
| SET-BC-F06 | Legacy transition not qualified                       | P2       | Explicit policy before applicable integrated run |

**Stage A — conservation**

Combined source and recorded evidence reviewed

Accepted

**Stage B–C — registered execution**

92 runs, 2,760 subyears; recorded arithmetic confirmed

Accepted

**A–C experimental qualification**

Additional mechanism exposure and final-pin regression

Conditional

**Stage D**

Await supplemental exposure audit and Director decision

Held

**Production activation**

No parameter changes, reference re-cuts or enabled merge

Unauthorized

**My recommendation is to retain SETTLE's architecture and every frozen parameter.** The conservation work is a substantial achievement. The next question is whether the conserved population can actually build and sustain a growing civilization under the existing ecological and settlement rules.

The Director's decision to require positive daughter-founding and cross-lineage exposure before Stage D is justified and adopted in this audit.

DIR-D172's WHY-SUBJECT integration and layout-harness dispositions are also acknowledged. Preserve both the failed and passing PHONE-FIT hold-cluster logs.

**Audit limitations:** I independently inspected the candidate trees, production source, harnesses, preregistration, published results and qualified Linux logs. I recalculated the recorded population identities, annual arithmetic, configuration uniqueness and shared-suite count comparisons. I did not independently execute the simulation, regenerate the five saves or reproduce the planted defects. The supplemental fixtures and independent arithmetic controls are audit recommendations, not completed evidence. No repository files were modified.