# ECONOMY-001 — The Circulation of Civilization

**Project:** Spore 2: Planet Lab | **Author role:** independent design and audit | **Status:** proposed design, not implemented or authorized

**Reference:** canonical source `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Companion documents: CIV-001, CULTURE-001, TECHNOLOGY-001, ECOLOGY-001, GEO-001, LIFE-001, AGENCY-001, COSMOS-001/002, DISCOVERY-001, CHRONICLE-001, EMERGENCE-001, RELEASE-001, ROADMAP-001. This specification elaborates the existing R5.03 economic and demographic accounting work package. It does not create a rival economic subsystem or authorize development, change release scope, or redirect the active VISUAL-005, M6-EDGE-01 and PERF-003 assignments.

## 1. Product promise

Every settlement has a reason to exist, but no settlement has a guaranteed future. A small settlement beside a mineral deposit may become a manufacturing center. A port may prosper because its boats can reach otherwise isolated regions. A once successful town may lose its trading partners, exhaust accessible deposits, struggle with a changing climate or become unable to maintain its infrastructure. Its inhabitants may adapt, leave or remain. The simulation determines outcomes; the player investigates the evidence.

The economy is a relationship between inhabitants, their environment, their knowledge and their institutions. It is not a score attached to a civilization tier. A subsistence community can be secure without money, an industrial community can be resource-constrained despite wealth, and two communities can be mutually dependent despite very different technologies. Do not interpret different habitat, anatomy, social organization or preferred exchanges as a predetermined economic rank.

The player may observe the origin of a good, trace its exchange, compare access to necessities, discover why a route matters, or study how earlier decisions affected a settlement. Creator actions remain explicit existing interventions; no new economic intervention is authorized here. An eventual inhabitant may participate in work or trade only under AGENCY-001 and LIFE-001 causal identity contracts. Observation is not a means of generating economic benefit. The first release should reveal existing economic information honestly, not require a new market simulation.

## 2. Canonical source inventory and audit limits

Line references are to the pinned SHA. The following is source inspection, not an executed economic campaign, benchmark or validation of historical calibration. Five available modules were reviewed: `society.js`, `wealth.js`, `works.js`, `boats.js`, `buildings.js`. The attempted `roads.js` path returned 404; route capacity was instead examined in society, works and boats. A complete route-generation audit in `sim.js` remains a proposed task.

| Source | Existing behavior | Boundary / limitation |
| --- | --- | --- |
| `society.js:27–60` | Goods have names, decay parameters and money suitability; twelve goods appear in TRADE; food categories exist separately. Ore production has normalized stock rates and a residual deep-work fraction. | Not a physical mass inventory. Currency suitability is model-authored, not itself emergent. Deep availability does not constitute a finite geological reserve. |
| `society.js:619–686` | Target stocks depend on skills and settlement characteristics. Payment selection uses buyer surplus, seller acceptance and commodity suitability; acceptance changes when a payment good is selected. | Payment selection does not receive the proposed purchase amount or calculate affordability at the later price. |
| `society.js:881–986` | Production accumulates across settlement-owned cells; a per-cell dug fraction increases with extraction. Timber responds to tall plant cover; hunting can reduce animal cover. Fish depends on coast/shallow water and plankton. | Shared cell depletion is not a commodity-specific reserve ledger. Model cover, output rates and actual masses are different quantities. Do not infer a harvest of individual creatures. |
| `society.js:993–1116` | Normalized harvest, stores, shortage and famine; goods accumulate via decayed previous stock plus production. Production responds to prior prices. | Ordinary and long-step formulas differ. Famine is not solely a physical stock measurement; wealth and institutions affect outcomes. |
| `society.js:1120–1232` | Route-based trade, recorded directional flows, commodity payment, acceptance thresholds and money adoption. Within-group exchange may occur on trust. | Flow map is a WeakMap, not a saved shipment ledger. Goods and payment legs require an accounting audit. Route traversal is sequential; no persistent in-transit cargo is established here. |
| `society.js:64–215` | Material and skill conditions for equipment, recipes, stock consumption and replacement. Material availability changes the attainable quality/coverage of equipment. | Existing gear pathway is a useful bounded production example, not a general industrial system. |
| `wealth.js:68–97,186–300` | Up to forty family-line aggregates; household income, interest, sharing, tribute, redistributive tax, distress sales and consumption. | Wealth is an abstract balance per household in a line, not necessarily a physical asset list or the same unit as goods. A line is not one person. Long spans use at most twelve modeled years, sometimes skipping a deep-time step. |
| `works.js:147–189,206–247` | Treasury funds upkeep, relief, wages, and a bounded number of projects. Unpaid infrastructure can decay. | Some relief and public works use abstract fiscal quantities; a material budget cannot be inferred from cost alone. |
| `boats.js:35–77,132–203,289–344` | Design limits, seaworthiness, reachability across water, colonization, fishing effects. | Route possibility is not evidence of an individually tracked vessel or delivered cargo. |
| `buildings.js:470–539,706–904` | Architecture responds to materials, climate, wealth and population; houses have occupancy and condition; reuse and ruins. | Building records and settlement economy must be reconciled before assigning individual workplaces or economic output. |

### Source-derived review priorities

These are concrete questions or candidate defects for R5.03, not newly authorized bug fixes. Preserve the baseline and determine observed effects in isolated fixtures before changing any policy.

1. **ECO-ACC-01, payment conservation:** `pay` chooses a commodity with surplus above 0.05 but does not receive the price or amount. The later payment subtracts `price` with `Math.max(0, balance-price)` and credits the full `price` to the seller. If price exceeds available buyer stock, the amount credited can exceed the amount debited. Construct an insufficient-stock case with differing prices; measure both legs and acceptance changes. A clipped debit is not a valid transfer. This is a conditional source-level accounting defect, not a measured prevalence claim.
2. **ECO-ACC-02, mixed food units:** food stores and famine factors use normalized years of food. Relief is added as a route-dependent ratio before actual food transfers; an explicit transfer then uses a population ratio capped at two and a destination storage cap. Quantify virtual relief versus debited stored food, and document how much represents support, purchase, storage losses or a different abstraction. Do not sum food-years across unequal populations as if they were tonnes. Cross-group food exchange calls `pay` but the shown food branch does not execute the later commodity payment debit/credit; test whether that is intended eligibility-only behavior or missing settlement of payment.
3. **ECO-ACC-03, stock sinks:** the goods recurrence uses `Math.max(0.02, GOODS[g].decay)` even for zero-decay gold. This may be an intentional aggregate turnover sink, but the player must not be told the metal physically perished. Identify the modeled meaning and distinguish unobserved outflow from decay. Production, consumption, loss and stock changes must be separately attributable in any future conservation contract.
4. **ECO-ACC-04, route asymmetry:** `capT` uses the first endpoint's wheel/current skills and several first-endpoint modifiers while applying the resulting capacity in both directions. Check endpoint-order sensitivity, travel direction and route ownership. A directional difference may be intended; changing route enumeration must not silently change a physically equivalent exchange without a documented priority rule.
5. **ECO-ACC-05, fiscal and household units:** upkeep without a realm sums positive `h.w` values rather than weighting by household count and subtracts proportional per-line wealth. Elsewhere wages are divided by total household count and tribute is weighted. Inspect whether the no-realm path spends the intended amount under unequal line sizes. Keep income, credit, wealth, public treasury and goods dimensionally separate.
6. **ECO-ACC-06, time and memory:** long-step food, production and household rules are not a sequence of ordinary annual trades; trade flow cache is unsaved. Test save/load immediately around economic phase boundaries, changes of pace and absence of transient data. Do not claim historical route transactions can be reconstructed from today's routes.

## 3. Economic ownership, units and resolution

CIV-001 owns settlement/cohort and polity identities. COSMOS owns universe/world identity and committed time. ECOLOGY/GEO own source environment and biological stocks. TECHNOLOGY owns process feasibility, knowledge, designs and service capability. ECONOMY is the proposed elaboration of CIV-2 accounting, not an additional authority over any of those domains. DISCOVERY and CHRONICLE consume read-only observations or retained event references. Do not create a separate player-economic database of facts that contradicts the world.

Adopt a quantity registry only after the baseline audit: each quantity has a semantic name, owner, dimension or declared normalized unit, reference interval, nonnegative domain where appropriate, precision, and allowed conversions. Distinguish stocks (as of a committed instant), rates (per declared time), flows (over a known interval), capacities (upper bound per time), ratios (relative to reference population or demand), monetary claims, and estimated welfare. A number without a valid conversion is displayed in its native unit or described qualitatively.

A food-year is not a universal physical good. If a future approved contract defines one food-year as the amount consumed by a reference population over one year, store the reference consumption and population at measurement. A transfer between unequal populations converts through a common dimension with explicit spoilage, delivery and rounding. Do not retrofit a conversion to legacy data lacking those quantities. Currency value is not energy, material mass or food; payments transfer claims, not create food. A household's balance may represent a composite of land and other wealth, which is not a cash wallet.

Keep ordinary simulation aggregate: settlement stocks and cohort needs, bounded route flows, representative facilities. A rendered market stall or caravan is a depiction of the aggregate, not a new stock or transaction. Population counts cannot be derived from decorative houses; their reconciliation belongs to CIV/LIFE. Mixed land/sea communities must not double-claim the same accessible resource. Shared extraction rights, overlapping habitats and visiting traders need explicit owners or allocated shares before causal resource use.

## 4. Bounded production and resource stewardship

Use a small process graph before adding many commodities. A process has input quantities, optional renewable energy/service input, labor time, location, capability prerequisites, installed equipment, batch interval, output quantities, waste/loss destinations, owner and approved capacity. A knowledge record is not installed capacity. TECH-001 owns the capability model; this document owns the proposed accounting interface to it.

Resources may be renewable stocks, finite accessible reserves, external flows or abstract capacities. A mineral's presence on a map does not guarantee that its deposit can be reached, worked profitably or processed. Extraction reduces the appropriate reserve only when this is a tracked finite stock; a persistent background source must be declared explicitly rather than called inexhaustible stored ore. Timber harvest should connect to ecological growth or a documented aggregate approximation. Production cannot consume biological cover as mass without a defined conversion. Introduce no universal depletion rate or economic growth target here.

Allocate one scarce input at a time using a deterministic, documented rule. Potential demand may exceed capacity; unmet demand remains unmet. Equipment breaks, maintenance competes with other spending, and production can substitute an available input when the capability permits. Preserve material cost and service quality differences. An alternative input cannot appear merely because the former supply is unavailable.

For a simple single-quantity account, closing = opening + credited production + arrivals - consumed inputs - departures - losses ± recorded corrections. Transfers cancel when both ends and in-transit storage are included. For multi-good transformations, check an approved conserved dimension or separately balance each input/output recipe with its declared sources/sinks. Do not add quantities with incompatible units or insist that a count of products equals a count of raw inputs. Monetary creation, destruction, credit issue, write-off and taxes have a separate claim accounting contract; they are not unexplained mass creation.

## 5. Exchange, transport and settlement specialization

Exchange can be voluntary gifts, redistribution, obligations, barter, commodity payments or money-mediated transactions. Do not require every species to invent markets or money. Preserve the current commodity-acceptance mechanism as a starting point and investigate whether exchanges remain consistent under scarce stocks. Price signals are not perfect measures of need: lack of purchasing power may suppress effective demand even in a hungry town.

A proposed aggregate transaction record contains unique transaction ID, owner or parties, good and quantity, unit, route, time interval, agreed payment or gift type, committed state, source and destination accounts and loss. Reserve available goods and payment together before committing either leg. If capacity or stock is insufficient, reduce the trade according to declared rules or refuse; do not silently credit full value while clipping a debit. Unpaid delivery is explicit credit or gift, not an accidental source of goods. Settlement must occur once. Record failed attempts selectively without filling the save with every minor rejection.

Illustrative conservation fixture (arbitrary stock units, not a simulation result): town A has 12 timber and 2 salt; town B has 3 timber and 7 salt. A ships 4 timber for 2 salt, with 1 timber lost in transit. After departure A timber is 8 and in-transit timber is 4. On arrival B timber becomes 6, A salt becomes 4 and B salt becomes 5, in-transit timber returns to zero, loss account becomes 1. Total tracked timber is 14 plus 1 recorded loss, matching the initial 15; salt remains 9. During transit, payment may be reserved rather than settled, according to the chosen protocol. A cancellation releases unconsumed reservations; it cannot reverse a physical loss by simply restoring stock. These values illustrate semantics only.

A route has endpoints, access rules, permitted conveyances, direction, capacity, duration or aggregate interval, relevant geography and interruption conditions. In ordinary annual aggregate trade, instantaneous paired transfer can remain valid if labeled as an interval summary; do not also create a causal caravan. For future delayed logistics, cargo lives in an in-transit account until delivered, returned, seized or lost. The renderer may show traffic derived from actual flow and explicit illustrative density, not exact cargo movements unless those are recorded. Boats, roads and terrain are shared capabilities under existing owners; a road level is a transport proxy, not a mapped physical road without a geographic contract.

Specialization should emerge from comparative feasible output, opportunity cost, local resources, skill, available workers, trade accessibility and demand. Let settlements diversify, trade, remain self-sufficient or decline. No mandatory progression from village to industrial city. Report concentration (share of measured output or imports) with denominators and time window; no invented prosperity index. A specialized workshop might lose access to fuel while neighbors retain equipment. A port might become important through connections rather than a larger population. A network chokepoint is a relationship, not a scripted event trigger.

## 6. Households, institutions and human-equivalent welfare

Use the current family-line aggregates as the initial resolution. Keep population, households, wealth per household, total wealth, debt, income and consumption distinct. When a line splits or merges, reconcile its weighted totals and document any modeled inheritance or losses. Death and migration cannot create or erase a wealth balance without an explicit disposition. Household members need not resemble human families in future alien cultures; CIV/CULTURE own alternative demographic arrangements. Do not infer an individual's wealth or exact work history from aggregate family-line measurements.

Separate physical availability from distribution. A settlement can possess sufficient food in total while vulnerable groups cannot access it. Record actual modeled hunger/shortage and relevant access mechanisms; do not diagnose suffering from a wealth inequality score alone. Useful welfare views include food adequacy, access to essential services, exposure to instability, distribution of resources and recovery. Display coverage and units, not a composite moral rating. No poverty or wealth threshold should imply intelligence, cultural worth or moral superiority.

Institutions may allocate goods communally, collect tribute, fund storage, redistribute income, offer loans or trade with neighbors. Existing treasury expenditures and upkeep are important feedback loops. Separate fiscal reservation, actual material use and labor/service availability before awarding physical effects to new facilities. Maintenance consumes a budget and can fail; new construction should compete with it rather than receive a free repair. If a realm splits, treasury and obligations need an explicit allocation rule. Changes in rulers do not reset settlement inventory or automatically remove debt. No new universal tax or class ladder.

## 7. Disruption, adaptation and interdependent civilizations

Use geography and real supported mechanisms to generate disruptions: poor harvests, disease-related restrictions, resource depletion, route loss, migration or interrupted production. Model direct effects first; cascading consequences follow actual dependencies. A shortage of input may reduce production, affect exports and alter related prices or household access. Recovery might come from reserves, a new source, substitution, changes in consumption, cooperation or migration. Do not force an economic collapse after every disturbance.

Three proposed test narratives, not scripted outcomes:

- **The inland workshop:** local material extraction plus an existing feasible craft supports exports. A nearby settlement imports its goods. A decline in accessible supply may reduce output or encourage substitution. Trace actual stock and production changes; a story of collapse requires evidence beyond a lower simulated price.
- **The coastal network:** communities across water may exchange complementary goods only when reachability and mutual acceptance permit. Restrict one crossing in a cloned test fixture and observe alternate routes, stocks and isolation. Preserve the no-disruption control and failed adaptation cases. No automatic contact just because two species occupy the same planet.
- **The communal reserve:** a drought reduces food availability in two comparable settlements with different recorded sharing or storage institutions. Observe physical shortfall and access separately. Compare recovery across many seeds; do not equate a single outcome with universal economic superiority.

Later cross-habitat contact under R5.04/R5.07 can support different environmental services, technologies and forms of exchange. A sea-dwelling society may know a resource environment inaccessible to a land society. Shared economic arrangements may help or exploit participants; distribution and actual commitments matter. Do not assume a culturally distinct lineage is automatically a unified trading polity. Identity and consent/authority rules belong to CIV and CULTURE. Interplanetary logistics R6.02 extends the same reservation and delivery contracts to missions, with finite duration, failure and world identities. No interplanetary instantaneous market is assumed.

## 8. Player experience — the economic atlas

Integrate into the existing settlement inspector, market and Discovery Atlas rather than a new permanent dashboard. The first release may expose existing documented summaries (subject to release approval); richer accounting and historical trade research is expansion work.

| View | Display | Honesty requirement |
| --- | --- | --- |
| Settlement overview | Population/household estimate, stored food, goods, visible institutions, supported production and currency | State units; distinguish an estimated capability from recorded inventory. |
| Map layer | Existing routes and last observed direction/volume | No implied current shipment; note snapshot interval and unavailable cache after reload. |
| Good detail | Stock, known sources, recorded inflow and shortages | Do not infer all outflows from ending stock. Unknown source is unknown. |
| Household summary | Distribution, debt, hunger and access where recorded | No individual biography from an aggregate. |
| Treasury and works | Revenue/spending, maintenance, condition and documented costs | No direct physical construction proof from monetary cost. |
| Historical comparison | Bookmarked economic observations and retained causes | No invented prior prices, routes or transaction history. |

Conceptual desktop arrangement:

```text
Aster / Velora / Northern coast                       Year 410  Paused
+------------------------------------------+------------------------+
|                                          | River-mouth settlement |
|       Geography and actual routes        | Food stores [unit]      |
|       source / destination selection     | Goods [recorded]       |
|                                          | Local / imported       |
|       selected link highlighted          | Trade / Works / Homes  |
|                                          | Last observed interval |
+------------------------------------------+------------------------+
| Observe | Map layers | Journal | existing intervention controls   |
+-------------------------------------------------------------------+
```

Mobile: retain geography and clock above a dismissible contextual sheet; show a short summary first, then expand a good or route. Follow existing UX-001 keyboard, touch, focus and explicit intervention boundaries. Use actual quantities rather than a decorative economy animation. If a route has no current flow record, distinguish 'route exists' from 'no flow observed' and 'flow record unavailable'. Save a bookmark referencing world/timeline, settlement ID, time and selected good; don't save a fabricated complete market. Use CHRONICLE and DISCOVERY evidence categories (recorded, derived, reconstructed, hypothesis, unknown) and distinguish model truth from a society's information. The player may know a route is blocked before a distant civilization does only if that is an approved observer lens; no free knowledge transfer.

## 9. Time, persistence, performance and authority

Run causal changes at committed model boundaries using existing scheduler semantics. Identify which economy operations are in sliced yearly phases, and preserve phase progress and transaction identity across save/resume. Read-only inspection must not change stocks, acceptance, random streams, trade priority, time or resource demand. An inspector opening cannot initialize missing causal state; return unknown for legacy fields instead. Keep diagnostic instrumentation out of authoritative decisions.

Ordinary time and deep-time approximations need separate capability declarations. Exact replay applies within a specified model policy and supported schedule; do not claim a long-step approximation is equivalent to every annual event. A future coarse policy may aggregate exchange and record uncertainty, but must not skip committed reservations, delivery or obligations unnoticed. Any policy/schema change requires separate approval, migrations, baseline comparisons and no silent reference-hash recut.

Bound state by existing settlement, goods and route caps or separately approved limits. Use sparse nonzero flows, aggregate interval summaries, bounded event histories and paging; no permanent transaction per person per tick. Preserve significant accounting and identity state; compact historical detail explicitly with coverage metadata. Profile worst-case connected worlds and multiple retained observations. Avoid an O(settlements² × goods × time steps) global scan where existing route adjacency suffices. Do not introduce a background offline economy or unapproved wall-clock progression. Reuse existing exact scheduler and native qualification conventions. Rendering and UI refresh cadence never become economic tick cadence.

## 10. Development checkpoints and roadmap mapping

All checkpoints below are proposed sub-deliverables under existing roadmap ownership; no new implementation authorization. First-release work is limited to the approved interface and recorded history scope, while causal accounting belongs to expansion research after prerequisites. A failing conservation experiment blocks expansion of the affected mechanism, not unrelated engineering work.

| Checkpoint | Existing package | Deliverable and exit evidence |
| --- | --- | --- |
| ECONOMY-0 | R5.01, R5.03 (audit preparation), R1.08 where relevant | Unit/source inventory, source findings reproduced or withdrawn, identity and time contracts; no new schema. |
| ECONOMY-1 | R5.02; read-only subset R1.10 | Settlement/route inspector using existing records, coverage and units, no state or RNG drift. |
| ECONOMY-2 | R5.03 | Controlled resource, exchange, household and treasury experiments; explicit opening/closing accounts and negative controls. |
| ECONOMY-3 | R5.03, R5.05 | Separately authorized bounded stock/transfer or production policy, conservation, replay and migration review. |
| ECONOMY-4 | R5.04, R5.07 | Multi-community exchange, direction and disruption; actual access and specialization without double claiming. |
| ECONOMY-5 | R5.06, R5.08 | Visible recorded economic sites, maintenance and household summaries; no decorative causal output. |
| ECONOMY-6 | R6.02 | Reuse approved transfer accounting for autonomous missions and interworld delivery; no new scheduler. |
| ECONOMY-7 | R5.09, R6.05 as applicable | Independent multi-fixture, save, model, page, native performance and exploratory player review. |

ECONOMY-0/2 should precede any new causal rule. The sequence is not a claim that the game is ready for R5 or that later work must be completed before the first release. Do not divert Freebuff from current interface and seam repair or Codex from current native investigations. A separate Director-approved assignment and independently reviewed acceptance contract are required to move from design to engineering.

## 11. Proposed verification matrix — none executed

Use frozen source identity, exact fixture and seed, policy, units, time window, expected invariants and predeclared tolerances. Separate source proof, observed behavior, controlled comparisons and robust player-visible outcomes (EMERGENCE-001). Numerical targets are not ratified by this document. Preserve failures and independent reproduction artifacts. Include negative controls through the same verifier, not a parallel formula that cannot fail the live check.

| ID | Scenario | Required invariant / observation |
| --- | --- | --- |
| ECN01 | Legacy save with absent economic fields | Read-only inspector says unavailable; no initialization or fabricated zero. |
| ECN02 | Paused inspector/map/market | Authoritative fingerprint and random state unchanged across navigation. |
| ECN03 | Commodity exchange with sufficient payment | Both legs balance with declared units; no negative stock. |
| ECN04 | Buyer stock below calculated price | Reject, resize or explicit credit; no clipped debit/full credit. Reproduce ECO-ACC-01. |
| ECN05 | Gift versus paid exchange | Correct classification, paired material movement, no accidental currency issuance. |
| ECN06 | Food stores with unequal populations | Preserve declared conversion and losses; relief proxy not counted as physical delivery. |
| ECN07 | Cross-group food purchase | Verify payment commitment or identify documented non-purchase abstraction. |
| ECN08 | No-decay commodity held across time | Explicit turnover/sink vs physical decay; no unexplained residual under approved policy. |
| ECN09 | Accessible deposit worked and exhausted | Declared reserve/output relationship; residual source explicitly separate. |
| ECN10 | Renewable source harvested | Reconcile declared ecological conversion, extraction and regeneration. |
| ECN11 | Knowledge without equipment/input | No unsupported deployment; compare legacy direct effects separately. |
| ECN12 | Competing processes use same material | No double reservation or consumption; deterministic priority. |
| ECN13 | Missing payment/stock/route data | Unknown or ineligible; no silent free transaction. |
| ECN14 | Reordered equivalent route endpoints | Document intended asymmetry; detect accidental enumeration dependence. |
| ECN15 | Route interrupted during transfer | Account for goods at origin, in transit, destination or loss exactly once. |
| ECN16 | Duplicate delivery ID / resume mid-commit | No duplicate debit, payment or arrival. |
| ECN17 | Wealth line split/merge with unequal sizes | Weighted balance and household/population reconciliation. |
| ECN18 | Treasury upkeep without realm, unequal household lines | Reconcile weighted payment and fiscal cost; investigate ECO-ACC-05. |
| ECN19 | Famine with differing household access | Physical shortage and distributional outcomes reported separately. |
| ECN20 | Maintenance deferred | Supported infrastructure degradation; no free construction or repair. |
| ECN21 | Two independently evolved communities, blocked water contact | No exchange before feasible route and permitted contact. |
| ECN22 | Deep-time step vs ordinary comparison | Explicit approximation, residual, time and saved commitment behavior. |
| ECN23 | Save/load with missing transient flow cache | Inspector does not imply zero trade or invent historical shipment. |
| ECN24 | Bounded multi-settlement and multiworld stress/playtest | Stable identities, memory/CPU, correct save/replay, readable explanations and actual player understanding. |

For ECN04, ECN06, ECN12, ECN16 and ECN17 inject a deliberately incorrect credit, conversion, reservation, repeated completion and weight respectively in cloned records, and confirm the independent accounting verifier detects them. Avoid fixing the source during verification. Report unrun, unsupported, failed and passed separately. Keep native performance qualification distinct from correctness and qualitative enjoyment.

## 12. Decisions, risks and non-goals

Director decisions to review: which economic quantities deserve physical dimensions, whether ordinary transfers need delayed cargo at all, acceptable detail of household distribution, treatment of abstract virtual relief and deep resource sources, and the first narrowly scoped alternative production capability. The suggested first investigation is ECN04, because an explicit debit/credit mismatch is easy to isolate and could undermine later exchange systems. It is a recommendation only; no priority over current engineering gates is implied.

Do not build a universal money system, a global per-person market, a mandatory research/economic progression ladder, a real-world economic forecast, a full material-chemistry simulation, individual inventories for every visual creature, an automatically generated causal history, or a new parallel civilization identity layer. Preserve existing quick-start and deep-time play until an alternative is separately qualified. Avoid economic rankings that imply some species or forms of society are intrinsically better. Model tradeoffs, not moral judgments.

Risks: resource and payment units silently conflated; an attractive trade map invents traffic; new causal stock accounting double-counts legacy aggregate multipliers; route order creates unintended advantage; a coarse update hides failures; historical records appear more complete than they are; excessive detail overwhelms the player or the browser. Each checkpoint must show that the additional resolution produces observable, useful gameplay or testable causal fidelity. If it does neither, retain the simpler accepted mechanism and label its limits.

This document is a design proposal. No repository edits, runtime economic experiments, independent reference recalibration or production acceptance were performed. The existing main identity is the source reference, not a claim that every historical branch has been reconciled. Publication must preserve the exact supplied bytes and record the design proposal in the existing index without implying authorization.
