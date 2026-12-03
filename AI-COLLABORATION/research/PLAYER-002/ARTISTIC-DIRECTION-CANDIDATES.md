# Artistic direction candidates

**Status:** three research candidates for the project owner and Claude. None is selected, approved or
authorized. ART-001 already proposes a "Living Atlas" direction; candidate A develops that direction rather
than pretending the repository has no art direction.

The candidates differ in **how the world is stylised**, not only in colour. Each is assessed against the same
evidence: R5 creature captures, M4/M5 landscapes, M6 forest, and the canonical/Atlas interfaces.

---

## Candidate A — Living Atlas (stylised realism)

*Observed naturalism with the restraint of a field atlas.*

### Visual identity

The world looks observed rather than manufactured: matte materials, naturalistic proportions, restrained
colour, strong silhouettes and atmospheric depth. The player feels like a naturalist holding a planet and then
standing on it. This is the direction already described in `ART-001`, with its emphasis on living silhouettes,
environmental coherence, scale and wonder, a quiet scientific interface and visible continuity.

The reference is not photoreal Earth. It is a plausible alien world rendered with the confidence of a
documentary illustration: a few clear light sources, believable mass, no decorative glow unless the record
supports it.

### Creature appearance

- Continuous body surfaces with readable mass distribution.
- Tapered limbs, a defined neck and a head with a species-appropriate profile (muzzle, beak, filter, etc.).
- Skin/scale/hide suggested by material response and low-frequency colour variation, not high-frequency fur
  cards in the first pass.
- Eyes only where recorded; no universal face.
- Motion driven by the existing rig, with skin deformation where the body bends.
- Near detail: feet/hands, mouth, eye, wing/fin outline. Mid: silhouette and colour. Far: a stable proxy.

### Flora and fungi

- Architecture-first: visible trunk, branching, crown envelope and understory.
- Species distinguished by silhouette and branch habit before colour.
- Bark and leaf materials with roughness/value variation; a small leaf-shape library rather than unique
  textures.
- Root flare, litter and ground contact.
- Fungi as cap/bracket/coral/puffball/mat forms with substrate relationships and plausible scale.
- Seasonal change only where a record-backed policy exists.

### Landscape materials

- Material families: soil, rock, sand, grass, snow, water, bark, leaf, fungal flesh.
- Roughness and value do most of the work; textures are secondary.
- Water has depth colour, a shore band and a credible surface response.
- Snow/ice derived from recorded temperature/elevation, not painted everywhere.
- Ground has meso-relief, stones, litter and patchiness.

### Lighting and atmosphere

- One star direction shared by globe, surface and ground.
- Warm key, cool sky fill, soft but readable form shadows.
- Contact shadows at minimum; limited directional shadow map for near objects on capable tiers.
- Layered aerial perspective and a horizon that matches the sky.
- Weather/clouds only where the model supports them; no invented storm as a major event.

### Interface styling

- The quiet atlas: world first, one sheet, a location trail, time authority, contextual inspector.
- Chakra Petch / IBM Plex Sans, amber accent, light/dark tokens retained.
- Data overlays are a separate mode from the natural view.
- Provenance and uncertainty stated in ordinary language.

### Procedural generation compatibility

**High, with conditions.** The direction wants organic variation, which the existing descriptor systems can
provide, but it also wants material and surface quality that needs a content pipeline (leaf shapes, bark
profiles, body topologies). The renderer must not generate a unique high-detail asset per organism.

### Expected performance cost

**Medium to high.** Continuous bodies, skinning, shadows and alpha foliage all cost more than the current
proxy path. The globe can remain a texture/shader presentation. The surface is the expensive scale.

### Advantages

- Builds on the existing ART-001 thesis and the project's strongest visual evidence (M5 globe).
- Matches the simulation's ambition: a world to observe, not a toy to collect.
- Gives a clear quality ceiling for creatures, flora and landscape.
- Supports the "living place" read through material, light and contact.

### Limitations

- Highest asset/content cost of the three.
- Risk of uncanny-valley creatures if the head/limb vocabulary is weak.
- Skinning and alpha foliage are risky on low-end phones.
- "Stylised realism" can drift into generic Earth-like fantasy; the alien/records-driven distinction must be
  enforced.
- Hard to prototype quickly; a full vertical slice is needed before confidence.

### Evidence fit

Strong fit with the M5 globe; weak fit with the current surface captures, which would need substantial
material/lighting work. The R5 quadruped/worm show the anatomy layer can support it; the biped/flyer show the
head/limb vocabulary is not there yet.

### What would falsify it

- A matched A/B where viewers prefer a simpler low-poly scene for coherence or readability.
- Native measurements showing skinning + shadows + alpha foliage cannot hold the target frame budget.
- Creature recognition tests where the added surface detail does not improve plan identification.

---

## Candidate B — Coherent low-poly naturalism

*Sculptural, faceted, deliberately reduced; shape and composition carry the world.*

### Visual identity

Every object is built from clear planes and volumes, with flat or softly faceted shading, a restrained palette
and strong silhouettes. It is not "low-poly because the engine is slow"; it is a deliberate aesthetic: a
walkable diorama with the confidence of a carved model. The world should feel designed and legible, not
unfinished.

The key distinction from the current captures: **low-poly does not mean primitive.** A continuous faceted body
with a tapered torso, a shaped head and readable limbs is low-poly naturalism. A stack of spheres is not.

### Creature appearance

- Continuous faceted body meshes, shared topology per plan, with planar/soft normals.
- Tapered limbs and tail; a shaped head with a clear muzzle/beak/jaw plane.
- Fins and wings as folded planar forms with thickness, not two-triangle cards.
- Limited colour palette per lineage, with value contrast and a few accent planes.
- Animation can be simpler (rigid-ish with a few bends), but the silhouette must remain organic.
- No fur/feather cards; surface interest comes from plane breaks and colour.

### Flora and fungi

- Faceted trunks with visible taper and root flare.
- Crowns as layered faceted volumes, not five identical blobs; branch structure visible.
- Leaf clusters as cutout/planar shapes with a strong outline, or sculpted planes at near distance.
- Fungi as faceted cap/bracket/coral forms with clear silhouettes and substrate contact.
- Understory as simple faceted ferns/grass clumps; composition matters more than species count.

### Landscape materials

- Vertex-coloured terrain with strong value structure; rock/soil/grass/snow as distinct plane families.
- Low-frequency material patches; no high-resolution textures required.
- Water as a faceted/rippled plane with depth colour and a clear shore band.
- Terrain meso-relief exaggerated enough to read at the chosen scale, but not beyond the recorded envelope
  without disclosure.

### Lighting and atmosphere

- Strong directional key, cool fill, crisp form shadows.
- Contact shadows/ambient occlusion are essential; without them the faceted props float.
- Atmospheric perspective as a few colour bands, not a physically simulated haze.
- Sky gradient and horizon planes can be simple and stylised.

### Interface styling

- The same quiet atlas system, but with flatter surfaces, fewer translucent layers and stronger type contrast.
- Icons and labels can be more diagrammatic; the world remains the colourful element.
- A "field guide" panel style suits the direction.

### Procedural generation compatibility

**Very high.** Faceted geometry is cheap to generate, shares topology well, and tolerates LOD changes. The
existing pipe-model flora, fungal builders and rig can feed it directly with a new surface generator. The
direction also makes procedural variation visible through silhouette rather than texture.

### Expected performance cost

**Low.** Fewer triangles, no alpha foliage if possible, no skinning required for every organism, contact
shadows can be cheap. The main cost is art direction and silhouette authoring, not runtime.

### Advantages

- Best fit for the current renderer, mobile target and procedural pipeline.
- Fastest path to a coherent, non-embarrassing world.
- Strong readability at distance and in screenshots.
- Avoids the uncanny valley and the asset cost of realism.
- Makes the simulation's variety visible through silhouette.

### Limitations

- Lower "wonder" ceiling than stylised realism; a planet may feel like a board-game world.
- Faceted styles are common; the project needs a distinctive composition/palette to avoid looking generic.
- Still fails if the creatures remain primitive stacks; the surface generator is non-negotiable.
- Atmospheric/scale grandeur is harder; relies on composition and colour scripting.

### Evidence fit

Strong fit with the existing M6 forest geometry and the R5 worm/quadruped silhouette. The current cone trees
are already low-poly but not coherent naturalism because they are repeated primitives with no branch or
understory logic. The direction is a refinement of the engine's strengths, not a rejection.

### What would falsify it

- Playtests reporting the world feels like a prototype/toy even after silhouette and contact improvements.
- A matched comparison where the low-poly direction loses clearly on "living" and "wonder" without a
  compensating cost advantage.
- The style cannot distinguish enough species without excessive geometry.

---

## Candidate C — Stratified diorama

*A composed world of layered planes, matte-painted distance and sculptural near-field; scale is openly staged.*

### Visual identity

The world is presented as a series of crafted layers, like a natural-history diorama or a matte painting:
strong foreground/midground/background separation, sculptural terrain, atmospheric colour scripts, and a
deliberate frame around each scale. The player is not fooled into thinking the globe and the ground are the
same continuous mesh; the presentation uses the scale change as part of the experience.

This is the third approach because the evidence shows the biggest weakness is **depth and scale**, not raw
detail. A stratified composition directly addresses that. It is distinct from A (which aims for observed
naturalism) and B (which aims for coherent faceted sculpture): C treats each scale as a composed stage with
its own material and light logic, joined by explicit transitions.

### Creature appearance

- Sculptural, matte, continuous bodies; simplified surface detail but strong mass and pose.
- Creatures are lit as part of the near layer, with a rim/fill that separates them from the background.
- Heads/limbs are shaped, not stacked; appendages have thickness.
- Motion is restrained and weighted; the creature should feel like it belongs to the near plane.

### Flora and fungi

- Silhouette layers: foreground branches/leaves frame the view; midground stands; background canopy masses.
- Near-field bark/leaf detail is sculptural; distant vegetation becomes colour/shape bands.
- Fungi as near-field sculptural clusters, not repeated domes.
- Compositional placement (clearings, edges, a fallen trunk) matters as much as species count.

### Landscape materials

- Terrain built as sculptural masses with visible strata/rock planes.
- Matte-painted distance: layered ridges, colour bands, haze; not a photoreal heightfield.
- Water as a composed plane with a strong shore and reflections of the sky band.
- Ground detail concentrated in the near layer; distant ground simplified deliberately.

### Lighting and atmosphere

- A clear key light and a strong foreground/background separation.
- Atmospheric colour script: warm near, cool far (or the reverse at different times).
- Shadows/contact are essential to seat the near layer.
- Transitions between scales use atmosphere/cloud/scale bars rather than pretending seamlessness.

### Interface styling

- A field-journal / exhibition-label aesthetic: strong typographic hierarchy, generous margins, a visible
  scale bar, provenance labels.
- The world is framed like a specimen or a vista; the UI should not cover the composition.
- The Atlas rail and location trail fit naturally; the panel can read like a curator's note.

### Procedural generation compatibility

**Medium.** The geometry can be low-poly, but the composition layer (layer assignment, colour scripts,
near/mid/far representation) needs new presentation logic. Existing descriptors can drive it, but the
renderer must support deliberate layer separation and transitions. It is less "generate and scatter" than B.

### Expected performance cost

**Medium.** Geometry can stay low, but layered atmospherics, water reflection and transition treatments add
cost. The main risk is overdraw/fill rate and the complexity of maintaining coherent layers across scales.

### Advantages

- Directly addresses the weakest evidence: depth, scale and composition.
- Strong differentiation from generic low-poly and generic realism.
- Makes the globe/surface representation change honest and potentially beautiful.
- Works with a small asset budget if the colour/composition discipline is strong.
- Gives Claude and players a clear "place" to respond to, not just a scatter of props.

### Limitations

- Highest art-direction risk: a bad diorama looks theatrical and fake.
- Layer transitions can feel like stage sets; continuity must be carefully authored.
- Harder to make interactive/explorable without breaking the composition.
- May conflict with a seamless exploratory fantasy; requires the project owner to accept explicit scale
  staging.
- More custom presentation code than B.

### Evidence fit

Strong fit with the M5 globe (which already reads as a composed planetary image) and the M6 forest's depth
problem. The current surface lacks layering; C is essentially a systematic answer to that gap. It is less
proven than B and less aligned with ART-001 than A.

### What would falsify it

- Playtests finding the layers artificial or the transitions disorienting.
- The composition cannot survive free camera movement and player-chosen positions.
- The atmospheric/water treatment exceeds the mobile budget.
- The direction reads as a "museum exhibit" rather than a world to explore.

---

## Comparison

| Dimension | A. Living Atlas | B. Coherent low-poly | C. Stratified diorama |
|---|---|---|---|
| Core promise | Observed naturalism | Sculptural legibility | Composed depth and scale |
| Creature ceiling | High | Medium | High near-field, simplified far |
| Asset cost | High | Low | Medium |
| Runtime risk | Medium-high | Low | Medium |
| Procedural fit | High with content pipeline | Very high | Medium |
| Mobile fit | Conditional | Strong | Conditional |
| Distinctiveness | Medium (depends on alien biology) | Medium (depends on composition) | High |
| Continuity across scales | Aims for seamless | Aims for consistent | Makes the seam explicit |
| Closest existing evidence | M5 globe, ART-001 | M6 forest, R5 worm | M5 globe composition, M6 depth gap |
| Main failure mode | Generic/uncanny realism | Toy-like prototype | Theatrical stage set |

### A conditional research recommendation (not a decision)

If the constraint is **ship a coherent world on current hardware with the least new content**, B is the
lowest-risk foundation. If the constraint is **reach the emotional promise of a living planet and the project
can fund a content/tech pass**, A has the higher ceiling. If the constraint is **make the existing globe and
surface feel like one grand place rather than two demos**, C addresses the specific evidence most directly.

These are conditions, not a ranking. The owner should choose after the comparison laboratory and Claude's
neutral evaluation, not from this document alone.

---

## Shared requirements across all three

1. **Silhouette before detail.** A creature, tree or landform must read as itself in flat colour.
2. **Contact before texture.** Objects must meet the ground and cast/contact shadow.
3. **Scale before spectacle.** A consistent scale ladder and anchors are required.
4. **Records before decoration.** Presentation may be derived, but must not invent biology or history.
5. **One light, one atmosphere.** Globe, surface and ground share a sun and a haze family.
6. **Information is part of the art.** The player must see who/where/why without a debug overlay.
7. **Honest transitions.** Do not imply a seamless physical zoom if the representations differ.
8. **Budget honesty.** Every direction must be priced with measured draw calls, triangles, fill and frame
   pacing on target hardware.

---

## Proposed acceptance criteria for any selected direction

These are research proposals for a future direction decision; they are not gates and do not accept a
candidate.

**Identity and read**

- In a matched set of globe, surface, ground, creature and flora captures, a viewer can name the visual
  direction's intended character without being told which candidate it is.
- The world does not read as the current primitive vocabulary with a new colour palette.
- At least three creature plans and three plant/fungal forms are distinguishable by silhouette alone.
- The direction survives a neutral camera and lighting setup, not only a hero shot.

**Coherence**

- Globe, surface and ground share one sun direction, one atmosphere family and one material logic, or the
  scale transition is explicitly signalled.
- Creatures, flora, fungi and terrain use a consistent level of stylisation; no asset looks imported from a
  different game.
- Contact, scale anchors and horizon layering are present at every scale where the player can stand.

**Records and honesty**

- Every visible organism, plant and landform can be traced to a record, a declared derivation or an explicit
  presentation label.
- No candidate requires inventing a trait, species, settlement or historical event to look coherent.
- Representative vegetation and generated relief are distinguishable from authoritative records in
  inspection.

**Feasibility**

- A bounded vertical slice can be built without committing the whole project to an unproven renderer.
- The slice reports measured triangles, draw calls, fill/overdraw, build time and frame pacing on target
  hardware, separately from estimates.
- The direction has a fallback for the low tier (contact-only shadows, reduced foliage, proxy LOD) that still
  reads as the same world.
- The direction does not depend on a single unavailable tool, asset or licence.

**Decision quality**

- The owner has seen at least one matched comparison and one neutral evaluation, not only internal renders.
- The limitations and falsifiers for the chosen direction are recorded before production work begins.

---

## Architectural dependencies

| Dependency | Why the direction needs it | Current state |
|---|---|---|
| Continuous creature surface generator | A/B/C all reject the assembled-ellipsoid read; each needs at least a shared loft or tapered-segment body | R5 has anatomy/rig but only part proxies; no production surface generator |
| Stable identity and LOD contract | Species appearance must persist across distance and return visits | R5 has descriptor/id ideas; not production-proven |
| Shared ground/contact query | Roots, feet, props and shadows must agree with terrain | M6 has a local-frame/terrain contract; not merged |
| Material system | A/C require roughness/value and transition control without a texture atlas per biome | AOD-001 has a derived vertex palette; unverified on relief |
| Lighting/shadow strategy | Contact and form shadows are central to all three | No shadow-map setup in the inspected surface renderer |
| Scale convention | Trees, fungi, animals and buildings need consistent ratios | Current captures are inconsistent (fungi near tree height) |
| Presentation/provenance labels | The art must not invent biology or history | Existing descriptors and HUD labels provide a starting point |
| Performance measurement | Every direction has a mobile cost claim | No native target-hardware measurement in this review |

---

## Decision questions for the project owner

1. Which emotional promise matters most: wonder at a planet (A), tactile legibility (B), or composed grandeur
   (C)?
2. Is the target device tier allowed to exclude skinning, alpha foliage or shadows?
3. How much authored content (leaf shapes, body topologies, material profiles) can the project sustain?
4. Is an explicit scale transition acceptable, or must the descent feel seamless?
5. How alien should the biology look? All three directions must avoid a default Earth palette.
6. Which direction can survive a small first vertical slice without committing the whole project?

### Unresolved research questions

1. Which direction can be represented by a **shared asset vocabulary** rather than a unique hero asset per
   creature or tree? None of the three has a priced content plan yet.
2. How alien may the biology look before players stop trusting the simulation? This is a player question, not
   an art-team preference.
3. Is an explicit scale transition acceptable (C), a consistent abstraction (B), or a seamless-seeming
   continuity target (A)? The owner must choose the promise before the renderer work.
4. Which target hardware tier defines the budget? A desktop-only answer would make all three cheaper and may
   change the ranking.
5. Can a small vertical slice show the direction's character, or does each direction only work at full
   landscape density? The comparison lab is intended to answer this cheaply.
6. Does the direction survive the existing records, or does it require inventing traits/landforms to look
   coherent? A direction that needs invention is not automatically disqualified, but the invention must be
   declared.

The final choice remains human. Claude's protocol in
[CLAUDE-EVALUATION-PROTOCOL.md](CLAUDE-EVALUATION-PROTOCOL.md) is designed to inform it without being told
which answer is expected.
