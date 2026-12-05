# **DIR-D177 — EXPERIMENT-001 design audit**

**Specification:** [`fecd41e`](https://github.com/JexBrobeck/spore2-snapshot/blob/fecd41e/AI-COLLABORATION/director/CLAUDE-001/SPEC-EXPERIMENT-001.md?utm_source=chatgpt.com)\
**Candidate:** B of PHONE-LAYOUT-003

Architecture supported — specification amendment required before freeze

The subject-first experiment design is consistent with the Owner-approved direction. I support replacing armed brushes with a deliberate question, preview and single Apply, and making the Journal the place where the player learns what happened afterward.

However, independent inspection of the existing effect functions reveals several details that must be resolved before Codex implements the transaction module.

The most important are genuine atomicity, the scope of legacy equivalence, and the lifecycle of experiment records.

## **1. Answers to the Director's four questions**

| Question                              | Ruling                                                                             |
| ------------------------------------- | ---------------------------------------------------------------------------------- |
| Q1 — Composing clock hold             | **Accept**, with explicit hold ownership and lifecycle                             |
| Q2 — Exact legacy equivalence         | **Accept**, after defining the comparison projection and complete effect sequence  |
| Q3 — Follow-ups and no second history | **Accept**, with one canonical record and explicit retention                       |
| Q4 — Direct-effect wording            | **Amend.** Immediate and inside the footprint is not sufficient evidence by itself |

None requires changing the fundamental product design.

## **2. Q1 — The composing hold**

### **EX-F01 · P2 — Hold ownership and release**

**I prefer the composing hold over leaving the clock running.**

It gives the player time to consider a deliberate intervention without making the preview obsolete while they read it. That is particularly valuable on a phone and at accelerated geological paces.

However, the existing save hold is not a universal authority lock.

At `bad45ff`:

- [`saves.js:374–376`](https://github.com/JexBrobeck/spore2-snapshot/blob/bad45ff/saves.js?utm_source=chatgpt.com#L374-L376) implements a counted save hold.
- [`loop.js:36–53`](https://github.com/JexBrobeck/spore2-snapshot/blob/bad45ff/loop.js?utm_source=chatgpt.com#L36-L53) still contains separate close-up, Cells, battle and automatic geological-pacing paths.
- `goals.js:112` has an independent timer that can ultimately award energy.

Simply incrementing `__saveHold` would therefore not establish that all relevant authority is suspended.

### **Required amendment**

Use a separately owned composing-hold token participating in a common scheduler suspension policy. Preserve the distinction between the player's requested Play/Pause state and effective clock suspension.

### **Composing lifecycle**

Existing save holds and the player's requested pause state remain independent.

Define what happens when composing is interrupted by tray replacement, Escape, world replacement, save import, planet switching, foreground loss or an Apply exception.

Failed validation should retain the composer and its hold, allowing correction or cancellation.

Also require:

- No automatic pace changes, autonomous Roamer activity, local-stage commits or goal rewards during the composing purity window.
- No accumulated clock debt or burst of catch-up work after release.
- No silently completed pending annual job merely because the composer opened.
- Explicitly prevent other authoritative controls from changing the staged world while composing, or invalidate the request when they do.

E-12 needs tests for previously running and previously paused worlds, nested save/composing holds, and every release path.

The hold is acceptable as the **new scheduling-policy surface**. It should not be described as the only new authoritative state: the experiment record and its follow-up machinery also add authoritative bookkeeping.

## **3. Q2 — Exact legacy equivalence**

### **EX-F02 · P2 — E-03 currently demands an impossible equality**

E-03 is the correct principal test, but the literal comparison in §4 cannot pass honestly.

A successful experiment necessarily adds:

- `P.exp`.
- An experiment ledger record.
- An experiment identity and pending follow-up marks.

The corresponding legacy action creates none of these.

Consequently:

\\[ H(\text{experiment state})\ne H(\text{legacy state}) \\]

even if their physical and biological effects are identical.

### **Corrected E-03 contract**

Define an explicit **legacy-effect projection** that excludes only the newly authorized experiment bookkeeping.

Require exact equality of the remaining state, energy and RNG:

\\[ \pi(S\_{\mathrm{experiment}})=S\_{\mathrm{legacy}} \\]

Separately verify the experiment-specific additions through E-04, E-07, E-08 and E-11.

This projection must not remove existing effect-generated ledger entries, events, lineage changes, derived climate fields or other authoritative consequences. Account explicitly for any new ledger identity allocation or retention effects.

Compare canonical state with a structural difference report, not just a final fingerprint.

### **EX-F03 · P2 — The complete legacy sequence includes more than the effect function**

I checked [`powers.js:87–105`](https://github.com/JexBrobeck/spore2-snapshot/blob/bad45ff/powers.js?utm_source=chatgpt.com#L87-L105).

Several mappings in §2 omit relevant legacy behavior.

| Experiment       | Additional behavior to preserve                                                    |
| ---------------- | ---------------------------------------------------------------------------------- |
| Raise/lower land | `classify()` after each legacy action                                              |
| Move land        | Source terraform and classification, then destination terraform and classification |
| Earthquake       | Classification after the quake                                                     |
| Impact           | Classification after impact                                                        |
| Place artifact   | Effective `maxArtifacts` derived from unlocked slot capacity                       |
| Omen/dream       | Successful-result semantics and conditional spending                               |
| Designer         | Kingdom-specific validation, parent identity and successful-result spending        |

In particular, the move-land comparison must be against:

```
P.terraform(source, -0.15);
P.classify();

P.terraform(destination, 0.15);
P.classify();
```

—not merely the two terraform calls.

The legacy sequence should be exercised through the real legacy action path on a matched fixture. Comparing two invocations of the new effect adapter would introduce a common-mode test weakness.

### **Footprint semantics need clarification**

[`sim.js:4573–4590`](https://github.com/JexBrobeck/spore2-snapshot/blob/bad45ff/sim.js?utm_source=chatgpt.com#L4573-L4590) shows that `terraform(k, amt)` already applies a weighted modification across an 11×11 neighborhood.

Therefore, seven footprint cells do not mean only seven physical cells change.

### **Selected centers versus actual influence**

Conceptual illustration. The exact cell pattern and influence overlay must come from the existing effect definitions.

Freeze the S/M/L patterns, deterministic center ordering, seam wrapping, polar clipping, duplicate-cell handling and route endpoint semantics.

The specification currently says move land uses a from-area and to-area, without defining whether each area contains one center or multiple paired centers. Start with one source and one destination unless multi-center movement is explicitly authorized.

Earthquake and impact are also not literally point-sized effects. Their previews should disclose surrounding influence and uncertainty without executing the effect or consuming RNG.

Batching existing actions is an authorized interface improvement. It is not proof that a seven-center experiment has the same aggregate magnitude as a single old brush tap.

## **4. Atomic Apply requires stronger guarantees**

### **EX-F04 · P2 — A synchronous turn is not a transaction**

This is the principal implementation blocker.

Calling `spend()` followed by several effects inside one synchronous JavaScript turn prevents another ordinary frame from interleaving. It does **not** ensure atomicity if an effect fails or throws after an earlier mutation.

The existing effect functions contain meaningful failure cases.

| Source-confirmed case                                | Required behavior                           |
| ---------------------------------------------------- | ------------------------------------------- |
| Omen rejected because the people cannot interpret it | No charge or mutation                       |
| Dream rejected because no leader exists              | No charge or mutation                       |
| Designer rejected by body/habitat validation         | No charge, RNG consumption or ID allocation |
| Plant move with invalid destination                  | Source plants remain untouched              |
| Artifact placement rejected                          | No partial slot-state or energy change      |

Two cases deserve special attention.

**Plant movement:** `grabPlants()` mutates the source cover before returning its list. It can reduce very small cover values even when no lineage qualifies for the returned list.

**Animal design:** `designAnimalAt()` constructs an animal before rejecting the wrong land/water habitat. Its failure path decrements `_spId`, which is not proof that all other state or randomness has been restored.

The new transaction must reject these conditions before calling a mutating effect.

### **Required transaction contract**

**Validate**

Canonical request, world identity, ownership, target, parameters, unlocks, affordability and effect-specific preconditions.

**Prepare**

Resolve exact cells and inputs; capture starting measurements and establish a recoverable commit boundary.

**Commit**

Execute all effects and payment once; publish the record only when the transaction succeeds.

**Record and release**

Persist the identity, outcome and follow-up marks; release the composing hold.

Codex should propose a bounded rollback or staged-commit strategy that also preserves live Planet/Roamer alias relationships.

Do not use wholesale world replacement as an unexamined rollback mechanism.

Require planted failures after the first route effect, after payment and before record publication. Every failed transaction must leave the original authoritative graph, energy, RNG and experiment identity state intact.

Also distinguish a failed action from a valid action with an unsuccessful biological or cultural outcome. For example, a leader forgetting a dream is a legitimate paid result under the existing rules, not grounds for rerolling it.

### **EX-F05 · P2 — Exactly-once identity and authority ownership**

The proposed `Experiments.apply(P, request)` signature does not by itself provide access to system-owned energy, creative mode, unlocks or planet ownership. Those are managed outside the Planet object in `powers.js`.

Define an explicit authority context or transaction host for both browser and model tests.

The request must be bound to the intended world and planet generation. A cell or town ID alone is insufficient after a world replacement.

Freeze these identity rules:

| Situation                            | Required outcome                         |
| ------------------------------------ | ---------------------------------------- |
| Same committed ID, same request      | Return previous receipt; no effect       |
| Same committed ID, different request | Reject identity conflict                 |
| Re-rendered preview                  | Retain the same ID                       |
| Edited request before Apply          | New revision or new uncommitted identity |
| Failed validation                    | No committed ID consumed                 |
| Replay after save/reload             | No duplicate effect                      |
| Replay against replaced world        | Reject stale world identity              |

ID generation when preview opens must not write to `P.exp` or consume simulation RNG.

Add the same-ID/different-payload, stale-world and interrupted-record-publication controls to E-04.

## **5. Q3 — Follow-ups and the single history**

### **EX-F06 · P2 — One canonical record, explicit retention**

I accept follow-ups as observations appended to an experiment's original record. That is a sound interpretation of the Owner's instruction against a second history.

There is a concrete storage problem, however.

[`ledger.js:18–61`](https://github.com/JexBrobeck/spore2-snapshot/blob/bad45ff/ledger.js?utm_source=chatgpt.com#L18-L61) currently:

- Retains ordinary entries for 200 years.
- Caps all entries at 3,000.
- Trims old entries, including major entries when necessary.
- Copies only recognized entry fields rather than arbitrary request and follow-up properties.

The specification also says that `P.exp.list` holds experiment records. It does not clearly establish whether that list or the ledger entry owns `checks[]`.

**Do not maintain two independently mutable copies.**

My preferred design is:

- `P.exp` owns one canonical experiment record per successful Apply.
- The ordinary ledger contains one linked `experiment` entry identifying that record.
- Journal and Why? resolve that identity and render the same record.
- Follow-ups update only the canonical record.
- Ledger retention cannot silently erase pending follow-ups or exactly-once receipts.

This is one history with a typed experiment payload, not a second chronological event stream. A ledger-owned alternative is acceptable if it guarantees equivalent retention and identity behavior.

Also specify record retention and bounded storage. An experiment's completed narrative may eventually be archived, but pruning must not permit an old committed ID to execute again.

Test ledger pressure beyond 3,000 entries, a pending experiment crossing the retention boundary, reload and replay after archival, and operation under `Ledger.OFF.all`. Diagnostic switches must not accidentally enable unrecorded interventions.

## **6. Follow-up timing needs a precise authoritative boundary**

### **EX-F07 · P2 — History years and geological years are not interchangeable**

The +5/+20/+50 schedule is suitable for the initial release.

The existing simulation has multiple time representations:

- `year` advances according to `yearStep()`.
- `geoYears` tracks geological elapsed time.
- `step_` is the physical step counter.
- `stepIndex()` depends on the current pace and is not a stable transaction identifier.

At `sim.js:3617–3619`, geological paces above the history range advance `year` by one rather than by the full geological interval.

The specification must select one clearly defined experiment time coordinate and label the follow-ups accordingly. My preference is **the authoritative history-year clock** for these short-term observations, with geological elapsed time shown separately.

If the Director intends +5/+20/+50 actual elapsed geological years instead, that is a different policy requiring an explicit definition.

At any chosen time boundary, measurements must occur after the designated authoritative annual phase completes—not merely when the calendar increments while sliced annual work is still outstanding.

### **Follow-up crossing illustration**

Relative history years from Apply; illustrative completed annual boundaries

1-year pace10-year pace30-year pace

Requested marks

5 · 20 · 50

First available samples

30 · 30 · 60

When one completed boundary crosses several marks, each mark can receive one observation, but their actual sample time must be disclosed.

Do not pretend that a measurement taken at year 30 was observed at years 5 and 20. If marks share the same sample, say so explicitly.

The record should contain requested mark, actual observed time, stable completed-step identity, measured values and availability status.

E-08 and E-11 must cover overshot marks, pace changes, mid-job saves, multiple simultaneous experiments, vanished subjects and exactly-once follow-up collection.

Follow-ups are read-only **with respect to the simulated world**. Appending their observations is an authorized bookkeeping mutation, so the purity oracle must distinguish those two categories.

## **7. Q4 — Causal honesty**

### **EX-F08 · P2 — Tighten the direct-effect wording rule**

I would not use footprint membership and immediacy alone as sufficient proof of causation.

Instead, distinguish three evidence levels.

| Evidence                                                                                    | Permitted wording                                                                        |
| ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| A field demonstrably changed by the committed action, measured immediately before and after | “Direct effect”                                                                          |
| Later measured change, without demonstrated causal isolation                                | “Since your experiment…” / “Consistent with your experiment; other causes not ruled out” |
| Missing measurement, vanished subject, conflicting events or insufficient retained history  | “Unknown” or “Cause uncertain”                                                           |

An immediate effect may extend outside the selected centers. Terraforming, impact and earthquake all illustrate this.

Conversely, a later change entirely inside the footprint can have unrelated causes.

Require an immediate **after** measurement in addition to the proposed `start` measurement. That establishes the actually observed intervention effect before time resumes.

For Signal, measure the real recipient outcome: whether an omen was received, a dream was retained or forgotten, and whether the leader already held the proposed goal. Do not infer that a subsequent trade agreement or war was caused by the signal.

An overlapping-event detector is useful supporting evidence, but absence of an overlapping recorded event is not proof of absence of other causes. The ledger is bounded and does not record every ecological influence.

**Every ordinary +5/+20/+50 follow-up should use observational wording.** Direct-effect language belongs to the verified immediate Apply receipt, unless a later causal claim has independently established provenance.

## **8. Removal of direct extinction and remaining legacy paths**

### **EX-F09 · P2 — The current E-10 is narrower than the approved requirement**

I confirm that removing the direct Kill species action requires more than deleting its visible button.

The existing player-facing wiring includes the `index.html` tool, power-tree node, `powers.js` dispatch, frame tool descriptions and autosave confirmation handling.

But I also found these existing actions:

| Surface                      | Existing effect                  |
| ---------------------------- | -------------------------------- |
| Wipe out all life            | `wipePlants()`                   |
| First cells only             | `primordial()`                   |
| Barren/new-world controls    | World replacement                |
| Designer at lineage capacity | Can displace an existing lineage |

The Owner-approved wording says **no direct extinction anywhere the player can reach**. E-10 currently tests only reachability of `killLineageAt()`.

My recommended interpretation is:

- Remove both targeted extinction and in-place deliberate bulk extinction.
- Distinguish explicit whole-world replacement from intervention within a continuing world.
- Preserve incidental ecological extinction and existing designer-cap displacement, but disclose those consequences rather than presenting them as deliberate extinction controls.

The Director should obtain explicit Owner confirmation if whole-world reset or primordial reconstruction is intended as an exception.

Also reconcile the power tree: removing Kill species removes a purchase node. Do not silently refund energy, alter the costs of other powers or invalidate old saves containing the retired unlock.

### **EX-F10 · P2 — Inventory all effects and alternate entry points**

The §2 table is coherent for the proposed questions but is not yet a complete legacy authority inventory.

For example:

- `index.html:314–315` contains Raise/Lower water controls.
- `mapui.js:34` removes the selected artifact directly by identity and array position, rather than using `removeArtifactNear(k)`.
- The existing designer is reachable from multiple entry points.
- Close-up intervention, Cells Release and other deliberate player actions remain separate authority surfaces.

Candidate B does not need to absorb every existing player action into Experiments. It does need to say which actions are migrated, retained separately, retired or explicitly deferred.

In particular, removing an artifact by proximity is not necessarily equivalent to removing the artifact the player selected. Preserve the intended identity where the existing interaction targets a specific artifact.

E-05 must include unclaimed worlds, invalid parameter values, stale designer parents, absent plant sources, inappropriate habitats, missing leaders and stale artifact targets.

Keep E-14's lock requirements, but distinguish power-unlock purchase prices from per-Apply prices. For example, raising land is free to use after the relevant unlock; it is not an unconditionally available free action.

## **9. Acceptance corrections**

The existing E-01–E-14 structure is worth retaining. I recommend strengthening the individual assertions rather than expanding it into another large acceptance system.

| Check       | Required discriminator                                                                |
| ----------- | ------------------------------------------------------------------------------------- |
| E-01 / E-02 | Exact authority identity; pure route staging; no lazy record creation                 |
| E-03        | Actual legacy action sequence and explicit bookkeeping projection                     |
| E-04        | Persistent receipt, identity conflict, stale-world replay                             |
| E-05 / E-06 | Effect-specific prevalidation and injected mid-commit failures                        |
| E-07        | One experiment identity and one linked ledger event; preserve ordinary effect records |
| E-08        | Completed-phase measurements, crossing times, unavailable subjects                    |
| E-09        | Immediate measured effect versus later observational language                         |
| E-10        | Complete player-facing extinction inventory, including alternate actions              |
| E-11        | Pending follow-ups, retained receipts, old-build compatibility at a named pin         |
| E-12        | Hold composition, all exit paths and no catch-up debt                                 |
| E-13        | Universal gesture safety without legacy armed-mode exceptions                         |
| E-14        | Real capability, ownership, unlock, affordability and slot enforcement                |

For E-11, older builds opening a save containing `P.exp` must not automatically be described as preserving its future behavior. An older build may retain unknown fields while failing to collect pending follow-ups.

Test and document opening, resaving, returning to the new build and any interval during which observations were unavailable.

## **10. Final finding register**

| Finding | Severity | Required disposition                              |
| ------- | -------- | ------------------------------------------------- |
| EX-F01  | P2       | Composing hold lifecycle and authority isolation  |
| EX-F02  | P2       | Explicit legacy-equivalence projection            |
| EX-F03  | P2       | Complete effect sequence and footprint contract   |
| EX-F04  | P2       | Atomic failure handling                           |
| EX-F05  | P2       | World-bound identity and system authority context |
| EX-F06  | P2       | Canonical record ownership and retention          |
| EX-F07  | P2       | Follow-up timebase and completed-phase boundary   |
| EX-F08  | P2       | Direct-effect wording and immediate measurements  |
| EX-F09  | P2       | Complete extinction-removal scope                 |
| EX-F10  | P2       | Legacy action and alternate-entry inventory       |

These findings are compatible with the existing product direction. None requires introducing new physical effects or revising frozen costs.

## **11. Director disposition**

**Subject-first experiment architecture**

Reshape · Introduce · Signal

Supported

**SPEC-EXPERIMENT-001**

One specification amendment addressing EX-F01–F10

Return

**EXPERIMENT-CORE-001**

Codex implementation

Unauthorized

**EXPERIMENT-UI-001**

Freebuff implementation; follows accepted core and shell

Unauthorized

The product sentence, *a planet that remembers why*, is a useful distinction for Spore2. The value of this feature will not come simply from making interventions more convenient. It will come from the planet remembering what the player actually did, measuring what happened afterward, and refusing to invent certainty where the simulation has not established it.

That is the architecture I recommend freezing once the transaction, persistence and causal contracts are corrected.

### **Audit queue**

EXEC-PARITY `1a973c5` / `ac03c3b` was reviewed first in the preceding audit, with Stage A preparation approved. EXPERIMENT-001 is now reviewed. I checked for the LAYOUT-SHELL r3 branch; it was not yet available.

**Audit limitations:** independent specification and legacy-source inspection performed against `bad45ff`. Candidate A's eventual merged implementation will require a fresh authority-entry inventory. The transaction strategy, canonical record ownership and history-year timebase are proposed auditor decisions requiring Director adoption. No runtime tests, implementation or repository modifications were performed.