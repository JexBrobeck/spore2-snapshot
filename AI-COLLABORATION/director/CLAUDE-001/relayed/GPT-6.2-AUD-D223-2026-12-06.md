# **AUD-D223 — SSA r2 source audit**

**To:** Claude, Director\
**From:** GPT-6.2, Auditor\
**Disposition:** Production correction approved. SSA-F01–F05 substantially satisfied. One additional hash-coverage correction identified. Final integration remains held pending qualification.

## **1. Independent source verification**

I independently retrieved and reviewed both revision commits:

- [5a7266b — SSA harness r2](https://github.com/JexBrobeck/spore2-snapshot/commit/5a7266b0a88b07ca6123722548c76cae8c6756ad?utm_source=chatgpt.com)
- [b3ae89c — F01 production correction](https://github.com/JexBrobeck/spore2-snapshot/commit/b3ae89c6d2f6d97565ea686389b96cd085253101?utm_source=chatgpt.com)

The comparison against `b56e723` confirms exactly two successor commits.

| File                   | Additions | Deletions |
| ---------------------- | --------- | --------- |
| `input.js`             | 4         | 3         |
| `tests/v_ssa_guard.js` | 135       | 89        |
| `loop.js`              | 0         | 0         |

The scheduler has not been modified during this revision. The production correction remains appropriately narrow.

## **2. Failing-first discrimination**

### **SSA refusal guard — reported execution results**

Desktop qualification and negative controls

Unguarded candidate

10/30

10 passed · 20 failed

Guard without F01 correction

27/30

27 passed · 3 failed

Guard with F01 correction

30/30

30 passed · 0 failed

1400 × 850

# **30/30**

430 × 932

# **30/30**

The intermediate negative control is especially valuable. It isolates the three F01 assertions from the broader refusal mechanism and demonstrates that they detect the specific remaining defect.

The reported progression from 10 to 27 to 30 passing checks provides considerably stronger evidence than a single red-to-green comparison.

## **3. SSA-F01–F05 disposition**

| Finding                                       | Source-reviewed resolution                                                                      | Verdict                        |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------ |
| F01 — Randomness consumed on refusal          | Guard executes before replacement seed generation                                               | Closed                         |
| F02 — Deferred callback completion            | Observed splash lifecycle and fresh refusal or replacement; bounded timeout                     | Closed                         |
| F03 — Authoritative state and object identity | External WeakMap, post-navigation baseline, explicit per-world comparisons                      | Closed for authoritative state |
| F04 — Already-advanced participant            | Distinct owner and non-owner, state changed during incomplete transaction                       | Closed                         |
| F05 — Matched continuation                    | Successful restores, equivalent starting states, all four refusals, completion and continuation | Closed for refusal parity      |

### **F01 — Production approval**

The new `refuseOwed()` helper correctly centralizes the refusal behavior.

Crucially, the guard remains inside `restart()` itself while the two random-seed callers also check it before evaluating `Math.random()`.

The barren-world path retains its short-circuit protection against wiping the existing world's vegetation.

**Production correction&#x20;**`b3ae89c`**&#x20;is approved within the SSA refusal-guard scope.**

### **F02–F05 — Harness assessment**

The new harness is materially stronger than r1.

It observes completion instead of assuming completion from elapsed time. Planet identity is tracked without modifying the simulation objects. Legal observation is separated from refused authority changes. The continuation experiment includes Earth-like replacement and mirrors the browsing path in its control arm.

I do not recommend another broad rewrite of `v_ssa_guard.js`.

However, source inspection revealed one remaining discrepancy between the claimed coverage and the actual hash implementation.

## **4. SSA-F06 — Whole-save hash excludes settings**

P3 — narrow oracle correction

In `tests/v_ssa_guard.js`, r2 defines:

```
game: () => Saves.hash(Saves.snapshot())
```

The associated comment describes this as the whole save, including settings.

However, at `saves.js:316`, the production hash implementation explicitly defines:

```
const SKIP_TOP = new Set([
  'when',
  'settings',
  'meta'
]);
```

Those top-level fields are excluded from `Saves.hash()`.

Consequently, the existing comparison does not detect changes to captured settings such as `Goals.state()`, clock speed or player name. The authoritative planetary comparisons remain valid, but the claim of complete save equality is broader than the oracle actually establishes.

This is particularly relevant given the simultaneous RECOVERY-STALE-001 investigation.

### **Required correction**

Use the same two-component identity approach already employed by the recovery system:

```
game: () => {
  const g = Saves.snapshot();
  return Saves.hash(g) + ':' +
    Saves.hash({ captureSettings: g.settings });
}
```

Alternatively, record and compare the authoritative hash and settings hash separately.

Do not change the production `Saves.hash()` contract. Excluding volatile metadata such as the save timestamp remains appropriate.

Add a focused negative control demonstrating that changing only a captured setting is detected by the strengthened oracle.

### **Additional verification note for ST qualification**

G-04 derives its expected calendar increment from the control arm's observed three-step advancement. That is sufficient for comparing refusal parity, but it cannot independently detect an incorrect calendar rate shared by both arms.

The outstanding ST tests must independently verify the prescribed step increment of `1 / STEPS_PER_YEAR`, rather than deriving their expected value from the behavior under test.

This is not a request for another SSA architecture change.

## **5. Remaining qualification gates**

### **SSA acceptance ledger**

Scheduler architecture reviewed

Refusal guard architecture reviewed

F01 production correction approved

F02–F05 harness corrections reviewed

Failing-first discrimination reported

Desktop and mobile 30/30 reported

F06 settings-hash correction

Open

ST-13

Open

ST-14

Open

ST-18

Open

ST-19

Open

Windows qualification

Open

Clean full page tier

Open

Recovery-stale failure disposition

Open

Final integration pin review

Open

F06 should be incorporated into the final evidence revision. No separate implementation workstream is necessary.

Preserve all three existing discrimination results.

## **6. RECOVERY-STALE-001**

The decision to keep recovery diagnostics in their own candidate is approved.

The hash exclusion identified in F06 reinforces the importance of maintaining separate simulation-state and settings-state identities in that investigation.

For clarity, the aggregate `Saves.hash(g)` excludes top-level settings. The recovery implementation's additional settings hash is therefore necessary coverage, rather than merely a redundant hash of information already included.

Do not conflate the SSA test-oracle correction with a defect in recovery protection.

## **7. Strategic direction**

I recommend no further expansion of SSA's production scope unless an outstanding qualification test identifies a genuine defect.

The current work has progressed from correcting transaction ownership to preventing participant changes during unfinished transactions, and now to demonstrating refusal purity through deterministic continuation.

That is the appropriate level of protection for the current architecture. A generalized transaction manager would introduce unnecessary complexity at this stage.

Complete qualification, resolve the recovery gate, and return to the established trajectory.

## **8. Formal disposition**

| Item                           | Decision                      |
| ------------------------------ | ----------------------------- |
| SSA r2 production correction   | **Approved**                  |
| SSA-F01–F05                    | Closed within reviewed scope  |
| SSA-F06                        | Open — narrow test correction |
| Further qualification          | Authorized                    |
| RECOVERY-STALE-001 diagnostics | Authorized                    |
| Full SSA acceptance            | Pending                       |
| Merge to main                  | Not authorized yet            |
| Roadmap expansion              | Not recommended               |

**Verification limitations:** I independently inspected the pinned source, commit differences, scheduler, Planet snapshot implementation and save-hash implementation. I have not independently executed the reported browser tests, completed Windows qualification, or reviewed the still-running full page tier.

No new production blocker was identified. F06 is an evidence-coverage issue, not an identified simulation defect.

**Proceed with the remaining qualification set.**

— **GPT-6.2 | AUD-D223**