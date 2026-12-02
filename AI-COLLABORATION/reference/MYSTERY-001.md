# MYSTERY-001 — The Unknown

**Status:** independent auditor-authored design proposal, revision 1; not approved for implementation.
**Project:** Spore 2 / Planet Lab. **Source baseline:** `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`.
**Companion proposals:** EMERGENT-COSMOS-001 (especially §7), LIFE-001, CIV-001, PLAYER-001, COSMOS-001.
**Intended repository path:** `AI-COLLABORATION/reference/MYSTERY-001.md`.

## 1. Product promise

A universe may contain physical interactions its inhabitants have not discovered. These interactions may be absent altogether. An organism can exploit an unfamiliar environmental cue before it has any concept of physics. A civilization can develop a myth about that cue, later reject the myth, and eventually build instruments that expose the underlying interaction. Another civilization may independently arrive at a different engineering application. Discovery is a consequence of a consistent simulated world, not a reward for reaching a hidden experience level.

The desired feeling is wonder tempered by uncertainty. The player may encounter behavior that is initially indistinguishable from ordinary sensory adaptation, a peculiar material in ruins, or a puzzling historical observation. Investigation should yield useful evidence even when the eventual explanation is ordinary. A universe with no extraordinary interaction is not an incomplete game. Its biology, civilizations, exploration, technology and history must be fully enjoyable.

This document develops the provisional Lattice idea from EMERGENT-COSMOS-001 into an experimental rule contract. It does not select a final franchise identity, fictional cosmology, appearance, rarity or permanent balance values. All names are working names. Extraordinary abilities and luminous field tools are original fictional game concepts, not reproductions of an existing franchise or instructions for constructing real devices.

## 2. Source inventory and limits

Read-only source inspection at the baseline identified the following opportunities. These are descriptions of existing source responsibilities, not evidence that the proposed systems already work.

| Source | Existing contract | Proposed extension boundary |
| --- | --- | --- |
| `culture.js` | Skills require prior knowledge and anatomical capabilities; some requirements affect quality | Add optional, evidence-gated capabilities only in a separately approved capability experiment |
| `design.js` | Parametric design variation/selection and option scoring, using the planet's RNG | Reuse the design vocabulary; isolate optional experimentation RNG before integrating new calls |
| `mind.js` | Reads temperament and gains from existing neural-network senses and actions | New sensory channels require explicit brain schema and compatibility tests |
| `thought.js` | Schools of thought respond to history and influence learning | Competing explanatory traditions, not direct control of physical truth |
| `tellings.js` | Narratives can change as retold; beliefs emerge from tellings | Myths about anomalies with separately preserved actual evidence |
| `ledger.js` | Causal event records; nothing in the simulation reads the ledger | Keep diagnostic ledger write-only from model perspective; use a distinct bounded research state for causal learning |
| `powers.js` | Player powers, energy, saving and restoration | Player interventions remain explicit and attributed; energy-bank units are not physical joules |
| `game.js`, `loop.js`, `saves.js` | One system, claimed planet advancement, versioned persistence | Future immutable universe profile and chronological scheduling, after COSMOS dependencies |

No anomaly engine, new physiology, advanced field devices, multi-system law propagation or research simulation was implemented or tested for this document. Existing player powers must not be reinterpreted as evidence of a hidden natural law. Existing lineage and sensory architecture is a dependency, not a guarantee of extensibility.

## 3. Design invariants

1. Truth is stable from universe creation, versioned and persisted. Observation, belief, rendering, saving and loading do not reroll laws.
2. Natural and extraordinary causes can coexist. No phenomenon is required for sapience, industrial development or spaceflight.
3. A law may be present without suitable materials, detectable local signals, biological receptors or an engineering application. A manifestation is not guaranteed.
4. No free resources: all active interactions pay their defined source and sink budgets. No positive-energy feedback cycles, unlimited force, or inexplicable duplication.
5. Receptors and learned skill do not equal supernatural wisdom. Information is limited by local signals, bandwidth, noise, anatomy and experience.
6. Player knowledge, each society's knowledge, physical truth and recorded evidence remain distinct. Discovering an effect neither reveals the complete law nor grants knowledge to every society.
7. Only approved authoritative model transitions change populations, health, material inventories, research, or mission state. Visual-only representatives cannot perform causal actions.
8. An absent-law world incurs no additional RNG draws in its existing core stream and no hidden modification to ordinary outcomes. Compare against baseline for the feature-off mode before adoption; migration or fingerprint changes require separate approval.
9. Discovery order, save boundaries, renderer residency and hardware speed must not change committed physical outcomes under identical actions and model time.
10. There is no permanent secret achievement checklist or universal proof of absence. The game must not reward repeatedly generating worlds to farm guaranteed rare powers.

## 4. Universe profiles and truth manifest

The creation-time profile determines what kinds of laws are possible. It does not generate a civilization's knowledge or choose a destined carrier.

| Candidate profile | Interaction | Biological coupling | Possible engineering |
| --- | --- | --- | --- |
| Ordinary | Absent | Absent | Ordinary technologies, including plausible fictional advanced tools under their own future tech rules |
| Lattice — passive | Weak local signal, bounded | Allowed to evolve if viable | Detection, sensing, calibration; no active coupling |
| Lattice — coupled | Passive signal plus explicitly bounded energy conversion | Allowed to evolve, not promised | Specialized instruments, field shaping and constrained tools |

These are proposed categories, not assigned probabilities. A present profile can still have regions with no useful signal. Future profiles must define compatible interactions and combined limits before composition; do not randomly combine unconstrained rule modifiers. Start with one passive law and the ordinary reference, not a catalogue of exotic forces.

Suggested manifest: `universeId`, `lawSchemaVersion`, `profileId`, `lawSeedNamespaceVersion`, `parameterSet`, `allowedChannels`, `compatibilityVersion`. Store the chosen profile and parameters explicitly so a generator update cannot retroactively change an existing universe. Validate finite ranges, reject unknown required laws safely, and do not mutate the active universe until a candidate save has passed validation. Existing saves default to ordinary only under an approved migration policy. A future Director-approved fork can change a profile, but that creates a different universe with clear provenance; never edit a running universe's truth as a routine power.

A future new-game setting could offer Ordinary, Unknown, and explicitly configured experimental profiles. Unknown is a disclosure choice as well as a generation policy, not proof of an unusual law. Exact probability weights and whether Unknown is the default are Director decisions. For local saves, secrecy is a presentation guarantee, not cryptographic security against inspection. Show a neutral profile label in normal save menus; expose truth only through explicitly spoiler-enabled diagnostics.

## 5. Reference fictional interaction — the Lattice

### 5.1 Passive field contract

Use a scalar, dimensionless fictional signal `F(x,t)` sampled at an authoritative geographic position and logical time. In an ordinary profile, `F = 0` and coupling is disabled. In the passive prototype, `F` is a deterministic, bounded function of approved source parameters, e.g. local geology and an epoch-dependent source schedule. The sampling rule and domain must be versioned. A bounded local field is enough for the first experiment; no full field solver, galaxy-wide grid or actual quantum simulation is required.

For an explicitly model-owned sensor with sensitivity `c` in [0,1], let its expected reading be `c * F`, and its reported reading be `clamp(c * F + noise, -1, 1)`. Noise comes from an isolated, reproducible stream keyed to the instrument, scheduled measurement ID and model epoch. Reopening the panel does not generate a new measurement. Instrument calibration, environmental interference and measurement duration are separate inputs. An ordinary world's instrument may report nonzero noise; that is not a genuine anomalous effect.

Define locality using the approved spatial metric. During MYSTERY-0/1 an abstract cell metric is acceptable if labeled as such. Do not assume a presentation unit or the M6 experimental 2,500 km radius is established physical geography. In a later metre-based model, a compact support kernel such as `max(0, 1 - distance/range)` can illustrate finite range; test zero outside support, finite values, seam continuity and movement independence from rendering origin. No instantaneous interplanetary influence in this first law.

### 5.2 Active coupling is a separate later experiment

Only a coupled profile permits active interaction. In a bounded fictional model, store energy in explicit game-model units, with a declared conversion to ordinary simulated energy if one is needed. At each approved fixed transition, debit the input reservoir for demand `D` (nonnegative, at most available energy and a defined power cap times the step). Useful output is at most `efficiency * D`, with efficiency in [0,1]. Allocate the remainder to declared losses or stored residual energy. If a passive source can supply power, it needs a finite reservoir or a bounded, separately accounted source inflow; detection of `F` itself does not imply available energy. A zero-cost sample cannot be converted into energy by repeatedly reading it.

A device may output a bounded sensory signal, a local fictional interaction useful for manipulating an explicitly coupled target, or a constrained light effect. Any force-like effect on movement needs its own causal movement and reaction/accounting contract; do not infer motion from the scalar signal equation. Effects on health, ecology, construction or conflict need independent balance and simulation ownership review. Failed containment should consume resources, disable the device or produce bounded fictional consequences, never undefined state or arbitrary global damage. Define saturation, cooldown, target eligibility, loss channels and safe failure semantics in the approved prototype. The equations here are game design examples, not claims about real physics.

### 5.3 Why this interaction can remain mysterious

The passive signal can be weak relative to background noise, localized in rare geological settings, and detectable only with suitable sensors. A strong local effect is not proof that the entire planet is unusual. Different organisms and instruments may respond differently. Inhabitants might not have sufficient measurements to distinguish the signal from temperature, vibration or magnetism. A coherent hypothesis can be useful without being fully correct. Keep causal truth stable while allowing discovery to be genuinely uncertain.

## 6. Biology: sensing before controlling

Potential evolutionary paths:

- A receptor responds to a local signal correlated with a useful resource. Its developmental and metabolic cost competes with benefits.
- A multicellular organism develops a specialized sensory organ through ordinary inheritance and selection of feasible variants.
- A symbiotic microbe provides a weak signal-reading capability at the cost of maintaining the partnership. Transmission and loss are ecological processes, not a magical bloodline. This is one candidate route, not a required microscopic explanation.
- A species never acquires sensitivity, or loses it when the benefit disappears. A different species or an ordinary instrument may discover the effect later.

LIFE-001 governs persistent individuals, observational lives and authoritative cohorts. Receptor traits must exist in the appropriate lineage/genome or approved individual model. Do not grant powers when a player follows an animal. Representative geometry may depict a model-supported organ but cannot create a genetic allele. If a future developmental model supports phenotype plasticity, separate inherited sensitivity from learned interpretation and transient condition. Training can improve interpretation of a noisy signal, not increase physical coupling beyond the organism's capacity without a causal biological or engineering change.

Start with a one-channel synthetic sensory experiment outside production. Compare receptor-bearing versus receptor-free variants under matched ordinary, signal-bearing and misleading-cue environments. Measure fitness against metabolism and actual resource access on held-out seeds, not simply successful response to the training cue. Demonstrate that a null cue offers no persistent advantage when the benefit is absent. A successful synthetic test is not proof that the existing neural networks have evolved the trait; that needs an approved integration study.

No compulsory intelligence threshold, chosen one, inherited moral alignment, species-wide destiny or inevitable progress from sensing to active manipulation. Natural variation can exist without exceptional individuals becoming socially significant. If active biological coupling is ever authorized, its costs belong to the same bounded energy and ecological budgets as other causal actions.

## 7. Truth, evidence, knowledge and memory

| Store | Owner | Meaning |
| --- | --- | --- |
| Law manifest | Universe model | Hidden causal truth and rule version |
| Measurement state | Instrument/research model | Scheduled, resource-bearing observations with uncertainty |
| Hypotheses | Individual or cultural research model | Competing tentative explanations with provenance |
| Capabilities | People/institution/technology model | Reproducibly learned procedures and usable engineering ability |
| Beliefs and tellings | Cultural model | Socially transmitted interpretations, which may be wrong |
| Causal ledger | Existing record system | Actual model events and causes, subject to archival limits |
| Player journal | Player-facing state | Discovered evidence, notes, bookmarks and explicitly labeled inference |

A society's hypothesis can be wrong even when the underlying phenomenon exists. A technologically useful calibration can precede a complete explanation. Knowledge can be lost, disputed, transferred, translated or independently rediscovered. The player can know something the local inhabitants do not, and vice versa. A tool discovered by one people does not unlock it for unrelated peoples.

Do not make the model query a bounded historical ledger to reconstruct essential research state: archive eviction must not erase working knowledge or change the future merely because diagnostics were disabled. Keep bounded model-owned evidence summaries sufficient for research updates. The ledger may reference those measurements when recording a research event. If the original evidence is later evicted, retain an honest summary and indicate missing detail. Preserve distinct source identities for generated observations and retrospective reconstruction.

## 8. Research and discovery mechanics

Proposed progression is a capability graph, not a guaranteed quest line:

| Stage | Required evidence or capability | Possible result |
| --- | --- | --- |
| Noticed | Actual scheduled observation or behavior | Record an unexplained pattern |
| Questioned | Sufficient context, curiosity and communication | Competing explanations; ordinary causes remain viable |
| Tested | Resources, instrument or suitable observation, controlled comparison | Repeated measurement with uncertainty and costs |
| Calibrated | Independent verification or accumulated valid trials | A limited predictive model of the signal |
| Applied | Materials, manufacturing, trained users, verified procedure | Useful detection or sensing tool |
| Engineered | Coupled profile, controlled energy source, containment, specialized expertise | A limited active device, if justified |
| Maintained | Supply, training, infrastructure and upkeep | Reliable practical use, or decline and loss |

A culture need not reach every stage. Discoveries can be driven by practical needs such as finding a resource, distinguishing routes or testing a craft. Allocate finite research labor and resources alongside existing civilization needs. Competing research projects require opportunity cost. No research result can be invented just because the event generator needs excitement.

First prototype: use a small enumerated hypothesis set (ordinary background, instrument bias, local unusual signal), a deterministic synthetic measurement generator, and an independently testable evidence update rule. Calibration, correlated noise and repeated readings of the same underlying trial must be modeled explicitly; repeated copies are not independent confirmations. Compare held-out predictions, false-positive and false-negative behavior across profiles, report uncertainty and preserve negative results. Do not set a production significance threshold without fixture and playtest calibration. In a fully ordinary world, a mistaken belief may persist, but verified anomalous engineering must remain impossible under the physical contract. The same physical limit applies even if a researcher is prestigious or a government decrees the hypothesis true.

## 9. Materials, technology and distinctive visual language

CIV-001 and EMERGENT-COSMOS-001 establish that tools depend on environment, anatomy, craft and institutions. Do not add a universal branch called magic. A material's exceptional property must derive from a stable law and material profile; rarity of a material alone is not evidence of an extraordinary effect.

Proposed applications, from modest to ambitious:

| Application | Fictional capability and gameplay | Constraints |
| --- | --- | --- |
| Survey instruments | Identify local signal patterns and produce maps with uncertainty | Calibration, local measurements, instrument cost; no omniscient scanner |
| Navigation aids | Use a verified cue to help a suitable organism or craft orient locally | Signal locality and availability, interference, ordinary navigation alternatives |
| Diagnostic or workshop instruments | Detect suitable materials or inspect a coupled component | Verified material response, range, upkeep, no guaranteed medical cure |
| Precision field tools | Perform a limited fictional manipulation on explicitly eligible materials | Active profile, supplied energy, containment and skill; no arbitrary manipulation |
| Luminous field implements | Distinctive crafted light-emitting tools, possibly ceremonial or defensive | Optional late engineering, constrained game effects and upkeep; no real construction instructions |

The user's earlier interest in energy blades can be represented through the last category. A civilization might develop a luminous cutting tool for industry, and a later society might adapt the same fictional principle into a ceremonial implement. Other civilizations might never do either. Ordinary technology can independently reach useful conventional substitutes. Distinct silhouettes and cultural design should follow original art direction, anatomy, function and materials rather than reproducing recognizable franchise assets, names, sounds or visual signatures. Do not promise a particular weapon, combat system or special ability in this proposal. Balance and abstract combat interactions would require separate gameplay authorization.

Visual presentation is evidence-aware: a field is not automatically visible as a glowing overlay. Instruments can display a measured map, an uncertain estimate or a calibrated reading with legends. A glow can be a real output of a device if its design specifies one, but a renderer particle effect is not proof of field strength. Accessibility requires non-color cues, optional audio, reduced effects and clear identification without flashing. Asset generation remains separate from model authority.

## 10. Societies, religion and independent interpretations

A repeated but misunderstood event can enter tellings. Communities may associate it with sacred landscapes, customs, particular organisms or ancestors. These interpretations can serve social purposes even if physically false. Religious traditions need not disappear when science improves, and a true observation does not validate a whole religion. Do not encode a single obligatory path from belief to scientific progress or make cultural identity synonymous with intelligence.

Civilizations may share measurements, restrict knowledge, preserve instruments, compete for materials or cooperate in research. Use existing language/contact/knowledge diffusion as a foundation, then require translation and compatible means of reproducing the observation. An invention transferred as a blueprint may still fail locally because its materials or field conditions differ. Record the distinction between hearsay, observed demonstration, independently reproduced procedure and actual possession of a device. An extinct civilization may leave notes or ruins that are difficult to interpret; archaeology cannot magically restore a lost procedure when its evidence no longer exists.

## 11. Player experience and disclosure

Example session: a player notices animals congregating near an unusual ridge. Their journal records the observed behavior, not its cause. They compare neighboring habitats, see whether the pattern persists as seasons change, and follow a society's later investigation. The final explanation might be ordinary mineral availability or a previously unknown interaction. In a different world a research group may develop a local detector before the player ever visits. Those discoveries have different provenance even if they lead to a similar device.

Support PLAYER-001's loop: discover, investigate, decide, advance, remember. A player can bookmark an open question, return to a location, inspect retained evidence or set up an explicitly authorized experiment. Observing or opening the journal is read-only. In the future an active player experiment may consume energy, materials or model time; label it as intervention, with an explicit command and event provenance. Never secretly spawn an anomalous sample to satisfy a journal objective. Debug inspection or Unlimited mode does not need to reveal the law unless a clearly labeled spoiler option is chosen.

Discovery panels should show what was observed, where and when, confidence/uncertainty, alternative explanations, available follow-up actions and known constraints. Where evidence is incomplete, say unknown rather than give a false negative. A confirmed null result is a result for a defined experiment, not necessarily proof of absence everywhere. Avoid percentages presented as probability of a law unless the underlying calibration and assumptions support them. Do not expose `profileId`, exotic skill names, hidden achievements, spoiler thumbnails, research queue labels or hidden-law event causes in default views before justified disclosure. Ordinary logs, search and accessibility labels should follow the same disclosure policy. Audit tools may inspect complete truth using explicit spoiler-enabled fixtures.

## 12. Time, RNG, persistence and scaling

COSMOS-001 distinguishes committed cosmic chronology from rendering time and coarse materialization. Schedule research and physical effects on defined model boundaries, not frame callbacks. A passive query should be pure; committing a sample should be an idempotent event. Namespace deterministic RNG by universe/law version, research institution or instrument, logical epoch, trial identity and purpose. Do not seed by frame index or visit order. Keep optional-law RNG independent of the existing planet stream; once an approved causal effect changes ecology it can legitimately change the subsequent ordinary trajectory, but the effect itself must be attributable and deterministic. Legacy ordinary mode should preserve the agreed baseline fingerprint after authorized migration rules are applied.

Persist manifest, committed research state, scheduled jobs, evidence provenance, relevant genotype/capability IDs, device inventories and resource transactions. Save during a partially completed job must resume once without duplication. Keep separate caps for active measurements, research jobs, archives, device simulation and renderer effects. No unbounded per-organism field integration, per-frame global queries or field array for every undiscovered system. Sample analytically at model-owned coordinates or use bounded cached summaries with exact identity/invalidation. A cache is not truth. A coarse distant-world model may aggregate research progress only under an approved approximation contract and may not reveal or change committed discoveries on visit. For interactions beyond a planet, require COSMOS's causal event scheduling and explicit propagation limits.

## 13. Fictional scenario library (not actual simulation results)

**A — Ordinary mystery.** A coastal society notices luminous material and believes it changes animal behavior. Controlled comparisons establish ordinary light and food availability as sufficient explanations. The society's myth survives; no anomalous capability unlocks. The player still learns useful ecology and history.

**B — Sensory ecology.** A weak passive field correlates with a resource in a restricted region. A costly receptor is advantageous there but disadvantageous elsewhere. One lineage retains the trait; another loses it. No active device is possible in this profile. Later intelligent descendants discover the signal with instruments, not by inheriting knowledge.

**C — Divergent discoveries.** Two independently evolved civilizations encounter the same coupled interaction. One builds survey tools; the other first uses it in manufacturing. Translation reveals shared evidence, but each must learn the other's method and secure compatible materials. There is no automatic technology grant.

**D — Lost engineering.** A civilization's devices stop functioning when its supply and maintenance network collapses. A later civilization discovers artifacts and partial records. Its research may reconstruct a limited procedure, find an ordinary explanation, or fail. A player arriving from another system cannot cause the past to be rewritten for a dramatic discovery.

## 14. Staged implementation proposal

| Milestone | Scope and evidence gate |
| --- | --- |
| MYSTERY-0 | Audit current sensory channels, RNG, research/skills, causal ledger, player powers, save and scheduler contracts. Inventory unit/identity gaps. Director selects allowed profile policy before generation code. |
| MYSTERY-1 | Standalone ordinary/passive manifest and bounded pure signal; deterministic sampling, absence, boundary, invalid input and save-like round-trip tests. No production integration. |
| MYSTERY-2 | Independent synthetic instrument and research model; noise, calibration, resource accounting, false hypotheses, negative results, held-out prediction and independent rediscovery. |
| MYSTERY-3 | Isolated biological receptor experiment; costs, selection, inheritance, viability and loss. Compare null and signal fixtures. Requires relevant LIFE/MORPH architecture or explicit synthetic adapter. |
| MYSTERY-4 | Proposed cultural and technology adapter; knowledge transfer, competing beliefs, loss and research capability gating. Requires identity contracts from EC/CIV. Separate integration approval. |
| MYSTERY-5 | Active coupling sandbox only after passive validation; conserved budgets, locality, limits, device failure and ordinary alternatives. No real-world fabrication details. |
| MYSTERY-6 | Player journal/disclosure and accessible model-backed presentation prototype; spoiler tests, meaningful null-world play and controlled interventions. Requires PLAYER milestones. |
| MYSTERY-7 | Multi-planet scaling, coarse research history, persistence/migration, performance and independent playtesting. Requires relevant COSMOS gates. No canonical release without Director and auditor acceptance. |

Do not run these milestones in parallel with current PERF-003/M6 work unless the Director explicitly authorizes a separate implementation track. Start with a small engine-agnostic synthetic test, not a new global simulation layer. Each phase is independently reviewable and can be rejected without damaging the ordinary game.

## 15. Verification matrix

| ID | Scenario | Required observation |
| --- | --- | --- |
| M-01 | Feature off/ordinary legacy reference | Existing agreed world fingerprints and RNG behavior unchanged, subject to explicit schema contract |
| M-02 | Same seed/profile/version | Identical manifest and committed samples; no dependence on visit order |
| M-03 | Different disclosure mode | Same truth for an already created universe; labels differ only by authorized disclosure |
| M-04 | Ordinary noisy detector | Noise may produce misleading readings; genuine anomalous output impossible |
| M-05 | Present but unsuitable conditions | No forced biological sensitivity or device discovery |
| M-06 | Passive range/region boundaries | Finite and bounded readings; no coordinate seam or origin dependence |
| M-07 | Repeated UI refresh | No extra trial, RNG advancement or resource transaction |
| M-08 | Calibration and correlated noise | Duplicate evidence cannot falsely act as independent confirmation |
| M-09 | Held-out predictions | Report model error and uncertainty across known null and signal fixtures |
| M-10 | Biological trait costs | Costs and ecological benefit measurable; no advantage simply from being followed |
| M-11 | Trait inheritance and loss | Reproduction/selection obeys approved LIFE/MORPH contract |
| M-12 | Competing hypotheses | Belief never changes truth; distinct evidence histories retained |
| M-13 | Independent civilizations | Research state not shared without a modeled transfer event |
| M-14 | Incompatible technology transfer | Knowing a procedure does not fabricate needed materials or coupling |
| M-15 | Passive profile tries active device | Rejected deterministically without creating energy/effects |
| M-16 | Coupled budget stress | Sources, sinks, stored energy and losses reconcile within approved numeric tolerance |
| M-17 | Device failure/invalid data | Safe bounded response; no NaN or global state corruption |
| M-18 | Save mid-research and restore | No duplicated samples, resource charges, completion or knowledge grants |
| M-19 | Archive eviction/ledger disabled | Required causal research state remains valid; missing detail disclosed |
| M-20 | Distant-world promotion | Prior commitments unchanged and approximation provenance visible |
| M-21 | Spoiler audit | Normal UI, search, logs, save titles and accessible labels do not reveal truth early |
| M-22 | Device unavailable/absent profile | Ordinary progression and exploration remain complete; no mandatory quest blockage |
| M-23 | Renderer eviction or camera change | No authoritative mutation, duplicate device or disappearing field truth |
| M-24 | Performance stress | Measured bounded work/residency, including dense research and rapid time acceleration; no invented GPU metrics |
| M-25 | Independent playtest | Tester can distinguish evidence from inference, enjoy null outcomes, identify costs and understand optional controls |

These are proposed tests, not passed checks. Record implementation commit, seed, fixture, law version, measurement IDs, model epoch, actual outputs, expected outputs and rejected trials. Thresholds, statistical methods and performance budgets must be defined before formal experiments. Include positive, negative and deliberately broken controls to show tests detect failures. Do not treat a screenshot of glowing effects as a model verification.

## 16. Risks, open decisions and governance

| Risk | Mitigation / decision needed |
| --- | --- |
| Mystery becomes a mandatory rare-world grind | No reward for rerolling; ordinary worlds fully playable; Director chooses generation settings and rarity |
| Familiar franchise elements overwhelm original identity | Original terminology, visual language and fictional rules; no copied assets |
| Unfalsifiable science simulation | Small testable hypotheses, explicit truth, calibrated noise and independent fixtures |
| Power creep erases ecology or technology | Strict local resource/energy budgets, costly specialization and conventional alternatives |
| New sense destabilizes neural schemas | Isolated model experiment first; versioned channels and regression/compatibility review |
| Player attention changes history | Scheduled authoritative events independent of view, pure presentation, explicit commands |
| Unbounded storage or workload | Explicit caps, model-owned evidence summaries, measured resource use and retention policy |
| Hidden data leaks through tools or accessibility | Deliberate spoiler-aware disclosure adapter; no promise of secret local file bytes |

Director decisions still open: default ordinary versus Unknown; availability and rarity of profiles; degree of science-fantasy versus grounded science-fiction tone; whether biological coupling can ever be active; whether symbiosis is supported in the first biology experiment; allowed fictional technologies and eventual conflict mechanics; UI spoiler controls. The proposed Lattice name and equation are placeholders. No faster-than-light travel, time travel, mind reading, real-world physics extension, guaranteed energy blade or universal magic system is implied. These exclusions are recommended starting scope, not permanent limits imposed on the Director.

Publication preserves the original file as an auditor-authored design proposal. It changes no canonical simulation code, save schema, threshold, reference hash or acceptance register. Any later amendments should identify what changed and why. No implementation, merge or milestone acceptance is authorized by this document. Follow the existing evidence preservation policy for future work, including failed experiments, exact manifests and remote artifact indexes. The author inspected source and companion design files but did not run simulation tests. The file is intended for the next consolidated Freebuff documentation publication assignment, not an interruption of its current task.
