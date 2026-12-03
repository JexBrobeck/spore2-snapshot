# POWERS-REVIEW-001 — Intervention system originality review

**Date:** 2026-12-03 | **Auditor:** GPT-6.2 | **Authority:** DIR-D74 / OR-06  
**Canonical pin:** `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`  
**Disposition:** research complete for the inspected scope; redesign recommended; not implementation authorization or legal clearance.

## 1. Evidence and method

Read-only inspection of `powers.js` (branch table, purchase, income, placement, player-facing labels), `sim.js` (artifact descriptors, meteor shielding, gift and artifact functions), and previously inspected `frame.js`, `index.html`, and `input.js`. No shared-host use, execution, source modifications, reference changes or access to Planetary Life's private code. Public evidence is version-specific and not a complete catalog. No equality of prices, numerical effects, visuals or underlying implementation is inferred from comparable mechanics.

Canonical source: [powers.js](https://github.com/JexBrobeck/spore2-snapshot/blob/5011a3c/powers.js), [sim.js](https://github.com/JexBrobeck/spore2-snapshot/blob/5011a3c/sim.js), [frame.js](https://github.com/JexBrobeck/spore2-snapshot/blob/5011a3c/frame.js).

Public sources:
- **PL1, primary:** Sotenbox, Introducing Artifacts, December 8, 2023, [Steam announcement](https://store.steampowered.com/news/posts/?enddate=1702083774&feed=steam_community_announcements). Energy gathering, regional temperature, reproduction and mutation modifiers; also core heat, cloud and surface albedo, wind.
- **PL2, primary:** Sotenbox, v0.5.7 release notes, March 2025, [Steam announcement](https://store.steampowered.com/news/posts/?enddate=1742918755&feed=steam_community_announcements). Adds downward reproduction and mutation adjustments and regional humidity adjustment.
- **PL3, primary:** Sotenbox, April 8, 2025, [developer reply](https://steamcommunity.com/app/2471970/discussions/0/603026896468379870/). More artifact slots can be unlocked; exact counts and prices not established by the reply.
- **PL4, primary:** August 15, 2025, v0.7.4 [release notes](https://store.steampowered.com/news/posts/?enddate=1755293665&feed=steam_community_announcements). Adjustable artifact area and atmospheric composition among other features.
- **PL5, primary:** [Steam product page](https://store.steampowered.com/app/2471970/Planetary_Life/) and [developer release notes v0.7.8.5](https://steamcommunity.com/app/2471970/allnews/) (July 2026). Terrain editing and dust removal; meteor and earthquake events; ecosystem design.
- **PL6, secondary, provisional:** [community guide](https://steamcommunity.com/sharedfiles/filedetails/?id=3595872083), explicitly amateur and version v0.7.7.4; reports Meteor Shield affecting even deliberate impacts. Steam page also displays a removal/visibility notice, so independent confirmation is needed before treating this as current official behavior.
- **PL7, secondary:** [Automaton, August 19, 2025](https://automaton-media.com/articles/newsjp/planetary-life-20250819-354004/), reports cosmic energy as the intervention resource.

## 2. Complete inventory of the 23 unlock nodes

Costs are our unlock costs, not Planetary Life's. Public comparison codes: D = developer-confirmed analogous feature (not identical implementation); S = secondary report; G = generic overlap; U = no specific counterpart established by inspected sources. H/M/L are redesign priorities, not legal determinations.

| Our node / branch | Unlock energy | Our function | Public comparison | Priority / proposal |
|---|---:|---|---|---|
| raise / Land | 100 | Raise terrain | D PL5, terrain modification | L: retain geologic editing, independent brush/icon |
| lower / Land | 100 | Lower terrain | D PL5 | L: retain |
| moveland / Land | 250 | Lift and deposit terrain | G/U: exact two-step tool not established | M: use cut/fill or watershed workflow |
| quake / Land | 300 | Ground disturbance and plant loss | G PL5 disaster events; player tool not established | L: natural hazards framing |
| mood / Peoples | 300 | Peace stone and War drum bias social outcomes | U | M: replace paired magical prop presentation; retain agency |
| gift / Peoples | 300 | Natural resource/harvest gifts | U | L: retain causal events |
| impact / Sky | 200 | Comet/meteor impact | G PL5; deliberate impact reported PL6 | L: retain orbital event tools |
| dust / Sky | 150 | Clear impact dust | D PL5 | M: atmospheric recovery intervention |
| shield / Sky | 1000 | Suppress naturally scheduled impacts | S PL6: same displayed name, broader reported effect | H: independent planetary defense concept |
| water / Water and air | 150 | Raise/lower sea level | G PL5 | L: retain hydrology |
| heat / Water and air | 200 | Local warming/cooling devices | D PL1 | H: thermal intervention, causal forecast |
| gas / Water and air | 300 | Atmospheric gas source/sink | G PL4 confirms atmospheric composition, not these devices | M: atmospheric source/sink design |
| sow / Life | 100 | Disperse seeds of living lineages | G PL5 life creation; exact tool unverified | L: restoration intervention |
| moveplants / Life | 200 | Relocate living plants | U | M: independently designed translocation |
| design / Life | 300 | Design/release organisms; 50 per placement | G PL2/PL5 evolution uses energy; exact pricing unknown | M: integrate DESIGNER-002; distinguish design energy from action budget |
| rep / Life | 300 | Local increase/decrease reproduction | D PL1/PL2 | H: demographic management workflow |
| mut / Life | 300 | Local increase/decrease mutation | D PL1/PL2 | H: evolutionary pressure workflow |
| kill / Life | 1000 | Extirpate selected lineage and descendants | U | L: retain guarded destructive operation |
| omen / Minds | 150 | Indirect sign remembered by a people; 40 per use | U | L: retain causal social agency |
| dream / Minds | 250 | Influence leader motive; 60 per use | U | L: retain causal social agency |
| collect / Energy | 200 | Place income-generating artifact | D PL1; energy economy PL7 | H: replace artifact self-financing presentation/economy proposal |
| slots1 / Energy | 300 | 4 -> 8 artifact slots | D PL3 supports unlockable slots, exact numbers unknown | H: redesign capacity expression |
| slots2 / Energy | 600 | 8 -> 12 artifact slots | D PL3 | H: same |

## 3. All 14 placeable artifact IDs and effects

Source `sim.js:153–168`, `sim.js:4778–4835`, `powers.js:50–58,109`; constants are canonical values, not design proposals.

| Stable ID | Current name | Current effect | Comparison / recommendation |
|---|---|---|---|
| heat | Heater | +12°C at centre per object | D PL1; thermal intervention |
| cool | Cooler | −12°C at centre per object | D PL1; same |
| co2up | CO2 vent | CO2 ×1.04 + 2 per annual application, max 500000 | Exact analog unverified; atmosphere source |
| co2dn | CO2 scrubber | CO2 ×0.96, min 1 | Exact analog unverified; atmosphere sink |
| o2up | Oxygen vent | +0.2 percentage points, max 40 | Exact analog unverified; oxygen source |
| o2dn | Oxygen scrubber | −0.2 percentage points, min 0 | Exact analog unverified; oxygen sink |
| mutup | Mutation booster | ×5 centre | D PL1; evolutionary pressure |
| mutdn | Mutation damper | ×0.1 centre | D PL2; evolutionary pressure |
| repup | Growth booster | ×2.5 centre | D PL1; demographic pressure |
| repdn | Growth damper | ×0.2 centre | D PL2; demographic pressure |
| shield | Meteor shield | Stops naturally scheduled deep-time meteors | S PL6; exact name match warrants priority review; scope differs |
| energy | Energy collector | +0.15 energy/step on claimed worlds = 7.2/model year | D PL1; reconsider reward loop |
| peace | Peace stone | Bias toward trade/alliance | U; differentiate from paired magical props |
| war | War drum | Bias toward raids/war leaders | U; differentiate while retaining agency |

Heat and local biological modifiers use a Gaussian weighting `exp(-(di²+dj²)/14)` over offsets −9..9 in each axis, wrapped horizontally. Heat adds; biological factors multiply. These implementation details are established only for our game. Starting bank 300, base income 0.1/step = 4.8/year at 48 steps/year; claim 1500; creative mode bypasses costs and permits 12 slots. Normal capacity 4/8/12. Artifacts occupy slots, not additional per-placement energy after unlock. The sources do not establish Planetary Life's comparable numbers, formulae, stacking implementation, exact UI arrangement or assets.

## 4. Design disposition

The highest cumulative resemblance is the combination of placeable energy generation, unlockable capacity, paired climate and biological rate modifiers, and the artifact vocabulary. The same-name shield report is a verification lead, not a proven legal conflict. General environmental editing, natural disasters and life design are not independently sufficient to infer copying. Do not delete credits or provenance. No source-code copying conclusion is possible from this public-material comparison.

Recommended independent concept (working label, not approved): **World interventions**. Organize by the causal question the player wants to address: geological change, atmospheric balance, ecological recovery, evolutionary pressure, social influence, planetary defense. Provide a map overlay, predicted effect, uncertainty, scope, actual recorded consequences and removal/reversal where supported. Integrate with Why? and history without claiming prediction of autonomous choices. Keep observation read-only. Treat current persisted artifact IDs and unlock IDs as stable implementation keys. Use original iconography, copy, layout, visuals and selection flows; document independent rationale. Renaming alone is insufficient.

Separate implementation candidates:
1. **Presentation first:** independent UX, labels, icons, explanatory copy, effect overlays using existing rules; preserve saves, costs, effects, slot count, RNG and all protected invariants.
2. **Economy and mechanics proposal later:** examine fixed capacity versus upkeep or active intervention budget, reward for discovery rather than passive collection, event-based interventions versus placeable global shield. No changes approved here. Quantitative changes require director authorization, paired experiment, reference policy and compatible save handling. Avoid forcing goals or monetizing observation.
3. **Counsel checkpoint:** compare current licensed/public screenshots and footage independently, complete third-party notices, verify any proposed public names and evaluate overall expressive resemblance. Preserve dated source evidence. This review is not a legal opinion.

## 5. Acceptance for future design candidate

- All 23 unlock nodes and 14 artifact IDs mapped or explicitly retired by approved decision; old saves preserve unlocked state and placed effects, including historical `aid` -> `gift` migration.
- Every existing numerical cost/effect and capacity stays unchanged in presentation-only candidate. Compare canonical hashes and save round-trip on identical commands; only intended display differences permitted.
- Observation and previews do not mutate simulation or consume RNG; event/ledger identity and raw causal records unchanged.
- Independent artwork, naming and arrangement documented; no imported screenshots/assets or copied descriptions used as implementation material.
- Verify normal/unlimited behavior, unlock dependencies, affordability, stacking, removal, world ownership, effects across world load, mobile/desktop, and accessibility. Changes to mechanics are separate and require REF-POLICY-001.
- No new host window, no interruption to FRONTDOOR qualification, no merge authorized.

## 6. Disposition and limits

Complete comparison of our two enumerated tables, not a complete inventory of the competitor's current product or our asset provenance. Exact competitor prices, slot limits, numerical modifiers, UI/icon similarity and gas/social equivalents remain unknown. The audit relies on public announcements and one explicitly provisional community report; no live competitor playtest or visual capture comparison. Priority ratings and intervention concept are auditor recommendations for Director decision. No repository writes performed; report is supplied for relay and archival.
