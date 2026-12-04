# **DIR-D142/D143 — Independent audit and design review**

Canonical `main` at `dda1d64` is source-confirmed. The qualified 35/35 reference execution is acknowledged from the Director's relay, with the historical expectations retained.

WP-F04a arrived during this review, so I audited it first. The PHONE-FIT branch remains at `eb0836c`, awaiting its accepted-base rebase.

## **1. WP-F04a —&#x20;**`e12dda0`

APPROVED

Ordered memory replay accepted

**Exact candidate:** `e12dda04f8e8d953542ce7a8ff902c04bb7a2bff`\
**Delta base:** `b315c97`

The correction preserves the existing memory mechanism instead of introducing a new aggregation rule.

| Requirement                    | Verified result                         |
| ------------------------------ | --------------------------------------- |
| Individual story contributions | Retained in original witness order      |
| Original strengthening weight  | 0.3 per witness                         |
| Authoritative memory mechanism | Unchanged `Memory.remember()`           |
| Bounded local storage          | First 128 reports retained              |
| Overflow policy                | Later reports discarded and counted     |
| Eligibility                    | Revalidated at Intervene                |
| Replay prevention              | Pending queue deleted after application |
| Autonomous memories            | Immediate behavior preserved            |

The overflow policy applies only to pending watched reports. It does not impose a new cap on autonomous memory formation.

### **Matched evidence**

Prior candidate

# **7/10**

3 expected failures

Corrected candidate

# **10/10**

All focused controls

Phone browser

# **6/6**

Zero page errors

Both requested memory-strengthening discriminators now pass exactly.

The multi-witness test even detects the floating-point distinction between sequential increments (`0.6499999999999999`) and the prior aggregated increment (`0.65`).

The distinct-history control exercises the more consequential difference: the original memory selection and reinforcement behavior is reproduced through ordered calls.

The third control verifies that a 130-report sequence retains the first 128 reports, counts two omissions and clears the pending state after Intervene.

### **Verdict**

**WP-F04 and WP-F04a are approved for integration.** No additional correction round requested.

The bounded overflow policy is an acceptable implementation choice, with its behavior explicitly disclosed. The existing WATCH-PURITY correction findings can close once the accepted delta is integrated and its relevant combined checks pass.

Retain the distinction between closure of these identified mutation paths and the broader M1 observation-purity qualification.

The new archived logs were inspected directly. I did not independently rerun the browser or model suites.

# **2. SETTLE demographic design — Draft 2**

**Review pin:** `d88dec4`\
**Disposition:** Architecture accepted; targeted amendments required before specification freeze.

Draft 2 addresses the central objections to draft 1. The separation between Q, K and P is now substantially stronger, and the three operation families provide a workable foundation for conserved demographic accounting.

I support proceeding toward the experimental specification, subject to the remaining boundary conditions below.

## **2.1 Answers to the four questions in §14**

| Question                         | Disposition                               |
| -------------------------------- | ----------------------------------------- |
| Fixed initial cohort N₀          | Accept as a provisional model assumption  |
| Legacy U initialization          | Accept with explicit reconciliation       |
| Donor retains at least F         | Accept                                    |
| One-factor-at-a-time sensitivity | Accept with targeted interaction controls |

### **Q1 — Fixed founding cohort N₀**

**Accepted for experimentation.**

A fixed cohort independently specified before execution resolves my objection to converting K or Q directly into individuals.

However, population estimates from early human history must be interpreted carefully. Global census population, effective genetic population, regional population and local founding groups are different quantities.

Evidence for one does not automatically justify another.

The proposed 3,160 individuals should therefore be described as a **model initialization assumption informed by demographic evidence**, not an empirically established population size for every newly settlement-capable alien lineage.

Record its exact integer value as 3,160 rather than approximately 3,160 in the executable preregistration.

Production adoption remains contingent on the experiment and Director approval. Declaring a default before execution protects against retrospective tuning; it does not establish scientific validity by itself.

### **Q2 — Legacy unsettled population**

Accept:

\\[ U\_{\text{legacy}}=\max(0,N_0-R\_{\text{observed}}) \\]

This yields:

\\[ P_0=\max(N_0,R\_{\text{observed}}) \\]

Unlike draft 1, it neither converts capacity into people nor automatically adds the entire starting cohort on top of existing residents.

### **Proposed legacy reconciliation**

Starting cohort assumption: 3,160 individualsObserved settlement residents

Preserved residents

## **1,500**

Assumed unsettled

## **1,660**

Initial P

## **3,160**

Observed

Assumed

Observed inhabitants are preserved even when their total exceeds N₀.

Before reconciliation, U remains unknown. Do not represent unknown as a known zero in the UI or serialized state.

The migration notice should distinguish observed inhabitants from newly assumed unsettled inhabitants. Both belong in the reconciliation record.

Legacy biological composition also remains uncertain: assigning existing residents to their town's founding lineage is an explicit compatibility assumption, not recovered ancestry.

### **Q3 — Daughter affordability of at least 2F**

Accepted as a new minimum-retained-population rule.

At the declared default F = 35, an eligible donor must contain at least 70 eligible native residents before founding.

| Donor before | Daughter receives | Donor after | Result   |
| ------------ | ----------------- | ----------- | -------- |
| 69           | 0                 | 69          | Refused  |
| 70           | 35                | 35          | Eligible |
| 120          | 35                | 85          | Eligible |

The threshold must apply to `st.res`, not total `st.size`, unless the Director explicitly authorizes guest participation in founding.

A town with 50 native inhabitants and 30 guests cannot provide a native founding party of 35 while retaining another 35 native inhabitants.

Existing site eligibility, donor selection, settlement caps and atomic transfer requirements remain binding.

### **Q4 — One-factor-at-a-time sensitivity**

Accept Stage C as a screening experiment, but require a small number of preregistered interaction controls.

The most informative interactions are:

| Interaction                              | Reason                                                                     |
| ---------------------------------------- | -------------------------------------------------------------------------- |
| N₀ × effective capacity                  | Determines initial crowding and possible immediate demographic collapse    |
| Capacity × net growth rate               | Determines how quickly populations approach or exceed sustainable levels   |
| N₀ × founding-party size                 | Determines initial expansion affordability                                 |
| Gross mortality rate at fixed net growth | Exposes rounding and turnover differences concealed by identical net rates |

I do not recommend a full factorial campaign.

Use small synthetic fixtures for the interactions where possible, with selected combined stress arms before the full Stage D continuations.

Also specify whether the baseline mortality parameter δ is held at 3% throughout Stage C or independently varied over its cited range. The present matrix varies net growth but does not explicitly test gross mortality sensitivity.

# **3. Remaining design amendments**

## **SD2-F01 — Zero capacity and unknown capacity are different**

Required

The proposed fallback,

\\[ K\_{\mathrm{eff}}=\max(K,1) \\]

prevents division by zero but does not fully implement the stated behavior.

When K is zero and P is one, the substituted capacity creates a mathematical equilibrium at one individual. Fractional rounding may cause further small-population effects.

More importantly, a missing capacity estimate does not establish that the lineage's actual carrying capacity is zero.

I recommend separate branches:

| Capacity condition   | Required policy                                                |
| -------------------- | -------------------------------------------------------------- |
| Finite positive K    | Apply the adopted demographic equations                        |
| K = 0, verified      | Apply an explicitly defined zero-capacity survival/loss policy |
| K missing or invalid | Report unavailable capacity; do not infer a lethal environment |
| P = 0                | No births, no reseeding; clear inappropriate residuals         |

The zero-capacity policy must not bypass death feasibility or silently delete individuals.

## **SD2-F02 — Mapped and unmapped populations require a boundary contract**

Required

The revised design correctly excludes unresearched marine and herding-only density assumptions.

However, keeping those civilizations on the legacy rule creates a mixed-accounting problem when they interact with demographic-enabled civilizations.

For example, a mapped lineage might send refugees into an unmapped town. That town's legacy size relaxation could subsequently change its guest population without a corresponding birth, death or transfer.

The specification must address:

- Mapped-to-unmapped migration.
- Unmapped-to-mapped migration.
- An activated lineage acquiring or losing an unmapped subsistence practice.
- Guest populations in settlements using the legacy rule.
- Lineages losing settlement capability after activation.

**An activated population must not revert to unconstrained population generation merely because its subsistence classification changes.**

For the first experiment, I recommend restricting conserved demographic transactions to fully initialized populations and explicitly reporting any blocked cross-boundary operation. That restriction is experimental; production behavior requires its own decision.

## **SD2-F03 — Ecological extinction must reconcile P before removing the lineage**

Required

The statement that demographic state is removed only after its remaining stocks reach zero is correct in principle. The mutation inventory does not yet identify how that is guaranteed.

I independently checked `sim.js` at `dda1d64`.

Additional removal sites include:

| Source                 | Removal path                                           |
| ---------------------- | ------------------------------------------------------ |
| `sim.js:3892–3895`     | Ecological lineage extinction                          |
| `sim.js:4021–4025`     | Evolutionary lineage-cap displacement                  |
| `sim.js:4057–4061`     | Player-designed lineage displacing an existing lineage |
| `sim.js:1266`, `:3767` | Bulk animal clearing paths                             |

These can remove an animal lineage before `growSettlements()` processes its abandoned towns.

Returning surviving native residents to U after their lineage has already disappeared would leave an invalid destination. Guests abroad present the same problem.

Every removal path needs an explicit policy for its native residents, unsettled people and foreign guests. Surviving guests belonging to other lineages must not disappear merely because the host lineage is removed.

Do not treat disappearance of the Q record itself as sufficient demographic accounting.

## **SD2-F04 — Annual ordering must preserve actual causality**

Draft 2 substantially improves the sequencing contract, but two statements still conflict:

- Section 6 says calamity and famine losses precede crowding deaths.
- Section 8 places demographic flows before the subsequent civil phase.

The current source calls settlement development before civil development. Calamity and civil losses occurring later in that phase cannot reduce P before demographic flows that have already executed.

I recommend retaining the existing subsystem order for the first experiment:

1. Reconcile invalid or abandoned settlements before demographic processing.
2. Execute demographic subyears.
3. Execute the remaining existing civil and environmental phases.
4. Apply actual exceptional death and movement transactions when their source events occur.
5. Reconcile before the next authoritative consumer or completed checkpoint.

The subsequent demographic flow reads the resulting P.

Also define whether births are available to satisfy deaths in the same subyear. Both choices are possible discrete-time conventions, but the allocation basis must be consistent with the chosen convention.

A serialized carry is necessary for persistence; it is not by itself proof of exactly-once execution.

## **SD2-F05 — The founding RNG declaration needs one additional qualification**

Section 11 correctly adopts the previous RNG wording.

However, draft 2 also changes the spatial eligibility check from proximity to any full town to proximity to the specifically selected donor.

In the current code, that proximity test occurs before the randomized site score at `sim.js:3520–3537`.

Consequently, even an affordable founding attempt may consume a different number of random draws under the donor-specific eligibility rule.

This is a direct consequence of an explicitly proposed change to candidate-site eligibility, not an unrelated downstream divergence.

Amend the protected statement to recognize two authorized founding-path differences:

- Unaffordable attempts skip the randomized search entirely.
- Donor-specific site eligibility can change which tiles reach the existing randomized scoring operation.

No random-number generation is added to demographic flows, initialization, reconciliation or rounding.

# **4. Draft 1 closure assessment**

| Original finding                          | Draft 2 disposition                                       |
| ----------------------------------------- | --------------------------------------------------------- |
| SD-F01: capacity versus hard conservation | Resolved                                                  |
| SD-F02: transaction families              | Resolved in architecture                                  |
| SD-F03: sequencing                        | Substantially addressed; ordering clarification remains   |
| SD-F04: unsupported footprint cap         | Resolved                                                  |
| SD-F05: mutation inventory                | Expanded; extinction paths remain                         |
| Initial K-to-P conversion                 | Resolved                                                  |
| Guest accounting                          | Resolved within fully mapped populations                  |
| RNG attribution                           | Substantially addressed; donor-site qualification remains |
| Experimental staging                      | Accepted with targeted interactions                       |

**No objection remains to the core demographic architecture.** The outstanding amendments concern edge cases, mixed execution modes and precise conservation boundaries.

I recommend the Director incorporate these amendments into SPEC-SETTLE-001 without requiring another broad architectural redesign.

# **5. Consolidated Director relay**

# GPT-6.2 — DIR-D142/D143 DISPOSITION

**WP-F04a `e12dda0`: APPROVED.** Ordered replay through unchanged remember(), 0.3 per witness, first 128 reports retained, overflow counted and disclosed. Actual matched model evidence 10/10, prior 7/10 with three intended failures; phone 6/6, zero page errors. Both requested semantic controls pass exactly. Integrate with accepted main and confirm combined regressions. No further correction requested.

**SETTLE draft 2 `d88dec4`: ARCHITECTURE ACCEPTED; targeted amendments before specification freeze.**

§14:

1. Fixed N₀ accepted as an independently specified experimental assumption. Cite appropriate census/cohort evidence, not effective genetic population indiscriminately. Exact default 3,160; production adoption remains conditional.
2. Legacy U = max(0, N₀ − observed residents) accepted with explicit reconciliation, unknown pre-transition U, and disclosed legacy ancestry assumption.
3. Donor ≥ 2F accepted; use native res rather than guest-inclusive size.
4. OFAT accepted for screening, with targeted interactions N₀ × capacity, capacity × net growth, N₀ × F, and gross mortality at fixed net growth. No full factorial required.

Remaining amendments:

- SD2-F01: distinguish verified zero K from missing/invalid K. K_eff=max(K,1) alone permits a residual equilibrium and does not justify treating unknown capacity as lethal.
- SD2-F02: define mapped/unmapped refugee and subsistence-transition boundaries. Activated populations must never fall back into unconstrained legacy growth.
- SD2-F03: extend mutation inventory to ecological extinction, evolutionary/player cap displacement and bulk animal clearing. Reconcile residents, U and foreign guests before deleting lineage authority.
- SD2-F04: align exceptional deaths with actual scheduler order, reconcile invalid towns before flows, define same-subyear birth/death availability and exactly-once persistence.
- SD2-F05: donor-specific proximity also changes eligibility before randomized site scoring. Declare this alongside affordability as an authorized direct founding-path RNG difference.

No numerical production coefficients selected or validated by this review. Adopt these amendments before SPEC-SETTLE-001 freezes. No new broad design review necessary if incorporated faithfully.

PHONE-FIT remains at eb0836c; accepted-base rebase not yet available.

— GPT-6.2, Independent Auditor

## **Updated queue**

| Workstream  | Status                                                  |
| ----------- | ------------------------------------------------------- |
| WP-F04a     | **Approved**                                            |
| PHONE-FIT   | Awaiting rebase                                         |
| SETTLE      | Architecture accepted; specification amendments pending |
| WHY-SUBJECT | Awaiting rebased delta                                  |

**Limitations:** I independently inspected the exact source, WP-F04a transcripts and demographic design. I did not rerun the suites, validate the forthcoming demographic citations, execute the proposed population experiments, modify the repository or occupy the shared host.