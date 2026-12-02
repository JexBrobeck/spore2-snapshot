# DISCOVERY-001 — The Science of an Unknown Universe

**Status:** Design proposal; not authorization to implement or modify simulation, save, or acceptance contracts.  
**Author:** Independent auditor / designer, GPT.  
**Reviewed source:** `JexBrobeck/spore2-snapshot`, canonical `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`; read-only review of `insight.js`, `story.js`, `ledger.js`, `goals.js`.  
**Companions:** MASTER-001, PLAYER-001, LIFE-001, EVO-001, MYSTERY-001, CULTURE-001, GEO-001, COSMOS-001/002, AGENCY-001, EMERGENCE-001.  
**Integration dependency:** Current technical acceptance gates remain binding. Discovery design does not supersede ongoing M1 or Spike 2.5 qualification.

## 1. Product promise

A world that develops on its own should also be a world worth investigating. The player is not merely an operator reading the simulation's internal statistics: they are an explorer who can discover relationships, follow changes, compare explanations and build a personal atlas of a unique universe. An organism, an abandoned settlement, a change in the shoreline, a surprising technological invention or an unexplained signal can all become the beginning of an investigation.

The loop is **notice → locate → inspect → compare → explain → remember → revisit**. It complements the PLAYER-001 loop rather than replacing intervention with a compulsory research minigame. A player who wants to enjoy scenery should be able to do so. A player who wants every available ordinary statistic should have a way to read it. A player who wants a limited-information exploration challenge may opt into it. No essential navigation, accessibility, save or normal observation control depends on research rank.

The desired emotional experience is recognition: returning to an old place, recognizing an organism's descendants, or finding evidence that changes a previous explanation. A universe may be ordinary, uneventful, barren, peaceful or incompletely understood. Those are valid results. Discovery is not a promise that each planet contains a secret, civilization, collectible or extraordinary phenomenon.

## 2. Existing foundations and limits

| Reviewed module | Existing contract | Discovery opportunity |
| --- | --- | --- |
| `insight.js` | Read-only technology, spread, kinship, lineage, fate, lost lines, town troubles, and historical views; periodic sampling is performed by the model-side caller | Reuse those queries through a consistent inspection and evidence interface. Do not make a new panel append model history. |
| `story.js` | Prioritized story strip; Why? reads the cause ledger first and labels fallback inference from yearly records; admits when no explanation exists | Promote selected observations and grounded explanations into journal investigations. Preserve uncertainty, avoid duplicates and allow quiet exploration. |
| `ledger.js` | Causes recorded at the event; links to earlier entries or measured factors; no RNG draws or simulation reads of the ledger; retention of recent and selected major entries, capped at 3,000 | Reference original events with scoped identifiers; disclose missing links and truncated chains. Never turn the ledger into a causal research input. |
| `goals.js` | Six optional paths, badges and Normal-mode energy rewards; saved claims prevent repeat payment; goals do not unlock powers | Discovery can remain optional and independent of goals. Existing rewards must not become repeatable observation income. |

Existing `Insight.fate` distinguishes alive, held, lost, unknown and unrecorded. Preserve these meanings: absence of a record is not proof of death. The source does not establish a durable planet-spanning discovery journal, player knowledge graph, instruments, researcher economy, hidden-law discovery or survey missions. Those are proposals. Existing ordinary access to recorded model information must not be silently removed by introducing a limited-information mode.

A source audit is not a claim that current interface explanations are understandable, complete or correct in every case. Independent interface tests and controlled experiments are needed. The numerical limits in this document are illustrative planning parameters unless stated as existing source behavior.

## 3. Separate four kinds of knowledge

| Layer | Meaning | Owner |
| --- | --- | --- |
| Authoritative world state | The simulated quantities and causal history, including any approved immutable law manifest | Simulation and persistence |
| Available evidence | Recorded events, observations, samples and their coverage and retention limits | Existing records and explicitly authorized measurement systems |
| Player knowledge | What the player has inspected, saved, compared or inferred | Personal journal / UI state |
| Inhabitant knowledge | What a given organism, community or civilization has learned, communicated or forgotten | Causal biological or cultural model, if supported |

An observation is not a transfer of knowledge to a society. A player can understand a famine while a society interprets it through myth. A civilization may independently understand a physical law that the player has not investigated. A hidden-law debug field must not leak into a discovery notification, tooltip, save title, accessibility label or ordinary export. Spoiler-enabled diagnostics should be explicit and separate from player-facing views. Local file secrecy is an interface convention, not encryption against inspection.

Every displayed assertion needs a provenance class:

- **Recorded:** the model directly recorded the event or quantity, at a stated resolution and date.
- **Derived:** a reproducible calculation from identified inputs, with assumptions and units.
- **Reconstructed:** a presentation or historical interpretation constrained by available records but not a uniquely established fact.
- **Hypothesis:** an explanation that remains to be tested, including a player's own notes.
- **Unknown:** unavailable, outside coverage, incompatible or lost evidence.

These classes are not a ranking of importance. A reconstructed local landscape may be beautiful and useful without being a recorded map of every metre. A direct record of a correlation is not proof of cause. A journal entry records the player's observation, not the authoritative birth of a new organism.

## 4. The Discovery Atlas

Build one persistent, searchable destination for what the player chooses to keep. The Atlas is a logical experience, not a proposal to create a second independent world database. It should extend or consolidate the journal proposed in PLAYER-001 and geographic bookmarks in GEO-001, with compatible identities from LIFE-001 and COSMOS-002.

The main views are:

| View | Player activity | Grounded content |
| --- | --- | --- |
| Field notes | Save observations and return locations | Planet, region, logical time, record or representative class |
| Life catalogue | Compare related or unrelated organisms | Recorded traits, lineage links, current distribution, provenance |
| World atlas | Investigate geography and climate | Available maps, bookmarks, recorded elevation/drainage/ice; disclosed local reconstruction |
| Peoples and histories | Understand culture, institutions, contact and loss | Existing technology, history, kinship and ledger queries; attributed tellings |
| Investigations | Track questions, competing explanations, evidence and uncertainty | Player notes, derived comparisons, explicit experiment receipts |
| Universe catalogue | Revisit discovered worlds and compare their epochs | Existing visited worlds and, later, authorized persistent-world identities |

Default opening: recent observations, the active world and one-click return to the last saved place. Search by player title, stable object reference, kingdom, place, time range or evidence class. Do not require the player to learn internal IDs. Show dates and source scope on the detail view. On narrow screens, the atlas should be a separate sheet or view, not a permanently obstructive overlay.

Use neutral icons and words for the provenance classes rather than color alone. Do not label an observation a discovery simply because it entered the camera frustum. A player may manually save any meaningful observation; optional automatic suggestions should be bounded, dismissible and deduplicated, not a source of constant interruptions. Disable suggestions without changing the simulation.

## 5. Observation, measurement and resolution

Start with observation of existing supported quantities. A planet's current temperature reading, species cover or lineage parent is a source query. An annotated terrain image is a presentation record. An instrument that samples a new causal field is a later mechanic, with its own cost, scheduler and validity rules.

Each observation specifies subject, geographical support, time support, measurement method, units, source resolution and provenance. At least distinguish:

- A cell-centre elevation in recorded metres from a reconstructed local terrain height in presentation metres.
- Recorded cover from estimated organism density and actual displayed instance count.
- A lineage-level trait from the appearance of a particular representative or persisted individual.
- Annual climate means from instantaneous local conditions that the current model may not record.
- A reported technology from its actual deployable capability, and a society's own account of an event from the event ledger.

Never extrapolate a sample to all organisms or the whole planet without a stated method. A missing measurement is not zero. Compare only compatible values, convert units explicitly and explain when a resolution or schema changed between observations. A sparse history is not an interpolated continuous record by default. Charts should show gaps rather than fabricate intervening values. Map layers need clear legends and a distinction between sampled support and unknown areas.

An optional later survey instrument can define a footprint, supported quantity, uncertainty model, exposure or sampling interval, calibration identity and cost. Sampling must have a logical measurement ID. Reopening the same reading returns the same result; independent repeated measurements require distinct legitimate measurement opportunities. Display precision should reflect uncertainty, not float storage precision. Do not invent an uncertainty distribution for deterministic recorded state merely to make an interface seem scientific.

## 6. Investigation mechanics: claims, not unlock bars

A question can be as simple as 'Why did this forest decline?' The game should offer the existing Why? explanation when supported, then let the player inspect the factors and related history. An investigation can keep several hypotheses without forcing a verdict. The simplest useful interaction is saving two comparable observations and a question between them.

Suggested investigation record: stable ID, player title, scope, created logical time, question, linked evidence references, hypothesis notes, status, optional explicit intervention/experiment references, and last review date. Status values might be open, evidence collected, supported within scope, contradicted, or unresolved. Avoid declaring universal proof from a single experiment. A conclusion is versioned with its supporting evidence, not silently overwritten when the world advances.

A later structured comparison tool may support same-location time comparisons, different-location comparisons, lineage-relative trait comparisons and matched experimental forks. EMERGENCE-001 distinguishes observation, controlled effect, robust effect and player-visible consequence. Those research evaluation tiers are not an in-game mandatory skill ladder. The user may explore freely and save provisional explanations without passing an artificial threshold.

Example, explicitly fictional: a lineage declines following a cold interval. Evidence may include recorded temperature change and lineage cover. A ledger entry, if present, can explain a recorded extinction or displacement. Without such evidence, the Atlas should say 'Cold stress is consistent with the observations; competition or model-cap displacement may also matter.' If the recorded reason is a cap eviction, do not substitute an ecological explanation. A repeat across independently generated worlds can support a narrower comparison, not prove every future cold event has the same effect.

## 7. Time, history and causal experiments

The player may create and compare notes while paused. Merely viewing an investigation cannot advance world time or draw model RNG. A local CloseUp session currently operates on a distinct local clock while the planet waits; show that distinction when recording observations rather than silently aligning local events to planetary years. The same principle applies to astronomical presentation time and GEO geological time.

Revisiting a historical record is not traveling back in time. A history scrubber can select available snapshots and ledger entries, but cannot claim an exact historical 3D landscape when the required terrain or ecology was never saved. A reconstructed view should declare its input records, version and coverage. If an original capture exists, label it as an archived observation rather than recomputing it and claiming identity.

A controlled experiment is a distinct, explicitly authorized action. Before forking, show the checkpoint, world/timeline identity, intervention and relevant constraints. Record comparable baseline and intervention time horizons, preserve negative and null results, and never copy the experimental outcome back into the original world as if it had happened there. Sharing a checkpoint or research note cannot overwrite another timeline. A save/reload is not a fresh independent seed.

Later, a civilization's own research may consume model time, labor, materials or information. That mechanism belongs to CULTURE-001/MYSTERY-001, not the personal journal. A player pressing 'save observation' should never grant a society knowledge. A deliberate Creator action may transmit knowledge only if separately authorized, with an intervention receipt and applicable costs.

## 8. The unknown and the ordinary

MYSTERY-001's Ordinary, Passive Lattice and Coupled Lattice concepts require stable world truth with limited evidence. DISCOVERY-001 adds no law, anomaly or device. Its role is to make the future presentation of evidence honest and interesting.

An optional investigation may begin with unusual observations, which can have ordinary explanations. Instrument noise, weather, sparse coverage, equipment limits, reporting errors and misleading historical accounts can all reduce confidence. Do not automatically synthesize fake anomalous events merely because a hidden profile exists, and do not treat an ordinary profile as an automatic absence of interesting discoveries. A genuine unusual effect need not be accessible to any existing organism or technology.

A profile-independent interface may record observations, calibration, repeated tests and conflicting explanations. Never show a fixed completion bar for discovering a secret law. A hidden law's exact parameters, allowed manifestations, or even existence should not become visible through a generic world catalogue. Negative results are meaningful but finite measurements cannot establish universal absence. Provide an explicit spoiler option for Creator experimentation if the Director authorizes it.

Distinguish scientific evidence from cultural interpretation. A society can record a meaningful myth without the myth being physically true. Retain attribution to the speakers, time and transmission history where available. Do not conflate religious practice, belief, uncertainty or alien cognition with a special physical ability.

## 9. Player experience: illustrative first session and long return

**First visit (fictional):** A new player lands on a wooded region. A quiet suggestion offers to inspect a nearby organism. The inspector states that it is a presentation representative of a recorded lineage, with actual recorded traits and a reconstructed appearance. The player saves the region and lineage to the atlas, optionally adds a name for the bookmark, and returns to orbit. No research tutorial is required to walk, zoom or save.

**Later:** The player advances time and returns to the bookmark. The journal shows its old observation alongside the current record, with timestamps, lineage identity and compatible units. The original lineage is absent. If its death record is held, the player can inspect the recorded reason. If the archive lost the record, the interface says so; it does not invent a cause or rediscover the same individual as a new creature.

**Much later:** In a separately authorized persistent-universe implementation, the player discovers another world with a similar environmental adaptation. The Atlas lets the player compare both lineages without asserting shared ancestry. The original world remains independently simulated or explicitly marked as awaiting chronological advancement, in accordance with COSMOS-002. A revisit does not retroactively create missing history.

**Inhabitant perspective:** If AGENCY-001 is eventually implemented, distinguish what the player knows from what the inhabited organism can sense or use. Do not transfer omniscient atlas information into an organism's causal knowledge unless a supported action explicitly does so. Basic accessibility and controls remain available regardless of role.

## 10. Persistence and identity

Use composite identity from the master design: universe, system, planet, timeline, entity kind and stable local identifier. Entity references may be unresolved if the source has been evicted, deleted or migrated. The player note can remain even if the original evidence is gone; show 'source no longer retained' and keep the capture date. Never reconstruct a missing model identifier from a mutable species name, array offset, rendered tile key or current view selection.

An observation needs a unique ID scoped to its owner/profile and an explicit evidence reference; a bookmark to a geographic place is distinct from one to an individual. Store units, time-domain, source schema/reconstruction version and origin of the record. Preserve stable coordinates through origin rebases. Links across worlds must resolve only to the correct timeline, not whichever planet happens to share a seed or name.

Suggested initial data split: bounded journal metadata, lightweight references to existing model records, optional small snapshots of the values a player intentionally saved, and separately budgeted user-requested images. Do not duplicate the full model ledger, history arrays or terrain meshes into every note. A saved snapshot of a reading remains a historical reading, not a live source of truth. Deleting a note cannot delete the lineage or model record. Removing a world requires explicit acknowledgement of what happens to associated journal references; no silent recreation.

Any persisted addition needs compatibility review. Prototype outside canonical saves first; a standalone versioned journal export is a possible first step, not an authorized implementation decision. Validate imports, reject malformed/nonfinite values, escape user titles, bound counts/strings, and preserve the old data if writing fails. Define atomic commit and recovery behavior before integrating world-save changes. No new fingerprint exclusion or migration without explicit approval.

## 11. Performance and attention budgets

The discovery interface should use indexed, bounded queries and pagination rather than scanning all historical entries and worlds on every rendered frame. Current ledger retention already limits history; an Atlas must not undo that protection by storing full duplicate logs. Query and rendering work should be cancelable when the player changes world, view or filter. Lazy-load thumbnails, dispose any temporary rendering assets and avoid new continuous loops on inactive panels.

Initial experimental budgets could be 200 personal notes, 20 active investigations, 32 evidence references per investigation, and at most 50 displayed search rows per page. These are suggestions for a prototype, not approved caps or estimates of measured memory. Provide explicit handling when limits are reached: merge or archive a note, export or delete at the user's request, and preserve its subject references. Never resolve a journal memory pressure problem by removing authoritative life or history. Profile actual bytes and query latency before choosing final caps. No mandatory network connection, paid LLM or remote inference is needed for the first atlas; grounded templates and existing inspection queries are sufficient.

No separate currency or XP is proposed. Discovery rewards are primarily knowledge, context, useful comparisons and remembered places. If optional goals ever reward discoveries, use stable scoped reward IDs and idempotent receipts. No income from repeatedly opening a panel, recreating the same representative, reloading a save or rerolling an unknown world. Existing Normal-mode energy rules remain unchanged pending separate review.

## 12. Proposed implementation gates

| Gate | Scope | Exit evidence / dependency |
| --- | --- | --- |
| DISCOVERY-0 | Inventory existing inspector queries, IDs, provenance and player affordances | Source inventory, known gaps, independent read-only negative controls; no causal changes |
| DISCOVERY-1 | Unify inspection language and optional local notes | Player can save and revisit a supported observation; read-only model fingerprint unchanged; basic navigation unaffected |
| DISCOVERY-2 | Bounded atlas, search, lineage and place links | Compatible persisted journal prototype, correct unknown states, no name/array-index aliasing, narrow-screen evaluation |
| DISCOVERY-3 | Historical comparison and evidence-linked investigations | Correct time domains, missing records displayed, controlled comparisons clearly distinguished from ordinary observations |
| DISCOVERY-4 | Optional survey and instrument prototype | Separate authorization for any causal measurement; stable IDs, calibration, resource accounting, repeated-read invariance |
| DISCOVERY-5 | Cross-world discovery and cultural accounts | Accepted world/timeline identity and chronological persistence; no retroactive history or player/society knowledge leaks |
| DISCOVERY-6 | Optional unknown-law investigations | MYSTERY dependencies, ordinary-world negative controls, spoiler audit, no guaranteed extraordinary outcome |
| DISCOVERY-7 | Release evaluation | Performance, save recovery, accessibility, independent playtest, model/page gates; scope approved by Director |

The first release should target gates 0–3 only to the extent that existing records, performance and UI can support them. A minimal useful atlas can consist of a small set of explicit bookmarks and comparisons. Instruments, causal research, hidden-law discovery and cross-world exploration must not block the foundation release. Do not begin this work while Freebuff is completing a different authorized acceptance candidate unless the Director assigns an isolated track.

## 13. Proposed verification scenarios — none executed

| ID | Scenario | Required result |
| --- | --- | --- |
| D01 | Open, close and filter inspection repeatedly at fixed model time | Authoritative fingerprint and RNG unchanged |
| D02 | Compare watched and unwatched worlds with identical committed actions | Same authoritative trajectory; observation state may differ |
| D03 | Save and reopen a lineage observation | Stable subject, time, units, provenance preserved |
| D04 | Rename or reorder living lineage records | Reference resolves by ID, not name or index |
| D05 | Death archive holds source | Recorded fate and cause shown, no invented details |
| D06 | Record is lost or unrecorded | Correct unknown/lost/unrecorded distinction |
| D07 | Inspect representative rather than individual | No fabricated personal identity or birth history |
| D08 | Compare cover and estimated density | Incompatible quantities not presented as same unit |
| D09 | Compare annual climate and local presentation | Distinct time/support/provenance labels |
| D10 | Inspect cap displacement | Computational displacement not mislabeled ecological starvation |
| D11 | Revisit old landmark after rebase | Absolute geography preserved; no dependence on renderer origin |
| D12 | Open sparse historical series | Missing intervals visibly unknown; no invented history |
| D13 | Save an experimental fork | Original timeline unchanged; result explicitly attributed |
| D14 | Read same optional instrument measurement repeatedly | No rerolled noise, resource or time gain |
| D15 | Ordinary profile produces noisy reading | No unjustified hidden-law claim |
| D16 | Hidden profile with no useful local signal | No spoiler from labels, notifications or ordinary exports |
| D17 | Compare conflicting society account and ledger event | Attribution preserved; neither silently replaces other |
| D18 | Save player knowledge while society remains uncontacted | No causal transfer of knowledge |
| D19 | Load two worlds with identical seed or name | References resolve only to correct IDs/timelines |
| D20 | Corrupt journal import or interrupt write | Old valid journal remains; model untouched |
| D21 | Reach proposed journal budget and cancel expensive search | Bounded resources, clear feedback, no causal eviction |
| D22 | Repeat observation/reload/optional reward attempt | No duplicate energy grant or progression exploit |
| D23 | Phone, keyboard and reduced-motion play | Readable provenance, easy exit, no mandatory tutorial or audio |
| D24 | Independent exploratory play with no rare events | Player can describe a meaningful observation or clearly report lack of interest; no forced positive result |

Tests should cover incorrect identities, stale time, fabricated zero, wrong units, leaked law metadata and mutation of the model as negative controls. Retain raw evidence, build identity and failed results under BUILD-PROCESS-001. An independently read source query is not an executed gate. A synthetic fixture is not an observed emergent world. No single aggregate discovery score should replace the separate correctness and playability results.

## 14. Director decisions, risks and non-goals

Open decisions: default ordinary-information versus optional limited-information presentation; whether manual names are personal aliases or public model labels (recommend personal aliases); first journal persistence/export approach; acceptable retention and storage budgets; whether discoveries ever grant existing Normal-mode rewards (recommend no new rewards initially); explicit spoiler diagnostics; and whether survey instruments should eventually be Creator tools, inhabitant tools or both.

Main risks: exposing a wall of statistics instead of rewarding curiosity; confusing reconstruction with record; corrupting observation neutrality by adding causal data writes; loss or aliasing of historical references; encouraging grinding for rare worlds; and trying to implement a complete scientific simulation before the core landscape is ready. Stop if the new interface duplicates a working inspector without making a real player task easier, or if its implementation requires unauthorized save/model changes. Prefer one complete, enjoyable investigation over dozens of empty catalogue categories.

**Non-goals:** No compulsory research rank; no fabricated species, artifacts, myths or histories; no all-knowing generated explanations; no paid LLM dependency; no change to evolutionary rules or power economy; no guarantee of extraordinary laws; no direct causal authority for journal data. This specification cannot grant merge authority, change a model/page gate, or close an outstanding finding.

Success is a player who discovers something they care about, understands what is known and what is not, and can find it again. The game earns that experience by preserving the distinction between the universe and what its observers know about it.
