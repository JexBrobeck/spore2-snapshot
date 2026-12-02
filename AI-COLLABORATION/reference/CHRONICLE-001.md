# CHRONICLE-001 — The History of Everything

**Status:** Independent design proposal; not implementation authorization. **Repository:** `JexBrobeck/spore2-snapshot`. **Intended publication:** `AI-COLLABORATION/reference/CHRONICLE-001.md`. **Source baseline:** canonical `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. **Experimental diagnostic target:** `b27450c9613821fc864092cb756d354a7c83bf27`, not accepted for production. **Precedence:** existing Director decisions and accepted contracts govern. This is a companion to MASTER-001, DISCOVERY-001, PLAYER-001, LIFE-001, CIV-001, COSMOS-002, GEO-001, EVO-001, EMERGENCE-001, GENESIS-001, ECOLOGY-001, UX-001 and ROADMAP-001. The current Freebuff publication and Codex independent verification assignments remain separate and unchanged.

## 1. Product promise

A world should feel older than the moment at which the player is looking at it. Its landscape, organisms, settlements, knowledge and institutions have antecedents. The player can discover those antecedents, follow a thread through time, and return later to understand what changed. The reward is continuity with consequence: a remembered place or lineage becomes personally significant because of its actual history, not because the game assigned a rarity or achievement level to it.

History is not restricted to literate civilizations. A sterile planet has geological and atmospheric history; a microbial ocean can have a history of establishment and changing productivity; a woodland can survive, diversify or disappear; an intelligent population can remain nomadic or lose an institution without ending the game. Ordinary stability, unsuccessful experiments and unresolved questions deserve space alongside dramatic events. No requirement for war, extinction, intelligent life or exceptional discoveries.

CHRONICLE-001 does not promise a complete recording of every past state. It proposes a coherent access layer over records with explicitly limited resolution and coverage. The history of the universe is not identical to the surviving evidence about its history. A gap in evidence is a gap, not a blank canvas for a plausible story.

## 2. Existing source foundations and limitations

The following inventory is source-derived from the named canonical commit; it is not a new runtime test or a diagnosis of player experience from screenshots.

| Source | Existing foundation | Limit or review question |
| --- | --- | --- |
| `chronicle.js` 18–47 | Groups ledger entries into readable chapter paragraphs; selects significant events; counts recorded lineage losses including group-wipe entries | Paragraphs summarize selected retained events. Counts must not imply all historical events when ledger coverage is incomplete. Grouped prose is not a fully ordered reconstruction. |
| `chronicle.js` 49–59 | `keep(P)` writes completed century summaries to `P.annals`; normal nonempty path retains up to 60 chapters | Empty-century branch may append and return before the normal trimming path; if no annals exist it may not create one. Inspect in an isolated test before changing the contract. Quiet summaries are not proof of no events. |
| `chronicle.js` 61–88 | `build(P,span)` assembles chapters from ledger and retained annals, followed lives, tellings and planetary marks | Chapter loop is entered only when retained ledger entries exist. A preserved annals-only world may therefore omit its available history. Loop scans intervals up to the current year. Test sparse deep histories and empty-ledger cases. Non-default spans do not reuse century summaries in the same way. |
| `chronicle.js` 80–87 | Marked lineage description based on `Insight.lineage` | A missing living lineage is described as dead. Reconcile with the five-state `Insight.fate` contract; absence from current lists alone is not sufficient evidence of extinction. |
| `chronicle.js` 90–106 | Markdown and HTML summaries | Markdown and on-screen content differ; HTML's empty-chapter message says history begins when peoples settle even though planetary/biological records may exist. Verify accessible rendering and export completeness before promising equivalent views. |
| `ledger.js` 18–60 | Event ID, kind, calendar year, optional geological year, named subjects, measured factors, event links and event-time data; 200-year preferred recent window, major kinds retained longer, hard cap 3,000 | The hard cap can remove recent records too. Three-decimal numeric rounding exists. Event ID gaps and missing links are expected under retention. Do not infer an event's absence from a missing entry. |
| `ledger.js` 61–100 | Queries and bounded-depth cause traversal; explicit missing-link records | Several functions return source entries, not defensive copies. UI adapter must not mutate them. Recorded cause is the model's declared cause, not a proof of real-world causation. Depth alone does not bound every possible branching workload. |
| `insight.js` 94–144 | Living, held, lost, unknown and unrecorded lineage fate; death archive and tombstone interpretation | Audit exact loss-counter semantics at target. Never replace this with a two-state alive/dead shortcut. A global loss counter cannot identify whose record disappeared. |
| `insight.js` 153–178 | `P.hist` trend samples: calendar and geological times, settled population, towns, realms, peoples, skills, standing wonders and active wars; history thins beyond 240 samples | This is not a terrain snapshot or a complete population census. Sampling intervals grow and are not uniform in deep time. `around` supplies bounded contextual events, not all events around a timestamp. |
| `tellings.js` 59–110 | Cultural stories linked when possible to a relevant earlier ledger entry, retold with private seeded changes; writing slows changes; lore can preserve myths | `aboutEntry` matches approximate date, kind and subject/place rather than guaranteed original event ID. Cultural testimony is distinct from source truth. A missing match does not disprove the story. |
| `memory.js` | Fading collective memories with behavioral consequences | The people's memory is a causal model state, not the player's archive. Reading a record must not refresh memory or alter belief. |
| `lives.js` 20–60 | Four concurrent living followed records, separate seeded stream, saved events capped at 60 per life, reconstruction of at most 120 prior years when following begins | Birth and prior biography are observationally reconstructed rather than authoritative full individual histories. Later follow records are persistent observations; do not imply they were independent causal persons before selection. |

These are review questions for the existing R1.08/R1.10 work, not new authorized defects to fix in the active landscape branch. Keep source and runtime findings distinct. A full review should additionally inventory `story.js`, `mark.js`, `persons.js`, `buildings.js`, `town.js`, `powers.js`, `saves.js`, model scheduling, relevant gate tests and actual player-interface access paths at the selected target.

## 3. One historical architecture, multiple presentations

The ledger remains the authority for events it records; existing lineage records, death archive, snapshots, settlement records, memory, tellings and followed lives retain their own meanings. The Chronicle is a read-only composition of these sources. Discovery Atlas remains the player's notebook, bookmark collection and investigation workspace. Do not create a second event writer, duplicate ancestry database, parallel personal journal or independent timeline clock.

| Layer | Owns | Explicit boundary |
| --- | --- | --- |
| Model history | Recorded events, event-time facts, actual model consequences | Never written by a camera, history scrubber, export or summary generator |
| Retained summary | Bounded summaries of recorded events, original interval, counts and available provenance | Cannot restore lost source details; must not be expanded into new alleged events |
| Cultural testimony | What inhabitants believe, remember or tell | Can influence society through existing causal rules, not overwrite recorded history |
| Observational life | Saved followed records and declared reconstructed portions | Not proof of authoritative individual participation or biological genealogy |
| Player knowledge | Saved observations, names, notes, questions and personal interpretations | May preserve a copy of evidence but cannot rewrite its original provenance |
| Chronicle presentation | Timeline, chapters, compare views, filters and export | Read-only adapter; no model time advancement, reward or hidden discovery side effect |

Use the five knowledge labels already proposed in DISCOVERY-001: recorded, derived, reconstructed, hypothesis, unknown. Add source type and cultural speaker separately rather than inventing another incompatible label system. A recorded statement that a people believes something is evidence of the belief, not verification of the subject of the belief. A recorded event-time cause factor is different from a correlation calculated from later samples.

## 4. Time, identity and historical coverage

Every historical reference needs an explicit scope: universe or legacy world, branch/timeline, system and body when available, entity kind, stable local identifier, and source. For the first release, use existing single-world identifiers with explicit legacy scope. Do not require a new universe schema to display an existing Chronicle. Names are labels, not keys. Name changes, merged polities, successor settlements, imported copies and reused seeds cannot silently change the target of a historical reference.

The calendar year, model step, geological time, local agent time, observation time and real-world file timestamp are distinct. Geological time may advance in large increments without a corresponding number of complete calendar years. Show the units and source domain; never multiply calendar time by the current deep-time setting to reconstruct earlier history. Use original event ordering where known, with event ID as a tie breaker within the same scoped ledger. A partial model step may not constitute a committed historical epoch. Audit existing scheduling before exposing cross-module comparisons as simultaneous.

For each stream or period, show earliest and latest retained entries, available sample times, retention policy and known missing intervals. Where counts of dropped records are unavailable, display coverage unknown rather than assuming zero losses. Do not use `ledger.n - ledger.e.length` as proof of which years or kinds were lost. Counts of retained events are exact only within the specified retained selection, not necessarily counts of events that ever occurred. Annals summaries must identify that they are retained summaries; where legacy paragraphs have no underlying IDs, do not invent them.

History queries should distinguish these cases:

- A source explicitly records an event or condition.
- An event link exists but the target was not retained.
- A summary survives while its detailed sources are incomplete or unavailable.
- Available observations do not contain a matching record; coverage is partial or unknown.
- A complete declared measurement establishes zero in its defined domain.

Only the last case supports a strong negative claim about the defined domain. Even then, say what was measured and at what resolution. A zero-cover region is not a sterile planet; no retained wars is not evidence that peace lasted forever.

## 5. First-release experience — the living Chronicle

Use UX-001's Discovery Atlas and the existing Chronicle panel. The player can open History from an organism, location, civilization or planetary inspector. It defaults to the subject in view and a manageable time span. A breadcrumb links back to the source world and subject. The first release does not require a galaxy catalogue, time travel or reconstructed walkable ruins.

Recommended sections:

| View | Content and action | Boundary |
| --- | --- | --- |
| Overview | Short readable chapter excerpts, last known record date, meaningful change, coverage note | No forced narrative significance or guaranteed events |
| Timeline | Chronological list of retained records with time/domain filters | Omitted periods stay visible as gaps or unobserved intervals |
| Evidence | Original source entry, measured factor units, bounded cause chain, missing links | Show reported cause and separate candidate explanations |
| Compare | Two saved observations or compatible recorded samples; changes and denominators | No fabricated historical map, continuous curve or state replay |
| Voices | Attributed cultural accounts, myths and observational biographies | Distinct from recorded model facts; speaker scope and reconstructed sections explicit |
| Export | Bounded Markdown using the same evidence references and caveats | Snapshot of available records, not a complete world backup |

Filter by Planet, Life, Society and Interventions, with subject-specific filters where those records actually exist. Use a visible empty state for a world with no societies; do not route all history through a civilization prerequisite. Keep the existing textual Chronicle while improving navigation and provenance. Preserve its readable chapter style: a player should not need to interpret a database table to learn what happened.

### 5.1 Fictional example — a returning observer

The player bookmarks the Willow Basin at calendar year 120. At that visit they record woody cover, two lineages and the currently available environmental readouts. They leave the world, return after advancing model time through an approved play session, and observe the same place at calendar year 220. The new observation records lower woody cover. A retained ledger entry records a drought at a related location, while several intermediate years lack samples.

The Chronicle shows the two recorded observations, the retained drought entry, and the missing intermediate interval. It offers drought as an investigation thread, not a conclusion unless the model recorded an applicable causal relationship. It does not generate a historical video of trees disappearing. If a marked lineage has a retained death record, the player can inspect it; if only a tombstone remains, the UI reports known death but lost details. If its fate is unknown, the player can leave the investigation unresolved.

The same example works without civilization. If a settlement later emerges, its actual history becomes an additional thread connected to the place. There is no scripted settlement requirement and no guarantee of recovery.

## 6. History at different scales

### 6.1 Planetary and geological history

Present recorded climate, sea-level datum, atmospheric and geological milestones at their actual available sampling resolution. Separate physical sea level from visual smoothing. A current generated relief mesh is not evidence of its past appearance. If old terrain arrays were never saved, show a historical metric, event or saved observation instead of an invented palaeogeographic map. A later GEO-001 research experiment may store limited geographic snapshots under a separately approved storage budget.

### 6.2 Evolutionary and ecological history

Use actual recorded lineage IDs, ancestor relationships, origin provenance, trait changes and fate. A recorded parent ID is stronger evidence than similar anatomy. Distinguish cap displacement, environmental loss and unknown causes. Present trophic or habitat changes using ECOLOGY-001 quantities and denominators, not representative counts. An extinct ancestor can have living descendants; extinction of a lineage is not necessarily extinction of the whole clade. Do not infer that a lineage never existed because its archive entry was evicted.

### 6.3 Civilization and place history

Keep biological lineages, cultural peoples, polities, settlements, structures and households separate where their identity contract supports it. Trace founded, taken, sacked, abandoned, rebuilt and transferred places using actual references; do not infer uninterrupted ownership from the current name. A reconstructed town layout cannot be used as proof of the positions of ancient buildings. CIV-001/R5.06 may later introduce durable site/structure history and walkable ruins; this specification consumes those records, not creates them.

### 6.4 Cultural accounts and contested histories

Show the same recorded event beside several surviving accounts when available. The viewpoint of a people may change over generations, a story may grow into a myth, and the original source may be lost. A cultural source can preserve an important question without being historically accurate. Use attribution, current status, and match confidence. Do not label a tradition false merely because no ledger entry survives. Avoid treating every non-recorded cultural claim as a hidden-law clue. MYSTERY-001 remains an optional universe policy; ordinary worlds support meaningful traditions and scientific uncertainty.

### 6.5 Followed lives and the player

A life followed from a procedural person has a prior reconstructed interval and a subsequent saved observational interval. Show the first-follow date and any declared history gaps. Keep reconstructed biographies emotionally engaging without pretending they were observed before selection. For an authoritative individual in a future approved LIFE-001 implementation, use the separately established causal identity and population contract. Record player interventions as authorized actions with event-time scope and effects, distinguish a preview from a committed action, and never turn a retrospective summary into a second application of the intervention or reward.

## 7. Archive and provenance contract

Before implementation, audit exact serialized fields, retention and migration behavior. Prefer adapters over existing records. If a new bounded player-owned saved observation needs a schema change, propose it separately and pass the save/replay/legacy gate; this document does not authorize it.

Illustrative logical record (not a storage schema or API commitment):

```text
HistoricalReference
  scope: legacy-world or universe/branch/system/body
  sourceKind: ledger | annals | sample | lineage | life | telling | observation
  sourceId or interval: existing stable reference or explicit legacy unknown
  subject: kind + scoped identifier, when supported
  time: recorded domain(s), original precision, committed/partial status
  provenance: recorded | derived | reconstructed | hypothesis | unknown
  coverage: available | summary-only | link-missing | unknown
  evidence: bounded references and values, each with units/denominator
  display: derived text, locale-independent identity
```

A saved observation may keep a bounded immutable excerpt with its original provenance when a source is later evicted. It does not keep that source alive by mutating authoritative retention or prevent a species from dying. A bookmark can be unresolved without being deleted. New notes and edits belong to player state, not model history. Preserve provenance when exporting and importing; if a reference cannot resolve on an imported/forked world, label its origin rather than silently retargeting it. Export escapes user names, note text and generated names and does not include private local paths, credentials or debug internals unnecessarily.

Use existing limits as constraints until reviewed, not as guarantees of performance. Ledger cap 3,000, normal annals cap 60, trend thinning beyond 240, life event cap 60 are source facts in the reviewed revision. New archive budgets require explicit byte, count and query-cost ceilings. Candidate design: page event results, cap cause-graph visits as well as depth, build indexes only on demand from retained records, invalidate on model revision/record change, and bound text export by user-selected scope. A full-history query should scale with retained entries and visible windows, not with every elapsed calendar year. Do not expand a finite world history into an unbounded collection of empty chapters.

## 8. Past views, replay and chronology

A historical slider is a view of recorded information. It must not imply that the complete old world can be loaded or edited. Use three explicit modes only where implemented:

1. **Recorded history:** display samples, events and summaries. No simulation advance or state change.
2. **Checkpoint inspection:** load an existing saved state in an isolated read-only preview if supported. Clearly identify checkpoint time and scope. Do not change the active world.
3. **Alternate history:** a Director-approved future fork operation with new timeline identity and explicit storage/compatibility rules. Existing history stays intact.

Do not implement modes 2 or 3 merely to complete the first-release Chronicle. Replay from a seed alone is not equivalent to replay from a complete checkpoint plus exact policy, random state and interventions. Future cross-world events must be ordered by committed chronology under COSMOS-002/R3.03; a discovered planet's detailed past must not be invented at arrival or retroactively changed by visit order. If exact or coarse historical resolution differs between worlds, disclose it on the comparison view. No offline advancement by default under the current proposed policy.

## 9. Explanations and editorial style

Retain the existing Chronicle's templated natural language. Each paragraph should have a way to expose its sources or honestly report that a legacy summary lacks detailed references. When grouping events, use explicit phrases such as 'among the retained entries for this interval' when completeness is unknown. Prefer measured factors to generic dramatic prose. Keep competing explanations distinct, avoid unsupported causal chains, and permit uncertainty without requiring the player to solve it.

Historical chapter titles may emphasize an important recorded event, but significance rankings are presentation choices, not causal facts. Include ordinary developments and ecological stability so the archive does not imply every century is a catastrophe. A player-selected topic can change ordering or emphasis without changing the model. No external LLM or paid service is needed for the first release. Any later generated prose must operate on bounded retrieved evidence, preserve original sources and be explicitly distinguishable from recorded content.

Accessibility: timeline and graph must have equivalent text or table access, units must be readable without color, keyboard focus returns to the selected subject, mobile sheets must not hide the back action or pause status, and animated transitions must have a reduced-motion alternative. The current 400x850 and 1400x850 page gates remain required; physical device and broader accessibility targets are separate proposals. No gate is passed by a mockup.

## 10. Roadmap mapping and staged development

These checkpoints refine existing ROADMAP-001 work packages, not new packages or automatic authorization. Preserve the current engineering critical path.

| Checkpoint | Existing package | Deliverable and exit evidence |
| --- | --- | --- |
| CHRONICLE-0 | R1.08 | Inventory authority, identity, retention, clock and save contracts; reproduce suspected legacy edge cases in isolated tests; document source gaps. |
| CHRONICLE-1 | R1.10 | Read-only historical adapter for existing Chronicle/ledger/annals/fate, explicit coverage, bounded queries, no model writes; retain existing accessible narrative. |
| CHRONICLE-2 | R1.09/R1.10 | Subject/location navigation, observation comparison and export in existing Discovery Atlas; honest missing/legacy references and save behavior. |
| CHRONICLE-3 | R1.12 | First-session and return playtest with noncivilized and settled worlds; can players distinguish known history from missing information? |
| CHRONICLE-4 | R4.02/R4.06/R4.08 | Extend observational lives and evolutionary/disruption histories only when their own contracts are qualified; no new causal biology. |
| CHRONICLE-5 | R5.06/R5.08 | Consume accepted persistent settlement and household history; distinguish recorded ruins from reconstruction. |
| CHRONICLE-6 | R3.03/R3.06/R6.03 | Cross-world committed chronology and provenance, bounded catalogue and contact history when available; verify visits do not change past events. |
| CHRONICLE-7 | R2 and applicable expansion qualification packages | Independent model, page, native and qualitative evaluation; release/expansion decision remains with Director. |

Initial recommendation: complete CHRONICLE-0–3 only within approved first-release work. Do not begin these while the current landscape and performance priorities remain under their existing assignments unless the Director explicitly authorizes parallel read-only design/test work. If the existing Chronicle is sufficient for a compelling first-release experience, retain it and defer deeper storage/interface work. No requirement to replace it for branding consistency.

## 11. Verification scenarios (proposed, none executed)

Acceptance tests must use the exact selected implementation SHA and independently specified expectations; preserve raw outcomes, failures and negative controls. The following are research and product scenarios, not changes to accepted gates or new numerical thresholds.

| ID | Scenario | Required evidence |
| --- | --- | --- |
| CH-01 | Sterile world with geological data | Timeline accessible with no people; no false biological origin or mandatory settlement. |
| CH-02 | Living world without society | Biological history and available observations shown; no civilization-only empty state. |
| CH-03 | Empty ledger, surviving annals | Display retained chapters or explicitly report supported limitation; no invented raw entries. |
| CH-04 | Long empty interval | Query effort and storage remain bounded; test empty-century trim and no false 'peaceful' claim. |
| CH-05 | Ledger hard cap exceeded during recent period | Record coverage partial; retained event count not presented as total lifetime count. |
| CH-06 | Missing cause link | Preserve missing link marker and available measured factors; never fabricate the lost cause. |
| CH-07 | Malformed/cyclic test-only cause graph | Independent traversal terminates under visit/depth budgets; does not mutate fixture. |
| CH-08 | Mixed calendar and geological times | Original units and precision displayed; correct ordering for known committed events. |
| CH-09 | Thinned trend history | Actual sample points and gaps visible; no hidden interpolation reported as measurement. |
| CH-10 | Grouped extinction event | Count actual recorded lineages using event data, not just ledger rows. |
| CH-11 | Five lineage fate states | Alive, held, lost, unknown, unrecorded remain distinct in inspector, Chronicle and export. |
| CH-12 | Renamed or extinct subject with living descendants | Stable scoped reference; distinguish ancestor from clade and same-name unrelated subjects. |
| CH-13 | Culture recounts a lost or disputed event | Speaker and source match confidence visible; belief not truth, absence not disproof. |
| CH-14 | Followed person before and after first observation | Reconstructed prior interval distinguished; current and historical record retention explicit. |
| CH-15 | Compare saved observations of same place | Compatible units/denominators; change calculated independently; correlation not promoted to cause. |
| CH-16 | Missing historical terrain | No fabricated map or implied historical walk; available measurements still usable. |
| CH-17 | Bookmark target removed by retention | Graceful unresolved state with original provenance; no resurrection or changed retention. |
| CH-18 | Import/fork same seed or same display name | No accidental cross-world association; explicit scope, migration and unknown legacy labels. |
| CH-19 | Read/export/filter/reopen repeatedly | Compare authoritative fingerprints, RNG and model clock before/after; no causal changes. |
| CH-20 | Save and resume during relevant model work | Preserve approved existing exact replay semantics; archive presentation does not double-write events. |
| CH-21 | Hostile names/notes and large export | Escaping, bounded memory/query costs, usable error and cancellation; no arbitrary code execution. |
| CH-22 | Phone and desktop navigation | Back, focus, pause, readable units, accessible timeline alternative and missing-data state; actual page results. |
| CH-23 | Two-world visit-order comparison (future) | Same committed chronology/records in matched histories; no discovery-induced past changes. |
| CH-24 | Independent unfamiliar-player session | Player finds an earlier observation, identifies one supported historical claim and recognizes a gap without developer tools. Record failures and desire to return separately. |

CH-03/04/11 are specific source-derived review priorities; they are not claims that their runtime outcomes have been independently reproduced. Use existing gate policy, fixtures, negative-control practice and handbook. For later causal mechanisms, use EMERGENCE-001 controlled matched campaigns rather than Chronicle summaries as the sole outcome evidence.

## 12. Decisions, risks and non-goals

Director decisions required: scope of first-release historical interface, whether bounded saved observations warrant a migration, preservation and export budget, how to label legacy reconstructions, and when cross-world history becomes a priority. Do not assume approval from publication. The proposed narrative emphasis on ordinary history is a product recommendation, not a change to simulation rates or event ranking.

Main risks: seductive generated narratives that overstate evidence; a second competing archive schema; unbounded historical queries; inaccurate cross-world chronology; source mutation by a read-only adapter; loss of player records during save changes; conflation of biological and cultural identity. Each should be tested directly. If an archive proves too costly, reduce retained detail with explicit coverage rather than silently losing records. If a presentation cannot identify the past reliably, offer the present record and an honest unknown state.

Non-goals: recording every organism every tick, reconstructing every terrain state, universal historical completeness, paid LLM dependency, always-on universe, new simulation rules, new save schema, reference-hash recut, new threshold, new renderer or history-driven rewards. No production changes, commits, runtime tests or acceptance claims were performed in authoring this document. Source was inspected at the named canonical SHA; local companion files and the published roadmap mapping were reopened. The illustrative scenarios are fictional. The current handoff diagnostic target remains separate; no new assignment follows automatically.
