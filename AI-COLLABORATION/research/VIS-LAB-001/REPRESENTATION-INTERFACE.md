# Representation interface

**Status:** specification only. No implementation. This is the contract every representation in VIS-LAB-001 must
satisfy, including items 2, 4 and 5 of the assignment.

---

## 1. The one rule

> A representation may decide **how a body is drawn**. It may not decide **what the body is, where it is, or how it
> is posed.**

Everything that could bias the comparison is computed once, outside the representations, and handed to all of them:

| Shared, computed once | Owner | Mutability |
|---|---|---|
| Descriptor (fixture, plan, mass, shape, contact, provenance) | `manifest.js` | frozen |
| Anatomy (bones, radii, limbs, wing) | `fauna.js` | frozen |
| Rig (rest frames, local transforms, weld classification) | `rig.js` | frozen |
| Pose at phase φ | `rig.poseLocomotion` | new object per phase |
| Body axis (ordered nose→tail stations) | lab `axis.js` | derived once per rig |
| Sockets (limb roots, neck, head, tail, appendages) | lab `axis.js` from rig + `bodyParts` | derived once per rig |
| Ground height, contact type, habitat verdict | `fauna-habitat.js`, fixed scene | frozen per fixture |
| Camera, light, backdrop, exposure | `scene-spec.json` | frozen per view |

If two representations disagree about the descriptor, the pose, the ground or the camera, the comparison is void.
The lab must be able to prove they do not.

---

## 2. Descriptor

The descriptor is the fixture record the representations read. It is derived from `fauna-record.js` and adds
nothing the record does not have.

```js
/**
 * @typedef {object} Descriptor
 * @property {string} id            'quadruped' | 'biped' | 'hexapod' | 'fish' | 'worm' | 'flyer'
 * @property {string} plan          'quadruped' | 'biped' | 'hexapod' | 'serpent' | 'flyer'
 * @property {string} contact       'land' | 'water' | 'air'
 * @property {string} seed          fixtureSpecies(id).id, e.g. 'fixture:fish'
 * @property {number} mass          anatomyOptionsFor(sp).mass, kg, derived class
 * @property {object} anatomyOpts   anatomyOptionsFor(sp) + FIXTURE_BODIES[id].anatomy, frozen
 * @property {object} traits        recorded limb level, ends, eyes, reach, tail level, skin
 * @property {string} shapeKey      fauna-record.shapeKey(sp)
 * @property {string} provenance    'derived-fixture'
 * @property {string} hash          canonical hash of every field above (§2.1)
 */
```

Rules:

1. The descriptor is **frozen** before any representation is built.
2. A representation may read the descriptor; it may not add a field, default a missing trait, or infer a capability.
   A fish has no legs because `limbs === 1`; a worm has no eyes because `eyes === 0`; a flyer's wings exist because
   `limbs === 3`. If a representation wants a trait the descriptor does not have, that is a refusal, not a default.
3. `provenance` is displayed in every capture. `derived-fixture` is never hidden.

### 2.1 Canonical hash

```
hash = hash32(JSON.stringify(canonical(descriptor)))
```

`canonical` sorts object keys, formats every number with `toFixed(6)` and removes the `hash` field. `hash32` is the
existing FNV-1a in `fauna-record.js`, reused rather than reimplemented. Two builds that disagree on a descriptor
hash must be treated as different experiments.

---

## 3. Anchor

The anchor is the single object every representation reads for placement. It is produced once per
`(descriptor, phase)` and must be structurally identical for A, B and C.

```js
/**
 * @typedef {object} Anchor
 * @property {object} descriptor
 * @property {object} anatomy        frozen fauna.anatomy result
 * @property {object} rig            buildRig(anatomy)
 * @property {object} posed          poseRig / poseLocomotion output at this phase
 * @property {object} axis           bodyAxis(rig): ordered stations + sockets (§5.1)
 * @property {object} parts          bodyParts(sp, anatomy): declared part semantics
 * @property {object} contact        { kind, groundY, waterY, minDepth, landMargin, clearance, habitat }
 * @property {object} motion         { plan, gait, phase, contract, stride, duty }
 * @property {number[]} origin       world position of the rig root for this capture
 * @property {number} scale          1; no representation may rescale the subject
 */
```

Placement rule: the anchor's `contact.groundY` is the **shared ground height for the fixture**, not a per
representation measurement. A representation reports the difference between its own lowest emitted point and that
shared height; it does not move itself to make the difference zero. This keeps a rendered A/B/C side by side and
turns grounding into a measured quantity instead of a hidden correction (see README finding F5).

---

## 4. Representation interface

```js
/**
 * @typedef {object} Representation
 * @property {string} id                       'capsule' | 'loft' | 'hybrid'
 * @property {string} version                  bumped when emitted geometry changes
 * @property {(d: Descriptor) => object} prepare   validate + derive shape envelope; no allocation of GPU resources
 * @property {(a: Anchor, q: Quality) => Instance} build  allocate and emit geometry for this anchor
 * @property {(i: Instance, a: Anchor) => void} apply     re-pose an existing instance for a new phase
 * @property {(i: Instance) => Stats} stats               emitted triangles, draw calls, objects, bytes
 * @property {(i: Instance) => Check[]} verify            §6 checks, run headless where possible
 * @property {(i: Instance) => void} dispose              release exactly what this instance created
 * @property {(d: Descriptor) => Refusal|null} refuse     named refusal for descriptors it cannot honour
 */
```

`Quality` is a frozen, named tier — `{ id, ringCount, radialSegments, limbSegments, capSegments }` — not a number a
representation chooses. All three representations receive the same tier in a given comparison row, and each
declares which of its own parameters the tier controls. If a tier cannot express a representation, the
representation reports `refuse`, not a silently poorer build.

### 4.1 Instance states

```
declared → prepared → built → applied* → disposed
                 ↘ refused        ↘ aborted
```

- `prepared` allocates nothing disposable.
- `built` owns geometry and materials; from this point `stats` and `verify` are answerable.
- `apply` may be called any number of times with new anchors of the same descriptor; it may not change topology.
- `aborted` means a build was cancelled mid-way. It must leave no geometry registered and no cache entry.
- `disposed` is terminal. A second `dispose` returns `{ alreadyDisposed: true }`, matching R5's `disposeFauna`.

### 4.2 What `apply` must and must not do

| Must | Must not |
|---|---|
| Recompute from the supplied `posed` joints | Read a clock, `performance.now()`, or `Math.random()` |
| Leave topology and buffer sizes unchanged | Rebuild geometry, change triangle count, or re-allocate |
| Be deterministic for the same anchor | Accumulate state between phases (no drift at phase 1 vs 0) |
| Report the lowest emitted point after posing | Move the root to fix contact |

A representation that cannot re-pose without rebuilding must declare `applyStrategy: 'rebuild'` and implement
`apply` as an internal rebuild with the same topology. The lab measures that honestly rather than hiding it.

---

## 5. Attachment contract (assignment item 4)

### 5.1 Body axis

`bodyAxis(rig)` returns an ordered, non-degenerate polyline of stations from the **nose** to the **tail tip**,
plus the sockets that hang off it.

```js
/**
 * @typedef {object} Station
 * @property {string} bone          source joint
 * @property {'nose'|'axial'|'tail'} kind
 * @property {number[]} pos         rest position, metres
 * @property {number} radius        mean of the joint's r0/r1
 * @property {number} r0
 * @property {number} r1
 * @property {number} length        along the axis from the previous station
 */
```

Derivation, in order:

1. Build the **axial subgraph**: joints that are welded to their parent (rest head coincides with the parent's rest
   tail within 1e-9) or attached at a rest offset, excluding any name matching the limb/wing pattern
   `^(hind|front|mid|leg|arm|wing)`.
2. Identify the **nose end**. For a limbed plan the axial chain ends at `head`; the snout is the free end of the
   head bone, which is `head.tail`. For a serpent plan `head` is the root and the snout is `head.head`.
   Resolve by test, not by plan name: the snout is the end of the head bone that is not shared with another axial
   joint.
3. Identify the **tail end**: the most distal axial joint reachable from the pelvis through `tail{n}` names, or, for
   a serpent, the most distal `body{n}`.
4. Produce the path between them by traversal over the axial subgraph. **Do not reverse a parent walk**: for the
   quadruped the parent walk is `pelvis→…→head` and the tail hangs off the pelvis's *rear* (`pelvis.head`), so the
   path is `head … pelvis` then the tail chain; for the serpent the parent walk from `head` yields only `head`.
5. Collapse each bone to stations in path order and reject the result if any consecutive pair is closer than
   1e-4 m, or if the path does not include `head` exactly once.

Required test cases against the pinned R5 fixtures:

| Fixture | Required station order | Stations |
|---|---|---|
| quadruped | `head, neck, chest, spine, pelvis, tail1, tail2` | 7 |
| biped | `head, neck, chest, spine, pelvis` | 5 |
| hexapod | `head, neck, chest, spine, pelvis, tail1, tail2` | 7 |
| fish | `head, body1 … body12` | 13 |
| worm | `head, body1 … body12` | 13 |
| flyer | `head, neck, chest, spine, pelvis, tail1, tail2` | 7 |

If `bodyAxis` cannot produce this order for a fixture, Stage 1 has failed and the loft must be redesigned before any
rendering work begins.

### 5.2 Sockets

A socket is a named attachment point, always expressed **inside a bone's local frame** so it follows the pose
without a second solver. No representation may invent one.

| Socket | Source | Rule |
|---|---|---|
| `limb:<id>` | `rig.joints[id + '_upper']` | position = that joint's `localPos` in its parent's frame; axis = the parent bone's local `+Y` (the limb's rest direction) |
| `neck` | `rig.joints.neck` | welded to chest; the loft passes through it, no separate attachment |
| `head` | `rig.joints.head` | welded or attached at the neck tail; the head shell attaches with a neck collar ring |
| `tail:<n>` | `rig.joints.tail{n}` | first tail attaches at `pelvis.head` (rear), not the pelvis tail |
| `appendage:<role>` | `bodyParts(...).membranes` | bone name + offset + orient + span/chord; a fin or wing is a surface, not a volume |
| `eye:<side>` | `bodyParts(...)` capsule with role `eye` | decorative on the head shell; declares no new trait |
| `muzzle` | `bodyParts(...)` capsule with role `muzzle` | head-front socket; only when the descriptor supports it |

**Attachment rules:**

1. A limb's proximal ring is centred on the socket and its normal is the parent bone's outward direction at that
   offset; the first limb ring may not be larger than 1.6× the socket radius without a declared shoulder/haunch
   swelling.
2. Where a child bone's rest head coincides with the parent's rest tail (a weld), the surface must be **continuous**:
   one shared ring, not two caps. The gap tolerance is 1e-6 m.
3. Where a child attaches away from the parent's tail (a limb root, the first tail segment), the surface must have a
   **declared junction**: a collar ring, a haunch bulge, or an explicit overlap. The junction type is reported in
   the representation's stats, because "how it attaches" is part of what is being compared.
4. Appendages keep the `bodyParts` orientation and span/chord. A representation may thicken a membrane but may not
   change its planform area by more than 10 % without reporting it.
5. An eye is a surface feature. It may not add a socket, change the head silhouette by more than 2 % of head height,
   or appear on an eyeless record.

### 5.3 What the control (A) does today, for reference

| Attachment | A (live capsule path) |
|---|---|
| Limb | one capsule per bone, placed at the posed bone midpoint; a limb root attaches to the side of the chest/pelvis with no blend, which is why a shoulder ball is drawn in the WP-09 page and a visible step remains in the live captures |
| Neck | a capsule per bone with no collar; a big head reads as a separate part |
| Head | `rad(bone) * headScale` capsule plus optional muzzle and eyes |
| Tail | one capsule per tail bone plus a tip capsule; `tail1` starts at the pelvis rear |
| Fin/wing | one double-sided 2-triangle quad per membrane |

The diagnosis in PLAYER-002 §1 is exactly this: correct hierarchy, assembled surface. The interface does not
require A to improve; A is the control.

---

## 6. Matched geometry and pose verification (assignment item 5)

Verification has two jobs: prove the representations were given identical inputs, and prove each representation
actually implements the descriptor. Both run before any image is judged.

### 6.1 Identity of inputs

| Check | Method | Pass |
|---|---|---|
| Same descriptor | compare `descriptor.hash` across A/B/C rows | exact |
| Same anatomy | compare `JSON.stringify(anatomy.bones)` hash | exact |
| Same rig | compare joint count, names, `localPos`, `restQuat` | exact |
| Same pose | compare `posed.joints[name].pos/tail/quat` bitwise | exact |
| Same presentation | camera, light, backdrop, exposure, DPR, viewport from `scene-spec.json` | exact |
| Same ground | `contact.groundY` from one height query | exact |
| Same phase set | `{0, 0.25, 0.5, 0.75}` and rest | exact |

Any mismatch voids the row; the lab reports it as `void-input-mismatch` rather than rendering.

### 6.2 Per-representation geometry checks

| Check | Method | Tolerance | On failure |
|---|---|---|---|
| Rigid weld | for every welded joint, the child station's surface ring centre vs the parent's tail ring centre | ≤ 1e-6 m | fail |
| Axis fidelity | each station centre vs the posed bone segment it came from | ≤ 1e-4 m | fail |
| Socket coincidence | limb/fin/wing/eye socket centre vs the rig's posed attach point | ≤ 1e-6 m | fail |
| Appendage inventory | count emitted limb chains, tail segments, fins, wings, eyes against `bodyParts` + descriptor | exact | fail (invented or missing part) |
| Trait honesty | no eye on `eyes === 0`; no fin on a limbless non-fish; no wing on `limbs !== 3`; no limb on `limbs < 2` | exact | fail |
| Degenerate geometry | no NaN/Inf vertex; no triangle with area < 1e-12 m²; no ring with radius ≤ 0 | zero | fail |
| Self-intersection (near band) | sample-vs-sample distance below 0.25 × local radius outside a declared junction | reported, not gated in the first run | warn |
| Contact delta | `minEmitted − contact.groundY` | reported in metres; target ≤ 0.02 m (R5's measured foot error band) | warn |
| Silhouette preservation | projected convex-hull area vs the control at the same pose and camera | ratio within 0.85–1.20 → pass; outside → reported | warn in the first run |
| Determinism | quantised vertex hash (1e-5 m) over two independent builds | exact | fail |
| Loop seam | vertex hash at phase 0 vs phase 1 | exact | fail |
| Budget | emitted triangles, draw calls, objects, build ms | reported; no threshold before a baseline | report |

`fail` means the representation's row is marked technically invalid and its images are labelled as such. `warn`
means the number is reported and the row stays valid. Silence is not an outcome: every check produces a value.

### 6.3 Determinism hash

```js
// quantise to 0.01 mm, fold into FNV-1a, reuse fauna-record.hash32 on the byte string
signature = hash32(positions.map(v => Math.round(v * 1e5)).join(','));
```

Applied to: rest-pose vertices, each applied phase, and the emitted triangle count. Two builds of the same
`(representation, descriptor.hash, quality.id, phase)` must produce the same signature in the same engine. Across
engines, floating-point differences are expected; the lab compares only within one browser session and reports the
engine.

### 6.4 Verification runs before judgement

Order is fixed:

```
descriptor → anchor → build A/B/C → §6.1 identity → §6.2 geometry → technical verdict
                                                              ↓ (only if valid, or explicitly labelled)
                                                         capture → subjective panel
```

A representation with a `fail` is still captured — hiding a failure would be its own bias — but the capture is
labelled `technically-invalid` in its filename and sidecar, and it is excluded from any "which is better" tally.
See [ASSESSMENT-SEPARATION.md](ASSESSMENT-SEPARATION.md).

---

## 7. How the three candidates implement the interface

| | A `capsule` | B `loft` | C `hybrid` |
|---|---|---|---|
| Body | per-bone sphere proxies + `bodyParts` capsules | one lofted surface along `axis` stations, closed at nose and tail | lofted axial body, per-plan topology |
| Head | capsule + muzzle/eye capsules | lofted head shell from the head socket, plus muzzle/eyes | parametric head shell (profile rings), muzzle/eyes |
| Limbs | one proxy per bone | tapered sleeve per bone, blended cap at each weld | lofted proximal limb, tapered distal sleeve |
| Fins/wings | 2-triangle quad | thickened fin surface, 4–8 triangles | lofted wing root, fin surface |
| Deformation | rigid per bone | `apply` re-lofts from posed stations | re-loft body, rigid distal sleeves |
| Triangles (quadruped, predicted) | 1 116 emitted | 288 axial + limbs | ~420 axial + limbs |
| Draw calls | 2 instanced per tile | 1–2 per organism (no instancing) | 1–2 per organism |
| Known risk | assembled look | ring twist, joint pinch, per-frame CPU cost | more code paths, two failure modes |

Only A is implemented today (in production). B and C are designs, not code; their triangle figures are arithmetic
from §4 of the README, not measurements.

---

## 8. Refusals

The interface is total: a representation either builds or returns a named refusal. It never falls back to another
representation, a default descriptor, or a cheaper quality tier.

| Refusal | When |
|---|---|
| `unsupported-plan` | the descriptor's plan has no topology in this representation |
| `unsupported-contact` | the representation cannot express the fixture's contact type |
| `quality-too-low` | the tier cannot meet the representation's minimum ring count |
| `descriptor-trait-unsupported` | the descriptor carries a trait the representation cannot draw honestly |
| `budget-refused` | a declared hard cap would be exceeded (only if a cap exists) |

Refusals are recorded in the comparison manifest with the reason, so an absent row is explained rather than
mistaken for a failed render.

---

## 9. Dependencies and open questions

**Dependencies**

- `bodyAxis` (new, lab-owned) for both loft representations.
- A shared `scene-spec.json` for camera/light/backdrop/exposure.
- A shared contact anchor, requiring one ground query per fixture (not one per representation).
- Deterministic quality tiers, frozen before the first capture.

**Open questions**

1. Should `apply` for B be allowed to rebuild internally (declared) or must it always update in place? In-place
   re-loft is cheaper but constrains topology; rebuild is simpler and makes the cost honest.
2. Is a 0.02 m contact tolerance the right band, or should it be relative to body length (2 % of `bodyLength`)?
   R5's 0.01–0.02 m was measured on land quadrupeds only.
3. Should the silhouette check use a projected hull (headless, fast) or rasterised alpha IoU (needs the browser)?
   This package proposes hull for Stage 1 and alpha IoU for captures.
4. Does the Director want representation C to be a *combination* of B plus a real second LOD, or only the
   "coherent near + cheaper far" idea expressed as one representation? The interface currently assumes the latter,
   because a true LOD manager is a production concern.
5. Should the eye count as part of the appendage inventory when the descriptor has `eyes = 1` meaning a pair? R5
   draws two eyes for level 1; the manifest must state which reading is authoritative.
