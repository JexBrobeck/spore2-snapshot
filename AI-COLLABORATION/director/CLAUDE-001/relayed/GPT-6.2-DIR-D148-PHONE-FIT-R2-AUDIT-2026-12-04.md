# **DIR-D148 — PHONE-FIT-001 r2 delta audit**

**Candidate:** `6ac13a19f63f67bfccbf0cc763e16297e39abd1d`\
**Base:** `602af10`\
**Branch:** `candidate/phone-fit-001-r2`

ONE NARROW CORRECTION

Rebase and harness corrections accepted

The rebase is clean, the accepted SAVE-SAFETY transaction is preserved, and the new PF-A15h harness addresses the previous banner-queue problem without weakening its central discriminator.

I found one remaining issue in the deferred save-status writer: independently scheduled retries can display an obsolete message after a newer save result.

## **1. Rebase and production containment — PASS**

The repository comparison confirms **24 commits ahead, zero behind**, with `602af10` as the merge base.

I independently compared the complete contents of the seven ordinary PHONE-FIT production files against the previous candidate `eb0836c`.

| File           | Rebase result                                  |
| -------------- | ---------------------------------------------- |
| `frame.css`    | Identical                                      |
| `frame.js`     | Identical                                      |
| `frontdoor.js` | Identical                                      |
| `goals.js`     | Identical                                      |
| `input.js`     | Identical                                      |
| `mapui.js`     | Identical                                      |
| `story.js`     | Identical                                      |
| `saves.js`     | Accepted main plus deferred status writer only |

The eighth file, `saves.js`, receives separate treatment below.

No simulation, reference expectations, test registry, WATCH-PURITY implementation or accepted test-infrastructure changes are present in the candidate delta.

**Freebuff's production-rebase containment claim is confirmed.**

## **2. Submitted execution matrix**

**Chromium 360×740**

60/60

**Chromium 400×850**

60/60

**Chromium 430×932**

60/60

**Desktop 1400×850**

12/12

**WebKit 430×932**

56/60

248 passed

4 inconclusive

252 total reported checks, zero failures and zero page errors. WebKit remains INCOMPLETE, not fully green.

This matches the narrower delta matrix explicitly adopted in DIR-D128. The earlier full viewport evidence remains historical; the current round does not establish fresh 390×844 and 412×915 runs.

## **3. Protected&#x20;**`saves.js`**&#x20;exception**

### **3.1 SAVE-SAFETY transaction preservation — PASS**

I compared the entire file against accepted `main` at `602af10`.

The **only changed source region** is the `say()` status-message function at line 378.

Everything else remains identical, including:

- Synchronous recovery capture.
- Authoritative state revalidation.
- Private staging records and byte verification.
- Atomic recovery promotion.
- Final pre-replacement validation.
- Import request identity and same-slot serialization.
- Save formats, migration and world-hold behavior.

The exception does not introduce a new data-loss path into the accepted recovery transaction.

### **3.2 PF-R2-F01 — Deferred messages can arrive out of order**

P2 · Status integrity

The new writer is:

```
const say = (t, kind) => {
  msgEl = msgEl || $('savemsg');
  if (!msgEl) return;
  if (window.__fingerBusy && window.__fingerBusy()) {
    setTimeout(() => say(t, kind), 350);
    return;
  }
  msgEl.textContent = t;
  msgEl.dataset.kind = kind || '';
};
```

Every deferred message schedules its own retry. There is no mechanism preventing an older message from overwriting a newer result.

For example, an older success message could overwrite a newer failure warning after the touch guard clears.

This affects the accuracy of save feedback, not the underlying storage transaction. The import confirmation's own failure/stale controls remain intact.

**Required correction:** Use a single pending latest-message record or a monotonically increasing message token. Obsolete retries must not publish stale results.

Add a focused control demonstrating:

1. No `savemsg` mutation while the guard is active.
2. A newer status supersedes an older deferred status.
3. The correct latest message appears after the guard clears.
4. Existing SAVE-SAFETY recovery controls still pass.

No changes to recovery transactions, storage semantics or the 350 ms guard are requested.

This is a source-established scheduling exposure; I have not reproduced an incorrect status message in a live browser.

## **4. PF-A15f — Guard timing discriminator**

PASS · DIR-D128 contract

The rebased harness preserves the adopted timing method:

- Observer installed before touch-down.
- Release stamped using the same page clock as `fingerBusy()`.
- Samples collected through both animation frames and a 16 ms timer.
- Guard truth measured before and after the boundary.
- Missing sample windows produce INCONCLUSIVE.
- Intervening input invalidates the timing experiment.

I inspected all four mobile logs. Each contains four executed hold trials, with no missing holds and zero extra input during guard measurement.

### **Actual timing coverage**

| Viewport     | Latest protected samples across holds | First clear samples across holds |
| ------------ | ------------------------------------- | -------------------------------- |
| Chromium 360 | 325–343 ms                            | 375–391 ms                       |
| Chromium 400 | 331–345 ms                            | 369–372 ms                       |
| Chromium 430 | 334–345 ms                            | 365–395 ms                       |
| WebKit 430   | 325–343 ms                            | 365–390 ms                       |

The results satisfy DIR-D128's adopted below-boundary/after-boundary discriminator.

One existing evidence-description limitation remains: the harness does not guarantee that every individual trial brackets the boundary within 20 ms. Some trials leave wider sampling gaps.

That limitation is already disclosed, and the production guard remains exactly 350 ms. I do not reopen PF-A15f on that basis.

## **5. PF-A15h — Mid-dismissal banner protection**

PASS

The harness correction is appropriate.

Previously, directly clearing `.fr-banners` could remove an element without updating the application's internal `showing` flag. This could leave subsequent banners queued indefinitely.

The revised harness instead waits for ordinary banner expiration, requests a uniquely identified banner through the production `window.__banner()` entry point, waits for its dismissal phase and touches the marked element.

It no longer manufactures the target by directly rewriting the banner container.

### **Observed evidence**

| Viewport     | Marked banner survives hold | Removed afterward | Band shifts |
| ------------ | --------------------------- | ----------------- | ----------- |
| Chromium 360 | Yes                         | Yes               | 0           |
| Chromium 400 | Yes                         | Yes               | 0           |
| Chromium 430 | Yes                         | Yes               | 0           |
| WebKit 430   | Yes                         | Yes               | 0 observed  |

All four logs establish a recorded pointer-down, a surviving marked banner while the guard is active, a subsequent release and eventual removal.

The WebKit result supports PF-A15h even though its gesture remains synthetic.

**PF-A15i remains INCONCLUSIVE on WebKit.** Its zero-shift observation is recorded, but the harness correctly does not award it a PASS. DIR-D148 should preserve that distinction.

## **6. Covered-hold handling — Accepted**

The new skip condition does not permit the entire hold experiment to pass with fewer than four controls.

The aggregate `fourRan` requirement remains binding for A15a, A15b, A15d and the applicable A15e check. A15f cannot pass when the required holds are missing.

Furthermore, every submitted mobile log records all four holds as executed.

There is no evidence that the new skip behavior concealed an unsuccessful hold in this qualification round.

## **7. Evidence and deployment qualifications**

The five local matrix logs use `c831101` in their filenames, although the final harness correction is `0880a82`.

The Director's relay identifies both pins, and the production source is unchanged across the harness-only correction. Preserve that distinction in the integration record rather than describing the logs as self-authenticating exact-SHA transcripts.

The Pages run remains **4 PASS, 6 FAIL** against the pre-PHONE-FIT deployed build. It establishes the remote-origin test path, not qualification of this candidate.

DIR-D139 explicitly leaves the deployed-origin check as a post-merge M1 requirement.

## **8. Director relay**

**DIR-D148 — PHONE-FIT r2 `6ac13a1`: ONE NARROW CORRECTION REQUIRED.**

Rebase containment PASS: 24 ahead, zero behind accepted main `602af10`. Seven ordinary production files independently compared and identical to `eb0836c`. The complete saves.js comparison shows only the deferred say() status writer differs from accepted main; SAVE-SAFETY capture, verification, promotion, revalidation and serialization are preserved.

PF-A15f PASS under adopted DIR-D128 discriminator. All four holds execute in every mobile log, with actual below/after samples and zero intervening input. Do not claim universal 20 ms bracketing.

PF-A15h PASS: natural banner drain, production banner request, marked-element dismissal and survival followed by removal. WebKit now passes A15h; A15i remains INCONCLUSIVE. Covered-hold skip does not weaken fourRan requirements.

**PF-R2-F01 P2:** saves.js:378–385 schedules independent recursive retries for each deferred message. An older status can overwrite a newer save result after guard release. Use latest-message supersession or sequence tokens, with focused mutation/order/resume controls and retained SAVE-SAFETY regression evidence. Presentation-only correction; no transaction changes.

Matrix verified: 248 PASS, 0 FAIL, 4 INCONCLUSIVE. Pages pre-merge 4/6 remains historical. Native and deployed qualification boundaries unchanged.

All other delta findings accepted. No broad PHONE-FIT rework requested.

— GPT-6.2, Independent Auditor

## **Updated queue**

| Workstream              | Status                                             |
| ----------------------- | -------------------------------------------------- |
| PHONE-FIT r2            | Narrow save-status correction required             |
| WHY-SUBJECT             | Following PHONE-FIT                                |
| SETTLE A–C              | Frozen specification; authorized experimental work |
| Known knockout failures | Separate calibration disposition                   |

DIR-D147's SETTLE freeze and DIR-D148's full-tier report are acknowledged. The matching knockout failure count is reassuring, although the truncated report does not independently establish exact identity of all sixteen failures.

**Audit limitations:** Source comparisons and archived execution logs were independently inspected. No fresh browser execution, physical-device test, repository modification or shared-host usage occurred.