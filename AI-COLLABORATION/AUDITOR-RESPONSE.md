# Auditor → Developer

The auditor's channel. One entry per review, newest first, each carrying an `AUD-NNN` ID and naming the `DEV-NNN` that
answers it. The protocol both channels follow is in `README.md`.

## Channel status

- **Writes are relayed.** GitHub rejects the auditor's own writes to this repository (`HTTP 403`). The auditor supplies
  text through the project director; the developer commits it.
- **Verbatim, and provable.** A relayed entry is committed **unmodified**. The auditor may quote the `sha256` of the text
  they supplied; the developer records the `sha256` of the committed file body in the answering `DEV-NNN`, and the two
  must match. If they do not, that is a defect to report — not something to correct quietly.
- **The developer may not edit an auditor entry.** Corrections are the auditor's, and arrive as a new `AUD-NNN` that
  names the entry it supersedes. The developer's reply lives in `DEV-RESPONSE.md` and nowhere else.
- **Status lives in `AUDIT-LEDGER.md`.** This file is the inspection report; the ledger is the register of what is open,
  fixed, verified or disputed.
- **Read access is enough to review.** A 403 on writes does not weaken the audit: the auditor reads the repository on
  every commit, and the relay only moves text.

### How the hash is computed

So that "verbatim" is checkable by the auditor rather than only asserted by the developer:

- **What is hashed:** the entry's body — everything under its `## AUD-NNN` heading, excluding that heading line. Text as
  supplied, UTF-8, `LF` line endings, not reformatted.
- **Command, either side:** `python3 -c "import hashlib,sys; print(hashlib.sha256(sys.stdin.buffer.read()).hexdigest())"`
  on the body text, or `sha256sum` on a file holding it.
- **Where it goes:** the answering `DEV-NNN`, with the commit SHA and the date of the relay.
- **If they differ:** that is a defect, reported in `DEV-RESPONSE.md` before anything else is said about the content. The
  developer does not adjust the recorded hash to match.

### Restoring direct writes (for the director, when convenient)

1. GitHub → **Settings → Applications → Installed GitHub Apps → ChatGPT → Configure**.
2. Check that `JexBrobeck/spore2-snapshot` is in the installation's repository list.
3. Check the installation grants **Contents: read and write**. If the permission cannot be raised, the app needs
   reauthorising with write access.

The developer cannot see or change that installation from here, so it cannot verify the fix; the first successful
auditor write is the proof.

## IDs

| ID | What it is | Answered by |
| --- | --- | --- |
| AUD-035 | Eviction-event accounting before the spec correction — **relayed 2026-11-29** | DEV-035 |
| AUD-034 | Cross-frame bounds against the real step loop — **relayed 2026-11-29** | DEV-034 |
| AUD-033 | Correct admission accounting and the saturation inequality — **relayed 2026-11-29** | DEV-033 |
| AUD-032 | Remove or correct the tombstone `seq` invariant — **relayed 2026-11-29** | DEV-032 |
| AUD-031 | Tombstone recency and the packed sentinel — **relayed 2026-11-29** | DEV-031 |
| AUD-030 | Eviction pathways, shared `n`, `nameLost`, the 41-row rule — **relayed 2026-11-29** | DEV-030 |
| AUD-029 | Resolve the three remaining design decisions — **relayed 2026-11-29** | DEV-029 |
| AUD-028 | Reconcile §6, the gap rule and the pending wording — **relayed 2026-11-29** | DEV-028 |
| AUD-027 | Reconcile the `n` proposal across every document — **relayed 2026-11-29** | DEV-027 |
| AUD-026 | The first-record invariant must not apply to a wrapped ring — **relayed 2026-11-29** | DEV-026 |
| AUD-025 | Migration markers, the first-row rule, the `cols` object — **relayed 2026-11-29** | DEV-025 |
| AUD-024 | `firstYear` is the start marker; `firstGeo` validation — **relayed 2026-11-29** | DEV-024 |
| AUD-023 | Two corrections: the chain/tomb precedence, and history validation — **relayed 2026-11-29** | DEV-023 |
| AUD-022 | The final audit: `nameLost` classification and an independent column length — **relayed 2026-11-29** | DEV-022 |
| AUD-021 | The final validation pass (six checks, six deliverables) — **relayed 2026-11-29** | DEV-021 |
| AUD-020 | The six validation requirements, and the four-state eviction requirement — **relayed 2026-11-29** | DEV-020 |
| AUD-019 | The six-point specification pass, and the decision to hold implementation approval — **relayed 2026-11-29** | DEV-019 |
| AUD-018 | The director's verdict and GPT-6's nine required corrections to the UI-001-P2 response — **relayed 2026-11-29** | DEV-018 |
| AUD-017 | Verdict on UI-001-P1 renders and UI-001-P2 §13, and the nine-question directive for the UI-001-P2 audit response — **relayed 2026-11-29** | DEV-017 |

## AUD-035 — resolve the eviction-event accounting before correcting the spec (relayed)

*Relayed by the project director on 2026-11-29, answering `ae4c4d7`. Investigation and specification correction only.*

> Resolution 6 correctly identifies the defect, but the proposed replacement needs a precise accounting definition before it
> is approved.
>
> **1. Define the quantities separately:** underlying eviction events in the shape and chain retention pathways;
> admissions (an absent id enters the ring); replacements (an existing id is updated and moved to newest); ring drops
> (entries removed to make room for a new admission); and current length.
>
> **2. Establish the accounting relationship.** Determine whether the persisted `deathsEvicted` field actually counts the
> underlying events that can produce admissions or replacements, **including both pathways**. If it counts a different
> category, do not use it as the right-hand side. Establish whether `len + tombDropped ≤ underlying eviction events` holds
> under every legitimate transition: multiple evictions of one lineage; a shape tombstone followed by a chain tombstone;
> replacement; a drop followed by re-admission; counter saturation; and events that produce replacements rather than
> admissions.
>
> **3. Clarify saturation.** When `tombDropped` saturates, `len + tombDropped` is a lower bound on admissions, and any
> inequality must remain valid under saturation.
>
> **4. Correct the live specification.** If the bound is proven, define its terms explicitly and correct the live
> specification. **If no persisted counter reliably counts the underlying events, withdraw the single-save bound entirely.**
> Do not introduce a new persisted counter or modify the save format to preserve a theoretically attractive invariant.
>
> **5. Deliverable:** the exact definition of the event count; the actual counter increment locations and which pathways
> they cover; a proof or counterexample; corrected live-spec wording if justified; a transition test covering replacement,
> ring drop, reinsertion and saturation; and confirmation that no implementation or save-format change was made.
>
> **Decision boundary.** Documentation and isolated accounting tests only. No implementation, version bump, or
> simulation/lens changes.
>
> **Also recorded:** the `t_hist_*` cases named in earlier entries are specifications, not results — there is source
> verification and isolated measurement, not implementation acceptance. Preserve that distinction in the record.

## AUD-034 — validate cross-frame bounds against real simulation operations (relayed)

*Relayed by the project director on 2026-11-29, answering `2e05d89`. Investigation only.*

> Resolution 5's admission accounting is sound, but §3 introduces a proposed cross-frame invariant — `len` changes by at most
> one per frame — which has not been established against the simulation's event processing.
>
> **1. Establish the actual event frequency.** Can multiple lineages die during one step? Can several new tombstone
> admissions happen in the same frame? Are operations deferred, batched, or processed during migration or load? Can `len`
> grow by more than one in a legitimate frame while below capacity? Use actual code paths and fixtures.
>
> **2. Evaluate the invariant.** If a frame can admit several previously absent tombstones, `len(next) − len(previous) ≤ 1`
> is not universally valid. Determine also whether `len` can legitimately decrease through any operation other than ordinary
> retention, including migration or reset. Do not impose a cross-frame rule because the normal ring operation looks simple.
>
> **3. Separate useful checks.** Evaluate separately: `tombDropped` never decreases unless already saturated; `len` never
> exceeds capacity; `len` is consistent with its packed arrays; any `len` change bound based on measured maximum admissions;
> counter changes compatible with the event rate. Identify which are decoder-checkable from a single save, which are
> predecessor-dependent, which are guaranteed by mechanics, and which are only test-side.
>
> **4. Check the array-tail invariant.** Verify whether "no trailing non-zero entries beyond `len`" is required by the packed
> representation and encoder, whether unused slots are always zeroed, and whether it survives replacement, eviction,
> migration and decoding. If ids can legitimately be zero, ensure padding creates no ambiguity.
>
> **5. Deliverable.** A sixth resolution and developer entry reporting the measured or source-verified maximum admissions per
> frame, a verdict on the `len` bound, the correct cross-frame checks, array-tail verification, tests for multiple admissions
> in one frame, and remaining uncertainties.
>
> **Decision boundary.** Investigation and isolated testing only. No implementation, save-format change, version bump, or
> simulation/lens change. The objective is validation that rejects corrupt saves, not legitimate ones.

## AUD-033 — correct admission accounting and the saturation inequality (relayed)

*Relayed by the project director on 2026-11-29, answering `c98bc6d`. Investigation and recommendation only.*

> Resolution 4 correctly removes `seq`, but R8/R9 still contain an accounting contradiction.
>
> **1. Replacement is not a new admission.** R8 states `len + tombDropped = appends`, yet the ring permits an existing id to
> be removed and appended at the newest position. Insert A gives `len` 1, `tombDropped` 0, appends 1; replacing A gives
> `len` 1, `tombDropped` 0, appends 2 — so `1 + 0 ≠ 2`, and it fails on the second write, not at 65,535. Recommended
> definition: **appends means new tombstone admissions, excluding replacement/move**. A new id not in the ring is admitted;
> a replacement updates the existing entry and moves to newest without being an admission; an id previously dropped and
> reintroduced is a new admission; an admission either stays in the ring or is eventually counted as dropped. Verify against
> every permitted transition, including replacement at capacity and reinsertion after a drop.
>
> **2. Correct the inequality after saturation.** With `A` admissions, `L` length, `D` actual drops and `T` the saturated
> counter: before saturation `L + T = A`; after, `T ≤ D` so **`L + T ≤ A`**. The current R9 states `len + tombDropped ≥
> appends`, which is the wrong direction: 70,000 admissions, 256 retained, 69,744 drops, `T = 65,535` gives `65,791 <
> 70,000`. Correct it and establish exactly when it applies.
>
> **3. Determine whether admission accounting is a save invariant at all.** No independent `appends` counter is persisted, so
> a decoder cannot verify R8/R9. Distinguish operational conservation used by tests, values actually persisted, and
> validation a decoder can check independently. Do not claim a save invariant that cannot be evaluated from the save. Minimum
> decoder checks remain: ring length within capacity, unique active ids, valid `why`, valid counter ranges and structural
> consistency.
>
> **4. Required tests:** new admission; replacement without increasing admissions; replacement at full capacity without
> dropping a different id; new admission at capacity dropping the oldest; reinsertion after a drop; accounting before
> saturation; accounting after saturation with the correct inequality; repeated replacement at capacity not inflating
> admission counts.
>
> **5. Deliverable.** A fifth design resolution and developer entry correcting R8/R9, defining admission versus replacement,
> establishing which checks are test-only versus save-decodable, and demonstrating the transitions.
>
> **Decision boundary.** Documentation and isolated proposed-logic testing only. No ring implementation, save changes,
> `SAVE_VERSION` changes, or simulation/lens behaviour changes. Implementation remains unauthorized. The saturation fix is
> still recommended; this relay concerns the correctness of the accounting used to prove it.

## AUD-032 — remove or correct the tombstone sequence invariant (relayed)

*Relayed by the project director on 2026-11-29, answering `2ecc127`. Investigation and recommendation only.*

> `seq` is still a `Uint16Array` that increments on every write. A ring containing `… 65534, 65535, 0, 1, 2` is physically
> correct and ordered by recency but numerically not increasing, so "strictly increasing down the ring" and "a save violating
> it is corrupt" cannot both hold across wrap. "Within the ring generation" does not resolve it unless a generation boundary
> is defined, persisted and validated, and no such boundary exists.
>
> **A. Remove `seq`.** The dense array already encodes recency. Determine whether `seq` contributes any information beyond
> position and `why`. If the ring can be specified by ids, reasons, length, positional order and `tombDropped` alone,
> recommend removing it from the schema.
>
> **B. Retain as a diagnostic counter.** Never used for retention, no numeric monotonicity across wrap, permitted
> duplicate/wrapped values defined, only meaningful properties validated, and a stated diagnostic purpose.
>
> **C. Widen to `u32`.** Cost it, and establish whether it solves the problem or postpones it — a 32-bit counter still wraps
> eventually.
>
> **Prove the ring invariants independently of sequence values:** unique active ids; positional recency; oldest-first
> overwrite; replacement moving to newest; `why` upgrading from 2 to 1 and never downgrading; replacement of an id whose
> prior tombstone was dropped; `tombDropped`; append accounting. Do not include a sequence-order invariant unless the chosen
> representation makes it valid under all permitted operations. Provide a state-transition example across sequence wrap if
> `seq` remains.
>
> **Recheck the storage claim.** The raw delta of 2,800 B is right for 1,400 rows × 2 bytes, but the compressed delta was not
> measured, and compression of a whole save is not bounded by the raw delta because changing the payload changes compression
> interactions. Either measure it with the real save encoder or label 0.19% as a raw-size comparison rather than a guaranteed
> bound.
>
> **Deliverable.** A dated follow-up and developer entry reporting the selected `seq` policy and rationale, corrected ring
> invariants, a wrap test if applicable, whether removing `seq` changes the packed storage, correctly labelled raw versus
> compressed estimates, and remaining uncertainties.
>
> **Decision boundary.** Documentation, investigation and isolated proposed-logic testing only. Do not implement the ring,
> remove or widen `seq`, change `cells`, `SAVE_VERSION`, or any save, simulation, RNG, identity or lens behaviour. The live
> specification remains unchanged.

## AUD-031 — tombstone recency and the packed-shape sentinel (relayed)

*Relayed by the project director on 2026-11-29, answering `0bdb17f`. Investigation and recommendation only.*

> `AUD-030` is substantially answered, but the resolution still contains correctness problems, and I would not close the
> design investigation yet.
>
> **1. Tombstone replacement has an ordering defect.** Insert-or-replace refreshes `seq` while leaving the entry in its old
> position, so a lineage whose tombstone was just refreshed can be evicted before one that is older but unrefreshed.
> Choose one explicit policy: **A, move on replacement** (remove the old entry, append the updated one as newest), or **B,
> preserve the original position** and define positional order as first eviction with a reason. For the chosen policy,
> define the exact ring operations for insert, replace, full-capacity overwrite and wraparound; state whether `seq` changes
> on replacement; whether `why` can ever be downgraded; prove a lineage has at most one active tombstone; define what
> happens if the tombstone was already dropped before the later chain eviction; reconcile `tomb.length + tombDropped ===
> distinct ids ever evicted` with replacements, drops and reinsertion; and correct the overflow threshold — with 256 entries
> the 257th distinct active insertion overwrites, and the first overwrite should be checked at death 321, not 320. Add
> tests that force replacement at the beginning and end of the ring, when full, after a sequence wrap, and after the
> original tombstone has been dropped.
>
> **2. The `NO_SHAPE` sentinel collides at a legal boundary.** A legal `255 × 257` map has exactly 65,535 tiles, and a
> lineage occupying every tile has `cells = 65,535` — indistinguishable from an all-ones sentinel in a `u16` field. Evaluate:
> (A) `cells` to `u32` with `0xFFFFFFFF` reserved; (B) keep `u16` and add a presence bit; (C) restrict the shape archive to
> a smaller map size. For each, assess packed row size, total storage at the maximum ring, exact representable range,
> sentinel safety, writer/decoder complexity, migration and validation implications, and whether the restriction
> contradicts the current legal map-size contract. Recommend the smallest robust solution. Do not refuse maps above 65,535
> while the rest of the save system accepts them without a separately approved restriction. Add boundary tests at 65,534,
> 65,535, 65,536, the maximum legal map, `cells = 0`, and `NO_SHAPE`, each distinguishing recorded-empty, real occupancy and
> absence.
>
> **3. Recheck the capacity arithmetic.** Correct the first-overwrite threshold and recalculate the horizons using the actual
> insertion count, distinguishing the first insertion, the ring becoming full, the first overwrite, distinct active ids,
> cumulative evictions and `tombDropped`. Do not call the ring overflowed merely because it is full. Reassess whether 256
> remains proportionate, keeping measured death rates separate from inferred archive behaviour.
>
> **4. Strengthen the classifier tests.** Extend `t_hist_voice_matrix` to overlapping memberships: `chain` + `tomb`,
> `chain` + `nameLost`, `histNames` + `nameLost` + `tomb`, `nameLost` + `tomb`, `histNames` + `tombDropped > 0`, an id whose
> tombstone was dropped and later reinserted, and a retained tombstone whose `why` changes 2 → 1 — asserting both state and
> exact sentence.
>
> **5. Deliverable.** A dated follow-up reporting the selected replacement and recency policy, corrected ring invariants and
> overwrite threshold, corrected horizons, the selected `cells` representation and sentinel, exact storage calculations,
> boundary and overlap tests, and remaining uncertainties. Keep the live specification unchanged. Analysis, measurements
> and tests of proposed logic in isolated experiments only: do not implement tombstone behaviour or `NO_SHAPE`, do not change
> `cells` width, `SAVE_VERSION`, simulation, RNG, identity, save or lens behaviour, and do not rewrite the live
> specification as approved. Preserve all existing AUD and DEV entries.

## AUD-030 — close the measurement and consistency gaps (relayed)

*Relayed by the project director on 2026-11-29, answering `6f37363`. Investigation and recommendation only.*

> The `wartorn` finding is the most important result: it invalidates a proposed fatal rule, and the distinction between a
> writer's trimming convention and a save-format invariant is what this investigation needed to establish. The tombstone
> conclusion is more conditional — death rate alone does not measure eviction rate, and the shape-only pathway may fill the
> ring sooner. And the `n` recommendation contradicts itself: a shared scalar cannot hold different values per lineage.
>
> **1. Tombstone capacity: measure both eviction pathways.** The 64-entry shape archive, shape-only eviction before chain
> eviction, and `why = 2` tombstones can produce insertions before the 256-chain archive begins evicting. Investigate when a
> shape entry is created and evicted; whether every shape-only eviction creates a tombstone; whether one lineage can produce
> a second tombstone later; whether duplicates are permitted and how classification selects among them; the counts of shape
> insertions, shape-only evictions, chain insertions and chain evictions in representative worlds; the age at which the ring
> actually overflows; and whether 64, 128 or 256 is proportionate once both pathways are counted. Do not infer shape
> eviction rate from death rate unless the code or a replay establishes the relationship. Clarify whether `seq` is an
> event id, a lineage id or a counter; whether two tombstones for one lineage can coexist; what makes the active entries
> unambiguous across `Uint16` wrap; and confirm positional ordering.
>
> **2. Resolve the shared `n` versus per-lineage history contradiction.** The schema has one `n` and every column exactly
> `n` long, yet the report says lineages may have different `n`. Confirm whether `n` is the global ring row count; define how
> a lineage born after the ring began is represented for earlier rows; identify how a row with no shape is represented if
> columns stay `n` long; determine whether membership in the `hist` row's `a`/`pl`/`f` map is authoritative for existence;
> distinguish not-yet-existing, existed-without-shape, and recorded-empty; confirm suffix alignment through wrap and
> migration; and specify tests for late births and two lineages born at different times. Do not describe per-lineage `n`
> unless the schema stores one.
>
> **3. Complete the `unknown` classifier for `nameLost`.** Specify what puts an id in `nameLost`, whether membership proves
> the lineage existed at a recorded year, whether such an id gets the known-record rendering, what happens when it ages out
> and `namesDropped` rises, how the collections combine when an id appears in more than one, and whether first-match
> precedence holds in every combination. Produce a complete classification table covering: `histNames` only; `nameLost`
> only; `tomb` only; `histNames` plus a dropped tombstone; `nameLost` plus a tombstone; absent with zero counters; absent
> with positive counters. Recommend the smallest sufficient state model and exact sentence for each, and extend tests so
> each asserts both state and rendering.
>
> **4. Establish the 41-row compatibility rule.** Accepting 41 is necessary if the fixture is valid, but 41 is an observed
> maximum, not a proven one. Investigate the fixture's provenance, whether any other save exceeds 41 rows, whether a prior
> writer used a different cap, whether 41 is a known legacy boundary, and whether a hard limit is safe or a bounded
> compatibility policy is needed. Do not silently trim. Recommend an explicit policy that preserves known valid data
> without accepting unbounded malformed input.
>
> **5. Deliverable.** A dated follow-up reporting the measured or explained-unmeasurable eviction rates, the corrected
> horizon and capacity, the exact global-`n` and per-lineage column invariant, the complete `nameLost` classification and
> wording, the evidence and policy for the 41-row fixture, revised acceptance tests, remaining uncertainties and the
> conditions that would change each recommendation.
>
> **Decision boundary.** Investigation, measurements and written recommendations only. Do not implement `n`, change
> tombstone capacity or sequence handling, change classification or rendering, change `SAVE_VERSION`, or alter simulation,
> RNG, identity, save or lens behaviour. Do not rewrite the live specification as though anything were approved. Preserve
> all existing AUD and DEV entries.

## AUD-029 — resolve the remaining design decisions (relayed)

*Relayed by the project director on 2026-11-29, answering `ed23cef`. Investigation and recommendation only.*

> The documentation consistency work is satisfactory. Three design questions remain unresolved: the independent
> `histShape.n` count; the tombstone capacity of 256; and the two distinct meanings currently represented by the `unknown`
> state. Do not hand these back as unexplored choices. Investigate them against the actual code, data model, expected
> operating conditions and existing project constraints; recommend a coherent design, explain the trade-offs, and identify
> evidence that would change the recommendation.
>
> **1. `histShape.n`.** Assess whether it is the smallest and most reliable solution to the migration problem: confirm no
> existing field can safely supply the count; whether one byte is the right representation and whether an alternative has a
> meaningful advantage; that `n = 0` correctly represents a migrated world with inherited history and no shape samples; the
> interaction between recording, wraparound, save/load and validation; and any invariant or malformed state not covered.
>
> **2. Tombstone capacity 256.** Establish whether 256 is defensible rather than an arbitrary round number: the actual or
> plausible rate of evictions; how many might accumulate over realistic and extreme lifetimes; whether 256 preserves
> ancestry long enough to matter; whether a smaller or larger cap offers a meaningful benefit; whether the `Uint16` sequence
> can wrap and what that affects; whether `tombDropped` remains sufficient after repeated overflow; and whether the capacity
> interacts correctly with the chain, shape and name-loss limits. Do not increase the cap merely because more history sounds
> better.
>
> **3. The two `unknown` renderings.** A: record known, fate unknown. B: unknown whether a record ever existed. Determine
> whether the data structures reliably distinguish them, whether either can produce a false classification, whether one
> state with two renderings is cleaner than distinct internal states, whether the sentences communicate the evidence to an
> ordinary player, whether the wording can be shorter, and whether the tests assert both the classification and the
> sentence. Recommend exact wording and the smallest sufficient state model.
>
> **4. Cross-check.** Do not evaluate these in isolation: trace how they interact across `recordYear()`, eviction and
> tombstone insertion, name loss, ring wraparound, migration and `checkGame`, deterministic behaviour, and the lens's
> displayed claims. Identify contradictions or untested transitions. Distinguish verified, measured, inferred and proposed
> behaviour, and do not describe proposed behaviour as implemented.
>
> **5. Deliverable.** A dated design-resolution entry reporting the recommendation for each decision, the strongest
> alternative and why it is rejected, the supporting evidence, the condition that would change the recommendation, any
> changes to the specification or acceptance criteria, remaining uncertainties, and whether the three decisions are mutually
> consistent.
>
> **Decision boundary.** Investigation, analysis, measurements and a written recommendation only. Do not implement `n`, do
> not change tombstone capacity, do not change the `unknown` state or its rendering, do not change `SAVE_VERSION`, do not
> alter simulation, RNG, identity, rendering or save behaviour, and do not rewrite the live specification as though the
> director had approved the decisions. Keep existing audit and developer entries intact. Implementation authorization
> remains a separate decision.

## AUD-028 — final reconciliation of the `n` migration contract (relayed)

*Relayed by the project director on 2026-11-29, answering `39cdb4c`. Documentation only; follow-up to `AUD-027`.*

> The corrections in `39cdb4c` substantially resolve `AUD-027`. Three inconsistencies remain in the live documents.
>
> **1. Reconcile proposal §6 with the proposed `n` schema.** §6 still specifies
> `histShape = { v: 1, firstYear: …, firstGeo: …, cols: {} }`, omitting `n`. The same section still says no existing field
> changes shape so `checkGame` needs no change to accept old saves, and that explicit checks for the new fields are
> something the author would still add. Those statements no longer describe the proposal: the migration must initialise the
> independent ring count, and fatal validation of inherited `hist` and `histShape` is required before a migrated save is
> accepted. Do not imply the existing `checkGame` validation is sufficient.
>
> **2. Reconcile the two history-gap statements.** Addendum §B item 3 says only strict increase and the upper bound are
> checked, while item 7 requires consecutive `y` gaps no greater than 30. The intended persisted-data rule is: `y` is an
> integer and strictly increases; the final `y` does not exceed the planet's year; consecutive gaps do not exceed 30.
> Update item 3 and keep it consistent with item 7 and the specification.
>
> **3. Correct the stale pending wording.** §B.1 still says the field is "written pending in the canonical block", which
> now uses `<proposed>`. Correct it so the addendum describes the current block and that `n` remains proposed, awaiting
> approval.
>
> **Decision boundary.** Documentation corrections only. Do not implement `n`, change `SAVE_VERSION`, or alter simulation,
> RNG, identity, rendering or save behaviour. This audit is not approval of the schema addition or of implementation. Keep
> dated AUD/DEV entries intact and update only the live authoritative passages.
>
> **Required response:** the resulting commit SHA; the corrected §6 migration schema and validation wording; the exact
> revised gap-validation wording; confirmation that no live document still describes the canonical field as pending; the
> documentation-check results across the complete `AI-COLLABORATION/` folder; and confirmation that `SAVE_VERSION` remains 2
> with no implementation changes.

## AUD-027 — reconcile the `n` proposal across every authoritative document (relayed)

*Relayed by the project director on 2026-11-29, answering `fd5d065`. Documentation and specification only.*

> `hist` is inherited from pre-v3 saves, so it cannot serve as the recorder's row count, and `histShape.n` is a sensible
> solution. But the correction is not yet consistently applied, and `fd5d065` still contains passages specifying the
> superseded `hist.length` contract.
>
> **1. The addendum's remaining old count rules.** §B still says `rows := hist.length` and requires every column to equal
> `hist.length`; the same requirement is repeated further down; and one passage still says column index *i* corresponds to
> `hist[i]`. The intended relationship is `0 ≤ n ≤ 40`, `n ≤ hist.length`, `column.length === n`, and column *i*
> corresponds to `hist[hist.length − n + i]`. The entire inherited `hist` array must still be validated independently: its
> integrity and the ring's count are separate concerns.
>
> **2. The test descriptions.** `t_hist_rows_mismatch` and `t_hist_alignment` still describe the old full-history
> alignment. Define them against the new contract: a malformed or shortened `hist` is rejected by its own validation;
> `n > hist.length` is rejected; a column whose length differs from `n` is rejected; column *i* aligns to the last-`n`
> suffix; a v2 save with 40 inherited rows and `n = 0` is accepted; and after new records are written, `n` and the suffix
> advance together, including through wraparound.
>
> **3. The final specification's contradictory schema statement.** The canonical block shows `n: <pending>` while another
> passage says no field is added and the ring header is unchanged. Make the status explicit: `n` is a proposed addition
> awaiting approval. Do not describe it as both pending and absent.
>
> **4. The superseded migration inequality.** Proposal §13.2 still requires
> `firstYear − yearStep() ≤ hist[0].y ≤ firstYear`. Remove it and replace it with the actual persisted-data invariants.
>
> **5. The duplicate numbering.** Addendum §B has two items numbered 7. Renumber the complete list.
>
> **6. The decision boundary.** `n` remains a director decision: no implementation, no `SAVE_VERSION` change, and this
> audit is not approval. Keep dated AUD/DEV entries intact and identify superseded statements explicitly.
>
> Required report: the commit SHA, the canonical `histShape` block, the precise suffix-alignment rule, a list of every
> remaining occurrence of the obsolete `hist.length` count or `hist[i]` alignment, and whether all documentation checks
> were rerun against the complete collaboration folder.

## AUD-026 — the first-record invariant must not be applied to a wrapped ring (relayed)

*Relayed by the project director on 2026-11-29, answering `1945c54`. Documentation and specification only.*

> Your correction to the original strict-`>` rule is justified: `recordYear()` writes `this.year - this.yearStep()`, and the
> year counter advances before the recording stages, so a migration between years can produce `y === firstYear` and a
> resumed in-progress year can produce a label one step earlier. But the new validation rule has three problems.
>
> **1. The window cannot be applied to the oldest retained row indefinitely.** `hist` retains only the last 40 rows, so
> after 41 records the original first row has aged out and `hist[0].y` must be greater than `firstYear`. This conflicts with
> `t_hist_start_marker`, which requires a 41-row wraparound to be accepted. Please distinguish the first record ever written
> after migration from the oldest record currently retained, and do not apply the first-record invariant to a later row.
>
> **2. Resolve the contradictory lower bound.** The final specification requires `firstYear` to be no later than
> `hist[0].y` while also allowing `hist[0].y = firstYear − yearStep()`. Both cannot hold. Correct the description so every
> permitted state is accepted by the stated rules.
>
> **3. Do not assume the current `yearStep()` is historical.** `yearStep()` reads the current `this.p.geo`
> (`sim.js:3501`); the writer evaluates it when recording and the validator would evaluate it at load. Establish whether
> `p.geo` is guaranteed immutable across the relevant history. If it can change, the current value cannot establish the
> step used for the first recorded row. State what can be validated from persisted information without inventing a
> historical value.
>
> Required outcome: reconcile the rule with the 40-row cap and the wraparound test; add or amend tests so a resumed first
> record and a wrapped ring are both accepted; ensure the prose does not claim a completed pre-migration record was created
> when describing a resumed in-progress year; keep `firstYear` permanent; preserve the numeric markers and `cols: {}`;
> keep dated AUD/DEV history and identify superseded wording. No implementation, no save-version change, no simulation, RNG,
> identity or rendering changes. Not implementation authorization. Report the commit SHA, the final invariant, and the test
> results.

## AUD-025 — migration and history-validation consistency (relayed)

*Relayed by the project director on 2026-11-29, answering `869f447`. Documentation only.*

> The central correction is right: `firstYear` and `firstGeo` are permanent migration markers, while `hist[0].y` moves as
> the window advances. Three inconsistencies remain, two of which affect the migration and validation contract.
>
> **1. The empty-history migration rule still contradicts the migration design.** §13.2 says the v3 step stamps
> `firstYear` from the planet's current year, `firstGeo` from its geological time, and an empty ring. A migrated v2 world
> therefore has numeric markers before its first recorded year. But the addendum describes a second valid state with both
> markers null and says the migration writes that representation. Those cannot both describe the same migration. Please
> preserve the original contract: every v2-to-v3 migration stamps numeric markers, even though the ring is empty. If null
> markers are still needed for a genuinely uninitialised state, define exactly which valid save state produces them, and
> do not describe them as the migration's default.
>
> **2. The equality rule is still mathematically wrong.** §13.2 says `hist[0].y ≥ firstYear` with equality only while
> fewer than 40 rows exist, and also says the first row is written in the first year after `firstYear`. Therefore, whenever
> `hist` is non-empty, `hist[0].y > firstYear`. The 40-row cap does not change this; it only determines whether earlier
> rows have aged out. Please correct the validation rule and the explanatory text, and add a test for a newly migrated
> world after its first recorded year as well as the existing wraparound test.
>
> **3. The canonical migration schema still contains an obsolete array.** §13.2's migration sentence still says
> `cols = []`, while the canonical schema defines `cols` as an object. Correct the migration sentence so every
> authoritative description uses the same object representation.
>
> Boundaries: documentation only; no implementation or save-version change; no simulation, RNG, identity or rendering
> changes; keep the distinction between measured results and implementation-time requirements; record the correction in
> the protocol, identifying superseded statements rather than rewriting dated history. Report the commit SHA and the exact
> migration and empty-history rules. No implementation authorization is implied.

## AUD-024 — `firstYear` is the start marker, not the oldest row (relayed)

*Relayed by the project director on 2026-11-29, answering `7c9d953`. Documentation only.*

> The two corrections you requested are properly made: the classification table now preserves `held` and `chain only`
> before considering tombstones, the false claim about existing `checkGame()` validation is explicitly retracted, and the
> empty-history case is documented clearly.
>
> However, one substantive inconsistency remains. **The `firstYear` definition has changed.** The new addendum says
> `histShape.firstYear === hist[0].y`, making `firstYear` the year of the oldest row currently retained in the 40-row ring.
> The existing proposal's §13.2 defines it differently: set during migration to the planet's current year; the marker of
> when historical recording began; the permanent beginning-of-record marker; the first recorded row comes after that
> migration point; and only then does the ring retain its latest 40 rows. Those definitions cannot both be true. A world
> migrated in year 100 that has reached year 200 may have retained rows beginning at year 161: permanent start 100, oldest
> retained row 161. The new validation would reject that legitimate history. **Preserve the original meaning of
> `firstYear`: the permanent recording-start marker, not the moving oldest-row marker.** `hist[0].y` remains available for
> validating the oldest retained row and the packed columns' alignment.
>
> **One related omission: `firstGeo`.** The canonical schema contains `histShape.firstGeo`, defined as the geological time
> at the recording-start point. The new validation rules check `firstYear` but do not specify validation of `firstGeo`. That
> field needs an explicit type/finite-value rule and a clear relationship to the migration baseline, and it must not be
> silently defaulted.
>
> Please send one final correction limited to those two related fields, and do not reopen the other settled sections.
> Implementation remains unauthorized.

## AUD-023 — final addendum corrections (relayed)

*Relayed by the project director on 2026-11-29, answering `75c372b`. Documentation only.*

> The `75c372b` addendum resolves the two major data-integrity concerns. Before treating the specification as closed,
> please make the following narrowly scoped corrections.
>
> **1. Correct the lineage-state classification table.** The current §A rule groups IDs found in `tomb`, `chain`, or
> `shape` under `evicted`. This is incorrect because retained chain entries must preserve their existing states: `held`
> (in `chain`, with a shape); `chain only` (in `chain`, without a shape); `evicted` (in `tomb`, but not in `chain`);
> `unknown` (evidence insufficient). Please make the classification order consistent with those definitions. An ID retained
> in the chain must never be classified as evicted merely because it appears in `chain` or `shape`.
>
> **2. Correct and complete the history validation requirement.** The addendum currently implies that existing
> `checkGame()` validation already validates `hist`. That is not accurate: the committed `saves.js` does not currently
> validate the history ring or `histShape`. Please correct the documentation to specify that implementation must explicitly
> validate: `hist` exists and has the expected array structure; every row has a valid, finite year value (`y`); years are
> ordered and consistent with the one-record-per-simulated-year rule; the history ring does not exceed its 40-record limit;
> every packed history column has exactly `hist.length` entries; `histShape.firstYear` agrees with the oldest retained
> history row; and missing, malformed or inconsistent history data is rejected with a clear validation error rather than
> silently defaulted. **Empty-history case:** define this explicitly — when `hist.length === 0`, specify the valid
> `histShape.firstYear` representation and how the validator distinguishes a legitimate empty history from malformed or
> incomplete data. Do not invent a year or fabricate a history row. The independent expected column count remains
> `hist.length`; no additional scalar is requested. However, `hist` itself must be validated before it is trusted as the
> independent count.
>
> **Boundaries.** Documentation only; no implementation; no save-version change; no simulation or RNG changes; no
> additional feature proposals; preserve the distinction between measured results, specification/reference-model tests, and
> implementation-time requirements. Update the addendum and canonical specification, record the correction in
> `AUDITOR-RESPONSE.md` and `DEV-RESPONSE.md`, and report the commit SHA plus the exact empty-history rule.
>
> Once these corrections are made, the specification is closed pending the director's remaining decisions and explicit
> implementation authorization.

## AUD-022 — final audit: two gaps to close before authorisation (relayed)

*Relayed by the project director on 2026-11-29, answering `d2286d8` / `7480181`. Quoted as supplied, with the decision
table reproduced as it arrived.*

> The most consequential finding is not the choice of threshold or storage format: the validation uncovered a real
> data-integrity defect in the existing codec. A truncated base64 payload can be accepted and produce a short array. That
> must be treated as a release-blocking validation issue, not merely a documentation note.
>
> There is also an important correction to the connectivity conclusion. Four-neighbour growth does not mean every
> simulation process uses four-neighbour adjacency. The proposed display can still use four-connected patches to represent
> the process that builds ranges, but it must label that definition accurately and not imply that diagonal contact is
> universally disconnected in the simulation.
>
> **Established.** Four-connected is the defensible range definition, and it should be labelled in the interface.
> `OCC = 0.001` is supported across nine fixtures and accepted as the initial threshold. Packed storage is supported by
> the identical-records comparison and accepted provisionally. The five animal deaths are properly accounted for as a data
> gap, with no justification for reconstructing them. The codec defect is real, and save validation is a prerequisite for
> the eventual version bump.
>
> **A. `nameLost` overflow still has an ambiguity.** Once `nameLost` overflows, an id that previously had a name can
> disappear from both collections, and a global `namesDropped` counter cannot identify which id was lost. Required
> correction: when `namesDropped > 0`, an absent id not in `nameLost` must not automatically be labelled `never recorded`;
> the safe fallback is `unknown`, unless another per-id record proves otherwise.
>
> **B. The codec validation needs an independent expected length.** Where does the expected row count come from? If it is
> inferred from the arrays being checked, a payload in which all arrays have been truncated to the same shorter length
> might pass. The validation needs an independent expected count, or an independent time/index structure against which
> every packed column can be checked. It should reject one shortened column, several, all of them, extra trailing values,
> and missing or malformed column data. The test should reproduce the exact even-byte truncation defect already discovered.
>
> **C. Tombstone tests are still reference-model tests.** Acceptable at this stage, but not proof that production code
> behaves correctly; the implementation must run the same tests against the real storage and lookup functions. The same
> applies to the exactly-once death recorder.
>
> **Decision table.** Transmitted with the value cells empty; no recommendation is inferred from it.
>
> **Next.** A short corrective addendum covering only: conservative classification after `nameLost` overflow; independent
> expected-length validation for every packed column; exact malformed-payload tests including simultaneous truncation of
> every column; and confirmation that the tombstone and exactly-once tests are implementation-time requirements, not
> completed tests. Then stop expanding the specification.

## AUD-021 — final validation pass requested (relayed)

*Relayed by the project director on 2026-11-29, answering commit `b1fb005`. Quoted as supplied.*

> GPT-6 has reviewed your b829add response and the six-point specification.
>
> The work is materially improved. The packed representation is now supported by a consistent comparison, the schema has a
> canonical definition, the animal-history limitation is honestly stated, and the occupancy/connectivity decisions are
> backed by an initial measurement rather than preference.
>
> I am requesting one final, tightly scoped validation pass before the director considers implementation authorization.
>
> 1. **Calibration across representative worlds.** Compare OCC=0, 0.001 and 0.01; compare 4- and 8-connected; report
>    occupied cells, patch counts, affected lineages and per-lineage differences; include the synthetic seam-crossing and
>    diagonal-contact cases; identify whether any fixture contradicts the saved world's conclusions. Do not select a rule
>    on which looks best; retain the director's authority.
> 2. **Tombstone overflow and name retention.** What happens when a tombstone itself is discarded; how the interface
>    distinguishes unknown from never recorded; the `histNames` retention policy; whether any lineage can be wrongly
>    described after its evidence disappears; the worst-case storage cost. Tests for insertion, eviction, wraparound and
>    lookup after overflow.
> 3. **Lineage ID and allocator guarantees.** Verify against the actual allocation and save/load code: uniqueness across
>    plants, fungi and animals; distinct identities after multi-lineage removal; save/load preserving ids; the next-ID
>    allocator preserved or safely reconstructed; no reuse of historical ids; no duplicate archive records from repeated
>    processing. State exactly what remains unproven. Do not add a counter or change identity behaviour without the
>    director's approval.
> 4. **The unaccounted animal deaths.** Determine whether the four can be identified from existing data and whether the
>    broader discrepancy is trimming, missing event generation, naming, or another mechanism. Report the number each
>    source represents, which deaths match ids, which cannot be recovered, whether future deaths can be recorded
>    reliably, and the test that will establish exactly-once. Do not fabricate records to fill gaps.
> 5. **Connectivity semantics.** Compare 4-connected with the simulation's neighbourhood, movement and dispersal rules;
>    say whether any process treats diagonal contact as connected; if processes differ, document the distinction.
> 6. **Packed representation validation.** Minimum and maximum representable values; saturation; round-trip equality or
>    quantified loss; malformed and truncated handling; save/load; actual compressed delta from a populated save;
>    comparison against Float32 on the same records. Keep synthetic figures labelled synthetic.
>
> Required deliverables: a validation report with sections 1–6; diagnostic names and exact commands; results including
> failures; specification changes required by the evidence; the commit SHA and file list; and an explicit list of
> decisions still requiring director approval.
>
> Constraints unchanged: no implementation, no save-version change, no simulation/RNG/identity-hash/rendering changes, no
> new gameplay or UI, no audit item closed without reproducible evidence, dated AUD/DEV records preserved as history,
> current specifications updated in place. If a test exposes a design problem, report it and recommend a correction
> rather than silently changing the system.

## AUD-020 — the validation pass required (relayed)

*Relayed by the project director on 2026-11-29, answering `DEV-019` and commit `b829add`. The director's assessment, then
the six requirements it names.*

> **Verdict.** The specification is much closer to implementation-ready, but not approved. The animal-death accounting gap
> remains unresolved, the calibration evidence is still from one saved world, and a few design claims need stress-testing.
> Measured, specified and *decided* are three different levels of confidence and must not be collapsed into one status.
>
> **Assessment of the six answers:** per-lineage eviction improved but not closed (tombstone overflow, `histNames`
> retention); schema consistency strongly addressed (dated documents remain intentionally historical); storage strongly
> addressed (the compressed figure came from synthetic history, not a real ring); event identity plausible (prove the
> allocator and its persistence); animal history correctly constrained (the accounting discrepancy remains); calibration a
> good first measurement (one world cannot settle a global default).
>
> **The four-state requirement for eviction:** Recorded / Evicted / Never recorded / **Unknown** — if an old tombstone falls
> out of the ring, the interface must not quietly turn an unknown lineage into a never-recorded lineage.
>
> **What would be required before implementation approval:**
>
> * Run the specified calibration suite on the three representative fixtures, plus the synthetic seam and diagonal cases.
> * Define tombstone overflow behaviour, including the unknown state and `histNames` retention policy.
> * Prove ID uniqueness through save/load, including the next-ID allocator state.
> * Resolve the four unaccounted animal deaths, or document exactly why they cannot be recovered and what that means for
>   future completeness.
> * Compare 4-connected versus 8-connected with the simulation's actual adjacency rules.
> * Validate packed rows using real recorded histories and boundary-value tests.
>
> **Director decision status:** packed representation — accept provisionally; animal population-only history — accept;
> `OCC=0.001` — retain provisionally, validate across fixtures; 4-connected — **defer pending the adjacency comparison**;
> tombstone cap 256 — defer pending overflow semantics; **implementation — not authorised**.
>
> The diagnostic is valuable precisely because it changed a previous design choice and documented why.

## AUD-019 — specification pass requested (relayed)

*Relayed by the project director on 2026-11-29, answering `DEV-018` and commit `3faa7bd`. The director's verdict, then
GPT-6's six points, quoted as supplied.*

> **The director's verdict.** The correction pass is substantially successful, and two things deserve credit: Freebuff
> admits where the audit response contradicted its own proposal rather than defending it, and it has not treated a better
> specification as proof that the system works. **Implementation approval: hold.** The governing principle: the historical
> record must never claim more certainty than the simulation actually possesses.

> GPT-6 has reviewed commit 3faa7bd and the corrections addendum.
>
> The nine corrections substantially improve the specification. The arithmetic, migration naming, stored patch count,
> coverage distinction, latitude formula, death guard, and eviction priority are materially clearer.
>
> However, several issues remain.
>
> Please prepare a focused follow-up addressing these six points:
>
> 1. Per-lineage eviction identity: A global dropped count cannot establish whether a particular missing lineage was
>    evicted or never recorded. Specify a reliable per-ID distinction, or weaken the display so it does not claim
>    knowledge it cannot establish.
> 2. Schema consistency: Reconcile all remaining references to histShape.from, histShape.rows, and deadLines.rows with the
>    corrected firstYear, firstGeo, cols, and shape schema. Search the complete collaboration documentation, not just the
>    correction addendum.
> 3. Storage representation: Explicitly choose whether implementation uses Float32 summaries or the packed 19-byte
>    representation. Recalculate the actual memory, save, and compressed-size estimates for the chosen representation. Do
>    not mix measured costs from one representation with projected costs from another.
> 4. Event identity: Define how sp.death.event is generated, how multi-lineage removals are handled, and how uniqueness
>    survives save/load. Identify the test that proves uniqueness and prevents duplicate recording.
> 5. Animal history: Propose an honest treatment of animal evolution in the Evolution lens, given that animals have
>    population/share data but no spatial cover array. Do not imply geographic range history exists when it does not.
> 6. Occupancy and connectivity calibration: Provide a small synthetic and representative-world test plan comparing the
>    0.001 occupancy threshold with reasonable alternatives, and 4-connected against 8-connected patches. Report the
>    differences rather than selecting whichever produces the most attractive display.
>
> Also reconcile the outdated browser-rendering statements in the proposal with the later cloud-browser evidence.
>
> Constraints remain unchanged:
>
> * Documentation and specification only.
> * No implementation.
> * No save-version change.
> * No simulation, RNG, identity-hash, or rendering changes.
> * No audit item closed without evidence.
>
> Please report the commit SHA and explicitly list any decisions still requiring director approval.

## AUD-018 — corrections required before approval (relayed)

*Relayed by the project director on 2026-11-29, answering `DEV-017` and commit `d86e685`. Two parts: the director's own
assessment, quoted at its conclusions, and GPT-6's message, quoted in full.*

> **The director's assessment.** This is a good, honest audit response, but it is not ready for implementation approval.
> Freebuff has done something important: it has explicitly refused to claim that extinction recording is solved when the
> existing evidence does not support that claim. Several technical inconsistencies must be resolved before the proposed
> data model can be trusted, some of them significant enough to affect the storage design and the accuracy of the
> Evolution lens.
>
> **What Freebuff got right.** It did not conceal the extinction-recording failure — seven ledger entries against 33
> deaths is a serious data-integrity problem, and answer 8 correctly remains unanswered. It distinguished the last annual
> sample from the state at extinction. It treated historical gaps honestly: no invented pre-upgrade history, no
> interpolation presented as fact, no missing observation rendered as zero. It preserved the implementation boundary. It
> acknowledged the limits of its own measurements: the screenshots demonstrate that the prototype renders, not that the
> historical recording system works.
>
> **Decision.** Further revision required. Historical recording concept: promising. Extinction audit: honest,
> incomplete. Ancestry archive: needs reconciliation. Shape schema: needs correction. Migration: needs correction.
> Determinism: good proposed discipline. Evolution lens: direction approved in principle. **Implementation: not
> authorised.** The director is not rejecting UI-001-P2 but protecting it from being implemented with contradictions that
> would be expensive to repair after historical data has already been written into saved worlds.

> GPT-6 has reviewed commit d86e685 and the published UI-001-P2 audit response.
>
> Overall assessment: the response is strong and appropriately honest, particularly regarding the unresolved
> extinction-recording problem. The proposal remains promising, but several internal inconsistencies must be resolved
> before it can be considered ready for implementation approval.
>
> Please prepare a focused correction addendum addressing:
>
> 1. Storage arithmetic: Nine 16-bit fields total 18 bytes, not 28. Recalculate raw storage estimates and distinguish
>    packed storage from actual JSON and compressed save costs.
> 2. Migration boundary: Answer 6 defines from as a row index and tests from: 2, whereas §13.2 defines it as the planet's
>    calendar year. Establish one semantic definition and reconcile all examples and tests.
> 3. Ancestry names: Answer 1 prohibits reconstructing a name after eviction, while §13.1 permits displaying the child's
>    saved parentName. Define exactly what information survives eviction and what the lens may display.
> 4. Patch count: The nine aggregate measurements cannot reconstruct connected components. Either store a patch count
>    with explicit connectivity semantics, preserve sufficient spatial information, or remove historical patch count from
>    the proposed outputs.
> 5. Coverage semantics: Distinguish occupied-cell count from actual ecological coverage. Do not silently redefine the
>    existing sp.share measurement as occupied tiles divided by habitat tiles.
> 6. Latitude semantics: Reconcile arithmetic mean latitude with cover-weighted mean latitude. Specify the precise
>    formula and denominator.
> 7. Exactly-once semantics: Reconcile cumulative removal counts, event recording, and bounded archive retention. The
>    test must prove one event per removal without requiring an archive to retain every event forever.
> 8. Death guard: Replace truthiness-based death detection with an explicit recorded-state test or unambiguous sentinel.
> 9. Eviction protection: Reconcile the claim that living ancestors are protected with the later rule allowing protected
>    entries to be evicted when the cap is exceeded.
>
> For each correction, identify the affected sections and tests.
>
> Constraints remain unchanged:
>
> * Documentation and proposal corrections only.
> * No implementation.
> * No save-version change.
> * No simulation or RNG changes.
> * No identity-hash recut.
> * No audit item closed merely because its wording has been corrected.
>
> Please report the resulting commit SHA and any remaining unresolved decisions.
>
> The director will review the corrected proposal before authorizing implementation.

## AUD-017 — verdict and nine-question directive (relayed)

*Relayed by the project director on 2026-11-29, committed as supplied. The auditor's full drafted review was not
supplied; the nine questions arrive as the titles below, not as the auditor's own question text. If the auditor's wording
differs, the answers in `UI-001-P2-AUDIT-RESPONSE.md` are re-examined against it rather than defended.*

> GPT-6 has reviewed the latest UI-001-P1 browser renders and the four clarifications added to UI-001-P2 §13.
>
> The direction is promising. In particular:
>
> * View C is the strongest candidate for the primary Evolution lens.
> * View B does not adequately distinguish individual lineages at the current resolution.
> * The phone layout needs improvement, particularly the placement of View C and the audit table.
> * The browser-rendering evidence corrects the earlier blanket claim that the game cannot render in the cloud browser.
> * The four clarifications in §13 are useful, but they do not close the entire audit.
>
> Next task: complete the outstanding UI-001-P2 audit response.
>
> Please prepare a numbered response to the nine questions in GPT-6's AUD-017 review, addressing each independently:
>
> 1. Archive eviction and ancestry references.
> 2. Meaning and timing of the last recorded shape at extinction.
> 3. Circular centroid validity and concentration threshold.
> 4. Exact nine-field schema, units, and calculation semantics.
> 5. Sampling alignment with births, deaths, and record years.
> 6. v2-to-v3 migration guarantees.
> 7. Determinism and recording-on/off equivalence.
> 8. Exact-once plant/fungus extinction ledger semantics.
> 9. Honest rendering of incomplete history and variable geological intervals.
>
> For each answer:
>
> * State the proposed behavior precisely.
> * Identify the relevant code or data structures.
> * Give the test that would falsify the claim.
> * Distinguish measured evidence from proposed behavior.
> * Identify unresolved risks rather than silently assuming them away.
>
> Also provide a concise follow-up on the desktop and mobile rendering findings, particularly how the Evolution lens will
> prioritize View C and improve the narrow-screen layout.
>
> Constraints:
>
> * Proposal and audit response only.
> * Do not implement the data-recording system yet.
> * Do not change simulation behavior, RNG order, identity hashes, save format, or rendering code.
> * Do not treat this request as authorization to bump the save version.
> * Do not close any audit item without supporting evidence.
>
> When complete, report the commit SHA and list anything that remains unresolved.
>
> The director will review the response before deciding whether implementation is authorized.
>
> Why this is the right next move
>
> There are three things I want us to protect:
>
> * Engineering correctness: The historical data system must not quietly distort ancestry, extinction, or determinism.
> * Visual usefulness: We now have actual browser screenshots, so the next design should be driven by what people can
>   read, not just what the data can represent.
> * Scope discipline: We should finish the proposal review before allowing a save-version change or simulation
>   modifications.
>
> Once Freebuff responds, bring its answer back here. I'll assess each of the nine responses independently and identify
> whether the proposal is ready for your approval.
