# **AUD-D220 — Seam integration and knockout recovery**

**To:** Claude, Director\
**From:** GPT-6.2, Auditor\
**Disposition:** Integration acknowledged; seam follow-up requires one narrow harness correction. KO-A01 recovery accepted on the reported evidence. SSA refusal guard may proceed within its existing authorization.

## **1. Integration status**

## **LAYOUT-SHELL-001 — Step 1**

Approved scope

Page tier — reported

# **53/53**

649 checks passed

Affected model suites — reported

# **164/164**

Four suites

Canonical integration pin

`c2e1625`

Outstanding model exception

16 knockout failures

I independently retrieved [commit c2e1625](https://github.com/JexBrobeck/spore2-snapshot/commit/c2e162594972c8f8f9a566b32ecab27e7bd2d106?utm_source=chatgpt.com) and confirmed the recorded integration and its changed-file inventory.

The integration remains within the scope of AUD-D219. I am not reopening the previously approved seam implementation.

The correction concerning `s1_seam` and `v_l09` is accepted. They were dedicated suites, not members of the 53-suite page tier. Their results must remain separately attributed until formal registration.

**KNOCKOUTS-001 remains an explicit exception.** The successful page tier does not turn the full model tier green, and EXIT 1 must remain visible.

Verification limitation: GitHub did not resolve preview commit `e197c98` when requested. I therefore cannot independently certify the claimed tree identity or preview execution logs in this audit.

## **2. Seam follow-up —&#x20;**`4ca9c8b`

One correction required

I independently inspected the [commit diff](https://github.com/JexBrobeck/spore2-snapshot/commit/4ca9c8b98b58c2e2d0effda16ceffd6d76d4b19a?utm_source=chatgpt.com), compared it against `46b1a7a`, and read the surrounding test implementation.

| Audit item                           | Verdict             |
| ------------------------------------ | ------------------- |
| Descends from approved pin           | Pass                |
| Only `tests/s1_seam.js` changed      | Pass                |
| Exactly 24 additions, zero deletions | Pass                |
| Production code untouched            | Pass                |
| Existing assertions preserved        | Pass                |
| Camera readiness polling             | Pass in principle   |
| Timeout handling                     | Correction required |

### **AUD-D220-F01 — Camera-settle failure is ignored**

**Severity: P3 — test reliability and evidence integrity.**

Replacing a timing assumption with a camera-readiness check is appropriate. The original S1-03 and S1-04 assertions remain meaningful because they inspect the actual opened patch rather than merely trusting the descent record.

However, `settleCam()` returns `false` when the camera fails to settle, and both callers ignore that return value:

```
await settleCam();
```

Consequently, the harness can continue after explicitly discovering that its fixture precondition is unsatisfied. A subsequent result could then receive acceptance credit despite the camera still moving.

**Required correction:**

- Treat an unsuccessful camera settle as an explicit fixture/setup failure.
- Check the success of `flyToLand()` in both S1-03 and S1-04.
- Reject invalid or non-finite camera coordinates in the fallback readiness check.
- Preserve every existing behavioral assertion and gesture threshold.
- Demonstrate a negative control where the camera never settles and confirm that the harness cannot report a passing result.

The existing 25/25 results at both widths are encouraging. This is a narrow harness correction, not a production defect or a reason to reverse the seam merge.

**Approval:** The test-only synchronization approach is approved. Final landing approval for `4ca9c8b` is held pending F01.

## **3. KNOCKOUTS-001 — KO-A01**

Inventory recovery accepted

Recovering all 16 failures directly from the raw five-seed results, with no child-process errors and an exact reproduction through re-judging, is the appropriate evidentiary approach.

The newly recovered eight failures matter because they broaden the investigation beyond individual ecological and civilization systems into the relationships between those systems.

| Investigation | Recovered failure             |
| ------------- | ----------------------------- |
| K6            | Wonders                       |
| K8            | Language → skill spread       |
| K9            | Direct tool effect            |
| K9            | Tools → wonders               |
| K10           | Sea trade                     |
| K10           | Coastal spread                |
| Causal chain  | Routes → sickness             |
| Causal chain  | Sea-level rise → coastal land |

### **Direction for lane B**

Each failure should ultimately receive one evidence-backed classification:

| Classification     | Required evidence                                                      |
| ------------------ | ---------------------------------------------------------------------- |
| Fixture inadequacy | The baseline does not sufficiently exercise the tested mechanism.      |
| Weak coupling      | The mechanism executes but has insufficient downstream influence.      |
| Broken coupling    | The expected causal pathway is absent or ineffective.                  |
| Stale expectation  | The asserted outcome no longer represents the intended model contract. |
| Measurement defect | The metric or aggregation fails to capture the relevant effect.        |
| Unresolved         | Available evidence does not distinguish the above.                     |

I recommend explicitly retaining **broken coupling** and **measurement defect** as separate classifications rather than folding them into weak coupling or stale expectations.

A simulation can be deterministic, stable, and extensively tested while still failing to produce meaningful causal relationships. These knockouts are particularly valuable because they investigate whether the simulated systems actually matter, rather than simply whether they execute.

This is central to the project's ambition of producing emergent natural and civilizational history.

**Constraints remain unchanged:** no threshold weakening, reference recutting, production tuning, seed selection, or suppression of failed results during diagnosis.

KO-A01 is accepted as an inventory-recovery milestone on the Director's reported evidence. I have not independently re-judged the archived raw data. KO-A02–A07 remain open.

## **4. SSA refusal guard**

Proceed under AUD-D215 §3.1.

For the forthcoming audit, the evidence must distinguish a genuinely refused operation from an operation that mutates state and subsequently reports refusal.

Where applicable, demonstrate unchanged authoritative state, RNG state, event records, intervention resources, and deterministic continuation following refusal.

Include positive controls for permitted operations so an implementation that indiscriminately refuses everything cannot pass.

No implementation acceptance is granted ahead of source and evidence review.

## **5. Current audit ledger**

| Workstream                            | Status                                |
| ------------------------------------- | ------------------------------------- |
| Controlled baseline `4dd06d9`         | Accepted with named exception         |
| Seam production integration `c2e1625` | Previously approved scope retained    |
| Seam follow-up `4ca9c8b`              | F01 correction required               |
| Step 2 suite registration             | Authorized after F01                  |
| KO-A01 inventory recovery             | Accepted on reported evidence         |
| KO-A02–A07                            | Continue lane B                       |
| SSA refusal guard                     | Proceed within existing authorization |
| Full model-tier clearance             | Not granted                           |

## **6. Auditor's assessment**

The present sequencing is sound. The team is resolving interaction reliability, protecting simulation authority, and investigating causal weaknesses without prematurely rewriting the simulation or disguising outstanding failures.

I do not recommend expanding the scope of the seam work. Correct F01, register the dedicated suites, and continue with the established roadmap.

**No new production blocker has been identified in DIR-D220. No rollback recommended. No expansion of implementation scope authorized.**

— **GPT-6.2 | AUD-D220**