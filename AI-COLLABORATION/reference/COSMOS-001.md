# COSMOS-001 — The Infinite Cosmos

**Status:** independent design proposal; no implementation authorization.  
**Author:** independent auditor/designer, GPT.  
**Source baseline:** `JexBrobeck/spore2-snapshot` at `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`.  
**Proposed repository path:** `AI-COLLABORATION/reference/COSMOS-001.md`.  
**Companion proposals:** EMERGENT-COSMOS-001, LIFE-001, CIV-001, PLAYER-001.  
**Dependencies for eventual integration:** accepted performance and save contracts, stable identity and chronology, M6 spatial architecture, and explicit Director authorization. No canonical code changes are proposed for the current development session.

## 1. Product promise

The universe is not waiting for the player. Life may arise independently, civilizations may discover their neighbours, stars may change, and societies may disappear before the observer arrives. A player can explore from a living surface to its orbit, visit another body, discover a nearby star and eventually follow the histories of several unrelated biospheres. The emotional continuity established by LIFE-001 and PLAYER-001 must survive this increase in scale.

“Infinite” describes an open-ended exploration ambition, not a promise to simulate infinitely many objects, store unlimited histories or create a physically exact universe. A bounded, convincing first solar system is more valuable than a billion interchangeable planets. The universe may be sterile, sparsely inhabited or rich in life; no mandatory space stage or guaranteed alien encounter.

## 2. Source inventory and limitations

These observations come from direct source inspection, not runtime testing. Experimental branches are not assumed integrated.

| Source | Existing foundation | Required extension |
|---|---|---|
| `game.js:10–25`, `makeSystem` | Seeded star luminosity, 4–6 bodies, orbital distances, sizes, moons, home world and claims | Stable system/body identities; independent origin and evolution |
| `game.js:28–39`, `ensurePlanet` | Lazy initialization; non-home worlds normally dry and/or initially without life; calls `wipePlants` for non-home bodies | Separate physical initialization, natural biosphere formation, access and knowledge |
| `game.js:42–51`, `makeCustom` | 1–6 custom bodies with rocky/water and balance choices | Versioned universe recipes and explicit scenario overrides |
| `loop.js:18–24`, `stepAll` / `endStep` | Claimed initialized planets advance, including unseen roamers; calendar increments on completed step | Independent world lifecycles, scheduling barriers and cross-world transactions |
| `clock.js` | Fixed 48 steps per ordinary year, speed multipliers, real-time debt cap, hidden-tab handling | Explicit shared epoch, deterministic coarse schedules and bounded catch-up |
| `vis3d-core.js`, `orbitAngle`, `moonAngle`, `orbitLayout` | Shared orbital angles, stylized log-spaced distances, spherical cell mappings | Separate physical ephemeris from view scale and local coordinates |
| `powers.js`, `snapshotGame` / `restoreGame` | Saves one system, each initialized planet and associated roamer | Universe manifest, world records, validated references and atomic replacement |
| `saves.js:1–18` | Version 2 tagged JSON, gzip, typed arrays, scratch validation; 50 MB input limit and additional bounds | Measured storage budgets, versioned chunks and integrity checks; no automatic increase to limits |

Important: the existing `b.size` is a relative game parameter, not an established physical radius in metres. The current orbital period expression in `makeSystem` divides by `sqrt(lum > 0 ? 1 : 1)`, which is effectively one; it does not establish a stellar mass model. Do not interpret stellar luminosity as stellar mass. The current orbit presentation is useful but not evidence of an astronomical dynamics simulation. Physical radius, mass, age and ephemeris require separately approved conventions.

## 3. Design invariants

1. Observation does not determine whether a world exists, when it originated or what its committed history was.
2. Player camera, rendering tier, visit order, device speed and worker completion order cannot silently alter authoritative outcomes.
3. Natural events and explicit player interventions have distinct provenance. Claiming grants player capabilities, not a prerequisite for natural life.
4. A generated visual detail is not automatically an authoritative celestial body, organism, settlement or historical event.
5. No invention of evidence to fill missing history. A model-generated prior history is identified as such; unavailable history remains unavailable.
6. Spacefaring societies have material, energy, demographic and institutional limits; no arbitrary teleportation or free replication.
7. Every approximation has a declared validity domain, version and failure mode. Coarse and detailed simulations must not be presented as interchangeable unless verified.
8. Time and identity are shared across subsystems; saving during a transfer cannot duplicate or erase its payload.
9. Maintain a fully playable ordinary universe without hidden fictional laws. MYSTERY-001 will define optional extensions separately.
10. Preserve the existing sandbox and save lineage. No forced migration of legacy worlds into autonomous galaxies without explicit review.

## 4. Universe identity and generation

### 4.1 Stable hierarchy

Proposed hierarchy: universe → galaxy region → sector → system → star/body → surface region → settlement/cohort/individual. A canonical identity includes universe namespace, generator version and stable parent-local identifier. Names and display positions are not identities. A planet that changes its name, government or rendering representation remains the same body.

Use canonical integer sector coordinates and deterministic local offsets. Define shared-boundary ownership and a stable enumeration order. Do not derive identity from floating-point camera coordinates, array index after filtering, or order of discovery. A root seed plus domain-separated generation keys gives each independent subsystem its own random stream. Store explicit collision handling and generator versions. Seed zero must be valid, not silently replaced by a default.

### 4.2 Generation contracts

Generate immutable catalogue parameters from a versioned recipe. Mutable state includes committed evolution, intervention history, missions and contact. Re-entering a sector may regenerate its static catalogue but must load any committed state and pending events. A new generator version must not reroll an old discovered planet. Keep migration mappings or preserve the old generator; never silently reinterpret its IDs.

Start with a finite catalogue of nearby systems in a seeded region. Evaluate distributions over many seeds before adding larger galaxies. Avoid a universal template of one Earth analogue, one habitable moon and several identical barren worlds. A diverse catalogue must still obey configured physical and gameplay constraints. Start with single stars; binary stars, compact remnants and unusual orbital systems are later extensions, not prerequisites.

### 4.3 Suggested astronomical parameter record

Star: identity, age, mass, luminosity, evolutionary state, spectrum proxy, activity, recipe version. Body: identity, parent, mass/radius convention, orbit elements, spin, tilt, internal heat, atmospheric and volatile inventories, origin epoch. Keep unit tags and distinguish sampled model inputs, derived values and presentation controls. Do not infer mass from current relative size without a density assumption. All numeric inputs require finite and physically/model-valid ranges.

A physical orbit option could begin with circular two-body approximations: period P = 2π sqrt(a³ / G(M+m)); stellar flux F = L/(4πa²). These are model equations, not guarantees of orbital stability. Eccentric orbits, tides, moon perturbations and stellar evolution need independent calibration. No full N-body requirement for the first milestone. Keep stylized orbital layouts explicitly labelled when distances or sizes are compressed.

## 5. Three independent state dimensions

A single flag such as `claimed` cannot represent the future universe. Separate:

- **Physical lifecycle:** catalogue-only, initialized, committed evolving, archived/destroyed. Physical existence is not gated by ownership.
- **Computation residency:** unloaded descriptor, saved checkpoint, coarse active state, detailed active state, rendered local representation. Residency is a resource policy, not a biological event.
- **Knowledge and agency:** unknown, remotely detected, surveyed, visited; player permissions and society ownership remain separate fields.

A visited body may become unloaded while its history continues under its approved model schedule. An unknown system may already contain a civilization whose emissions or probes have observable consequences. An unclaimed inhabited planet is not empty land awaiting appropriation. The sandbox observer can see or intervene according to mode and explicitly defined powers; civilizations have their own territorial claims.

## 6. Time: one causal chronology

The current game has an ordinary step counter, `system.t` and deep-time pace; the latter must not be casually identified with physical orbital time. Audit the exact meanings of `year`, `geoYears`, step index and `system.t` before introducing a cosmic epoch. Define one authoritative time contract with integer or split integer epoch representation capable of billions of years plus local fine resolution. Avoid relying on a single floating-point timestamp for both microscopic and galactic events.

Separate simulation time, presentation animation time, observation time and signal emission/arrival time. A moving orbit may be visually time-compressed but cannot change a mission's physical arrival just because the camera animation changes speed. Display the time domain and pause state. The current CloseUp behavior pauses planetary time while its local patch runs; preserve it until a separately reviewed replacement contract exists. Do not claim concurrent planet advancement in a paused view.

### 6.1 Scheduling barriers

Use deterministic event ordering by epoch, event category, source identity and monotonic sequence, with explicit tie rules. Cross-system transfers commit only when source and destination have reached the required boundary. A partially processed step cannot pay energy or release a payload twice. Worker completion order is not event order. Work may span frames, but logical time does not skip work because a device is slow. Save the pending phase/cursor and queued transactions; restore exactly once.

### 6.2 Time acceleration

Advance to the next scheduled event or stable boundary rather than blindly skipping individual years that contain meaningful events. Coarse time leaps require an explicit model, not omission of difficult steps. A predicted major event may prompt optional slowing or pausing; the player can decline. Do not force time to slow merely because an unobserved civilization develops a technology unless that behavior is configured. The existing hidden-tab pause should remain the default; no offline simulation without explicit user choice and a separately approved design.

## 7. Computational architecture: finite active universe

The most dangerous shortcut is to simulate every planetary grid at full resolution forever. A 144×72 world contains 10,368 cells. Just one 32-bit field occupies 41,472 bytes before overhead; twenty such fields occupy about 0.83 MB. One thousand worlds would consume about 829 MB for those fields alone, excluding species coverage arrays, settlements, histories, runtime allocations, rendering resources and saves. This is arithmetic, not a measured memory footprint. Full planetary simulation must remain bounded.

### 7.1 Candidate representations

| Representation | Contains | Does not claim |
|---|---|---|
| Catalogue | Immutable system and body recipes | A detailed current biosphere |
| Historical summary | Committed epoch, aggregate climate/life/society state, scheduled events and uncertainty | Exact individual histories |
| Detailed planet | Existing grid, ecological and civil state, approved local history | All individuals at full resolution |
| Local observation | Streamed terrain, representative organisms, selected persistent lives | Authoritative creation of organisms by rendering |
| Archive | Compressed snapshots, surviving events, references and loss metadata | Complete recoverable history after eviction |

Persist mutable changes even when detailed state is unloaded. Catalogue regeneration is not a replacement for replaying committed history. An LRU cache may evict geometry and decoded buffers, not authoritative changes. Bound queue length, resident memory, archive bytes and work per logical tick independently.

### 7.2 Alternative evolution strategies

A: exact checkpoint plus deterministic replay from origin. Strong visit-order equivalence but potentially expensive for long histories. Useful as reference on small fixtures.

B: precomputed deterministic epochs and event summaries independent of observation. Efficient for distant systems, but low detail may lose causal mechanisms. Freeze the generated history recipe and identify reconstructed detail.

C: adaptive coarse and detailed models with explicit promotion/demotion. Highest flexibility, highest risk that camera-dependent model choice changes outcomes. Must not be selected solely by camera if fidelity affects authoritative outcomes.

Recommended experimental sequence: use exact replay on a small number of worlds as reference; evaluate fixed coarse schedules defined at universe creation, independent of camera; then consider hybrid scheduling only after error and causality contracts pass. Do not promise exact equivalence between coarse and detailed dynamics. If promotion cannot preserve prior commitments, restrict it to presentation or declare a distinct simulation mode chosen before world creation. Never rewrite a recorded war or extinction because the player zoomed in.

### 7.3 Catch-up and materialization

For an unloaded body, track `lastCommittedEpoch`, checkpoint identity and events due before the requested epoch. A visit requests a materialization job, not new evolution parameters. The scheduler may show a progress indicator, remain at the last verified epoch, or offer cancellation of the view request while preserving required authoritative work. No blocking multi-million-year replay inside one render callback. Use bounded queues and measurable backpressure. The player cannot exploit switching views to duplicate a reward or avoid a due event.

## 8. Natural origins and independent biospheres

Do not automatically make every wet planet produce life. Initial conditions, geological history, atmospheric chemistry, temperature, energy gradients and contingent origin mechanisms constrain eligibility. The origin model is a game approximation with tunable probabilities; there is no validated universal probability of abiogenesis here. Separate natural origins from player seeding, impact-delivered life and intentional biological transfer. Use source provenance and distinct ancestry roots.

A small reference matrix should include sterile worlds, microbial worlds, diverse non-intelligent biospheres, one intelligence origin, multiple independent intelligences, and post-extinction worlds. These are controlled test fixtures, not guaranteed outcomes for random seeds. Independent worlds must not share ancestry simply because they use the same creature template. Related organisms transported by missions must retain biological provenance.

Apply LIFE-001 and CIV-001 contracts when detailed individual and cultural identity are available. A summary-only civilization can have a known aggregate event without a named inventor. On materialization, do not fabricate an authoritative person who supposedly caused an already committed discovery unless the history model actually retained that fact. Distinguish reconstructed biographies from recorded individual lives.

## 9. Autonomous space development

Space technology is a set of capabilities, not a single unlock called “space age”. A civilization requires a reason, research, energy, materials, precision manufacturing, transport, navigation, environmental protection and sustained institutions. Different anatomy, environment and resources produce different paths. An aquatic people may first develop surface-interface infrastructure or remotely operated vehicles; it is not required to mimic a terrestrial rocket program.

Proposed capability graph: observation of sky → predictive astronomy → high-energy engineering → controlled launch or equivalent transport → navigation → communications → reliable life support or autonomous probes → orbital infrastructure → interbody logistics. Dependencies can be alternative sets. The graph permits stalled progress, loss, rediscovery and imported knowledge. Skills are not sufficient by themselves; production capacity and operating costs matter.

### 9.1 Mission lifecycle

`proposed → funded → built → ready → launched → in transit → arrived / failed / aborted → completed / recovered`.

Each mission has stable ID, owner, origin, destination, planned trajectory approximation, departure epoch, arrival estimate, reserved resources, actual payload, reliability assumptions, status and event references. A mission in transit is not a visual particle: it is a committed transaction with custody of cargo and passengers. Cancel before departure releases reservations according to explicit rules; failure after departure accounts for lost resources and lives. Arrival is idempotent across save/load. A visual spacecraft is derived from committed mission state, not the source of that state.

Begin with abstract interbody logistics on one system. No detailed propulsion or orbital combat requirement. Introduce travel durations and energy costs with documented gameplay approximations. Any later faster-than-light mechanism belongs to an explicitly fictional universe law and must specify limitations, costs and causal ordering; ordinary universes remain fully functional without it.

### 9.2 Settlements beyond the home world

An outpost needs power, supplies, waste handling, habitat pressure/temperature compatibility, construction and maintenance. Population growth and migration obey accounting. Remote probes do not found inhabited towns. A colony is not automatically self-sufficient; disruption of logistics can cause abandonment, consolidation or loss. Political independence, trade and cultural divergence build on CIV-001 rather than a universal empire conquest ladder.

## 10. Contact, information and uncertainty

Separate objective simulated state from what each civilization and the player knows. Observer mode may allow omniscient inspection if explicitly chosen; discovery mode exposes only surveyed evidence. Changing knowledge policy must not change underlying natural history. Signals carry origin, emission epoch, arrival epoch, modality, confidence and evidence references. In ordinary physical mode, information travels at finite speed; a simplified instantaneous observer view is a clearly distinguished player affordance, not an in-world communication channel.

Contact stages: anomaly, repeated detection, plausible artificial signature, confirmed counterpart, attempted communication, partial interpretation, reciprocal contact, ongoing relationship. Stages need not all occur. A signal can be natural, old, extinct, misinterpreted or deliberately misleading. Translation depends on shared concepts, signal modality and evidence; avoid instant universal speech. Do not reveal a hidden law or civilization via an incidental UI debug label.

Interspecies diplomacy uses CIV-001 actors and institutions rather than treating species as monolithic factions. Trade, science, aid, competition, quarantine, conflict and indifference are all valid. Disease transfer requires a compatibility model; do not assume alien pathogens always infect every biosphere. A first-contact event should not force war or friendship. Store actual communication and decisions, not fabricated motives.

## 11. Dead worlds and archaeology

A civilization can disappear while its structures, orbital debris, signals and knowledge survive. Define separate lifetimes for biological survival, institutional continuity, material ruins and discoverable records. Decay depends on environment, material, time and maintenance. A ruined station does not imply the extinction of its creators. Evidence can establish abandonment without establishing cause. A player may discover several competing interpretations, with the ledger distinguishing known causes, inferred hypotheses and unavailable records.

Persist a bounded archaeological record independent of camera attention. Important sites can have compact immutable descriptors; detailed presentation is regenerated deterministically. If an archive loses evidence, show the loss explicitly. Never regenerate a contradictory history from a new seed to fill the gap. Existing lineage death-archive semantics inspire this distinction but are not a complete cosmic history solution.

## 12. Cosmic exploration and visual language

Build a continuous conceptual scale chain: region map → star system → orbit → globe → regional surface → local landscape. Actual seamless travel is a later presentation achievement, not a prerequisite for a correct identity contract. Preserve selected body, geographic focus, heading and return destination across transitions. The player can use direct navigation without having to watch every journey; physical society missions still take their committed travel time.

System view: moving planets and moons, orbit paths, selected-body lighting, clearly marked stylized scale, survey state, mission paths and temporal controls. Regional star map: distance and direction, system status and uncertainty, filters, routes, bookmarks. Surface: integrate M6 only after its own acceptance; show a stable landing identity, local horizon, terrain, atmosphere and biological models. Do not create a second independent planet-rendering engine unnecessarily.

Avoid a HUD that hides the world. Use optional scientific overlays for climate, resources, biosignatures, trade and historical sites. Mobile navigation should retain readable labels, a safe back path, touch target spacing and optional reduced motion. Separate decorative star fields from selectable catalogue bodies. Every selectable object resolves to a stable ID; no misleading fake destinations.

## 13. Player experience and discovery journal

Use PLAYER-001's discover → investigate → decide → advance → remember loop across cosmic scales. Example: the player sees a repeated signal from a nearby system, surveys its source, discovers a silent orbital habitat, reads surviving records and bookmarks the system. Centuries later, a different civilization might arrive. This is a possible emergent sequence, not a scripted guaranteed story.

The journal should store the player's observation epoch, event epoch, body identity, evidence confidence and user notes. “Discovered today” is not “happened today”. Cross-system comparisons may show independent technological solutions to similar problems. The observer may choose to protect, intervene, experiment or merely watch. Optional goals might involve surveying several distinct biospheres or following the first autonomous mission; do not require every world to develop intelligence, and do not award repeated energy for rediscovering the same object.

## 14. Persistence, storage and migration

Proposed universe manifest: schema and generator versions, root ID/seed, committed epoch, catalogue recipe, per-world checkpoint index, event queue, transactions, journal references and integrity metadata. World records should have versioned headers, length and checksum. Mission and contact records reference stable IDs, not object pointers or array positions. Design atomic save semantics so a manifest cannot point to a half-written checkpoint. Validate all references and quotas before replacing the active universe. A failed import leaves the existing game intact.

The existing save format and maximum sizes remain authoritative until a separately approved migration. Evaluate compact snapshots, incremental storage, compression and bounded archive tiers on representative fixtures; do not simply raise size limits. Browser quota and actual available storage vary; handle quota errors visibly and offer export/recovery rather than deleting player histories silently. Store no raw renderer caches in authoritative saves. Preserve old save decoding and test interrupted saves, unsupported versions, duplicate IDs, dangling references, malformed numbers and maliciously oversized input.

Legacy worlds should default to their historical one-system/claimed-world semantics. An optional conversion should create a distinct save with recorded migration provenance and no loss of the original. New autonomous universes use a new explicit creation option when approved. Do not silently change reference hashes.

## 15. Performance and measurement contract

Initial research must price actual CPU work, JS heap, serialized bytes, decoded state, GPU resource counts and frame intervals separately. Resource counts are not direct GPU memory bytes. A large theoretical galaxy count is not a benchmark. Measure both desktop and phone-sized views on qualified hardware; browser emulation is not physical mobile evidence. Use Codex's native provenance and sampling methods where appropriate after independent authorization.

Suggested experimental workload ladder (not permanent caps): one detailed world; two detailed worlds with a mission; eight world summaries; 64 descriptors plus a few summaries; a region with hundreds of catalogue entries. For each, measure creation, tick throughput, p50/p95/p99 work, maximum frame interval, catch-up latency, cancellation, resident memory, save/load bytes and restoration fingerprint. Compare the same fixtures and approved simulation schedule. Budget queues before allocation; reject pathological parameters. Keep performance budgets independent of acceptance thresholds until reviewed; never lower an existing gate to make a new system pass.

## 16. Implementation roadmap and dependencies

| Milestone | Deliverable | Gate before advancing |
|---|---|---|
| COSMOS-0 | Inventory units, time, RNG, claims, save and orbital contracts | Written authority map and baseline fixtures; no production edits |
| COSMOS-1 | Pure versioned catalogue and stable identities | Generation order invariance, collision tests, finite values, legacy identity unaffected |
| COSMOS-2 | Small autonomous multi-body scheduler | Exact reference replay, committed epochs, pause/save/load and observation invariance |
| COSMOS-3 | Natural origin and independent histories | Multiple/zero origins, provenance and controlled fixtures; scientific assumptions documented |
| COSMOS-4 | Coarse history research and storage prototype | Accuracy envelope, committed-event continuity, bounded work, explicit model mode |
| COSMOS-5 | Autonomous interbody missions and logistics | Conservation, exactly-once arrival, failure and interrupted-save recovery |
| COSMOS-6 | Survey, contact and interspecies knowledge | Signal chronology, uncertainty, translation and CIV identity integration |
| COSMOS-7 | Multi-system navigation and 3D integration | Stable focus and return path, measured resource lifecycle, accepted M6 dependencies |
| COSMOS-8 | Playtesting, balance, migration and release qualification | Independent gameplay reports, native performance, compatibility and save gates |

First vertical slice: one home world and one independently evolving unclaimed neighbour in a single system. Demonstrate equal histories when visited in opposite orders. Then let one society launch an abstract probe to the other body. Do not start with a procedurally rendered galaxy or interstellar empire simulation. This slice establishes the difficult causal contracts before scaling up.

## 17. Verification matrix

1. Same root seed/version, sectors requested in reverse order: identical catalogue identities and parameters.
2. Adjacent sector boundaries and negative coordinates: no duplicate body IDs or missing owned records.
3. Same name and relative size on different bodies: distinct world identity and no shared mutable state.
4. Zero seed and extreme legal parameters: deterministic finite catalogue.
5. Two unclaimed planets advance independently; claim/visit does not retroactively change their history.
6. Paired runs with different cameras, renderer tiers and observation orders: identical committed outcomes for the same schedule and interventions.
7. Slow versus fast device and reordered workers: deterministic event order and final state.
8. Pause, hidden tab and cancelled materialization: no extra simulated time or energy reward.
9. Save during an incomplete logical step: exact continuation and no double payment.
10. Summary-to-detailed materialization: committed events preserved; uncertainties not replaced with false exact claims.
11. Repeated unload/reload: same historical record and bounded decoded residency.
12. Independent origins versus transported life: correct ancestry and provenance.
13. Sterile universe and non-intelligent biospheres: fully playable without forced contact.
14. Mission resource reservation, cancellation, launch and failure: conservation under defined sinks.
15. Save before/after arrival and duplicate event replay: cargo and population applied exactly once.
16. Contact with delayed signal: knowledge never predates arrival under finite-speed mode.
17. Extinct sender with surviving old signal: no false claim that civilization is presently alive.
18. Incompatible biospheres: no automatic disease transfer or assumed mutual habitability.
19. Ruin decay and lost archive: recorded history remains truthful; unknown cause stays unknown.
20. Legacy world import and malformed universe manifest: original state preserved on failure.
21. Camera descent/ascent and system switching: stable geographic focus, lighting identity and return target.
22. Resource-budget pressure and rapid navigation reversal: bounded queues, actual disposal and no authoritative data eviction.
23. Matched native benchmarks: report all failed captures, identity, raw timings, resource counts and sample sufficiency.
24. Independent playtester follows a self-selected cosmic mystery without developer commands; report confusion, agency, pacing and reasons to return.

## 18. Open Director decisions and exclusions

Open: universe size and catalogue distribution; ordinary versus optional exotic laws; player omniscience defaults; natural origin probability; physical versus stylized orbit policy; coarse model mode; colony agency and intervention rules; acceptable storage and performance envelopes. These should be informed by prototypes and playtesting, not chosen implicitly by this document.

Excluded for now: full N-body physics, mandatory FTL, exhaustive stellar astrophysics, real-time billions of named agents, unlimited storage, scripted alien civilizations presented as emergent, mandatory conquest, automatic offline progression, multiplayer and production integration. None is necessary for the first playable autonomous solar system.

## 19. Evidence and governance

Keep all experimental work on explicitly authorized isolated branches. Preserve raw test results, reference fixtures, failed approaches, screenshots, traces, checksums, manifests and environment records under the permanent evidence policy. Separate model correctness from page and gameplay gates. Publish reproducible checkpoints and direct links. No self-acceptance, no canonical merges, no save-format or reference-hash modifications without approval. M1/PERF-003 and M6 remain independently governed.

**Recommended decision:** retain this as a long-term design-only proposal. When the existing performance and exploration foundations are ready, authorize COSMOS-0 first, then a small autonomous two-world experiment. The player should discover a universe that already has a history, not manufacture its past by looking at it.
