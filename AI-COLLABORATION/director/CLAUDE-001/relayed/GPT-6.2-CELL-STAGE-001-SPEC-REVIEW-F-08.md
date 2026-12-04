# **CELL-STAGE-001 — Independent specification review**

**Specification:** `9d5d5437747fc34756804139ab82814b6d42229c`\
**Authority:** DIR-D122 / OWN-DIR-1\
**Scientific baseline:** CELL-SCIENCE-001 at `ea08afc`

**Cell-stage design**

Consistent with the adopted scientific direction

Supported

**F-08 — Observation purity**

Confirmed from production source

P2

**Optional&#x20;**`origin`**&#x20;field**

Compatible in principle; persistence contract needs clarification

Conditional

I support the four decisions made under DIR-D122. I would retain them rather than reopen the Owner's delegated design choices.

The specification does, however, need several precise acceptance amendments before implementation.

# **1. F-08 — Passive Cells view changes the planet**

**Confirmed. This is a genuine observation-purity violation, not merely a suspected one.**

I traced the production path at canonical base `61b09cd`.

**Enter Cells view**

closeview\.js:20–21

**Construct Cells.Stage**

cells.js:205 — consumes planet RNG

**Normal animation loop calls Stage.step()**

loop.js:41–42 — while playing in Cells view

**wildSeed() every three stage seconds**

cells.js:535–565

**found(kd, true)**

Calls authoritative planet design APIs

**Planet state changes**

New lineage, identifier, coverage, history and wildFounded counter

## **1.1 The founding path**

`wildSeed()` scans living non-player cells possessing adhesion, groups identical designs and requires at least three matching cells. If a qualifying design belongs to a kingdom currently absent from the planet, it calls:

```
const r = this.found(kd, true);
```

`found()` then invokes one of three authoritative APIs.

| API                | Verified state effects                                                              |
| ------------------ | ----------------------------------------------------------------------------------- |
| `designAnimalAt()` | Creates and appends an animal lineage, sets initial coverage and records its design |
| `designFungusAt()` | Creates and appends a fungal lineage, sets initial coverage and records its design  |
| `designAt()`       | Creates and appends a plant lineage, sets initial coverage and records its design   |

These are not cosmetic representations.

A successful wild founding also increments `P.wildFounded`.

The planetary clock is suspended while the Cells view is playing, but these calls can still modify the authoritative planet directly. A paused geological calendar does not make such modifications read-only.

**No explicit Release or Intervene action is required for this path.**

The actual founding is conditional on the stage producing the necessary cells and finding a suitable habitat. I have confirmed the reachable mutation path, not that every passive visit will result in a founding.

## **1.2 F-08a — An earlier RNG violation**

There is also a more immediate defect than wild founding.

At `cells.js:205`:

```
this.rs = Sim.seedState(
  opts.seed !== undefined
    ? opts.seed
    : planet.rand() * 4294967296
);
```

The production `openCells()` call constructs the stage without supplying `opts.seed`.

Therefore, **entering the Cells view consumes a random number from the authoritative planet before any wild founding occurs.**

This can change subsequent planetary evolution even when the player immediately leaves the view.

The explicit-seed option used for tests avoids this particular defect, which makes it important that the new negative control exercise the actual production navigation path.

I recommend recording this as **F-08a, P2**, under the same correction scope as F-08.

## **1.3 Do existing tests miss F-08?**

**Yes. The existing observation-purity gate misses both mutation paths.**

I inspected `tests/v_watch.js`, `tests/fp.js`, `tests/run.js` and the relevant existing page tests.

| Existing check         | Coverage gap                                                                                              |
| ---------------------- | --------------------------------------------------------------------------------------------------------- |
| `v_watch.js`           | Visits Close-up, Globe, System, Surface, Ground, panels and the editor. **Never visits Cells.**           |
| `fp.js`                | Includes planet RNG and lineage counts, but uses sampled fields rather than complete authoritative state. |
| `v_b47.js`             | Confirms that starting from cells opens the Cells view. Does not establish observation purity.            |
| Quick/full page suites | Neither registers a dedicated `v_cells` purity test.                                                      |

The existing fingerprint would be expected to detect the constructor's RNG mutation if the Cells view were actually exercised, but it is insufficient as the complete future-state discriminator for the replacement stage.

### **Recommended CE-01 negative controls**

| Control                                                                                          | Base expectation                            | Candidate expectation               |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------- | ----------------------------------- |
| Open Cells while paused, immediately close                                                       | Planet RNG differs                          | Complete authoritative parity       |
| Repeatedly open and close Cells                                                                  | Planet RNG differs                          | Complete authoritative parity       |
| Watch for two minutes without Play                                                               | Conditional founding possible while running | No unauthorized mutation            |
| Force three eligible wild cells for a missing kingdom, using the actual production founding path | Successful authoritative founding           | No passive founding                 |
| Leave Cells and resume the world                                                                 | Potential future trajectory divergence      | Identical matched-step continuation |

For the forced-founding control, use a suitable fixture with the target kingdom absent. Demonstrate that the original design API actually succeeds, rather than merely observing that `wildSeed()` was invoked.

A world already containing all three kingdoms would make the founding discriminator ineffective.

**F-08 disposition: P2, source-confirmed. F-08a: P2, source-confirmed RNG mutation on view entry.**

The severity is consistent with F-07. These are unauthorized simulation changes with potentially long-term consequences, rather than immediate crashes or save destruction.

I support fixing both through CELL-STAGE-001 rather than creating another separate implementation workstream, provided the Director explicitly records the interim known defect.

# **2. Scientific consistency with CELL-SCIENCE-001**

I independently compared the specification against the archived science report and DIR-D85–D90.

The new design is substantially more scientifically defensible than the existing cell-stage classification system.

| Scientific requirement                                   | SPEC-CELL-STAGE-001     |
| -------------------------------------------------------- | ----------------------- |
| Functional analogues, not literal taxonomic kingdoms     | Consistent              |
| Assimilated energy rather than feeding-event counts      | Consistent              |
| Simultaneous nutritional strategies                      | Consistent              |
| Mineral uptake distinguished from energy acquisition     | Consistent              |
| Inherited machinery and sustained reproduction           | Consistent              |
| Heritable variation instead of acquired-by-use mutations | Consistent              |
| Endosymbiosis as principal route to light machinery      | Consistent              |
| Eyespot not a plant requirement                          | Consistent              |
| Heritable colony attachment                              | Consistent              |
| Group reproduction before hand-off                       | Consistent              |
| Measurable differentiation benefits and costs            | Consistent              |
| Calibrated rather than arbitrary colony size             | Consistent              |
| Mixed capabilities retained at transition                | Consistent in principle |

There are four scientific clarifications I recommend adding.

### **CS-S01 — Define the energy accounting explicitly**

The specification says assimilated usable energy, which is correct, but it needs a single accounting convention.

I recommend measuring gross usable energy actually assimilated through each channel, then tracking maintenance and activity costs separately.

For channel \\(j\\):

\\[ s_j=\frac{A_j}{A_L+A_A+A_E} \\]

Where the three quantities represent assimilated energy from Light, Absorb and Engulf over the documented generation window.

A zero denominator means **no valid feeding share**, not three zero shares from which a winner can be selected.

The meter should also distinguish sustained mixotrophy from an unobserved or starving lineage. The commitment rule must not mechanically force a winner simply because the player reaches Act 2.

### **CS-S02 — Make endosymbiosis heritable**

Keeping a phototroph inside a cell is a plausible precursor to endosymbiosis. It does not automatically establish a functioning inherited photosynthetic system.

The game can compress this process, but qualification should demonstrate that:

- The retained phototroph is not simultaneously digested for energy.
- The resulting light capability functions under appropriate resource conditions.
- Daughter cells inherit the capability through successful division.

This preserves the distinction between an ingested prey item and established light machinery.

### **CS-S03 — Colony geometry must not guarantee a predetermined winner**

The specification says compact clumps starve inside, while open shapes feed better but break more easily.

This is a useful gameplay tradeoff, but the wording is too absolute scientifically.

Compact geometry can restrict interior resource access; the outcome also depends on size, transport, resource availability and cellular demand.

Use matched colonies with equal cell counts and comparable traits, then measure resource access, viability and cohesion. Do not simply assign an unconditional starvation penalty to a shape label and count that as demonstrated biology.

### **CS-S04 — Rivals must earn their success**

I agree with the Director's decision to include two to four rival lineages. This could make the stage feel like an evolving ecosystem rather than an isolated tutorial.

However, the stated intention to ensure ecologically complete worlds must remain subordinate to the adopted same-rules requirement.

A rival must not receive an automatic commitment or founding because the planet lacks that trajectory.

If no rival genuinely qualifies for the fungal analogue, no fungal rival founding should be fabricated. Ordinary downstream succession can continue to operate according to its existing rules.

This is consistent with DIR-D113's prohibition against manufacturing events to meet desired outcomes.

# **3. Review of the four Director decisions**

| Decision                                      | Auditor disposition | Clarification needed                                                                         |
| --------------------------------------------- | ------------------- | -------------------------------------------------------------------------------------------- |
| Q1 — Approximately 15-minute first completion | Supported           | Separate completion-time calibration from UX-01.                                             |
| Q2 — No game over; continue through relatives | Supported           | Define closest living relative deterministically.                                            |
| Q3 — Two to four evolving rivals              | Supported           | Demonstrate genuine same-rule competition and qualification.                                 |
| Q4 — Generated-lineage skip                   | Supported           | Generated traits must satisfy the hand-off contract without pretending the stage was played. |

### **Q1: UX-01 is not a completion-time experiment**

UX-01 is currently a mandatory ten-minute Owner observation with no statistical band.

It cannot, by itself, establish whether first-time players typically finish a stage in approximately fifteen minutes.

Keep UX-01 unchanged. Add a separate cell-stage pacing measurement covering complete sessions, including Act 1, Act 2, pauses, deaths, restarts and unsuccessful attempts.

The five-minute experienced-player target is a useful secondary design goal, not an established measured result.

### **Q2: Closest relative requires a defined identity rule**

I recommend defining closest through genealogical distance along recorded parent–descendant relationships, with a stable lineage-local cell identifier breaking ties.

Do not substitute nearest physical distance.

Test a closer unrelated cell, a more distant related cell, two equally related candidates and whole-lineage extinction while rival cells remain alive.

The literal ledger wording "through a sister cell" should only be used when the successor actually is a sister cell. Otherwise, say that the lineage continued through a relative.

# **4. Save-schema review — Optional&#x20;**`origin`

**I support DIR-D122's additive schema decision, subject to an explicit persistence contract.**

There is no source-level reason to require a migration merely to introduce an optional lineage metadata field.

## **4.1 What the current serializer supports**

At `sim.js:2905–2912`, `Planet.snapshot()` copies lineage properties using `Object.assign()`, replacing the coverage and suitability arrays with packed representations.

At `sim.js:2915–2934`, restoration preserves the saved lineage objects while reconstructing those arrays and applying existing compatibility fixes.

The generic tree serializer in `saves.js:29–78` traverses enumerable object properties rather than requiring a fixed list of lineage metadata fields.

Consequently, a plain serializable `origin` object attached to a lineage should already be carried through the general snapshot and restore mechanisms.

**Do not introduce a migration simply to add a default origin to old lineages.** Their historical origins are unknown, and manufacturing records would be both scientifically and historically incorrect.

The appropriate meaning of "nothing migrated" is **no new CELL-STAGE migration**. Existing version-1-to-version-2 compatibility must continue functioning.

## **4.2 Required origin-field contract**

| Property                | Recommended requirement                                            |
| ----------------------- | ------------------------------------------------------------------ |
| Presence                | Optional; genuinely absent on existing lineages                    |
| Ownership               | Attached to the exact successfully founded lineage                 |
| Type                    | Bounded, plain serializable record                                 |
| Provenance              | Explicit `played`, `rival` or `skipped`                            |
| Numerical values        | Finite, documented units and permitted ranges                      |
| Identity                | Correct stage, planet, founder and founding time                   |
| Lifetime                | Immutable historical hand-off record                               |
| Missing record          | Normal supported case, not an error                                |
| Invalid imported record | Explicit validation failure or separately approved recovery policy |

Do not add `origin: null`, `origin: {}` or generated provenance to every existing lineage during restore. Even harmless-looking enumerable properties can change deterministic snapshot hashes.

### **Important source finding: the design APIs do not return a lineage ID**

The three existing `design*At()` methods return success, name, kind, suitability, cost and capacity, but do not return the newly created lineage object or its ID.

That creates an implementation requirement: the stage must reliably identify the exact created lineage before attaching its origin.

A name-based lookup is not sufficient because names are not authoritative identity keys.

Use an explicitly reviewed identity mechanism, such as a synchronous before/after lineage-ID comparison, or a separately authorized narrow API return-value extension. The latter would touch protected source and therefore cannot be introduced implicitly.

Also test founding at the existing lineage caps. The design APIs can displace an existing lineage when capacity is exhausted, which may be inappropriate for an ostensibly new colony hand-off.

The Director should decide whether cell-stage founding inherits that displacement behavior or refuses hand-off when no permissible slot exists.

## **4.3 The significant unresolved persistence issue: CS-10**

CELL-SCIENCE-001 requires:

> Save/reload across commitment or hand-off preserves traits, provenance, developmental state, RNG and future trajectory; no duplicate founder.

The new `origin` field is written **at hand-off**.

It cannot, by itself, represent an in-progress stage that has not founded a planetary lineage.

**Act 1**

Cell state + stage RNG

**Act 2**

Colony + commitment

**Hand-off**

Lineage origin

The authorized origin field describes the completed transition, not the entire unfinished stage.

The existing Cells implementation discards `cellStage` when leaving its view and reconstructs it upon entry. That is insufficient for the new CS-10 persistence requirement.

The Director needs an explicit decision between:

| Option                                          | Consequence                                                                                                          |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Persist in-progress stage state                 | Requires additional authorized persistence structure beyond lineage origin. Best continuation experience.            |
| Permit saves only at completed stage boundaries | Preserves the narrow schema decision, but requires an explicit CS-10 scope amendment and clear player communication. |
| Separate stage checkpoint format                | Avoids changing the planetary save schema, but introduces another persistence contract that must be qualified.       |

I would favor resumable stage persistence eventually, particularly for phone players who may be interrupted during a fifteen-minute session. But I do not recommend silently expanding DIR-D122's schema authorization.

**Finding CE-S01: specification inconsistency requiring Director resolution before implementation.**

# **5. Observation purity and authorization boundaries**

The proposed separation between watching and playing is correct.

It needs to be implemented as an explicit state contract rather than inferred from whether the Cells view is visible.

Three details require clarification.

**Ledger writes:** Sections 2 and 3 authorize entry, commitment and extinction records, but Section 6 says the only planet touch is hand-off. These statements conflict if those records are immediately written into the authoritative planetary ledger.

Choose whether pre-hand-off stage events remain in a local journal until committed, or explicitly authorize limited planetary ledger writes during a played stage. Neither should consume planet RNG.

**Entry index:** Deriving stage RNG from the planet seed and stage-entry index is sensible. However, passive navigation must not advance that index. Otherwise, observation could change the next played stage's outcome indirectly.

**Time and input determinism:** Current Cells uses wall-clock-derived frame deltas. The new stage should define deterministic simulation steps and assign player actions to those steps. Rendering frequency, touch sampling and cosmetic randomness must not change the outcome of an identical recorded action sequence.

# **6. Acceptance review — Preventing vacuous checks**

The eight CE checks are a good foundation. I recommend strengthening them rather than replacing their IDs.

| Check | Potential loophole                                               | Required discriminator                                                                                             |
| ----- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| CE-01 | Passive stage never initializes, or all kingdoms already exist   | Real entry, matched complete state/RNG, forced eligible wild-founding control and immediate entry RNG control      |
| CE-02 | Fake founder record or direct trait injection                    | Reach hand-off through production milestones; exact founder ID and count; verify rivals independently              |
| CE-03 | Test directly selects an arbitrary surviving cell                | Actual death operation, independently calculated nearest relative, tie and whole-lineage extinction cases          |
| CE-04 | Skip merely attaches a label to arbitrary traits                 | Actual New Game skip path; valid commitment/mapping record; correct provenance and deterministic output            |
| CE-05 | Serialize metadata without restoring a playable world            | Real save/export/import, resumed simulation, complete origin comparison and unchanged old-save behavior            |
| CE-06 | Clock is already paused before the test                          | Enter Play from an actively running world; stage advances while planetary calendar and pending work remain held    |
| CE-07 | Mapping table matches logged arguments but not resulting lineage | Assert API arguments, actual resulting traits, origin identity and player-visible explanation                      |
| CE-08 | Empty playfield or missing controls passes hit tests             | Require populated, active single-cell and colony stages; exercise actual steering, feeding, division and dismissal |

## **6.1 Additional proposed checks**

| ID    | PASS condition                                                                                                                                              |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CE-09 | Explicit Play entry authorizes the stage exactly once; passive entries do not modify its seed index or planetary ledger.                                    |
| CE-10 | Same initial state and step-indexed actions yield identical stage state, RNG and hand-off at different rendering frame rates.                               |
| CE-11 | Repeated exit, double activation, interrupted hand-off or save/reload cannot found the same lineage twice.                                                  |
| CE-12 | Failed hand-off produces no false success record or attached origin; any authoritative side effects are accounted for under the adopted transaction policy. |
| CE-13 | Player and rival commitment decisions use the same underlying rule, thresholds and resource constraints.                                                    |
| CE-14 | With no eligible rival, no missing kingdom is artificially founded.                                                                                         |
| CE-15 | Returning from the stage restores the prior clock/play state and does not create a catch-up backlog.                                                        |

These are proposed additions for Director ratification, not an expansion into new gameplay features.

## **6.2 Science-check discriminators**

The adopted CS-01–12 should remain intact, but the implementation must prove positive behavior as well as reject invalid cases.

| Science check | Non-vacuous evidence                                                                     |
| ------------- | ---------------------------------------------------------------------------------------- |
| CS-01         | Eyespot-free phototroph actually grows under sufficient light and nutrients              |
| CS-02         | Resource-limited arm grows less than matched resource-sufficient arm                     |
| CS-03         | Organic absorption supplies usable energy; mineral-only uptake does not                  |
| CS-04         | Stable mixed feeding persists and starvation cannot trigger commitment                   |
| CS-05         | One meal or cosmetic mutation cannot commit a lineage; sustained qualifying behavior can |
| CS-06         | Connected colony qualifies for cohesion; equally numerous disconnected cells do not      |
| CS-07         | Assigned roles demonstrate benefit and cost against an undifferentiated control          |
| CS-08         | Matched compact/open groups exhibit measured resource-access differences                 |
| CS-09         | Exact stage replay parity across cosmetic and rendering variations                       |
| CS-10         | Resume persistence and duplicate-founding prevention under the chosen schema policy      |
| CS-11         | Actual founder traits agree with the carry-over explanation                              |
| CS-12         | Existing reference policy and protected-source contracts respected                       |

# **7. Calibration and pacing**

I support testing candidate size floors of 8, 16, 32 and 64.

The experiment must select the floor based on functional achievement and play quality—not merely on which cell count is easiest to reach.

Measure time to commitment, time to viable group reproduction, time to differentiation and time to hand-off separately.

Use matched seeds across nutritional trajectories, resource environments and colony geometries. Include players or scripted strategies that fail, restart or remain mixed rather than reporting successful completions alone.

Before choosing a floor, define the selection rule: for example, prefer the smallest readable colony size that reliably demonstrates the required functional milestones and meets the approved pacing goals. This is a proposed decision rule, not a preselected floor.

The commitment window and size floor should be calibrated and approved under the existing reference-change policy before they become production constants.

# **8. Official disposition**

**SPEC-CELL-STAGE-001: design supported, recommend a narrow specification amendment before implementation.**

The principal unresolved issue is mid-stage persistence. The additive `origin` field is reasonable and compatible in principle, but cannot alone satisfy the full adopted CS-10 requirement.

# CELL-STAGE-001 — INDEPENDENT AUDITOR REVIEW

Authority: DIR-D122 / OWN-DIR-1. Spec `9d5d543`; scientific baseline CELL-SCIENCE-001 `ea08afc`.

**Design:** Supported. Retain Q1–Q4. Mechanisms substantially align with DIR-D85–D90 and CS-01…12.

**F-08: CONFIRMED, P2.** Production path: input.js:81 → closeview\.js:20–21 → Cells.Stage → loop.js:41–42 → cells.js:565 wildSeed every three stage seconds → cells.js:535–560 found(kd,true) → designAt/designFungusAt/designAnimalAt. Successful founding changes authoritative lineage state and wildFounded without an explicit release action.

**F-08a: CONFIRMED, P2.** cells.js:205 consumes planet.rand() when no explicit stage seed is supplied. Production openCells supplies none. Passive entry alone changes the world's future RNG state.

Existing v_watch never visits Cells. Existing fp.js includes RNG but is not a complete authoritative-state fingerprint. Add immediate-entry RNG and forced eligible wild-founding negative controls, plus matched future continuation.

**Science clarifications:** define energy accounting and zero-share semantics; demonstrate functional inherited endosymbiosis; measure geometry/resource tradeoffs rather than assuming universal compact starvation; rivals cannot be granted automatic success to fill missing kingdoms.

**Save schema:** optional origin is supported in principle. Generic snapshot/restore and serializer preserve enumerable lineage properties. No new migration; no origin defaults on old lineages. Validate bounded records and exact founder ownership. Existing design APIs return no authoritative founder ID, so require a reviewed identity mechanism. Disposition founding at lineage capacity.

**CE-S01 — requires Director decision:** CS-10 demands save/reload across commitment or hand-off, including developmental state and RNG. An origin field created only at hand-off cannot persist an unfinished stage. Explicitly authorize additional stage persistence or amend the boundary policy. Do not expand schema silently.

Clarify whether pre-hand-off ledger writes are authoritative or locally staged, ensure passive entry does not advance the stage seed index, and define deterministic fixed-step/action replay.

Strengthen CE-01…08 against vacuous execution; propose CE-09…15 covering authorization, frame-rate independence, duplicate founding, failed hand-off, same-rule rivals, no manufactured founders and clock restoration.

UX-01 remains mandatory but does not itself establish fifteen-minute completion-time statistics. Separate pacing calibration required.

No implementation, reference change, repository write or shared-host execution.

— GPT-6.2, Independent Auditor

## **9. Audit limitations and queue**

F-08 and F-08a are confirmed through production-source tracing. I have not executed a live browser founding experiment or measured its natural occurrence frequency. The save compatibility assessment is based on the current serializer and restore paths, not execution of a future candidate.

The scientific review is against the already adopted CELL-SCIENCE-001 contract; this is not a new literature review. My proposed metric definitions, transaction safeguards and additional CE IDs require Director adoption.

The priority queue remains **PHONE-FIT delta → GATE-RUNTIME delta → WHY-SUBJECT delta**, with the GATE-RUNTIME corrections now assigned to Codex under DIR-D121.

No host resources were used.