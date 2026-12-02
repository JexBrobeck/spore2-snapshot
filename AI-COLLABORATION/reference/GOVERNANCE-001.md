# GOVERNANCE-001 — The Rise and Fall of Nations

**Project:** Spore 2: Planet Lab  
**Status:** Independent design proposal; not implementation authorization or acceptance  
**Canonical source reviewed:** `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`  
**Role:** Independent design and audit; Director retains integration decisions  
**Primary dependencies:** CIV-001, CULTURE-001, ECONOMY-001, CHRONICLE-001, TECHNOLOGY-001, LIFE-001, DISCOVERY-001, ROADMAP-001. This elaborates existing R5 packages, especially R5.01 and R5.04; it does not add a second political engine or revise the release gate.

## 1. Product promise

The player observes societies as they develop arrangements for living together, not as they climb an obligatory ladder of governments. A community can organize a nursery, maintain a reservoir, settle a dispute, share a migration corridor or defend itself without becoming a nation state. A polity can administer a territory without commanding unanimous belief. A large and stable polity can remain decentralized; a small community can concentrate authority. A technologically capable population may choose arrangements quite unlike the institutions of human history.

Political history should be visible through the things it changes: who has access to food, whose labor supports a road, whether a settlement is allowed to leave an agreement, whether a new leader inherits obligations, and why former rivals cooperate. A realm's disappearance does not automatically kill its citizens, erase its culture, destroy its settlements or extinguish its founding species. Names and borders can change while other identities persist. Institutional change is interesting when it makes life measurably different for inhabitants, not merely when the map changes color.

The first-release experience needs only honest inspection of existing recorded societies and their histories. Future expansion can introduce richer institutional behavior if controlled experiments demonstrate meaningful outcomes at a sustainable computational cost. Do not make organized society, conquest, political unity, democracy or centralized administration an inevitable end of evolution. No government-selection minigame, global victory meter or real-world ideological ranking is required.

## 2. Canonical source inventory and limits

The following inventory is based on the pinned source, not a new runtime campaign. Source comments explain the author's intended mechanisms; historical and scholarly analogies in those comments were not independently evaluated as empirical calibration. Proposed rules below are game-design hypotheses, not universal political laws.

| Source | Supported current mechanism | Limit of the claim |
| --- | --- | --- |
| `society.js:503–558` | `realmTitle`, `ruler`, `formText`: labels derived from concentration, state flag, succession and legitimacy. State depends on population, writing and settlement tiers. | A Republic label does not establish suffrage, elections, representation, constitutional law or separation of powers. `realmTitle` also writes `R.state`, so it is not a pure formatter. |
| `society.js:1527–1652,1687–1747,2059–2084` | Founding, seat relocation, same-people joining, drift of authority, disputes, breakaway and submission; incrementing realm identifier. | Single membership field `st.realm`; most institutions represented by aggregate quantities. No general federation or concurrent jurisdiction contract. |
| `society.js:237–374,1834–1878` | Norm selection responds to pressures and prerequisites, learned strength, written code. | Norms and code are lineage/people fields (`sp.norms`, `sp.code`); not a full independently scoped polity law system. |
| `diplomacy.js:60–179` | Directed grievances, tribute, war hazards, alliances, envoys, dynastic marriages and derived leagues. | Leagues are groupings of active alliances against a shared opponent, not an independently governed organization with a budget or delegated authority. |
| `persons.js:367–425,549–575` | Bounded named cast, leaders and heirs, rivals and succession, decisions tilt existing rates. | Chosen succession returns early from the hereditary succession function. Not a general electoral or individual participation simulator. |
| `wealth.js:478–529` | Inequality plus hardship and a political voice contribute to unrest. A rising can be crushed or reduce concentration, cancel negative wealth and redistribute holdings. | Average settlement Gini is a particular statistic, not realm-wide individual inequality. No independent representation of each resident's opinion. |
| `memory.js:106–140,141–261` | Collective grievance, lessons and strongman influence may produce a turning; ending a turning can restore some norms and change concentration/succession. | Lineage-scoped turning and history; not a general model of every authoritarian transformation, ideology or recovery. |
| `works.js:147–189,206–247`; ECONOMY-001 | Purse, wages, projects and upkeep provide real consequences of fiscal decisions. | Existing unit and conservation review remains necessary. A project label does not prove a complete labor or material bill. |

The existing three governance dimensions are unusually useful. `R.conc` is continuous, `R.succ` identifies chosen/inherited/seized succession, and `R.legit` identifies elders/war/gods/wealth as the current strongest modeled source of authority. Preserve those facts when inspecting legacy worlds. Do not expose proposed dimensions as if the existing save contains them. A low-concentration realm with a chosen successor may be described precisely without implying modern institutions.

### Source-derived review priorities

These are findings from inspection only. Reproduce, refine or withdraw each during GOV-0; do not interrupt active M6, VISUAL-005 or PERF-003 work.

- **GOV-S01 — Label versus mechanism:** `realmTitle` changes `R.state` and chooses names using thresholds; `ruler` calls a low-concentration state an elected council. A formatter called by an inspector could mutate the model, and the election description is stronger than the explicit mechanism. Establish a pure adapter and report legacy label separately from measured properties.
- **GOV-S02 — Scope:** a realm's `sp` is set to its seat's lineage; laws and collective turnings reside on `sp`. Multiple realms of one lineage can therefore share institutions implicitly, and changing the seat can change the realm's associated lineage. Do not infer separate political cultures from names alone. Audit shared-object coupling, changes of seat and mixed-lineage memberships before R5 identity migration.
- **GOV-S03 — Accession and jurisdiction:** unaligned nearby settlements join a same-lineage realm through a probability described as alliance and marriage. The text is not proof of an independently recorded marriage or a negotiated accession agreement. `st.realm` cannot express overlapping memberships or delegated functions. Preserve current semantics and add only separately authorized institutional contracts.
- **GOV-S04 — Diplomatic grouping:** current leagues derive from shared opponents; a chain of alliances is not necessarily mutual defense between all members. Do not treat connected membership as a complete graph. Ended alliance records have a conditional retention path; `leagueSeen` and envoy keys warrant long-horizon cardinality checks. Expired or dissolved counterparties must not produce operational agreements by stale name.
- **GOV-S05 — Time and probability:** the disputed succession condition multiplies the exponential survival term by 0.5 after recent defeat. The resulting hazard can jump near 0.5 even for a short interval; this is different from multiplying a rate by two. Determine intended semantics and test across supported time steps before any policy change. Deep-time behavior is not exact annual history.
- **GOV-S06 — Aggregation and order:** realm concentration uses equal-settlement averages for store and room; unrest uses equal-settlement Gini; accession and submission mutate membership during iteration. Different weighting and ordering can change outcomes. Treat current values as their declared statistics, not inherently incorrect; establish which claims require demographic weighting, order invariance or explicitly ordered decisions.
- **GOV-S07 — Succession and loss:** a realm can relocate its seat, change name, be filtered out as dead or be absorbed while its settlements survive. A historical political identifier must survive as a reference even if the active record disappears. Do not use current names or seat ownership to reconstruct missing accession details. Check how existing person/house references and treaties are retired or transferred.

## 3. Identity and authority boundaries

Use the CIV-001 and R5.01 identity adapter, not a governance-specific parallel schema. A world-scoped reference is resolved by entity kind and stable ID with explicit branch/timeline scope where available. Distinguish biological lineage, cultural community/people, settlement/site, polity, household/cohort, named person and office. A settlement's population may contain multiple communities; a community may span several polities. A realm can persist after a ruler dies, and a person can change office without changing biological identity. Membership is not ownership of a person. Names are mutable display labels.

For legacy worlds, the adapter reports a single recorded realm membership and lineage-scoped norms, with unknown fields for any unrepresented relationships. Do not infer multiple citizens per household from a decorative reconstruction or treat `R.sp` as proof that every member is that lineage. Changes in membership do not change species, culture, language or personal ancestry automatically. A record that a polity has ended must preserve the ID and provenance needed by historical references; this is not authorization for an unbounded tombstone archive. Use CHRONICLE-001's retention and missing-record contracts.

Future institutional records may reference a jurisdiction and the participants to which their authority applies. The same settlement might belong to a local government, a transit association and a shared watershed arrangement. These are different functions, not three copies of its population. Define exclusive membership only where the modeled obligation demands exclusivity; other memberships may overlap. A jurisdiction may be geographic, community-based, functional or a combination. A geographic border rendered from cell data is a model-resolution claim, not an exact legal survey.

Authority comes from the model's implemented mechanisms. The UI derives descriptions, comparison profiles and maps without mutating the underlying state. Player bookmarks, proposed constitutions, names and notes are observations or drafts unless the player explicitly commits an already supported intervention. Watching a ruler cannot grant that ruler additional votes, resources, chances or time. No new intervention is required to ship the inspector.

## 4. A multidimensional institutional profile

Treat institutional arrangements as combinations of operational rules, not a government-type enumeration. Avoid a single progression score. Each dimension needs a definition, units or enumerated states, ownership, scope, evidence and version. Some dimensions may be undefined in older saves. Candidate dimensions, not an approved schema:

| Dimension | Existing evidence | Future question |
| --- | --- | --- |
| Concentration of decisions | `R.conc` | Which decisions are local, delegated, collective or individually controlled? |
| Succession | `R.succ`, ruling house and cast | Who is eligible, how is authority transferred, what happens in a vacancy? |
| Basis of legitimacy | `R.legit`, memory, norms | What specific support mechanisms, promises or coercive pressures are operative? |
| Administrative reach | seat, member sites, reach formula | Can rules and services actually reach distant communities? |
| Participation | chosen succession is only a proxy | Who can propose, consent, dissent, exit or contest a decision? |
| Fiscal capacity | recorded purse, tribute, expenditure | What recurrent obligations are affordable, who pays and receives? |
| Jurisdiction | `st.realm`, territory and routes | Which rights, duties and enforcement powers belong to which arrangement? |
| Accountability | unrest, memory and succession events | Are decisions reviewable and can broken commitments be remedied? |
| Resilience | breakaway, loss, repair and recovery evidence | Can essential services continue when leaders or institutions change? |

Do not treat administrative capacity, liberty, welfare and support as interchangeable. A high treasury balance is not proof of equitable food access. A low concentration value is not proof that all members have equal influence. A long-lived institution is not necessarily effective or legitimate. The comparative atlas should show the dimension and observed consequences rather than declare one society more evolved.

A polity's nickname can be useful flavor. Keep it subordinate to the mechanism and label the classification as derived. Terms such as elected, federal, democratic, constitutional, theocratic or representative should be used only if the required mechanisms exist; otherwise describe the actual known arrangement. Alien societies need not mirror any present-day nation or ideology, and anatomy or reproduction should not determine moral worth or entitlement to participate.

## 5. Institutions as solutions to coordination problems

Each proposed institutional rule needs a clear causal contract: measurable need, eligible participants, candidate decisions, resources and authority to execute, expected benefits, costs, limits, failure conditions and observable evidence. Adoption, compliance and effect are separate. A signed agreement that is never honored is not an operational institution. A promised public work without a budget or materials does not provide its service. Share the production and fiscal accounting defined by ECONOMY-001 and capability distinctions from TECHNOLOGY-001.

Begin with the existing communal stores, public roads, maintenance budgets and grievance-based diplomacy. A bounded future experiment could introduce a shared-maintenance agreement between two settlements. Each participant explicitly commits a measurable contribution from an existing account; a service is available only to the extent contributions and upkeep support it. The group can renew, renegotiate, suspend or end the agreement. One member's unpaid commitment must not become income for the others. The experiment compares otherwise matched worlds with independent versus shared upkeep, exposes actual results and costs, and includes cases where cooperation fails or is not beneficial. This is a hypothesis, not a promise that agreement always improves welfare.

Candidate institutional functions include emergency reserves, nursery/care arrangements, joint water or habitat stewardship, dispute mediation, route access, teaching, translation, shared research and mutual assistance. Each uses the resources it actually requires. For mobile or aquatic communities, jurisdiction may follow routes or habitat layers rather than contiguous dry land. Participation can be asynchronous where communication is slow. Do not introduce votes as a universal solution before establishing the appropriate decision and communication units. A group with distributed cognition may require different representation research; do not assume a human headcount is meaningful.

Conflict between institutions can arise through incompatible obligations, resource limits and failed commitments. Provide a means to resolve, renegotiate or leave where the applicable rules permit it. Do not make coercion universally effective or dissent universally productive. Institutions can outlive their founders, preserve useful knowledge and fail from unpaid upkeep, lost personnel or inaccessible infrastructure. A replacement can reuse physical resources and institutional records without inheriting every obligation by default.

## 6. Leadership, law, disagreement and political transition

Build on the existing named-person influence hooks. Leaders, rivals, household lines and influential voices can affect aggregate outcomes through bounded leans. A leader does not manufacture food, force a population to grow or guarantee obedience simply by possessing a particular trait. Model constraints and aggregate behavior remain authoritative. Named cast members are not a census, and their opinions cannot be projected onto all residents. LIFE-001 and BEHAVIOR-001 own individual modeling and provenance; do not give every resident an LLM or a separately simulated political brain.

If a future experiment adds a chosen succession mechanism, start with a small explicitly defined participant group and recorded decision rules. Eligibility, representation, participation, ties, vacancy, delegation and removal need definitions. Do not equate the number of reconstructed figures in a scene with the number of participants. A hereditary succession can fail from absent eligible heirs, disagreement, or conflicting rights; an appointment or election can likewise fail. Preserve actual source IDs for predecessor, office and successor. Distinguish transition of a role from changes of jurisdiction, property and group identity.

Laws and norms should identify who adopted them, their domain, enforcement capabilities, duration and revision history. A cultural practice can exist across political boundaries; a polity rule need not be adopted by every cultural community. Existing `sp.norms` are legacy shared norms, not independently enacted statutes per realm. A future legal layer must respect CIV-001 identity separation. A rule can be recorded without establishing universal compliance. Written law may improve continuity but not guarantee justice, legitimacy or implementation.

Define transitions by their actual changes, not by government labels: leadership replacement; reform of rules; redistribution of obligations; change of jurisdiction; peaceful accession; breakaway; negotiated merger; conquest; dissolution; re-founding. An institutional crisis may affect several dimensions at once but should not automatically change all of them. For each, record before/after identities and membership, effect on actual accounts, preserved or ended commitments, and any documented displacement or destruction. Use existing model event writer and bounded Chronicle projections. Preserve contemporary evidence and label retrospective hypotheses.

Illustrative consequences of a breakdown can include inability to maintain infrastructure, changed route access, interrupted services and contested succession. Keep a path for continuity and recovery: the treasury, people and tools do not vanish because a title changes. Political history should include boring years of stable service as well as dramatic events. Do not incentivize the player to provoke crises merely to generate content.

## 7. Diplomacy, plural communities and shared worlds

Existing diplomacy supports directed grievances, peace terms, alliances and language-dependent contact. Extend only after R5.01 identity and R5.03 conservation contracts. Use one relation/treaty owner under CIV-001, with scoped parties, actual obligations, dates, terms, evidence of performance, dispute and termination rules. A treaty is not a single symmetric friendship score. Two participants can perceive a relation differently; directional communication can be incomplete. `A` understanding `B` need not imply `B` understands `A` equally well. Do not substitute translation confidence for agreement.

A proposed treaty can be specific: resource exchange, passage, mutual assistance, shared maintenance, habitat boundaries, research collaboration or dispute mediation. An alliance against a third party is not consent to every other alliance member's demands. Model obligations individually or through explicitly defined membership rules. The existing derived league view is useful, but must not be promoted into a governing organization without new approved causal semantics. A federation would require a delegation contract, bounded central obligations, membership rules and shared services; it is not simply a large alliance or a new name for a high-concentration polity.

Independently evolved sapient lineages may coexist in different layers of one planet. A terrestrial and aquatic community could negotiate use of an estuary without merging ancestry, language or government. They could share coastal infrastructure while retaining their own institutions. A land polity's map must not imply it controls all life below its waters. Contact, interpretation, negotiation, access, transfer and durable cooperation are distinct outcomes. Avoid automatic assimilation, hostility, mating or shared knowledge when different biological lineages meet.

At cosmic scale, reuse COSMOS-001/002 mission and time contracts. Agreements between worlds depend on actual communication and transportation; an instruction does not arrive instantaneously because the player has both planets open. Delayed responses, inaccessible routes and interrupted service are meaningful future research. No galactic government, faster-than-light diplomacy or fictional-law capability is required for the first release. A universe with extraordinary laws still needs the same authority, identity and resource contracts. Do not let hidden-law spoilers leak through the political interface.

## 8. Three hypothetical political histories

These are thought experiments for later fixture design, not observed runs or predetermined archetypes.

**A. The shared river.** Three neighboring communities independently maintain storage and crossings. Seasonal disruptions make a joint maintenance agreement potentially attractive. In one trial enough contributions arrive to keep the crossing usable; in another, the agreement fails and communities adapt independently. Later a new participant requests access. Local governments remain distinct. The player compares service uptime, costs, distribution of benefit and recorded decisions, not a federation unlock bar. A peaceful decentralized solution may remain useful indefinitely.

**B. The distant capital.** A polity expands by accepting nearby settlements. As its network grows, administrative reach and maintenance costs matter. A succession dispute and lost routes may leave remote sites unable or unwilling to fulfill obligations. One leaves peacefully, another negotiates a different arrangement. Physical sites and household identities persist. The player follows the surviving historical record and discovers whether later rulers reestablish services. A centralization change is not automatically a population collapse.

**C. The estuary agreement.** Independently evolved aquatic and terrestrial communities encounter one another through evidence of shared resource use. They develop partial communication and negotiate separate access windows. One provides a service the other cannot readily implement. A disruption exposes dependence and prompts a revision, withdrawal or independent adaptation. No outcome is guaranteed. Inspect actual deliveries, the directional communication record, jurisdiction scope, and whether the two groups remain institutionally distinct. A shared infrastructure success is not proof of political unification.

For each campaign include negative cases, null mechanisms and paired seeds. Avoid selecting only entertaining examples. A fixture deliberately seeded with existing institutions must be labeled as prepared. A successful hypothesis in one case does not validate a universal theory of governance.

## 9. Player experience — the political atlas

Extend the existing Peoples and settlement inspectors through the Living Atlas shell; do not build a second permanent political HUD. First release displays current recorded polity membership, seat, model concentration, recorded succession, strongest modeled authority basis, existing works and recorded recent events. Use meaningful plain-language descriptions with the raw measure available on request. Historical coverage and derived labels remain visible. Selection is read-only; traveling to a site uses existing navigation where supported.

A future comparison view can show two societies side by side: authority distribution, institutional functions, services, resource obligations, actual membership and known disagreements. An agreement card displays participants and direction, actual status, dates, delivered commitments and source evidence. Distinguish an active legal commitment from delivery performance, and an ended arrangement from an unknown one. Do not invent treaty status when the source lacks it. A map can show political membership, habitat-layer jurisdiction, trade routes and historical boundaries separately. Only show boundaries at a past date when actual retained records support them. A current border overlay is not historical reconstruction.

Example card (fictional, not game output):

- **Crossing association — two communities.** Function: maintain the north crossing. Membership: shared service only. Local governments remain independent. Contribution: last measured delivery from each member; missing records shown as unknown. Service: operational according to retained record. Last change: route interruption; terms were revised, where evidence exists. Select either member or the associated site to inspect, without changing the model.

Use DISCOVERY-001's recorded/derived/reconstructed/hypothesis/unknown labels and CHRONICLE-001 for historical navigation. A claim by a ruler is recorded testimony, not proof of a service or of residents' consent. A history filter can show succession, institutional change, public works, diplomatic agreements and dissolutions; not every political event must produce a notification. Follow an office or association as well as a person when stable scoped identity exists. No new currency or reward for discovering unrest. No automatic camera travel when selecting an event.

## 10. Scheduling, conservation, persistence and performance

Keep model time distinct from presentation and player history. Existing political processes operate within the society update and often approximate long intervals; diplomacy explicitly skips some mechanisms in deep time, and memory and unrest use capped hazards. A future rule needs a declared time domain, update order, long-step approximation and cancellation behavior. Exact save/resume at accepted checkpoints remains required. Do not claim that an approximate 100-year step reconstructs 100 years of political choices. Do not invent missing dates or generate a chronology from an aggregate outcome.

For each transaction involving people or assets, use the economic/demographic owner. A transfer between jurisdictions is not a duplicate population, and an overlapping association does not add residents to the world. Track only supported stock and flow units; record sources, sinks and losses. Contribution, receipt and expenditure should reconcile at the declared scope. Membership change is atomic at a committed model boundary. Agreements must not spend the same resource twice. A polity's destruction may require explicit handling of outstanding obligations; no invisible write-off or asset creation. Distinguish inherited, canceled and unresolved commitments. Any recovery or transition experiment must preserve deterministic RNG isolation and reproduce save/resume under the selected policy.

Use sparse relations with declared limits and indexed lookups rather than all possible pairs of every community on every tick. Bound active and historical records separately. Audit current alliance, grievance, marriage and seen-key retention before increasing scope. Define what a cap means: rejected request, expired operational relation, summarized history or missing evidence; never silently discard active obligations to satisfy a display cap. Large time jumps must not generate unbounded intermediate entries. Preserve model/page separation and independent test evidence. Profile on qualified native settings, with prepared and autonomous fixtures, rather than promising a performance budget in advance. No new scheduler, global individual economy or cloud dependency.

## 11. Development checkpoints and integrated roadmap

All checkpoints are proposals within existing work packages. The current independent M6 and PERF-003 investigations and VISUAL-005 qualification remain priorities; this document does not assign engineering work or override Director decisions. First-release scope is the honest read-only subset of existing inspection and history, subject to R1/R2 gates. New political rules belong to later expansion.

| Checkpoint | Existing roadmap ownership | Deliverable / exit evidence |
| --- | --- | --- |
| GOV-0 | R5.01, R5.04 audit preparation; R1.08 where relevant | Source/identity/units inventory, reproduced or withdrawn GOV-S findings, existing policy preserved. |
| GOV-1 | R5.02; read-only subset R1.10 | Pure political profile adapter and existing realm/history inspector; no RNG or save drift. |
| GOV-2 | R5.01, R5.03 | Controlled legacy realm, succession, membership and fiscal tests; separate actual identities and units. |
| GOV-3 | R5.04 | Separately approved small institutional agreement experiment with conservation, failure and null controls. |
| GOV-4 | R5.04, R5.07 | Directional diplomacy, layered jurisdictions, contact and overlapping functional membership; no duplication. |
| GOV-5 | R5.06, R5.08 | Recorded political places, offices, named influence and historical transition records; bounded authority. |
| GOV-6 | R6.02, R6.03 | Reuse approved obligations and identities in delayed interworld contact; no new scheduler. |
| GOV-7 | R5.09, R6.05 as applicable | Independent model, page, save, native performance, historical integrity and exploratory player review. |

Proceed from measurement to a limited policy only after separate authorization. A read-only adapter can reveal a useful relationship without changing it. Do not bundle institutional identity migration, new elections, treaty economics, visualization and large-scale diplomacy into a single patch. Each experiment should have a frozen reference, declared fixture and controls, minimal reproducible source diff, raw results and independent audit. Do not re-cut reference hashes merely because an experiment changes outcomes. Use the existing model/page gate and roadmap owner rules.

## 12. Proposed verification matrix — none executed

The following G01–G24 scenarios describe intended evidence, not current passing tests or ratified milestone thresholds. Specify implementation, exact initial state, random seed, time mode, expected invariant and uncertainty before execution. Inspect both positive and negative controls. Where mechanism is not implemented, mark unsupported rather than simulate its result in the UI.

| ID | Scenario | Required evidence |
| --- | --- | --- |
| G01 | Legacy realm inspection | Read existing `conc`, `succ`, `legit`, state, members and seat; no invented suffrage. |
| G02 | Pure inspector | Compare authoritative snapshots and RNG before/after inspection; no `realmTitle` write through presentation. |
| G03 | Name change | Stable scoped ID, old name retained only where evidence supports it. |
| G04 | Seat relocation | New seat recorded; members and cultural/biological identities not silently replaced. |
| G05 | Same lineage, two polities | Separate membership and commitments; legacy shared norms labeled as shared. |
| G06 | Mixed-lineage membership | No forced assimilation; inspect actual participating communities. |
| G07 | Empty or dissolved polity | No active dangling membership; historical link resolves or reports missing. |
| G08 | Chosen succession | Legacy semantics or explicitly implemented participant and selection rule; no inferred election. |
| G09 | Disputed succession | Match declared hazard at multiple time modes, include recent-defeat case; no hidden tuning. |
| G10 | Reform without extinction | Governance change does not delete people, culture or sites unless separate modeled consequences occur. |
| G11 | Breakaway | Membership moves once; population and assets reconcile; surviving obligations explicit. |
| G12 | Submission/merger | Retire or transfer scoped relations consistently; no double-counted settlement or treasury. |
| G13 | Shared maintenance success | Actual paid contributions and service availability reconcile with existing accounts. |
| G14 | Insufficient contribution | Unfunded promise cannot deliver full service; shortfall and consequences visible. |
| G15 | Null agreement control | Same reference world without the experimental rule; compare service costs and outcomes, not labels. |
| G16 | Overlapping associations | Membership counts distinct from resident counts; no duplicated tax, labor or delivery. |
| G17 | Asymmetric communication | Directional understanding and consent remain separate; no automatic shared knowledge. |
| G18 | Non-transitive alliance | A–B and B–C ties do not imply A–C obligations absent actual rule. |
| G19 | Termination and expiry | Ended agreement no longer supplies effect; outstanding amounts and history handled. |
| G20 | Aquatic/land shared site | Layered jurisdiction and actual route access; no land-only or species-ownership inference. |
| G21 | Unrest and institutional recovery | Report actual modeled pressures, change, distribution and uncertainty; no universal outcome. |
| G22 | Deep-time and save/resume | Declared approximation, no invented intervening events; deterministic committed checkpoint continuation. |
| G23 | Long horizon and caps | Active obligations retained correctly, bounded archive and explicit missing evidence; profile measured cost. |
| G24 | Independent playtest and negative controls | Player distinguishes institution from people, label from mechanism, treaty from performance; verifier detects injected duplicate/invalid references. |

## 13. Director decisions, risks and non-goals

Recommend retaining the existing governance mechanisms and first making their consequences legible. Prioritize the pure adapter and identity audit, then one limited cooperative service agreement only if the economic accounts are adequate and a new implementation is authorized. That experiment is chosen because it offers a nonmilitary test of political interdependence using existing works and resource concepts. Other candidate institutions remain speculative. Do not treat the presence of an existing government label as authorization for a comprehensive political simulator.

Decisions still required: the scope of polity versus community norms; participation and authority units for new institutions; which existing cases justify specific legacy bug corrections; whether the cooperative agreement is a useful bounded experiment; what numerical and historical criteria will qualify it; when jurisdiction can overlap; and how historical retirement should interact with bounded storage. Resolve these through existing roadmap gates, not through unilateral changes to earlier design documents.

Risks include culturally biased labels, accidental real-world ideological ranking, representing all citizens through leaders, double-counting people or obligations, dense relation growth, time-step-dependent transitions, unsupported historical claims and expensive new individual simulation. Mitigations are operational definitions, explicit authority and scope, matched controls, bounded relations, measured resource accounting, provenance, independent audits and player testing. Avoid reductive links between species anatomy and political values; fictional differences should arise through mechanisms and history, not biological stereotypes.

Non-goals: a prescribed government progression; compulsory war; automatic unification; exhaustive election systems; a second history database; full individual political simulation; a real-world political prediction tool; a separate economy; invented institutional records; new player powers or first-release blockers. No production integration, canonical merge, simulation or save-format change is approved by publication.

**Publication note:** independent proposal only. The reviewed source is pinned to canonical main as listed above; companion specifications provide design constraints, not proof that expansion mechanisms exist. No browser, model experiment, benchmark or test was executed in preparing this document. All source-derived review priorities and proposed scenarios require later independent verification.
