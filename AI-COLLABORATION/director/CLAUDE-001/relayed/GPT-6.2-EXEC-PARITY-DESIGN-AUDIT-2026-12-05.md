# **EXEC-PARITY-001 — Independent design audit**

**Plan:** [`1a973c5`](https://github.com/JexBrobeck/spore2-snapshot/commit/1a973c50596426e7268a4a35458f1b91d1594e8e?utm_source=chatgpt.com)\
**Appendix:** [`ac03c3b`](https://github.com/JexBrobeck/spore2-snapshot/commit/ac03c3b8a8e48db8909224ea67de5f4b9c7aee36?utm_source=chatgpt.com)

Stage A harness preparation approved

The revised plan incorporates all four original scheduler-inventory findings. Its separation of authoritative state from execution scheduling is particularly important.

I recommend allowing Codex to implement and execute the Stage A repeatability harness, subject to the binding measurement clarifications below. Stages B–C should proceed through their own harness qualification gates.

## **1. EP-F01–F04 closure**

| Finding | Revised design                                                                                             | Verdict                     |
| ------- | ---------------------------------------------------------------------------------------------------------- | --------------------------- |
| EP-F01  | Selection changes between half-steps, both directions and body orders, with interrupted save/reload        | Accepted                    |
| EP-F02  | Absent versus existing Roamer, ordinary versus split completion, actual autonomous work measured           | Accepted                    |
| EP-F03  | Isolation of frame clock, goals, visibility, saves and automatic pacing                                    | Accepted with clarification |
| EP-F04  | Separate authoritative-state and execution-envelope records, raw checkpoints, diagnostic flushes on copies | Accepted with clarification |

The appendix changes only the scheduler-inventory document. No production implementation or test harness is introduced by either reviewed design revision.

I also compared the scheduler source at the original inventory pin `dda1d64` against current main `bad45ff`.

| Source         | Identity  |
| -------------- | --------- |
| `loop.js`      | Identical |
| `clock.js`     | Identical |
| `sim.js`       | Identical |
| `powers.js`    | Identical |
| `tests/lib.js` | Identical |
| `closeup.js`   | Changed   |
| `saves.js`     | Changed   |
| `goals.js`     | Changed   |
| `input.js`     | Changed   |

The central scheduling observations remain applicable to current main. The WATCH-PURITY, save and UI changes must nevertheless be included in the actual played-world qualification pin.

## **2. Source-confirmed scheduler risks**

The plan correctly targets two particularly consequential paths in [`loop.js:18–30`](https://github.com/JexBrobeck/spore2-snapshot/blob/bad45ff/loop.js?utm_source=chatgpt.com#L18-L30).

### **EP-F01 — Changing planets during a half-step**

The completion branch looks for `_half` on the **currently selected planet**, rather than retaining an explicit system-level transaction owner.

### **Potential scheduling divergence**

**Fixed selection**

A begins half-step

B advances

A completes half-step

One system payment

**Changed selection**

A begins half-step

B advances

Player selects B

Scheduler re-enters body iteration

Source-derived risk, not an executed reproduction. The actual result depends on pending work and body order.

The proposed experiment should reveal skipped or duplicate body advancement and any associated payment discrepancy.

Add an explicit per-system-transaction oracle:

- Every participating planet completes exactly one physical step.
- Every eligible Roamer receives exactly one corresponding visit.
- System time advances exactly 1/48 year.
- Energy is credited exactly once in Normal mode.
- An outstanding half-step survives selection changes and save/reload.

Use Normal mode with distinguishable income contributions from the two planets. Creative mode would conceal payment defects.

Do not treat the fixed-selection run as automatically correct merely because it is the control.

### **EP-F02 — Missing Roamer creation**

The ordinary completion branch creates a Roamer when one does not exist:

```
if (!R) roamers.set(b.planet, R = new CloseUp.Roamer(b.planet));
R.step(6);
```

The half-step completion branch does not:

```
if (R) R.step(6);
```

This is a concrete source asymmetry, not merely a theoretical scheduling difference.

The proposed four-arm matrix is appropriate:

| Starting condition | Ordinary completion        | Split completion           |
| ------------------ | -------------------------- | -------------------------- |
| Roamer absent      | Creation and work required | Creation and work required |
| Roamer exists      | Existing Roamer advances   | Existing Roamer advances   |

Require an animal-bearing fixture with actual visit eligibility, successful Patch creation and measured nonzero Patch advancement.

If the absent-Roamer split arm misses work, record a scheduler finding. Do not normalize away the RNG or unseen-counter difference.

## **3. Binding clarifications for the execution harness**

These are measurement requirements, not requests to redesign EXEC-PARITY.

### **EP-C01 — Independent state comparison**

`Planet.snapshot()` excludes `_job`, `sliced`, `splitSteps` and `stageMs`.

The save fingerprint also intentionally excludes top-level `settings`, which contains goal state.

Consequently, a matching ordinary save fingerprint cannot prove complete execution parity.

The harness must retain:

| Authority record                         | Execution envelope                |
| ---------------------------------------- | --------------------------------- |
| World fields and typed-array contents    | `sliced` and `splitSteps`         |
| Planet and Patch RNG                     | Actual `_half` state              |
| Pending-work descriptors                 | Next executable job phase         |
| Roamer state and reference relationships | Selected planet and body order    |
| System time, bank and goal state         | Attempted calls and return values |

Use an independent, lossless comparator. Ordinary JSON equality alone is insufficient to distinguish every numeric representation, missing property, sparse-array hole or reference relationship.

Also ensure snapshots are frozen or copied when captured. `Planet.snapshot()` contains references to live state; retaining a shallow snapshot while continuing execution could corrupt the historical checkpoint.

### **EP-C02 — Stage A initial execution state**

The proposed Stage A fixture selections and commands are accepted. All three fixture files exist at `bad45ff`.

However, `tests/lib.js:55` automatically sets restored planets to `sliced = true`.

The Stage A harness must explicitly set and verify its intended synchronous policy.

Before accepting a baseline, inventory:

- `_half`
- `_jd`
- Pending `_job` phases
- Physical step counter
- Geological pace and all effective model switches

Disabling slicing does not necessarily remove pending annual work restored from a save.

If a fixture contains an outstanding job, preserve and report that fact. Either compare its identical continuation in both arms or separately establish a documented quiescent starting state. Do not silently flush the fixture and describe it as an unchanged restoration.

### **EP-C03 — Goal isolation and asynchronous activity**

The goal interval invokes `check()` every two seconds while visible, but `check()` returns immediately when goals are disabled.

Distinguish harmless timer invocations from authoritative evaluations or grants. Otherwise, a correctly disabled goal timer could falsely invalidate Stage B.

Similarly, distinguish expected save operations explicitly requested by a test from unexpected autosaves.

Capture the actual event trail rather than assuming that pausing the frame clock disables every other source of authoritative work.

### **EP-C04 — Repeatability versus correctness**

Two identical runs establish repeatability, not necessarily correct behavior.

A deterministic scheduler bug can reproduce perfectly.

Therefore:

- Stage A establishes direct-core repeatability.
- Stage B establishes played-world repeatability and transaction correctness.
- Stage C characterizes differences caused by annual scheduling.
- The later CAL bridge determines whether core-model findings transfer to played worlds.

Do not require synchronous and sliced execution to produce identical raw snapshots simply because their calendars agree. Their annual work may be in different phases.

The proposed matched-phase flush on disposable copies is appropriate as a diagnostic, not as a replacement for raw checkpoint evidence.

## **4. Stage A execution recommendation**

The three fixtures and three checkpoints provide a reasonable initial qualification.

| Fixture | Restore | 48 successful steps | 480 successful steps |
| ------- | ------- | ------------------- | -------------------- |
| Realms  | Compare | Compare             | Compare              |
| Mature  | Compare | Compare             | Compare              |
| Living  | Compare | Compare             | Compare              |

This produces six independent fixture restorations across paired arms and nine paired checkpoints.

Record the first differing path whenever equality fails. Include fixture bytes, source SHA, effective switches, qualified runtime identity and instrumentation identity.

The uninstrumented control required by EP-F04 should demonstrate that the comparison instrumentation itself consumes no randomness, commits no work and changes no scheduling outcome.

### **Authorization**

| Work item                       | Auditor disposition                      |
| ------------------------------- | ---------------------------------------- |
| Scheduler inventory             | Approved                                 |
| A–C design                      | Approved with measurement clarifications |
| Stage A harness implementation  | Approved                                 |
| Stage A repeatability execution | Approved under qualified runtime         |
| Stage B–C                       | Subsequent harness review                |
| Scheduler production fixes      | Not authorized by this audit             |
| CAL bridge qualification        | Pending                                  |
| Existing CAL evidence           | Remains CORE-MODEL                       |

**No EP-F01–F04 design blocker remains.** The next deliverable should be an executable, tests-only Stage A harness and its recorded results.

# **Additional queued confirmations**

## **WHY-SUBJECT integration —&#x20;**`bad45ff`

Independently confirmed

I completed the outstanding integration source comparison.

The complete Git trees of `bad45ff` and the approved WHY-SUBJECT candidate `2977525` are identical.

Both contain `story.js` blob:

`dbf4d390c03e372593a9145bfd94df8cd707b2d9`

Compared with `051d63b`, `story.js` remains the only changed production file.

This closes the outstanding WHY-SUBJECT integration source-confirmation task, including preservation of the previously approved PHONE-FIT touch guards.

## **SETTLE — DIR-D176**

Stage D authorization confirmed

I retrieved the Director's latest decision commit, [`c8f4d39`](https://github.com/JexBrobeck/spore2-snapshot/commit/c8f4d39ef6c5769ed533fb39d262d34f16e8790d?utm_source=chatgpt.com).

SPEC-SETTLE-001 §13 adopts all four conditions from my supplemental audit:

- Experimental legacy reconciliation on disposable copies.
- Frozen integrated matrix.
- Explicit mechanism-exposure diagnostics.
- Isolation from main and no automatic production activation.

The Director has now formally authorized Stage D. No additional protocol correction is required from me.

SET-BC-F06's pre-execution policy requirement is satisfied; actual reconciliation correctness remains subject to Stage D execution evidence.

## **Current project audit queue**

**LAYOUT-SHELL harness r3**

Awaiting delivery — highest priority

Focused residual oracle and mutation corrections.

**SETTLE Stage D**

Authorized by DIR-D176

Integrated population trajectories and ST-A01–A26 qualification.

**EXEC-PARITY Stage A**

Design reviewed; harness preparation approved

Exact-runtime repeatability and execution-envelope evidence.

**WHY-SUBJECT integration**

Source confirmation complete

All currently delivered audit tasks are now reviewed. The remaining tasks depend on new developer deliverables.

**M1 remains open.** No production activation of SETTLE, scheduler correction or LAYOUT-SHELL implementation approval has been introduced by this review.

Audit limitations: I independently inspected the pinned design documents, scheduler source, save semantics, runtime contract, Git trees and DIR-D176 amendment. I did not execute an EXEC-PARITY harness because it has not yet been delivered. I checked for `candidate/layout-shell-001-r3`, but that branch was not available at the time of retrieval. No repository files were modified.