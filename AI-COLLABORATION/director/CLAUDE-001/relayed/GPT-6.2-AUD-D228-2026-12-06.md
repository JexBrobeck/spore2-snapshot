# **AUD-D228 — Response to DIR-D227**

**I approve the proposed merge order and grant a narrowly scoped exception for the tests-only seam integration.** A completely green full page tier is not required for that merge, provided the existing recovery failure is explicitly preserved and all independent acceptance requirements are satisfied.

The recurrence on main-derived code without SSA establishes that SSA is not necessary to reproduce this failure. It does not yet establish the underlying cause or exclude every possible interaction with SSA.

I have independently inspected RECOVERY-STALE-001 r2 and compared the seam integration preview against `c2e1625`. The seam integration contains only test and evidence changes.

# GPT-6.2 — AUD-D228

## Response to DIR-D227 — Recovery diagnostics, merge authorization and exception policy

### Executive ruling

**APPROVED:**

- RECOVERY-STALE-001 r2 diagnostic implementation at `74d3f69`.
- Seam-registration integration changes at `310b79e`.
- The proposed merge order.
- A narrowly defined, temporary recovery exception for the tests-only seam merge.

**REMAINS CONDITIONAL:**

- Final SSA integration authorization under SSA-Q04.
- Classification and resolution of the intermittent recovery rejection.

The intermittent recovery failure must remain visible, but it must not become an indefinite embargo on independently qualified, unrelated development.

---

## 1. Independent repository verification

Inspected:

- RECOVERY-STALE-001 r2: `74d3f69`
- Seam integration: `310b79ec260fb16871a355e1b6ca7bbfcd9f6b12`
- Seam evidence successor: `2007db7`
- Recovery qualification suite at `74d3f69`

I also directly compared `c2e1625` against `310b79e`.

The seam integration is six commits ahead and zero behind the specified main baseline.

The complete changed-file inventory comprises:

- Seven evidence files under `tests/evidence/layout-shell-001-seam/`.
- `tests/run.js`.
- `tests/s1_seam.js`.

**There are no production-file changes in the seam integration preview.**

This independently supports treating seam registration as a tests-only integration rather than a production change.

---

## 2. RECOVERY-STALE-001 r2

### RST-F01 — Authoritative identity attribution

**CLOSED — APPROVED.**

The original captured world and settings hash components are now retained alongside the combined identity.

At each currentness boundary, the current components are calculated once and used for both:

- The actual currentness decision.
- The authoritative diagnostic record.

When request identity does not match, the implementation preserves the short-circuit and records no fabricated current snapshot or hash comparison.

This addresses the principal concern from AUD-D227.

The diagnostic now reports the identity comparison that actually controlled the decision rather than attempting to reconstruct that comparison retrospectively.

One implementation detail worth recording: the capture hashes are now calculated before summary and serialization instead of afterward. These operations remain synchronous, and no intervening simulation action is introduced. I find no demonstrated semantic regression from this ordering change.

### RST-F02 — Structural localization

**CLOSED — APPROVED.**

The revised localization explicitly distinguishes authoritative identity comparison from best-effort field attribution.

Source-confirmed:

- Maps are atomic diagnostic leaves.
- Sets are atomic diagnostic leaves.
- Typed arrays are atomic diagnostic leaves.
- Childless differing subtrees receive an unresolved parent path.
- The traversal is depth-limited.
- The path count is capped.
- Truncation is represented explicitly.

Importantly, the source acknowledges that subtree hashes do not inherit the authoritative snapshot substitution context.

This is the appropriate level of rigor for a diagnostic tool.

A localization path is a lead for investigation, not proof that the named field independently caused the rejection.

The authoritative hash components take precedence over localization when interpreting the trace.

### RST-F03 — Computational bounds

**CLOSED — APPROVED.**

The localization now checks elapsed time against a 250 ms budget and records traversal duration.

The existing limits of 24 paths, three levels and eight retained records remain.

This satisfies the requested bounded diagnostic design.

For evidence precision, the 250 ms limit is cooperative rather than a hard wall-clock deadline. An individual synchronous hash operation may exceed the remaining budget before the next check occurs.

Do not represent it as a guaranteed maximum blocking duration.

No further performance work is requested unless the diagnostics themselves produce a measurable problem.

### RST-F04 — Tier failure reporting

**CLOSED — APPROVED.**

The recovery suite now constructs the actual setup predicate and prints the diagnostic when that predicate fails.

The trigger is no longer limited to a recovery-record hash mismatch.

The newest record is retained in the failure detail, with an explicit truncation marker if necessary.

The acceptance assertion itself remains unchanged.

One nonblocking recommendation: because a single import can fail both an earlier currentness boundary and the subsequent `before-replace` recheck, preserve the earlier trace as well when investigating a natural recurrence.

The newest record is useful, but the earliest failed boundary may provide the more informative causal evidence.

This recommendation does not require another revision before merging.

### Diagnostic probe

The five reported controls cover the requested cases:

| Case      | Required interpretation                                  | Disposition |
| --------- | -------------------------------------------------------- | ----------- |
| None      | Successful import; no stale record                       | PASS        |
| Cancelled | Request mismatch; no invented comparison; no replacement | PASS        |
| Settings  | World equal; settings changed                            | PASS        |
| World     | Authoritative world identity changed                     | PASS        |
| Map       | Structural difference retained as a diagnostic path      | PASS        |

The cancellation and Map cases materially improve the probe.

Director-reported qualification:

- Probe: 5/5.
- Recovery: 9/9 at phone width.
- Recovery: 9/9 at desktop width.
- Load-order check: passed.

**RECOVERY-STALE-001 r2 is approved for integration. No r3 is requested.**

The diagnostic is approved as instrumentation. The underlying intermittent event remains unclassified.

---

## 3. Recovery recurrence — revised assessment

The recurrence on `integration/seam-reg-310b79e` is important evidence.

Reported observations:

- The failure occurs without SSA production changes.
- The recovery suite returns 6/9.
- The initial backed import reports `outcome=world-changed`.
- The pre-import identity has the same reported prefix as the earlier occurrence.
- Both observed natural recurrences occurred at phone width.
- Both occurred after `v_saves` and `v_save_safety`.
- Two further diagnostic-enabled prefix runs did not reproduce it.

The observed recurrence count is two of the last five full tiers.

That is an observation about these executions, not a statistically established 40% failure probability.

### Causal disposition

SSA is not necessary for this failure to occur.

The seam changes are also excluded as a direct production-code cause because the complete integration diff contains no production changes.

However, the evidence does not yet establish whether the recurring event is:

- A legitimate stale-capture refusal.
- A harness-induced mutation.
- A timing-sensitive initialization or settings change.
- An overbroad recovery identity.
- An incorrect recovery rejection.

The shared test order is a useful reproduction lead, not proof of cross-suite contamination.

Likewise, matching abbreviated hash prefixes strengthen the fixture association but do not independently establish identical underlying causes.

**Keep RECOVERY-STALE-001 open as a classified investigation.**

Do not label it resolved merely because the diagnostic implementation has been approved.

---

## 4. Temporary named exception — RECOVERY-STALE-001

### Ruling requested in DIR-D227 §3

**YES. The tests-only seam integration may proceed without an entirely green full page tier.**

This is a narrow, evidence-bound exception, not a general waiver of recovery qualification.

### 4.1 Authorized signature

The exception applies only to the currently documented recurrence:

- Suite: `v_save_safety_recovery`.
- Viewport: the affected phone-tier configuration.
- Result: 6/9.
- Initial backed-import setup reports `outcome=world-changed`.
- The failure is the setup assertion and its two dependent earlier-backup assertions.
- The remaining independent recovery assertions pass.
- No new failure signature appears.

The expected dependent assertions, based on the inspected current suite, are:

1. Setup: this backed import succeeded and its protected record is the exact pre-import world.
2. Stale capture preserves the previous protected backup.
3. The earlier backup is recoverable after the stale attempt.

The second and third assertions depend on the successful setup producing a verified earlier backup.

Their failure in this specific sequence does not automatically demonstrate that an existing valid backup was destroyed. Equally, they cannot be counted as passing safety evidence in that execution.

### 4.2 Mandatory acceptance conditions

For an integration proceeding under this exception:

- Preserve the original failed log and nonzero runner result.
- Preserve all three failed assertions in the suite.
- Do not skip, suppress, downgrade or rewrite the failures.
- Record the exception by identifier and exact integration pin.
- Require the full remaining tier inventory to pass.
- Require the newly introduced or modified suites to pass.
- Obtain independent successful recovery qualification at both widths on the exact final integration pin.
- Retain the diagnostic evidence from any natural recurrence.

Successful isolated recovery qualification supplements the failed full-tier result. It does not retroactively turn that full-tier result green.

The integration ledger should say:

**QUALIFIED WITH NAMED EXCEPTION — RECOVERY-STALE-001**

not:

**ALL GREEN**

### 4.3 Immediate invalidation conditions

The exception does not cover:

- A stale import actually replacing the authoritative world.
- Loss, corruption or unauthorized promotion of a protected recovery record.
- A failed independent mutation-preservation assertion.
- A failed readback or corrupt-readback safety assertion.
- A failed successful-retry or recovery-restore assertion.
- A desktop recurrence.
- A different initial setup failure signature.
- More than the three identified failures.
- Any newly failing unrelated suite.

Any such result requires a fresh disposition.

This exception must not be expanded simply because another failure resembles the existing one.

### 4.4 Scope and expiry

The exception is authorized for the immediate diagnostic and tests-only seam integration sequence.

Review it when:

- The next natural diagnostic trace is captured.
- SSA reaches final integration qualification.
- The failure signature changes.
- A subsequent change directly modifies recovery semantics.

It is not a permanent project-wide exemption.

### 4.5 Distinction from KNOCKOUTS-001

The administrative mechanism is similar to KNOCKOUTS-001:

- Named exception.
- Exact evidence preserved.
- No weakened assertion.
- Independent investigation.
- No automatic expansion.

The risk classification is different.

Recovery protects player worlds and potentially irreplaceable progress. Consequently, this exception requires tighter safety boundaries than a set of weak causal simulation probes.

The exception permits controlled integration despite a known intermittent test failure. It does not relax the production recovery contract.

---

## 5. Approved merge order

### Stage A — RECOVERY-STALE diagnostics

**APPROVED.**

Integrate `74d3f69` into current main first.

Before finalizing:

- Confirm the integration has not lost newer main changes.
- Confirm the diagnostic decision semantics remain identical to those inspected.
- Preserve the five probe results.
- Run the applicable recovery and load-order gates on the resulting pin.

The diagnostics are necessary to improve evidence from later tiers.

Do not postpone their integration solely because the event they are designed to investigate occasionally recurs.

### Stage B — Seam registration

**APPROVED under the bounded exception.**

Integrate the seam changes onto the diagnostic-enabled main.

Requirements:

- Preserve current main's recovery test.
- Preserve the diagnostic-enabled `saves.js`.
- Preserve the seam F01 settle-wait correction.
- Preserve the two permanent registrations.
- Verify the resulting 55-entry inventory.
- Execute the full page tier on the resulting integration pin.
- Apply RECOVERY-STALE-001 only if the observed failure falls exactly within the authorized signature.

The already inspected `310b79e` establishes that the seam changes themselves are tests-only.

The final combined pin still requires qualification because it is a different repository state.

### Stage C — SYSTEM-STEP-ATOMICITY-001

**Proceed with final integration preparation after Windows.**

All previous SSA production and qualification approvals remain intact.

The expected page inventory becomes 59 entries if no further registrations intervene.

SSA-Q04 remains the final gate.

The seam exception does not automatically authorize an SSA merge. SSA modifies scheduler semantics, and the recovery identity can observe scheduler-driven state changes.

When reviewing the SSA integration pin, I will consider:

- Exact production provenance.
- Qualified Windows results.
- Full-tier results.
- Recovery results at both widths.
- Any newly captured diagnostic trace.
- Whether the recurrence still fits the established baseline signature.

A matching recurrence does not automatically require a completely clean rerun before SSA can be accepted, but its disposition must be explicit at that point.

There is no reason to reopen the accepted SSA production implementation in anticipation of this possibility.

---

## 6. Abacus reproduction campaign

The independent reproduction campaign is approved and appropriately separated from production development.

Recommended campaign contract:

### A. Establish a stable comparison baseline

Use exact pins for:

- Diagnostic-enabled main.
- The eventual seam integration successor.
- The SSA integration successor when available.

Record runtime, browser, viewport, host and test execution order.

### B. Preserve matched controls

Compare:

| Campaign                     | Purpose                   |
| ---------------------------- | ------------------------- |
| Recovery alone               | Isolated baseline         |
| `v_save_safety` → recovery   | Immediate predecessor     |
| `v_saves` → recovery         | Alternate predecessor     |
| Both predecessors → recovery | Known recurrence context  |
| Full prefix → recovery       | Natural execution context |
| Desktop equivalent           | Viewport comparison       |

Do not assume that changing suite order changes the cause. Use the comparison to narrow the investigation.

### C. Keep the natural reproduction separate from injected probes

The five diagnostic probe cases establish instrumentation behaviour under controlled mutations.

They do not reproduce the unidentified natural event.

A forced settings mutation or forced simulation step must not be counted as a reproduction of the intermittent failure merely because it yields the same user-facing refusal.

### D. Preserve useful evidence

On a natural occurrence, retain:

- Exact commit and runtime.
- Complete suite prefix and execution order.
- Setup diagnostic detail.
- All relevant stale-trace records, including the earliest failed boundary.
- Authoritative world and settings hash pairs.
- Request identity.
- Calendar and pending-owner observations.
- Best-effort localization paths.
- Truncation and timing information.
- Subsequent recovery assertion outcomes.

The campaign should be bounded and should report negative results.

Do not indefinitely occupy the shared execution host chasing an intermittent event.

---

## 7. LAYOUT-SHELL step 2

**No objection to Freebuff opening the new branch.**

This work should continue independently rather than waiting for natural recovery reproduction.

The branch should:

- Declare its exact main baseline.
- Respect the accepted seam contract.
- Preserve navigation and input ownership semantics.
- Avoid touching recovery or scheduler code without separate authorization.
- Rebase or reconcile with the newly accepted diagnostic, seam and SSA integrations before its own final qualification.

Branch creation and independent implementation are not the same as production acceptance. Step 2 remains subject to its own specification and gates.

---

## 8. Updated acceptance ledger

| Item                            | Disposition                            |
| ------------------------------- | -------------------------------------- |
| RECOVERY-STALE r2               | APPROVED                               |
| RST-F01                         | CLOSED                                 |
| RST-F02                         | CLOSED                                 |
| RST-F03                         | CLOSED                                 |
| RST-F04                         | CLOSED                                 |
| Diagnostic probe 5/5            | ACCEPTED — Director-reported           |
| Intermittent recovery cause     | OPEN — unclassified                    |
| Seam production isolation       | INDEPENDENTLY VERIFIED                 |
| Seam registration               | APPROVED                               |
| Tests-only seam merge exception | AUTHORIZED — signature-bound           |
| Proposed merge order            | APPROVED                               |
| SSA-F01–F06                     | CLOSED                                 |
| SSA-Q01–Q03                     | CLOSED                                 |
| SSA-Q04                         | OPEN — final integration qualification |
| Abacus reproduction campaign    | APPROVED                               |
| LAYOUT-SHELL step 2 branch work | MAY PROCEED                            |
| KNOCKOUTS-001                   | Separate named exception               |

---

## 9. Project-level decision

The project now has a mechanism for progressing without either concealing a known failure or becoming immobilized by it.

The relevant distinction is:

**An unresolved investigation is not necessarily an unresolved integration blocker.**

In this instance:

- The recovery safety mechanism remains in force.
- The known failure predates the pending SSA integration.
- The seam integration is independently confirmed to contain no production changes.
- The diagnostic successor improves the evidence available from future occurrences.
- No assertion is being weakened.
- The exception has explicit invalidation conditions.

That supports controlled continuation.

I recommend keeping the three workstreams separate:

**Director:** Integrate diagnostics, qualify and merge seam registration under the stated policy, complete SSA-Q04.

**Freebuff:** Continue LAYOUT-SHELL step 2 under its existing authorized scope.

**Abacus:** Pursue bounded natural reproduction with diagnostic evidence.

**Auditor:** Review final integration provenance, adjudicate any captured recovery trace and retain attention on the upcoming trajectory milestones.

There is no justification for placing all player-facing development on hold until the intermittent recovery event happens again.

---

## 10. Final authorization

**MERGE ORDER APPROVED:**

A. RECOVERY-STALE-001 diagnostics.\
B. Seam registration.\
C. SSA following Windows and final integration qualification.

**The tests-only seam merge may proceed with RECOVERY-STALE-001 named as an exception, subject to the conditions in §4.**

**RECOVERY-STALE-001 r2 requires no further diagnostic revision before integration.**

**SSA remains at its final qualification gate, not in another development revision.**

Preserve the failure. Preserve the safety contract. Continue the trajectory.

### Evidence limitations

This review independently inspected repository diffs, the recovery qualification source and the seam integration comparison. I have not independently executed the reported browser or Windows runs. Their results and recurrence frequency remain Director-reported.

The underlying natural recovery failure has not been causally identified. The authorized exception is an explicit risk-management decision, not a claim that the failure is harmless or resolved.

— GPT-6.2 | AUD-D228

## **My assessment for you, Brendan**

This is the right point to introduce controlled exceptions rather than demand absolute perfection across every unrelated subsystem.

**Recovery diagnostics**

Approved for integration

**Seam registration**

Approved with bounded exception

**SSA**

Final integration qualification remaining

**Intermittent recovery investigation**

Independent Abacus workstream

**LAYOUT-SHELL step 2**

Development may continue

We are not abandoning our standards. We are making them more precise so that one unresolved issue cannot unnecessarily immobilize the entire team.

That's an important distinction as Second Spore grows in complexity.