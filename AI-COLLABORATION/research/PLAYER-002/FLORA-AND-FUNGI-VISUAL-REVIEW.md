# Flora and fungi visual review

**Scope:** visual analysis and proposals only. No production integration, no new species model, no threshold
change. The distinction between recorded traits, derived presentation and invented detail is maintained
throughout.

---

## 1. What exists

### 1.1 Flora

`spike2/procedural/flora.js` is a deterministic architecture generator, not a scatter of tree sprites.

- **Species are morphology descriptors.** Ten named forms: broadleaf, conifer, columnar, spreading, arid,
  tropical, alien, shrub, fern and grass/groundcover. A descriptor sets crown type, height envelope, crown
  width, apical dominance, branch angle, internode ratio, leaf style, leaf scale and colour.
- **The tree is grown.** A pipe model splits parent cross-section among children with `PIPE_EXPONENT = 2.49`;
  children are placed with a golden-angle phyllotaxis and a species-specific branch angle. Apical dominance
  makes a conifer a spire rather than a ball.
- **Budgets are construction rules.** `LOD_BUDGETS` are 1,800 / 700 / 220 triangles; the default is 3,000.
  The generator prunes generations, caps tips and thins leaves to stay inside the requested budget. It throws
  rather than silently overshooting.
- **Parts are separate.** `treeParts` returns wood and leaf soups; wood is a closed tube surface, leaves are
  quads/clusters. The renderer can use different cull/material rules.
- **Provenance is explicit.** Species assignment and morphology are marked `presentation`; the record id is
  carried; the code states that this is not a growth model, physiology or claim about the planet's botany.
- **Herbaceous forms** (fern, grass, groundcover) use ribbon/frond builders with their own budgets.
- **Identity** is keyed by lineage + morphology + LOD + variant, not by tile.

### 1.2 Fungi

`spike2/procedural/fungi.js` is also a real morphology module.

- Five kinds: cap, bracket, coral, puffball, mat.
- Growth is a parameter `t` in [0,1]; extents are monotone and triangle count stays inside the descriptor
  budget.
- Full/medium detail tables exist; LOD 2 is a two-quad stand-in sized to the mature silhouette.
- `fromRecord` maps an available record to a morphology descriptor and tags every trait as `record` or
  `derived`.
- `ground` returns a base elevation, sink and tilt from terrain/slope; bodies on too-steep ground are refused.
- `ownerKey`/`dedupe` provide canonical identity; the whole-meadow budget refuses an over-large list and names
  the excess.
- Cap construction includes stem, lathe cap and radial gills; bracket, coral, puffball and mat have separate
  builders.

### 1.3 The important gap: the default landscape does not draw these

The default `spike2/live` path uses a **crown vocabulary** built from three.js primitives:

- conifer: a cylinder trunk plus five stacked cone tiers;
- broadleaf: a cylinder trunk plus five scaled icosahedra;
- shrub: four scaled icosahedra;
- grass: seven thin cones;
- fungus: a cylinder stalk, a hemisphere cap and a cylinder rim.

The pipe-model flora and fungal module are opt-in behind `?flora=1` and `?fungi=1`. The default captures used
for landscape review therefore show the crown vocabulary, not the richer modules. This is a crucial
distinction: the project has more biological geometry than its default scene demonstrates.

The crown path is not illegitimate — it is the R3 silhouette vocabulary and it is cheap — but it should not be
mistaken for the ceiling of the flora system, and it should not be the final answer for a "living place".

---

## 2. What reads well today

- **Conifer silhouette.** Stacked cone tiers read immediately as a conifer, even at low detail.
- **Species clustering.** The live page clumps most trees into a grove and scatters the rest; the result reads
  as a stand rather than an even orchard.
- **Fungal cap on a stalk.** The basic cap/stem silhouette is recognisable, and the R5 fungal capture shows
  tilted mats following a measured slope.
- **Budget discipline.** The modules enforce geometry limits by construction and report provenance.
- **Deterministic variation.** The same lineage grows into the same organism wherever it appears.
- **Separate wood/leaf.** A renderer can give leaves a two-sided material and wood a closed surface.

## 3. What fails or is under-developed

### 3.1 Trees read as furniture

The default broadleaf is a trunk with five round blobs at fixed offsets; the default conifer is five cones with
little asymmetry. In the M4/M5 surface captures, canopies read as umbrellas, tables or lampshades. The AOD-001
before/after forest pair confirms that a better ground palette does not change this read: the same faceted
broadleaf masses remain the dominant silhouette. The cause is not low polygon count alone: it is the
**repeated silhouette, uniform tier spacing, lack of branch visibility and lack of leaf-scale breakup**.

### 3.2 Trunks have no bark or taper story

Cylinder trunks are smooth, uniformly coloured and often too thick relative to canopy. There is no root flare,
buttress, bark ridge, lenticel, moss or shadowed underside. At close range the trunk reads as a pole.

### 3.3 Ground attachment is weak

Trees sit on the terrain; they do not meet it. There is no root flare, litter, basal shadow, grass tuft or
soil disturbance. In shallow terrain the base can appear to float or to be cut off, especially on slopes.

### 3.4 Canopy lacks internal structure and understory

There are crowns and a ground plane, but little between them: no saplings, shrubs at the correct scale, ferns,
fallen wood, exposed roots or leaf litter. The eye sees "trees on a lawn", not a habitat with layers.

### 3.5 Leaf cards do not read as leaves

At the default distances, leaf quads collapse into coloured mass. There is no leaf-shape cue, no edge breakup,
no wind response that distinguishes species, and no seasonal state. Alpha cards may help, but they add
overdraw and sorting risk.

### 3.6 Fungi are oversized and generic

The default fungus is a single stalk with a dome and a rim. In the surface captures, fungi are often as tall as
trees and uniformly mushroom-shaped. The AOD-001 fungus fixture still shows the same oversized caps and
uniform domes after the material pass. There is no cluster, no bracket on wood, no coral branching, no
puffball, no mat, and no substrate relationship. The detailed module supports these forms but is not the
default.

### 3.7 Species differentiation is mostly colour

Different species can share a silhouette and differ mainly in hue. Colour is the weakest differentiator for
colour-blind players and for distance. Branch angle, crown aspect, leaf form and height distribution should
carry the distinction.

### 3.8 Growth stage is a parameter, not a visible life cycle

Fungi expose `growth`; flora exposes a mature morphology. Neither is currently tied to a recorded age or
establishment stage. Showing a seedling, sapling, mature and senescent form is a presentation feature that
must not imply a recorded age unless one exists.

### 3.9 Seasonal appearance is not supported by an approved record

The simulation has climate and season-like state, but no approved interpretation that a given lineage changes
foliage colour or drops leaves. Autumn colour, bare branches and spring flush must remain **unimplemented**
until a record-based policy is approved. A visual seasonal effect would be a presentation claim about biology.

---

## 4. Improvement proposals

| Area | Current | Proposal | Record basis | Cost / risk |
|---|---|---|---|---|
| **Branching structure** | Pipe model, golden-angle split, species angle; default crown path hides it | Keep pipe model. Add asymmetric light response and occasional forking/deadwood within a deterministic presentation envelope. Show more branch wood through the canopy. | Record supplies light/moisture/slope; asymmetry is declared presentation. | Low-medium; more wood triangles, but still bounded. |
| **Leaf and canopy variation** | Leaf clusters/quads; default blobs | Species-specific canopy envelopes (layered, umbrella, spire, column), leaf-size distribution, edge breakup, clumping; use 2–3 canopy cards at distance instead of one smooth blob. | Leaf style and species descriptor; not a physiological model. | Medium; alpha overdraw and sorting are the main risks. |
| **Bark and surface** | Flat vertex colour; smooth cylinder | Vertex-colour bark bands, roughness variation, subtle ridge geometry at near LOD, basal moss/litter. No unique texture per tree. | Presentation only; bark colour is not a recorded trait. | Low near, negligible far; avoid texture atlas explosion. |
| **Root and ground attachment** | Base placed at terrain height | Root flare/buttress at near LOD, terrain-conforming skirt, contact darkening, litter ring, grass overlap. | Terrain query is authoritative; root shape is derived presentation. | Low-medium; improves contact dramatically. |
| **Fungal caps and stems** | Default dome + rim; detailed module opt-in | Make the detailed module the default where budget allows; add cap margin curl, underside/gills, stipe curve, clusters, bracket shelves on wood, coral branching. | Kind/habitat from record; morphology derived. | Medium; budget and sorting. |
| **Species differentiation** | Mostly hue | Multi-channel signatures: silhouette + branch angle + crown aspect + leaf form + height distribution + value contrast; reserve hue as a secondary cue. | Descriptors already carry these dimensions. | Low if authored as a palette of forms, not per-species code. |
| **Growth-stage variation** | `growth` parameter for fungi; mature flora only | Show juvenile/mature/senescent forms only where a growth/age record exists or the presentation explicitly labels it as illustrative. | Requires a record or a declared presentation state. | Medium; must not invent age. |
| **Seasonal appearance** | None | Do not implement until a seasonal policy maps recorded climate/season to a lineage response. | No approved mapping today. | Deferred; high semantic risk. |

### 4.1 Branching: preserve the pipe model

The pipe model is the strongest biological idea in the flora system. It gives a plausible taper and a
recognisable tree skeleton. The improvement is not to replace it with random branches; it is to let the
skeleton be more visible, add a small amount of deterministic asymmetry, and avoid the uniform "five tiers"
read at the crown level.

A useful rule: **one dominant axis, two or three major limbs, many fine twigs**. The current generator can
produce this, but the default crown path discards it.

### 4.2 Leaves: silhouette before cards

At near distance, a leaf card needs a recognisable outline (needle, broad oval, frond, pad). At mid distance,
a cluster of cards should break the canopy edge. At far distance, a canopy volume should preserve the species
envelope. These are three representations of one descriptor, not three different species.

Avoid a single universal leaf texture. Use a small library of leaf silhouettes selected by descriptor, with
vertex colour and alpha. Test alpha-to-coverage or dithered opacity before committing to expensive
transparency.

### 4.3 Bark: geometry first, texture second

A near tree needs a taper, a root flare and some vertical ridge/plate structure. That can be done with a
low-frequency radial displacement on the trunk mesh and vertex colour variation. A tiled bark texture is a
later enhancement, not the first fix. This keeps the asset budget small and avoids a texture atlas per
species.

### 4.4 Roots and ground: the cheapest realism gain

A tree that meets the ground with a flare, a dark contact band, a little litter and overlapping grass reads as
rooted even at low polygon count. The same is true of fungi: a cap that emerges from litter/moss reads as
growing; a cap sitting on bare terrain reads as a prop. This is a high-leverage, low-risk investment.

### 4.5 Fungi: use the morphology that already exists

The detailed module already distinguishes cap, bracket, coral, puffball and mat. The visual problem is that
the default scene shows one dome-and-stem. The proposal is to:

- make the detailed morphology the default within the existing budget;
- place clusters and substrate-specific forms (bracket on dead wood, mat on damp ground, coral in litter);
- scale fruiting bodies plausibly relative to trees and animals;
- show cap underside/gills only at near distance;
- keep the "fruiting body is not the whole organism" distinction visible in inspection copy.

### 4.6 Species differentiation without colour dependence

Use a signature matrix:

| Channel | Examples | Why it survives distance / colour blindness |
|---|---|---|
| Crown outline | spire, column, umbrella, irregular | Read as silhouette |
| Branch angle | ascending, horizontal, weeping | Read at mid distance |
| Leaf form | needle, broad, frond, pad | Read at near distance |
| Height distribution | understory, canopy, emergent | Read as vertical layering |
| Value | dark conifer vs pale arid scrub | Read without hue |
| Hue | last | Useful but never sole |

### 4.7 Growth and season: be explicit about what is not known

`fungi.build(spec, t)` is a growth parameter, not an age record. A future scene may show a young fruiting body
because the presentation chooses `t`, but it must not label it "three days old" without a record. The same
applies to trees: a sapling is a presentation state unless age/establishment is recorded. Seasonal colour is
deferred until an approved record mapping exists.

---

## 5. Recorded, derived and invented

| Claim | Status | Allowed presentation |
|---|---|---|
| Kingdom (plant/fungi) | Recorded | Must be honoured; no fungus drawn as a plant |
| Growth form / leaf type | Recorded where present | May select a descriptor |
| Height / cover / habitat | Recorded | May scale and place within a declared envelope |
| Species name / lineage | Recorded | Must key identity and variation |
| Specific tree species (e.g. "conifer") | Derived from record if no form given | Label as derived in inspection/provenance |
| Branch count, exact leaf shape, bark colour | Presentation | May vary deterministically; not a biological claim |
| Age / growth stage | Usually not recorded | Do not imply without a record; label illustrative if shown |
| Seasonal leaf change | Not supported by an approved mapping | Do not implement yet |
| Underground mycelium / symbiosis | Not represented | Diagram only, explicitly reconstructed, never in the natural view as fact |

---

## 6. Scalability

The visual pass must remain viable at landscape density.

- **Shared topology per species/LOD.** Do not generate a unique tree mesh per instance. The current cache key
  (lineage + morphology + LOD + variant) is the right model.
- **Three representations, one descriptor.** Near branch/leaf mesh; mid simplified branch + canopy cards; far
  silhouette/impostor. Preserve height, crown width and colour family.
- **Instancing and batching.** Group by geometry/material, not by organism. Avoid one draw call per tree.
- **Alpha discipline.** Leaf cards are the main overdraw risk. Prefer cutout/dither over broad transparency;
  sort only where necessary; measure fill cost on the target device.
- **Budget by tile.** Keep per-tile organism and triangle ceilings; report suppression causes separately.
- **No texture atlas per species.** Use shared vertex-colour palettes and a small leaf-shape library.
- **Ground contact at every LOD.** A far tree must not float; use the same terrain query and a simple skirt or
  base darkening.

Proposed acceptance criteria for a future pass:

**Visual**

- Three plant forms and three fungal forms are distinguishable by silhouette without colour or a label.
- Trunks, roots and fungal bases visibly meet the ground on flat and moderate slopes; no floating props.
- A forest fixture shows at least two vertical layers (canopy and understory/ground cover) and a clearing or
  edge; it does not read as trees on a lawn.
- The fungus/tree/animal scale ratio is internally consistent and stated.
- Near/mid/far representations preserve the species signature and do not pop in silhouette.

**Measured**

- no more than the agreed per-tile triangle/organism ceiling;
- draw calls do not grow linearly with tree count;
- near/mid/far silhouettes preserve height, crown width and species signature within a stated tolerance;
- no visible alpha sorting artifacts in the matched forest fixture;
- deterministic signatures for the same lineage/seed;
- contact check passes on slopes and at the shoreline;
- native frame pacing measured on target hardware, not inferred from a cloud capture.

---

## 7. Dependencies

- The default-vs-opt-in decision (`?flora=1`, `?fungi=1`) must be made explicitly; either path is currently a
  presentation default, not an accepted art direction.
- A stable identity key and LOD contract shared by near/mid/far geometry; the existing cache key is a good
  starting point but needs production evidence.
- The terrain/ground query used by roots and fungal bases, including slope refusal and shoreline handling.
- A bounded alpha/overdraw policy if leaf cards or cutouts are introduced.
- A record-backed growth/season policy before any age or seasonal appearance is labelled as biology.
- A matched measurement on target hardware; the existing budgets are construction rules, not native frame
  evidence.

## 8. Unresolved questions

1. Which module is intended to be canonical: the pipe-model flora or the crown vocabulary? The repository
   currently has both, with different quality and cost.
2. Is alpha-card foliage acceptable on the target phone, or must the canopy remain opaque geometry?
3. How much branch wood should be visible through the canopy? Too much reads as winter; too little reads as a
   blob.
4. What is the in-world scale of a "tree" and a "fungus"? The M5 capture shows fungi nearly tree-sized; the
   scale contract is presentation, but it must be internally consistent.
5. Should the natural view show only recorded kingdoms/forms, or may it show representative understory that is
   labelled as representative? The current live page already labels vegetation as presentation.
6. What is the approved seasonal policy, if any? Until it exists, seasonal appearance should remain out of
   scope.
7. Can the detailed fungal module meet the tile budget at landscape density, or is it a near-inspection asset
   only? This needs a matched measurement, not an estimate.
