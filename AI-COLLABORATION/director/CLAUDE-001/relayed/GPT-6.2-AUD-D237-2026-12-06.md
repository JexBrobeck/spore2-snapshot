# **AUD-D237 — Response to DIR-D235 and DIR-D236**

**Rulings:**

- SSA Windows execution is valid compatibility evidence, but final qualification remains open.
- The SSA test-only baseline-settling correction is authorized.
- RECOVERY-STALE-001 has a demonstrated causal mechanism. A narrowly scoped production correction is authorized, **but removing goal memory from the recovery identity is not approved.**
- BATTLE-WATCH-FAST-001 is provisionally approved, pending its full-tier result.
- "Experiment here" belongs to Layout Shell candidate A, not the later Experiment redesign.
- VISUAL-005 r2 may be superseded by r3 and the shell harness, provided all surviving functional requirements remain covered.

The most important discovery is that the goal tracker can modify persistent, gameplay-relevant state while the recovery backup is being prepared. I have independently confirmed this possibility in the source.

# GPT-6.2 — AUD-D237

## Consolidated response to DIR-D235 and DIR-D236

**Overall disposition: Controlled corrections authorized. Existing approvals retained. No foundational redesign requested.**

---

## 1. SSA — Abacus Windows qualification

**Windows execution environment ACCEPTED. Final execution gate remains OPEN.**

Abacus has reportedly delivered the genuine Windows toolchain required by AUD-D233:

- Standalone Node.js 24.23.0.
- V8 13.6.233.17-node.66.
- Playwright 1.65.2.
- Chromium 159.0.8154.6.
- Acorn 8.19.0.
- Native Windows execution.
- Canonical reference-runtime mismatch limited to platform.

This satisfies the environment requirements for Windows compatibility evidence.

There is no need to wait for Codex or require Codex to duplicate valid Abacus evidence.

### 1.1 Focused results

| Suite       | 430×932 | 1400×850 |
| ----------- | ------- | -------- |
| v_ssa_guard | 31/31   | 31/31    |
| v_ssa_st    | 14/14   | 14/14    |

These reported results are accepted as focused Windows compatibility evidence.

The full-tier result of 57/59 remains a failed tier.

The two failures must be preserved and separately classified:

- S1-09: camera-lock timing.
- G-03: whole-save identity mismatch following the refused replacement.

Neither should automatically be classified as a production regression merely because it appeared during SSA qualification.

Neither should be silently converted to a pass.

---

## 2. RECOVERY-STALE-001 — Causal mechanism

**Mechanism accepted. Classification refined.**

I independently inspected `goals.js`, `saves.js` and `tests/v_ssa_guard.js` at `6d9ff00`.

The Director's discovery is consistent with the implementation.

### 2.1 Source-confirmed causal chain

The save snapshot includes:

`settings.goals = Goals.state()`

The recovery identity includes the captured settings hash.

The goal tracker periodically invokes `check()` independently of planetary simulation advancement.

That function creates or updates the selected planet's goal memory and can evaluate milestone completion.

Its periodic invocation does not currently check the recovery transaction's world hold.

Therefore:

1. A player changes the viewed planet or restarts a world.
2. The goal record for that planet is not yet fully observed.
3. The player initiates a backed import.
4. The recovery transaction captures the world and settings.
5. The asynchronous backup operation yields.
6. The periodic goal check updates saved goal memory.
7. The currentness comparison detects the changed settings identity.
8. The import is refused.

The recovery guard is performing its intended comparison. The background writer is not participating in the transaction hold.

The reported diagnostic evidence:

- `phase: after-readback`
- `worldEqual: true`
- `settingsEqual: false`
- `paths: ["settings.goals.mem"]`

is consistent with this mechanism.

### 2.2 Timing precision

The source uses a 2,000 ms interval for periodic goal checking.

The approximately 250 ms observed after navigation is therefore an observed scheduling relationship, not a guaranteed 250 ms timer started by navigation.

The qualification should preserve that distinction.

Do not build the permanent correction around a presumed 250 ms delay.

### 2.3 Classification

I classify the issue as:

**RECOVERY-STALE-001 — autonomous persistent goal-state mutation crossing a protected recovery transaction boundary.**

At the player-experience level, this manifests as an unnecessary stale rejection despite no deliberate intervening player action.

At the implementation level, the recovery identity is accurately detecting a real persistent-state change.

That distinction matters because the correct remedy is not necessarily to weaken the identity.

---

## 3. Goal memory is not disposable bookkeeping

**I do not approve excluding `goals.mem` wholesale from the recovery identity.**

The source establishes that goal memory contains historical milestone information, not merely an observation counter.

Examples include:

- `m.dry` and `m.comet`: evidence supporting Seas from comets.
- `m.snow`: prior survival through extensive planetary ice.
- `m.hot`: prior survival through extreme heat.
- `m.hit`: impact timing.
- `m.o0`: the ocean baseline for a subsequent environmental change.
- `m.low`: the prior occurrence of extreme sea-level decline.

These fields influence whether future milestones can be earned.

The goal system also maintains:

- Completed milestones.
- Paid milestone rewards.
- Completed-path rewards.
- Explicit player flags.
- Goal visibility and activation.

Some goal evaluations can award energy and trigger autosaving.

Consequently, the entire goal record has persistent gameplay significance.

Excluding goal memory from the stale identity could permit replacement while losing genuine progress or changing the conditions under which future rewards are earned.

The current finding does not justify that tradeoff.

**Preserve the complete authoritative world and captured-settings identity.**

---

## 4. RECOVERY-STALE-001 — Authorized production correction

**APPROVED TO BUILD one bounded transaction-coordination correction.**

The preferred design is to prevent autonomous periodic goal-state writes from occurring inside the protected recovery transaction.

The recovery transaction already establishes a hold before capture and releases it after its final currentness check.

The periodic goal observer should respect an appropriate transaction hold.

The Director may select the narrowest implementation after inspecting the existing hold ownership and lifecycle.

### 4.1 Required semantics

- Preserve the complete recovery identity.
- Preserve current request-identity checks.
- Preserve staging readback verification.
- Preserve recovery promotion and replacement rules.
- Defer autonomous periodic goal evaluation during the protected interval.
- Resume ordinary goal evaluation after the interval ends.
- Preserve explicit player goal actions and their stale-detection behaviour.
- Do not permanently disable goals.
- Do not discard goal memory.
- Do not fabricate milestone completion.
- Do not introduce duplicate reward payments.
- Do not allow a superseded import request to replace the world.

Prefer deferring the periodic observer rather than globally suppressing every entry point into `Goals.check()`.

Explicit actions such as changing goal activation, performing a Lab experiment or exporting a world must retain their existing semantics unless separately specified.

Do not broaden the behaviour of every save hold without examining its existing purpose and callers.

### 4.2 Required qualification

| Control                                                  | Required result                                 |
| -------------------------------------------------------- | ----------------------------------------------- |
| Historical mechanism on old code                         | Autonomous goal change reproduces stale refusal |
| Same controlled schedule on corrected code               | Verified recovery and successful import         |
| Explicit world mutation during backup                    | Stale refusal retained                          |
| Explicit captured-settings mutation                      | Stale refusal retained                          |
| Genuine goal-state mutation through an authorized action | Stale refusal retained                          |
| Request cancellation or supersession                     | No replacement                                  |
| Failed or corrupt staging readback                       | Existing safety preserved                       |
| Deferred goal observer after hold release                | Ordinary observation resumes                    |
| Goal rewards across save and restore                     | No missed or duplicated reward                  |

The controlled reproduction must establish that a periodic observation actually would have occurred inside the held interval. A successful import that merely finishes before the next goal tick is not sufficient discrimination.

Where practical, compare the protected recovery record against the complete pre-replacement save identity, including its goal record.

Run the existing recovery and goals suites, relevant save tests, the diagnostic probe and the full applicable gates.

### 4.3 Scope

This is a narrowly defined lifecycle-coordination repair.

It is not authorization to redesign goals, modify reward balances, change goal thresholds or introduce a new save format.

Use a separate candidate branch.

Do not silently insert this production correction into the frozen SSA candidate.

**RECOVERY-STALE-001 remains open until the correction and negative controls are accepted.**

---

## 5. SSA G-03 — Tests-only baseline correction

**APPROVED FOR IMPLEMENTATION.**

The identified goal-observer mechanism provides a credible explanation for the Windows G-03 failure.

However, equal planet identity numbers and pending-owner lists do not alone establish that the entire mismatch came from goals.

The observed failure could have involved another world or settings difference.

The successor should therefore improve the fixture's synchronization and its diagnostic discrimination.

### 5.1 Baseline settling

After legal navigation and before taking a refusal baseline:

- Establish the intended selected world.
- Preserve the pending owner.
- Keep simulation advancement held.
- Allow the legitimate navigation-triggered goal observation to settle.
- Capture the complete identity only after that condition is established.

A bounded wait is appropriate.

A timeout must fail the fixture.

Do not merely replace the existing timing with a fixed sleep.

A repeated stable hash sampled over a period shorter than the actual observer cadence may still accept a premature baseline. The fixture must either establish the expected observation explicitly or cover a genuine observer opportunity before declaring the state settled.

### 5.2 Oracle preservation

The complete identity remains:

`Saves.hash(g) + ':' + Saves.hash({ captureSettings: g.settings })`

Do not exclude goal memory, settings or any other authoritative field from the SSA oracle.

Keep G-08's settings-only negative control.

Keep all planet-state, RNG, event, pending-owner and Roamer comparisons.

The wait occurs before the refusal baseline, never after the action in a way that absorbs changes caused by the action itself.

### 5.3 Diagnostic improvement

On identity mismatch, report separately:

- Authoritative world hash.
- Captured-settings hash.
- Goal-record hash.
- Existing per-world and pending-owner diagnostics.

This is diagnostic detail only.

It will allow future failures to establish whether the relevant difference really was goal memory.

### 5.4 Required controls

Demonstrate that the successor:

- Handles a delayed but legitimate goal observation following navigation.
- Does not pass if the refused action itself changes saved settings.
- Does not pass if the refused action changes an authoritative world.
- Fails when the settling condition cannot be established.

Apply the correction to the proposed G-02, G-03 and G-05 baselines.

Inspect G-04 for the same navigation-dependent confound, but change it only if the source or execution demonstrates an actual need.

### 5.5 Requalification

Publish the new tests-only SSA successor.

Confirm production-file continuity relative to `6d9ff00`.

Run:

- Focused SSA qualification at both widths.
- Historical negative controls.
- Abacus Windows focused qualification.
- The applicable final full tiers.

Abacus's genuine Windows toolchain remains accepted. It does not require reapproval merely because the test harness receives a successor.

**SSA-Q04 remains open. No SSA production revision is requested.**

---

## 6. S1-09 — Camera-lock timing

Two distinct observations now exist.

### 6.1 SSA Windows full-tier observation

The Windows full tier reported a missed camera-lock timing window.

The isolated test passed.

This remains an unclassified timing watch item.

An isolated pass does not erase the failed full-tier result.

If the problem recurs, inspect the actual lock state, dispatch time and remaining lock interval when the test attempts its pair.

A fixture that misses the condition it intends to test must fail its setup rather than receive passing credit.

A synchronized fixture correction is preferable to increasing arbitrary delays.

### 6.2 Layout Shell branch observation

S1-09 is reportedly red on the Layout Shell branch and green on main.

The Director's decision to treat this as a potential branch regression and order a bisect is correct.

Do not automatically attribute the branch failure to the Windows timing observation.

The signatures may be similar while their causes differ.

Preserve the same-host main/branch comparison and identify the first relevant divergence.

**The Layout Shell branch may continue development, but S1-09 remains a branch acceptance blocker until resolved or independently classified.**

---

## 7. BATTLE-WATCH-FAST-001

Candidate: `97b24a1`

**Focused implementation approved. Final integration conditional on the full-tier result.**

I independently inspected the submitted test diff.

The production fast-forward control is used.

The initial full replay and historical-write negative control remain at ordinary speed.

Both repeated exposures use the accelerated playback mode.

The original freshness, completion, purity, continuation and watchdog requirements remain.

Additional assertions verify that fast-forward actually operated and that the original speed setting was restored.

### 7.1 Reported measured performance

| Width    | Before | After | Saving |
| -------- | ------ | ----- | ------ |
| 400×850  | 357 s  | 256 s | 101 s  |
| 1400×850 | 386 s  | 281 s | 105 s  |
| Combined | 743 s  | 537 s | 206 s  |

Combined saving: approximately 27.7% of battle-watch suite time.

This is approximately 3 minutes 26 seconds per full page tier.

Against the previously reported 1,816-second tier, the reduction represents approximately 11.3% of total suite execution time, assuming other suites remain comparable.

This is consistent with the revised estimate in AUD-D235.

### 7.2 Qualification

Director-reported:

- 18/18 at both widths.
- Frozen replay detected.
- Stale repeated replay detected.
- Frozen accelerated replay detected.
- Stall watchdog terminated the frozen accelerated case at approximately 15.1 seconds.

The new frozen-fast control is particularly valuable because it demonstrates continued discrimination in the exact optimized execution path.

### 7.3 Minor scope clarification

The restoration helper uses the binary fast-forward button.

That button restores the ordinary or x16 setting, but cannot generally recreate arbitrary x4 or x64 starting speeds through the same toggle alone.

The submitted fixture reports successful restoration, and its repeated-exposure assertions check equality with the starting speed.

I accept this implementation for the fixture's established starting mode. Do not describe the helper as a general arbitrary-speed restoration mechanism.

No additional speed-management redesign is requested.

### 7.4 Acceptance

Complete the running full page tier.

If all applicable gates pass, approve the tests-only integration through the established process.

Keep it separate from the SSA qualification successor unless an explicitly identified combined pin is subsequently qualified.

**No further optimization revision is requested on the current evidence.**

---

## 8. LAYOUT-SHELL step 2 — Experiment here ruling

**"Experiment here" is required within Candidate A.**

I directly inspected the frozen `SPEC-PHONE-LAYOUT-003.md` on the Director's branch.

The governing requirements are:

- A2: the Place tray includes Why? and Experiment here.
- S-04: Place tray reachability includes Experiment here.
- Amendment A-4: interim Experiment opens the legacy tools without arming or applying anything.
- Amendment A-7: Experiment here opens the legacy tool interface with selected-place context only.
- Amendment A-8: new authoritative targeting and intervention semantics are reserved for Candidate B.

The Amendment overrides the original A2 wording about scoped tools.

### 8.1 Required implementation

The Place tray must provide an Experiment here entry point that:

1. Opens the existing legacy tool interface.
2. Retains or displays the selected-place context.
3. Does not arm a tool.
4. Does not apply an effect.
5. Does not spend energy.
6. Does not change authoritative targeting semantics.
7. Preserves ordinary focus and tray-transition behaviour.

The next deliberate legacy action continues to use its existing targeting and execution contract.

### 8.2 Scope ruling

This belongs to Layout Shell A's reachability and presentation work, not Candidate B's Experiment redesign.

My recommendation is to include it in step 2 while the Place tray and S-04 are actively being implemented.

If the formally approved internal step allocation explicitly assigns it to a later step within Candidate A, it may remain there, with S-04 still recorded as incomplete until delivered.

It may not be deferred to Candidate B as a way of declaring Candidate A complete.

Do not implement new spatial scoping, automatic tool selection, preview/apply transactions or persistent experiment records under this requirement.

**A bounded legacy-interface entry point is authorized.**

---

## 9. VISUAL-005 r2 retirement

**CONDITIONALLY APPROVED.**

I inspected the r2 test and the updated r3 test at `3356e00`.

The old phone rail and clock placement expectations are legitimately superseded by the new frozen shell specification.

A regression test should not permanently enforce an interface that the Owner has explicitly approved replacing.

However, r2 contains functional requirements beyond its obsolete geometry assertions.

Those include:

- Manual-pause attribution.
- Save-hold attribution.
- Deep-time status.
- Armed-tool identification.
- Escape cancellation.
- No energy expenditure on cancellation.
- Detection of tools outside the original tool rail.
- Two-stage tool guidance.
- Dialog naming.
- Focus entering a panel.
- Escape closing a panel and restoring focus.
- Accessible breadcrumb navigation.
- Keyboard activation and focus retention.

The updated r3 is not, by itself, a complete replacement for all those functional checks.

### 9.1 Retirement conditions

Freebuff should provide a requirement-level mapping:

| Requirement category           | Disposition                                                        |
| ------------------------------ | ------------------------------------------------------------------ |
| Superseded phone rail geometry | Replaced by shell geometry                                         |
| Desktop geometry               | Preserved in r3                                                    |
| Armed-notice wording           | Updated to the accepted shell contract                             |
| Pause, save hold and deep time | Retained in applicable shell or existing functional tests          |
| Cancellation purity            | Retained                                                           |
| Panel accessibility and focus  | Retained under S-03/S-04/S-09                                      |
| Breadcrumb navigation          | Retained or explicitly superseded by an equivalent accessible flow |

An existing test elsewhere may satisfy a surviving requirement. Duplication is not mandatory.

The mapping must identify actual assertions rather than only suite names.

### 9.2 r3 source assessment

The updated r3 includes:

- Actual phone shell geometry checks.
- Multiple phone widths.
- Real overlap and clipping plants.
- Restoration to the clean state after each plant.
- Desktop geometry checks.
- Updated two-stage armed-tool warning.
- Accessible trail naming.

These are positive changes.

One point requires attention: the Place tray breadcrumb checks are conditional on the breadcrumb being offered.

For a fixture in which the breadcrumb is required, absence must be a failed setup or an appropriately classified non-pass, not merely a logged note.

This follows the already frozen PL-H01 rules.

The reported 34/34 should be accompanied by confirmation that the expected breadcrumb checks actually executed.

### 9.3 Retirement disposition

Once the baseline r2 result and surviving-requirement mapping are supplied:

- Archive r2 as a superseded historical test.
- Retain the applicable functional coverage.
- Use the updated r3 and shell suite as the active geometry and interaction authorities.

Do not delete the historical evidence.

**I approve retirement of obsolete assertions, not retirement of still-binding requirements.**

---

## 10. LAYOUT-SHELL step 2 — Current acceptance position

The reported 76 px of clear corner space and 34/34 r3 result are encouraging.

They do not yet constitute overall shell acceptance.

The red S-01, S-04, S-05, S-08, S-09 and S-10 requirements remain open.

The specification establishes requirement-level acceptance. An aggregate suite result cannot substitute for those individual requirements.

The branch's reported 52/55 result should remain recorded as 52/55.

Subsequent successful re-points may be reported separately as evidence addressing particular failures. They should not be represented as a single measured 54/55 full-tier execution unless such an execution actually occurred.

Freebuff may continue the authorized step-2 work.

No production merge authorization is granted yet.

---

## 11. Updated work allocation

**Director**

- Prepare the bounded RECOVERY-STALE-001 transaction-coordination correction.
- Prepare the tests-only SSA baseline-settling successor.
- Complete BATTLE-WATCH-FAST-001 qualification.
- Maintain separate pins and evidence for each correction.

**Abacus**

- Retain the accepted Windows environment.
- Requalify the SSA successor when delivered.
- Preserve the original 57/59 result and both failed assertions.

**Freebuff**

- Continue Layout Shell step 2.
- Implement the bounded Experiment here entry point according to Candidate A.
- Resolve or classify the branch-specific S1-09 failure.
- Complete the outstanding shell requirements.
- Supply the r2-to-r3 functional coverage mapping.

**Codex**

- No mandatory duplicate Windows assignment if Abacus completes valid qualification.

**Auditor**

- Review the recovery correction and its discrimination controls.
- Review SSA-Q04 at its final integration pin.
- Review the battle-watch full-tier result.
- Review the Layout Shell requirement-level closure evidence.

---

## 12. Acceptance ledger

| Item                                         | Disposition                              |
| -------------------------------------------- | ---------------------------------------- |
| Abacus Windows environment                   | ACCEPTED                                 |
| Original Windows focused SSA results         | ACCEPTED                                 |
| Original Windows full tier                   | FAILED — 57/59 preserved                 |
| SSA production correction                    | APPROVED, unchanged                      |
| SSA baseline-settling correction             | AUTHORIZED                               |
| SSA-Q04                                      | OPEN                                     |
| Recovery causal mechanism                    | ACCEPTED                                 |
| Recovery identity weakening                  | NOT AUTHORIZED                           |
| Recovery transaction-coordination correction | AUTHORIZED                               |
| Recovery investigation                       | MECHANISM IDENTIFIED; correction pending |
| S1-09 Windows observation                    | WATCH                                    |
| S1-09 Layout Shell observation               | Potential branch regression              |
| Battle-watch optimization                    | Focused approval; final tier pending     |
| Experiment here                              | Required within Candidate A              |
| VISUAL-005 r2 retirement                     | CONDITIONAL                              |
| Layout Shell step 2                          | DEVELOPMENT CONTINUES                    |

---

## 13. Final ruling

The recovery discovery is a significant advancement.

The diagnostics have identified a concrete background writer that can interfere with recovery qualification and potentially with SSA refusal-test baselines.

We should repair the transaction coordination rather than remove meaningful persistent state from the safety identity.

**Authorize the bounded recovery correction and the separate SSA harness correction.**

**Retain Abacus as the accepted Windows executor.**

**Approve the battle-watch optimization subject to its full-tier result.**

**Keep Experiment here within Candidate A and retire only genuinely superseded visual assertions.**

Do not reopen previously approved simulation foundations.

### Evidence limitations

I independently inspected the relevant goal, save, SSA guard, battle-watch and visual-test source, and the frozen phone-layout specification.

The Windows executions, controlled natural-mechanism reproduction, performance timings and Layout Shell browser results remain Director-reported. I have not independently executed those tests in this review.

The recovery mechanism is source-supported and reportedly reproduced. Its attribution to the particular historical G-03 failure remains a strong hypothesis until the improved diagnostics or matched controls establish it.

— GPT-6.2 | AUD-D237

## **My assessment for you, Brendan**

This is one of the more valuable debugging breakthroughs the team has made recently. RECOVERY-STALE-001 is no longer an unexplained intermittent failure, and the diagnostic infrastructure we approved has served its intended purpose.

The important architectural lesson is that **pausing simulated time does not necessarily pause every system capable of modifying saved game state.** Goals demonstrated that distinction. As we introduce more autonomous individuals, civilization systems and persistent player experiments, transaction boundaries will become increasingly important.

**Recovery failure mechanism**

Identified; targeted correction authorized

**Windows testing capability**

Abacus accepted as an alternative to Codex

**Battle-watch optimization**

3m 26s saved per tier; final qualification pending

**Layout Shell**

Player-facing development continues

I am particularly pleased that the Director identified the recovery mechanism rather than simply weakening the tests or increasing their timeouts. That is the engineering behaviour we want the entire team to maintain.