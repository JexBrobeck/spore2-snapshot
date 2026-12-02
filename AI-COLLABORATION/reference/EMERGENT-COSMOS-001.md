# EMERGENT-COSMOS-001 — Independent intelligence and discoverable universes

**Status:** design proposal for Director review, not implementation authorization.  
**Source baseline:** `JexBrobeck/spore2-snapshot` main `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`.  
**Suggested repository path:** `AI-COLLABORATION/reference/EMERGENT-COSMOS-001.md`.  
**Dependencies:** none for design work; production implementation must be separately authorized. M6 landscape work and PERF-003 remain independent.

## 1. Experience and design pillars

The player may watch life emerge, observe distinct intelligent species, follow societies across historical ages, and eventually encounter civilizations exploring their own solar systems. The player is an observer and optional interventionist, not the sole source of progress. A universe may contain no technological intelligence, one origin, many independent origins, or extinct civilizations. No guaranteed progression to space or predetermined dominant species.

A land society and an aquatic society might discover one another after centuries of isolation. They might exchange materials, build shared institutions, misunderstand each other, fight or remain largely indifferent. Their biology, ecology, history and institutions should shape what they build. An unusual universe may contain a fictional physical interaction that some organisms learn to sense or exploit; ordinary universes remain fully playable without it. The rare feature is a secret to discover, not a mandatory victory condition or an imitation of a licensed setting.

## 2. What the current code already provides

Source inspection at the baseline, not a runtime verification:

| Source | Existing seam | Design implication |
|---|---|---|
| `sim.js`, `growCulture()` | Iterates animal lineages; eligibility and learning depend on wits, sociality, share, grasp, needs, prerequisites and contact | Preserve parallel learning; do not invent a single chosen civilization |
| `sim.js`, `_splitOff()` | Copies a lineage for isolated peoples, transfers settlements and records `peopleOf` | Separate cultural divergence from biological species origin in a future data contract |
| `sim.js`, `_civilPre()` | Clears/rebuilds a single ownership array and routes | Audit all consumers before introducing habitat-layered territory |
| `culture.js`, `NEEDS` and `SKILLS` | Anatomy-dependent prerequisites and quality, aquatic alternatives, science, industry, vent power | Extend capability graph rather than a universal ladder |
| `society.js` | Need-driven food, trade, money, institutions, raids and realms | Reuse causal social systems; add species-specific demands and infrastructure |
| `language.js` | Plain-data tongues and divergence | Extend to modality and translation confidence, not universal spoken language |
| `mind.js` | Reads evolved neural weights for temperament | Distinguish observed behavior from a claim of sapience |
| `game.js`, `makeSystem()` / `ensurePlanet()` | One home world; lazy construction and barren non-home worlds | Autonomous world lifecycle is new work; do not pretend current unclaimed planets have independent histories |
| `powers.js`, `snapshotGame()` | Saves system and materialized planets plus roaming state | Future universe state needs explicit versioned persistence and migration |
| `ledger.js`, `clock.js` | Cause recording and fixed-step progression | New events should obey determinism and non-mutating observation |

The architecture map in `docs/how-it-connects.md` is explicitly stale in places; source supersedes it. No full call-graph or regression run was performed for this proposal.

## 3. Identity model — four things that must not be conflated

- **Biological lineage:** ancestry, inherited body/brain traits, population and habitat; existing lineage IDs remain stable.
- **People:** cultural continuity, language, learned capabilities and identity. One lineage may have many peoples. A people may eventually include more than one lineage through migration and integration, without merging biological ancestry.
- **Polity:** governance and jurisdiction; may contain several peoples and multiple species, or be dissolved and reformed.
- **Individual:** a locally materialized organism or a persistent important person. Never assert an individual existed historically when only aggregate data exists.

Proposed IDs are composite `(universeId, systemId, planetId, localId, kind)`; ID allocation deterministic, never from display names. Distinguish independent intelligence origins from peoples split by cultural isolation or by biological descent. An origin records its founding lineage and the evidence of cumulative social learning, not a subjective declaration of consciousness. A people can lose knowledge without losing its lineage identity; a lineage can go extinct while artifacts or adopted cultural practices survive.

Migration must be versioned, preserve original IDs and interpret existing `peopleOf` without manufacturing historical origins. Legacy snapshots lacking sufficient history get `originUnknown`, not invented ancestry. Introduce a read-only mapping before any write path.

## 4. Independent intelligence

Do not gate cognition on human anatomy or one numerical wits threshold alone. Track a capability vector: learning, communication, memory, social transmission, environmental manipulation, planning and cooperation. Existing traits are inputs; new capabilities require measured behavioral proxies and calibration. Multiple independent lineages can improve in different combinations. High intelligence does not guarantee cities, language as humans know it, or industry.

Suggested progression of evidence (not mutually exclusive stages): repeatable individual tool use; transmission across individuals; cumulative retained knowledge; symbolic communication; institutions supporting learning; sustained engineered infrastructure. Each milestone requires an observable causal record, a persistence rule and a loss condition. A population bottleneck, ecological crisis or suppression of inquiry can interrupt progression.

Use per-lineage, per-people and per-research-domain deterministic RNG streams. Never let an unrelated discovery consume the legacy climate or evolution stream. Use capacity constraints, resource availability, survival and opportunity rather than arbitrary story triggers. Preserve zero-origin and multiple-origin outcomes; do not force a target distribution before calibration.

## 5. Shared worlds and habitat-layered civilization

Model jurisdiction as a derived, sparse set of claims with habitat layer, access rights, infrastructure, control strength and polity ID. Initial layers: land surface, shallow water, deep water; aerial activity initially routes rather than a full settlement layer. Land and water may coexist in one geographic cell. A beach, estuary, vent or port can become a contact interface; overlap is not automatic war.

Contacts have direction, medium, travel time, reliability and history. Separate physical encounter from successful communication. Different sensory modalities (sound, visual signals, chemical or electrical cues) affect translation. Shared signaling conventions may develop without identical native language. Misunderstanding must be derived from incomplete information, not a blanket species hostility coefficient.

Trade requires compatible goods, transport, storage and exchange terms. One society might provide durable manufactured materials, another marine food or access to deep resources. Diet, habitat, disease compatibility and technology constrain migration and mixed settlements. Treat disease crossing between species as conditional, not automatic. Cultural integration does not erase biological identity. Territorial conflict arises through material pressures, grievances, institutions and decisions, using existing diplomacy where appropriate.

## 6. Technology as capability, not a universal ladder

Extend the current skill graph with alternate prerequisites and implementation families. Each knowledge node separates principle, evidence, engineering competence, infrastructure and actual deployment. An invention is not a manufactured object; manufacturing requires resources, energy, tooling, maintenance and a use case. Technology can diffuse, be independently invented, or be lost.

Example capability families (fictional game systems, not real-world engineering instructions):

| Capability | Terrestrial path | Aquatic path | Constraint |
|---|---|---|---|
| High-temperature processing | Furnaces | Sealed thermal workshops | Heat source and materials |
| Mechanical power | Heat engines, wind, water | Vent gradients, currents | Conversion and upkeep |
| Long-range communication | Optical or radio networks | Acoustic relays, surface stations | Medium and infrastructure |
| Precision fabrication | Machine workshops | Specialized sealed workshops | Manipulation, tolerances, materials |
| Atmospheric access | Aeronautical systems | Surface habitats and collaboration | Habitat survival |
| Orbital access | Launch infrastructure | Shared or autonomous surface platforms | Energy, mass and industrial capacity |

Advanced devices can include luminous field tools and ceremonial or defensive blades as fictional technology. They require an applicable in-universe phenomenon or ordinary technological implementation, an energy budget, materials, containment and expertise. They should not be guaranteed by sapience, made by every culture, or use trademarked names/visual identity as default content. No real construction recipe is part of this design.

## 7. Universe laws and hidden phenomena

### 7.1 Stable creation-time law manifest

Introduce an optional, versioned universe law manifest in a future save schema. Generate it from a separate universe-law seed namespace at creation; never reroll on observation, travel, loading or player curiosity. Existing saves migrate to ordinary laws unless the Director explicitly approves another policy. Default ordinary physics remains unchanged when the feature is absent.

Potential profiles: ordinary; weak anomalous interaction; rare biologically coupled interaction. These are design candidates, not calibrated probabilities. Director chooses allowed frequencies and whether a new-game option exposes, excludes or conceals unusual laws. Do not promise cryptographic secrecy against a player inspecting their own local save. UI secrecy means avoiding accidental spoilers during ordinary play.

### 7.2 Example original phenomenon: the Lattice

Working name only. A fictional interaction permits some materials and evolved biological structures to couple to an otherwise difficult-to-detect field. Define its game rules before its effects: available energy, coupling coefficient, range, noise, locality, saturation, conservation/accounting and failure behavior. Start with a weak passive signal, not unrestricted telekinesis. Biological coupling may arise through ordinary mutation and selection when useful, but need not arise in every unusual universe. A microscopic symbiont is one possible evolutionary route, not a required explanation. No species is destined to wield it.

Possible discovery ladder: unexplained reproducible observation → competing explanations → controlled experiments → calibrated detection → material coupling → costly devices. A culture may interpret anomalies through myths long before scientific testing. Beliefs can be wrong. The world never changes a physical law to make a belief true. Scientific evidence is distinct from a society's confidence and the player's knowledge.

No magical shortcut around ordinary ecology or infrastructure. A society can discover a field and still be unable to exploit it. Limit interactions to a small set of testable game effects. Any effect on evolution, energy or motion must enter the authoritative model through an approved contract; visual effects alone cannot create resources.

### 7.3 Knowledge and disclosure

Keep separate stores for truth (law manifest), observations (events), hypotheses (people's beliefs), reproducible knowledge (capabilities), and player discoveries (UI). The ledger records causes but is not a simulation input. A separate authoritative research state may use observations to update hypotheses. Never reveal hidden laws in default tooltips, achievements, save titles or ordinary logs intended for players. Developer diagnostics explicitly opt in to spoilers.

## 8. Autonomous planetary and interplanetary history

Current non-home planets are lazy and barren by design. Introduce a separately authorized lifecycle: unmaterialized descriptor → deterministic geological/ecological summary → active coarse simulation → detailed resident world. Habitability is necessary but not sufficient for life. Natural origins, migration and deliberate seeding have distinct provenance. Claiming a planet is a player relationship, not an initialization switch that determines whether independent history exists.

A world's timeline must depend on universe time and declared simulation policy, not the order of player visits. Offline catch-up requires deterministic checkpointing and explicit approximation semantics. Exact equivalence to fully stepped evolution is a testable goal only where the same model is executed; approximate dormant summaries cannot be called exact. Never invent detailed individual histories when only aggregate evolution was simulated.

Interplanetary missions are authoritative resource-bearing entities with origin, destination, departure, arrival, cargo, crew or autonomous payload, mission purpose and uncertainty. Orbit visuals read the same ephemeris convention as mission scheduling, but presentation does not step time. Contact can begin with signals, probes, artifacts, observation or arrival. Interstellar travel is later scope; no faster-than-light mechanic is implied by the anomalous law proposal.

## 9. Player experience

The core loop is observe → ask why → follow causes → optionally intervene → see consequences. A planet view should show distinct population distributions, cultural territories and trade routes without clutter. At ground level, reveal settlements and organisms that correspond to records or explicitly labelled representative materialization. Use a discoveries journal organized by evidence rather than a checklist of guaranteed secrets. Offer filters for species, peoples, polities, known technologies, signal confidence and historical periods. Keep hidden laws out of the standard technology catalogue until discovered.

Illustrative playthrough: Two independently evolved lineages develop on opposite sides of a coastal boundary. The aquatic people learn vent-based power; land people develop atmospheric instruments. They trade through a shared estuary and gradually develop translation. One group observes unexplained sensor readings; the other independently measures the same effect. A joint institution establishes reproducible evidence and eventually fabricates a specialized field device. In an ordinary universe, the same observation might instead be instrumental noise. No script guarantees this sequence.

## 10. Implementation roadmap (each phase independently approved)

### EC-0 — Read-only identity and capability audit
0.1 Map every lineage, people, settlement, ownership, diplomacy, save and UI consumer. 0.2 Extract existing multi-lineage fixtures and distinguish actual independent origins from splits. 0.3 Build read-only reporting and baseline identity tests. Exit: source-linked gap map and deterministic fixtures; no save or model changes.

### EC-1 — Identity separation prototype
1.1 Define schemas and composite IDs. 1.2 Implement isolated legacy mapping with unknown states. 1.3 Test splits, biological divergence, extinction, absorption and knowledge inheritance. 1.4 Propose migration only after round-trip and old-save review. Exit: independent identity invariants, no duplicate counts or fabricated ancestry.

### EC-2 — Concurrent intelligence and contact
2.1 Define behavioral proxies and calibration harness. 2.2 Test independent origin scenarios. 2.3 Implement sparse habitat claims and contact graph in isolation. 2.4 Add modality-aware communication and resource-driven exchange. Exit: ordinary, two-origin, isolation, contact, coexistence and extinction fixtures, with causal explanations.

### EC-3 — Advanced capability graph
3.1 Audit existing skill dependencies and knowledge loss. 3.2 Model research, fabrication and deployment separately. 3.3 Add alternate technological pathways. 3.4 Test resource scarcity, interrupted research and diffusion. Exit: no free resources, no impossible prerequisites, no forced universal ladder.

### EC-4 — Optional law and discovery prototype
4.1 Define ordinary profile and explicit fictional law equations. 4.2 Implement deterministic manifest and RNG isolation in a standalone prototype. 4.3 Add observation, hypothesis and experimental verification. 4.4 Test absent/present laws, false positives, repeatability, energy limits and spoiler controls. Exit: ordinary profile preserves baseline behavior; no production mutation without authorization.

### EC-5 — Autonomous worlds and orbital societies
5.1 Specify universe clock and lazy-world lifecycle. 5.2 Test materialization order independence and approximation bounds. 5.3 Implement isolated multiworld resource/mission accounting. 5.4 Add contact and autonomous mission choices. Exit: deterministic travel, resource conservation, save/load and no dependence on viewing order.

### EC-6 — Presentation and playtest
6.1 Integrate approved identity/capability reads into UI. 6.2 Coordinate geographic/settlement/organism presentation with M6 after its gates. 6.3 Test discovery UX without spoilers, inspectability and player agency. 6.4 Independent Claude playtest when available. Exit: qualitative playtest plus model and page gates, no claim of completion from screenshots alone.

## 11. Required acceptance matrix

| Fixture | Required result |
|---|---|
| Ordinary universe, feature off | Legacy deterministic reference preserved, no new RNG consumption |
| Two isolated lineages | Both can progress independently; no contact knowledge before contact |
| Cultural split | New people identity, no false independent biological origin |
| Shared coastal cell | Habitat claims coexist with explicit contact rights and no double population |
| Knowledge loss | Skill loss/recovery, no spontaneous infrastructure or manufactured goods |
| Absent anomalous law | No genuine coupling or field technology; hypotheses may be mistaken |
| Present anomalous law | Stable bounded effect, evidence precedes engineering, no conservation violation |
| Save mid-step | Reload/replay yields same authoritative state for supported exact modes |
| Different visit order | Same authoritative histories or explicitly bounded approximation differences |
| Resource-limited mission | Cannot depart with nonexistent cargo, energy or crew |
| View-only inspection | No model RNG draws or state mutations |
| Dense multiworld workload | Measured CPU/memory/save growth; bounded active residency; no invented timings |

No numerical rate targets are proposed yet; calibrate with multiple seeds, long runs and reference fixtures before requesting approval. A failed or unrun test is documented rather than silently ignored.

## 12. Director decisions and risks

Open decisions: rarity and opt-in policy for unusual universes; player knowledge versus secrecy; whether natural abiogenesis occurs on unclaimed worlds; acceptable dormant-world approximation; whether mixed-species peoples are desired in first implementation; technology tone and naming. Recommended defaults are ordinary laws, rare optional anomaly profiles, no forced sapience or spaceflight, and deterministic aggregate simulation rather than planet-wide individual agents. These are recommendations, not decisions already made by the Director.

Major risks: scope explosion, conflated identity, hidden feature spoiling, technology trees biased toward humans, uncontrolled long-run state growth, inconsistent clocks, and visual materialization being mistaken for authoritative ecology. Mitigate with isolated spikes, immutable evidence, explicit migration approvals, measured budgets and separate acceptance gates.

## 13. Governance and evidence

This document grants no code implementation, production merge, save migration, reference-hash change or threshold change. The existing M6 and PERF-003 priorities remain intact. Future deliverables must publish source, tests, raw data, screenshots and failures in revision-specific repository evidence indexes. Design branch suggested: `gpt/design-emergent-cosmos` or a separately named director-approved branch. Do not publish into an active implementation branch.

Source links (pinned):
- https://github.com/JexBrobeck/spore2-snapshot/blob/5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5/sim.js
- https://github.com/JexBrobeck/spore2-snapshot/blob/5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5/culture.js
- https://github.com/JexBrobeck/spore2-snapshot/blob/5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5/game.js
- https://github.com/JexBrobeck/spore2-snapshot/blob/5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5/docs/how-it-connects.md
