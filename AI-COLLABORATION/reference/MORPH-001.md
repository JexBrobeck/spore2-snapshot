# MORPH-001 — Procedural Biological Design

**Status:** Proposed design; no implementation authorization.  
**Author:** Independent auditor / design advisor  
**Date:** 2026-12-01 (Director's local date)  
**Source baseline:** `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5` (`JexBrobeck/spore2-snapshot`)  
**Companion proposals:** LIFE-001, CIV-001, EMERGENT-COSMOS-001, PLAYER-001, COSMOS-001, COSMOS-002, MYSTERY-001.  
**Scope:** Animals, plants, fungi and their procedural appearance; anatomy, development, movement and design interaction. This proposal neither replaces nor authorizes changes to the current M6 experiments or PERF-003 work.

## 1. Vision and constraints

An organism should look as though it belongs to its ecology and ancestry. Players should learn to recognize related forms, distinguish feeding and locomotion structures, and see how descendants differ from ancestors. Biology should generate models, not the other way around. A recognizable silhouette, plausible attachment and readable motion matter more than polygon count. The goal is coherent, varied alien biology, not a collection of decorated humanoids or a linear march from fish to people.

There are two distinct projects here. The near-term presentation project improves models of the existing discrete traits without changing model fitness, population, brain inputs, movement, reproduction, or random streams. The long-term biological project adds inherited continuous morphology and new body plans only after independent authorization and model calibration. A six-legged visual mockup does not establish that six-legged anatomy actually evolves. A detailed lung illustration does not establish that individual lung geometry is modeled. Do not conflate the two projects.

Principles:

- Read biological records first; render faithfully; label approximations.
- Preserve identity, ancestry, and continuity across time, camera distance, residency, save/load and device quality.
- Do not make evolutionary progress a compulsory direction toward complexity, intelligence, terrestrial life or a preferred silhouette.
- Organism anatomy is subject to constraints, costs and trade-offs; visual variety alone is not a model of adaptive evolution.
- Keep presentation-only representatives separate from persistent individuals and population counts, as in LIFE-001 and M6.
- No unbounded geometry, skeleton, shader or animation caches. Do not consume the performance headroom needed for a living planet.
- No permanent physical dimensions inferred from the existing compressed scene. Agree on physical units with the geographic architecture before treating size classes as measured metres.
- Existing saves retain their meaning; changes to genotype, physics or persistence require an explicit compatibility review.

## 2. Source grounding and current gaps

Inspected canonical source, not a new runtime test. `sim.js` defines plant `LINES`, fungus `FLINES` and feeding `FMODES`, animal `ALINES` and `ADIETS`. Animal traits include digestion, limbs, limb ends, tail, reach, breathing, eyes, skin, size, brain and social life. Traits carry cost/capability descriptions. Limbs are a discrete choice (none, fins, legs, wings), not an arbitrary limb graph. Ends include plain tips, feet, hooves and hands; the reach line offers mouth, beak, trunk and grasping arms. The model does not establish individual Mendelian genomes or anatomical joints from these levels.

`vis3d-surface-core.js`: `modelSpec` dispatches by kingdom. `animalDescriptor` constructs a body, belly, head, eyes, limbs and appendages as parts with position, rotation, scale and color. The terrestrial plan is a quadruped; fins, wings and limbless forms have distinct configurations. The current descriptor reads a subset of biological traits; it does not fully express e.g. skin, digestion, brain, social behavior, respiration or detailed joint constraints. `plantDescriptor` builds branch, leaf, trunk and reproduction forms; `fungusDescriptor` has mat, club, bracket, button, broad and gilled forms. Neither makes a full organ-level simulation. `silhouette` is an approximate outline probe, not visual acceptance. `agentPose` uses patch positions and displacement to advance gait and avoids running when a sick agent is immobilized.

`vis3d-models.js`: geometric primitives are cached; descriptors are assembled into merged plant/fungus buffers and shared instanced animal part categories. This is a useful performance-oriented starting point. `vis3d-surface.js` uses per-category capacities and moves limbs/body/tails/fins via procedural pose calculations. Current part placement and motion are not a hierarchical anatomical rig or physics simulation. Some shapes can express more than one biological role; a primitive is not a capability. Do not infer support for flight physics from a wing mesh.

`closeup.js` has local agents that sense, think, eat, reproduce and die. `mind.js` interprets neural weights into tendencies. Rendering reads existing agent state; it must not fabricate intentions or outcomes. LIFE-001 covers persistent individual identity beyond local agent patches. `designer.js` was not found at this baseline; a later audit must locate the actual editor/UI contracts before proposing modifications. No editor code is assumed to exist at that path.

M6 source review at `b1a16c46f0ea8b544c138ebd666c66d4803cbfc8` identified the prototype's fixed crown vocabulary, ecology/placement integration gaps, shared-resource disposal and ownership problems. Those remain governed by the active M6 directive, not this specification. Codex's geometry reuse candidate and its unresolved performance qualification are likewise separate. Reuse common biological descriptors rather than creating incompatible biological truths in the legacy CloseUp, experimental landscape and future organism editor.

## 3. Common representation and authority contract

Use a versioned, plain-data biological descriptor boundary. The exact module names below are suggestions; inventory existing interfaces first. Data moves one way during presentation:

```
recorded lineage traits + recorded individual state (if available)
    -> normalized biological description, provenance, unknowns
    -> presentation morphology (body/plant/fungus graph)
    -> validated render recipe + rig + collision proxy
    -> LOD-specific resources and pose
```

Future authoritative morphology, when approved, can be an additional source of biological traits, not a hidden renderer output. Rendering never feeds inferred physical properties back to the simulator. Editor previews never modify a world until an explicit validated design action commits it.

Suggested descriptor fields: schemaVersion; kingdom; stable lineage reference (universe/world/lineage); trait revision or canonical digest; source traits with source keys and units; anatomy topology; dimensions with scale provenance; attachments with semantic roles; surface appearance; capabilities with known/unknown states; life stage; optional individual variation seed; relevant environment presentation inputs; generator version; warnings. Descriptor is immutable by contract, validated without WebGL, serializable for tests and not a pointer to a live world. Do not copy arbitrary source objects into retained resources.

Each field distinguishes recorded, derived, presentation-only, or unknown. A derived attribute has an explicit rule and input dependency list. Unknown is not false or zero. For a legacy medium-size animal, body length may be a presentation scale, not a measured length; a visual neck shape may be derived from the body plan, not a newly evolved cervical joint count. Expose this distinction in the inspector. Avoid promising that all internal anatomy is visible in the living scene.

Keys must encode the relevant descriptor and generator revision, quality/LOD, material features, and any geometry-baked appearance. A canonical encoding distinguishes numeric values, types and arrays; do not use ambiguous string concatenation or a seed alone. Resource reuse may cross lineages if the full immutable recipe is compatible, but identity, placement and animation state remain separate. Different worlds with the same seed are not automatically the same world. Detect stale inputs when a recorded trait changes without a lineage ID change. Retain compatibility with older render paths until separately approved.

## 4. Animal anatomy: connected shapes before arbitrary graphs

### 4.1 First presentation body plans

Build a small set of reliable rig families for the existing limb states. Limbless: articulated or flexible longitudinal axis, appropriate propulsion, no invented feet. Finned: coherent axial body, lateral appendages, tail/fin propulsion as a presentation choice grounded in traits. Legged: stable trunk and four attached legs as the existing quadruped interpretation. Winged: distinct attached wing supports and credible wing articulation; ground support and landing behavior must be explicitly supported or labeled unavailable. Existing exclusive limbs cannot establish independent leg and wing evolution; any transitional landing posture is a visual approximation until the biology supports it.

Appendage adapters express plain tips, feet, hooves, hands, beak, trunk, grasping arms and tails. Do not imply a manipulating hand at every walking foot just because an ends enum says hands; document exactly how the legacy trait maps to each attachment. Test the meaningful combinations, including traits that are accepted by the existing simulator but difficult to depict. No impossible dangling head, detached limb, inward-facing paired eye or mirrored inside-out geometry. When a trait has no compatible depiction, use an explicit fallback rather than silently inventing anatomy.

### 4.2 Connected rig contract

A graph of body segments and attachment sockets: stable semantic IDs, parent index, local transform, shape parameters, attachment orientation, joint type and allowed motion limits. Root and axial spine; head/feeding attachment; appendages with upper/lower segments and tips where appropriate. Validate one root per connected body, no cycles, finite transforms, valid parent references and nonzero usable scale. Soft or flexible structures can use limited bend chains rather than a rigid skeleton. An animal is not required to have bones: the rig is a rendering representation.

Mesh approaches to compare: existing instanced articulated parts with overlaps hidden at joints; parametric swept surfaces for trunk/tail; limited blended junctions; near-only skinned mesh with shared rigs. Choose the least costly method that achieves a coherent silhouette. A smooth expensive mesh is not automatically superior. Maintain semantic sockets across LODs, including head, root, support contacts, grasp points and selection anchor. Degraded LODs may omit tiny details without removing the underlying capability.

### 4.3 Surface and silhouette

Skin trait can change silhouette detail and material: thin surfaces, scale motifs, fur volume. Eyes, mouth, feeding structures and grasp appendages need readable silhouettes from normal play distance; color alone is not enough. Do not claim color, camouflage, stripe or horn fitness unless the simulator measures it. Base colors derive from records; deterministic presentation variation stays within documented bounds. No biological sex, injury, disease lesion or age marker is inferred without corresponding state. Provide accessible color choices or outlines for selection that are UI overlays, not inherited coloration.

### 4.4 Later functional morphology

Only after presentation is validated, prototype a bounded inherited anatomy model. Candidate genes: body proportion vector, symmetry/segment template, appendage family/count/attachment, joint range, support tissue, surface, sensory location, feeding and respiration structures. Start with continuous dimensions of existing plans; add topology changes only with mutation validity and reproduction contracts. Discrete legacy size classes may become bounded physical length/mass ranges in a new model, but mapping requires calibration and migration decisions.

Maintain a developmental grammar: hereditary parameters -> growth program -> valid adult morphology. Mutations cannot generate disconnected graph fragments or arbitrarily bypass costs. For topology-changing mutations, preserve stable homology identifiers where descent is known; record gain, loss, fusion, splitting and repurposing as events with provenance. Allow convergence without pretending unrelated limbs share ancestry. Avoid assigning new persistent segment identities to every render. Bound parameter count, graph depth, appendage multiplicity and resource cost; allow rejected development proposals with explicit reasons.

Candidate evaluation must be physical enough to expose meaningful trade-offs but cheap enough for population simulation: approximate support, drag, lift, reach, metabolic costs, thermal exchange, oxygen demand and food acquisition. Start with a small surrogate objective checked against independent controlled trials. Do not claim a full biomechanics solver from a heuristic. For every new benefit define cost, environmental dependency, failure behavior, and measurable prediction. Natural selection should depend on survival and reproduction within the model, not a designer score based on looking impressive. Run negative controls and unseen-environment trials to distinguish overfit from adaptation.

## 5. Movement, animation and contact

The authoritative movement and visual pose must remain separate. Animation reads displacement, heading, recorded mode/activity, alive/sick state and known body dimensions. Use actual distance traveled (with correct geographic wrapping or local-frame changes) to advance gait phase. Stationary animals do not locomote in place; an idle breath cycle is presentation-only. If the simulation skips many years, do not animate nonexistent intermediate steps as if observed. For movement modes not represented by the model, label the visualization approximate and avoid invented feeding, hunting or flight events.

Near quadrupeds: contact sequence, planted feet during stance, swing clearance, bounded two-segment IK (inverse kinematics), joint limits, body height and pitch adaptation to terrain. A flat ground fixture should have minimal foot sliding. Test slopes, stairs only if traversal is supported, uneven ground, turns, stops, acceleration and crossing tile/rebase boundaries. At unsupported steep slopes, avoid anatomically impossible poses; do not solve it by secretly moving authoritative position. Contact corrections are visual offsets with explicit limits. An IK solver cannot override simulation collision or change survival.

Finned/limbless: propagation of a bend down the axis; coordinated tail and fins; distinguish idle from thrust. Aquatic altitude must follow a recorded depth or clearly defined visual convention, not float randomly in air. Winged: derive wing stroke from supported motion state; separate gliding and powered movement only when known, otherwise use a conservative visual animation. A future flight model must measure energy and lift constraints before visible takeoff/landing claims become authoritative. Head tracking, posture and social gestures may be tied to known targets and recorded events. Without a target, a glance is an ambient cosmetic animation, not evidence of intent.

LOD strategy: near rigs and contacts; mid reduced bones or phase-driven part transforms; far coherent silhouette or directional impostors; groups for distant abundance. Maintain orientation, scale, behavior category and stable phase where practical through handoff. No double materialization or population duplication during transitions. A hard switch in detail is tolerable initially if it is stable and does not make creatures teleport. Hysteresis avoids flicker. Budget IK and pose updates by visibility and priority, not by changing biological time. Keep a selected individual readable if it is inside the supported view; outside that view, show its known location/status, not an invented proxy presented as the individual.

## 6. Plants: architectural growth and botanical identity

Plant shape should follow its recorded root, support, foliage, branching and reproductive traits. Inventory exact `LINES` values and `leafType` definitions before mapping. Develop a compact hierarchical growth recipe: base/root collar, main axis, branching sockets, leaf clusters, reproductive structures. Give conifer-like, broadleaf, herbaceous, grass-like, succulent and aquatic interpretations only when compatible with recorded traits. Do not hard-code conifer appearance for all woody species. Crown forms should reflect branch architecture, vertical layers and leaf arrangement, not just recolored blobs. Preserve low-cost distant crowns while improving near silhouettes.

A tree's underground root system need not be fully meshed. Root capacity and water access are simulation properties; a cutaway can show a stylized inferred structure with its provenance. Plant cover is not a count of visible trees. M6 representative density must be conditioned on actual habitat and recorded composition, and remain distinct from authoritative counts. Generated spatial clusters are labeled visual representations. Stable IDs and placement must survive tile LOD changes and rebases. Do not create one persistent organism per blade or leaf.

Development: seedling/juvenile/adult/senescent stages only when individual/cohort state supports them. When there is only cover, use deterministic visual age mixtures labeled as such, without fabricating birthdays or pedigrees. A lineage changing its foliage is not the same as every existing individual instantly growing a new inherited organ: future authoritative development must specify when changes apply. Seasonal appearance should use recorded seasonal conditions and known plant phenology; if phenology is not modeled, use clearly labeled cosmetic effects. Wind sway must not change cover or seed dispersal unless a separately modeled process does. Vegetation collision proxies are presentation/navigation affordances unless ecology uses them.

## 7. Fungi: more than mushrooms

Fungal organisms have a different growth architecture from plants. The existing threads, stalk, cap and digestion lines and decomposer/mycorrhizal/parasitic modes offer distinct ecological roles. Depict mats, club forms, brackets and fruiting caps when the recorded structures permit. A cap is a visible structure, not necessarily the whole organism. Do not show every fungus as a stalk with a dome. Attachment depends on substrate: ground, host or dead material only where that information exists; when substrate is not recorded, mark the placement as representative.

Fungal growth networks and interactions could be shown through a separate scientific overlay without rendering every microscopic thread. Distinguish inferred reach and recorded coverage. Symbiotic associations or host relationships must come from the model, not proximity alone. Fruiting-body density and fungal coverage are distinct quantities; local models cannot treat one as a direct count of the other. Test gilled/bracket/capless forms and submerged or shoreline constraints. Keep kingdom-specific roles and constraints distinct in the common descriptor.

## 8. Variation, individual development and lineage continuity

A species-level recipe should provide an identifiable family resemblance; an individual may have bounded differences in proportion, pigmentation or other traits. Separate three kinds of variation: recorded inherited genotype; recorded developmental state; deterministic visual-only variation. Only the first two can affect fitness if authorized and modeled. Presentation variation uses a private hash namespace over stable identity, descriptor and generator version; no planet RNG, camera state, draw order, frame rate or wall clock. For a representative, use stable spatial identity instead of a fictitious individual ID. Label representatives accordingly in selection/UI.

LIFE-001 owns promotion into a followed or persistent life and explicit ancestry links. A visual representative is not a fully simulated animal waiting to be promoted. Observational reconstruction may be presented as inference; never create retroactive factual parentage. A persistent individual's appearance should survive save/load and movement between rendered regions. For a genuinely authoritative birth, use inherited traits and documented developmental rules. Parents may be one, two, multiple or unknown according to the reproductive model; do not assume Earth-like sexual biology for every organism. Growth schedules are species-specific, with units and capped integration error. No spontaneous adult-to-juvenile changes on reentry.

Evolutionary diagrams should show trait changes using archived records where available. Do not reconstruct an ancestor's exact mesh from a missing genotype or tombstone; use known trait summary and uncertainty label. A lineage's mutation affects descendants according to model rules, not every already-existing animal. Preserve existing death archive semantics: lost/unknown/unrecorded are not evidence for a definite phenotype. Morphology comparison uses common scale or explicitly normalized silhouette views. Show inherited changes, convergence and lost traits without implying an inevitable ladder of progress.

## 9. Organism designer and scientific inspector

Preserve the existing design/power interaction until the actual UI contracts are inventoried. Proposed future designer has three layers: biological trait controls with consequences; preview of derived anatomy and motion; explicit intervention commit. Do not expose unconstrained visual editing as a biological change unless supported by the model. A player can design a beautiful form that is ecologically unsuccessful. A preview should report unsupported trait combinations, resource/energy trade-offs, environmental requirements and unknowns. Avoid guaranteeing survival. The same candidate should generate the same recipe outside the editor and when viewed in world.

Proposed inspector tabs: overview (identity, stage, habitat and known traits), anatomy (structures and their supported functions), behavior (recorded activity and observed tendencies), ancestry (recorded lineage and individual history), ecology (fitness factors and uncertainty). Provide compare-before/after, rotate/zoom, scale reference and optional wireframe/attachment visualization for development builds. No developer-only metrics exposed as mandatory player UI. Do not hide ordinary observation behind energy purchases. Creation costs and availability remain governed by PLAYER-001 and director decisions.

Example: a player follows a lineage whose recorded limbs switch from fins to legs in a descendant. The comparison shows the known trait change, derives two compatible silhouettes, explains the existing movement/respiration requirements, and labels estimated dimensions. It does not claim a specific fossil sequence or that the lineage has already evolved a fully weight-bearing skeletal joint system.

## 10. Connection to civilization and extraordinary biology

EMERGENT-COSMOS-001 and CIV-001 require intelligence and tools to be feasible for varied organisms, not implicitly human anatomy. Grasp may be provided by hands, beak, trunk, arms or tail. The existing culture/tool requirements should remain the authoritative source until a more detailed capability vector is validated. Future tools and buildings can use attachment points, reach envelopes, scale and environmental medium to express differences: aquatic instruments, ground-level access, vertical perches, manipulation sockets. Do not infer government, morality or language from appearance. Clothing, tools and ornament are cultural artifacts, distinct from inherited anatomy.

MYSTERY-001 may later introduce optional fictional sensory or coupling structures if the universe's immutable law manifest and biology support them. Ordinary universes must not acquire the same capability through a cosmetic organ. An unusual-looking organ is not proof that extraordinary physics exists; reveal only observations available to the player. The renderer must not leak hidden universe-law flags through geometry keys, tooltips, or special colors before discovery. New mechanics need their own disabled-baseline and evidence tests.

COSMOS-001/002 require stable per-world and per-lineage identity even when visiting other worlds or loading a checkpoint. Different histories may share recipe cache entries for identical visible anatomy but not individual records, private seeds or biological ancestry. Imported worlds must retain generator versions or disclose visual migrations; no silently incompatible trait interpretation. Persistent world representation must not imply every distant organism is individually simulated.

## 11. Performance, resource lifetime and correctness

The rendering budget is part of the biological design. M6's present experiments and PERF-003 show why expensive construction and synchronous submission must be considered independently. Do not select final triangle, instance, draw-call, memory or frame thresholds from this proposal; measure representative fixtures on qualified hardware and negotiate budgets with the director. Track candidate records, accepted recipes, materialized instances, active poses, resident resources and rendered/submitted counts separately. Count geometry bytes from actual typed arrays and label CPU object memory, renderer counts and GPU residency as different measurements. Never infer GPU bytes from triangle count alone.

Geometry build queues must be cancellable when a region is evicted, camera reverses or world is replaced. Coalesce requests by immutable recipe key, bound queued work, prioritize visible near/selected content. Avoid synchronous high-detail reconstruction on each descent. A cache needs explicit ownership across shared geometry, material, per-instance buffers, rigs and scene nodes; disposal of one tile or animal must not invalidate resources used by another. On eviction release per-instance resources; shared resources release on last owner or renderer teardown under a tested contract. Context loss must cancel stale work and reconstruct only valid resources on recovery. Ensure no strong references to retired world/patch records. Device fallback must remain usable.

Use exact recipe dependency invalidation; if in doubt rebuild correctly before optimizing. Compare fresh and reused descriptors, buffers and controlled images. Record full geometry counts including all attributes, indices and skin weights. Validate finite transforms and normals, bounds, valid indices and complete triangles. When merging indexed meshes, allocate from the final expanded counts or use compatible indexed merging. Test primitive cloning and shared resource lifecycle. Never claim a zero-overlap or zero-leak metric if the detector is not exercised by a known-positive failure case.

## 12. Proposed development sequence and stop gates

MORPH-0 — Read-only inventory. Document existing traits, capabilities, mutation, editor actions, model descriptors, geometry keys, pose states, units, budgets and ownership. Establish reference contact sheets across kingdoms, two quality tiers and actual recorded fixtures; include defects. No changes. Exit: reviewed trait-to-appearance coverage table and baseline evidence.

MORPH-1 — Common descriptor contract. Isolated pure normalization/validation adapter preserving existing meanings; direct unit tests for every current trait and meaningful combination; no new biology. Compare old and new semantic descriptors, verify no RNG/state mutation. Exit: deterministic descriptors, explicit unknown/fallbacks, stable keys and independent golden fixtures. Do not land without approval.

MORPH-2 — Connected animal presentation. Build one quadruped and one aquatic rig family before broadening. Prove attachment, contact, motion state mapping, LOD continuity, resource safety. Preserve original and rejected renders. Then extend limbless, winged and manipulation variants. Exit: visual review and controlled motion evidence, bounded resources, unchanged authoritative fingerprints.

MORPH-3 — Botanical and fungal presentation. Shared recipes for recorded plants/fungi, including non-tree/non-cap forms; connect with approved M6 representation. Measure canopy silhouette, habitat and ownership, no invented population. Exit: living fixtures, deterministic representative identity, visible diversity and terrain/water correctness. No new growth biology.

MORPH-4 — Life-stage and individual presentation. Coordinate with LIFE-001 identity and state availability. Display supported growth and aging; separate cosmetic variation. Save/load and revisitation tests, no false pedigree or age. Exit: same individual and valid appearance across scales; representative labels; documented legacy limitations.

MORPH-5 — Designer/inspection and civilization integration. Read actual editor and cultural/tool contracts; add validated preview/commit boundaries and inspector affordances. Test tool attachment and architecture scale for distinct existing forms, not new civilization rules. Exit: user can identify a trait, preview a compatible design, explain limitations and recover from invalid edits.

MORPH-6 — Authoritative anatomy research spike. Explicit director approval required, separate model experiment. Begin with one continuous inherited proportion in a bounded model; test energy and locomotion consequences and adaptation against controls; no arbitrary topology initially. Exit: deterministic inheritance, trade-offs, calibrated outcomes, no unjustified hash or save changes. If ineffective, reject rather than expanding it.

MORPH-7 — Extended body plans and cross-system validation. Only after MORPH-6 acceptance, investigate anisotropic shapes, additional appendage counts, symmetry and developmental grammar, sensory and locomotion variants. Gate each new capability. Verify ecology, cognition and culture compatibility, archival and save migration, qualified native performance, accessibility and independent playtesting. No claim of universal evolutionary realism.

Ordering is conditional. MORPH-1 through 5 can remain presentation-only and do not require MORPH-6. M6 landscape integration, resource correctness and PERF-003/M1 decisions are not bypassed. An isolated experiment is not a production landing. No work on active branches is requested here.

## 13. Verification matrix (proposed, not executed)

| ID | Fixture / experiment | Required result |
| --- | --- | --- |
| M01 | Every accepted legacy animal limb state and trait extreme | Valid, finite descriptor; meaningful differences or explicit limitations |
| M02 | Same lineage ID, changed trait or material feature | Correct recipe invalidation; no stale mesh |
| M03 | Limb/appendage combination matrix | Valid attachments, joint references and orientations; fallback documented |
| M04 | Known malformed topology and missing fields | Validation rejects unsafe data or uses explicit conservative fallback |
| M05 | Indexed + non-indexed merge oracle | All triangles/attributes retained; known truncation detected |
| M06 | Scale class extremes | Coherent dimensions, no false physical measurement claims |
| M07 | Walking flat, turning, stopping | Ground contacts within reviewed tolerance; no moving pose when stopped |
| M08 | Slope, ridge, tile seam, origin rebase | No detached feet, pose jump or unauthorized movement |
| M09 | Immobilized/sick/dead agent | Motion matches supported state; no fabricated survival |
| M10 | Aquatic and winged fixtures | Movement mode labeled correctly, no invented authoritative depth/flight |
| M11 | LOD crossings both directions | No identity, posture or unintended duplicate geometry discontinuity |
| M12 | Identical recipe under different frame rates/view order | Identical canonical descriptor; pose follows equivalent recorded state |
| M13 | Plant foliage/support/branch extremes | Different, coherent silhouettes grounded in recorded traits |
| M14 | Fungus mat/club/bracket/cap/gilled and modes | Distinct supported forms; no fabricated hosts/counts |
| M15 | Recorded zero cover, shoreline and dense mixed habitat | No unjustified materialization, ownership and density accounting valid |
| M16 | Stable representative placement over eviction/reentry | Identical identity/recipe/transforms at same geographic state |
| M17 | Persistent individual save/load | Same identity and known anatomy/stage; visual-only variation unchanged |
| M18 | Unknown or lost ancestor | No fabricated full phenotype or parent relationship |
| M19 | Multiple worlds, same seed, different identity | No state leakage; only compatible immutable geometry shared |
| M20 | Repeated warm/cold transitions and capacity pressure | Bounded queue/cache, correct ownership, no leak trend at measured boundary |
| M21 | Evict/cancel during construction, context loss | No stale publication or double release; correct recovery/fallback |
| M22 | Baseline vs presentation-only change | Identical authoritative state and RNG at matched complete steps |
| M23 | Designer preview/cancel/invalid commit | Preview read-only; invalid rejected; accepted explicit transaction only |
| M24 | Future inherited proportion, controlled environment | Reproducible inheritance/cost/fitness effects, held-out controls |
| M25 | Future topology mutation and developmental validation | Bounded valid offspring or documented rejection, no free benefit |
| M26 | Ordinary vs hidden-law world | No fictional capacity when absent; no premature player-visible disclosure |
| M27 | Native low/high tier, dense scene, traversal | Report frame/ready time, resources and budgets; no unjustified acceptance |
| M28 | Independent player identifies traits and follows a life | Qualitative comprehension, visual appeal, accessibility and reproducible defects |

Specify numerical contact, mesh, coverage and performance tolerances before each experiment based on reviewed contracts. Preserve failing tests and invalid observations rather than editing expectations to pass. Include intentional negative controls for identity, invalidation, ownership, merge and contact detection. Separate model, page, native performance and human/AI playtest verdicts. Use existing playtest charter; no privileged debugging for ordinary player evaluation.

## 14. Evidence and publication

Use the existing permanent evidence preservation policy: immutable milestone/revision paths in `AI-COLLABORATION/renders/`; source/implementation SHA, generator and descriptor versions, fixture seeds/years, planet and individual references where safe, coordinates, camera, viewport/DPR, tier, device/browser, animation state and time. Capture before/after contact sheets (same camera and exposure), walk/swim/turn/stop motion, selected/near/mid/far comparisons, failure cases, test transcripts and raw metrics. Distinguish actual screenshots from mockups. Provide checksums, reproduction commands and manifest; preserve rejected variants. Contact sheets support comparison but do not prove locomotion or long-term resource safety. Native hardware observations must not be extrapolated to physical mobile devices. Do not publish credentials or personal user data.

Proposed location `AI-COLLABORATION/reference/MORPH-001.md`. Publication is documentation-only, with exact original bytes preserved. Await director's next combined publication directive rather than interrupting active development.

## 15. Director decisions and unresolved research

1. Art direction: naturalistic, stylized or hybrid; near silhouettes versus highly detailed materials. Recommend coherent stylized forms first, then refine under measured budgets.
2. Physical scale: explicit length/mass system and gravity parameters versus descriptive size classes. Recommend retain classes and label visual dimensions until scale contract is accepted.
3. Biological depth: continuous dimensions first, full topology mutation later. Recommend not requiring arbitrary anatomy evolution to make current organisms appealing.
4. Player designer: constrained trait design versus freeform aesthetic builder; cosmetic editing versus heritable change. Recommend separate explicit modes, neither pretending to be the other.
5. Symmetry and appendage families: terrestrial/aquatic/aerial constraints, mixed locomotion and novel architectures. Recommend staged experiments with costs and capability checks, not an arbitrary part catalog.
6. Biological fidelity for plants/fungi: degree of subterranean representation, cohorts, and phenology. Recommend overlays and recorded cues before new physiology.
7. Presentation targets: resource caps, quality tiers, visual acceptance and native/mobile device coverage. Require measurements rather than adopting invented fixed limits.
8. Ownership of integration: coordinate the same descriptor contract across M6, production renderer, editor and future systems. Do not let parallel branches create conflicting organism identities or cache policies.

## 16. Definition of success

The first successful milestone is not a fully general creature generator. It is a small set of organisms whose recorded traits are faithfully and recognizably expressed, whose limbs remain attached while they move, whose habitat and scale are coherent, and whose rendering does not destabilize the simulation or exhaust resources. Players should see meaningful variation between related forms and understand when a detail is inferred. Only then is it worth asking whether an entirely new anatomy can evolve and confer a measured advantage.

This specification is a design contribution, not an implementation directive or a claim that any proposed feature exists. Source review was performed against the named canonical baseline and the previously reviewed experimental live slice; no tests, browser playthroughs, asset generation or repository modifications were performed for this document. Permanent art direction, genetics rules, physical parameters, budget numbers, save migrations and biological acceptance remain unapproved.
