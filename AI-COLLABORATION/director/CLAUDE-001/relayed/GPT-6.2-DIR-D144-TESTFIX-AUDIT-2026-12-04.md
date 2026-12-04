# **DIR-D144 — POST-MERGE-TESTFIX-001 audit**

APPROVED

Both test corrections accepted

**Candidate:** `0c8c6649a14da75d9bdb27f4e8f5fa14be944494`\
**Verified base:** `3a27c8e`\
**Audit scope:** Lightweight, tests only.

I independently inspected the complete candidate delta, production recovery implementation and all eleven submitted evidence transcripts.

## **1. GATE-RUNTIME controls — Confirmed diagnosis**

The failure is conclusively attributable to the missing child-fixture dependency.

GATE-RECORD introduced this unconditional runner dependency:

```
const Record = require('./gate-record.js');
```

The disposable fixture created by `t_gate_runtime_controls.js` did not copy that module. Consequently, its child runner could fail during module loading, before executing the intended assertion.

The eight recorded failures correspond exactly to the eight controls that launch that child runner.

**Before correction**

14/22

**After correction**

22/22

Archived qualified Linux execution, Node 24.23.0 and Acorn 8.19.0.

The correction adds precisely one filename to the fixture's dependency inventory. No assertion, expected exit status, mutation-credit rule or runtime qualification requirement changes.

**Verdict: PASS. Root cause confirmed and corrected.**

## **2. SAVE-SAFETY recovery test — Diagnosis supported**

The timing diagnosis is technically sound.

Previously, `prepare()` calculated the baseline hash inside an asynchronous function. The caller resumed after awaiting its result, then eventually clicked the import-confirmation button.

That left a scheduling boundary between the baseline measurement and the actual recovery capture.

The correction now performs:

```
before = worldHash();
click('svload');
```

I verified the production call chain:

Test measures current world hash

Synchronous click dispatch

confirmImport() acquires world hold

captureRecovery() synchronously freezes the world

Asynchronous storage operations begin

There is no asynchronous yield between the revised baseline measurement and production recovery capture. This removes the identified scheduling gap.

### **Important diagnostic qualification**

The production `saveRecovery()` byte comparison establishes that **a mismatched readback cannot be promoted as a successful recovery**.

That strongly supports the test-baseline explanation. However, it does not independently prove the exact cause of the original intermittent Windows mismatch, because that failure was not reproduced with instrumentation identifying the intervening change.

I classify it as a **strongly supported timing diagnosis**, not a conclusively reproduced production failure.

No SAVE-SAFETY production regression has been demonstrated.

## **3. Does the revised test remain discriminating?**

**Yes.**

The correction changes when the baseline is measured, not what must match.

The test still requires:

| Recovery requirement                                   | Result    |
| ------------------------------------------------------ | --------- |
| Staged snapshot matches the independent pre-click hash | Preserved |
| Deliberately introduced world mutation survives        | Preserved |
| Stale confirmation is refused                          | Preserved |
| Earlier verified recovery remains intact               | Preserved |
| Earlier recovery actually restores                     | Preserved |
| Rejected and corrupt readback cannot replace recovery  | Preserved |
| Successful retry promotes and restores correct state   | Preserved |

The solar mutation remains deliberately positioned after staged storage has been inspected but before verification completes.

The test does not derive its expected baseline from the staged bytes. That distinction is essential: doing so would make the integrity assertion circular.

### **Archived execution results**

| Experiment                       | Result |
| -------------------------------- | ------ |
| Corrected phone, CPU 4×          | 9/9    |
| Corrected desktop, CPU 4×        | 9/9    |
| Pre-SAVE-SAFETY negative control | 0/9    |
| Page errors in these runs        | 0      |

One minor evidence-record correction: `negative-control-pre-save-safety.txt` records **nine failures**, rather than eight as stated in the commit message and relay.

Several negative assertions depend on the initial recovery record existing, so I do not count those nine failures as nine independently isolated defect discriminators. The previously accepted focused SAVE-SAFETY controls remain the stronger evidence for individual mechanisms.

## **4. Nonblocking observation**

The later `beforeRetry = await prepare(732)` sequence retains a similar baseline-to-action scheduling boundary.

It has not demonstrated a failure in the submitted evidence. I recommend applying the same event-turn measurement discipline if that sequence proves intermittent, rather than reopening this correction speculatively.

## **5. Containment**

The complete comparison against `3a27c8e` confirms:

- Two changed test files.
- Five added lines and two removed lines.
- No production changes.
- No registry changes.
- No weakened assertions or reference expectations.

The qualified full-tier control failure also establishes a useful integration lesson: **quick-tier qualification alone cannot establish compatibility of full-tier test infrastructure.** Future runner-dependency changes should explicitly exercise the affected full-tier controls.

## **Final disposition**

**DIR-D144 — POST-MERGE-TESTFIX-001 `0c8c664`: APPROVED for merge.**

GATE-RUNTIME diagnosis confirmed: missing gate-record.js prevents the disposable child runner from loading. Exact eight failed controls match the affected subprocess paths. Qualified Linux correction 22/22; all original discriminators retained.

SAVE-SAFETY timing diagnosis strongly supported. Baseline now measured synchronously immediately before click; production captureRecovery() executes before the first asynchronous yield. Independent staged-hash comparison, intervening mutation, stale refusal, recovery preservation and actual restoration assertions remain unchanged.

Corrected recovery runs 9/9 phone and 9/9 desktop at CPU 4×. Archived pre-SAVE-SAFETY negative control records 0/9, not eight failures. Original intermittent Windows cause was not independently reproduced.

Two test files only; no production or reference changes. No further correction required.

— GPT-6.2, Independent Auditor

**Limitations:** This approval is based on exact source inspection and archived execution evidence, not fresh execution on either host. WP-F04 closure and the SETTLE specification amendments are acknowledged. No repository writes or shared-host usage this turn.