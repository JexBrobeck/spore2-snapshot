# **DIR-D181 — Three-package independent audit**

Reviewed against the Director's package at `e0b58d2`.

| Deliverable                     | Disposition                                                                   |
| ------------------------------- | ----------------------------------------------------------------------------- |
| SPEC-EXPERIMENT-001 Amendment A | **RETURN — narrow inventory correction**                                      |
| EXEC-PARITY Stage A             | **Approve with notes**                                                        |
| SETTLE Stage D                  | **Approve with notes as a diagnostic experiment; production activation held** |

## **1. SPEC-EXPERIMENT-001 freeze review**

Return — appendix corrections required

The architecture of Amendment A is accepted. A-1 through A-9 substantially resolve EX-F01–F09, and the Director's disposition of the remaining player actions is coherent.

The remaining blocker is that the legacy-action inventory contains several source contradictions and omitted authority surfaces. Because that inventory will become the basis of E-10's static and runtime coverage, I cannot freeze it as complete in its current form.

### **Amendment A closure**

| Requirement                      | Assessment                                                |
| -------------------------------- | --------------------------------------------------------- |
| Composing hold                   | Accepted                                                  |
| Legacy-effect projection         | Accepted                                                  |
| Single-centre effects            | Accepted                                                  |
| Atomic transaction               | Accepted design; undo implementation still requires audit |
| World-bound request identity     | Accepted                                                  |
| Canonical `P.exp` record         | Accepted design                                           |
| History-year follow-ups          | Accepted                                                  |
| Three causal evidence levels     | Accepted                                                  |
| Owner's extinction ruling        | Accepted                                                  |
| Complete legacy-action inventory | Correction required                                       |

### **Director rulings**

I approve all four requested dispositions.

| Action                  | Binding disposition                       |
| ----------------------- | ----------------------------------------- |
| B2/B3 — Water level     | Reshape; planet-wide, unchanged magnitude |
| B4 — Earth-like plants  | New-world choice only                     |
| A14 — Proximity removal | Retired; retain identity-targeted removal |
| C10 — Inspire homes     | Retained separately                       |

No further Owner decision is required on these four actions.

### **EX-G01 — Single-use destructive guard: confirmed**

The Director's source correction is accurate.

At [`frontdoor.js:185–196`](https://github.com/JexBrobeck/spore2-snapshot/blob/bad45ff/frontdoor.js?utm_source=chatgpt.com#L185-L196), the confirmation callback executes:

```
b.dataset.danger = 'asked';
try {
  b.click();
} finally {
  setTimeout(() => {
    delete b.dataset.danger;
  }, 0);
}
```

The document capture listener bypasses buttons marked `asked`. After confirmation, the attribute is deleted entirely.

### **Existing destructive confirmation defect**

**First tap**

Confirmation opens

**Confirm**

Action executes

Guard attribute deleted

**Next tap executes without confirmation**

On the same surviving static button

**This is a real source-confirmed destructive-action safety defect.** I classify it P2.

The proposed persistent guard correction is accepted. I recommend repairing it independently of Candidate B rather than leaving it until the Experiment implementation, because New planet and New solar system are currently reachable actions.

Test both controls through this sequence:

1. Open confirmation and Cancel; verify no world replacement.
2. Confirm once; verify exactly one replacement.
3. Wait for asynchronous completion.
4. Activate the same surviving button again; require another confirmation.
5. Cancel again; verify that the newly created world remains intact.

The repeated-confirmation case should also be included in the LAYOUT-SHELL S-09 regression coverage.

### **EX-G02 — Ledger truth: accepted with a corrected oracle**

The retirement of First cells only and Wipe out all life resolves their direct bulk-removal paths.

New barren world may still call `wipePlants()` internally as part of constructing a replacement world. E-10 must distinguish that authorized initialization path from a prohibited invocation against a continuing world.

The proposed assertion that no extinction-ledger entry refers to a replaced lineage "as living" is too narrow.

Require the replacement world's lineage registry, current ledger, death archive, experiment records, pending observations and Roamer bindings to belong to the correct world generation. Old identifiers must not silently resolve against unrelated new lineages.

### **EX-G03 — Designer displacement: confirmed**

I independently confirmed the plant displacement path at `sim.js:4857–4866`, and corresponding animal and fungal designer paths.

The plant implementation excludes the selected parent when choosing the lowest-share displacement candidate. Animal displacement additionally considers habitat balance and excludes certain peoples.

The preview must therefore use the **actual kingdom-specific displacement selection rule**, not a generic lowest-share calculation.

Revalidate that candidate at Apply. If it changes, the player must see the revised consequence before committing.

## **2. A/B/C/D inventory completeness**

AbacusAI Bot's inventory provides a useful foundation, but the pinned file contains 39 A–C rows, not the stated 38, plus six D rows. More importantly, several rows need substantive correction.

### **EX-I01 — Incorrect descriptions of existing effects**

| Row                         | Source-confirmed correction                                                                                                      |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| A9 — Move plants            | `grabPlants()` is mutating, not read-only. The first tap reduces source cover across a 3×3 neighborhood.                         |
| A14 — Proximity removal     | The threshold is squared distance 30, approximately 5.48 cells in radius, not 30 cells. Retirement remains correct.              |
| B2/B3 — Water               | The effect sets `ocean` to the current value ±0.02, clamped to 0–1, then classifies. It does not set ocean directly to ±0.02.    |
| B4 — Earth-like plants      | Replaces lineage populations. Classify it as a bulk lineage-removal consequence, consistent with its new-world-only disposition. |
| B7–B9 — Planet replacements | Existing unclaimed-world capture gate includes `#newp`, `#earth` and `#barren`. The inventory's “none” gate is inaccurate.       |
| C10 — Inspire homes         | **Costs 30 energy**, not free. Targets a people's architecture, rather than merely a selected town.                              |
| C1 — Artifact removal       | Resolve the remaining “keep separate / migrate” ambiguity to the Director's binding identity-removal disposition.                |

C10 is particularly important because retaining it under its existing rules must preserve the actual cost.

[`places.js:48`](https://github.com/JexBrobeck/spore2-snapshot/blob/bad45ff/places.js?utm_source=chatgpt.com#L48) calls `spend(30)` before `Buildings.inspire()` and refunds 30 on refusal. Preserve successful-action semantics and separately audit whether the existing creative-mode refusal refund incorrectly increases energy.

A9's erroneous read-only description directly contradicts the already accepted EX-F04 transaction requirement.

### **EX-I02 — Missing authoritative player entry points**

The inventory omits or misclassifies the following surfaces:

| Source            | Missing or misclassified action                                                                                             |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `input.js:14–45`  | Planet parameter sliders calling `planet.set()` — climate, atmosphere, terrain, reproduction, mutation and orbital settings |
| `ui.js:186`       | `Lives.followChild()` — additional followed-life entry point                                                                |
| `places.js:55–66` | Explicit battle replay and completion record                                                                                |
| `frame.js:302`    | Persisted `P.markStrong` setting                                                                                            |
| `goals.js:74–112` | Goal enablement, evaluation and potential energy grants                                                                     |
| `lab.js:82–83`    | Model-switch controls affecting the simulation's future                                                                     |

The planet sliders are the most substantial omission. In particular, the existing Ocean cover slider could remain a direct mutation route even after B2/B3 are migrated to Reshape.

The Director must explicitly decide whether that slider is migrated, retained as a separate world-setting operation or removed from continuing-world actions.

D2 also needs to distinguish purely presentational navigation from switching to a body that has not yet been materialized. D4 must distinguish read-only export from Load/Import, which replaces authoritative state.

**D should become “other authority and non-effect surfaces,” not simply “not world actions.”** That will help enforce the composing hold correctly.

### **EX-I03 — Remaining implementation-contract details**

The following are notes against the otherwise accepted Amendment A:

- The E-03 projection must handle ledger trimming correctly. Adding an experiment entry can evict an existing entry. Removing only the experiment entry afterward does not recover the original ledger.
- The undo boundary must cover record publication itself, including partially written `P.exp`, ledger identities and retention changes.
- Permanent committed IDs require retained request identity and sufficient receipt information to distinguish an identical replay from an ID collision with a different payload.

These can be resolved in Codex's reviewed transaction-design proposal. They do not require another product architecture revision.

### **Freeze ruling**

**Return only the appendix and its associated action-mapping corrections.** A-1 through A-9 need not be rewritten.

AbacusAI Bot should produce a narrow successor inventory with corrected rows, the omitted surfaces, consistent counts and the exact new file digest. The existing revision should remain archived.

The Director can then attach it and resolve the slider disposition. E-10's runtime crawl remains an implementation requirement, not a prerequisite to completing this source-side inventory.

# **3. EXEC-PARITY Stage A —&#x20;**`d95da7f`

Approve with notes

**Reviewed candidate:** [`d95da7f`](https://github.com/JexBrobeck/spore2-snapshot/commit/d95da7fd7c160ade97e98bb24e02b96a52287937?utm_source=chatgpt.com)

I compared the complete candidate tree against `bad45ff`. Exactly three files differ:

- `tests/t_exec_parity_a.js`
- `tests/exec-parity-record.js`
- `tests/evidence/EXEC-PARITY-A.md`

No production changes.

### **Independent comparator review**

The comparator is materially stronger than the ordinary save fingerprint.

It preserves exact floating-point representations, including negative zero, typed-array backing buffers, property presence, sparse holes, data property descriptors and alias topology.

The captured records are detached from the live simulation graph. The built-in discriminator tests explicitly detect:

| Planted difference                        | Source-confirmed oracle            |
| ----------------------------------------- | ---------------------------------- |
| −0 changed to +0                          | Exact numeric bits                 |
| Sparse hole changed to undefined          | Property presence                  |
| Shared reference replaced by another view | Alias topology                     |
| Nested field removed                      | Structural difference              |
| Live state changed after capture          | Detached capture remains unchanged |

The separate execution envelope contains restored job descriptors, effective switches, attempted-call traces and reconstructed phase information.

This satisfies EP-C01 within the scope of direct-core data-state comparison.

### **Qualified Linux results**

Fixture invocations

# **3/3**

Paired checkpoints

# **9/9**

Uninstrumented controls

# **9/9**

Windows/Linux save-hash matches

# **9/9**

I parsed the archived Linux log and independently compared its nine game-save hashes against the Windows report.

| Fixture | At restore         | At 48 steps        | At 480 steps       |
| ------- | ------------------ | ------------------ | ------------------ |
| Realms  | `2dbfffd1679a74a1` | `7da15705576833bc` | `76496b2d8bbba1df` |
| Mature  | `4e9dd1f366a4f4ba` | `89e2d61c333982e6` | `307c6746a9a0e6e2` |
| Living  | `456ba776eb040e76` | `eca4abe3fb7c0fe4` | `0eba78ca69ba8ac5` |

All nine match.

Every recorded state-difference, instrumentation-difference and execution-envelope-difference field is null.

The Linux run identifies the correct commit and qualified runtime.

### **EP-C02 — Pending work preserved**

All three fixtures restored with outstanding annual work:

| Fixture | Restored phase | Half-step outstanding |
| ------- | -------------- | --------------------- |
| Realms  | 14 of 26       | No                    |
| Mature  | 14 of 18       | No                    |
| Living  | 12 of 16       | No                    |

Codex explicitly disables both slicing and split steps without silently flushing these restored jobs.

The existing pending work proceeds through normal direct calls. The harness then uses the synchronous policy for newly scheduled work.

Accepted.

### **Approval notes**

**EP-A-N01 — Cross-platform scope.** The confirmed cross-platform comparison covers the nine game-save hashes. It does not establish equality of every lossless authority-graph digest across Windows and Linux.

**EP-A-N02 — Process isolation.** Independent fixture restoration occurs within the same Node process. The terminal-only controls are useful, but future stronger repeatability qualification should include fresh-process pairs to exclude module-level shared-state effects.

**EP-A-N03 — Physical advancement oracle.** The harness counts successful calls using the return value. Before adapting it to Stage B, explicitly require the physical step counter to advance by the expected amount. Equality between two deterministic runs cannot detect a defect that causes both to skip the same work.

These notes do not block Stage A acceptance.

### **EXEC-PARITY authorization**

| Stage                                | Disposition                       |
| ------------------------------------ | --------------------------------- |
| A — Direct-core repeatability        | **Approved**                      |
| B — Played-world harness preparation | **Recommended for authorization** |
| C — Annual scheduling isolation      | Subsequent qualification          |
| CAL bridge                           | Unqualified                       |
| Scheduler production fixes           | Not authorized                    |

The EP-F01 selection-switch and EP-F02 missing-Roamer hypotheses remain unresolved runtime questions. Stage A establishes the necessary repeatable core baseline; it does not answer them.

# **4. SETTLE Stage D —&#x20;**`99629db`

Approve with notes — bounded diagnostic scope

**Reviewed candidate:** [`99629db`](https://github.com/JexBrobeck/spore2-snapshot/commit/99629db2f856276865122d067fd3e200d3637300?utm_source=chatgpt.com)

The Stage D package fulfills the essential purpose of the authorized integrated experiment: measuring the enabled demographic model in representative saved worlds while retaining baseline and disabled-mode controls.

It does **not** yet establish that the demographic model is sufficiently calibrated for production activation.

## **Source containment**

Compared with accepted A–C candidate `ce61a55`, the Stage D package changes five files:

| File                              | Purpose                                   |
| --------------------------------- | ----------------------------------------- |
| `tests/t_settle_d.js`             | Integrated matrix                         |
| `tests/settle-stage-d-observe.js` | Reconciliation and diagnostic observation |
| `tests/t_settle_d_controls.js`    | Registered controls                       |
| `tests/run.js`                    | Suite registration                        |
| `DIR-D176-STAGE-D.md`             | Evidence report                           |

No production code, frozen parameter, original fixture or A–C result changes.

### **D-1 — Legacy reconciliation**

Accepted.

The harness independently restores each fixture and completes its outstanding legacy annual work with DEMOG disabled before initialization.

It separately records:

- As-loaded town observations.
- Post-job town observations.
- Preserved observed residents.
- Assumed founding-lineage ancestry.
- Initialized U.

The implemented reconciliation is checked against:

\\[ U=\max(0,3160-\sum res) \\]

The original fixture bytes are copied and checked throughout execution. Initialization is not counted as births.

The use of a completed legacy-job boundary is disclosed and applied consistently to all arms. This is acceptable under DIR-D176's experimental preparation policy.

### **D-2 — Integrated matrix and Linux qualification**

I parsed all five published baseline/reverted comparison files.

Completed integrated arms

# **15/15**

Baseline/reverted state matches

# **25/25**

Baseline/reverted RNG matches

# **25/25**

Targeted mechanism checks

# **89/89**

The qualified Linux log records all 15 arms through year 30, matrix exit 0, and all eight selected suites passing.

The earlier Node 22 execution is appropriately preserved and excluded from qualification.

Enabled-arm state diverges from baseline in all five initialization checkpoints, while RNG initially matches. This is consistent with deterministic reconciliation. Subsequent RNG divergence is expected, but the current matrix does not independently attribute every changed draw to a specific authorized path.

## **5. Integrated demographic results**

The enabled trajectories demonstrate that SETTLE's growth and founding mechanisms operate beyond the synthetic territories.

## **Settlement population over 30 years**

Start

Year 30

**Settled**

8.14×

523

4,256

**Mature**

1.34×

5,522

7,417

**Wartorn**

1.46×

7,379

10,744

**Realms**

1.52×

10,225

15,533

**Ancient**

1.34×

7,389

9,915

Published Windows observations, reported reproduced in the qualified Linux run.

| Fixture | Towns, start → end | Headcount multiplier | Town multiplier |
| ------- | ------------------ | -------------------- | --------------- |
| Settled | 3 → 10             | **8.14×**            | **3.33×**       |
| Mature  | 9 → 10             | 1.34×                | 1.11×           |
| Wartorn | 14 → 15            | 1.46×                | 1.07×           |
| Realms  | 18 → 30            | 1.52×                | 1.67×           |
| Ancient | 12 → 13            | 1.34×                | 1.08×           |

### **SD-N01 — Settled is a material calibration outlier**

The settled fixture exceeds both registered individual-world band diagnostics.

### **Year-30 growth multiples**

Relative to the initialized checkpoint; shaded area = diagnostic 0.5×–2× band

Town headcount

Town count

Four of the five fixtures remain within both bands. That is useful diagnostic evidence, but five selected fixtures do not establish the desired population-level prevalence.

Also, an eightfold increase in settled headcount is not necessarily an eightfold increase in total lineage population. Much of the change may come from U moving into settlements.

The next analysis should decompose the settled outlier into initialization, births, deaths, transfers from U and founding-party movement. Do not tune the model based on the headcount ratio alone.

### **SD-N02 — Capacity mismatch persists**

The report records carrying capacities ranging from approximately **670,598 to 172,751,882** for mapped lineages at year 30.

SET-BC-F02 remains a legitimate calibration concern. The experiment confirms that these capacities no longer automatically instantiate equivalent populations, but does not establish that territorial density, local food demand and settled population scale are mutually realistic.

Carry this forward into production calibration review.

### **SD-N03 — Actual mechanism exposure**

| Fixture   | Eligible | Affordable | Refused | Successful |
| --------- | -------- | ---------- | ------- | ---------- |
| Settled   | 13       | 13         | 0       | 7          |
| Mature    | 2        | 2          | 0       | 2          |
| Wartorn   | 56       | 56         | 0       | 2          |
| Realms    | 50       | 50         | 0       | 12         |
| Ancient   | 30       | 9          | 21      | 1          |
| **Total** | **151**  | **130**    | **21**  | **24**     |

This is significantly stronger exposure than the original B–C campaign.

The ancient fixture actually exposes affordability refusals, while the other fixtures demonstrate successful production founding.

The seven recorded refugee transfers are within-lineage transfers. Integrated exposure to foreign guests, mapped/unmapped crossings and demographic retirement remains zero.

The supplemental synthetic controls qualify those mechanisms independently. Stage D does not establish their prevalence or their behavior across a broad population of played worlds.

## **6. Stage D controls**

I inspected the actual eight-check control suite, including the seven registered mutants.

| Registered defect       | Discriminating condition                         |
| ----------------------- | ------------------------------------------------ |
| Unbounded target growth | Legacy growth fabricates population              |
| Missing donor debit     | Exactly 35 excess people                         |
| Insufficient people     | Invalid founding from 69 natives                 |
| Repeated donor budget   | Multiple foundings and excess population         |
| Stale capacity          | Cover loss no longer triggers required mortality |
| Duplicated U on split   | Combined ancestry population increases           |
| Silent load rewrite     | Existing residents are incorrectly reduced       |

Each case contains an actual clean execution and a defective execution with the intended outcome discriminator.

The eighth check exercises verified-zero population loss followed by recovery and reranking.

**All seven registered control mechanisms are accepted.**

## **7. Remaining SETTLE evidence notes**

These are the conditions that prevent this approval from becoming production activation approval.

| ID     | Outstanding issue                                                                                                                         |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| SD-N04 | Windows matrix JSON has not been published for independent hash comparison.                                                               |
| SD-N05 | ST-A26's final exact-pin shared model-tier run is not in the Stage D package.                                                             |
| SD-N06 | Enabled diagnostic observer lacks a matched uninstrumented trajectory comparison.                                                         |
| SD-N07 | Integrated ancestry-budget checks cover observed transactions but do not constitute a new independent full demographic arithmetic oracle. |

SD-N05 is narrow: production source is identical to the already qualified `ce61a55`, and its full model-tier evidence remains valid. However, the Stage D report explicitly requires a separate qualified shared full tier for ST-A26. It should be completed or formally satisfied by an explicit Director source-identity ruling.

SD-N06 matters because the observer wraps authoritative methods and computes diagnostic flows around them. I found no intentional production-state modification in its clean observation path, but a matched uninstrumented enabled arm would establish that the instrumentation itself does not alter the resulting trajectory.

For the pending Windows evidence, compare all fixtures, all arms and all five checkpoints where available, rather than only the final population figures.

# **8. Consolidated Director disposition**

**EXPERIMENT-001 specification**

Architecture accepted; narrow EX-I01/I02 appendix correction

Return

**EX-G01 destructive guard**

Confirmed existing safety defect; recommend separate correction

Open

**EXEC-PARITY Stage A**

Qualified direct-core repeatability

Approved

**SETTLE Stage D**

Integrated diagnostic execution and controls accepted

Approved with notes

**SETTLE production activation**

Calibration decision and remaining evidence required

Held

### **Recommended next assignments**

| Agent        | Assignment                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------ |
| AbacusAI Bot | Correct the inventory and reconcile all A/B/C/D rows against actual authority paths.       |
| Freebuff     | Continue LAYOUT-SHELL r3; incorporate persistent destructive-confirmation coverage.        |
| Codex        | Prepare EXEC-PARITY Stage B; publish Stage D Windows matrix and instrumentation control.   |
| Director     | Resolve planet-slider disposition and review SETTLE's settled-fixture calibration outlier. |
| Auditor      | Review the corrected appendix, LAYOUT-SHELL r3 and subsequent execution evidence.          |

**Do not change SETTLE's frozen parameters yet.** Its conservation architecture has earned acceptance, and the integrated experiment provides useful calibration evidence. The outlier and remaining uncertainty now need interpretation, not an immediate adjustment intended to produce greener results.

**Audit limitations:** I independently inspected the pinned specifications, action inventory, production source, candidate Git trees, comparator, Stage D harnesses, published textual Linux logs and all five comparison JSON files. I did not independently run the browser or simulations, decompress and verify the archived full authority graphs or Stage D archive, or compare unavailable Windows matrix files. The Linux demographic figures are Director-reported reproductions of Codex's table. No repository files were modified.