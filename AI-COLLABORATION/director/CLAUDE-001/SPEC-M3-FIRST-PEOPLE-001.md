# SPEC-M3-FIRST-PEOPLE-001 — First playable people (draft r1)

**Archive record**

| Field | Value |
|---|---|
| Document | SPEC-M3-FIRST-PEOPLE-001 — the M3 slice and its playable acceptance contract |
| Path | `AI-COLLABORATION/director/CLAUDE-001/SPEC-M3-FIRST-PEOPLE-001.md` (branch `director/claude-001-induction`) |
| Revision | r1 — first draft, for GPT-6.2 audit |
| Implementation concerned | none yet; written against main `819987d` (code identical to `b2cf4ea`) |
| Inputs | TRAJECTORY-001 M3 row (DIR-D193); GPT question-AI constraints (handover §5); GPT DIR-D195(d) smallest slice; GOD-GAME-RESEARCH-001 disposition (DIR-D204) |
| Approval status | **Draft specification. Authorizes no implementation.** M3 starts after the M1 pin and the M2 contracts it depends on (§7) |
| Outstanding | Decisions D-M3-01…D-M3-06 (§4); the inventory in §2 is source-read, not yet run against a fixture |

---

## 1. What M3 must prove

From TRAJECTORY-001 (amended DIR-D193): from a mature fixture world, the Owner on his iPhone **follows one inhabitant, sees an advance and its Why?, asks a question and gets an answer true to the inhabitant's state, saves and returns to a changed place**; a first-time tester (UX-02) plays the slice; agent count and frame time stay inside measured ceilings.

The Owner's framing governs the question AI: *the AI is the communication; the evolved neural network is the brain.* Answers come from the individual's stats, history and brain. Asking writes nothing unless the player chooses to act. A question is never a discovery.

## 2. Inventory: what the game already owns (source-read at `819987d`)

M3 is mostly connection, identity and proof, not new systems. The table is the starting point; each "gap" is a spec obligation, not a guess about how to fill it.

| Need | Existing module | What it owns today | Authority | Gap for M3 |
|---|---|---|---|---|
| Settlement | `society.js` (records), `town.js` (drawing) | the list of what was built, when, why and how big the place was; the layout is drawn from a seed | records authoritative; layout presentation | stable settlement id across views and save/reload must be shown, not assumed |
| Buildings | `buildings.js` | houses as records per settlement: style, occupancy, decay; architecture evolves from skills, materials and needs; `works.js` adds public works (walls, granaries, roads, temples) paid from a treasury | authoritative records | a house has no individual id today (D-M3-03); the town view must draw exactly the recorded houses |
| Named persons | `persons.js` | a small cast per settled, speaking people (ruler, heir, rival, maker, keeper, war leader, voice of the poor, elder) with an individually varied copy of the kind's brain, memories, goal, bonds, grudges; decisions are the brain's answer to a situation shown through its senses | authoritative, saved | cast size is bounded by design; whether that is the M3 agent set or only part of it is D-M3-01 |
| Ordinary inhabitants | `folk.js`, `lives.js` | folk are drawn fresh each look (presentation); **following one makes it a kept life** (`P.lives`, saved) that goes on year by year: trade, marriage, children, famine, war, flight, craft, death, each with an age; remembers being spoken to | folk presentation; lives authoritative once followed | following creates a record, so it is an observation that writes state (D-M3-02) |
| Brain and temperament | `sim.js` BRAIN, `mind.js` | each kind's evolved network; `mind.temperament()` compares an individual's brain with its lineage's | authoritative | none for M3 |
| Skills | `culture.js` | 31 skills with yes/no and graded requirements; `check(sp, id, known)` returns why a lineage can or cannot learn a skill now; holding a tool is graded across hands, feet, mouth, beak, trunk or grasping tail | authoritative rule, single source | known/developing/blocked/lost states and the unit of knowledge (lineage, people, person) must be read from state, not re-derived by the view |
| Question AI | `speech.js` | the communication AI: thoughts from the animal's real facts, weighted by its own brain, turned into speech acts fitted to its abilities, built into words in its people's language; `ask`, `reply`, `questions`; deterministic (same state, same words) | read path presentation; **`teach` exists in the same module** | prove that asking never reaches `teach`, a memory write, an RNG draw or a ledger entry (S3-A08) |
| Why? | `insight.js`, WHY-SUBJECT (merged `bad45ff`) | explanations per subject; `why`, `lineage`, `fate`, `lostLines` | read-only | person and settlement subjects must resolve to the same ids the card shows |
| Memory and history | `memory.js`, `chronicle.js`, ledger | a people's memories (fear, grief, pride, lesson) that fade; chronicle and ledger entries | authoritative | event ids must be linkable from a person's chronology |
| Save and return | `saves.js`, `v_continue` | complete identity round trips; continuation proven for 192 steps | authoritative | must cover `P.lives`, the persons cast and the settlement records together (S3-A02) |

## 3. The slice

One mature fixture, one settlement, a bounded set of people, one advancement chain, one question surface, coherent views and a safe return. Nothing else.

1. **Enter a settlement.** From the globe or map, select a settlement. The town view draws exactly its recorded houses and works. Inhabitants visible near the player are labelled as drawn folk unless they are cast members or kept lives.
2. **Meet someone.** Select a cast member or follow an ordinary inhabitant (subject to D-M3-02). A card shows name, role or trade, what they are doing now and one reason, read from their record. A second surface shows a bounded chronology (events with ages and links), known skills, bonds and temperament relative to their kind.
3. **See the knowledge.** A skill view for the person's people shows each skill as known, developing, blocked (with the exact reasons from `culture.check`) or lost (if the state records loss). Anatomy is visible in the reasons: this people holds tools in its mouth, so fine work is blocked.
4. **Ask.** The player picks from the questions `speech.questions` offers for this subject (no free text in M3). The answer comes from `speech.ask`/`reply` on the subject's real thoughts. A subject that doesn't know says so. A people without language answers with an urge, not a sentence. Asking writes nothing.
5. **Watch an advance.** With the views closed or open, the world runs at a chosen speed. If the people gains a skill, it happens through the simulation's own rule; the card, the skill view, Why? and the ledger then agree. If no advance happens within the window, the run reports that; nothing is injected.
6. **Leave and return.** Save, reload, come back after more world time. The same people, houses and kept lives are there with the same ids; what changed is accounted for by completed steps and recorded history.

## 4. Decisions needed before the build

| ID | Question | Director's proposed answer |
|---|---|---|
| D-M3-01 | Which agents are "the inhabitants" for M3: the persons cast only, cast plus kept lives, or a new sampled set? | Cast plus kept lives. No new agent class in M3. The ceiling is set from iPhone measurement (S3-A11), starting from the cast's existing bound and `lives.MAXLIVE`. |
| D-M3-02 | Following an inhabitant creates a kept life (`P.lives`). Is that an allowed observation write? | Yes, but as a **declared player action**, not passive viewing: the Follow button says it keeps this person; the act is recorded once; and the world's future excluding `P.lives` is unchanged (fingerprint and RNG before and after follow, at matched steps). Passive viewing of drawn folk writes nothing. This is checked by the existing purity machinery and a new negative control. |
| D-M3-03 | Houses have no individual ids. Do they need them for M3? | Settlement-level identity is enough for M3: the set of recorded houses and works (with style, occupancy, decay) must match before and after save/reload and across views. Individual house ids wait until a person's home must be shown, which is M4 unless D-M3-01 changes. |
| D-M3-04 | Which advancement chain? | `tools → fire → pottery` (or `tools → shelter` if fire is unreachable in the fixture). `tools` needs something to hold with, graded across hands, feet and mouth, so it is the Owner's own example; `pottery` needs hands, so a mouth-holding people visibly hits a block with the correct reason. Final choice after the fixture inventory. |
| D-M3-05 | Which fixture? | Choose among `settled`, `realms` and `mature` by inventory: one settlement with a cast, at least one ordinary inhabitant, the chain's first skill known and its next one reachable but not yet known. The fixture is labelled seeded where it is (fixtures with peoples carry seeded brains and first skills, handoff build 54). |
| D-M3-06 | Is an LLM used anywhere in M3? | No. `speech.js` is the communication AI. An optional model can come later behind the same evidence boundary; never a runtime dependency. |

## 5. Contracts

**Identity.** Settlement, cast person, kept life, skill and event each resolve to one stable id that survives globe → map → town → card views, save, export, import and reload. No view creates a person, a house or a skill. A dead person's card shows the recorded death; an unknown fate stays unknown.

**Knowledge atlas.** The skill view calls the same rule the simulation uses (`culture.check` and the state's known set). There is no second list. Browsing it draws no RNG and changes nothing.

**Question purity.** `ask`/`reply`/`questions` on a paused world leave the complete save identity, the RNG words and a 48-step continuation identical to a world never asked. Any write found on that path is a defect, not a feature to document. A future "teach" or "direct" action is a separate, explicit control (not in M3).

**Truthful answers.** An answer cites only facts present in the subject's thoughts (its body, remembered food, ground, calls, life events, its people's knowledge, its place). "I don't know" when the fact is absent. The global Why? stays separate from what the person believes.

**Persistence.** `P.lives`, the cast and the settlement records round-trip together; old saves without M3 fields still open (existing migration rules).

**Ceilings.** Agent count, kept lives, frame time (phone tail), cold and warm town entry, memory after repeated visits: measured on the Owner's iPhone, then fixed as numbers in r2 of this spec.

## 6. Acceptance contract (each with a negative control)

Adapted from GOD-GAME-RESEARCH-001 §26. The Director fixes fixture paths and thresholds in r2 after the inventory runs.

| ID | Check | Negative control that must fail |
|---|---|---|
| S3-A01 | The selected settlement id resolves and the town view draws exactly its recorded houses and works | drop one recorded house: the view count must disagree |
| S3-A02 | Same person, kept life, settlement and skill ids after view changes, save/reload and matched steps | swap two ids in a save: the check fails |
| S3-A03 | A kept life advances on its own (age, trade, events) with no input | freeze the life's yearly step: no advance, check fails |
| S3-A04 | Population at settlement scope matches the model's count; following adds no person and removing a follow adds no death | duplicate a kept life: the count check fails (depends on M2 SETTLE/persistent-agent contract) |
| S3-A05 | Skill view states equal `culture.check` for every skill in the chain, including the anatomy reason | swap the people's grip to mouth: pottery must turn blocked with the right reason |
| S3-A06 | A real advance occurs with the view closed; opening it shows the same state and ledger event | display-only unlock with no state change: fails |
| S3-A07 | A known question is answered from present facts; an unknown one is answered "don't know"; no-language people answer with an urge | point the answer at another subject's thoughts: fails |
| S3-A08 | Asking and browsing on a paused world: save identity, RNG words and a 48-step continuation unchanged | a planted `teach` call on the ask path: fails |
| S3-A09 | Follow (D-M3-02) writes only the kept life; world fingerprint without `P.lives` and RNG unchanged at matched steps | a planted RNG draw in `follow`: fails |
| S3-A10 | A person's chronology links to real events; a death shows the recorded fate; unknown stays unknown | a fabricated event id: fails to resolve |
| S3-A11 | Ceilings measured on the Owner's iPhone and desktop (agents, frame tail, entry, memory) | an unbounded cache in a planted build exceeds the ceiling |
| S3-A12 | UX-02 with the replacement sheet (DIR-D194): neutral 20-minute session, enjoyment, recall and voluntary return recorded separately | — (observational; never a score) |

**Exit:** S3-A01…A11 pass at the exact candidate pin on qualified Linux and Windows at both widths; the Owner's native iPhone session covers §1; UX-02 is done; full model and page tiers pass at the integration pin (a `--changed` run never stands in, CHG-A07).

## 7. Preconditions and order

1. M1 pin frozen (shell, purity, deployed origin, UX-01, UX-02).
2. M2 contracts the slice uses: persistent-agent identity and resource ceiling (Codex), SETTLE conservation where S3-A04 needs it, EXEC-PARITY where play scheduling touches the slice.
3. Fixture inventory run (Director): resolves D-M3-04 and D-M3-05 and fills §2's "gap" column with measured facts → r2 of this spec → GPT.
4. Tests first: S3-A01…A10 written to fail on the pre-M3 main where they should, each with its planted control → GPT.
5. Build: Freebuff (town view, card, skill view, question surface); Codex (identity and purity contracts, ceilings); Abacus (evidence ledger).

## 8. Out of scope for M3

Free-text questions; any LLM; inhabitants generating their own questions or investigating (later); teaching or directing from the question surface; new agent classes; individual house ids (unless D-M3-01 changes); terrain composition, new currencies, expeditions, migration between societies, ruins and fossils (M4 and later, per DIR-D204); a second skill list; any change to M1 acceptance.
