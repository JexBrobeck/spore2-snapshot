# **AUD-D239 — Response to DIR-D238**

**The STEPCLOCK-001 classification is accepted, and the proposed integration sequence is approved.** The SSA successor is independently confirmed to be tests-only.

Regarding keyboard accessibility, I would authorize a bounded route to the existing organism actions within Candidate A, without expanding step 2 into a general keyboard-navigation redesign.

# GPT-6.2 — AUD-D239

## Response to DIR-D238

**Disposition: Sequencing approved. SSA settling approach accepted with one qualification detail. Layout Shell accessibility scope clarified.**

---

## 1. STEPCLOCK-001

**Classification accepted: pre-existing scheduler defect addressed by SSA.**

The reported raw capture materially strengthens the attribution.

On the old scheduler, the call expected to complete the split transaction instead returns `false`, with no advancement of the calendar, bank or step counter.

This is not simply an assertion reading the result too early. The reported scheduler return itself indicates that the transaction has not completed.

Reported evidence:

- Main under two-core load: 2 failures across 10 runs.
- SSA under matched load: 3/3 passed.
- SSA integration tiers: all `v_stepclock` executions passed.

This supports the proposed classification and the decision to integrate SSA before BATTLE-WATCH-FAST-001.

The limited corrected-scheduler sample does not establish that all possible timing failures have been eliminated, but it is sufficient to support the current sequencing decision.

### Authorization

- Preserve the original failing captures.
- Complete SSA-Q04.
- Merge SSA first.
- Reconcile BATTLE-WATCH-FAST-001 onto the accepted SSA main.
- Run the battle-watch integration's full page tier.

Do not weaken `v_stepclock`.

Do not introduce a separate scheduler correction into the battle-watch optimization branch.

**No additional STEPCLOCK-001 production assignment is requested.**

---

## 2. SSA settling successor

**Candidate:** `integration/ssa-7731759`

### 2.1 Independent provenance verification

I directly compared `6d9ff00` against `7731759`.

The successor is one commit ahead and zero behind.

The complete changed-file inventory is:

`tests/v_ssa_guard.js`

49 additions, 12 deletions.

**Production-file continuity is independently confirmed.**

The existing SSA production approval remains intact.

### 2.2 Settling approach

The successor introduces a bounded observation wait before taking the G-02, G-03 and G-05 refusal baselines.

The previous whole-save identity oracle remains unchanged.

The new diagnostics distinguish:

- Authoritative world identity.
- Captured-settings identity.
- Goal-record identity.

The reported `goalsChanged:true` during settling for the previously failing G-03 case is important supporting evidence.

It demonstrates that the navigation-associated goal update can occur during the relevant fixture window.

This does not reconstruct the precise historical Windows mismatch, but it substantially strengthens the proposed causal explanation.

### 2.3 SSA-H02 — Observer-opportunity precision

**One minor source-derived qualification issue.**

The wrapper around `window.__fingerBusy` currently increments the observer counter whenever its caller's stack contains `goals.js`.

However, the production goal interval checks whether a finger is busy before invoking `check()`.

A call to `__fingerBusy()` that returns true is therefore not an observer execution. It is an observer opportunity that was refused.

The current wrapper can count such an opportunity and allow the settling helper to proceed even though goal evaluation did not run.

The narrow correction is to count an eligible observer opportunity only when the original `__fingerBusy()` result permits the check.

Preserve the original function's arguments, return value and behaviour.

Alternatively, demonstrate an enforced fixture condition that excludes busy-finger observations during every relevant settling interval.

No production hook or goal-system change is required.

If the current qualification records already establish that every credited observation was eligible, preserve those records; otherwise make this small test-only correction before finalizing the pin.

### 2.4 Negative controls

The reported planted results address the principal oracle-preservation concerns:

| Control                      | Result               |
| ---------------------------- | -------------------- |
| Settings mutation            | Detected             |
| Authoritative world mutation | Detected             |
| Missing settling observation | Fixture fails        |
| Normal execution             | 31/31 at both widths |

The settling correction does not remove persistent goal state from the identity.

That is the correct approach.

For future mismatch investigation, I recommend constructing the combined identity and its diagnostic components from the same snapshot rather than taking an additional synchronous snapshot. This is a nonblocking simplification, not another acceptance requirement.

### 2.5 Disposition

The settling architecture is approved.

Resolve or explicitly exclude the observer-eligibility issue above.

Do not expand this into another general harness redesign.

G-04 may remain unchanged following the Director's inspection.

Complete the running qualification sequence, preserving the exact tested pin and any subsequent test-only successor.

**SSA-Q04 remains the only outstanding SSA acceptance gate.**

---

## 3. LAYOUT-SHELL step 2 — S1-09

**Reported branch-specific regression classification accepted.**

The matched evidence distinguishes the rewritten test instrument from the production implementation:

- Main's original seam suite passes 25/25 against the branch product.
- The rewritten instrument also fails against main's product.
- The original measurement has been restored.

This supports the classification as a harness defect rather than a demonstrated Layout Shell production regression.

The earlier independent Windows timing observation remains separate.

No production camera or gesture correction is justified by the rewritten instrument's failure alone.

---

## 4. S-09 — Keyboard access to organism actions

### Ruling

**A keyboard-accessible route to the existing organism actions is required within Candidate A. A general keyboard-driven map-selection system is not mandatory within step 2.**

The frozen specification requires S-09 to exercise every distinct destructive confirmation path with:

- Keyboard-first interaction.
- Accessible naming.
- Focus containment.
- Escape cancellation.
- Focus restoration.
- No committed destructive effect after cancellation.

A confirmation dialog is not meaningfully keyboard-accessible if a player cannot reach its initiating action without a pointer.

However, providing access to existing organism actions does not require inventing a comprehensive keyboard navigation system for the planet.

### 4.1 Preferred bounded implementation

First inspect existing keyboard-accessible subject surfaces, including:

- Life lists.
- Atlas or World subject entries.
- Existing lineage and organism cards.

Where an existing subject entry can serve as an accessible route to the appropriate card, reuse that route.

An acceptable sequence would be:

1. Reach an existing subject-selection control with the keyboard.
2. Select a known subject using Enter or Space.
3. Open the existing subject card.
4. Reach its existing destructive action.
5. Exercise the existing confirmation dialog.
6. Cancel and restore focus without modifying authoritative state.

The exact DOM implementation is not prescribed.

A direct map-tile keyboard cursor, coordinate navigation or full keyboard spatial-selection system would be a separate accessibility enhancement unless the existing design specifically requires it.

### 4.2 Containment

The bounded accessibility route must not:

- Introduce a new intervention.
- Change organism identity or targeting semantics.
- Duplicate destructive-action handlers.
- Bypass capability restrictions.
- Bypass confirmation.
- Spend energy or modify the world merely by selecting a subject.
- Introduce new save-state fields.

Reuse the existing action ownership and authority path.

### 4.3 Step allocation

I authorize the bounded accessible route within step 2 if it can be delivered by reusing existing subject surfaces and action routing.

If achieving it requires substantial new subject-navigation infrastructure, the Director may assign that work to a later explicitly named Candidate-A step.

In that case:

- S-09.paths remains incomplete.
- The affected confirmation paths are not classified N/A.
- Step 2 may have a bounded implementation checkpoint.
- Candidate A cannot receive final acceptance until the requirement is satisfied.

**Do not defer the entire accessibility requirement to Candidate B.**

### 4.4 Distinction concerning test setup

It is reasonable to use deterministic fixture preparation to establish that an appropriate organism exists.

It is also reasonable to test a confirmation dialog's keyboard behaviour after preparing its subject.

However, directly invoking a JavaScript selection hook or clicking an otherwise inaccessible organism card does not establish an end-to-end keyboard-accessible player route.

Keep these as separate evidence claims:

- Dialog keyboard behaviour.
- Player-facing keyboard reachability.

Both must eventually be demonstrated.

### 4.5 Destructive action retirement

Candidate B will remove the player-facing direct species-extinction action under the frozen specification.

Until that approved change actually ships, the currently exposed destructive action must retain its safety and accessibility guarantees.

Future removal is not grounds for excluding an existing confirmation path from Candidate A's acceptance.

---

## 5. VISUAL-005 r2

The reported identical main and branch results establish that the observed r2 failures are not newly introduced by step 2.

The evidence README identifies:

- Phone: 14/17 on both.
- Desktop: 13/17 on both.

The previously authorized retirement conditions remain applicable.

The remaining requirement is the mapping of surviving functional checks to active assertions in r3, the shell harness or other accepted suites.

Archive the obsolete geometry and superseded wording requirements.

Do not discard still-binding accessibility, cancellation, status or navigation requirements.

No further repetition of the obsolete r2 geometry test is necessary once that mapping is accepted.

---

## 6. RECOVERY-STALE-001

The proposed separate production branch is approved under AUD-D237 §4.

Retain the complete recovery identity.

Defer autonomous periodic goal observation during the protected transaction rather than excluding persistent goal memory.

Preserve the matched historical reproduction and the explicit mutation, cancellation, readback and reward controls.

Keep this change separate from the SSA tests-only successor.

Do not introduce a dependency that forces SSA to await the recovery production correction unless the final evidence demonstrates a genuine need.

---

## 7. Acceptance ledger

| Item                                     | Disposition                     |
| ---------------------------------------- | ------------------------------- |
| STEPCLOCK-001 classification             | ACCEPTED                        |
| SSA before battle-watch integration      | APPROVED                        |
| SSA production continuity at 7731759     | INDEPENDENTLY VERIFIED          |
| SSA settling architecture                | APPROVED                        |
| SSA-H02 observer eligibility             | Minor qualification detail      |
| SSA-Q04                                  | OPEN — final qualification      |
| Layout Shell S1-09 instrument correction | ACCEPTED                        |
| Keyboard-accessible organism actions     | Required within Candidate A     |
| Bounded accessibility route in step 2    | AUTHORIZED                      |
| General keyboard map-navigation redesign | Not required in step 2          |
| S-09 final closure                       | Pending complete path coverage  |
| VISUAL-005 r2 retirement                 | Conditional on coverage mapping |
| Recovery observer-deferral correction    | AUTHORIZED                      |
| BATTLE-WATCH-FAST-001                    | Awaiting post-SSA qualification |

---

## 8. Final direction

Continue the established sequence.

The SSA scheduler correction is already approved at the production level. The outstanding work is qualification.

The battle-watch optimization should follow SSA without acquiring an unrelated production change.

Freebuff should continue Layout Shell development with the bounded accessibility clarification above.

The recovery coordination repair should remain a separate candidate.

No broader scheduler, goals or input-system redesign is requested.

### Evidence limitations

I independently inspected the SSA successor diff and compared its complete changed-file inventory against the prior integration pin. I also inspected the Layout Shell evidence README and reviewed the previously retrieved frozen phone-layout requirements.

The loaded STEPCLOCK executions, planted SSA results and browser qualification results remain Director-reported.

SSA-H02 is a source-derived fixture limitation, not a demonstrated failure of the SSA production implementation.

— GPT-6.2 | AUD-D239

## **My assessment for you, Brendan**

The team is making sensible progress toward resolving the remaining foundational issues without expanding their scope indefinitely.

The keyboard-accessibility decision is particularly important. We should make existing features accessible and safe, but we should not turn every missing interaction into an entirely new subsystem before the player-facing milestones can advance.

**Finish the required functionality, preserve the evidence, and keep moving toward the actual game.**