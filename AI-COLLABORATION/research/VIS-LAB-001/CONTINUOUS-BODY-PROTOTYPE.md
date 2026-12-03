# Minimal continuous-body geometry prototype

**Status:** design only. No geometry code exists. This is assignment item 3: the smallest continuous surface that
can be built from the R5 descriptors without a new anatomy authority, a skinning system or a production
dependency.

---

## 1. Target

Replace one thing: the chain of per-bone ellipsoids along the axial body. Keep the rig, the pose, the descriptor,
the contact contract and the part semantics. Do not add a face, fur, a muscle model, a UV set or an artistic style.

A successful prototype answers a single question at a glance:

> Does a body that is **one surface from snout to tail** read more like an organism than a row of separate
> ellipsoids, at the same proportions, camera, light and pose?

If the answer is "not much", that is a valuable result: it means the failure is proportion, framing or shading,
not surface continuity, and the next increment should not be a mesh rewrite.

---

## 2. Inputs (all existing)

| Input | Source | Use |
|---|---|---|
| Ordered stations with radii | lab `bodyAxis(rig)` | centreline, cross-section sizes |
| Shape envelope | `descriptor.anatomyOpts`, `shapeFor` | torso bulge, girth, stance, head scale |
| Head/neck sockets | `rig.joints.head`, `.neck` | where the head shell attaches |
| Limb sockets | `rig.joints[*_upper].localPos` | where limbs leave the body |
| Tail chain | `rig.joints.tail{n}` | taper continuation |
| Membrane planform | `bodyParts().membranes` span/chord | fins and wings |
| Pose | `poseLocomotion` | station positions per frame |

Nothing is read from the simulation, and nothing is written to it.

---

## 3. Construction

### 3.1 Stations to rings

For an axial path of `N` stations, place `R` rings per segment (`R = 3` at the base tier), so the surface has
`R(N−1)+1` rings. Each station contributes:

- `pos` — the posed bone endpoint on the path (imaginary intermediate rings interpolate between stations);
- `radius` — mean of the station's `r0/r1`, adjusted by `girthMul` and a per-segment taper;
- `frame` — a unit tangent (next station minus previous) and two perpendicular axes.

Cross-sections are ellipses, not circles: the vertical radius is `radius × verticalScale`, the horizontal radius is
`radius × widthScale`, with `verticalScale` and `widthScale` declared per plan and per station class (a torso is
wider than deep; a fish is deeper than wide). This is the cheapest way to get a fish that does not read as a tube,
and it needs no skeleton change.

The first and last rings close with a cap: a fan to a single nose point and a single tail point, so the surface is
closed and a silhouette has no hole. A cap is 8 triangles at 8 radial segments.

### 3.2 Frames without twist

Use **parallel transport**: take the first tangent, build an arbitrary perpendicular, then for each subsequent ring
rotate the previous frame by the minimal rotation taking the previous tangent to the current one
(`quatFromUnitVectors` already exists in `rig.js` and is reusable). This avoids the flipping and candy-wrapper twist
that a naive `up`-vector construction produces when the path bends through vertical, which it does at the neck.

Declared limitation: parallel transport has no notion of "belly down". The prototype pins the frame's vertical axis
to world up where the tangent is not near-vertical (|tangent·up| < 0.95) and falls back to transported frames in
the transition, so a quadruped's back stays up and a fish's flank stays level. A reviewer should expect a small
roll discontinuity where the fallback engages; it is reported, not hidden.

### 3.3 Segments, not a spline

Rings sit at bone bounds, not on a fitted spline. The result is piecewise-linear along the axis with smooth
cross-sections. This is deliberate: it keeps the mesh a direct function of the rig, keeps determinism trivial, and
makes a 3-ring segment enough to show whether continuity helps. A spline can be a later refinement if the
prototype shows the idea is worth it.

### 3.4 Head

Two options, in order of preference:

1. **Head shell (preferred).** A second short loft from the neck collar ring to the snout socket, using the head
   bone's stations, with a larger mid-radius for the cranium and a smaller terminal radius. The muzzle (when the
   descriptor has one) is a third short loft. Eyes stay as small capsule proxies on the head surface — they are
   features, not body, and replacing them is out of scope.
2. **Head capsule (fallback).** Keep the existing `bodyParts` head capsule and attach the neck with a collar ring.
   This is cheaper and still removes the neck/body step, which is one of the observed failures.

Option 1 is the prototype's target; option 2 is the declared degradation if option 1 self-intersects at the neck on
the biped, whose neck multiplier reaches 1.8.

### 3.5 Limbs

Base tier: **tapered sleeve per bone**, reusing the control's placement rule but with a tapered tube rather than a
sphere:

- 6 radial segments, 2 rings per bone, shared cap ring at the weld;
- radius `r` at the proximal end, `r × 0.86` at the distal end (the rig's own `r0/r1` already taper, so this is a
  continuity margin, not a new proportion);
- a shoulder/haunch collar at the socket: one extra ring at `1.3 × socket radius`, which is the junction declared in
  the attachment contract;
- the foot stays a capsule or a short sleeve; it is not a shape problem in the R5 captures, it is a size problem.

This is option D from PLAYER-002 (`Tapered anatomical segments`) applied to limbs only. It is not skinning and it
does not bend; it inherits the rig's rigid articulation exactly.

### 3.6 Fins and wings

Keep the planar membrane for the first prototype, but give it thickness and a curved leading edge:

- a 6-vertex strip (4 triangles) instead of a 2-triangle quad, with the free edge pulled 4 % of chord rearward;
- fin span and chord come from `bodyParts`; a 10 % thickening is allowed and reported;
- wing membranes keep two panels per wing (humerus, forearm) with a shared fold edge at the elbow, so the flapping
  pose does not tear them apart.

A folded, cambered wing is explicitly **not** in the prototype. R5's flyer failure is partly planform and partly
the flat sheet; only the second is addressed here.

---

## 4. Why not skinning yet

| | CPU re-loft (proposed) | GPU skinning |
|---|---|---|
| Rig change | none | weights per vertex, a bind pose, a shared skeleton |
| Determinism | trivial (pure function of pose) | driver-dependent matrix blending |
| Cost | per-frame vertex rebuild, measurable | per-frame GPU work, needs native measurement |
| Failure mode | slow at high organism counts | weight artefacts, mobile limits |
| Reversibility | delete the module | hard to unwind once descriptors carry weights |

The prototype's job is to test whether continuity reads better, not to build the final deformation system. If it
does read better, skinning becomes a funded question with a reason and a measured baseline. If it does not, the
project has avoided a skinning project entirely.

---

## 5. Predicted cost (arithmetic, not measurement)

Base tier: 3 rings per axial segment, 8 radial segments, 2 rings per limb bone at 6 radial segments.

| Fixture | Axial stations | Axial tris | Limb bones | Limb tris | Total body tris (proxy equivalent) | Control emitted tris |
|---|---|---|---|---|---|---|
| quadruped | 7 | 288 | 12 | ~432 | ~720 | 1 116 |
| biped | 5 | 192 | 10 | ~360 | ~552 | 864 |
| hexapod | 7 | 288 | 18 | ~648 | ~936 | 1 404 |
| fish | 13 | 576 | 0 | 0 | 576 | 620 |
| worm | 13 | 576 | 0 | 0 | 576 | 504 |
| flyer | 7 | 288 | 10 | ~360 | ~648 | 1 052 |

(`48 × (stations − 1)` for the axial surface at 3 rings × 8 radial, including caps at 8 triangles each; 36 per limb
bone at 2 rings × 6 radial plus a cap.) The limbs keep roughly the control's cost because a tapered tube at this
resolution is not cheaper than a scaled sphere. The saving is the torso.

**The interesting number is not triangles.** It is that the loft is one draw per organism where the control is one
instanced draw per tile. At 24 organisms the control issues 2 draw calls; the loft issues up to 48. That trade —
fewer triangles, many more draw calls — is exactly the kind of thing the lab exists to measure, and it may well
favour the hybrid rather than the pure loft.

---

## 6. Failure modes and how the prototype reports them

| Failure | Cause | Report |
|---|---|---|
| Axis reversal / folded surface | station order wrong (see `bodyAxis`) | `axis-order-invalid`, no build |
| Ring collapse | radius ≤ 0 after girth scaling on a distal tail station | `degenerate-radius`, clamp + warn, never NaN |
| Joint pinch | two rings at a weld too close together | `ring-spacing` warn with the distance |
| Neck self-intersection | biped with `neck = 1.8`, head shell radius larger than neck | `self-intersection` warn; fall back to head capsule only if declared |
| Belly/back roll flip | parallel transport near vertical tangent | `frame-roll` warn with the angle |
| Cap normal inversion | winding order at the nose cap | visually obvious; the geometry check rejects inverted normals |
| Phase seam | pose at 0 vs 1 differs | `loop-seam` fail |

The prototype never silently repairs a failure into a prettier mesh. A clamp is reported with its input.

---

## 7. What the prototype deliberately does not do

- No facial features, eyelids, teeth, tongue, ears, nostrils.
- No fur, feathers, scales, translucency, subsurface scattering.
- No UVs or texture; vertex colour and flat/smooth shading only.
- No muscle, fat, skin slide, secondary motion or soft body.
- No LOD, impostor or animation retargeting.
- No new species, no new anatomy, no record change.
- No attempt to make any fixture "look good"; the point is comparison at equal treatment.

---

## 8. Bounded implementation sketch

```js
// spike2/player-002-lab/surface.js — pure; no three.js
export function ringsFromAxis(axis, opts)   // → { rings:[{pos, frame, rx, ry}], signature }
export function loft(rings, opts)           // → { positions:Float32Array, indices:Uint32Array, caps }
export function sleeve(stations, opts)      // → tapered limb tube, shared cap ring
export function finStrip(membrane, opts)    // → 6-vertex, 4-triangle planar strip
export function surfaceSignature(mesh)      // → hash32 of quantised positions
```

`ringsFromAxis` and `loft` are where the whole risk sits, and both are testable with no renderer: build the
surface for all six fixtures at four phases and assert station order, ring count, no NaN, no degenerate radius,
weld continuity and a stable signature. That is the Stage 1 gate.

---

## 9. Acceptance for the prototype increment (proposed)

- `bodyAxis` produces the required order for all five plans, tested.
- `loft` produces a closed, non-degenerate surface for all six fixtures at phases 0, 0.25, 0.5, 0.75.
- Weld continuity ≤ 1e-6 m at every welded station; axis deviation ≤ 1e-4 m.
- Signature identical across two builds and across phases 0 and 1.
- Every failure in §6 is either absent or reported with its input.
- Nominal cost is reported for all six fixtures, separated into triangles, observables and draw calls.
- **Not** required: that it looks better. That is the panel's question, not the gate's.

---

## 10. Open questions

1. Should the first prototype loft every plan, or only the axial plans (fish, worm) where R5 already reads
   acceptably? Lofting only the successful case would prove nothing about the failures.
2. Is a 3-ring segment enough to show continuity, or should the base tier use 5? 3 is chosen to keep the
   comparison cheap and to avoid hiding a bad surface behind density.
3. Should the head shell be part of prototype B from the start, or a second step after the torso-only loft is
   measured? The torso-only version is the smallest thing that can be judged, but the head is where R5 fails most
   visibly.
4. How should belly/back asymmetry be authored — a per-plan constant, a shape-override multiplier, or a station
   class table? All three preserve determinism; only the first two stay inside the descriptor.
