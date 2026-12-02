# VISUAL-008 — M6 Spike 3: a living world (proposal)

**Status: proposed only. Not authorized, not implemented, no code outside the Spike 2 branch.**
Prepared with Spike 2 Revision 2, after the auditor withheld Spike 2 acceptance. This document is a proposal for the next
isolated experiment; it grants nothing and pre-approves none of its own tracks.

## 1. Why Spike 3 exists

Spike 2 Revision 2 answered the geographic and biological questions well enough to know what is still missing. The planet is
now exact, continuous, walkable and accounted for, but it is not yet *alive*: vegetation never moves, water is a surface
with no behaviour, animals exist only as a nine-animal local patch around the observer, and the player can walk but cannot
touch anything except a trunk.

The objective for Spike 3 is therefore not more objects. It is a coherent, explorable, living world in which motion,
residency and interaction all come from the same authoritative state — and in which every claim is measured on the same
terms Spike 2 Revision 2 established.

## 2. Principles carried forward

1. **The recorded planet is the only source of ecology.** No decorative organism, no invented weather, no animal placed
   where the simulation did not record one.
2. **Identity is a contract, not an effect.** An animal that leaves and returns is the same animal or it is not claimed.
3. **Measure before adopting.** Packed storage was 21× smaller and still not adopted; the same bar applies to animation,
   residency and interaction.
4. **Isolated branch, no merge, no self-acceptance, no threshold change.**
5. **Failures are deliverables.** A track that cannot be shown working ships as a documented failure with its measurements.

## 3. Tracks

### Track A — Animated biological populations

**Question.** Can vegetation move without lying about the ecology?

- Wind response driven by the recorded biome and a documented wind field (or an explicitly labelled synthetic field if the
  simulation has none), applied as vertex motion in the crown and grass shaders, with amplitude by species and size.
- Growth-stage motion only where the records support a stage; no plant may change species, position or population to animate.
- Temporal aliasing: motion must not flicker at distance or at low frame rates; measure with the same frame-interval method,
  qualified by environment.
- Cost: vertex work and overdraw measured separately, at the three existing detail levels.

**Exit.** A before/after capture pair and a short sequence at ground and elevated heights; triangle and overdraw deltas;
a statement of the wind model and whether it is recorded or synthetic.

### Track B — Environmental motion

**Question.** Can water, atmosphere and daylight move without inventing geography?

- Water: a shoreline treatment (shallow colour band, foam line from depth, gentle surface motion) on the existing sea
  sphere; no new coastlines.
- Atmosphere: fog and haze that respond to recorded biome and time of day, replacing the static biome fog of Spike 2.
- Daylight: the planet's recorded declination and year drive a day arc; the clamp at 10–80° sun elevation is either solved
  or kept and documented as a presentation limit.
- None of this may alter biome classification, elevation or population.

**Exit.** A time-lapse capture set at one pose (same cell, same seed, recorded year), the light curve used, and a statement
of every value that is recorded versus assumed.

### Track C — Animal residency implementation

**Question.** Can multiple local animal patches coexist without duplicating population or fabricating individuals?

This is the implementation of the architecture Spike 2 only prototyped (`spike2/patchres.js`).

- Persistent per-tile individual records with a stable identity, handed across tile boundaries with a documented hysteresis
  band, so an animal crossing a boundary is the same animal twice rather than two animals once.
- Deterministic initialisation per tile from the recorded animal records, and a defined eviction policy that does not lose
  the identity of a resident animal.
- CloseUp: an explicit integration contract — what CloseUp may assume about an individual that is resident, evicted or
  crossing a boundary.
- Population accounting: a per-patch and global accounting statement, including what cannot be counted.

**Exit.** Two-patch and boundary-crossing tests with identity assertions; an accounting table at several observer positions;
an explicit list of identity limits (what is lost on eviction); CloseUp behaviour described and, if implemented, tested.

### Track D — Deeper player interaction

**Question.** Does the world respond to the player in ways that are not cosmetic?

- Wading and shoreline behaviour: the eye must not sit on the sea surface over deep ocean (Spike 2's known defect); define
  where walking stops and swimming/wading begins, or make water a barrier.
- Trunk and canopy contact beyond the single push-out: standing under a crown, brushing foliage, slope limits.
- Observation tools: a readable "what is here" panel sourced from the same records as the population, and a way to mark a
  place without altering it.
- Touch and keyboard parity for every interaction added.

**Exit.** Recorded interaction traces (real keys, real pointer events) with before/after state, plus the failure list for
anything not achieved.

### Track E — Presentation debt from Spike 2

The auditor's withheld acceptance names these; they are work items here, not footnotes.

- Dense forest interiors that read at eye height (currently only 0.55 u does).
- Distant vegetation that reads as trees rather than a density mass.
- The black water band at coastal poses (undiagnosed in Spike 2).
- One coherent treatment for the far horizon, so fog is not doing the work of geometry.

**Exit.** Same-pose before/after captures at 0.55, 1.35 and 5.6 u in the dense forest cell, and at the coast, judged by a
reviewer rather than by the implementer.

### Track F — Performance envelope

- GPU timing: query `EXT_disjoint_timer_query_webgl2` and report it, or state that it is unavailable and why.
- Frame pacing on at least one non-cloud machine; if none is available, say so and make no pacing claim.
- Adaptive detail driven by measured cost rather than by ring band alone, with hysteresis and no visible place change.
- Repeated traversal reproducibility: the Spike 2 `traversalRepeat` failure must become either a pass or an explained,
  documented difference.

**Exit.** A table with CPU, submission, frame interval and GPU time for the same scene, each labelled with its environment;
and a resolved `traversalRepeat`.

## 4. Evidence required

- Reproducible suites, with the Spike 1 (202) and Spike 2 (111 + 202) regressions re-run unchanged.
- Changed-file manifest.
- Before/after captures at named poses, including the difficult ones.
- Motion evidence as video where a machine can encode it; otherwise a labelled frame sequence with positions.
- Measurements for every track, including negative results and unexecuted checks.
- An updated architectural report and acceptance register entry.
- A separate Spike 4 proposal if animation, residency or interaction cannot be closed in one revision.

## 5. Risks and open questions

| Risk | Why it matters | Proposed handling |
| --- | --- | --- |
| Wind has no recorded field | animating from a synthetic field would invent environment | document the field as synthetic, or restrict motion to a physically derived sway with no direction claim |
| Identity across eviction is unbounded state | a planet of persistent individuals is a simulation change | tiles own identities; the global set is never materialised; the limit is stated |
| CloseUp assumes a single live patch | integration could break the production behaviour | contract first, implementation second; `closeup.js` untouched until the contract is accepted |
| Water interaction is a design decision, not a bug fix | walking on the sea surface is wrong, but so is an invisible wall | present both options with captured behaviour and let the Director choose |
| GPU timing may be unavailable in the only test environment | a frame claim without it is not evidence | report the extension's status and make no GPU claim if it is absent |
| Scope | six tracks is a milestone, not a spike | gates below; each track can ship as a documented failure |

## 6. Sequencing and gates

1. **Gate 0 — environment.** Confirm a machine with real GPU timing and video encoding, or accept the cloud limits in
   writing. Without this, Tracks A and F cannot be judged.
2. **Gate 1 — presentation debt (Track E) and water (Track B.1).** These are the auditor's named blockers; a forest interior
   that reads at eye height is a precondition for judging animation inside it.
3. **Gate 2 — animation (Tracks A and B).** Only after the still landscape reads.
4. **Gate 3 — residency (Track C) and interaction (Track D).** These change state and contracts; they come last.
5. **Gate 4 — performance envelope (Track F)** measured across everything above, not as a separate pass.

Each gate ends with captures, measurements and a written failure list. No gate may be skipped by declaring a later one more
important.

## 7. Explicit non-goals

- No production integration, no merge to `main`, no save-format or reference-hash change, no threshold change.
- No new species, no fabricated animals, no invented weather or geography.
- No global individual simulation of the whole planet.
- No claim of M6 completion; acceptance remains the auditor's decision.

## 8. Authorization

**None of this is authorized.** Spike 3 implementation requires a Director decision after Spike 2 Revision 2 is reviewed.
This document exists so that decision can be made against a concrete, costed plan rather than an ambition.

---

## Revision 3 findings that change this proposal's prerequisites

Revision 3 measured three things that reorder Spike 3's work. They are recorded here because Spike 3 should not build
animal identity and behaviour on ground that still has these properties.

1. **One simulation cell is drawn at 4.89 units, production draws it at 44.** The consequence is measured, not
   estimated: relief is nine times steeper per cell, and a cell's recorded population occupies 1/81 of its area, giving
   a drawn canopy of 2.86× the cell area on average and 18.7× at worst. Revision 3 implemented the 44-unit cell as a
   trial; the streaming ring, near/mid bands and animal patch window are all expressed in cells, so the trial spread the
   near population over ~350 units and the opening frame lost its near vegetation. **Prerequisite:** rebuild the world
   at production patch width (bands in units, not cells) before animal residency is layered on top of it.
2. **The coastal ground/waterline offset.** The disc samples the field bilinearly between cell corners, so a coastal
   cell is drawn as an average of land and sea and the rendered ground under the eye differs from the analytic field by
   1.57 units at the forest edge. Trees stand at the waterline and bays read as lakes. **Prerequisite:** choose a
   ground-sampling convention that is both cell-faithful and smooth at the production cell width, and test it against
   the waterline at every coastal preset.
3. **Fill rate.** 183× overdraw at the near detail level, with 1.86 M triangles at L2. Animal parts, motion and
   interaction will add draw calls to an already fill-bound frame. **Prerequisite:** budget overdraw the way Revision 2
   budgeted population, and measure GPU timing on hardware (not the cloud browser) before claiming smooth motion.

Nothing in this section authorizes implementation. Spike 3 remains a proposal.
