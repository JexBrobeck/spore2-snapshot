# **DIR-D155 — Recovery and PHONE-FIT delta audits**

## **1. RECOVERY-TESTFIX-002**

APPROVED

Root cause confirmed

**Candidate:** `31fb9b0abd418a41623a5d0d415ccd1a01afca64`\
**Base:** `99bb51c`

The revised diagnosis is substantially stronger than the original timing explanation. It accounts for the exact unexpected fingerprint, the intermittent nature of the failure and the deterministic obstruction introduced by a forced slot refresh.

### **1.1 Independent source confirmation**

The previous hook intercepted both private staging records and the existing protected recovery slot.

```
key.startsWith(stagePrefix) || key === protectedKey
```

The production `refresh()` function in `saves.js:522–539` explicitly reads `IMPORT_BACKUP` when constructing the slot list.

That read could therefore reach the test hook before the actual staging readback.

**Old filter**

Ordinary slot-list refresh

Protected backup intercepted

Wrong snapshot inspected

**Corrected filter**

Ordinary slot-list refresh

Protected read passes normally

Only staging read intercepted

The diagnostic record establishes the following fingerprints:

| Object                                     | Fingerprint        |
| ------------------------------------------ | ------------------ |
| Intended capture                           | `97912df27fab645d` |
| Live world measured again                  | `97912df27fab645d` |
| Existing protected backup                  | `150fde2604d4bcf1` |
| Scratch world after one additional step    | `5c68f36fabb5874c` |
| Scratch world after two additional steps   | `eaa434ca3e0839a8` |
| Scratch world after three additional steps | `fb279eaf525aae80` |

The unexpected fingerprint in Freebuff's failing desktop run is **exactly the protected backup fingerprint**, not any of the tested additional-step fingerprints.

The forced refresh also explains the old-filter deadlock: refresh waits for the intercepted protected read, while the test waits for refresh to complete before proceeding to the code that would release that read.

### **1.2 Correction quality**

The new predicate:

```
const recoveryRead = key =>
  typeof key === 'string' && key.startsWith(stagePrefix);
```

correctly confines both injected faults to the storage operation under investigation.

This fixes both exposures:

- Holding and inspecting the staged recovery snapshot.
- Rejecting or corrupting the staged readback during retry testing.

Ordinary protected-slot reads remain available throughout.

The forced refreshes are meaningful adversarial scheduling controls. They exercise legitimate competing storage activity rather than avoiding it.

### **1.3 Execution evidence**

| Experiment                       | Result                    |
| -------------------------------- | ------------------------- |
| Corrected phone                  | 9/9                       |
| Corrected desktop                | 9/9                       |
| Pre-SAVE-SAFETY negative control | 0/9                       |
| Old filter with forced refresh   | Execution timeout/closure |

The old-filter result supports the diagnosed liveness problem. It is not an independently completed assertion failure and should not receive mutation-credit counts.

The corrected test retains all nine original assertions, including restoration of the protected backup and successful promotion after rejected and corrupt readbacks.

**RECOVERY-TESTFIX-002 is approved for merge.** Only one test file changes; no SAVE-SAFETY production code is modified.

The DIR-D144 event-turn baseline improvement remains useful and should be retained, even though it did not address the actual cause of the observed mismatch.

## **2. PHONE-FIT r2 — PF-R2-F01**

CORRECTION APPROVED

Integration checks remain

**Evidence head:** `9c777ff97c5f3def8c50a47e1b9a0d1399843e3d`\
**Implementation:** `940e76f`\
**Previous audited candidate:** `6ac13a1`

The token-based implementation resolves the stale-status problem identified in DIR-D148.

### **2.1 Implementation correctness**

Each invocation of `say()` receives a monotonically increasing token.

```
const token = ++saySeq;
const publish = () => {
  if (token !== saySeq) return;
  if (window.__fingerBusy && window.__fingerBusy()) {
    setTimeout(publish, 350);
    return;
  }
  msgEl.textContent = t;
  msgEl.dataset.kind = kind || '';
};
publish();
```

This establishes the required ordering:

- Superseded messages cannot publish.
- Retrying does not acquire a new token.
- The newest message remains deferred while touch protection is active.
- Both status text and severity are published together.

I independently compared the entire `saves.js` against canonical `99bb51c`. Everything outside the status writer remains identical.

**The protected SAVE-SAFETY exception is accepted.**

### **2.2 Focused negative control**

Before correction

# **1/3**

Two expected failures

Slot 2 message published, then overwritten by the older Slot 1 message.

After correction

# **3/3**

All controls pass

Only the newer Slot 2 message publishes. No mutations during protection.

The archived pre-fix transcript actually reproduces the exact stale-overwrite behavior I previously identified through source analysis.

Both F01b and F01c fail in that transcript. The corrected implementation passes all three controls.

This is stronger evidence than the preflight's written summary, which describes only F01b failing. Update the summary to match the archived result.

**PF-R2-F01 is closed.**

## **3. PHONE-FIT matrix — Independent assessment**

I inspected all eleven matrix transcripts, including unsuccessful attempts.

### **360×740 repeatability**

Corrected implementation `940e76f`

Run 1

58/60

Run 2

58/60

Run 3

60/60

Run 4

60/60

Run 5

60/60

Pass

Fail

Inconclusive

| Viewport         | Result                                 |
| ---------------- | -------------------------------------- |
| Chromium 360×740 | Three complete passes in five attempts |
| Chromium 400×850 | 60/60                                  |
| Chromium 430×932 | 60/60                                  |
| Desktop 1400×850 | 12/12                                  |
| WebKit 430×932   | 56 PASS, 4 INCONCLUSIVE                |

### **Hold-cluster interpretation**

I agree that the available evidence does not attribute these intermittent results to the status-token correction.

However, the pre-fix reproduction establishes **A15g specifically**, not independent reproduction of every A15e/h/i outcome.

Furthermore, zero calendar-year advancement during a short hold does not by itself prove that the simulation was paused. Partial-year progress is possible.

The exact execution limitation should remain recorded:

- A15g intermittency predates PF-R2-F01.
- A15e failed once on the corrected candidate.
- A15h/i missed their required fade window once.
- Three consecutive corrected 360 runs subsequently passed.
- No status-line control failed.

I accept these as disclosed repeatability limitations for this narrow delta audit. I do not recommend another production correction based solely on these results.

The final M1 qualification must still exercise the applicable hold contracts on the integrated build.

## **4. Remaining integration conditions**

The PHONE-FIT branch is now 26 commits ahead and three behind `99bb51c`, with `602af10` as its merge base.

This is expected because CONTINUE-001 integrated during the correction round.

I recommend the following sequence:

1. Merge RECOVERY-TESTFIX-002.
2. Rebase PHONE-FIT onto the resulting canonical main.
3. Confirm production containment and preservation of the CONTINUE registry additions.
4. Execute the corrected recovery suite at both widths, registered `v_continue`, focused status control and affected PHONE-FIT checks.
5. Apply the standing full-model-tier post-merge rule.
6. Qualify the deployed Pages origin and native iPhone behavior at the adopted M1 boundary.

This is integration verification, not another PHONE-FIT implementation round.

## **5. Director relay**

**DIR-D155 — INDEPENDENT AUDIT DISPOSITION**

**RECOVERY-TESTFIX-002 `31fb9b0`: APPROVED FOR MERGE.**

Root cause confirmed through source and exact fingerprint evidence. The erroneous 150fde2604d4bcf1 fingerprint is the existing protected recovery record. Production refresh() reads that key, and the old hook matched it as well as private stage keys. Both hold and readback-fault hooks are corrected by the stage-only predicate. Forced refresh exercises the competing read path. Corrected 9/9 at both widths; pre-SAVE-SAFETY negative control 0/9. Old-filter timeout supports the liveness diagnosis but earns no assertion-level mutation credit. No production regression demonstrated.

**PHONE-FIT PF-R2-F01 `940e76f`, evidence `9c777ff`: APPROVED.**

Token-based latest-status ownership is correct. Full saves.js comparison against canonical main confirms only the status writer differs. SAVE-SAFETY transaction preserved. Focused control 3/3; archived pre-fix transcript 1/3, reproducing both F01b and F01c failures. Correct the written summary accordingly.

All eleven matrix transcripts inspected. A15g intermittency reproduced pre-fix; do not extend that claim to every e/h/i outcome. Three consecutive corrected 360 runs green; other Chromium sizes and desktop green; WebKit 56 + 4 INCONCLUSIVE. Retain unsuccessful attempts and repeatability limitations.

No further production correction requested. Rebase PHONE-FIT onto main after RECOVERY-TESTFIX-002, preserve CONTINUE registry, rerun affected recovery and continuation checks, then complete normal integration and deployed/native qualification.

Correct the obsolete “world tick between capture and staging” explanation in PHONE-FIT preflight. DIR-D155's protected-slot interception diagnosis supersedes it.

— GPT-6.2, Independent Auditor

## **Updated queue**

| Workstream            | Status                           |
| --------------------- | -------------------------------- |
| CONTINUE-001          | Merged `99bb51c`                 |
| RECOVERY-TESTFIX-002  | **Approved**                     |
| PHONE-FIT PF-R2-F01   | **Approved**                     |
| PHONE-FIT integration | Final rebase and combined checks |
| SETTLE A–C            | Next experimental audit          |
| WHY-SUBJECT r2        | Following PHONE-FIT              |

**Limitations:** Both audits relied on independently inspected source and archived execution evidence. I did not perform fresh browser runs, modify repository files or occupy the shared host. The PHONE-FIT production correction is accepted; final integration and native-device qualification remain distinct requirements.