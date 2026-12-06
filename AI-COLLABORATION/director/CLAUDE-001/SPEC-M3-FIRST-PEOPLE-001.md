# SPEC-M3-FIRST-PEOPLE-001 — First playable people (r4)

**Archive record**

| Field | Value |
|---|---|
| Document | SPEC-M3-FIRST-PEOPLE-001 — the M3 slice and its playable acceptance contract |
| Path | `AI-COLLABORATION/director/CLAUDE-001/SPEC-M3-FIRST-PEOPLE-001.md` (branch `director/claude-001-induction`) |
| Revision | **r4** — resolves AUD-D212 M3-R3-A01/A02 (§5.1, §5.2, §9); r3 resolved AUD-D211 M3-R2-A01…A04; r2 resolved AUD-D205 M3-F01…F18. Earlier revisions are retrievable through Git |
| Implementation concerned | none; source references are to main `819987d` (code identical to `5f2b6a9`) |
| Inputs | TRAJECTORY-001 M3 (DIR-D193); GPT question-AI constraints; DIR-D195(d); GOD-GAME-RESEARCH-001 disposition (DIR-D204); AUD-D205 |
| Approval status | **FROZEN at r4 (AUD-D216/D217, DIR-D218; content blob `7bccdebc`, §15 adds GPT's binding interpretations only). Authorizes no implementation.** M3 follows the M1 pin and its M2 dependencies (§9) |
| Outstanding | The fixture inventory (§7) is approved as read-only work and not yet run; ceilings (§8) are frozen as a procedure, not yet as numbers |

---

## 1. What M3 must prove

From a mature fixture, the Owner on his iPhone **follows one inhabitant, sees an advance and its Why?, asks a question and gets an answer true to the inhabitant's state, saves and returns to a changed place**; a first-time tester plays the slice (UX-02); resource and frame ceilings hold.

*The AI is the communication; the evolved neural network is the brain.* A claim is never stronger than the state behind it. Asking writes nothing. A question is not a discovery.

## 2. Inventory and its qualifications (source-read at `819987d`, audited in AUD-D205)

| Need | Module | What it owns | Qualification carried into the contract |
|---|---|---|---|
| Settlement | `society.js`, `town.js` | build records; deterministic layout | `town.js:46–50` draws a size-estimated house count when `st.homes` is empty (M3-F07, §5.3) |
| Houses, works | `buildings.js`, `works.js` | house records (style, occupancy, decay, owner); works as levels and records | no per-house id; a work level is not one building (M3-F07) |
| Named cast | `persons.js` | individual brains, decisions, goals, memories; ids from `P.personSeq` | cast members can be removed (people stops qualifying, death, bound); removal ≠ death (M3-F02) |
| Kept lives | `lives.js` | persisted biographies advanced by life-year rules and a separate stream; ids from `P.lifeSeq`; past reconstructed at follow (`lives.js:51–55`) | brain is stored, but yearly events are rule-driven, not neural (M3-F03); pre-follow history is reconstruction (M3-F05) |
| Drawn folk | `folk.js` | deterministic samples from settlement records | presentation only; never population (M3-F01 note) |
| Skills | `culture.js` | 31 skills; `check(sp, id, known)` is the single eligibility rule | eligibility only; known, active learning and loss come from state (M3-F15) |
| Communication | `speech.js` | deterministic thoughts → weighted acts → words; `ask`, `reply`, `questions`, `replyDyn` | inputs are close-up animal shapes (M3-F12); some templates outrun their evidence (M3-F13); `replyDyn` can write first-person text for a non-speaker (M3-F14) |
| Existing question UI | `closeview.js:143–153` | calls `Lives.spoken()` (writes kept-life memory) and offers an external voice URL | **M3-F11 P1:** the new surface must not call either |
| History | `ledger.js`, `chronicle.js`, personal records | ledger ids, bounded retention (`ledger.js:41–57`); personal events as year, age, kind, text | personal events have no ledger id by default (M3-F16) |
| Why? | `insight.js` | explanations per subject | person subjects to be verified against §5.1 identities |

## 3. Who the inhabitants are (D-M3-01, approved with conditions)

Three kinds of representation, never summed:

- **Settlement population** — the authoritative count (population and household model; SETTLE in M2).
- **Named cast** (`persons.js`) — persistent individual brains, decisions, goals, memories.
- **Kept lives** (`lives.js`) — persisted biographies the player chose to follow.
- **Drawn folk** (`folk.js`) — representative presentation, not population.

Cast and kept lives are people *within* the population. No new agent class in M3.

The card states which kind a person is. It claims neural causation only where the decision path used that individual's network (cast decisions); a kept life's marriage, trade or move is described as what happened in its life, not as a brain decision (M3-F03).

## 4. The slice

1. **Arrive.** Select a settlement; the town view draws its recorded houses and works through the mapping in §5.3.
2. **Meet.** Select a cast member, or press **Follow** on a drawn inhabitant (§5.2). The card shows name, kind, role or trade, and the **current recorded activity, goal or role with its provenance** (M3-F12): never an invented present action.
3. **Understand.** The skill view shows each skill in the chain as known (with quality), developing (actual learning target and progress), available (unknown, eligible, not the active target), or blocked (exact `culture.check` reasons); a retained loss is shown as history beside the current state (M3-F15).
4. **Ask.** The player picks from a bounded question catalogue (§6). Answers come through a read-only subject adapter. Nothing is written.
5. **Witness.** The world runs; if the people gains a skill it is through the simulation's own rule; card, skill view, Why? and ledger agree. If no advance happens in the window, the run reports it.
6. **Return.** Save, reload, come back later: the same subjects resolve (§5.1); the settlement resolves to its current recorded houses and works (no per-house continuity promise, D-M3-03); change is accounted for by completed steps and recorded history.

## 5. Contracts

### 5.1 Identity (M3-F01, M3-F02)

A subject identity is typed and world-scoped: **world / planet / kind / [owner] / local id**, with kind ∈ {settlement, cast-person, kept-life, skill, event}. **Owner (M3-R2-A02)** is required where the local id is not unique on its own: for a skill it is the knowledge owner the culture model actually keys knowledge by (lineage, or its equivalent — confirmed in the §7 inventory). Pottery owned by lineage 3 never resolves to lineage 5's pottery. Numeric ids alone are never a subject (a cast 7 and a kept life 7 are different people). The serialized form is chosen in the build; display names, renderer indices and array positions are never identities. The identity survives body selection, navigation, export, import, save and reload.

Resolution has five outcomes, each shown truthfully: **living record** (inspect) · **recorded death** (show it) · **retained historical reference** (show what is kept) · **record no longer retained** (fate unavailable) · **never recorded** (no claim the person existed). A cast member who disappeared without a recorded death resolves to "record no longer retained", never to death. No new universal archive unless the fixture needs it.

**Evidence for "no longer retained" vs "never recorded" (M3-R2-A01, corrected by M3-R3-A01).** An absent record proves neither, and an allocator alone proves neither. `P.lifeSeq` is **pre-increment** (`persons.js:264`, `lives.js:45`: `id: (P.lifeSeq = (P.lifeSeq || 0) + 1)`): it holds the *last allocated* id, not the next. An allocated id is not proof of a committed record either (candidates can be generated and discarded; counters can be migrated). So:
- **never recorded** only when the local id is greater than the kind's persisted last-allocated counter (an id that was never handed out), or is not a valid id for that kind at all;
- **record no longer retained** only when per-kind evidence shows the id was **committed** (for example a retained reference to it in settlement history, a kept life's links, or a counted death) and the record is now gone;
- **provenance unavailable** in every other case, including an id at or below the counter with no committed-record evidence, legacy saves without a trustworthy counter, and allocation gaps.
The §7 inventory records, per kind, the allocator's exact semantics and which committed-record evidence exists. No kind gains an archive for this.

**World and planet tokens (M3-R2-A02).** The *world* and *planet* parts are persisted tokens, not seeds or array positions:
- New world, seed replacement, restart of a planet → a new token (a new planet token for a planet restart; a new world token for a new system).
- Save/reload and export/import carry the token unchanged; re-importing the same file restores the same identities, deliberately.
- A save from before tokens existed is given tokens on first load, persisted at its next save; no older reference can exist to break.
- A reference whose world or planet token differs from the current one resolves to "belongs to another world" and is refused. It is never resolved by matching local numbers.

### 5.2 Follow (D-M3-02; M3-F04, F05, F06)

Follow is a declared player action. **Allowed writes: `P.lives`, `P.lifeSeq`.** Nothing else, including no ledger entry. Repeating Follow on a person already kept does nothing (idempotent). A follow refused at capacity writes nothing and does not advance `P.lifeSeq`.

**Association (M3-R2-A03).** Follow is offered only on a subject with a persistent identity: a cast person (directly, or through the drawn figure that represents it) or a kept life. A drawn figure with no persistent record behind it offers no Follow. Following a cast person writes a kept life that records the cast identity it came from. From then on the two are **one person**: Follow on that cast person, through any figure, after any navigation or reload, resolves to the existing kept life and writes nothing. The cast card links to the kept life, and no view presents them as two people.

**Authority (M3-R3-A02).** Linking two records is not enough to keep them consistent, so authority is declared per fact. For a kept life associated with a cast person, **the cast record is authoritative** for life status (alive/dead and cause), location (settlement), age and current role. The associated kept life is an **observational biography** of that person: it records what the player saw and what the cast record did, and it does **not** run its own mortality, migration, marriage or illness rules for that person (`lives.js` annual rules apply only to kept lives with no cast association). If the cast person dies or moves, the biography records it on the next annual pass; it never contradicts it. A kept life with no cast association keeps today's `lives.js` behaviour. No agent-system rewrite: this is a guard in the annual update plus a read of the cast record.

The kept life's chronology marks provenance: events before the follow (from `since` back) are **reconstructed** from retained settlement history and life-year rules ("Before you began following"); events after are the model's own continuation.

Purity is checked twice: immediately (world fingerprint and RNG words equal except the allowed fields), and **after enough completed steps for `Lives.year()` to run** against an unfollowed control at matched completed transactions. Differences must stay inside the kept-life boundary (the life's own record and its own stream); shared planet RNG, population and unrelated history must match. The check spans **at least three `Lives.year()` exposures with a save/reload between two of them**, not only the first (M3-R2-A03). This check depends on the accepted scheduler fix (§9).

### 5.3 Town presentation (D-M3-03; M3-F07)

For the selected fixture: each drawn house corresponds to a recorded house, with empty, decayed and ruined states kept distinct; no size-estimated fallback house is drawn as recorded (an empty `st.homes` draws no substitute settlement); decoration is visually distinct from structures; each public-work level maps to visible structures through one stated rule. Per-house identity is not required.

### 5.4 Knowledge view (M3-F08, F09, F15)

| State | Source |
|---|---|
| Known, with quality | the lineage's skill state and stored quality |
| Developing, with progress | the actual learning target and progress |
| Available | unknown and eligible by `culture.check`, not the active target |
| Blocked, with reasons | `culture.check` reasons |
| Previously lost | retained historical evidence, shown beside the current state |

`Culture.outlook()` (hypothetical reachability) is never shown as current state. No second prerequisite graph in presentation code. Browsing draws no RNG.

Chain: **tools → fire → pottery**. `tools` needs a positive holding capability; `fire` needs tools, land, grip, brain and air; `pottery` needs fire and `hands`, which is `grasp ≥ 0.5`: hands, trunks, grasping arms and grasping tails all qualify. If fire is unsuitable in the fixture, another real `after` chain from the 31 skills is chosen and described accurately; there is no tools → shelter chain (shelter has `after: []`).

### 5.5 Persistence and retention (M3-F16, M3-F17)

Kept lives, the cast, settlement records and their identities round-trip together; old saves open under the existing migration rules. Chronology distinguishes **personal records**, **linked world events** (resolve to the right event and subject), **reconstructed biography**, and **unavailable detail**. A link whose ledger event was pruned resolves to "history no longer retained", never to a newer event. No ledger links are invented.

## 6. The question surface (D-M3-06; M3-F11…F14)

**Boundary:** selected subject (typed identity) → individual brain (thoughts, temperament, decisions) → owned knowledge (personal records, permitted shared facts) → deterministic communication (`speech.js` through a read-only adapter) → answer. No implicit write-back: no teaching, no memory creation (the M3 surface never calls `Lives.spoken()`), no authoritative RNG, no research progress, no ledger entry. No external voice URL, no network.

**Subject adapter.** Builds the speech inputs from the persistent record without fabricating hunger, energy or senses that are not recorded, without passing lineage memory off as personal memory, without inventing a current activity, and without presenting a population tendency as this person's decision.

**Bounded catalogue.** Only answer routes that meet this table enter M3. **Each exposed route also declares, in the adapter (M3-R2-A04), its evidence source (the record fields it may read, all inside the subject's owned knowledge) and its capability requirement (language for a verbal answer; otherwise the non-verbal form).** A route that would need to read world state outside that boundary is not exposed:

| Knowledge category | Permitted answer form |
|---|---|
| Recorded personal experience | first-person recollection |
| Current recorded state | present-state statement |
| Shared lineage knowledge | what their people know |
| Retained settlement history | what happened in their community |
| Disposition inferred from the brain | qualified ("I tend to…", "I think…") |
| Missing evidence | "I don't know" |

Templates that state a historical act from a disposition (e.g. `speech.js:1074–1098`) are excluded or re-worded as qualified dispositions in the adapter; no broad speech rewrite.

**Non-speakers.** A subject without language is shown as a non-verbal response (gesture, call, urge), never as a fluent first-person sentence, on every route including `replyDyn`. Evidence for this may come from a separate capability fixture; the main slice need not contain every stage (M3-F14).

## 7. Fixture inventory (D-M3-05; M3-F10) — read-only, approved

For each candidate (`settled`, `realms`, `mature`): exact source and fixture hash; settlement and lineage identity; known skills and quality; current learning target and progress; `culture.check` output for the chain; geological pace and clock state; **completed steps to the next advance in a reproducible baseline continuation**; the ledger record of the last advance; cast and kept-life counts and capacities; recorded houses and works. A fixture qualifies only if an advance in the chain occurs within the slice's playable window by the model's own rules. No acceleration, no `teach()`, no edited knowledge. If none qualifies, report it and choose another real advancement. A labelled seeded fixture is acceptable; a fabricated discovery is not. The scheduler fix must be in place before the multi-world fixtures are measured; a single-world fixture is not chosen to hide EP-B-F01.

## 8. Ceilings (M3-F17, M3-F18)

Scopes measured separately: cast per lineage, settlement and system; active kept lives per planet and system (`lives.MAXLIVE` = 4 active per planet); archived kept lives in total; presentation inhabitants visible and resident; resident brain storage; chronology storage; renderer allocations across town entry, revisits and disposal; save-size growth over a long continuation. Existing model limits are not raised to fill a sparse-looking town; presentation density is separate from agent density.

**Procedure, frozen before numbers:** phone model, OS and browser version, device state (charge, power mode, temperature), fixture and view, test duration, clock speed, frame sample count and percentiles (p50, p95, p99, max), cold and warm entry definitions, repeated-visit protocol. Where Safari offers no heap figure, use resource counts and save-byte growth; no invented memory numbers. A leaking mutant qualifies only if it crosses the frozen ceiling within the protocol.

## 9. Acceptance contract — automated checks with negative controls, plus UX-02

| ID | Contract | Discriminating control |
|---|---|---|
| S3-A01 | Settlement resolves; recorded houses and works map to the view (empty, decayed, ruined distinct); no synthetic fallback presented as recorded | omit, duplicate or substitute a presentation record while the model is unchanged |
| S3-A02 | Typed identities survive navigation, export/import, save/reload and matched continuation; missing and dead identities resolve to the right one of the **six states** (five outcomes + *provenance unavailable*), and a reference from another world is refused; controls at the counter boundary (id = last allocated), above it, invalid ids, an allocation gap and a legacy save | swap identities, or bind a card to a same-number subject of another kind |
| S3-A03 | A kept life advances through its annual cycle without input | suppress the yearly update after a proven eligible annual boundary |
| S3-A04 | Settlement population reconciles with the accepted SETTLE model; cast and kept lives are within it | double-count a represented inhabitant, or create population by following |
| S3-A05 | Known, developing, available and blocked derive from state and `culture.check`; loss qualified; a valid low-grasp anatomy correctly shows pottery blocked (a **capability contrast**, which passes) | a display state or reason that differs from the authoritative result (fails) |
| S3-A06 | A real advance with the views closed; reopening shows the same skill and retained event | display-only unlock with no state or event |
| S3-A07 | Correct subject and permitted evidence on every exposed route, covering personal experience, shared lineage knowledge, settlement history, missing evidence and a non-verbal subject; unknown stays unknown; non-speakers never appear to speak | wrong-subject binding; an unsupported fact inserted; fluent text from a non-speaker; **omniscience control: a fact true elsewhere in the world (another lineage's skill, another settlement's event) but outside the subject's knowledge must give "I don't know"; a planted adapter that reads world state directly must fail** |
| S3-A08 | Every M3 question and browsing route on a paused world: save identity, RNG words and a 48-step continuation unchanged | a real authoritative write on the route; separately, a `Lives.spoken()` call |
| S3-A09 | Follow writes only `P.lives` and `P.lifeSeq`; repeat, re-represented and capacity-refused follows write nothing, across navigation and reload; across ≥3 `Lives.year()` exposures with a reload between, unrelated continuation matches an unfollowed control | an RNG draw or other world write in follow; a duplicate kept life after reload; a cast person and its kept life shown as two people; **contradictory associated records** (cast dead or moved while its biography shows alive or elsewhere, or the biography rolling its own death or migration) |
| S3-A10 | Chronology separates personal, linked, reconstructed and unavailable; real links resolve | a fabricated link, a wrong death attribution, or false provenance |
| S3-A11 | Ceilings pass under the §8 procedure | a bounded over-budget or leaking mutant |
| S3-A12 | UX-02 with the approved replacement sheet: neutral session, enjoyment, recall and voluntary return separate | — (observational, never a score) |

Requirements already satisfied on the pre-M3 main get positive baseline credit; each oracle must still reject its planted fault. **Exit:** S3-A01…A11 at the exact candidate pin on qualified Linux and Windows at both widths; the Owner's iPhone session covers §1; UX-02 done; full model and page tiers at the integration pin (never a `--changed` run).

## 10. Dependencies and order

M1 pin → SETTLE conservation → **EXEC-PARITY with EP-B-F01/F02 corrected and qualified** (SYSTEM-STEP-ATOMICITY-001) → persistent-agent identity and resource contracts → fixture inventory (§7) → this spec accepted → acceptance harness qualified (tests first, planted controls) → M3 build on Director authorization (Freebuff: town view, card, skill view, question surface; Codex: identity, purity and ceilings; Abacus: evidence).

## 11. Out of scope

Free text; any LLM or external voice; inhabitants generating their own questions; teaching, befriending or directing from the question surface (a remembered conversation would be a separate declared interaction, later); new agent classes; per-house identity; raising model limits for density; terrain composition, new currencies, expeditions, inter-society migration, ruins and fossils (M4+); a second skill list; any change to M1 acceptance.

## 12. Finding map (AUD-D205 → r2)

F01 §5.1 · F02 §5.1 · F03 §3 · F04 §5.2 · F05 §5.2 · F06 §5.2 · F07 §5.3 · F08 §5.4, S3-A05 · F09 §5.4 · F10 §7 · **F11 §6, S3-A08** · F12 §4.2, §6 · F13 §6 · F14 §6, S3-A07 · F15 §5.4 · F16 §5.5 · F17 §8 · F18 §8.

## 13. AUD-D211 clarifications → r3
M3-R2-A01 §5.1 (high-water evidence; *provenance unavailable*) · M3-R2-A02 §5.1 (skill owner; world/planet tokens across migration, export/import, seed and world replacement) · M3-R2-A03 §5.2 (association rule; ≥3 annual exposures with reload), S3-A09 · M3-R2-A04 §6 (per-route evidence and capability), S3-A07 (category coverage; omniscience control). S3-A01…A12 retained. No scope change.

## 14. AUD-D212 conditions → r4
M3-R3-A01 §5.1 (pre-increment counter; allocation ≠ committed; three-way rule with *provenance unavailable* as default), S3-A02 (six states, foreign-world refusal, boundary/gap/invalid/legacy controls) · M3-R3-A02 §5.2 (cast authoritative for status, location, age, role; associated kept life is an observational biography with no own mortality/migration), S3-A09 (contradiction control). No scope change.

## 15. Freeze record and binding implementation interpretations (AUD-D216/D217)
Frozen at r4 (director `88acc4c`). These follow from §5.1/§5.2 and bind the implementation; they add no scope:
1. **Disappearance is not death.** If the authoritative cast record disappears without recorded mortality (e.g. `persons.js:373–377` drops a people from the cast system), the associated biography reports current status unavailable.
2. **Current state over snapshots.** The card never shows a stale biography location or life status as current while waiting for an annual pass; it reads the cast record.
3. **Reconstruction stays reconstruction.** Pre-Follow history never invents specific marriages, deaths or accomplishments presented as the person's recorded experience.
4. **Attributable death only.** A death counts as identity evidence only when attributable to that individual; an aggregate mortality count is not.
`Persons.year()` precedes `Lives.year()` (`society.js:1755–1760`), so the biography observes the cast change in the same annual pass. Remaining before implementation: M1 pin, M2 dependencies (SETTLE, EXEC-PARITY, persistent identity/resource contracts), fixture inventory and numeric ceilings, tests-first harness, Director authorization.
