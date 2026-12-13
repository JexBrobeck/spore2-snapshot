# SPEC-LIFE-001 · How bodies grow and practices spread

Design proposal for DIR-D404 and CLAUDE-R436 · Astra · base `72ef1760eb92e557e2943d2021c20d28053dd6a0`

**Decision requested.** Keep M3 First People on its frozen contract. Commission an isolated, deterministic experiment after its prerequisites are met. Give the simulation rules for growth, material transformation and learning. Let the history of a particular planet determine what lives there and what those lives discover. A recognizable animal or invention is an interesting coincidence. It never earns a point in the model.

OPEN-002 is withdrawn. Keep its readable volumes, expressions when the anatomy supports them, material contrast and trait-to-model discipline as visual reference only. Nothing merges from it. This document authorizes no product, save, performance collection or migration work.

## 1 · What a player should be able to find out

Follow one creature from the rotating planet to its patch. Pick any visible structure. Trace it back to a growth rule, see what it costs this individual and inspect an observed effect. Follow a material from a cell into an attempt, including a failed one, then see whether anyone else ever repeats the action. Go away for a generation. The same history must be there when the player returns.

The interface distinguishes **measured**, **estimated** and **unknown**. A lower heat bill in one animal does not establish why an entire population changed. Say that a trait spread only with a frequency series. Explain a proposed advantage only with a measured comparison. Never ascribe intent from a useful outcome alone.

| Boundary in the base | What changes in the proposed experiment |
| --- | --- |
| `sim.js` ALINES, makeAnimal and evolveAnimals | Retain parentage, habitat, mutation and competition. Replace named part levels with an inherited growth program and a derived functional body. |
| `closeup.js` think, Patch and agent brain copies | Retain the individual's controller. Route real sensory and contact signals through it in watched and unwatched worlds. |
| `society.js` yearGen, settlement output, stocks and trade | Reconcile local extraction with stock and material lots. A settlement's output never proves who gathered it. |
| `tools.js` HEADS, USES, limits and fitness, `culture.js` checks | Keep as legacy behavior. In the experiment, measured outcomes determine reuse. The catalog cannot offer candidate designs or evaluate them. |
| Town, plant and creature views | Read a common physical description. A distant view can omit detail while retaining the same mass distribution, topology and state. |

## 2 · Inheritance and development

**Separate four records.** A genome is inherited. A growth graph records what actually developed at a given age under local conditions. A functional description is derived from that graph. An individual's state holds stores, damage, current pose, controller and experience. Damage and learned procedures do not enter the genome. Reproduction copies inherited parameters under the existing lineage rules. Keep parent links and mutation deltas even when a lineage later dies out.

### Proposed developmental language

| Heritable input | Operational meaning |
| --- | --- |
| Initial gradient sources and polarity | A small connected mass has local directions set by gradients, attachment and gravity. No compulsory head, spine or front. |
| Repeat and symmetry operators | An axis can repeat segments of growth zones with changing spacing and scale. Rotation order 1–8, reflection and phase act locally. Each copy consumes resources. Local inhibition can break symmetry. |
| Bud rule | Parent zone, age window, concentration interval, spacing, orientation in the local frame, growth rate, taper, stop signal. A bud can branch, fuse to a compatible contact or be resorbed. |
| Tissue allocation | Fractions of compliant matrix, stiff reinforcement, contractile fibres, transport channels, exchange surface, storage, pigment and signal-sensitive cells. Each has density, construction and maintenance coefficients. Fractions are nonnegative and sum to one. |
| Control and scaling | Relative growth exponents, joint compliance, actuator attachment and sensor routing. Different regions can grow at different rates as available mass rises. |
| Reproductive variation | Duplicate, lose or retime a rule, alter a threshold or rotate a local axis. Record the random stream and affected locus. No mutation asks for an ear, feather or tool. |

Start with a viable feeding and exchange surface. At each development interval read the previous graph, compute local gradients and collect proposals simultaneously. Resolve in stable parent-path and rule order. Split limiting inputs proportionally among eligible growth sites, using stable largest remainders for quantized units. Commit only connected, paid growth. A program may stop early. Never supply missing geometry to make an attractive adult.

For the first experiment bound a genome at 48 rules, 64 growth intervals, four branching depths and 128 structural zones per individual. Commit complete symmetry groups together. Reject an over-limit mutation before birth and record a technical rejection separately from ecological mortality. Halt a study cell if more than 1% of proposed births hit a technical cap. Report near-cap rates. Rendering limits must never prune the growth graph.

For each zone store local frame, cross sections, tissue volumes, parent and fusion links, attachment areas, supply paths, exposed surface, actuator axes and sensor directions. Volume times density gives mass. Recompute support moments, centre of mass, joint travel, transport resistance and contact envelope after growth or damage. At equal shape, doubling length multiplies surface by four and mass by eight. Require the larger body to carry that load. Use the same contact solver for a locomotor pad, a brace or an object holder.

**Selection.** Charge construction at growth and charge maintenance every biological interval. Deduct mechanical work divided by efficiency, signal processing and repair. Track water, nutrients and heat separately from usable energy. Growth cannot draw a negative balance. Unmet maintenance reduces tissue performance, then causes damage under the same rule for every lineage. Survival and viable offspring come from feeding, exposure, competition and reproduction. No fitness term reads appearance, rule count or similarity to an Earth animal.

### Effects that must pay their way

| Possible effect | Derived quantity used by the world | Actual debit or downside |
| --- | --- | --- |
| Insulation | Trapped fluid depth, porosity, wetness and surface area change conductance and heat flux | Fibre mass, upkeep, wet weight and slower cooling in heat |
| Protection | Contact area, stiffness, overlap and fracture energy determine deformation and damage | Mineral demand, restricted flexion, inertia and repair |
| Water retention and exchange | Permeability and gradients drive evaporation, uptake and gas exchange | Sealing reduces cooling and exchange. Active transport spends energy. |
| Display | Reflected spectrum, changing area and movement reach another individual's sensors through light and occlusion | Pigment synthesis, movement and exposure to any observer. No automatic mating benefit. |
| Locomotion | Contact impulses, leverage, drag, buoyancy and slip determine displacement | Work, oxygen, fatigue and wear even on failed strokes |
| Sensing and control | Receptor area, direction, bandwidth, light or vibration and noise limit samples | Tissue maintenance, sampling energy, processing delay and finite controller inputs |
| Manipulation | Opposing contacts, friction, stiffness and stable supports determine achievable force and precision | Occupied surfaces cannot simultaneously support full locomotion. Holding spends time and effort. |

A branching fibre field might insulate, catch fluid or signal. Overlapping stiff sheets might protect while restricting bending. The renderer may describe those outcomes as plumage or scales after observation. Neither word occurs in the mutation vocabulary. A structure can persist through drift or serve several functions. Do not require every individual structure to have a proven adaptive story.

## 3 · One planet, conserved materials

Derive local material fields from geology, water movement, climate, vegetation, decay and the prior extraction ledger. Ground cells own finite deposits and loose matter. Organisms own living tissue. Dead matter changes owner and decomposes. Regrowth uses recorded environmental inputs. A cell's concentration is a clue to a deposit, not a second stock.

A lot carries an ID, origin cell, owner or location, constituent masses, volume, moisture, temperature, grain orientation, stiffness, hardness, toughness, permeability, friction, cohesion, thermal conductivity and decay state. Use simulation units with a versioned coefficient table. Infer properties from composition and structure. Two lots with the same label may behave differently. Join strength depends on interface geometry, pressure, surface condition and drying history. A change of name changes nothing.

**Transaction invariant per constituent** · opening mass + external inputs = closing free stock + embodied mass + carried mass + recoverable scraps + exported mass + accounted sinks. Opening mass includes every opening compartment. Count internal transfers once on each side of the transfer ledger. Track dissipated work separately. A daily balance must close exactly in integer mass units. Quantization remainders stay with the source. A view or trade route never owns a duplicate.

Reserve reachable inputs and contact time first. Competing claims resolve with a deterministic rotating priority independent of camera and iteration order. Commit source debit, destination credit, byproducts, work, wear and event together. An interrupted attempt either rolls back before work begins or leaves the paid intermediate and debris. Death releases carried objects at the recorded location. A trade transfers custody and provenance. Save only at a complete transaction boundary under a later approved persistence contract.

**Worked audit fixture, in arbitrary mass units.** Begin with 100 units of one constituent in a deposit and no other stock. Two actors each claim 60. In the whole-lot variant the first wins and the other is refused. After 60 leave the deposit, the first actor works 45, producing a 36-unit intermediate, six units of scraps and three units of measured loss. At interruption the remaining 15 are carried. The balance is 40 + 36 + 6 + 3 + 15 = 100. If the actor dies, move the 15 to the ground and leave the intermediate where work stopped. Crediting another 60 to the town would make 160 and must fail. The loss term requires a measured destination, such as a transport flux out of the cell. It cannot be a balancing adjustment.

**Granularity.** A named agent draws from a patch share already subtracted from aggregate production. Reconcile unrepresented population, represented agents and town totals at the same boundary. Never credit yearGen output and a second personal harvest for the same ground. Keep mixed-stock origin fractions on splits and merges. If only aggregate evidence survives, downgrade the attribution to settlement level.

## 4 · Invention without a recipe list

### From earlier brains to an attempt

Keep the inherited and individually learned controller across stage transitions and retain its actual active width. The existing evaluator does not already understand fabrication. First replay its old inputs and outputs with an identity adapter. Then introduce a versioned, inherited motor interface in the experimental world only. Never reinterpret an old output silently.

1. The body supplies noisy, delayed local signals from functioning receptors. The controller receives relative direction, accessible contact, resistance, effort, need and recent prediction error. There is no global material inventory in its inputs.
2. An existing movement or approach output directs attention and contact. Small inherited routing weights map controller activations to local force, duration, release and orientation. Exploration perturbs actions under the simulation RNG. A learner can repeat a short successful movement sequence and vary one parameter. No planner sees a list of useful final products.
3. Surface contact can push, pull, bend, compress, rub, move, separate or hold. Heat and moisture act through local conditions. Binding or breakage happens only through the material solver. A creature without hands might pin a sheet against terrain or coordinate with another individual. Each participant must actually perceive and perform its part.
4. Record an attempt with actor, body revision, local observations, ordered actions, input lots, intermediate geometry, costs, output lots and measured effects. In the first study allow eight actions, four input lots and 16 connected components per attempt. Exhaustion ends the attempt with normal costs. Record truncation and repeat the study with doubled limits before claiming a ceiling-independent result.

### Credit, use and loss

The controller estimates relief from a current need using outcomes it can sense. For analysis, compare the attempt with the same actor's recent unaided activity under matched conditions. Measure change in unmet need over a fixed horizon, opportunity time and resource depletion. Debit energy and injuries through body state once. Avoid charging them again in the score. Missing baselines mean insufficient evidence. An audit-only paired replay can estimate causality but cannot leak its result into the actor.

Proposed initial study rule: count a practice as independently adopted after three voluntary successful reuses on separate opportunities with positive mean net benefit over matched alternatives. This is an observation label. It grants no skill, competence or permanent bonus. A failed first idea can be tried again. An apparently useful object may be abandoned when local materials change.

Teaching requires proximity, a perceivable demonstration or signal, attention, time and a learner capable of reproducing the contact sequence. Record demonstrator and observer separately. Observation can bias the learner's next attempt. It never copies mastery or controller weights. Count transmission only after unaided reproduction. Forgetting, death, migration and lack of practice can leave a durable object with no living maker. Distinguish lost knowledge, temporarily missing resources and unknown history. Rediscovery without a surviving demonstration has a new origin.

**Discovered requirements replace unlocks.** Record successful and failed conditions for a procedure. Estimate ranges for contact force, friction, bend tolerance, temperature and coordination. Vary one condition at a time in audit replays, including substitutes and compensating actions. Mark a condition necessary only within the tested range. A new success outside it revises the estimate. These ranges help explain history. They never block an untried approach. Remove the authored tree from proposal, eligibility, valuation and effects together in the experimental arm. Retain legacy worlds separately until a versioning decision.

**Form and language.** Render the surviving components, seams, deformation, breakage and wear directly. Name recurring effects from measured changes and local language roots, with a shape or material qualifier when useful. A provisional description such as “fold that slows drying” can remain unnamed if its effect is uncertain. A name can change when use changes. An invented label has no mechanical power. Never generate a finished object from its label.

**Illustrative falsification case.** A porous growth pressed into a hollow may retain water for a dry interval. The identical contact sequence may waste effort on a nonporous material. A different body might instead move the whole hollow into shade. None of these solutions belongs in the generator or a required output list. The test is whether the measured water balance, opportunity cost and later choices respond to the intervention.

## 5 · A shared 3D world

All scales consume immutable snapshots at complete simulation boundaries. Geometry caches are disposable. They may never supply collision, inventory, sensory results or randomness to the simulation. Preserve identity and world coordinates from orbit to a fingertip-sized contact point.

| Subject | Authoritative description | 3D construction and simplification |
| --- | --- | --- |
| Creature | Growth graph, tissue fields, joint pose, damage and age | Sweep cross sections along branches, join fused regions, skin against the same joint axes. Instance surface fibres and plates. Preserve functional contacts, asymmetry, scars and missing regions at every visible scale. |
| Plant and fungus | Growth sites responding to local light, soil, water, support and nutrient transport | Grow branching supports and exchange surfaces with paid mass. Use shared branch meshes with individual transforms. At distance cluster visible biomass by cell. A cut removes the represented volume. |
| Ground, water and deposits | Planet elevation, drainage, ice, strata, erosion, soil and remaining material | Stream curved 3D terrain tiles. Stitch edges across detail levels, longitude wrap and poles. Resolve channels and exposed seams near the camera. Never draw an extractable seam where only a statistical likelihood exists. |
| Objects and settlements | Component graph, joint constraints, location, custody, use and wear | Reuse actual component surfaces for carried objects and built structures. Cluster distant connected structures. Preserve openings and breakage. No house-count estimates presented as occupied buildings. |

Derive silhouette and contact shadows first, then a restrained palette from materials, pigment and local illumination. Use soft edge lighting and readable poses. Avoid compulsory eyes, paired faces, feet or fur. Animation interpolates adjacent simulation poses. No idle gesture may imply feeding, teaching or work without an event. Mark reconstructed detail explicitly. At low detail a shape can be simplified, but never substitute a different species.

### Proposed engineering envelopes

These are **targets for a future experiment**, not measured device capacity or frozen M3 acceptance ceilings. Reference PC is the reported i5-9500 / RX 550 desktop with 16 GB system memory. Verify the active GPU. Phone means Brendan's actual iPhone Safari, with model and OS still to be recorded. CSS widths are 1400 and 400 for the comparison, plus native phone portrait and landscape.

| Per visible frame or resident pool | Desktop | iPhone |
| --- | ---: | ---: |
| Target and p95 / p99 interval limits | 30 fps, 35 / 50 ms | 30 fps, 35 / 50 ms |
| Main-thread simulation handoff and scheduled work | 8 ms | 9 ms |
| Pose, culling and mesh uploads | 4 ms | 4 ms |
| UI and draw submission | 4 ms | 4 ms |
| GPU target, overlapping CPU | 20 ms | 22 ms |
| Maximum internal pixels / calls / visible triangles | 900k / 120 / 240k | 360k / 75 / 90k |
| Focus / nearby / distant creature instances | 1 / 7 / 32 | 1 / 3 / 12 |
| GPU geometry / texture / targets, including staging | 48 / 64 / 32 MiB | 16 / 24 / 16 MiB |
| CPU render cache / snapshot buffers / transient build peak | 48 / 24 / 24 MiB | 16 / 8 / 8 MiB |
| Total incremental tracked renderer allocation | 240 MiB | 88 MiB |

CPU and GPU overlap. Do not add their times as serial work. Include every terrain, plant, object, shadow and water pass in the same caps. The simulation population has no renderer quota. These incremental limits exclude the existing simulation, browser and driver. Separately measure whole-process pressure where the platform permits it. Never infer total Safari memory from resource counters.

OPEN-002's single-animal headless development sample at 1400×850 had 150 calls and a 50 ms median gap even at a 420k pixel cap. The 400×820 sample had 142 calls and 33.3 ms median. That is evidence of risk. Start with one foreground body, one plant patch, one terrain tile and one object. Expand only against measured headroom. Use shared material batches, pooled geometry, bounded uploads and explicit disposal on eviction. Degrade shadows, fibre detail, pixel count and distant instances in that order. Keep the selected body and any inspected contact visible. If the minimum scene still misses, fail the device gate. Never drop simulation steps, change the selected lineage or alter encounter rates.

**Measurement plan.** Freeze hardware, OS, browser, actual refresh, power, temperature, build, fixtures, camera track, simulation speed and counters before collection. On each host run three cold launches and three warm passes per scene. Cold includes empty render caches. Warm follows one complete route. Run 120 seconds at normal speed and again at the supported fast setting. Include orbit to patch, crowd, wet terrain, dense growth, active making, rotating a subject and repeated town visits. Log p50, p95, p99, maximum, sample count, missed frames, completed work, debt, resident bytes, transient peaks, allocations and releases. Report invalid runs and every host separately. Repeat 20 enter/leave cycles followed by background and resume. Require no context loss, missing state or unbounded retained resources. After eviction the final five quiescent samples must be within 5% of the first warmed baseline plus one documented pool block. Verify the test rejects a deliberately retained mesh per visit. Physical phone evidence is mandatory before claiming phone readiness.

## 6 · M3 boundary and decisions

**M3 First People now.** The controlling document is Director SPEC-M3-FIRST-PEOPLE-001 r4, frozen under DIR-D218. Keep its real resident, typed identity, recorded town, existing skill check and retained advance, read-only question and return to the same changed place. Use available evidence for Why. When attribution is absent, say so. A material in a store is no proof a named person made anything. Do not call Lives.spoken, write memory or let the answer surface advance learning. A design illustration is never an M3 record.

**Permitted design preparation only.** Specify the fields a future observation would need: world and transaction, typed participants, body version, source lots, before and after values, demonstrated behavior, evidence scope and uncertainty. An M3 adapter can display only fields already supported and approved. Missing fields stay missing. No new schema, mesh runtime, depletion, invention mechanic or change to culture.check enters M3 through this proposal.

**After separate authorization**, proceed in order.

1. Qualify SETTLE conservation, execution parity, persistent identity and resource accounting. Keep M3's fixture, test and ceiling gates intact.
2. Run an independent growth and energy experiment with no culture code. Audit geometry against functional measurements before investing in presentation.
3. Add local material transactions and a single controller acting on contacts. Establish deterministic replay and conservation before adding learners.
4. Add multiple agents, teaching and loss. Compare the legacy and experimental worlds separately. Never pay both a catalog bonus and a measured effect.
5. Integrate the shared 3D renderer behind read-only snapshots, then measure both devices. Require an explicit Director decision and a Freebuff-owned versioning and recovery plan before any persistence change. Legacy worlds must remain recoverable without invented ancestry.

## 7 · Evidence Duet should demand

Pre-register the simulation build, parameter tables, seed list and comparisons before the first scored run. For the exploratory panel use seeds 1–24 and hold back 25–48 until rules freeze. Include matched environments with reversed scarcity, temperature and substrate. Run every eligible seed to the same biological horizon, initially 100 reproductive generations with a declared maximum of 10,000 annual boundaries. Report extinction, truncation, no invention and insufficient opportunities as outcomes. Give distributions by seed and paired differences. Never substitute a charming survivor. Keep tests of mathematical mechanisms separate from the frequency with which they evolve.

| Gate | Evidence required | Fault that the test must catch |
| --- | --- | --- |
| G1 · Growth | Rebuild each stage from genotype and recorded inputs. Vary local symmetry, gradient and inhibition. Observe unequal branches and a viable form outside the old body plan. Trace every surface to tissue. | Insert a compulsory bilateral torso or a renderer-only appendage. |
| G2 · Physics and selection | Hold controllers constant. Compare intact and ablated tissue under cold/warm, wet/dry, bright/dark and solid/slippery conditions. Verify energy, mass, water, motion and sensing deltas. Track survival and descendants separately. | Remove upkeep, make a display attractive by ID, or award a free movement multiplier. |
| G3 · Representation | Compare graph contacts with mesh anchors, mass bounds and terrain seams at each level. Sweep every subject type and both device envelopes. | Substitute a prettier mesh, retain buffers or remove a contact during simplification. |
| G4 · Material constraints | Reconcile every lot through the audit below. Compare equivalent unlabeled substitutes and altered properties with labels held fixed. | Duplicate one source, accept a remote input or spend one lot twice. |
| G5 · Invention | Disable catalog access. Shuffle names and IDs with references remapped. Keep physical inputs fixed, then change only friction, stiffness or moisture. Compare effects and voluntary reuse. | A hidden skill unlock, named recipe, ID-based score or automatic success on the third try. |
| G6 · Brain continuity | Match inherited controller outputs with the motor extension disabled. Reintroduce local signals, then mute or scramble them. Confirm that contact choices depend on controller and perceptual history. | A stage reset, omniscient planner, camera-triggered choice or lesson copied directly into weights. |
| G7 · Cultural persistence | Compare exposed and isolated learners matched for body and materials. Remove teachers, then surviving makers, then objects. Test independent recovery and lack of practice. | Award knowledge by proximity, erase a surviving artifact or label shortage as forgetting. |
| G8 · Observation purity | Match paused, watched, unseen, low-detail and headless state hashes, random streams, pending work and a 48-step continuation. Repeat across an annual boundary and a future approved reload. | Advance knowledge by asking, consume a random draw while rendering or create population by following. |

### Material audit in executable order

1. Start with a sealed cell, two actors, one accessible lot and an equal inaccessible lot. Record opening stock, holdings, bodies, deposits and all pending claims. Repeat with a settlement aggregate representing the same ground.
2. Submit simultaneous claims exceeding the available amount. Reverse enumeration and camera order. Require the same winners, no negative balances and no debit against the distant lot. Repeat with one claimant unable to exert the required contact force.
3. Split the winning lot, combine part with another origin, break the joint, lose a fragment, move the rest and transfer it to another actor. Trace every constituent and the paid effort, including the failed operation. A fragment never reappears as pristine stock.
4. Compare a substitute with equal properties and a renamed lot with worse cohesion. Test both a scarce environment and a replenished one. Expect unchanged physics under renaming and changed failure boundaries under property changes. No particular invention is required.
5. Interrupt separately before reservation, after debit, during work and on death. Check atomic rollback or a fully accounted intermediate. Cross a settlement year, unload and revisit. Verify the aggregate and personal ledgers sum to the same total. Repeat after a future authorized save and reload.
6. Plant one fault at a time. Reject double credit, invisible resource creation, a false maker, a hidden catalog dependency and successful use of a missing lot. Retain the first divergence with world, year, actor, operation, lot lineage, expected balance and observed balance.

**Decision rule.** Any conservation, identity, hidden preset or observer-purity failure blocks promotion. If the model never produces a new functional solution without a catalog, report emergence unproven. If the holdout shows no voluntary transmission, report teaching unproven. Passing a mechanism test, producing a beautiful animal and demonstrating sustained evolution are three different claims.

## Review references

- [Base simulation](https://github.com/JexBrobeck/spore2-snapshot/blob/72ef1760eb92e557e2943d2021c20d28053dd6a0/sim.js), [controller](https://github.com/JexBrobeck/spore2-snapshot/blob/72ef1760eb92e557e2943d2021c20d28053dd6a0/closeup.js), [production](https://github.com/JexBrobeck/spore2-snapshot/blob/72ef1760eb92e557e2943d2021c20d28053dd6a0/society.js), [tool search](https://github.com/JexBrobeck/spore2-snapshot/blob/72ef1760eb92e557e2943d2021c20d28053dd6a0/tools.js).
- [M3 First People r4](https://github.com/JexBrobeck/spore2-snapshot/blob/4a311de2e330eeb88feea05d918b6cca60fbf86a/AI-COLLABORATION/director/CLAUDE-001/SPEC-M3-FIRST-PEOPLE-001.md) and [OPEN-002 measurements](https://github.com/JexBrobeck/spore2-snapshot/blob/8e34c1d04cf11ade46738b0786f5b05b02c1f3f7/OPEN-002.md).
