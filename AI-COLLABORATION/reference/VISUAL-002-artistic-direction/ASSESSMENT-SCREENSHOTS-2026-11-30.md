# Screenshot-based visual assessment — 2026-11-30

**Recorded:** 30 November 2026
**Source:** the Interim Director, from a desktop and a mobile screenshot of the running close-up
**Status:** observations recorded as visual development candidates. **No implementation is authorized by this file.**
**M1 implementation target:** unchanged, frozen at `2caed7592d12c417c87a0affb346bd037c8e2f56`.

## Provenance and limits of this record

Unlike the C1 assessment beside it, no images were captured with this record: the two screenshots were supplied in the
session and are not stored in this repository. The ratings, the critique and the disposition below are the Director's,
recorded here so they are not lost between milestones.

Freebuff has **not** viewed the screenshots. Its environment has no browser or WebGL, so it cannot confirm the mobile
layout, the vegetation overlap or the desktop composition described here, and nothing in this file is an independent
visual verification. Where the text says "the screenshot shows", that is the Director's observation, not Freebuff's.

## 1. Ratings (subjective)

Explicitly artistic judgements against the long-term ambition, not M1 acceptance measurements.

| Aspect | Score |
| --- | --- |
| 3D environment foundation | 7/10 |
| Plant models | 4/10 |
| Fungi models | 4/10 |
| Animal models | 3/10 |
| Terrain quality | 4/10 |
| Lighting and atmosphere | 3/10 |
| Desktop interface | 5/10 |
| Mobile interface | 3/10 |
| Immersion | 4/10 |

## 2. What the screenshots establish

The game now communicates the existence of a physical world rather than a collection of simulation variables: visible
depth, vegetation, recognizable animal silhouettes, terrain relief and water. The desktop screenshot in particular shows
the descent from a planetary view into an inhabited environment.

The Director's conclusion: the architectural accomplishment is real, and the object of further work is now **artistic
improvement of an existing foundation**, not construction of a rendering foundation from scratch.

## 3. Recorded usability concern: the mobile HUD

Roughly the upper third of the mobile screenshot is occupied by interface elements before the world becomes clearly
visible. Specific observations:

- Excessive permanent interface elements.
- Multiple competing notifications.
- A very tall intervention toolbar.
- Controls inherited from other observation scales.
- No unobstructed observation mode apparent.
- Vegetation obscuring the organisms the player presumably descended to observe.

The interface does not adapt to the player's current activity: solar-system navigation, planetary manipulation and
ground-level observation should not all require the same permanent controls.

This is recorded as a usability concern, not as an M1 failure: the M1 acceptance criteria do not specify mobile HUD
occupancy, and the frozen build is not changed by this observation.

## 4. Artistic critique

| Component | Current problem | Future direction |
| --- | --- | --- |
| Trees | Repetitive angular masses | Branching structures, recognizable species silhouettes |
| Fungi | Difficult to distinguish from vegetation | Distinctive caps, gills, stalks and colony forms |
| Animals | Small, primitive-looking silhouettes | Organic body proportions, articulation and recognizable anatomy |
| Water | Dark, relatively flat surface | Shoreline transitions, reflections and subtle motion |
| Terrain | Relatively uniform green surfaces | Soil, grass, rocks, biome variation and surface detail |
| Lighting | Muted, limited depth cues | Sunlight, shadows, atmospheric scattering and day/night variation |
| Camera | Foreground vegetation obstructs subjects | Subject tracking, framing and intelligent camera placement |
| Population placement | Dense, repetitive-looking clusters | More natural spacing and ecological distribution where supported |

Low-poly art is not the problem: it can be beautiful and performant. The deficiency is in the artistic language — the
geometric components read as procedural development primitives rather than deliberately designed living organisms.

## 5. Direction

A cohesive, stylized natural-history aesthetic that stays performant on mobile while making each organism feel
biologically distinctive, across five areas: environmental immersion (atmosphere, depth, variety); biological identity
(recognizable, distinctive evolving organisms); planetary presentation (a planet that feels physically alive); solar
system presentation (coherent motion and astronomical scale).

The reference images gathered for C1 remain the calibration for that direction. The games cited in the assessment are
artistic references, not things to replicate.

## 6. Formal disposition of the two screenshots

| Criterion | Assessment |
| --- | --- |
| Visible 3D environment | Pass |
| Visible terrain relief | Pass |
| Visible vegetation | Pass |
| Visible animals on desktop | Pass |
| Water present | Pass |
| Mobile layout usability | Concern |
| Mobile subject visibility | Concern |
| Detailed animal anatomy | Insufficient evidence |
| Ground contact | Insufficient close-up evidence |
| Artistic polish | Future development required |

Disposition: the desktop screenshot is provisionally accepted as supporting D3 evidence and the mobile screenshot as
supporting M1 evidence; the mobile HUD obstruction is recorded as a usability concern. Neither screenshot establishes
the complete visual acceptance criteria, and still images cannot show whether animation is smooth, frame rates are
acceptable, resources are released, or every submitted anatomical part appears.

M1 itself remains unaccepted pending the execution gates, and this record does not move it.

## 7. Candidate register

Candidates for the milestones that already exist. None is authorized, scheduled, estimated or turned into an acceptance
criterion by this record; each would need the normal specification and authorization before any code changes.

| ID | Candidate | Destination | Authorized |
| --- | --- | --- | --- |
| VC-01 | Mobile HUD that adapts to the current activity; an unobstructed observation mode | M6 (interface) | No |
| VC-02 | Camera framing and subject tracking that keeps the observed organism clear of foreground vegetation | M2/M6 | No |
| VC-03 | Trees with branching structure and species-readable silhouettes | M4 | No |
| VC-04 | Fungi distinguished from vegetation by caps, gills, stalks and colony forms | M4 | No |
| VC-05 | Organic animal proportions and articulation | M4 | No |
| VC-06 | Water shorelines, reflections and subtle surface motion | M3 | No |
| VC-07 | Terrain surface variation: soil, grass, rock, biome-dependent ground | M3 | No |
| VC-08 | Lighting depth: sun angle, shadows, atmospheric scattering, day/night variation | M3 | No |
| VC-09 | Population spacing and ecological distribution that reads as natural where the model supports it | M3/M4 | No |
| VC-10 | Complete visual acceptance evidence at both viewports, including animation and frame timing | Codex evidence campaign | No |

VC-10 is the one item in this list that is not an artistic improvement: it names the evidence still missing (§6), and
belongs to the independent campaign already under way rather than to a milestone.

## 8. What happens next

The Director's instruction is to complete Codex's evidence campaign first and address the artistic candidates within the
appropriate existing milestones, with future corrections driven by demonstrated failures rather than speculative
weakness. Freebuff will not modify the frozen M1 build, the diagnostics, the acceptance criteria or the milestone
register in response to these screenshots.
