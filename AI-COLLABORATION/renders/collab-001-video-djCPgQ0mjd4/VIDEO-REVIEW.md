# Planet Lab reference review — “I Simulated a Planet for 4 Billion Years”

- Source: https://www.youtube.com/watch?v=djCPgQ0mjd4
- Creator: Sim Terminal
- Video ID: `djCPgQ0mjd4`
- Duration observed: 23:29 (`1409.661` seconds)
- Published: 2026-11-26
- Reviewed: 2026-11-30
- Review basis: full English auto-caption transcript, chapter outline, direct visual inspection at representative timestamps, description, creator's pinned clarification, and selected audience feedback.

## Executive conclusion

The strongest lesson is not a particular rendering style. It is the way the video turns a long deterministic history into a legible chain of causes, places, lineages, adaptations, extinctions, and recoveries.

Planet Lab can use this as presentation research while retaining a stricter standard of evidence. The creator explicitly states that the video's animation is made separately from the simulation: small scales are presented with 2D pixel art and large animals with 3D models. Therefore these images demonstrate communication techniques, not proof that the underlying simulation produced every depicted pose, behavior, or scene.

## Useful design patterns

### 1. Begin with a long-term payoff

The opening shows the eventual 30 kg pack hunters, then traces them back to one cell. This immediately gives the viewer a question: how did that lineage get there?

Planet Lab application:

- Let the player pin a lineage, place, species, or historical question.
- Keep that subject visible through deep time.
- Offer “then versus now” comparisons without implying that any outcome was guaranteed.

### 2. Persistent named places make geological time understandable

The story repeatedly returns to the Black Vents, Warm Shallows, Long Shelf, first continent, Tarn Valley, and later refugia. Locations accumulate ecological and historical meaning.

Planet Lab application:

- Preserve location identity across globe, regional, and close-up scales.
- Let places accumulate recorded events, inhabitants, climate states, and lineage connections.
- Revisit the same place before and after environmental change.

This directly supports `DESIGN-INHERITANCE-001`'s persistent-place principle.

### 3. Cross-scale presentation should change visual grammar

Observed presentation:

- Planet scale: a readable stylized globe with climate and ice changes.
- Regional scale: simplified coastlines, rivers, vegetation spread, and refugia.
- Microscopic scale: high-contrast 2D organisms and environmental particles.
- Animal scale: low-poly 3D bodies, terrain, vegetation, and behavior vignettes.

Planet Lab application:

- Do not force one renderer to communicate every scale identically.
- Preserve geographic continuity while choosing the clearest representation for each scale.
- Use M2 camera work to make transitions feel continuous even when the rendering grammar changes.

### 4. Make causal chains visible

The video repeatedly links mechanism to consequence:

- Photosynthesis produces oxygen; oxygen is toxic to existing life; diversity collapses.
- Continental drift places land over a pole; snow increases albedo; ice expands; shallow-water clades collapse.
- Vegetation reaches land; food becomes available; animals follow.
- Asteroid dust blocks sunlight; plants die; food webs fail; small burrowing animals persist.

Planet Lab application:

- Surface causal explanations from recorded state and model rules.
- Show the intermediate links, not only the final outcome.
- Distinguish direct observations, deterministic derivations, statistical inference, and unknowns.

### 5. Follow individuals without treating them as the whole population

Named organisms such as Puddle, Old Nine, Biscuit, and Toast turn population change into memorable stories. Their value is illustrative, but an individual vignette must not substitute for population evidence.

Planet Lab application:

- Allow following individuals and descendants.
- Pair personal stories with population totals, distribution, and trait frequencies.
- Explicitly label a subject as representative, exceptional, or merely selected.

### 6. Lineage continuity is a powerful navigation device

The “gold marker” follows one line of descent from the first cell to the final pack hunter. The final sequence retraces that ancestry through major events and places.

Planet Lab application:

- Provide a lineage breadcrumb through time and geography.
- Link descendants to ancestors, migrations, bottlenecks, and environmental events.
- Never infer missing ancestry when the save does not retain it.

### 7. Clade scoreboards create readable stakes

Five broad groups are tracked by living-species count. Their fortunes change through arms races, freezes, and impact recovery.

Planet Lab application:

- Use clade or lineage summaries as optional overview tools.
- Show abundance, diversity, range, and confidence separately.
- Avoid turning evolution into a single “winner” score; persistence, stasis, and extinction remain legitimate outcomes.

### 8. Normal-speed vignettes reveal behavior

The video pauses deep time to watch a day on a reef, an ambush, a migration onto land, a predator entering a valley, and a year in a post-impact burrow.

Planet Lab application:

- Add meaningful “watch at life speed” moments.
- Let the player transition between geological time and individual time without losing context.
- Capture observed behavior from actual agent state rather than reconstructing an attractive but unsupported scene.

### 9. Small causal experiments strengthen explanations

The presenter changes one ribbonfin's ancestral tail length and compares survival. Even though the video does not expose the experimental implementation, the communication pattern is useful.

Planet Lab application:

- Support controlled counterfactual experiments when technically valid.
- Record intervention, control, variable changed, observation window, and result.
- Preserve the original world and RNG ownership.

### 10. Environmental refugia make extinction and recovery spatial

Deep vents, a volcanic warm strip, a mountain-sheltered valley, caves, deep shelves, and burrows provide understandable survival mechanisms.

Planet Lab application:

- Make local temperature, food, shelter, elevation, and water conditions readable.
- Show why a population survived in one place and disappeared elsewhere.
- Use spatially explicit bottlenecks rather than generic extinction messages.

### 11. Interventions must be recorded honestly

The creator discloses two interventions: clearing a vent and imposing a large impact. Audience discussion shows that trust depends on this transparency.

Planet Lab application:

- Maintain an intervention ledger.
- Visually distinguish natural events, player interventions, test fixtures, and inferred reconstructions.
- Never present a guided or manufactured outcome as unassisted emergence.

### 12. Revisit the beginning at the end

The final chapter returns to the vents, shallows, shelf, surviving shellback, and marked lineage. This gives four billion years a satisfying structure without requiring a scripted progression.

Planet Lab application:

- Offer end-of-run or milestone retrospectives built from stored evidence.
- Compare persistent places and clades across selected dates.
- Preserve stagnation and loss alongside novelty.

## Visual techniques worth studying

- Readable low-poly silhouettes rather than fine geometry everywhere.
- Strong biome color separation at globe and regional scales.
- Sparse overlays: year, temperature, species counts, and lineage markers appear only when useful.
- Terrain and vegetation used to explain habitat, not just decorate it.
- Scale references embedded in narration and framing.
- Climate events made globally visible on the globe and locally visible in habitats.
- Small animals framed close enough to read movement and morphology.
- Cinematic framing used for emotional clarity, but not suitable as scientific evidence unless tied to recorded state.

## Important cautions

### Presentation is not simulation evidence

The creator's pinned clarification says the animation is separate from the simulation. Planet Lab should hold itself to a higher verifiability standard:

- Rendered organisms should correspond to authoritative simulation records.
- Displayed locations, poses, traits, and counts should be inspectable.
- Historical playback should state when information is reconstructed or unavailable.
- Narrative summaries should cite the events and state that support them.

### Avoid an Earth-shaped inevitability

Audience feedback repeatedly questioned the similarity to Earth's history and whether the rules were overconstrained. Planet Lab should test varied planet sizes, atmospheric pressures, rotations, orbital conditions, chemistries, geography, and catastrophe histories. A compelling history should emerge from conditions, not from a hidden Earth template.

### Do not let names become fabricated facts

Names are excellent memory aids, but a named individual or place should remain connected to a stable simulation identifier and recorded history.

### Separate observed behavior from narrative interpretation

Statements about motives, cooperation, fear, or causal adaptation require evidence. Where only a plausible interpretation exists, label it as inference.

## Roadmap relevance

| Idea | Best destination | Scope note |
|---|---|---|
| Cross-scale continuity | M2 | Presentation and camera architecture only |
| Climate, habitat, refugia readability | M3 | Use existing environmental data first |
| Organism silhouettes, gait, behavior inspection | M4 | Connect to authoritative agent state |
| Persistent places and historical comparison | M5–M6 / future simulation | Audit existing records before adding mechanics |
| Lineage follow and event navigation | M6 | Do not invent missing ancestry |
| Intervention ledger and causal experiments | Future simulation research | Preserve determinism and controls |
| Clade scoreboard and retrospectives | M6 / future history UI | Avoid a single progress ranking |

## Recommended acceptance principles

1. Every visual organism shown as simulation evidence maps to an authoritative agent or population record.
2. Every historical claim identifies whether it is recorded, derived, inferred, or unknown.
3. Every player or test intervention is logged and visually distinguishable.
4. Persistent places retain stable identity across scale and time.
5. Cross-scale transitions preserve location and selected subject.
6. Environmental events have readable global and local consequences.
7. A named vignette never replaces population-level evidence.
8. The system supports dead worlds, stasis, collapse, and extinction without treating them as failures.

## Source limitations

- Auto-generated captions may contain transcription errors, including inconsistent rendering of the planet name.
- The review did not independently inspect the creator's simulation source or raw run data.
- Audience comments are qualitative feedback, not representative user research.
- Official YouTube stills are presentation references, not technical evidence about Planet Lab.

