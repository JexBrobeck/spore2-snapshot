# ROADMAP-001 — Spore 2: Planet Lab | Integrated Development Backlog

**Revision 1 · 1 December 2026 (project local date). Status: independent planning proposal.** This is a dependency map, not a new assignment, implementation authorization, deadline, estimate of percentage completion or amendment to an accepted gate. Intended repository path: `AI-COLLABORATION/reference/ROADMAP-001.md`. Director approval is required to activate any new package.

**Reference:** `JexBrobeck/spore2-snapshot`. Last independently reviewed canonical main `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`; experimental Revision 6 `b2d9ca78da7f12fbaaa6046d7b754a3c1e259ba4`; frozen diagnostic Revision 5 `4eae46f3038c96e2a37bd3a61dcf5859a23d6070`; documentation-only onboarding `a9125d8d81aa378033219822fb0dece047bf9f59`. These are review checkpoints, not fresh verification of current remote heads. The relayed Revision 7 assignment is the current landscape instruction as last reported. Consult the actual current branches and Director's subsequent decisions before use.

## 1. Purpose and precedence

MASTER-001 defines the vision and system relationships. RELEASE-001 narrows the first product. ROADMAP-001 makes that work assignable: one primary package for each common deliverable, prerequisite links, suggested workstream ownership and exit evidence. The individual specifications remain unchanged; their detailed tests and stop conditions are inherited by the corresponding packages. No package may waive an applicable existing criterion. A subset of a source milestone is not the whole milestone. Current accepted implementation contracts and Director decisions take precedence. Record any conflict and request a decision before changing protected behavior.

The first release promise is one coherent experience: create a world, explore it from orbit and on the surface, recognize organisms, understand what happened, make an optional intervention, advance time, save and return. The long-term promise is a persistent living universe with independent histories. The backlog intentionally treats the latter as an expansion, not a requirement to ship the former. A bounded two-world prototype may be brought forward only by explicit decision after foundational dependencies are met.

Source basis: reopened the local eighteen original design specifications and their milestone sections, including RELEASE-001 and DISCOVERY-001, and mapped them to common packages. The published index and gate/handbook source were reviewed in the preceding release work. Appendix A records the exact local source identities. No source files, repo branches, runtime tests, reference hashes, thresholds or save schemas were modified in producing this roadmap. Suggested role assignments and sequencing are proposals; agent availability, device capacity and Director authorization must be checked at assignment time.

## 2. Status language and work discipline

The package table uses **Active** only for work already identified in the relayed assignment, **Active track** for an existing technical track whose next execution still requires the applicable authorization and available agent capacity, **Next review** for audit activity following delivery, and **Conditional/Independent proposal** for bounded work that may be considered. All release-core, expansion, polish and research rows are inactive proposals. None implies acceptance, progress percentage or current implementation. Each dependency is a proposed completion/approval prerequisite; it does not imply that a prerequisite's whole source specification must ship. A technical prerequisite can be replaced only by an explicit reviewed alternative with its own evidence, not by dropping the test. A release sequence dependency (e.g. R3.02 after R2.04) is a product-priority recommendation, not a physical constraint on research.

One active implementation owner per overlapping subsystem. Use isolated worktrees; keep core/adapter ownership explicit. The Director may assign separate read-only design/playtest work concurrently. Do not assign a second implementation to fix the same defect. Each new assignment must state target SHA, base, allowed files/authority, accepted inputs, exit criteria, tests and forbidden changes. If dependency or ownership is unresolved, stop that package and request the smallest specific decision. Do not invent a new branch/merge permission or assume that Codex's tests of its own code are independent acceptance.

Use BUILD-PROCESS-001 for roles, evidence, protected decisions and status protocol. Existing `GATE-POLICY.md` requires separate model/page records; native qualification and qualitative playtest are different evidence. Preserve revisions, failed runs, historical artifacts, original fixture provenance and negative controls. Model behavior must not change when a camera, sound, inspector or graphics quality changes. Explicit causal changes require separate approval and exact state/time/RNG accounting.

## 3. Immediate queue: converge before broadening

The active landscape work is **R0.02**, not GEO-1 plus another competing renderer. Its expected five deliverables are the relayed R7 tasks: fixture selection, projection/terrain verification, stable representative continuity, actual renderer lifecycle, and durable candidate evidence. Its known predecessor defects include mixed-fixture aliasing, inconsistent inverse verifier, unregistered listener cleanup, missing independent disposal evidence, unproven shared-edge height continuity and LOD-compatible identity, missing native/context-loss/production gate execution. The two-band ratio bound (40 m vs 300 m target; level delta at most 3 under identical same-operation sizing/clamping assumptions) is a conditional mathematical finding, not a global seamless-mesh proof. Do not repeat broad feature revisions when a minimal repro suffices.

R0.03 is the separate production M1/PERF-003 track. Prior qualified Intel UHD630 native diagnostics and the geometry-reuse comparative candidate do not accept M1. Do not use experimental landscape performance to qualify production CloseUp, or vice versa. At assignment time recover the actual frozen baseline, approved candidate, prior evidence SHAs, measurement contract and available environment. If execution is blocked, publish the blocker and keep the task open. Do not consume remaining usage on a candidate with known correctness defects without a specific diagnostic purpose.

The onboarding branch has source-level documentation-only approval subject to Director merge authorization. R0.06 is not permission for another experimental merge. R0.07 can supply qualitative friction evidence on an explicitly designated build even before technical acceptance; Claude must obey the existing charter, distinguish structured, exploratory and stress play, and preserve exact fixture and target. R0.08 is the existing regression-gate debt, not a reference-hash re-cut instruction.

**Decision point:** after R0.04 and the existing performance/gate work, choose between (a) qualifying the current architecture, (b) an explicit smaller supported exploration domain with corresponding tests, or (c) a narrowly justified architecture correction. Do not quietly change the product promise or pass thresholds. Full Spike 3 and production integration remain unauthorized at this review checkpoint.

## 4. Reading the dependency map

IDs are stable planning references, not new canonical milestone numbers. In the tables below a dependency refers to another row, not all preceding rows. Role names suggest likely primary contributors; the Director assigns actual work. The exit evidence is the minimum integration-oriented summary of a package, supplemented by its original source tests. R0–R2 form the first-release program. R3 is the preferred first expansion. R4–R6 develop biology, society and cosmic histories. R7–R9 are separately bounded optional research/expansions. Some research can run earlier in an isolated read-only environment, if authorized, without starting its dependent implementation.

Critical dependency spine (illustrative, not a duration schedule):

```
R0.02 -> R0.04 -> R0.05 --+
R0.03 -------------------+--> R1.01 -> R1.02 -> R1.07 --+
R0.08 -------------------+                              |
R0.07 -> R1.03 -> R1.04 -> R1.09 -> R1.10 --------------+--> R1.12
R1.05 -> R1.06 -----------------> R1.07                 |
R1.08 ----------------> R1.09 / R1.11 ------------------+
R1.12 -> R2.01 -> R2.02 -> R2.03 -> R2.04 -> R2.05
R2.04 + R1.08 -> R3.02 -> R3.03 -> R3.04 / R3.05 -> R3.06 -> R3.07
```

This spine omits secondary links; the actual dependency columns govern. There is no earned percentage from counting completed rows. A single failed correctness contract can block a whole integration. The Director can choose to halt at a useful vertical slice, replan or defer an optional package rather than stretch work indefinitely.
## 5. Phase R0 — Current engineering and baseline

| ID | Scope / disposition | Requires | Deliverable | Source milestones | Suggested owner(s) | Exit evidence |
|---|---|---|---|---|---|---|
| R0.01 | Active | — | Freeze identities and track open obligations | BUILD-PROCESS; MASTER G0; REL-0 | GPT / Director | Verified source and evidence SHAs, current assignment register, model/page status, preserved R5 reference; no retroactive pass. |
| R0.02 | Active | R0.01 | Close current landscape findings | M6 Spike 2.5 R7; GEO-1 | Freebuff | Five task dispositions: distinct fixtures, independent projection/mesh checks and negative controls, compatible representative identity and return, actual lifecycle, revision-specific evidence. No architecture expansion. |
| R0.03 | Active track | R0.01 | Complete production performance investigation | M1; PERF-003; MASTER G0 | Codex / GPT | Use separately authorized production candidate and frozen baseline; matched qualified native evidence, correctness parity and original thresholds; unresolved outcomes reported, no cross-credit from M6. |
| R0.04 | Next review | R0.02 | Independently audit landscape closure | GEO-1; MORPH-0; REL-1 | GPT | Source and artifact review plus minimal reproductions of remaining defects; freeze exact qualified candidate only if warranted. |
| R0.05 | Conditional | R0.04 | Native landscape qualification | GEO-7 subset; MASTER G2; REL-1 | Codex / independent reviewer | Verify geometry, lifecycle/context recovery, traversal, resource bounds and native timing on approved device; raw measurements and separate verdicts. No claim of production qualification. |
| R0.06 | Independent proposal | R0.01 | Documentation-only integration | BUILD-PROCESS; AGENTS; ONBOARDING | Director / GPT | Approved exact docs-only diff; final human merge decision, main SHA and readme entry point; no experimental merge. |
| R0.07 | Independent proposal | R0.01 | Uncoached baseline playtest | PLAYER-0; EMERGENCE-3; REL-0 | Claude | Charter-compliant actual interface play, exact target, observation/hypothesis separation, phone/desktop where supported, friction register. No code changes. |
| R0.08 | Conditional | R0.01 | Production regression baseline disposition | GATE-POLICY; MASTER G0 | Codex / Freebuff / GPT | Actual required runs and known failing hashes/timeouts recorded; any proposed re-cut separately justified and authorized. No rewrite of historical results. |

## 6. Phase R1 — Integrated playable foundation

| ID | Scope / disposition | Requires | Deliverable | Source milestones | Suggested owner(s) | Exit evidence |
|---|---|---|---|---|---|---|
| R1.01 | Release core | R0.04,R0.05,R0.03,R0.08 | Choose integration path and vertical-slice contract | MASTER G1/G2; REL-2; PLAYER-4 | Director / GPT | Review existing unmerged visual/performance diffs, ownership conflicts and integration risks; approve only selected changes. No automatic merge of accumulated branches. |
| R1.02 | Release core | R1.01 | Integrate accepted globe/orbit/navigation and landscape | PLAYER-4; ART-3; GEO-1 | Freebuff / Codex | One build with reversible scale transitions, geographic focus and return, explicit supported local domain, fallback, no save or simulation drift; model/page gates on combined SHA. |
| R1.03 | Release core | R0.01,R0.07 | Orientation and accessibility inventory | PLAYER-0/1; AGENCY-0/1; DISCOVERY-0; ART-0/4 | GPT / Claude | Current actions and clocks mapped; real interface pain points and permission boundaries; prioritized small UI changes rather than new system. |
| R1.04 | Release core | R1.02,R1.03 | First-session controls and coherent interface | PLAYER-1; ART-4; AGENCY-1 | Freebuff | Visible pause/speed, breadcrumbs, inspect/exit/cancel, touch and keyboard, accessible labels, explicit Creator/Observer effects; no invisible mode changes. |
| R1.05 | Release core | R0.01 | Read-only biology descriptor audit | MORPH-0/1; ART-0/2; EVO-0 subset | GPT / Freebuff | Map actual traits, unknowns, model recipes and pose state; independent fixture descriptors and no model RNG/state writes. |
| R1.06 | Release core | R1.02,R1.05 | Bounded organism visual pass | MORPH-2/3; ART-1/2/5; GEO-2 | Freebuff | One connected quadruped and aquatic family first, supported flora/fungi silhouettes, grounded movement and ecology, stable representation and bounded assets; preserve defects/contact sheets. Extend only as approved. |
| R1.07 | Release core | R1.04,R1.06 | Integrated visual and input review | ART-6; GEO-7 subset; PLAYER-4; REL-4 | Claude / Codex / GPT | Separate qualitative visuals and measured device behavior; actual scene transition, organism recognition and input tests. No new art work if correctness regresses. |
| R1.08 | Release core | R0.01 | Save recovery and identity contract audit | LIFE-0; PERSIST-0; DISCOVERY-0; PLAYER-2; AGENCY-0 | GPT / Codex | Map saves, clocks, stable legacy IDs, authority, retention, private observation state, mid-step resume and import/export; document missing ancestry and no schema change. |
| R1.09 | Release core | R1.08,R1.04 | Minimal discovery and observation bookmarks | PLAYER-2; DISCOVERY-1/2; LIFE-1 subset; GEO-4 subset | Freebuff | Small persistent references and notes; reopen same subject/location, missing record graceful, explicit provenance, no causal mutation or reward farming; separate migration approval if needed. |
| R1.10 | Release core | R1.09 | Recorded history and comparison interface | DISCOVERY-3; EVO-3 subset; GEO-4 subset; PLAYER-2 | Freebuff | Reuse Why?, ledger, fate and historic samples; show time domains, missing records and provenance; no fabricated snapshots; compare existing observations only. |
| R1.11 | Release core | R1.08,R1.04 | Existing intervention clarity | PLAYER-3 subset; AGENCY-2 | Freebuff / GPT | Preview/cancel and receipt for small existing power subset; ownership/cost validation and exactly-once effects; no new powers or compulsory experiments. |
| R1.12 | Release core | R1.07,R1.09,R1.10,R1.11 | Integrated first-session and return loop | REL-3; PLAYER-7 subset; DISCOVERY-7 subset | Claude / GPT | Create or choose honest fixture, orbit/descend, inspect, watch or intervene, save, quit, resume and return; record difficulties and whether player wants to continue. |
| R1.13 | Optional polish | R1.02,R1.04 | Minimal environmental sound | AUDIO-0/1/2; ART-001 section 8 | Freebuff / GPT | Only after authorized audio audit: opt-in mixer, silence fallback, rights and grounded weather/ambience; mute/accessibility, no RNG drift, native cost. Not a release blocker. |
| R1.14 | Optional polish | R1.02,R1.06 | Grounded coasts and river presentation | GEO-3 | Freebuff | Use physical sea datum and recorded drainage; reconstructed channels labelled, no independent lake generation; mesh/water, source identity and traversal checks. Cut before broad geography work. |

## 7. Phase R2 — Release qualification and delivery

| ID | Scope / disposition | Requires | Deliverable | Source milestones | Suggested owner(s) | Exit evidence |
|---|---|---|---|---|---|---|
| R2.01 | Release core | R1.12 | Define support and packaging contract | REL-4/5; MASTER G9; PLAYER-7 | Director / Codex | Approved device/browser targets, pinned dependencies, versioned local/browser launch, recovery/backup and accessible controls; rights inventory, no commercial clearance implied. |
| R2.02 | Release core | R1.12,R2.01 | Integrated technical qualification | REL-4/6; MASTER G9 | Codex / independent reviewer | Applicable model/page gates, native performance and recovery, signed evidence manifest; exact candidate SHA, no borrowed pass or unsupported device claim. |
| R2.03 | Release core | R2.02 | Private alpha and issue triage | REL-5; PLAYER-7; DISCOVERY-7 | Claude / Director / willing testers | Versioned distributable, fresh-player tasks and exploratory feedback, bug severity and reproducibility; prioritize blocking defects over scope requests. |
| R2.04 | Release core | R2.03 | Candidate release and distribution review | REL-6 | Director / GPT / Codex | Frozen source/package checksums, retest fixes, review licensing/title/assets/privacy/support as applicable, migration/rollback plan and explicit final decision. |
| R2.05 | Release core | R2.04 | Public delivery and maintenance | REL-7 | Director | Authorized release only, consumer launch/support instructions, recovery route, issue intake, future update gates; no schedule or storefront commitment. |

## 8. Phase R3 — Persistent universe

| ID | Scope / disposition | Requires | Deliverable | Source milestones | Suggested owner(s) | Exit evidence |
|---|---|---|---|---|---|---|
| R3.01 | Expansion research | R1.08,R0.08 | Unified emergence evidence harness | EMERGENCE-0/1/2/5; EVO-0/1; CULTURE-0/2; EC-0 | GPT / Codex | Matched fixtures, immutable campaign IDs, origin categories, cap causes and nulls, independent endpoint extraction, replay invariance. Distinguish seeded civilizations and natural origins; no new thresholds. |
| R3.02 | First expansion | R1.08,R2.04 | Universe authority and persistent catalogue prototype | COSMOS-0/1; PERSIST-0/1; MASTER G3/G4 | Codex / Freebuff | Explicit universe/world/checkpoint/fork IDs, two worlds in atomic local manifest, same seed different identity, recoverable quota failure. No autonomous evolution yet. |
| R3.03 | First expansion | R3.02 | Exact bounded shared chronology | COSMOS-2; PERSIST-2; EC-5 subset | Codex | Two-world lockstep reference, matched visit orders, pause/reload mid-step, same outcomes at committed epoch, exactly-once step/energy/event accounting; no offline progression by default. |
| R3.04 | First expansion | R3.03,R1.09 | Personal universe return interface | PERSIST-3; PLAYER-6 subset; DISCOVERY-5 subset | Freebuff / Claude | Create another world without replacing first, visit prior world and see actual elapsed changes, archive/export and independent checkpoint workflow, explicit paused/pending status. |
| R3.05 | First expansion | R3.03 | Measure persistence and scale | PERSIST-4; COSMOS-4 | Codex / GPT | Profile exact CPU/storage costs, hard quotas, interrupted replay and recovery; coarse policy only separate approved experiment with accuracy envelope and committed-history guarantees. |
| R3.06 | First expansion | R3.04,R3.05,R1.02 | Visit previous creations as destinations | PERSIST-5; COSMOS-7 subset; MASTER G4 | Freebuff | Stable catalogue navigation and accepted geographic view, correct world identity, chronology, recovery and bounded model/renderer residency; no fake past or unlimited-universe claim. |
| R3.07 | First expansion | R3.06 | Persistent-universe qualification | PERSIST-1–5 verification; COSMOS-8 subset; REL-6 recurrence | Codex / Claude / GPT | Cross-world save/revisit, creation distinction, failure cases, independent native and playtest evidence; separate integration and release decision. |

## 9. Phase R4 — Evolution and individuals

| ID | Scope / disposition | Requires | Deliverable | Source milestones | Suggested owner(s) | Exit evidence |
|---|---|---|---|---|---|---|
| R4.01 | Expansion research | R3.01,R1.08 | Evolution policy comparisons | EVO-2; EMERGENCE-4 | Codex / GPT | Separately toggle directional proposal bias and cap protection against original matched baseline; measure all outcomes including no complexity and null effects; no production change without approval. |
| R4.02 | Expansion | R1.09,R1.08 | Extended observational lives | LIFE-1; DISCOVERY-2; PLAYER-5 subset | Freebuff | Stable bounded followed life and family references, chronological labels and archive loss, clearly reconstructed past, no authoritative influence merely from following. |
| R4.03 | Expansion research | R1.05,R4.01 | Inherited trait and life-profile experiment | LIFE-2; EVO-4 subset; MORPH-6 | Codex / GPT | One approved trait and life-stage model, heritable vs learned distinction, bounded deterministic reproduction, cost/benefit and viability against controls; no global genomes. |
| R4.04 | Expansion research | R4.03,R1.08 | Model-owned individual cohort | LIFE-3; EVO-4; MASTER G5 | Codex | Approved population units and conservation, camera-independent allocation/migration, exact replay, resource and state bounds, reference aggregate comparison. Stop if ownership fails. |
| R4.05 | Expansion | R4.04,R1.02,R1.06 | Bind persistent causal individuals to scenery | LIFE-4; MORPH-4 | Freebuff / Codex | Rebase and leave/reenter, same durable ID and actual recorded state, render eviction independent from causal death, save/load, bounded representation and model residency. |
| R4.06 | Expansion | R4.02,R4.05 | Biological inspector and designer improvements | MORPH-5; EVO-3; PLAYER-5 | Freebuff | Trait-grounded presentation, preview/cancel/commit, lineage range and history comparisons, no false pedigree, no new anatomy from appearance alone. |
| R4.07 | Expansion research | R4.04,R3.01 | Divergence and reciprocal ecology | EVO-5 | Codex / GPT | Test regional connectivity, drift and selection separately, reciprocal effects and stable coexistence; retain nulls, no forced complexity. Add only justified causal mechanisms. |
| R4.08 | Expansion research | R3.01,R1.10 | Disruption and recovery studies | EVO-6; GEO-4; EMERGENCE-2 | Codex / GPT | Controlled extinction/recovery histories, cap vs environmental loss, valid time and archive coverage, no fossil precision invented. |
| R4.09 | Expansion | R4.05,R4.06 | Living-individual qualification | LIFE-6; MORPH-4/5 verification; EVO-7 as applicable | Claude / Codex / GPT | Follow, death, loss/unknown, return and designer tests, native/device evidence, separate acceptance of any causal changes; R4.07/08 remain optional research. |

## 10. Phase R5 — Independent societies

| ID | Scope / disposition | Requires | Deliverable | Source milestones | Suggested owner(s) | Exit evidence |
|---|---|---|---|---|---|---|
| R5.01 | Expansion research | R3.01,R1.08 | Community and polity identity separation | EC-0/1; CIV-0/1; MASTER G5 | Codex / GPT | Typed lineage/people/polity/settlement IDs; cultural split without biological split, unknown legacy data, migration proposal and invariant tests. One identity adapter, not parallel schemas. |
| R5.02 | Expansion | R5.01,R3.01 | Comparative culture inspector | CULTURE-1/2; EC-0; DISCOVERY-3 | Freebuff / Claude | Read actual capabilities, land/sea differences and prerequisites; explain seeded vs independent origins; no cultural stereotype or mandatory ladder. |
| R5.03 | Expansion research | R5.01 | Economic and demographic conservation | CIV-2 | Codex | Food, materials, population and migration units, household/cohort boundaries, transactions and replay, no double-counting across habitat layers. |
| R5.04 | Expansion research | R5.03 | Institutions and cross-habitat contact | CIV-3; EC-2; CULTURE-4 | Codex / Freebuff | Two-origin, isolated, contact and coexistence fixtures, directional communication and actual resource exchange, independent discovery and no automatic knowledge transfer. |
| R5.05 | Expansion research | R5.03,R5.02 | Alternative technologies and cultural knowledge | EC-3; CIV-4; CULTURE-3 | Codex / GPT | Knowledge vs manufacture vs deployment, environmental/anatomical prerequisites, learning/loss, actual resource costs and feasible alternative routes. |
| R5.06 | Expansion | R5.05,R1.02 | Historical settlement representation | CIV-4/5; CULTURE-6; ART-7; MASTER G6 | Freebuff | Persistent site/building identity and recorded materials/style, decay and ruins, bounded walkable settlement prototype with provenance, no renderer-generated causal history. |
| R5.07 | Expansion research | R5.03,R5.04 | Mobile and habitat-layered societies | CULTURE-5; EC-2 extension | Codex | Migration/routes, layered land/sea ownership and conservation, supported institutions; no duplicate people or land-only assumptions. |
| R5.08 | Expansion | R5.03,R4.05,R4.02 | Households, genealogy and historical persons | CIV-6; LIFE-5; PLAYER-5 | Codex / Freebuff | Bounded genealogy and kin/social links, valid migration/death, individual-to-aggregate reconciliation, influence limits and no observation advantage. |
| R5.09 | Expansion | R5.04,R5.05,R5.06 | Alien-civilization qualification | CIV-7; EC-6; CULTURE-6 verification | Claude / Codex / GPT | Distinct societies and capability explanations, real site history, native/page/model/save gates; R5.07/08 only included if separately accepted. |

## 11. Phase R6 — Cosmic histories

| ID | Scope / disposition | Requires | Deliverable | Source milestones | Suggested owner(s) | Exit evidence |
|---|---|---|---|---|---|---|
| R6.01 | Long horizon | R3.03,R3.01,R4.01 | Independent planetary origins and histories | COSMOS-3; EC-2; EVO research | Codex / GPT | Multiple and zero origins, provenance and time contracts, no universal humanlike life or mandatory succession outcome; separate causal approval. |
| R6.02 | Long horizon | R3.05,R5.03,R5.05 | Autonomous missions and logistics | COSMOS-5; EC-5 | Codex | Resource reservations, travel duration, interruption, arrival/failure exactly once, independent society choice; no free travel or fabricated colonies. |
| R6.03 | Long horizon | R6.02,R5.04 | Survey and interworld contact | COSMOS-6; DISCOVERY-5; PLAYER-6 | Codex / Freebuff | Signal chronology, observer vs civilization knowledge, translation and uncertainty, no hidden contact before arrival, record absent/failed encounters. |
| R6.04 | Long horizon | R3.06,R6.03 | Multi-system navigation | COSMOS-7; ART-7; PLAYER-6 | Freebuff | Stable universe/body identity and focus, bounded catalogue and presentation, revisit history, no distance claims beyond declared scale convention. |
| R6.05 | Long horizon | R6.04 | Cosmic qualification | COSMOS-8; EC-6; PLAYER-6/7 | Codex / Claude / GPT | Independent chronology, save, mission, UI, native performance and player return; no MMO requirement. |

## 12. Phase R7 — Optional extraordinary laws

| ID | Scope / disposition | Requires | Deliverable | Source milestones | Suggested owner(s) | Exit evidence |
|---|---|---|---|---|---|---|
| R7.01 | Optional research | R3.02,R1.08 | Ordinary/passive hidden-law prototype | MYSTERY-0/1; EC-4 | Codex / GPT | Immutable creation-time manifest, pure bounded signal, ordinary null profile, deterministic seed/version and no spoilers. Director must authorize fictional law policy. |
| R7.02 | Optional research | R7.01,R1.10 | Survey and calibrated instruments | MYSTERY-2; DISCOVERY-4 | Codex | Noise, calibration, false positives and held-out predictions; resource-accounted intentional measurements, no repeated-read exploitation. Ordinary alternatives remain useful. |
| R7.03 | Optional research | R7.01,R4.03 | Biological sensitivity experiment | MYSTERY-3; MORPH-6; LIFE-2 | Codex / GPT | Bounded sensory trait, inheritance/cost/loss, null/present controls; no forced extraordinary species or free fitness. |
| R7.04 | Optional research | R7.02,R5.05 | Cultural interpretation and technology | MYSTERY-4; EC-3/4 | Codex | Beliefs separate from truth, independent research/transfer, legitimate fabrication prerequisites and alternate ordinary paths. |
| R7.05 | Optional research | R7.04,R7.03 | Active fictional coupling experiment | MYSTERY-5 | Codex / GPT | Explicit approved sources/sinks, locality, bounded effects and failure; passive/null profile cannot create energy. No implementation from fictional narrative alone. |
| R7.06 | Optional expansion | R7.02,R7.04,R1.09 | Mystery discovery interface and qualification | MYSTERY-6/7; DISCOVERY-6/7 | Freebuff / Claude / Codex | Evidence/hypothesis/unknown, no spoiler leakage, ordinary worlds complete, cross-world law compatibility if supported; active effects only after R7.05. |

## 13. Phase R8 — Optional inhabitant experience

| ID | Scope / disposition | Requires | Deliverable | Source milestones | Suggested owner(s) | Exit evidence |
|---|---|---|---|---|---|---|
| R8.01 | Optional research | R1.02,R1.05 | Isolated practice vignette | AGENCY-3 | Freebuff / Claude | One body plan, non-causal practice, unchanged original world, accessible movement, clear exit and no invented authoritative body. |
| R8.02 | Optional expansion | R4.05,R1.11,R8.01 | Bounded causal character control | AGENCY-4 | Codex / Freebuff | Model-owned roster, explicit authority change, tick-indexed commands, conservation/replay and no camera-based allocation. Movement before survival. |
| R8.03 | Optional expansion | R8.02,R4.04 | Needs, release, death and persistence | AGENCY-5 | Codex / Freebuff | No duplication or resurrection; AI resumes after release, needs/accounting, save/restore and universe continues after death; no mandatory RPG. |
| R8.04 | Optional expansion | R8.03,R5.03,R5.06 | One social participation activity | AGENCY-6 | Freebuff / Codex | Grounded work/interaction and actual economy, independent NPC behavior, no automatic political privilege. |
| R8.05 | Optional expansion | R8.04,R3.06 | Wider embodiment | AGENCY-7 | Director / Claude / Codex | Only if bounded control is enjoyable and verified; cross-world chronology, eligibility, safe transitions and native tests. |

## 14. Phase R9 — Long-horizon research and polish

| ID | Scope / disposition | Requires | Deliverable | Source milestones | Suggested owner(s) | Exit evidence |
|---|---|---|---|---|---|---|
| R9.01 | Optional research | R4.03,R4.07 | Extended anatomy and unconventional cognition | MORPH-7; CULTURE-7 | Codex / GPT | Separate topology/cognition experiments with validity, bounded cost and negative results; no assumed hive mind or universal progression. |
| R9.02 | Optional research | R1.14,R4.08 | Causal geology experiment | GEO-5 | Codex / GPT | Explicit unit and mass contracts, controlled erosion/other approved mechanism, matched baseline; do not turn generated relief into causal history. |
| R9.03 | Optional research | R9.02,R1.02 | Bounded subsurface prototype | GEO-6 | Freebuff / Codex | Authorized cave representation, surface identity, geometry, storage and collision contracts, explicit reconstruction; no planetary volumetric promise. |
| R9.04 | Optional polish | R1.13,R1.06 | Biological cues and spatial audio | AUDIO-3/4 | Freebuff | Actual event provenance, bounded voice budget, motion/state and rebase continuity, mute and silent fallback, no extra simulated communication. |
| R9.05 | Optional polish | R9.04,R5.06 | Settlement sound and original score | AUDIO-5/6 | Freebuff / Claude / Codex | Grounded activity and optional score, original/licensed assets and independent listening/native verification. Silence always valid. |
| R9.06 | Optional feasibility | R3.07 | Asynchronous sharing feasibility | PERSIST-6 | Director / Codex / GPT | Derivative snapshot sharing, identity, permissions, security/privacy, moderation and cost review. No shared canonical MMO or hosted service implied. |

## 15. Shared workstreams — eliminate duplicate implementations

| Shared contract | Primary package(s) | Consumers and prohibited duplication |
|---|---|---|
| Geographic frame, ownership and lifecycle | R0.02, R0.04, R0.05, R1.02 | M6, GEO-1, PLAYER-4, ART, MORPH, spatial audio. One renderer coordinate/ownership contract, not per-domain terrain engines. |
| Appearance and biological descriptors | R1.05–06, R4.05–06 | MORPH owns normalized recorded traits; ART shapes presentation; GEO defines habitat; LIFE owns actual individuals. No visual-only trait acquires causal effects. |
| Player knowledge and references | R1.08–10 | PLAYER, DISCOVERY, GEO, EVO, LIFE and MYSTERY use one evidence/ref adapter and bounded journal. Cause ledger remains authoritative; no duplicate history engine or fake reconstructed event. |
| Intervention authority | R1.11, R8.02–03 | PLAYER, AGENCY, editor and powers share one explicit validation/receipt boundary; camera motion and observation never constitute intervention. |
| Evidence and biological research | R3.01, R4.01, R4.07–08 | EMERGENCE, EVO, EC, CULTURE and existing knockout/reference fixtures share campaign manifests and endpoint provenance; no independent ad hoc success metrics or forced intelligence. |
| World identity, persistence and chronology | R1.08, R3.02–05 | COSMOS-001/002, LIFE, DISCOVERY, MYSTERY, AGENCY share typed world/checkpoint/fork identity and committed epochs. No per-feature global clocks or duplicate saves. |
| Individuals and population accounting | R4.02–05, R5.08 | LIFE owns observational vs causal identity and cohorts; MORPH/EVO use accepted inheritance rules; CIV/AGENCY reuse population owners. No camera-created authoritative people. |
| Peoples, polities, technology and contact | R5.01–05, R5.07 | CIV, EC, CULTURE define a shared institution/capability/communication contract. Knowledge does not equal manufacture; no separate cultural ladder per species. |
| Settlement appearance | R5.06 | CIV owns actual site/building state, CULTURE supplies capability constraints, ART and GEO provide visual form; do not rebuild settlement history on arrival. |
| Hidden laws and observation | R7.01–06 | MYSTERY owns truth and law manifest; DISCOVERY owns public evidence; ordinary-world play must remain complete. No UI, audio or save-title spoilers. |
| Lifecycle, quality and release | R0.05, R1.07, R2.02–04 and recurring domain qualification | BUILD-PROCESS and GATE-POLICY govern original evidence. A single versioned evidence manifest per candidate and independent review; no duplicate pass claims. |

## 16. Coverage and overlap register

This table is a cross-reference rather than a claim to implement every original milestone. Use full original documents for detailed constraints, tests, rejected alternatives and unresolved decisions. Any unimplemented advanced subfeature remains backlog, not silently included in the referenced package.

| Original specification | Main roadmap destination | First-release interpretation |
|---|---|---|
| MASTER-001 | R0–R9; G0–G9 coordinated throughout | Product spine and precedence; never supersedes actual gates. |
| PLAYER-001 | R0.07, R1.02–04, R1.08–12, R2, R3.04, R4.06, R5.08, R6.03–05 | Existing gameplay, orientation, minimal journal and intervention clarity; no mandatory expansion progression. |
| RELEASE-001 | R0.01–08, R1.01–12, R2.01–05 | REL-0–7 define release stages; full private-alpha and packaging decisions remain explicit. |
| ART-001 | R1.03–07, R5.06, R6.04, R9.05 | ART-0–6 bounded grounded visual pass; future art depends on underlying systems. |
| GEO-001 | R0.02/04/05, R1.06/10/14, R4.08, R9.02/03 | GEO-0/1 folded into current geographic audit; modest presentation only; no causal geology or caves. |
| MORPH-001 | R1.05–06, R4.03/05/06/09, R9.01 | MORPH-0–3 supported recorded anatomy and presentation; later life stages/traits/topology separate. |
| DISCOVERY-001 | R1.03/08–10, R1.12, R3.04, R6.03, R7.02/06 | DISCOVERY-0–3 minimal atlas; instruments and hidden-law science later. |
| AGENCY-001 | R1.03/04/08/11, R8.01–05 | Observer and Creator only; character practice/causal control later. |
| AUDIO-001 | R1.13, R9.04–05 | Optional accessible ambience, silence fallback; event/spatial/score expansion not essential. |
| EMERGENCE-001 | R0.07/08, R3.01, R4.01/08, repeated evaluation | Existing gates remain; read-only diagnostics can be separately scheduled. No required score or outcome. |
| EVO-001 | R1.05/10, R3.01, R4.01/03/04/06–09 | Preserve existing evolution; visible lineage history only; compare causal policies later. |
| COSMOS-002 | R1.08, R3.02–07, R9.06 | Persistent personal universe is preferred early expansion, not a hidden release prerequisite. |
| COSMOS-001 | R1.08, R3.02/03/05/06, R6.01–05 | Existing system navigation first; autonomous origins, missions and multi-system histories later. |
| LIFE-001 | R1.08/09, R4.02–06/09, R5.08 | Limited honest observational continuity only; causal individuals and pedigrees later. |
| EMERGENT-COSMOS-001 | R3.01/03, R5.01/04/05/09, R6.01/02/05, R7.01/04 | Independent intelligence/capabilities/contact as later research; no guarantees. |
| CIV-001 | R5.01/03–09 | Preserve and explain existing civilization; typed entities, economy, cities, household integration later. |
| CULTURE-001 | R3.01, R5.02/04–07/09, R9.01 | Read-only comparative research later; no mandatory universal stages. |
| MYSTERY-001 | R7.01–06 | Entirely optional; ordinary world must be satisfying first. |

BUILD-PROCESS-001 and AGENTS.md are operational guidance, not gameplay proposals; the separate onboarding publication and integration decision remains distinct. MASTER G9 and REL quality stages recur after expansions, even if their row appears once in this roadmap. Domain end-gates (GEO-7, ART-6, AUDIO-6, LIFE-6, CIV-7, COSMOS-8, EVO-7, DISCOVERY-7 and EC-6) apply to the accepted subset of a release and recur when additional features ship.

## 17. Practical delivery template

Create one brief per authorized row or bounded subdivision, not an entire phase at once. Use `R1.06-a` style child identifiers only when splitting a large work package; preserve original identity and list remaining children. The following fields are intentionally blank for future assignment; no agent has been instructed by this document.

```
Package ID / child ID:
Director authorization and date:
Player problem and smallest useful outcome:
Target branch / exact base SHA / candidate SHA:
Source specification sections and accepted contracts:
Dependency status and exact evidence links:
Implementation owner / independent reviewer / playtester:
Allowed files and authoritative-state boundary:
Explicit exclusions and protected decisions:
Fixture, expected result, negative controls, actual commands:
Resource and support constraints (approved, not guessed):
Evidence deposit / raw transcript / environment / manifest:
Known blockers and not-run checks:
Disposition by auditor / Director integration decision:
```

The primary owner must publish a minimal repro before further architecture expansion when the same finding recurs. A task is not done because a commit exists; a relevant source-level correction can be accepted separately from a runtime gate. The release candidate must be one integrated version, with no inference from a collection of historical branches. If an agent hits execution limits, preserve the current worktree state and incomplete evidence, hand off with precise commands, and resume only under an authorized scope. A large roadmap should reduce context rework, not encourage all collaborators to start all packages.

## 18. Director decision queue and stop rules

Before first-release implementation beyond the current assignments, decide: (D-R1) whether a bounded local landscape is an acceptable first release or global seamless walking is essential; (D-R2) the device/browser support matrix and required quality ladder; (D-R3) which existing visual branches may be integrated and in what order; (D-R4) the scope of minimal bookmark persistence and any approved schema work; (D-R5) optional audio and river polish versus stability; (D-R6) private-alpha audience and distribution form; (D-R7) title, rights and maintenance readiness. These labels are local to this roadmap, not protected D-series amendments. Existing gate requirements cannot be lowered by a product planning decision without the applicable formal authorization.

For expansion choose separately: exact persistent-world capacity and offline policy; evolution-policy calibration; individual population/identity units; separate people/polity model and migration; resource-accounted missions and time semantics; optional law profiles and secrecy; character authority and needs; topology, caves and sharing. The current default recommendation remains local, single-player, offline progression disabled, no forced intelligence, original fiction and bounded experiments. No assumption of infinite worlds, revenue, distribution channel, or launch date.

Stop or reduce scope when the evidence contradicts the proposed mechanism, a core correctness contract is repeatedly failing, memory/CPU or support constraints cannot be met, a feature becomes compulsory for unrelated gameplay, the same improvement has already been achieved in another package, or the player benefit is not demonstrated. Failed and null results are useful. The next scope choice belongs to the Director, not an automatic progression to the next numbered row. A large simulation is not a reason to delay a stable and genuinely enjoyable release indefinitely.

## 19. Maintenance and reconciliation

The roadmap is a snapshot. Add a separate versioned status ledger keyed by package ID when the Director authorizes tracking; use exact evidence links, dates and reviewer modes. Do not modify the original supplied specification bytes to mark tasks complete. Amend dependencies by explicit reviewed change records when evidence or product decisions require it; preserve earlier versions. On each assignment, compare the active Git branch and latest authorized directive before using this table. Keep an index of proposed documents whose status prose does not imply that preexisting related features are absent. At the reviewed R6 index, the heading says sixteen but introductory prose still refers to twelve and eleven; a future documentation-only index refresh should distinguish current totals from historical publication notes while preserving original rows and blobs. This is a documentation suggestion, not a code finding or merge authorization.

## Appendix A — Original input identity manifest

These are local file identities calculated during creation of ROADMAP-001; they do not assert that every file has been published remotely. The two most recent proposals, DISCOVERY-001 and RELEASE-001, must be checked against the actual remote and relay state before claiming publication. Include ROADMAP-001 as an additional proposal, not a new active milestone. No original input file has been edited.

| Input | Bytes | SHA-256 | Git blob |
|---|---:|---|---|
| EMERGENT-COSMOS-001.md | 21,337 | `673cb1199cec429e7e77b9027c8024c0c983523b1066fb8f26f96caf685a6474` | `11a2b7e7b4aa006af88ab3f5820353caf4e5e17a` |
| LIFE-001.md | 31,190 | `a2cfb2cbb44cec25da39570ab908fe1a623e63598a0411c931203ca95f3e827d` | `87c8437093c90b6097f09c304c777fe56ccd7c6c` |
| CIV-001.md | 32,789 | `4172c7cf6d859a37b3bfd3eb446962f3bb893251229b5db971f7e41f661d3ad2` | `023b5e08407c8f12cf3f12fe933a6052afcbf230` |
| PLAYER-001.md | 32,760 | `afd27ccf0397f21a248d91ac0a8b8cacca50258f6222521e6c6380e6d6ce36a1` | `13748c899a3f96ab818ccd1676f6cd909f012ddf` |
| COSMOS-001.md | 32,471 | `3dca767635c76936e271592fb7d5568055d32ff3e550d90c06dfa0e9514a6495` | `302a8985750baf28f359021743652492b0129cec` |
| MYSTERY-001.md | 35,303 | `0cbf0f3c1e22a225dfbd41df9bb3306aea3dff52017a61c6a3b8bb01b2a29f6a` | `89755830cf614fe346dca6c164852b9af664426e` |
| COSMOS-002.md | 21,495 | `ce7c35925ac67c65eb6125aa3692f33af8d9dcad813e5ed930ecfa173ca6da14` | `cfe9c122d8eac3c8666a9d803037a167dbbaf8ab` |
| MORPH-001.md | 38,369 | `12efdd7fff18d9a65c9261df05f4ecdb5111f87cefee6216da9a6ae90ff8a0fe` | `660224f029fe0f21f0e8d4d1a386f37908acee0b` |
| MASTER-001.md | 34,760 | `4f3d862572e211ce86b6b2fc97050d2bcb51dece6572258e1f1b17c3db184c57` | `26ed4de2fdddc0090ea278c205e3af86a30cdc19` |
| ART-001.md | 31,464 | `25ce99c8a4f1a4c8fb5b72366f1fd3140ca4a2bc4baccacc8d60970b423bc458` | `ff01a5b18635d86c90f8e3de88d0eb84ea61333d` |
| EMERGENCE-001.md | 16,535 | `69d75bed174892b3fab6b3a43e29929b962b32fb472bd303b10eca153aef02ac` | `f8c8a9d96377a0d5d3f8a47292564e90232d5637` |
| AUDIO-001.md | 30,417 | `20b57f27f174226eac99f6c1f026773367f010a32ad9ef81ce0aa5509fd0558a` | `1424d6361f20deff24b690bc083cf9de5cdf1e00` |
| GEO-001.md | 23,255 | `6532d75a0c84fe9e693c50a78f4585053e490453467b167fde13bca4beae8327` | `7bfac05eb5996bec5c6bb74f518c74cd0b6aec84` |
| AGENCY-001.md | 29,732 | `b51f828399cbc0955673051012aa410a762fcec813862b6ef4a3792bc84a43a3` | `d80ea3eace12c318fff983376017de6dfea102c0` |
| CULTURE-001.md | 28,142 | `b35d777f8bee02847522d9bdb9d4f5082a1be628b6c72bc965d17f47db740987` | `8a0a80d564833c1ba9bf1789394e1eed9235c4d6` |
| EVO-001.md | 32,271 | `6a55af31c2d9e6ed71dd3eac7fd75ddca1d4434f75f9ffcf54020e0400daf71b` | `ac63805af1f291f2e42461d9eb7e8bc2a8c42283` |
| DISCOVERY-001.md | 28,283 | `af81f51e2eb13675d8312ddaf31634fc0ec0ded9cdeb511c97c04251a0e11215` | `4a357b515dfe3b7bbf82b5cde7145021dcfbd805` |
| RELEASE-001.md | 28,610 | `be9e4fc25fbc486a4a14ecebeac05c454c324fe9e5717d352f48c6b14a2aaf60` | `15a27f5eab179c7088563fe43d24069e55454a6a` |
| BUILD-PROCESS-001.md | 27,836 | `ed916671889b484b07ea6c1597f5ac32de970805626ec99bcfa2c80473960a94` | `3edea54e6af775050983a5a42cf811256afbb2b0` |
| AGENTS.md | 2,802 | `681fa9eed15453fd732f7155d8948fa906a685e1f322c7fc2ee90421fc59271d` | `9d041886800709c534c6658714f57f2d11c61dde` |

**Validation:** All 74 package IDs are unique and every listed dependency points to an earlier row in the topologically ordered table. This structural validation does not establish engineering feasibility or test any game behavior.
