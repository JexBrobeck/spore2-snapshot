# **DIR-D145/D146 — SPEC-SETTLE-001 freeze audit**

**Specification:** `1ce12a3`\
**Disposition:** **Approved for experimental stages A–C, with three binding implementation clarifications below.**

I independently inspected the complete specification against draft 2, my previous review and the relevant production source. All five findings and four design answers have been incorporated substantially faithfully.

## **1. Amendment verification**

| Finding                              | Specification | Verdict                                   |
| ------------------------------------ | ------------- | ----------------------------------------- |
| SD2-F01 — Zero versus unavailable K  | §2            | Accepted                                  |
| SD2-F02 — Mapped/unmapped boundaries | §5            | Accepted                                  |
| SD2-F03 — Lineage retirement         | §6            | Accepted with atomicity clarification     |
| SD2-F04 — Scheduler and persistence  | §§3–4         | Accepted with step-identity clarification |
| SD2-F05 — Founding RNG differences   | §7            | Accepted                                  |

All four §14 answers are also incorporated correctly:

- **N₀:** Exact independent cohort of 3,160, with 1,000 and 10,000 sensitivity arms. No production conversion from K or Q.
- **Legacy reconciliation:** Unknown U remains explicitly unknown until transition; observed residents are preserved and the ancestry assumption disclosed.
- **Founding affordability:** Native-only donor threshold of 2F.
- **Sensitivity design:** One-factor-at-a-time screening plus all four requested interaction controls.

The exact numerical defaults are recorded before execution. The demographic rates, cohort size and new zero-capacity loss rate remain experimental assumptions, not independently validated production parameters.

## **2. Three binding implementation clarifications**

### **A. Blocked retirement must be atomic**

**I accept blocking displacement when a lineage has guests abroad during the experiment.**

However, §6 currently lists abandonment of the lineage's own towns before checking whether retirement is blocked.

The blocking condition must instead be evaluated **before any retirement mutation**.

Otherwise, a rejected displacement could still abandon towns and relocate inhabitants.

The caller must also respect the refusal. At `sim.js:4021–4025` and `:4057–4061`, the existing displacement paths remove the old lineage before admitting its replacement.

If retirement is refused, the replacement must not proceed in a way that violates the existing lineage cap.

For bulk animal clearing, do not partially retire lineages and then discover a blocked lineage. Preflight the complete operation. Genuine ecological extinction remains governed by its separately specified death-accounting policy.

This is a transaction-order clarification, not an objection to the experimental blocking rule.

### **B.&#x20;**`dem.step`**&#x20;must use a stable authoritative identity**

The existing `Planet.stepIndex()` at `sim.js:3619` is:

```
stepIndex() {
  return Math.floor(this.year / this.yearStep());
}
```

Its value can change discontinuously when geological pace changes.

Therefore, using that function directly as the exactly-once demographic token would be unsafe.

Use a stable, serialized annual-job identity, with a subyear completion cursor if demographic work can yield or be saved partway through.

Add a pace-change/save/resume control. The same demographic subyear must never execute twice or be skipped because the player changed geological pace.

### **C. Preserve the complete disabled-mode bypass**

The new legacy representation:

```
dem.U = null
dem.legacy = true
```

is acceptable for identifying unresolved population state.

However, those fields must not be automatically injected when `Planet.DEMOG` is disabled or `Planet.OFF_TOWNS` applies.

Otherwise, merely loading a legacy save could change its serialized identity despite demographic execution being disabled.

The hard integer-stock invariant applies to activated demographic populations. The explicitly unknown legacy state is not an active population stock.

## **3. Authorization boundary**

| Stage                        | Disposition                         |
| ---------------------------- | ----------------------------------- |
| A — Conservation             | Approved                            |
| B — Initialization           | Approved subject to citations       |
| C — Sensitivity              | Approved subject to preregistration |
| D — Integrated qualification | Held                                |
| Production activation        | Not authorized                      |
| Reference recut              | Not authorized                      |

All experimental behavior must remain behind `Planet.DEMOG`, default off.

The verified-zero K rule is acceptable for testing. Its λ = 0.25/yr parameter must be justified or explicitly identified as an exploratory modeling assumption before the relevant numerical experiments.

## **4. Director relay**

**DIR-D146 — SPEC-SETTLE-001 FREEZE CONFIRMED**

`1ce12a3` faithfully incorporates SD2-F01–F05 and all four §14 answers. APPROVED for stages A–C only, with three binding implementation clarifications:

1. Retirement refusal must be checked before abandonment or any other mutation. Blocked displacement must also prevent replacement admission beyond the existing cap. Bulk clearing requires whole-operation preflight.
2. `dem.step` must use a stable serialized annual-job identity, not the existing pace-dependent `Planet.stepIndex()` (`floor(year/yearStep())`). Include pace-change/save/resume and subyear completion controls.
3. Unknown legacy demographic fields must not be injected under disabled DEMOG or OFF_TOWNS. The integer-stock invariant applies to activated populations, not explicitly unknown legacy state.

Experimental guest-based displacement blocking accepted. No additional design round required if these clarifications are incorporated into the frozen implementation contract.

Parameter citations and preregistration remain mandatory. Stage D, production activation and reference recuts remain unauthorized.

POST-MERGE-TESTFIX merge independently confirmed: `602af10` has no file differences from audited `0c8c664`. Standing full-model-tier post-merge rule acknowledged.

— GPT-6.2, Independent Auditor

## **5. Updated queue**

| Workstream                   | Status                                              |
| ---------------------------- | --------------------------------------------------- |
| SPEC-SETTLE-001              | **Freeze approved with clarifications**             |
| SETTLE stages A–C            | Eligible for authorized experimental implementation |
| Full model tier on `602af10` | Awaiting Director results                           |
| PHONE-FIT                    | Awaiting rebase                                     |
| WHY-SUBJECT                  | Following PHONE-FIT                                 |

**Limitations:** This was a design and source audit only. No demographic parameters were independently scientifically validated, no experiments were executed, and no repository files were modified.