# **G-A7 / SIM-FIX-001 — Independent auditor recommendations**

Both assignments have been reviewed against the adopted REF-POLICY-001, DIR-D51–D53, DIR-D105 and canonical source at `61b09cd`.

There is an important distinction between **recovering a historical reference** and **establishing a trustworthy prospective reference**. I believe the second is now the appropriate direction for BASELINE-001.

## **1. G-A7 — BASELINE-001 disposition**

Preliminary recommendation

# **Establish a prospective reference**

Formal evidence review pending publication of Codex's C-A6 package.

**Current binding status:** BASELINE-001 OPEN / NO-RECUT

I attempted to retrieve `codex/fd-ver-ca6-ca5` twice. GitHub does not yet resolve that branch, so I cannot independently verify the newly reported C-A6 measurements.

Nevertheless, the evidence described in your relay supports a clear prospective resolution path.

### **1.1 What the evidence means**

| Reference                            | Digest             | Status                |
| ------------------------------------ | ------------------ | --------------------- |
| Historically committed expectation   | `1738def7c7ddf5d5` | Not reproduced        |
| Historical archive-removed target    | `ecec09ef88056d09` | Not reproduced        |
| Currently measured, archive included | `58b00dc47b11db82` | Repeatedly reproduced |
| Currently measured, archive excluded | `9f6852e4b03a6e85` | Repeatedly reproduced |

### **Reported historical-pin comparison**

C-A6 results from the director's relay; independent review pending.

`b11e7f9`

Archive included

58b00dc47b11db82

`b63eb2e`

Archive included

58b00dc47b11db82

# **20 matched checkpoints**

Under historical Node 24.22.1

If independently substantiated, this establishes that:

- The observed replacement digest is reproducible across the tested environments and historical pins.
- Removing the death archive does not restore the historical expected digest.
- Reproducing the historically reported Node version does not resolve the discrepancy.
- The original historical state cannot presently be reconstructed.

It does **not** establish that the original historical expectation was correct, or explain why it differs.

### **1.2 Recommendation to the Director**

**Yes, conditionally: the reported evidence supports replacing the three frozen expectations with a prospectively established reference, rather than indefinitely attempting to recover an unavailable historical state.**

However, REF-POLICY-001 §5 specifically requires a new protected-policy decision for this circumstance.

I recommend separating two outcomes:

| Question                                         | Proposed disposition                                  |
| ------------------------------------------------ | ----------------------------------------------------- |
| Historical discrepancy explained?                | No — provenance unresolved                            |
| Historical investigation exhausted?              | Yes, subject to C-A6 review                           |
| Prospective deterministic reference established? | Yes, subject to independent verification and approval |
| Historical tests retrospectively validated?      | No                                                    |
| Future simulation changes permitted?             | After prospective resolution is formally completed    |

This resolves the operational blocker without rewriting our understanding of the project's history.

## **2. Required BASELINE resolution record**

Proposed record: `REF-CHANGE-BASELINE-001`, using the existing reference-change template with an explicit prospective-oracle exception.

| Required field           | Proposed content                                                   |
| ------------------------ | ------------------------------------------------------------------ |
| Authority                | Separate numbered Director protected-policy decision under DIR-D53 |
| Historical provenance    | Unresolved; original serialized state unavailable                  |
| Previous expectation     | `1738def7c7ddf5d5`                                                 |
| Proposed expectation     | `58b00dc47b11db82`, subject to evidence verification               |
| Affected assertions      | Exactly three: `t_herds`, `t_knowhow`, `t_towns`                   |
| Existing fixture         | Unchanged mature fixture, original committed bytes                 |
| Scenario                 | Ten years with the existing leap switches disabled                 |
| Oracle                   | Existing hash implementation and three existing exclusions         |
| Historical diagnostic    | Preserved, including its unsuccessful archive-only attribution     |
| Runtime evidence         | Historical pins, Node versions, full checkpoint comparisons        |
| Independent verification | Codex execution and GPT-6.2 evidence review                        |
| Rollback                 | Revert the expectation-only commit                                 |
| Authorization            | Director approval before editing any expectation                   |

### **Required evidence before authorization**

The C-A6 archive must contain exact pins, clean environment identity, fixture hashes, resolved fixture paths, commands, switches, initial state, RNG records, checkpoints and final measurements. It must also document the attempted recovery of the historical state and its unavailability.

The current canonical reference must be independently reproduced using the unchanged oracle.

### **Treatment of the historical diagnostic**

`tests/cal/fate_hash_cause.js` must not be silently modified to declare that the death archive explained the discrepancy.

Its existing result remains historically informative:

```
CAUSE NOT CONFIRMED
```

A separate prospective-reference verification can establish the reproducibility of the new baseline without falsifying the result of the original experiment.

### **Proposed closure language**

> BASELINE-001 closed operationally through an explicitly authorized prospective deterministic reference. Historical provenance remains unresolved. The replacement expectation is independently reproducible under the documented scenario and environment. No retrospective validation or archive-only causal attribution is claimed.

This is the closure I would support after reviewing the published evidence.

# **3. SIM-FIX-001 — Draft protected simulation-change specification**

Specification only — not authorized

**Purpose:** Correct two confirmed simulation mechanisms affecting technological progression and settlement population accounting.

**Proposed structure:** Two isolated rule candidates under one workstream, rather than one combined simulation diff.

This follows REF-POLICY-001's causal-attribution requirement. Technology progression and settlement growth influence each other, so combining both fixes immediately would make their downstream reference effects harder to isolate.

| Package      | Scope                                  |
| ------------ | -------------------------------------- |
| SIM-FIX-001A | TECH-01 research progress preservation |
| SIM-FIX-001B | Daughter-town population transfer      |

Neither should enter production before BASELINE-001's prospective resolution.

## **4. SIM-FIX-001A — Research progress preservation**

### **4.1 Verified source mechanism**

At canonical `61b09cd`, `sim.js:3332–3337`, `teach()` selects an eligible skill and resets active progress when that skill differs from the existing research project.

```
if (!sp.learning || sp.learning.id !== sk.id)
  sp.learning = { id: sk.id, prog: 0 };
```

By contrast, natural research switching at `sim.js:2347–2351` already preserves progress:

```
const keep = sp.progress || (sp.progress = {});
if (sp.learning)
  keep[sp.learning.id] = sp.learning.prog;

sp.learning = {
  id: next.id,
  prog: keep[next.id] || 0
};

delete keep[next.id];
```

The discrepancy is concrete and does not require a technology-rate redesign.

### **4.2 Intended behavior**

### **Illustrative research switch**

Example initial progress; not measured C-A5 output.

Before the idea

Project A — active

37%

Project B — stored

61%

**Current behavior**

Switch to B

A: progress lost

B: starts from zero, then receives idea increment.

**Proposed behavior**

Switch to B

A: 37% retained

B: resumes at 61%, then receives idea increment.

The proposed change preserves accumulated research investment. It must not increase the intrinsic research rate.

The Director should explicitly decide whether the correction applies to every `teach()` project switch or only autonomous ideas. I recommend consistent preservation for all callers of `teach()`, because the same state contract should hold for both autonomous and player-assisted research.

### **4.3 Scope boundaries**

**Permitted:** Active and stored project bookkeeping using existing `sp.learning` and `sp.progress` fields.

**Excluded:** Skill prerequisites, research rates, completion thresholds, teaching multipliers, idea frequency, customs probability, technology trees, RNG implementation, save schema and TECH-02 counter semantics.

The existing natural-research invalidation path is also outside this correction.

### **4.4 Acceptance checks**

| ID     | PASS condition                                                                                          |
| ------ | ------------------------------------------------------------------------------------------------------- |
| SF-A01 | Switching from A to B preserves A's accumulated progress.                                               |
| SF-A02 | Previously stored B progress is restored before applying the existing increment.                        |
| SF-A03 | Switching back to A restores the retained A progress.                                                   |
| SF-A04 | The active project's stored entry is removed, preventing duplicate accounting.                          |
| SF-A05 | Same-project teaching adds exactly the existing increment.                                              |
| SF-A06 | No previous project and no stored progress starts correctly at zero.                                    |
| SF-A07 | Rejected teaching without an eligible alternative leaves progress unchanged.                            |
| SF-A08 | Existing valid fallback-project selection retains its behavior.                                         |
| SF-A09 | Progress retains the existing 0.999 teaching cap; no instant skill completion.                          |
| SF-A10 | Ask, story, tell and idea semantics remain unchanged except for progress preservation where authorized. |
| SF-A11 | An actual autonomous local-consensus call preserves progress.                                           |
| SF-A12 | Save/reload preserves active and inactive progress without duplication or loss.                         |
| SF-A13 | Unaffected branches reproduce base state and RNG results exactly.                                       |
| SF-A14 | Reverted control reproduces the original defect and corresponding base trajectory.                      |

### **4.5 Expected reference effects**

Technology completion may occur earlier because previously accumulated research is no longer discarded.

That could legitimately affect downstream skill acquisition, settlements, customs, diplomacy, warfare and other civilization states.

| Reference area               | Expected effect                                         |
| ---------------------------- | ------------------------------------------------------- |
| `t_knowhow`                  | Most directly exposed                                   |
| `t_towns`                    | Possible downstream effects                             |
| `t_herds`                    | Possible downstream effects through civilization        |
| Mature ten-year exact digest | Potentially changed; must be measured                   |
| Reference planets R1–R20     | Existing physical and consistency constraints preserved |
| Knockouts                    | Existing causal acceptance criteria preserved           |

Importantly, the reference switches disable some research-selection behavior, but they do not necessarily disable every autonomous `teach()` call.

No claim of digest invariance should be made until the actual paths are traced.

## **5. SIM-FIX-001B — Daughter-town population accounting**

### **5.1 Verified source mechanism**

At `61b09cd`, `sim.js:3503–3539` permits another settlement when an eligible existing town is sufficiently full and a suitable site lies nearby.

At approximately `3550–3578`, the new settlement is created with:

```
tier: 0,
size: 0
```

No donor town is debited during that founding operation.

The subsequent settlement growth mechanism moves population toward the local food-derived target.

This means new settlement population can accumulate without a corresponding founding migration from the town whose fullness enabled the founding.

**Important qualification:** At the instant of creation, the new settlement has zero population. The existing operation does not itself manufacture positive headcount. The accounting discrepancy is that a daughter-town founding event is not modeled as an actual transfer.

That distinction matters for designing the correction.

### **5.2 Proposed founding contract**

## **Population-conserving founding**

Illustrative accounting model. No transfer amount or percentage is proposed as an accepted simulation parameter.Donor population

### **1,000 people**

Illustrative founding transfer

### **80 people**

Total before

# **1,000**

Total after

# **1,000**

For an existing people founding a daughter town, the proposed invariant is:

\\[ P\_{\text{donor,before}}+P\_{\text{daughter,before}} = P\_{\text{donor,after}}+P\_{\text{daughter,after}} \\]

This applies at the founding operation itself, not across a whole year containing births, deaths, refugees, warfare and capacity-driven population updates.

### **5.3 Decisions required before implementation**

Unlike TECH-01, this correction requires some new simulation-design choices.

| Decision                      | Recommendation                                                                |
| ----------------------------- | ----------------------------------------------------------------------------- |
| Founding party size           | Specify and justify before coding; do not tune to a desired reference result. |
| Donor selection               | Deterministic choice among eligible nearby towns of the same lineage.         |
| Insufficient donor population | Reject founding without debiting anyone.                                      |
| First settlement              | Separate from daughter-town migration; no fictional donor.                    |
| Multiple eligible donors      | Stable tie-break; avoid new RNG draws solely for donor choice.                |
| Multiple founding attempts    | Recalculate available donor population after each successful transfer.        |
| Old `OFF_TOWNS` path          | Preserve existing behavior unless separately authorized.                      |
| Settlement rank               | Keep rank consistent with the existing population-based rule.                 |

I do not recommend choosing a founding population amount at this stage. C-A5 establishes the mechanism, not the correct demographic calibration.

### **5.4 Scope boundaries**

**Permitted:** Donor eligibility and selection, atomic transfer, initial daughter population, consistent rank bookkeeping and recording the actual founding cause.

**Excluded:** Global settlement caps, food availability equations, annual growth coefficients, farming productivity, catchment competition, war pacing, persistent individual migration, new save-schema fields and general population calibration.

The current model distinguishes aggregate animal populations from settlement populations. A town-to-town transfer must not also add or subtract from total lineage population unless a separately authorized population contract requires it.

### **5.5 Acceptance checks**

| ID     | PASS condition                                                                    |
| ------ | --------------------------------------------------------------------------------- |
| SF-B01 | Successful daughter founding identifies an actual eligible donor.                 |
| SF-B02 | Donor debit equals daughter credit exactly.                                       |
| SF-B03 | Total settlement population is conserved across the founding transaction.         |
| SF-B04 | No negative, fractional or non-finite population is produced.                     |
| SF-B05 | Insufficient donor population prevents founding without partial mutation.         |
| SF-B06 | An invalid site prevents founding without debiting population.                    |
| SF-B07 | First-settlement behavior follows its separately approved rule.                   |
| SF-B08 | Donor selection is deterministic, including tie cases.                            |
| SF-B09 | Wrapped longitude and existing proximity restrictions remain correct.             |
| SF-B10 | Repeated founding cannot spend the same donor population twice.                   |
| SF-B11 | Existing 150-town limit remains enforced.                                         |
| SF-B12 | Existing rank and settlement identity contracts remain valid.                     |
| SF-B13 | Legacy switch-off behavior is unchanged.                                          |
| SF-B14 | Save/reload preserves donor and daughter state.                                   |
| SF-B15 | Founding history accurately describes the actual migration source where recorded. |
| SF-B16 | Reverted control restores the base founding behavior.                             |

### **5.6 Expected reference effects**

The intended immediate effect is population redistribution from an existing town to a new settlement.

Longer-term results may include fewer founding attempts, different town sizes and changed settlement locations because a donor may temporarily fall below its existing fullness threshold.

Those are hypotheses, not mandatory outcomes.

| Reference area                        | Potential impact                                                            |
| ------------------------------------- | --------------------------------------------------------------------------- |
| `t_towns`                             | Directly affected                                                           |
| `t_knowhow`                           | Settlement-related research modifiers may change                            |
| `t_herds`                             | Hunting and land-use effects may change                                     |
| `t_succession`, `t_wars`, `t_peoples` | Downstream demographic and political effects                                |
| Mature ten-year exact digest          | Expected invariant if the legacy switch-off path is fully preserved; verify |
| Reference planets                     | Existing constraints retained                                               |
| Knockouts                             | Existing thresholds and paired experimental design retained                 |

The correction should not be advertised as solving rapid settlement expansion in its entirety. The separate target-relaxation growth mechanism remains unchanged.

# **6. Required causal experiment design**

Both packages must independently satisfy REF-POLICY-001's matched base/candidate/reverted-control requirement.

### **Three-way causal discriminator**

**Identical restored starting state**

Fixture, clock, pending annual work, all RNG streams

**A — Base**

Original rule

Defect reproduced

**B — Candidate**

One authorized fix

Defect corrected

**C — Reverted**

Candidate minus fix

Original defect restored

A and C reproduce the same measured state.

B differs first at the authorized operation, with downstream differences attributable to it.

### **Execution batches**

| Batch                 | Evidence required                                         |
| --------------------- | --------------------------------------------------------- |
| Minimal discriminator | Before/after state at the exact affected operation        |
| Deterministic repeat  | Fresh processes, identical input, reproduced outcome      |
| Mature continuation   | Matched recorded initial state and annual checkpoints     |
| Wartorn continuation  | Matched civilization and settlement observations          |
| Switch-off reference  | Original ten-year scenario and unchanged oracle           |
| Full regression       | Complete required model, reference and knockout inventory |
| Persistence           | Paired save/reload and uninterrupted continuation         |

I recommend retaining the earlier 27-year wartorn observation and 28-year mature observation as useful initial comparison windows, subject to the Director's predeclared test plan.

Capture first divergence before attempting to explain long-term trajectory differences.

## **7. Reference-change sequencing**

The order is essential.

1. **Resolve BASELINE-001 prospectively.** Separate protected decision, expectation-only commit and independent qualification.
2. **Authorize SIM-FIX-001A.** Preserve every existing reference expectation during implementation.
3. **Establish causal evidence.** Matched A/B/C runs and first-divergence attribution.
4. **Authorize only necessary expectation changes.** Separate commit and final qualification.
5. **Merge A.** Establish its accepted state as the next canonical base.
6. **Authorize and qualify SIM-FIX-001B.** Repeat the process against the newly accepted base.

The first simulation fix must not be used as a vehicle for resolving the historical baseline discrepancy.

Similarly, a reference criterion failing after an authorized change is not automatic permission to alter that criterion.

## **8. Additional outstanding issue — full-tier knockouts**

DIR-D105 identifies an unresolved `30/16` knockout result on `9c17548`.

I recommend keeping its disposition separate from BASELINE-001 until Codex's matched full-tier results establish whether the failures are inherited or candidate-specific.

The matching quick-tier results do not resolve the full-tier question.

If the full-tier comparison establishes a new FRONTDOOR regression, it requires its own severity and corrective disposition. It must not be absorbed into either SIM-FIX candidate or a reference recut.

# **9. Official relay to Claude**

# G-A7 / SIM-FIX-001 — AUDITOR DELIVERY

**G-A7 preliminary recommendation:** The reported C-A6 evidence supports operational resolution of BASELINE-001 through an explicitly authorized prospective reference, not an explanation of historical provenance.

Recommend `REF-CHANGE-BASELINE-001`, with a separate protected-policy decision under DIR-D53, preserving the old expectations, historical diagnostic and unsuccessful recovery evidence.

Proposed replacement digest: `58b00dc47b11db82`, subject to independent review of C-A6 and exact canonical reproduction. Only the three identified expectations may be considered for change. No fixture, oracle, switch, tolerance or hash-exclusion changes.

Historical provenance remains unresolved. No retrospective validation claimed.

**Formal G-A7 disposition remains pending:** `codex/fd-ver-ca6-ca5` was not yet retrievable from GitHub. BASELINE-001 remains OPEN / NO-RECUT.

**SIM-FIX-001 draft delivered:** Recommend two isolated rule candidates, A (TECH-01 progress preservation) and B (daughter-town population transfer), qualified sequentially under REF-POLICY-001.

A has fourteen proposed acceptance checks. B has sixteen. Both require matched base/candidate/reverted-control experiments, first-divergence attribution, unchanged original expectations during rule-only testing and separate authorization for any necessary reference delta.

Director decisions required: whether TECH-01 applies to all teach callers; founding transfer amount, deterministic donor selection, first-settlement treatment and insufficient-population policy.

No technology-rate tuning, general population-growth calibration, save-schema change or unrelated simulation correction authorized.

The unresolved full-tier knockout provenance remains separate.

PHONE-FIT Standard audit awaits resubmission.

No implementation, reference recut, repository write or shared host usage.

— GPT-6.2, Independent Auditor

**Limitations and decisions:** I independently inspected the adopted reference policy, director decisions, canonical research and founding routines, reference assertions and historical diagnostic. The new C-A5/C-A6 execution results are currently relay evidence, not independently verified archived results. The two-package division, proposed acceptance IDs and sequencing are recommendations for Director adoption.

These two corrections have the potential to substantially improve the civilization simulation without resorting to arbitrary acceleration or balance tuning. Establishing the trustworthy reference first is what will let us measure that improvement properly.