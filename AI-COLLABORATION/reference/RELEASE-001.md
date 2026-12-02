# RELEASE-001 — Spore 2: Planet Lab | From Simulation Prototype to Playable Game

**Status:** Independent product and release-planning proposal, 1 December 2026 (project local date). Not an implementation authorization, release approval, change to a protected decision, or schedule commitment.

**Repository:** `JexBrobeck/spore2-snapshot`. Reviewed canonical reference: `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Reviewed experimental reference: `b2d9ca78da7f12fbaaa6046d7b754a3c1e259ba4` (Revision 6; not accepted); preserved Revision 5 diagnostic reference: `4eae46f3038c96e2a37bd3a61dcf5859a23d6070`. The Director's relayed Revision 7 assignment takes precedence over this proposal. Recheck actual branch identities before acting.

**Source basis:** MASTER-001, PLAYER-001, DISCOVERY-001, ART-001, BUILD-PROCESS-001, the published Design Bible index at the experimental reference, canonical GATE-POLICY.md and tests/README.md, and the canonical repository tree. The prior independent audit identifies outstanding M1/PERF-003 and M6 obligations. No runtime test or release packaging was performed for this document.

## 1. One release promise

Create a living planet, explore it, understand how it changes, and return to a world with a history that matters to you. The first release is not the entire master vision. It is a coherent, locally persistent evolutionary sandbox with a satisfying sequence of creation, discovery, optional intervention, elapsed simulation time, inspection and return.

The identity of the game is continuity with consequence. Planetary-scale records and local presentation belong to the same world. An organism is recognizably connected to its lineage. History can be investigated rather than merely announced. The player can be a creator or a non-interfering naturalist, and neither path is invalid. No intelligent life, extraordinary law, conquest or final victory is required.

Do not announce a release date, universal device compatibility, scientific realism, infinite persistence or a guaranteed commercial outcome. A feature in a design document is not a shipped feature. A prototype capture is not an advertisement for production behavior. Until naming and asset rights are cleared, Spore 2: Planet Lab remains a working title, not an assertion of affiliation or authorization from a franchise owner.

## 2. Product stages, not dates

| Stage | Intended audience | What it must establish | What it must not imply |
| --- | --- | --- | --- |
| Internal demonstrator | Director and collaborators | Stable creation-to-observation path and independently assessed landscape slice | Production integration, public stability or a complete universe |
| Private playable alpha | Small invited group, including fresh players | End-to-end accepted build, meaningful play without coaching, recoverable saves, actionable feedback | Public support or broad device compatibility |
| Release candidate | Independent technical and gameplay reviewers | Frozen integrated build, complete applicable gates, supported environments and distribution/recovery procedures | Permission to publish before Director approval |
| First public release | Players on declared supported platforms | Honest product promise, lawful distribution, reliable installation/launch, play and recovery | Delivery of every long-horizon specification |
| Expansions | Existing and new players | Separately authorized improvements preserving supported histories and compatibility | Automatic entitlement to unfinished ideas |

These stage names are product planning labels and do not replace build numbers, VISUAL milestones, M1/M6 gates or MASTER-001 G0–G9. Advancement is evidence-based, not based on how many documents, commits or screenshots have accumulated.

## 3. First-release scope lock

The following is a recommended scope lock for Director review, not a claim of present acceptance. Existing features stay protected unless separately authorized; deferring an expansion does not mean removing its existing foundation.

| Area | Required first-release behavior | Deferred expansion |
| --- | --- | --- |
| Entry | Understandable new world creation, default choices, Normal/Unlimited explanation, continue/import | New universe law manifest, extensive scenario editor |
| Ecology | Existing climate, flora, fungi, animals, evolution and extinction run reliably and can be inspected | Molecular genetics, unrestricted species caps, causal individual ecology |
| Exploration | Coherent globe/orbit/local transitions, one accepted continuous landscape architecture in a declared supported domain, readable geography and controls | Full arbitrary spherical traversal if not yet validated, cave volumes, entire galactic catalogue |
| Appearance | Recognizable biological forms, consistent material/lighting language, clear terrain and water; preserve 2D fallback | Full procedural anatomy topology, exhaustive rigging, cinematic assets |
| Civilization | Existing civilization records understandable and accessible when present; a supplied mature fixture can demonstrate them honestly | New cultural mechanisms, interspecies states, fully walkable cities |
| Time | Understandable pause, speed and deep-time behavior; explicit local time domains | Always-on offline simulation, new cross-system causal scheduler |
| Agency | Observer and existing explicit interventions with intelligible consequences | Inhabitant mode, RPG inventory, survival systems |
| Discovery | A minimal persistent bookmark and observation record with identity, time and return navigation | Complex instruments, research progression, hidden-law investigations |
| Persistence | Save, resume, export, import, recovery; existing migration contract | Multi-system persistent universe and new save schema unless separately proven and approved |
| Audio | Optional enhancement if a bounded, accessible implementation is validated; silence is acceptable | Full spatial ecology, adaptive music and vocal evolution |
| Distribution | Declared browser/device support, versioned package, instructions, license/asset review and feedback path | Native storefront launch, accounts, servers, multiplayer |

A first-release landscape should not promise planet-wide walkability if the chosen architecture is validated only in a local geographic domain. Make any traversal boundary clear and provide a reliable way to change region through established planet navigation. Do not hide a material discontinuity behind a camera effect. The Director may decide that seamless global walking is essential; that would enlarge scope explicitly and require new qualification rather than a silent relaxation.

The local persistent universe proposed in COSMOS-002 is the most attractive early expansion. A bounded two-world experiment could be considered before public release only after existing persistence, chronology and performance obligations are closed. It must not make the initial release dependent on a new architecture while foundational gates are unresolved.

## 4. The vertical slice players must actually enjoy

Use one integrated build, not a sequence of screenshots from different branches. The first session can use a fresh creation or a transparently labelled prepared world; a prepared living or settled fixture is valuable because the natural evolution timescale is long. Do not silently seed intelligence to make every fresh world appear to produce civilization.

Suggested first-session path (illustrative, not forced tutorial):

1. Choose a world or create a new one with comprehensible defaults. See which settings alter the world and which alter display only.
2. Observe the planet from orbit. Understand where the star is, whether time is running, and which body is active.
3. Select a region and descend through the available views. Reach the landscape without debug tools, lost input or ambiguous mode transitions.
4. Recognize a plant, fungus or animal present in the recorded region. Inspect what is known about its lineage and why it lives there. Distinguish reconstructed appearance from recorded quantities.
5. Save a place or meaningful observation. Choose to watch, change something through an existing authorized intervention, or leave the world alone.
6. Advance time at a chosen pace. Notice a consequence or an understandable stable outcome. Use Why? or the historical record when available; admit missing explanations.
7. Save and quit. Resume, locate the saved subject or place, inspect what happened, and export a backup if desired.

A player should have an enjoyable short session even if no rare event occurs. Long sessions should reward recognition and self-directed investigation, not repeated claims or mandatory chores. No requirement to progress through all six existing goal paths. No hidden punishment for taking time away from the game.

First-session evaluation is a separate qualitative requirement from technical correctness. Measure where users lose orientation, whether they understand observation versus intervention, whether they can find a saved subject, and what question they would pursue next. A quiet planet is a valid test; do not judge success solely by dramatic events.

## 5. The release dependency chain

| Gate | Primary deliverable | Exit requirement |
| --- | --- | --- |
| REL-0 — Establish truth | Current source/branch/gate inventory and proposed scope lock | Director confirms target promise and non-goals; no historical pass invented |
| REL-1 — Complete current engineering | Close authorized M1/PERF-003 and M6 landscape requirements or record specific approved scope alternatives | Source and runtime qualification; separate approval for integration |
| REL-2 — Integrate a playable slice | Reviewable production candidate combining accepted changes and stable existing features | Merge reviewed, no accidental simulation/save/hash drift, integrated model/page gates |
| REL-3 — First-session and return experience | Navigation, organism inspection, time explanation, minimal bookmark/journal, recovery | Independent interface-first playtests and persistence verification; defects triaged |
| REL-4 — Polish and performance | ART-001 bounded presentation pass, accessibility, supported device profile | Native evidence on declared environments, no release-blocking rendering/input defects |
| REL-5 — Private alpha | Versioned distributable and external feedback procedure | Fresh-player task results, triage and regression evidence; no coaching-dependent core loop |
| REL-6 — Release candidate | Frozen integrated source and package, support matrix, rights review and recovery plan | Complete applicable gates, known limitations, artifact checksums and Director decision |
| REL-7 — Release and maintain | Explicit publication approval and support process | Versioned deployment, rollback/recovery readiness, next scope approved separately |

Do not equate REL-1 with an authorization to merge the experimental branch. The production integration diff must itself be reviewed and tested. Do not use native timing to excuse correctness failures; do not use a correct scene to waive performance acceptance. Existing protected thresholds are unchanged. New product evaluation criteria require Director review before being treated as binding pass criteria.

REL-0 and read-only playtesting of the current baseline may run while the existing engineering assignment proceeds. REL-2 onward needs its actual prerequisites. Documentation-only integration of the onboarding handbook remains a separate Director decision. Neither a release plan nor an index update authorizes a new renderer, save format or feature branch.

## 6. Work allocation and convergence

The Director sets scope and priority, chooses supported platforms, grants permissions and decides merges/releases. GPT maintains the acceptance matrix, reviews evidence, identifies minimal corrective work and develops bounded specifications. Freebuff implements the assigned work and publishes exact source and evidence. Codex executes the qualified native experiments and may implement authorized technical changes; its own implementation evidence is not independent acceptance. Claude performs interface-first playtests, including exploratory and stress play, on identified builds without self-closing findings.

Recommended next queue after current Revision 7: (1) independent review of the five deliverables; (2) minimal defect-specific reproductions where requirements remain open; (3) qualified native verification of a frozen candidate; (4) separate decision on whether/how to integrate; (5) Claude's fresh-player baseline and integrated slice review. Codex's outstanding production performance track remains distinct from the experimental landscape track. Neither should borrow the other's acceptance result. Claude may inspect an experimental build before formal acceptance if findings are attributed to its exact SHA and known defects are not concealed.

Maintain one short active work queue, with the rest of the design library as an explicitly inactive backlog. For each proposed task, name the player problem, dependency, changed files/authority boundary, smallest observable improvement and exit evidence. Reject scope creep that does not close a release requirement. When repeated corrective deliveries fail to close the same contract, request a minimal independently runnable repro, a bounded implementation fix and a narrowly focused regression before additional visual expansion. If an approach cannot meet an approved requirement, record the alternative and its consequences for Director decision, rather than quietly redefine the requirement.

## 7. Technical release gate and support matrix

Existing GATE-POLICY requires the model gate and page gate to be recorded separately. The reviewed `tests/README.md` documents `node tests/run.js --full`, `--pages`, stress and planted tests, specific suites and `node tests/serve.js tests/v_saves.js`. It lists Node 18+, Playwright Chromium for page checks and acorn for load-order checks. These are documented commands, not an assertion that dependencies are installed or that every suite passes on the target. Confirm them at the release commit; freeze actual versions and browser identities. Required page viewports are phone 400×850 and desktop 1400×850. Emulated viewport is not physical mobile validation.

Do not reclassify previously unrun/failed suites as green. Review unresolved reference hashes and historical baseline issues through their existing authorized process. No reference recut or lowered threshold for release convenience. Report results with exact SHA, build, tier, timestamp and actual exit status. A full run is not established by the number of individual suites a developer recalls. Keep historical artifacts and store new runs in distinct revision directories.

| Dimension | Release evidence | Current planning disposition |
| --- | --- | --- |
| Model | Required aggregate suites, save/migration, deterministic future and causal invariants | Requalify integrated release build; historical gaps remain explicit |
| Page | Required phone/desktop browser tests and input/navigation/save behavior | Requalify integrated build, not screenshots |
| Native performance | Qualified hardware/browser settings, matched scenarios, raw cadence/latency distributions and resource observations | Outstanding engineering work; no invented FPS target |
| Landscape | Independent geography/ownership/field/instance/lifecycle probes; actual traversal and return | R6 incomplete; current R7 assignment seeks closure |
| Accessibility | Keyboard and touch, readable labels, focus, reduced-motion/sensory choices, fallback, useful error messages | Proposed product review, not a claim of compliance with a specific standard |
| Player experience | Structured/exploratory/stress play on exact build, independent task observations | Fresh evidence needed |
| Distribution | Actual install/launch/upgrade/recovery tests on supported deployment path | Not yet reviewed or qualified |

Start with a narrowly supported desktop browser configuration chosen by the Director after native qualification. The existing Intel UHD630 Windows environment is a useful low-end reference, not proof that all machines with similar components will behave identically. Maintain 2D fallback and assess physical mobile support before publicly promising it. Do not disable browser security protections or require users to install developer tooling as a default consumer launch procedure. Record unsupported hardware/browser combinations and what fallback actually does.

## 8. Persistence, trust and release blockers

A world is the player's investment of time. Preserve exact resume and existing migrations. Test manual slots, autosave, export/import, invalid/truncated data, storage failure, interrupted writes, restart, old supported version and return to the same world after update. Do not silently replace the current world, import into the wrong universe, or lose a save because a graphics context fails. A new build should warn before irreversible migration, where applicable; any new format, semantics or backup mechanism requires separate authorization. Test the behavior actually delivered, not the ideal described here.

Proposed severity policy for Director ratification: inability to launch on supported configuration, unrecoverable save loss, causal corruption, incorrect protected migration, reproducible crashes, materially misleading essential state, essential navigation failure or a known failure of an applicable acceptance gate blocks release. Minor cosmetic blemishes, rare nonessential UI issues or explicitly unsupported devices may be accepted with transparent limitations and an approved owner/revisit condition. Do not average a save-corruption defect away with good playtest scores. Existing finding statuses and protected gates remain authoritative.

A release candidate needs a disposition for every open material finding, named owner and source of approval. No self-acceptance. The Director may explicitly accept a bounded, non-protected residual risk, but that is not authority to fabricate a passing test. Unexecuted requirements remain unexecuted. An accepted exception records precise scope and consequence.

## 9. Distribution, rights and maintenance

The inspected canonical tree contains the web entry point `index.html`, JavaScript modules, a ZIP snapshot and a vendored Three.js license at `vendor/three/LICENSE`. The inspected tree did not show a root license or a root package.json. This is a source inventory, not a legal conclusion, dependency audit or demonstration of a usable packaged release.

Recommend an initial versioned web deployment or self-contained local distribution only after comparing launch, browser storage origin, dependency loading and backup behavior. Decide whether public hosting, an offline package or both are supported. An offline package must actually run without external network resources if described as offline. If a server is needed, use a documented supported launch path. The developer's Python static server is useful for development; it is not automatically a consumer installation solution. No new platform wrapper or paid service until the Director chooses the channel.

Before public distribution, verify ownership and redistribution rights for code, fonts, images, sound, dependencies, names and branding. Keep a manifest of third-party versions, licenses, required notices and provenance. Resolve the working title and any potentially confusing affiliation with existing games; obtain qualified legal review if necessary. No assumption that a file in a repository is cleared for commercial redistribution. Avoid importing recognizable franchise assets, names, music or technology designs from inspiration references. Do not claim clearance from this inventory.

Document where data resides, how to back it up and delete it, whether any network request or telemetry exists, and what sharing does. Prefer no account or telemetry requirement for the first local release. If feedback includes a save or log, make submission voluntary and explain possible private names/notes or local information; sanitize credentials and secrets. No hidden analytics prerequisite for play.

Prepare a launch guide, controls guide, known issues, version and compatibility notes, feedback format, package manifest and checksums. Keep the previous usable version and compatible backup path. Rollback means recovering both executable and compatible save, not assuming an old executable can load newly migrated data. Test recovery before publication. Support commitments should match the actual capacity of the Director and available collaborators. No promise of continuous monitoring or a fixed update cadence without resources.

## 10. Independent player evaluation

Use the existing PLAYTEST-CHARTER and PLAYTEST-SCENARIOS; this section proposes supplementary product tasks, not replacement gate policy. A small private pilot can start with a few unfamiliar players (for example three to five, a planning suggestion only); qualitative observations do not establish population-wide satisfaction. Record build, device, controls, fixture, prior knowledge, assistance and task outcome. Do not tell participants the solution first. Distinguish discoverable with no help, completed after hint, blocked, abandoned and not attempted. Ask what they think happened before showing technical explanations.

| ID | Proposed task | Evidence of success |
| --- | --- | --- |
| REL-T01 | Start and create a default world | Player knows what was created and where they are |
| REL-T02 | Explain pause and speed, switch and return | Correct understanding of elapsed time and active clock |
| REL-T03 | Orbit and select a region | Orientation preserved, no ambiguous body selection |
| REL-T04 | Descend to supported landscape and leave | Reliable navigation, no hidden unsupported traversal promise |
| REL-T05 | Inspect recognizable plant, fungus or animal | Subject linked to source lineage; no fake census |
| REL-T06 | Watch without intervention | Model invariant under observation; no forced purchase |
| REL-T07 | Preview and perform a supported intervention | Scope/cost/record understood; exactly-once effects |
| REL-T08 | Explain an observed change or stable outcome | Recorded/inferred/unknown distinction understood |
| REL-T09 | Bookmark a subject and region, save and quit | Durable record and explicit save confirmation |
| REL-T10 | Resume and revisit | Same world, correct subject/location or honest loss status |
| REL-T11 | Load a labelled mature fixture | Existing civilization is intelligible without pretending it arose in this session |
| REL-T12 | Observe an extinction or quiet barren world | Can continue; absence not presented as failure of the game |
| REL-T13 | Import an older supported save and export backup | No silent overwrite, supported recovery |
| REL-T14 | Exercise narrow screen, touch and keyboard | Essential controls accessible on declared support matrix |
| REL-T15 | Recover from graphics loss or use fallback | No model/save corruption; meaningful error and supported recovery |
| REL-T16 | Launch actual distributable on clean supported environment | Instructions work, dependencies and version identified |
| REL-T17 | Test supported update and recovery from failed update | User history preserved or recoverable |
| REL-T18 | Free exploration after task completion | Record what players choose to explore, frustrations and desire to revisit; no coerced positive rating |

All scenarios are unexecuted in this document. A task outcome is qualitative unless a precise technical invariant and measurement are specified. Use separate technical tests for determinism, correctness, context restoration and performance. Collect failed attempts and disagreements as valuable evidence. A player who prefers to watch an uneventful planet should not be forced into the intervention task outside an explicit test assignment.

## 11. Expansion portfolio and stop rules

After the release promise works, prioritize the Director's persistent personal universe concept. Begin with a bounded two-world chronology experiment (COSMOS-001/002), then extend journal and observation continuity (DISCOVERY, LIFE, PLAYER), organism morphology and evolutionary research (MORPH, EVO, EMERGENCE), then cultural differentiation and historical places (CIV, CULTURE, EMERGENT-COSMOS, GEO). Audio can enhance the base game independently once resource and accessibility constraints are established. Agency/inhabitant mode, extraordinary physical laws (MYSTERY), advanced space exploration and large persistent catalogues are distinct longer-term expansions with their own technical prerequisites. This order is a recommendation; the Director may choose a different priority explicitly.

Do not start all proposals at once. Stop a work package when its narrow goal is verified; retain additional ideas in the backlog. Stop an investigation when its evidence identifies a smaller repair or a genuine architectural impossibility requiring a decision. A new proposal must name what it displaces from the active queue. Do not add a new mandatory first-release feature just because it is exciting. Conversely, do not remove a core player promise just to declare release ready.

## 12. Decisions for the Director

1. Ratify or amend the initial local single-player product promise and scope lock. Decide whether a bounded landscape is acceptable or full spherical walking is a release requirement.
2. Decide whether persistent independent old worlds are a first-release condition or the first major expansion.
3. Choose provisional audience and platform; confirm supported environments after evidence. Decide whether physical mobile support is a requirement.
4. Authorize the minimum observation/bookmark persistence contract, if desired, only after identifying the existing save boundary. Do not infer authorization from this document.
5. Choose the working-title/branding review path, distribution channel and eventual pricing model. This proposal sets no price, monetization system or publication date.
6. Decide the private alpha access/feedback process and release support capacity. Preserve the option to remain a private development project.
7. Ratify the supplementary product task and severity criteria independently of technical gates. Approve any material scope deferral explicitly.
8. Decide separate integration of the already reviewed onboarding documentation. No merge follows automatically from this plan.

## 13. Release decision record template

- Product stage / decision / Director authorization:
- Scope version and accepted promise:
- Frozen integrated implementation SHA and distributable checksum:
- Evidence commit, model/page gate records, native profile, independent playtest artifacts:
- Supported environments and measured limitations:
- Open findings, explicit exceptions, owners and revisit conditions:
- Save compatibility, backup, migration and recovery test outcomes:
- Dependency and rights/branding review, release notes and privacy/support procedures:
- Distribution and rollback procedure verified on target:
- Independent auditor disposition (scope-specific):
- Director's publish / withhold decision:

Do not fill the template with proposed or hypothetical values. A release-ready decision must describe the actual build and package. Preserve the decision and all underlying evidence in the repository under the established convention.

## 14. Publication and definition of success

Intended path: `AI-COLLABORATION/reference/RELEASE-001.md`. Add to the Design Bible index as a proposed product-scope and release-planning companion to MASTER-001, not an implementation or publication authorization. Correct stale aggregate counts in the index's introductory prose without rewriting historical identity records; index bookkeeping is distinct from original document contents. Preserve exact supplied bytes and verify the committed blob. Do not integrate the working branch as part of documentation publication.

The first release succeeds when a new player can create or enter a living world, find something interesting, understand enough to make a meaningful choice, experience the consequence of elapsed time, and come back to the same world. The technical foundation must support that experience honestly, reliably and on the declared platform. A smaller finished game with that promise is more valuable than a large collection of impressive disconnected prototypes.
