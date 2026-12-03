# Creature rendering alternatives

**Scope:** diagnosis and comparison only. R5 is preserved unchanged. No R6, no production integration, no
acceptance.

---

## 1. The observed problem

The R5 fauna is anatomically structured but visually assembled. The record produces a body plan, bone lengths,
joint hierarchy and a gait; the renderer then draws a small set of independent primitives around those bones.
At rest the silhouette is a chain of faceted ellipsoids; in motion the joints articulate, but the surface never
becomes continuous.

The six captures make the failure modes specific:

- **Quadruped:** the torso is a chain of blocks, each leg is a separate tapered block, and the neck/head are
  visibly attached props. It is recognisable, but not organic.
- **Fish:** the axial taper is an improvement over R4, but the body is a faceted slab; the tail fin is a
  rectangular plane and the snout is a separate lump. The silhouette has no fish-like dorsal/ventral flow.
- **Biped:** the upright trunk is a stack of three large masses, the neck is barely visible, and the arms are
  too thin/short to read. It looks like an insect torso on stilts.
- **Hexapod:** the six legs are present, but the body is a small segmented lump and the framing hides the
  articulation.
- **Flyer:** the wing membrane is a flat sheet on one side and a stick-like edge on the other; there is no
  readable wing planform or body streamlining.

The worm is the exception because its anatomy is one continuous tapered axis, and the renderer's ellipsoid
chain happens to approximate that shape closely. That is a useful clue: **the representation works when the
target silhouette is already a chain of ellipsoids.** It fails when the target requires a continuous surface,
a flat or folded appendage, or a readable head.

---

## 2. Why the current renderer produces this result

The evidence is in the R5 source, not inferred from the images.

### 2.1 The body is a list of parts, not a surface

`spike2/procedural/fauna-body.js` builds `capsules` and `membranes`:

- axial volume: one capsule for `pelvis`, `spine` and `chest`;
- a neck capsule;
- a head capsule, optional muzzle, optional eyes;
- one foot capsule per limb;
- a tail-tip capsule;
- pectoral, dorsal and tail fin membranes for finned forms;
- two wing membranes per wing.

Each capsule names a bone, a local offset, a radius and a length. The comment is explicit: one low-poly sphere
proxy per part (`CAPSULE_TRIANGLES = 48`). The renderer's shared geometry is
`THREE.SphereGeometry(1, 6, 4)`, which emits **36 triangles**; the budget charges 48 so it is never optimistic
(`fauna-record.js`). The cost is small because the shape is small.

### 2.2 The rig is articulated but rigid

`spike2/procedural/rig.js` builds a genuine parent-child hierarchy, composes local rest transforms and can
pose a chain without detaching children. It also solves a two-bone leg IK to the ankle. That is real work and
should be preserved.

But the module states its own limits: rotations are swing-only or Euler angles, there is no twist solve and
**no skin weight; a joint rotates about its own head and nothing deforms**. The foot is a rigid extension, and
serpent motion is a travelling yaw wave, not a muscle or skin model.

So the geometry is a set of rigid bodies attached to a correct skeleton. The skeleton is not the problem.

### 2.3 The renderer draws proxies, not a body mesh

`spike2/live/main.js` (and the laboratory) creates an ellipsoid mesh for each bone and places it at the midpoint
of the posed bone, oriented along the bone axis. Body parts add further ellipsoids. The result is a scene of
separate meshes, even when many share geometry.

Distant animals are reduced to two proxy capsules. The cost model distinguishes near skeletal cost from a
fixed far proxy, but it does not preserve a stable identity across that change; R5's own acceptance candidate
says cross-LOD identity is not achieved.

### 2.4 What is genuinely good and should not be thrown away

- deterministic anatomy from `(seed, plan, mass)` with declared allometry;
- plan-specific proportions and shape overrides (`bodyMul`, `girthMul`, `stanceMul`, `headMul`,
  `legRadiusMul`, tail segments, neck multiplier);
- the parent-before-child bone contract and the rig's weld/attachment proofs;
- plan-specific gait contracts and two-bone IK;
- record-derived contact, habitat and inspection gates;
- body-part semantics (head, muzzle, eye, foot, fin, wing) that a mesh generator can consume;
- bounded triangle accounting and shared-geometry caching;
- the principle that the renderer may present a record but may not invent a trait.

The R5 work should be treated as the **control skeleton and descriptor layer** for a new surface, not as a
failed art pass to be discarded.

---

## 3. Alternatives

The options are not mutually exclusive. The table compares what each one actually fixes.

| Approach | Mechanism | What it fixes | Record / variation compatibility | Articulation and contact | Cost | Main risk |
|---|---|---|---|---|---|---|
| **A. Articulated capsule proxies (current)** | Rigid low-poly ellipsoid per bone/part, posed by the rig | Cheap, deterministic, readable limb count at distance | High: consumes existing anatomy directly | Good hierarchy, visible joint gaps, rigid feet | Very low | Assembled look; no surface continuity; flat appendages |
| **B. Continuous procedural body mesh** | Generate one surface around the axial skeleton (lofted rings / swept profile), then attach limbs and head | Seams disappear; body taper, belly/back asymmetry, snout and tail flow become possible | High if topology is shared per plan and driven by bone radii/offsets; topology must not be generated per organism | Needs a skinning or piecewise binding strategy; contact still comes from rig | Medium CPU/build, low runtime if cached | Topology, self-intersection at joints, UVs, hard to vary without remodeling |
| **C. Skeletal deformation and skinning** | Continuous mesh bound to joints with weights; GPU `SkinnedMesh` or CPU deformation | Bending at shoulders, hips, neck, tail; believable motion instead of hinged props | High for shape; weights can be shared per plan and blended by anatomy | Best articulation; feet still need contact solve | Medium-high GPU/CPU; higher complexity | Weight painting, draw cost, mobile limits, overkill if body is rigid |
| **D. Tapered anatomical segments** | Generalized cylinders / elliptical cross-sections along each bone, with blended caps at joints | Removes the "beads on a string" read on limbs, tail and neck; supports elliptical limbs and fins | Very high: maps directly to `r0`, `r1`, bone length | Good; can follow the existing rig with one segment mesh per chain | Low-medium | Still segmented if joints are not blended; limited torso shaping |
| **E. Parametric head and limb construction** | Profile curves for skull/muzzle/jaw, hands/feet/hooves, wing planforms, fin outlines; assembled from a small parameter set | Fixes the weakest readable areas: face, hands, wings, fins, feet | High: parameters come from recorded traits and declared shape overrides | Good if parented to existing joints | Medium (authoring the parameter library) | Parameter explosion; risk of generic or cartoon faces |
| **F. Distance-specific geometry and animation LOD** | Near: skinned/lofted body + extremities; mid: tapered segments; far: silhouette proxy or impostor; animation rate reduced with distance | Keeps one silhouette across distance; controls cost | Requires stable identity and a mapping from descriptor to every representation | Contact only needs near detail; far proxies must not float or change apparent scale | Low at runtime, medium engineering | LOD popping, identity drift, silhouette mismatch |
| **G. Hybrid** | Shared skinned/lofted body per plan + parametric extremities + rigid segment fallback + far proxy | Best quality/cost balance if staged | Best if the descriptor signature keys every representation | Near rig stays authoritative; far proxy is presentation only | Medium | More code paths; must be measured, not assumed |

### 3.1 Why "continuous mesh" alone is not enough

A lofted body without skinning can still look like a rigid mannequin. A skinned body without a good head and
limb vocabulary can still fail the face/hand/wing test. A high-poly body with the current flat lighting and no
contact shadow will still look pasted onto the ground. The likely productive combination is **B + D + E + F**,
with C only where the body actually needs to bend (neck, tail, torso, wing root) rather than a full simulation
rig for every organism.

### 3.2 What not to do

- Do not simply raise the sphere subdivision. A smoother ellipsoid is still an ellipsoid.
- Do not generate a unique topology per organism at runtime; it will break budgets and determinism.
- Do not add fur, feathers or high-frequency surface texture before the silhouette, joints and contact read.
- Do not let a visual shape imply a trait the record does not have (wings implying flight, eyes on eyeless
  taxa, a jaw on a filter feeder, a fin on a limbless non-fish).
- Do not claim cross-LOD identity until a stable visual identity is actually implemented and tested.

---

## 4. Compatibility with existing records and systems

### 4.1 Inputs available today

| Input | Source | Use in a new surface |
|---|---|---|
| Body plan | `fauna.anatomy(seed, plan, mass)`; `PLANS` | Select shared topology and gait contract |
| Mass | record-derived `massFor` | Allometric length/girth scaling |
| Bone head/tail/radii | anatomy bones | Sweep path, cross-section radius, joint placement |
| Limb chains | anatomy `limbs` | Segment meshes and IK targets |
| Tail segments | `tailSegs` | Tail loft and taper |
| Neck multiplier | `neck` | Neck length and curvature |
| Shape overrides | `shapeFor` / `shape` | Torso bulge, girth, stance, head scale, leg radius, muzzle, eyes, fins, wings |
| Diet / form / contact | record | Proportions and posture, not new anatomy |
| Habitat / water / flight level | habitat guards | Placement and contact validation |
| Coverage / occlusion | inspector | Whether the subject is visible enough to judge |
| Budget | `costPerOrganism`, tile budget | Admission and LOD selection |

### 4.2 Invariants a new renderer must keep

1. **Record authority.** A visual part may be derived from a recorded trait, but the renderer may not create a
   simulated capability. If the record says no limbs, no limbs. If it says no eyes, no eyes.
2. **Deterministic variation.** Same `(record, seed, plan, mass, shape)` must produce the same mesh signature.
3. **Stable placement and contact.** Feet/fins/base must use the same ground/water query as the current
   habitat and inspector gates; no visual-only foot offset that disagrees with contact reporting.
4. **Stable identity.** The same organism must not become a different species or colour when it crosses an LOD
   boundary. Identity across LOD is currently unachieved and must be designed, not assumed.
5. **Budget honesty.** Charge what is emitted (or declare a conservative charge), keep build cost separate
   from per-frame cost, and never let the visual pass steal simulation budget.
6. **Cache ownership.** Shared geometry/material caches need exactly-once disposal; resident animals must not
   be evicted by building variants, which R5 observed under diagnostic pressure.
7. **Accessibility and inspection.** Selection must remain possible at every representation; the inspector's
   coverage gate must not be defeated by a new silhouette.

### 4.3 Architectural dependencies

| Dependency | What it must provide | Current state |
|---|---|---|
| Shared body surface | A continuous torso/neck/limb surface generated from the existing bone list | Not present; only per-part ellipsoids |
| Parametric head/appendage kit | Shaped heads, tapered limbs, thickened fins/wings from declared traits | Muzzle/eye/fin parts exist as primitives; no shape vocabulary |
| Deformation model | Either segmented rigid joints with blended caps or a small skinned skeleton | Rig is hierarchical/rigid; no skin weights |
| Identity across LOD | Same species/silhouette/colour at near, mid and far | Unachieved; no tested transition |
| Contact contract | One ground/water query for feet, fins, base and inspector | R5 contact exists; must be shared, not re-derived |
| Budget admission | Per-organism/tile charge for emitted geometry and build cost | Cost accounting exists; not validated for a new surface |
| Cache ownership | Exactly-once disposal; resident animals not evicted by variants | R5 observed eviction under diagnostic pressure |

---

## 5. Preserve or redesign

### Preserve

- `fauna.js` anatomy, allometry, plan specs and deterministic seeded variation.
- `rig.js` hierarchy, rest transforms, weld/attachment proofs, gait/IK interfaces.
- `animation.js` plan contracts and periodic pose math.
- `fauna-record.js` record-to-form mapping, contact/habitat gates, provenance and cost accounting.
- `fauna-body.js` **part semantics** as a descriptor layer, even if its capsules are replaced.
- `fauna-inspect.js` coverage and occlusion gate.
- Shared geometry/cache/instancing strategy and teardown accounting.

### Redesign

- The ellipsoid as the terminal surface for torso, neck, head and limbs.
- Separate head/feet/tail lumps with no blending.
- Two-triangle fin/wing membranes as the final appendage representation.
- Per-bone rigid placement as the only deformation model.
- Near/far representations that share no silhouette or identity.
- The assumption that more capsule subdivisions equal more organic form.

### Open design question

Should the first successor be a **lofted body with rigid parametric extremities** (lower risk, no skinning)
or a **skinned body with a small shared skeleton** (higher ceiling, higher cost)? The comparison laboratory is
designed to answer this with matched evidence rather than argument.

---

## 6. Proposed acceptance criteria for a future creature pass

These are proposals for review, not current gates.

**Silhouette and anatomy**

- For each supported plan, an unfamiliar viewer can name the plan from a neutral silhouette at near and mid
  distance, without a label. Record the exact question and viewer pool; do not set a numeric pass threshold
  until a baseline has been measured.
- The silhouette preserves the declared appendages: limb count, tail segments, neck, fins, wings, eyes only
  where recorded.
- No visible gap, hard seam or detached part at a joint in the neutral three-quarter view.
- Head, feet and wing/fin attachments read as connected masses, not props.

**Contact and motion**

- Foot/ankle contact error is no worse than R5's reported 0.01–0.02 m on land quadrupeds, or the agreed
  successor tolerance.
- No penetration in the contact fixture; flyers hold the declared clearance.
- Gait phase 0 and phase 1 are identical; no seam.
- A dead/stationary animal does not animate; a sick animal's presentation is not invented.

**Budget and lifecycle**

- Emitted triangles, draw calls and build time are reported separately, not merged into one "cost".
- The near representation fits the agreed per-organism and per-tile ceilings; the far proxy has a declared
  triangle and draw-call cost.
- Rebuilding variants cannot evict a resident animal's anatomy without a named, tested policy.
- Shared geometry/material disposal is exactly once; no leak after teardown.

**Identity and evidence**

- Same descriptor + seed produces a byte-identical or hash-identical mesh signature.
- LOD transitions preserve species, colour family and appendage count; if they cannot, the limitation is
  stated and the transition is not called identity-preserving.
- Captures include fixture, seed, plan, mass, camera, light, phase, viewport, renderer and build SHA.

---

## 7. Unresolved questions

1. What is the target visual read: field-guide naturalism, sculptural low-poly, or something more stylised?
   The geometry choice depends on this.
2. Is CPU skinning acceptable on the target phone, or must deformation be GPU-only? No native measurement
   exists for either path.
3. Can one shared topology per plan cover the recorded shape envelope without visible stretching? The current
   shape overrides (0.6–1.8 body, 0.5–1.6 girth, 0.6–1.8 stance, 0.5–2.0 head) are wide.
4. How should aquatic, flying and limbless forms share a system without forcing a vertebrate topology?
5. Does the product need individual identity at a distance, or is a representative silhouette acceptable if
   labelled? This affects LOD identity requirements.
6. Which R5 defects are anatomy defects and which are framing/coverage defects? The hexapod capture is too
   distant to judge, and the biped may be partly a proportion problem rather than a surface problem.
7. What is the actual cost ceiling on the target devices? Existing numbers are cloud-browser and old-build
   measurements; they cannot price a new skinning path.

The comparison laboratory in [VISUAL-COMPARISON-LAB-PROPOSAL.md](VISUAL-COMPARISON-LAB-PROPOSAL.md) is the
proposed way to resolve questions 1–4 before committing to a production redesign.
