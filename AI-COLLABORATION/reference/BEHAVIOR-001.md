# BEHAVIOR-001 — The Minds of Living Things

**Project:** Spore 2 Planet Lab  
**Author role:** GPT, independent design and audit  
**Status:** Design proposal; not implementation authorization  
**Canonical source reference:** `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`  
**Dependencies:** LIFE-001, EVO-001, ECOLOGY-001, MORPH-001, CULTURE-001, AGENCY-001, DISCOVERY-001, CHRONICLE-001, EMERGENCE-001, UX-001, RELEASE-001, ROADMAP-001.  
**Current assignment boundary:** VISUAL-005 and independent M6/PERF-003 investigations remain separate. This document does not interrupt or supersede either.

## 1. Product intent

Make watching one animal worthwhile. A player should be able to recognize that a particular animal searches differently from its relatives, responds to a threat, follows a group, discovers food, or remembers a previous encounter. The value comes from the connection between visible action, actual decision mechanisms, ecology and history, not from multiplying decorative animations or assigning a personality label to every mesh.

The first-release target is an intelligible observation experience using behavior we already have. Later experiments may make behavior more causally rich, persistent and diverse. Do not make neural complexity, intelligence, social living, aggression, reproduction or civilization a universal advancement ladder. A solitary specialist that survives without sophisticated cognition is a legitimate outcome. So is an organism whose behavior is largely driven by simple stimuli. Intelligence does not imply moral worth, human emotion or an inevitable society.

The player's loop is encounter → watch → inspect → compare → remember → revisit. An observer can spend a session watching without earning rewards, changing the world, commanding an agent, or being obliged to advance evolution. Existing intentional interventions remain separate. A distinctive local animal may be interesting without being a globally persistent individual.

## 2. Canonical source inventory and limitations

The following findings are source-derived, not measured behavioral outcomes. The pinned canonical implementation was inspected; no local simulation or browser execution was performed for this specification.

| Source | Existing mechanism | Design constraint |
|---|---|---|
| `closeup.js:113–132` | Feed-forward neural computation: active hidden units use tanh; two outputs encode turn and thrust, with tanh and logistic activation respectively. | This is not a general-purpose planning agent, language model or evidence of consciousness. |
| `closeup.js:107–110` | Test-only treatment hook after the brain computation. | Useful for controlled behavioral experiments; examine random-consumption divergence downstream. |
| `closeup.js:271–330` | Local animal spawn; brain inherited from a parent with sparse mutation, or varied around a lineage brain; local age, energy, counters, tricks and fear. | The local identifier and local genealogy do not establish a planetary population identity. |
| `closeup.js:952–1029` | Alarm/pack calls, threat and kin responses, fear-modulated attention, goal-based sensory gains, neural action, scanning and sickness modifiers. | A stated goal changes attention; it is not a proven successful plan. |
| `closeup.js:1031–1060` | Movement, food consumption, encounters with prey and escape outcomes. | Distinguish attempted action, actual result and local representation. |
| `closeup.js:1063–1152` | Innovation, sharing, trust-linked information seeking, social and inter-lineage teaching, energy costs, local reproduction, death and trial-evaluated brain candidates. | Candidate brain changes reach the planet only through explicit intervention under the current contract. |
| `closeup.js:1200–1235` | Animal description including energy, local age/lifespan, tricks, counters, brain drift, fear, memories and wants. | The description is a useful inspector foundation; units and provenance must be exposed. |
| `mind.js:14–end` | Approximate small-signal connection gains and temperament comparisons with a lineage brain. | Weight-derived scores are model proxies; not measured behavioral frequencies or a complete nonlinear explanation. |
| `memory.js:274–301` | Bounded personal marks (12), fear response, food/safety/company/young/exploration drives. | This is local state and modeled motivation; avoid treating labels as proof of felt emotion. |
| `lives.js`, `folk.js` | Followed observational lives, generated town residents and ledger-conditioned biography. | Durable observational identity differs from model-owned agents. Reconstructed biography is not witnessed history. |
| `cells.js` | Local cellular sandbox, organelle-dependent capabilities and division. | Separate cellular mechanics from claims of animal cognition. |

The current CloseUp already offers more behavioral variety than a new architecture would need to demonstrate initially. The local population may feed, breed and die while its authoritative planet is suspended. Build 104/105 separates observation from deliberate feedback: local candidate neural adaptations are not automatically written back to the lineage. Preserve this boundary. Inspect the exact live contract before any implementation because other branches may differ from canonical.

Specific caution: `memory.js` drive values are described as 0–1 but the food drive multiplies a clamped hunger fraction by 1.1. The inspector must not silently assume that every desire lies within [0,1]. Verify actual ranges, or clearly normalize a display-only value with its original unit retained. A label such as “raise young” is triggered by energy and age, not by identifying dependent offspring in that function; do not advertise demonstrated parental care on that basis. `describe()` also presents an energy-based coarse drive label alongside the separate wants computation. Reconcile labels by explaining their different meanings rather than silently treating them as equivalent.

## 3. Four levels of behavioral authority

Use the common identity and provenance contracts of LIFE-001 and AGENCY-001. There must not be a new parallel individual registry merely for behavior.

| Level | Meaning | Permitted claims |
|---|---|---|
| B0 — Render representative | A generated plant, animal or fungus representing recorded lineage or regional composition. | Appearance derives from a lineage; motion is presentation unless tied to a supported observed action. |
| B1 — Local observational agent | A CloseUp/cell sandbox entity with local state, actions and outcomes. | This local agent ate, fled, called, learned or died in this session, if actually recorded. |
| B2 — Persistent observational life | A retained life/biography conditioned on recorded world history. | The followed subject persists as an observational identity; qualify reconstructed past and modeled future events. |
| B3 — Model-owned causal individual | An independently allocated, conserved and persisted individual from an approved later LIFE experiment. | Actual authoritative identity, local action, transfer, reproduction and death, within the supported model boundary. |

B0 animation must never create B1 agents as a side effect of visibility. Following B1 does not confer B3 status. B2 events must not become authoritative merely because a player reads them or names someone. Only an approved intervention or separately authorized causal model may change world state. Do not convert a render tile ID, instance number, array index or a current name into a durable individual ID. Distinguish re-entering the same location from encountering the same animal. A local session ID and a scoped agent ID may identify an observation without promising global persistence.

For future B3 control, releasing a body must restore AI authority without duplication. Selection and camera residency are never allocation triggers. Persistent state and replay use authoritative ticks, not wall-clock or browser frames. Deep-time acceleration cannot imply that every local decision was computed for every animal during the skipped interval. Report the supported time domain and resolution explicitly.

## 4. First practical experience: the behavior observer

Add an observational layer to the organism inspector and the supported CloseUp experience only after the appropriate UX and integration gates. Do not create a permanent behavior dashboard over the world. The default inspection card should show organism/lineage identity and representation level; activity; energy or other actually available needs; nearby relevant cues; latest meaningful outcome; local session age; a way to reveal more detail. Show only supported information, with “not recorded” where appropriate.

Proposed display vocabulary (not a new policy engine):

- **Action:** Moving, scanning, feeding, calling, interacting, stationary or unavailable. Derive only from sampled state or a recorded event. Motion alone does not prove pursuit.
- **Drive:** Food, safety, company, young or exploration as computed by the existing model, clearly labeled a modeled drive. Include freshness; the cached goal may lag current needs.
- **Cue:** Threat detected, kin nearby, food cue, memory cue, sickness modifier, if the actual sensor or modifier is available. The inspector should not invent a target for an absent sensor.
- **Outcome:** Food consumed, attack succeeded, escaped, offspring born, information shared or death when supported by an event/counter. Avoid treating a turn toward food as a successful meal.
- **Comparison:** Current behavior vs previous observation or lineage norm, using comparable conditions. A derived temperament score should say what was calculated; an observed difference should say how many samples and for how long.

A detail view may expose active neural inputs, hidden-unit activations and action outputs. It is a useful educational optional layer, not the main HUD. Do not present connection weights as probabilities or a single all-purpose intelligence score. If tracing actual inputs and outputs is expensive, collect a bounded read-only sample for a selected subject; do not change which entities are simulated or which random numbers are drawn. Current selected-agent `act` instrumentation is a starting point, not proof that a new view is behavior-neutral.

### Example encounter (fictional, not an observed result)

A local grazer is moving across a clearing. The observer card reports a food drive and low energy. A nearby predator becomes a detected threat; safety becomes the largest modeled drive, the input trace shows a threat signal and the animal turns away. A later alarm event records a call, and nearby kin change direction. The card can show the call and the subsequent motion; only a recorded receiver response or controlled comparison justifies attributing those movements to the call. If the grazer escapes and later consumes food, preserve those outcomes. If it dies, display the actual local death and do not mark the entire lineage extinct. If the camera exits, explain whether the local identity can be recovered.

This encounter should be enjoyable without numerical graphs. The optional technical detail exists for curious players. A peaceful encounter with no threat or dramatic event must also be valid.

## 5. Behavior through form, movement and sound

Connect MORPH-001 and ART-001 to behavior rather than introducing a second animation authority. A controller reads an approved state snapshot; the rig expresses that state within the constraints of its anatomy. Render interpolation is not a simulation step. A new clip must not decide whether an animal attacks, consumes resources, reproduces or dies.

| Observable state | Possible expression | Restrictions |
|---|---|---|
| Travel | Gait, fin stroke, undulation or wing motion consistent with known locomotion | No universal four-legged posture; no flight claim just because wings exist. |
| Threat response | Turning, stopping to scan, increased pace where actual motion supports it | Do not invent a threat or label fear from an arbitrary animation. |
| Feeding | Mouth/reach motion near a supported food event | No visual meal silently consumes causal resources. |
| Social response | Orienting to a known nearby partner, supported alarm cue | No fabricated conversation, pack formation or relationship. |
| Low activity | Reduced locomotion, stationary pose | Do not equate stationary with sleep or sickness without evidence. |
| Reproduction/loss | Event indicator, local life transition where represented | No invented courtship, nest, infant stage, corpse persistence or resurrection. |

A plant or fungus can exhibit visually expressive growth and responses without needing an animal brain. Do not retrofit human-like drives onto all life. Future tropism or chemical signaling experiments require their own biological contracts. Environmental sound should follow AUDIO-001: a known call event may produce a bounded, optional cue; no fabricated semantic call or assertion of hearing at an unmodeled distance. Respect reduced motion, mute, captions and color-independent indicators. Preserve rendering budgets and avoid per-agent full inspector work every frame.

## 6. Research direction: cognition without a forced ladder

Organize possible improvements as separable capabilities. Each has costs, limitations and environmental relevance, and may be absent, reduced or lost. Avoid a single progression track from reflex to human cognition. No mandatory territoriality, family unit, aggression, social group or sapience.

| Capability | Candidate mechanism | Evidence required before causal implementation |
|---|---|---|
| Sensing | Existing anatomy-conditioned perception, bounded cue range and noise | Sensory occlusion and cue availability tests, no omniscience, absent-sensor null case. |
| Temperament | Variation in neural response parameters and modeled state | Repeated matched trials demonstrating consistent tendencies, separating environment and inherited variation. |
| Spatial learning | A small bounded set of location/outcome memories | Learning, decay, invalidated resources, exploration cost and generalization vs no-memory controls. |
| Social learning | Existing tricks and teacher/receiver effects; later contact-dependent transmission | Actual transfer, retention, benefit/cost, no-contact and no-communication controls. |
| Coordination | Actual alarms, group responses or cooperative opportunity | Receiver behavior and group outcome vs intact, disabled and sham signal variants. |
| Territorial behavior | Bounded resource defense and avoidance policies | Actual space/resource benefit and cost; overlap, peaceful coexistence and habitat variation. |
| Caregiving | Resource/time transfer to existing dependent young | Explicit recipients, conservation, dependence window and offspring outcomes; no mandatory parent sex or family type. |
| Flexible problem-solving | One narrow choice problem under changing conditions | Held-out settings, comparable energy budgets, no automatic higher fitness. |

Favor a single spatial-memory or communication experiment before combining mechanisms. Existing close-up tricks, alarms and trust deserve controlled examination before introducing new structures. A memory that helps find food in a stable environment may harm performance when resources move. Information sharing can benefit receivers or be costly to senders. Cooperation can emerge without formal language or centralized authority, but cannot be inferred solely from proximity. Behavior can vary among populations of the same lineage without requiring speciation.

Do not default to LLM-powered animals. A small deterministic policy, learned parameter or bounded state machine may be sufficient. Any later external-model experiment must have separate authorization, cost, privacy, offline and nondeterminism contracts. No paid dependency for basic gameplay.

## 7. One bounded controlled experiment

Recommended research unit after the read-only observer: investigate whether the existing alarm/attention pathway changes responses to a local threat. This is an experiment proposal, not an instruction to alter canonical code. A later authorized researcher should inspect the exact alarm receiver implementation, define which signal is intercepted, then write a test-only intervention that leaves non-targeted pathways intact.

Pre-register identical baseline fixtures, anatomy, group size, food distribution, threat availability, environment, initial states, elapsed local time, timestep, decision cadence and seed set. Include social and solitary comparison fixtures and a no-threat null fixture. Record exact source and treatment manifests, initial state hashes and stream ownership. Treatment A is intact. B disables reception or its specific effect, not the whole brain. C is a sham treatment with the same instrumentation overhead and no signal change. Optionally compare a controller with output clamped using the existing `setTreatment` hook, but keep that intervention conceptually separate. A clamped output may change later encounters and thus RNG consumption; do not describe later streams as matched solely because the hook itself draws no random numbers.

Measure per-agent exposure to signals, receiver response latency in local seconds, movement change, time spent feeding/scanning, energy change, escape/attack outcomes and mortality where observed. Report denominators (e.g. eligible receivers, threat encounters), censoring, group-level dependence and the seed as the independent replicate. A sighted predator can cause a response without a call. Include cases where the receiver cannot directly sense the threat, if the actual engine permits them. If these conditions cannot be represented faithfully, mark the question untestable rather than silently constructing favorable data.

Choose sample budgets and meaningful effects before running; report all seeds, nulls and adverse outcomes, not only dramatic successes. Do not tune parameters to guarantee that group behavior wins. Independent tests should distinguish mechanism (was the signal processed?) from outcome (did an agent escape?) and player-visible behavior (could someone understand the encounter?). Keep original raw records; derive summaries separately. If no effect is observed, retain that result and reconsider the mechanism.

The experiment cannot establish that the simulated animal experiences fear, possesses intentions, or has a human-like mind. It establishes only the behavior and policy effects measured under the specified model.

## 8. Data, temporal and resource contracts

Reuse a common observation reference from DISCOVERY/LIFE/CHRONICLE. A proposed transient behavior record may contain scoped world and timeline reference if available, local session ID, agent/lineage references, authority class, tick or local elapsed seconds, source state revision, event type, cue/target reference if known, actual measured value with unit, evidence classification, and source/version. Do not introduce these as a mandatory new save schema. Legacy unknown fields remain unknown. Reuse existing records first; persist only explicit saved observations if later approved.

Separate inherited neural parameters, developmental state, temporary affect-like state, learned tricks, cultural knowledge and appearance. Current close-up reproduction copies/mutates brain weights and may transmit tricks under social/talk conditions; do not label all inherited behavior genetic or all transmitted behavior learned through a distinct event. Track provenance for each proposed future mechanism. In particular distinguish candidate brain evaluation from actual adoption, and local birth/death from lineage-wide population changes.

Use bounded rings for recent cues and outcomes, capped at insertion. A candidate initial instrumentation budget for a separately authorized experiment is one selected detailed trace at at most 5 samples/s, no more than 60 seconds of rolling samples, up to 64 recent event summaries, and a fixed maximum experimental roster. These are suggested ceilings to validate, not new accepted performance thresholds. No sampling of all agents every frame, unbounded trust/memory maps, permanent histories for unobserved render representatives, or large per-frame serialization. Audit existing patch caps, event logs, dead-agent retention and pairwise scans before increasing population size. Existing local agent cap checks use `A.length < 110` during reproduction; that does not prove a total memory bound across other pathways. Record CPU/frame impact, allocation and retained memory independently; diagnostic sampling must be disabled in normal play if not needed.

For B3 research, establish population conservation and resource transfer in approved units before coupling policy to planetary change. Local cover is not automatically a count of animals; a birth in a representative patch cannot be simply added to global estimated population. Deep-time transitions must declare whether behavior is sampled, approximated, deferred or not modeled. Do not add a second scheduler, global individual tick loop or replay system independent of ROADMAP-001.

## 9. UI and narrative truth

Behavior information belongs within UX-001 organism inspection and DISCOVERY-001 observations. CHRONICLE-001 may reference important retained observations with local-time provenance. It should not write every neural decision into the authoritative cause ledger. Use recorded events for causal claims; distinguish correlations, generated explanatory interpretations and unknowns. An optional “why did it do that?” view can show actual model inputs, modifiers and outputs, not fabricate an inner monologue. Avoid interpreting small-signal neural scores as a guaranteed explanation of a nonlinear decision.

For the normal player, use short language: “food drive high,” “detected danger,” “turned away,” “call recorded,” “cause uncertain.” A more expressive story may be grounded in these observations but must be identified as a retelling. Cultural testimony from sapient subjects is testimony, not universal model truth. Creature vocalization and gestures should not automatically translate to human language. Do not reveal hidden-law information from MYSTERY-001 merely because a sensor trace has a developer field name. Apply the approved knowledge filter at the inspection/export boundary; debugging in an explicit lab is separate from discovery gameplay.

A player may pin an observation, compare two individuals of one lineage, compare local and lineage-level neural proxies, or revisit a geographical habitat. The view must identify whether it can restore the same local session, recover a followed life, or merely regenerate a representative. Do not display a new representative under a lost individual's name. Keep missing/expired/dead distinctions, and show gaps without implying events never happened.

## 10. Dependency-ordered checkpoints

These checkpoints elaborate existing ROADMAP packages, not additional work packages or automatically authorized assignments. First-release scope is limited to existing behavior visibility and clarity; new causal behavior is not a release prerequisite.

| Checkpoint | Roadmap mapping | Deliverable and gate |
|---|---|---|
| BEHAVIOR-0 | R1.05, R1.03 | Inventory actual sensors, action outputs, state units, intervention boundaries, local time, persistence and current inspectors. Source and fixture mapping; no model change. |
| BEHAVIOR-1 | R1.04, R1.06, R1.07 | Small read-only observer and motion binding for supported CloseUp states. Reuse existing UI; preserve fingerprint, local trace, input and renderer budgets. Depends on accepted relevant integrated navigation/presentation before production. |
| BEHAVIOR-2 | R1.09–10, R4.02 | Saved observations and comparisons within approved identity/journal contract; distinguish reconstructed biography and local events. No extra history store. |
| BEHAVIOR-3 | R3.01, R4.01 | Controlled existing-policy study, e.g. alarms; matched fixtures and nulls, independent extraction and replay. No automatic tuning. |
| BEHAVIOR-4 | R4.03, R4.07 | One separately authorized inherited/learned behavior mechanism, bounded memory or resource tradeoff. Demonstrate causal effects and costs before broader use. |
| BEHAVIOR-5 | R4.04–05, R4.09 | Bind behavior to model-owned cohorts only after identity/conservation gates; verify persistence, death, migration, camera independence and exact replay. |
| BEHAVIOR-6 | R5.04–05, R8.02–04, R9.01, R9.04 | Optional social/cultural/embodied capabilities, alternative sensory architectures and grounded audio, under the corresponding system contracts. Each separately scoped. |
| BEHAVIOR-7 | R1.07, R1.12 or R4.09 as applicable | Independent player observation, model correctness and device qualification for the actually approved subset. No blanket acceptance of all research. |

Proposed ownership: GPT designs/audits; Freebuff implements approved read-only experience after current work; Codex conducts approved controlled policy/model studies and native measurement; Claude evaluates whether actions are readable, behavior interesting, and uncertainty understandable. Director chooses priorities and authorizes new causal mechanisms and integration. Neither VISUAL-005 nor current M6/PERF-003 work is extended by this proposal.

## 11. Verification scenarios

These are proposed tests, not executed results. Each uses pinned source, declared fixtures, state/seed/time, independent expected values, raw evidence and explicit pass/fail/blocked disposition. Use the existing model/page gate policy; screenshots do not establish behavior correctness.

| ID | Scenario | Required evidence |
|---|---|---|
| B01 | Observe without inspection | Matched local and authoritative traces with inspector off/on; no causal state or RNG change from observation. |
| B02 | Repeat description | Repeated read of same state yields equivalent record; no mutation through returned references. |
| B03 | Sensor absent | No fabricated cue or hidden omniscient target. |
| B04 | Drive ranges | Actual ranges including food multiplier; no erroneous percent or clipping claim. |
| B05 | Cached goal vs current drive | Explain timestamps and avoid mislabeled equality. |
| B06 | Threat and no-threat | Compare cue, action and outcome independently; peaceful null remains valid. |
| B07 | Alarm intact/disabled/sham | Same verifier and controlled exposure; report downstream divergence and nulls. |
| B08 | Neural weight proxy | Compare computed gains with known fixture weights and observed responses; do not claim universal temperament from a proxy. |
| B09 | Stationary sick agent | Correct state cue if actually sick, not inferred illness from stillness. |
| B10 | Feeding event | Actual local food/counter change; visual animation does not consume additional resources. |
| B11 | Failed encounter | Attempt distinct from kill/meal; escape or failure retained. |
| B12 | Local birth | Parent/local child references, actual energy change, no implied global birth. |
| B13 | Young drive without child | No claim of caregiving from energy/age heuristic alone. |
| B14 | Trick transfer | Source, recipient, conditions and retained skill state; inheritance/learning distinction. |
| B15 | Candidate brain | Candidate recorded but lineage unchanged until approved explicit intervention. |
| B16 | Intervention canceled | No adoption, cost or model mutation. |
| B17 | Local death | Actual cause if retained, no lineage extinction claim or replacement under same identity. |
| B18 | Leave and reenter | Honest identity/provenance labels; no automatic persistence promise. |
| B19 | Followed life past | Reconstructed history distinct from observed event and authoritative world event. |
| B20 | Hidden-law sensor | Player view/export has no undiscovered truth leak; lab intentionally separate. |
| B21 | Buffer pressure | Fixed capacities, dropped/sample-gap indicators, no unbounded allocation. |
| B22 | Save/resume | Existing state preserved; no new schema without authorization; future B3 test exact replay. |
| B23 | Accessibility and device | Keyboard/touch, motion/cue alternatives; separate native timings and qualitative playtest. |
| B24 | Long-time boundary | Deep-time/local seconds distinct, no invented skipped decisions, camera cannot change authoritative causal roster. |

## 12. Decision and evidence references

Approve only the concept for review. The next sensible behavior-specific implementation, after the necessary interface and morphology gates, is a small read-only CloseUp behavior inspector and grounded presentation of existing actions. It is not a request to implement a new neural network, universal cognition architecture, global individual simulation, new save fields or an LLM service. Later research may show that a proposed capability is unnecessary or too expensive. Preserve that possibility.

Source links (pinned canonical commit, not a mutable branch):

- [closeup.js](https://github.com/JexBrobeck/spore2-snapshot/blob/5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5/closeup.js)
- [mind.js](https://github.com/JexBrobeck/spore2-snapshot/blob/5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5/mind.js)
- [memory.js](https://github.com/JexBrobeck/spore2-snapshot/blob/5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5/memory.js)
- [lives.js](https://github.com/JexBrobeck/spore2-snapshot/blob/5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5/lives.js)
- [folk.js](https://github.com/JexBrobeck/spore2-snapshot/blob/5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5/folk.js)
- [cells.js](https://github.com/JexBrobeck/spore2-snapshot/blob/5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5/cells.js)

Limitations: the design uses source inspection and the existing project planning contracts, not a behavioral-science literature review or a reproduced experiment. No runtime, performance, cognition, learning or accessibility result is claimed. The illustrative encounter, budget proposals, checkpoint sequencing and choice of first experiment are design decisions for Director review. No repository changes or implementation authorizations result from publication.
