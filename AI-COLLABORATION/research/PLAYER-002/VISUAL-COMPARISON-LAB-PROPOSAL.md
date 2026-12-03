# Visual comparison laboratory proposal

**Status:** proposal only. Not implemented. No production integration, no new renderer dependency, no
acceptance.

---

## 1. Purpose

The creature and landscape debates have too many variables: different fixtures, cameras, lighting, LODs,
framing, backgrounds and motion phases. A comparison laboratory isolates the representation choice so that a
reviewer can see what changes when **only the geometry/appearance approach** changes.

The lab is not a game build and not a visual acceptance gate. It is a controlled instrument for answering:

1. Does a continuous body surface read as more living than articulated proxies?
2. Which parts of the silhouette actually drive recognition (torso, head, limbs, tail, fins/wings)?
3. What does each approach cost in build time, triangles, draw calls and LOD complexity?
4. Which approach survives a neutral, unglamorous camera and lighting setup?
5. Which approach can share one descriptor set without inventing traits?

---

## 2. Fixtures

Use the six R5 diagnostic fixtures because they already have declared anatomy, contact type and known visual
failures. The descriptor is identical across representations.

| Fixture | Plan | Contact | Why it is included |
|---|---|---|---|
| Quadruped | quadruped | land | Readable baseline; tests torso/legs/neck |
| Biped | biped | land | Tests upright trunk, arms, neck, head |
| Hexapod | hexapod | land | Tests six-leg layout and body scale |
| Serpent/worm | serpent | water/land | Tests continuous axial taper; current best case |
| Fish | serpent + finned shape | water | Tests snout, fins, tail, aquatic read |
| Flyer | flyer | air | Tests wing planform and membrane thickness |

Do not add new species for the first comparison. The point is to compare representations, not to art-direct a
new creature.

### 2.1 Descriptor

Each fixture is a JSON record containing only declared/derived fields:

```json
{
  "id": "quadruped",
  "plan": "quadruped",
  "seed": "fixture:quadruped",
  "massKg": 60,
  "shape": { "bodyMul": 1, "girthMul": 1, "stanceMul": 1, "headMul": 1, "legRadiusMul": 1 },
  "traits": { "limbs": 4, "tailSegments": 3, "eyes": true, "mouth": "herbivore", "skin": "derived" },
  "contact": "land",
  "provenance": "derived-fixture"
}
```

The lab must display the descriptor and mark derived fields. It must not add a trait to make a representation
look better.

---

## 3. Representations to compare

| ID | Representation | What it is testing |
|---|---|---|
| `capsule` | Current R5 proxy: ellipsoid per bone/part; rigid rig | Control/current baseline |
| `segments` | Tapered generalized cylinders per bone with blended caps; rigid rig | Low-risk improvement without skinning |
| `loft` | One continuous body surface lofted along the axial chain; rigid/segmented limbs | Surface continuity |
| `skinned` | Shared skinned body mesh bound to the rig; parametric head/limbs | Deformation and organic motion |
| `hybrid` | Loft/skinned torso + parametric head/limbs + rigid tapered extremities + far proxy | Best-quality candidate |
| `proxy` | Two-capsule / silhouette impostor at distance | LOD comparison, not a near option |

Every representation consumes the **same anatomy object** and the **same pose function**. The lab must not
give one representation a better camera, light or motion phase.

### 3.1 Explicitly out of scope for the first lab

- Fur/feather cards, subsurface scattering, high-frequency textures.
- New species or new anatomy.
- Full muscle simulation or soft-body physics.
- A production LOD manager.
- Any save/model change.

---

## 4. Controlled scene

### 4.1 Camera

- Neutral three-quarter view, front, side and silhouette.
- Same focal length, distance and subject framing for every representation.
- Subject fills the same fraction of frame; a scale bar and height reference are visible.
- No cinematic depth of field, bloom, vignette or motion blur.

### 4.2 Lighting

- One key light from a fixed direction, one cool sky fill, neutral background.
- Same intensity/colour temperature for every representation.
- Contact shadow on the ground plane (not a full shadow-map beauty pass) so the silhouette is readable.
- A "material-neutral" mode (matte grey) and a "species colour" mode, captured separately.

### 4.3 Background

- Neutral mid-grey studio for silhouette/anatomy comparison.
- One simple habitat backdrop (grass/water/sky) for ecological read, identical across representations.
- No other organisms or props that could distract from the subject.

### 4.4 Motion

- Fixed phase samples: 0, 0.25, 0.5, 0.75.
- Idle/rest pose.
- A short deterministic loop at a fixed timestep; no wall-clock dependence.
- Same gait contract per plan; no representation gets a custom animation.
- A still frame for anatomy, a loop for life.

### 4.5 Scale and contact

- Same ground/water plane and same contact query.
- Foot/fin/base contact shown; a contact marker can be toggled for diagnosis.
- A neutral 1 m/10 m scale bar; no implied real-world size beyond the declared fixture.

---

## 5. Capture matrix

For each fixture × representation:

| View | Purpose |
|---|---|
| Three-quarter, near | Anatomy and surface continuity |
| Front, near | Head/face/limb symmetry |
| Side, near | Torso/neck/tail/fin profile |
| Silhouette | Recognition without material/colour |
| Three-quarter, mid | Read at gameplay distance |
| Far proxy | LOD silhouette and scale preservation |
| Motion frames (4 phases) | Deformation/gait read |
| Habitat backdrop | Ecological integration/contact |

That is 6 fixtures × 6 representations × ~9 views = 324 images per run. That is a lot; the first run can use
four fixtures (quadruped, biped, fish, flyer) and five representations, with the full matrix only for the
shortlist. The lab should generate a contact sheet and keep the raw captures.

Each capture records:

- build SHA, fixture, descriptor hash, representation, view, phase, camera, light, viewport/DPR, quality tier;
- triangle count, draw calls, build time, texture memory if available;
- whether the subject is fully framed and unobstructed;
- renderer/device/browser;
- any errors.

---

## 6. Measurements

### 6.1 Objective

| Measure | Method | Why |
|---|---|---|
| Silhouette area / bounding box | Rasterise alpha, compare to descriptor extents | Detects scale drift |
| Joint continuity | Max visible gap at shoulder/hip/neck/tail in posed mesh | Tests the current failure directly |
| Appendage count | Parse emitted parts + visual check | Ensures no invented/lost limbs |
| Foot/contact error | Same contact probe as R5 | Ensures visual grounding |
| Triangles emitted | Geometry accounting | Budget |
| Draw calls | Renderer info | Budget |
| Build time | CPU timing, warm/cold | Runtime hitch risk |
| LOD silhouette similarity | IoU/area ratio near vs far | Identity/scale preservation |
| Determinism | Hash of geometry signature for same descriptor/seed | Reproducibility |
| Animation loop seam | Pose at phase 0 vs 1 | No visible pop |

### 6.2 Subjective

Use a small, disclosed panel (not a statistical sample):

- **Recognition:** "Which body plan is this?" without label.
- **Living quality:** "Which reads more as a living organism?" (1–7) + why.
- **Anatomy fidelity:** "Which better matches the descriptor?" + what is wrong.
- **Coherence:** "Which looks like it belongs in the same world?" + why.
- **Appeal:** "Which would you want to see in the game?" + why.
- **Cost tradeoff:** after showing the cost, "Would you accept this cost for this improvement?".

Do not ask "Is the capsule bad?" or show the expected answer. Randomise A/B order and hide representation
names until after the judgement.

### 6.3 Acceptance questions (proposed, not gates)

- Does the representation preserve the declared plan and appendages in silhouette?
- Does it remove the visible joint gaps/assembled read at near and mid distance?
- Does it keep contact and scale?
- Does it stay within the agreed budget on target hardware?
- Does it remain deterministic and stable across LOD?
- Does it avoid inventing traits?
- Do viewers recognize it without a label more often than the capsule baseline?

A numeric threshold can be set only after a baseline run; do not invent one now.

---

## 7. Lab structure (future implementation sketch)

A single static page, isolated from production:

```
spike2/player-002-lab/
  index.html
  lab.js
  fixtures.json
  representations/
    capsule.js
    segments.js
    loft.js
    skinned.js
    hybrid.js
    proxy.js
  capture.js
  README.md
```

Query parameters:

```
?fixture=quadruped|biped|hexapod|serpent|fish|flyer
&representation=capsule|segments|loft|skinned|hybrid|proxy
&view=three-quarter|front|side|silhouette|mid|far
&phase=0|0.25|0.5|0.75
&light=neutral|species
&stats=1
```

Rules:

- No imports from production modules that mutate state; read-only descriptors.
- The same anatomy/pose functions for every representation.
- No per-representation camera/light bias.
- No network dependencies beyond the local vendor copy of three.js.
- Every capture writes a sidecar JSON; the page never claims a pass without a saved image.
- The lab is not wired into `index.html`, `spike2/live`, or the build.

---

## 8. Deliverables for an authorized lab run

1. The lab page and fixtures, committed on an isolated branch.
2. A manifest with build SHA, fixture hashes, capture metadata and checksums.
3. Raw captures and contact sheets, including rejected/failed representations.
4. A measurements table with arithmetic and measured costs separated.
5. A short report with strengths and weaknesses of each representation, not only a winner.
6. A decision memo for the Director, explicitly not an acceptance.
7. A list of what the lab did **not** test (native performance, gameplay, accessibility).

---

## 9. Risks and limitations

- **Lab realism:** a neutral studio can make a bad representation look acceptable, or a good one look plain.
  The habitat backdrop and motion captures are required to counter this.
- **Small panel:** 5–10 viewers is diagnostic, not representative. Do not report percentages as population
  estimates.
- **Renderer bias:** a shared three.js scene may favour one approach (e.g. skinning) over another; document
  the renderer and test a fallback.
- **Cost bias:** build-time measurements on one machine do not predict target phones.
- **Residual variables:** topology, material, shader and LOD are not perfectly separable. The lab should
  change one dimension at a time where possible and disclose the rest.
- **No production evidence:** the lab cannot prove integration, streaming, save or gameplay behaviour.

---

## 10. Unresolved questions

1. Which four fixtures are sufficient for the first run? The full six may be unnecessary for a first
   decision.
2. Is a skinned representation feasible in the available renderer without adding a production dependency?
3. Should the lab compare flora/fungi too, or only creatures in the first pass? The same method could compare
   crown vs pipe-model vs detailed fungal geometry.
4. Who is the viewer panel, and how will their prior knowledge be recorded? Developer preference is not a
   player result.
5. What is the target device for the cost comparison? Without it, the lab can compare relative cost only.
6. Does the Director want a recommendation from the lab, or only evidence for a human decision? This proposal
   assumes the latter.
