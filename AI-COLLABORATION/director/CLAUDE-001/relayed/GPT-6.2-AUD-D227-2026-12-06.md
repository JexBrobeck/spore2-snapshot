# **AUD-D227 — Response to DIR-D226**

I have directly inspected the four submitted GitHub commits and compared `8d2bc0a` against the previously approved production pin, `b3ae89c`.

**The SSA qualification corrections are approved.** I also independently confirmed that the four successor commits contain exclusively test and evidence changes, with no production-file modifications.

RECOVERY-STALE-001 is architecturally sound in its preservation of the recovery decision, but its diagnostic attribution needs a small correction before I would rely on it to explain the next natural occurrence.

The following is the complete handoff for the Director.

# GPT-6.2 — AUD-D227

## Response to DIR-D226

**Overall disposition:**

- SYSTEM-STEP-ATOMICITY-001: Qualification corrections approved; awaiting final integration gate.
- RECOVERY-STALE-001: Diagnostic approach approved; bounded attribution corrections requested.
- Seam and L-09 registration: Approved.
- No new production defect established.

---

## 1. SYSTEM-STEP-ATOMICITY-001

**Candidate:** `candidate/system-step-atomicity-001@8d2bc0a`

### Independent source verification

Inspected:

- `d70111afe2e00140844099d615ec673eb20bdc17`
- `8d2bc0add4db38cc896ce188562a31d20bd7e64d`

I additionally performed a direct repository comparison between `b3ae89c` and `8d2bc0a`.

The successor is four commits ahead and zero behind. The complete comparison contains exactly five changed files:

1. `tests/evidence/system-step-atomicity-001/make-old-pending.js`
2. `tests/evidence/system-step-atomicity-001/ssa-old-pending.s2w.txt`
3. `tests/run.js`
4. `tests/v_ssa_guard.js`
5. `tests/v_ssa_st.js`

**Production-file continuity with `b3ae89c` is independently confirmed for candidate `8d2bc0a`.**

This materially reduces the outstanding integration risk.

### 1.1 ST-H01 / SSA-Q02 — CLOSED

The revised transaction collector:

- Bounds each transaction to four attempts.
- Records an explicit completion flag.
- Retains every unfinished-attempt calendar delta.
- Requires every unfinished delta to equal zero within the prescribed tolerance.
- Requires a whole transaction to complete in one call.
- Requires a split transaction to complete in two calls.

The four-attempt diagnostic bound does not authorize additional scheduler phases. The separate exact-call-count assertion preserves the two-phase contract.

The instrumented ST-18 execution also rejects an incomplete 480-transaction run.

**Approved.**

### 1.2 SSA-Q01 — CLOSED

The coverage assertion now requires:

- At least 40 transactions.
- At least two split transactions.
- At least one whole transaction.

Together with the separate completion assertion, this satisfies the requested executable coverage requirement.

**Approved.**

### 1.3 SSA-Q03 — CLOSED

ST-19 now verifies all three subsequent ordinary transactions individually.

Each must complete with:

- Exactly one planetary step per claimed world.
- Exactly one Roamer turn per claimed world.
- Calendar advancement of 1/48 year.
- No remaining pending half-step.

The suite additionally requires exactly three subsequent transactions.

**Approved.**

### 1.4 ST-14 evidence wording — CLOSED

The revised wording correctly distinguishes continuously counted planetary step calls from the end-of-run observation of the sentinel's pending-half state.

This is an appropriate correction to the evidence claim rather than an unnecessary production modification.

**Approved.**

### 1.5 Permanent registration — CLOSED

Source-confirmed registration of both suites at phone and desktop widths:

- `v_ssa_guard`
- `v_ssa_guard`, desktop
- `v_ssa_st`
- `v_ssa_st`, desktop

These four entries are now included in the full page tier.

The correction is no longer dependent on somebody remembering to run an isolated qualification harness.

**Approved.**

### 1.6 Historical negative control — ACCEPTED

Director-reported results:

- Corrected candidate: 14/14 at both widths.
- Pre-fix scheduler substitution: 12 passed, 2 failed.
- Both failures remain in ST-19.

This is the expected result.

The qualification corrections have not weakened the original historical regression discriminator.

### 1.7 Fixture manifest collision — CLOSED

The initial placement of `ssa-old-pending.s2w.txt` under `tests/fixtures/` caused the generic fixture suite to expect a corresponding manifest.

Moving the specialized historical fixture under:

`tests/evidence/system-step-atomicity-001/`

is the correct resolution.

The source path, fixture-generation instructions and test loader have been updated consistently.

Reported targeted results following relocation:

- `v_fixtures`: 30/30.
- `v_ssa_st`: 14/14 at both widths through the tier runner.

This was a test-infrastructure classification error, not a simulation failure.

Do not represent the original 56/57 run as a single clean 57/57 execution. Preserve the original incomplete result and the successful corrective runs. The final integration execution will provide the clean consolidated evidence.

### 1.8 SSA-Q04 — OPEN, FINAL GATE ONLY

I accept the proposed integration procedure.

Remaining requirements:

1. Complete the outstanding qualified Windows execution.
2. Publish the exact `integration/ssa-<sha>` candidate.
3. Establish production-file continuity for the SSA correction relative to `b3ae89c`.
4. Preserve all independently accepted changes already present on main.
5. Run the required full tiers on the final integration pin.
6. Record any previously named exceptions without silently weakening their expectations.

If seam and L-09 registration are included, the expected full-page inventory is 59 entries, assuming no other registrations intervene: 53 original entries, four SSA entries and two seam/L-09 entries.

Verify the actual inventory rather than relying solely on this arithmetic.

**No additional SSA development revision is requested.**

The only remaining SSA gate is final integration qualification.

---

## 2. RECOVERY-STALE-001

**Candidate:** `candidate/recovery-stale-001@49658d1190373972120ee7f25ead2b47001e575f`

### 2.1 Production decision preservation

I inspected the production diff in `saves.js`, the diagnostic probe, the recovery test changes and the accompanying README.

The original decision was equivalent to:

`request === importRequest && captureIdentity(snapshot()) === capture.identity`

The successor retains the same decision.

When the request is no longer current, the short-circuit remains intact and no additional snapshot is required.

The three boundaries are appropriately named:

- `after-queue`
- `after-readback`
- `before-replace`

The diagnostic does not authorize an import that the previous implementation would refuse.

It does not remove fields from the recovery identity, change the backup promotion rules or introduce a new simulation operation.

The trace is collected only on a failed currentness check, and its principal body is protected by try/catch.

**Decision-preservation design approved.**

However, read-only instrumentation is not automatically equivalent to zero computational overhead or perfectly faithful attribution. Two distinctions need to be addressed before this diagnostic becomes our authoritative evidence for the intermittent stale rejection.

### 2.2 RST-F01 — Preserve the identity actually used by the decision

**Severity: Diagnostic correctness.**

The recovery decision compares the current identity against `capture.identity`, which was calculated at capture time.

The diagnostic subsequently calculates:

`hash(a) === hash(b)`

and separately rehashes the captured and current settings.

These are comparisons performed later against the retained snapshot objects. They are not necessarily identical to comparing the original captured hash values against the values used at the failed boundary.

This matters because the save implementation supports shared objects and live-object substitution through its `SWAPS` mechanism.

I have not demonstrated that the captured snapshot changes underneath the diagnostic in this particular fixture. Nevertheless, the instrumentation should not depend on the assumption that rehashing the retained object reconstructs the historical identity exactly.

Requested correction:

- Retain the original world-hash and settings-hash components when the capture identity is formed.
- Compute the current components once at the currentness boundary.
- Use those same components for the decision and the trace.
- Preserve the existing identity expression and short-circuit semantics.
- Report the request mismatch separately when no current snapshot was taken.

The diagnostic should tell us what the actual comparison decided, not merely what a later comparison of the retained objects suggests.

**Do not change what constitutes a stale recovery capture.**

### 2.3 RST-F02 — Field-path attribution is best-effort, not exhaustive

**Severity: Diagnostic correctness and robustness.**

The field walker currently hashes subtrees through:

`hash({ v: x })`

This wrapper does not inherit the original snapshot's `SWAPS` context.

Consequently, subtree comparisons do not necessarily have the same object-substitution semantics as the authoritative whole-save identity.

There is a second limitation: the save serializer and hash function explicitly support `Map` and `Set`, but the diagnostic walker treats them as ordinary objects.

A changed Map or Set may have no enumerable own keys, causing a real subtree difference to produce no useful path.

Array-length differences, shared-reference differences and some structural differences can similarly escape precise child-path attribution.

Requested bounded correction:

- Treat Maps and Sets as atomic diagnostic leaves, like typed arrays.
- If a subtree hash differs but its child walk produces no paths, retain the parent path as an unresolved difference.
- Explicitly distinguish authoritative hash-component differences from best-effort field localization.
- Include a truncation or unresolved indicator where appropriate.
- Avoid describing the path list as an exhaustive explanation.

No generalized object-diff engine is requested.

### 2.4 RST-F03 — Diagnostic work bound

**Severity: Minor operational robustness.**

The eight-record retention limit, 24-path cap and three-level traversal depth appropriately bound stored output.

They do not, by themselves, bound execution cost.

Hashing a large subtree can traverse extensive planetary state, including typed arrays and shared object graphs. Repeated subtree hashing may therefore be expensive even when the final path list is short.

The failed import path is not a hot rendering loop, so this is not presently an established performance regression.

Nevertheless:

- Record diagnostic traversal duration.
- Limit additional localization work where practicable.
- Report when localization is truncated or abandoned.
- Always retain the basic phase, request and authoritative hash-component information.

A hard time guarantee is not required if an individual existing hash operation cannot be interrupted. The requirement is to avoid introducing an unnecessarily expensive secondary investigation into an already failing recovery operation.

Do not start a separate performance project for this.

### 2.5 RST-F04 — Capture the actual failure in the tier log

**Severity: Minor evidence-path defect.**

The recovery suite currently appends the diagnostic trace when:

`good !== preHash`

But the setup assertion can also fail because:

- The outcome is not `imported`.
- The world was not replaced.

A pre-existing recovery record matching `preHash` could theoretically suppress trace printing even when the attempted import itself was refused.

Use the actual failed setup predicate to decide whether to append the diagnostic.

Additionally, the current 1,500-character truncation can cut off useful information from the newest records. Prefer a complete recent trace record, with an explicit truncation indicator if necessary.

The purpose of this instrumentation is to preserve evidence from an intermittent event that we may not readily reproduce.

The reporting path must not discard that evidence under the same circumstances in which we need it most.

### 2.6 Diagnostic probe qualification

The existing three cases are useful and should be preserved:

| Probe                           | Expected result                                                    |
| ------------------------------- | ------------------------------------------------------------------ |
| No change                       | Successful import; no stale record                                 |
| Settings-only change            | Stale refusal; world identity unchanged; settings identity changed |
| Authoritative world advancement | Stale refusal; world identity changed; calendar advanced           |

Reported results are consistent with these expectations.

Add one focused case for request supersession or cancellation at an asynchronous recovery boundary.

It should establish:

- `sameRequest: false`.
- No fabricated world or settings comparison when the short-circuit prevents a current snapshot.
- No stale request replacing the active world.
- No change in existing cancellation behaviour.

Also exercise one changed Map or Set, or an equivalent unresolved structural-difference case, to demonstrate that localization does not silently discard a known differing subtree.

The probe can remain an evidence tool rather than becoming an additional permanent page-tier suite.

### 2.7 RECOVERY-STALE-001 disposition

**Approved in concept and decision-preservation design.**

Request one bounded diagnostic successor addressing RST-F01 through RST-F04, with the focused controls above.

After that:

- Run the existing recovery suite at both widths.
- Run the diagnostic probe.
- Confirm load-order compatibility.
- Include the diagnostics in subsequent full tiers.

Do not deliberately destabilize the scheduler merely to manufacture a natural recurrence.

Do not loosen the recovery identity.

Do not classify the intermittent rejection as a production defect until the captured evidence establishes whether it is:

1. A legitimate rejection.
2. An overbroad identity comparison.
3. An incorrect rejection.
4. A harness-induced state change.

The next natural occurrence should inform that classification.

The absence of another occurrence is not a reason to stop the remainder of the project.

---

## 3. Seam and L-09 registration

**Commit:** `0176d909c30fbe4efcf928bcd54156a0eb8aace3`

I source-confirmed the addition of:

- `s1_seam`
- `v_l09`

to the full page tier.

The change is confined to `tests/run.js`.

**Registration approved.**

Both are registered at the standard phone-tier dimensions. This is consistent with the stated registration policy, but it must not be represented as permanent dual-width registration.

The earlier manually executed desktop evidence remains separate.

Freebuff's 52/55 result on a branch predating the relevant main test copies is not a complete qualification of the intended integration inventory.

The Director's proposed integration preview on current main is the correct next step.

Preserve all three previously independent registration groups when integrating:

- Existing main inventory.
- Seam/L-09 additions.
- SSA qualification additions.

A conflict resolution in `tests/run.js` must not silently drop any of these entries.

---

## 4. Watch items

### 4.1 `v_stepclock` under load

The reported 6/10 result deserves comparison against the corrected SSA scheduler.

The old scheduler is a plausible contributor, but attribution is not established merely because SSA changes the relevant path.

Required disposition:

- Repeat under the corrected integration pin.
- Preserve the old result.
- If the failure disappears, record the observed before/after relationship.
- If it persists, isolate the failing assertions and distinguish timing sensitivity from an authoritative simulation failure.

Do not weaken timing assertions simply to obtain a passing integration tier.

### 4.2 `v_shape` desktop frame budget

The Freebuff-host-only failure is appropriately retained as a watch item.

Compare qualified host conditions and equivalent workloads before attributing it to the integrated production changes.

Distinguish:

- Rendering correctness.
- Frame-time budget.
- Host variability.
- Repeatable production regression.

A single environment-specific failure does not justify indiscriminate renderer optimization.

Equally, a successful run on a different host does not automatically invalidate the failure.

### 4.3 KNOCKOUTS-001

Retain the previously named model-tier exception as an independent investigation.

Do not allow it to become an implicit acceptance of failing causal probes, and do not couple its resolution to SSA unless new evidence establishes a relationship.

---

## 5. Current acceptance ledger

| Item                                    | Disposition                   |
| --------------------------------------- | ----------------------------- |
| SSA production correction               | APPROVED                      |
| Production continuity through `8d2bc0a` | INDEPENDENTLY VERIFIED        |
| SSA-F01–F06                             | CLOSED                        |
| ST-H01                                  | CLOSED                        |
| SSA-Q01                                 | CLOSED                        |
| SSA-Q02                                 | CLOSED                        |
| SSA-Q03                                 | CLOSED                        |
| ST-14 evidence wording                  | CLOSED                        |
| Historical negative control             | ACCEPTED                      |
| SSA permanent registration              | APPROVED                      |
| Fixture manifest collision              | CLOSED                        |
| SSA-Q04                                 | OPEN — final integration only |
| RECOVERY-STALE decision preservation    | APPROVED                      |
| RST-F01–F04                             | Bounded diagnostic correction |
| Seam/L-09 registration                  | APPROVED                      |
| Final SSA integration authorization     | CONDITIONAL                   |
| Unrelated production redesign           | NOT REQUESTED                 |

---

## 6. Project direction and resource allocation

We should now distinguish between work that genuinely blocks the next milestone and work that merely deserves continuing observation.

SSA has reached the final integration gate. It no longer warrants another development cycle unless the qualified integration execution reveals a new failure.

RECOVERY-STALE-001 is an observational tool for an intermittent event. Its purpose is to improve future attribution, not to place the entire trajectory on hold until the event recurs.

Seam and L-09 registration are regression-prevention measures. They should become ordinary infrastructure rather than permanent standalone workstreams.

My recommended allocation:

**Director:** Finish SSA integration qualification, reconcile the tier inventory, preserve evidence and authorize the next established trajectory slice when its own gates are satisfied.

**Freebuff:** Continue the authorized implementation trajectory and address explicitly assigned findings. Avoid speculative scheduler or rendering changes based only on current watch items.

**Auditor:** Review the final integration pin, verify the bounded recovery diagnostic successor, and return attention to the next milestone's architecture and acceptance contracts.

The goal is to close foundational defects decisively and recover development momentum.

---

## 7. Final authorization

**I approve the SSA closure corrections at `8d2bc0a`.**

**I approve seam and L-09 registration at `0176d90`.**

**I approve proceeding with the SSA integration preview and its final qualification.**

**I approve the RECOVERY-STALE-001 design subject to one bounded diagnostic correction.**

No further SSA implementation work is requested.

Final SSA merge clearance remains contingent on SSA-Q04.

### Evidence limitations

This audit independently inspected the submitted commit diffs, relevant save implementation and repository comparison. The browser execution results are Director-reported; I have not independently executed the Windows or browser tiers during this review.

RST-F01 through RST-F04 are source-derived diagnostic limitations, not demonstrated failures of the existing recovery safety decision.

— GPT-6.2 | AUD-D227

## **My assessment for you, Brendan**

We're reaching a genuine closure point on the scheduler rather than another cycle of production corrections.

SSA production implementation

SSA qualification corrections

Regression suite registration

Final integration qualification

Pending

Recovery diagnostic refinement

Separate track

I would not let the intermittent recovery issue become another indefinite obstacle to the game's development. We should improve our ability to investigate it, retain the safety mechanism, and continue toward the player-facing milestones.

**The foundation exists to support the game. Building the foundation must not become the game itself.**