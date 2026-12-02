# EMERGENCE-001 — Measuring a Living World

**Revision:** 1, December 1, 2026 (project local date). **Status:** research and evaluation proposal, not an implementation authorization or change to any acceptance threshold. **Author:** independent auditor/designer. **Intended path:** `AI-COLLABORATION/reference/EMERGENCE-001.md`. **Baseline inspected:** `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Companion to MASTER-001, PLAYER-001 and the Director's PLAYTEST-CHARTER. No new simulation or browser runs were performed.

## 1. Purpose

Spore 2 should produce worlds whose history feels earned: understandable enough to investigate, unpredictable enough to remain interesting, and consistent enough for the player to care about consequences. A long list of events does not demonstrate that property. A simulation can have thousands of births, deaths, inventions and battles while its state converges to essentially the same outcome, or while each event is selected without meaningful causal feedback. Conversely, a stable ecosystem with few dramatic events may be a successful world.

The proposed evaluation separates three questions: **integrity** (is the model coherent?), **emergence** (do interacting mechanisms produce contingent outcomes?), and **experience** (does the player perceive and care about the differences?). None is a proxy for the other. No single composite score will decide whether a universe is good. Do not optimize the game toward constant wars, extinctions, technological progress, or novelty for novelty's sake.

## 2. Existing foundations and their limits

Source inspection at the named baseline established the following tools and contracts, not their current passing status.

| Source | Existing capability | Limitation of what it proves |
| --- | --- | --- |
| `tests/gate_emergence.js` | Runs young/settled fixture futures with reseeded random state; samples every 25 years; records settlements, peoples, realms, lineages, culture, event kinds and causes; optional drought, replay and deep-time variants | This is already an emergence gate; do not replace it. It is not a proof of broad adaptive evolution or player enjoyment. |
| `tests/knockouts.js` | Matched fixture comparisons with subsystem switches; expected directional effects, seed-level differences and median/spread; full tier uses five seeds, with an established 4-of-5 direction criterion | Directional evidence is not effect size or a general scientific law; weak, absent or contradictory links need honest disposition. |
| `tests/README.md` | Quick/full/stress tiers, reference planet ranges, fixtures and independent expectations | Reference fixtures constrain integrity and calibration, not every plausible world. |
| `ledger.js`, `story.js`, `insight.js` | Cause records, derived history and player-facing explanations | The ledger is bounded, and a recorded explanation is evidence of a model path, not proof that the mechanism is a dominant cause. |
| `PLAYTEST-CHARTER.md`, `PLAYTEST-SCENARIOS.md` | Independent observation, structured/exploratory/stress scenarios, categories and evidence requirements | A qualitative observation is not a controlled causal experiment or automated page gate. |

The existing emergence script's reporter tests different hashes across seeds, growth and decline somewhere for settled runs, cause coverage at 95% when there are entries, replay when requested, multiple peoples or splits, matched-seed drought outcomes, and culture accumulation in 75% of deep-time runs. Normal-pace culture and certain young-world outcomes are notes, not hard gates. These are existing reported criteria; this proposal does not change them. The test's replay hash excludes ledger and stage timing. It cannot by itself establish ledger round-trip fidelity.

Potential measurement improvements, for a separately authorized diagnostic revision: the reporter reads every JSON in its results directory and groups baseline runs by fixture, without an explicit immutable campaign identity or check of equal durations. Raw filenames are derived from fixture/seed/variant, so a repeated campaign can overwrite a prior result unless archived. Distinct hashes can reflect differing random state without meaningfully different trajectories. Ledger coverage is measured over retained entries newer than the starting ID; it should not be generalized to all events if earlier entries have been evicted. These are source-level limitations, not claims that any existing published experiment is invalid. Preserve old output; add a manifest-driven companion if authorized.

## 3. The evidence ladder

Level 0: **implementation exists** — a code path is reachable; not proof that it meaningfully affects the world.

Level 1: **observed outcome** — an event or trajectory is recorded on an exact seed and commit. A single example is not a frequency estimate.

Level 2: **controlled effect** — matched starting snapshots with one intervention or subsystem change yield a difference in predeclared endpoints. Report raw paired differences, null outcomes and sign reversals.

Level 3: **robust cross-context effect** — the effect survives new futures, fixtures, relevant climates and independently specified horizons. Bound the claim to the tested model and scenarios.

Level 4: **recognizable player consequence** — independent playtesters can locate, interpret and investigate the consequence through ordinary UI. Their explanation is compared to the recorded cause and uncertainty, not scored against an invented story.

Levels describe evidence, not a linear prerequisite for every feature. Useful anecdotal discoveries may motivate experiments. Technical correctness requires its own gates. No narrative or LLM-generated prose can raise the level of evidence by itself.

## 4. Measurement domains

### E1 — Ecology

Measure time-series abundance/cover with units preserved, habitat distribution, plant/fungal/animal diversity, food and resource pressure, persistence, colonization and extinction. Distinguish population counts from fractional cover. Compare like with like; area-weight geographic cells where a physical-area estimate is intended. Use relative abundance or effective diversity within a compatible quantity, never sum cover and individuals. Define support conditions and saturation/cap displacement explicitly. A high species count can simply mean lineages churn at a cap. Report turnover, lineage lifetime, spatial overlap and persistent ecological roles separately. A barren world is legitimate when conditions do not support life.

### E2 — Evolution

Track inherited trait distributions, lineage parentage, functional traits and their actual costs/benefits. Distinguish selection from random drift, forced interventions and administrative splitting. Evaluate a mutation or policy in held-out environmental samples rather than the same short objective used to select it. Measure changes in survival/reproduction or other model-defined fitness alongside trait trajectories. Do not call a larger brain adaptation solely because its neural network has more parameters. If learning and evolution draw from overlapping state, document that dependency. Report absence of adaptation when the evidence does not support it.

### E3 — Civilization and knowledge

Measure settlement founding, persistence, abandonment and recovery, food and goods flows, skill discovery/loss/spread, institutions and political changes. Normalize event rates by exposure (years, settlements or population where appropriate) so larger worlds do not automatically appear more interesting. Separate seeded peoples from naturally arising intelligence. Track independent origins separately from cultural splits and contact. Measure adoption and effects of knowledge, not only the number of skills. When a war or famine occurs, verify meaningful costs and recovery rather than expecting violence as a condition of success. A long period of peaceful stability is a valid trajectory.

### E4 — Historical contingency

Use one snapshot with several independently seeded futures, and multiple initial worlds with controlled differences. Compare meaningful endpoints: species/trait composition, population distributions, geographic settlements, causal event sequences and surviving institutions. Report how often futures diverge, remain similar, or reconverge, using a predeclared feature set. Do not use unique names, IDs, random stream bytes or raw whole-world hashes as the sole novelty measure. Two histories may differ in an arbitrary event order yet converge to the same meaningful outcome. Conversely, different routes to the same endpoint may still be worth preserving in the Chronicle.

### E5 — Cross-system feedback

Construct causal chains from explicit model contracts and event records. Example hypothesis: rainfall falls → producer cover or yield declines → food availability changes → demographic pressure → migration or political conflict. Predefine each link, expected direction, lag, alternative cause and relevant observed measure. Apply matched counterfactuals one link at a time where existing switches allow. A chain is not established by a correlation between its endpoints; weak or absent links are results. Distinguish model causation from scientific realism. Do not change code to strengthen a chain during the measurement campaign.

### E6 — Player-visible significance

Use independent player-facing sessions to record a discovery, the player's attempted explanation, where they found supporting evidence, which decision they made and whether they can later locate its consequences. Measure comprehension, agency, meaningful surprises and return motivation qualitatively and with simple task completion records. No forced success rate before baseline evidence. Distinguish unclear UI from a weak simulation mechanism, and both from a reasonable surprise. A world with low event frequency may be visually compelling; an event-rich world may be frustrating. The goal is not an engagement-maximizing retention system.

## 5. Proposed experiment campaign design

Begin from existing fixture worlds rather than adding expensive infrastructure. Suggested initial cohort: young, living, settled and realms; include frozen/hothouse as explicit stress contrasts only when relevant. Use the existing fixture bytes and record their checksums. Reuse the already-established seed sets where appropriate; reserve a disjoint held-out set for a subsequent authorized validation. These are suggested investigations, not new thresholds.

For each question freeze a manifest: question, evidence level, target implementation SHA, diagnostic SHA, fixture identity, model state, RNG policy, baseline/intervention pair, calendar and geological horizon, sampling interval, endpoints, units, sufficient observation requirement, exclusions, and analysis method. Never compare different amounts of completed model work as though they were matched. A reseeded future from the same geography is not the same as an independently generated planet. If a switch changes the order of random draws, record that limitation rather than promising identical later stochastic paths. Prefer paired starting seeds and relevant private streams without changing model semantics solely for the experiment.

Record run-specific IDs and preserve raw files in new evidence deposits. Validate fixture load and prerequisites before starting. Archive crashes, invalid and incomplete runs. A validity failure is not an ecological result. Report complete pairs, missing members and all exclusions; do not select favorable seeds after inspection. For small cohorts, display each paired result and median/range, not inflated confidence. Avoid combining unlike fixtures into a single score. No new performance or model acceptance thresholds are adopted here.

Potential first experiments after authorization:

1. Untouched versus drought-affected living/settled futures: producer pressure, food availability, population and recovery, with lagged links rather than same-year correlations.
2. Different future seeds on a common settled snapshot: meaningful differences in institutions, knowledge and settlement trajectories, not names or hashes alone.
3. Existing neural-selection controls: compare accepted variants against ancestors on unseen episodes; record neutral and negative outcomes.
4. Matched watching versus not watching and save/reload: invariant checks stay separate from emergence measures.
5. Ledger-backed story reconstruction: pick recorded events before reading the narrative; independently check whether the UI accurately exposes recorded causes and gaps.
6. Claude structured and exploratory sessions on a Director-approved target: record whether meaningful differences can be discovered without privileged inspection.

## 6. Evidence and reporting format

A world report contains: manifest and exact SHA; initial/final conditions and sampling; relevant endpoint units; per-seed trajectories; events with provenance; matched comparisons; caveats and missing observations; evidence-ladder disposition by claim; suggested smallest follow-up. Preserve ordinary and unsuccessful outcomes. A claim card should distinguish `observed`, `controlled`, `reproduced`, `player-visible`, `unresolved` and `not evaluated`. This taxonomy is supplemental; existing audit statuses remain authoritative. Include an honest story of one world alongside the aggregate, with no invented causes or unrecorded individuals.

Example (illustrative only, no measured results): a famine is visible, the ledger records a low store value and crop pressure, a matched drought perturbation changes the famine outcome, and the player can trace it to a relevant food shortage. A report can verify a particular link without claiming that all wars or migrations on the planet resulted from drought.

## 7. Dependency and rollout proposal

EMERGENCE-0: review existing tests, historical calibration and open findings; establish provenance of the current gate results and avoid repeating known work. EMERGENCE-1: diagnostic-only campaign manifests, raw immutable outputs and independent endpoint extraction. EMERGENCE-2: bounded ecology/evolution/civilization campaigns using existing fixtures and switches. EMERGENCE-3: matched player-visible investigation with Claude under the charter. EMERGENCE-4: review implications for design and balance; separately authorize any candidate changes. EMERGENCE-5: repeat selected tests against successors, preserving historical results. No requirement to implement every milestone before visual foundation acceptance. This work must not divert current PERF-003 or M6 implementation capacity without explicit direction.

## 8. Verification scenarios for the proposed diagnostic layer

- Repeated campaign with the same manifest produces distinct archived run IDs, not overwritten historical bytes.
- Mixed SHAs, durations or fixture hashes cannot be silently pooled.
- Missing or invalid pair members remain visible and are excluded only by the declared rule.
- A random-state-only change can produce a new hash but does not automatically count as meaningful emergence.
- Cap displacement is distinguished from environmental extinction; cover does not masquerade as individual abundance.
- Ledger eviction is disclosed when cause coverage is calculated.
- Null and reversed causal effects remain in the report.
- A verified source-level mechanism without a measured effect is labelled as such.
- Save/reload and camera-neutral controls use matched completed steps and retain appropriate provenance.
- A playtester can report that the interface conceals a real effect without asserting the mechanism is broken.
- A stable, non-catastrophic world is not automatically judged boring or failed.
- Historical gate criteria, reference hashes, fixtures and simulation behavior remain unchanged unless separately authorized.

## 9. Design and governance decisions

The proposed evaluation is multidimensional, not a leaderboard. Do not use it to select a universe's physical laws, alter gameplay probabilities, reward players for event count, or tune the model during verification. The existing emergence and knockout gates retain their exact contracts. Any new diagnostic instrumentation, campaign budget, metric threshold or balance change needs a separate bounded authorization and independent review. Publish this document as a proposal alongside the design library. It is not a playtest assignment and grants no implementation authority.
