# Module reuse map

**Status:** analysis only. Nothing is modified, forked or copied into production. This document says which R5
modules the laboratory may import, which need a thin adapter, and which must not be reused for its visuals.

Reference: `wp-03c-r5` at `18b5653d98a795f42f05fce1af07d10721cec16f`, files under `spike2/procedural/`.

---

## 1. Reuse verdicts

| Module | Key exports | Verdict | Reason |
|---|---|---|---|
| `fauna-record.js` | `fixtureFor`, `fixtureSpecies`, `FIXTURE_IDS`, `FIXTURE_BODIES`, `anatomyOptionsFor`, `shapeFor`, `shapeKey`, `colourFor`, `contactFor`, `provenanceFor`, `hash32`, `CAPSULE_TRIANGLES`, `CAPSULE_TRIANGLES_ACTUAL`, `costPerOrganism` | **Reuse as-is** | Pure data, no DOM, no clock. Owns the descriptor and provenance the lab must not re-invent. |
| `fauna.js` | `PLANS`, `anatomy(seed, plan, opts)`, `skeletonGeometry`, `boneOf` | **Reuse as-is** | Deterministic from `(seed, plan, mass, shape opts)`. Produces the only authority on bone layout. |
| `rig.js` | `buildRig`, `poseRig`, `connectivity`, `applyIK`, `axialChain`, `poseLocomotion`, `restPose`, `frameAt`, `quatFromEuler`, `quatFromUnitVectors` | **Reuse as-is**, but **do not use `axialChain` as the body axis** | The hierarchy, rest frames and weld proofs are exactly what a surface needs. `axialChain` is a weld classifier, not an ordered path (see §3). |
| `animation.js` | `PLAN_CONTRACTS`, `contractFor`, `planPose`, `gait`, `footfall`, `blend`, `ikTwoBone` | **Reuse as-is** | Per-plan contracts are the shared animation inputs; no representation may supply its own. |
| `fauna-body.js` | `bodyParts(sp, anatomy)`, `skeletonTriangles` | **Reuse as adapter** | Its capsules are the *control* representation and its part roles are the socket map. Its `cost` counts the 48-triangle charge; do not read it as emitted triangles (§4). |
| `fauna-habitat.js` | `validateSweep`, `MAX_STEP`, `MIN_STEP`, `DEFAULT_LAND_MARGIN`, `DEFAULT_MIN_DEPTH` | **Reuse as-is** | The contact/habitat contract. The lab uses it to prove a fixture sits where its contact type says. |
| `fauna-inspect.js` | `VISIBILITY`, `MIN_COVERAGE`, `coverageGate`, `visibilityState` | **Reuse with a lab adapter** | The gate assumes a camera and a subject volume; the lab supplies a fixed camera and must report the same states rather than inventing "visible". |
| `fauna-budget.js` | `planFrame`, `CAUSE`, `BUDGET_POLICY` | **Reuse as reference, not in the first run** | It budgets matrix writes for instanced proxies. A loft writes vertices, not matrices. The lab should reuse the *policy language* (named causes, no silent drop) and measure its own cost, rather than pretend the matrix budget applies. |
| `budget.js` / `flora.js` / `fungi.js` / `settlement.js` / `tilestream.js` | — | **Do not import** | Unrelated to the creature comparison. The habitat backdrop may use `materials.js` colours only. |
| `materials.js` | `PALETTE`, `terrainAlbedo`, `waterAlbedo`, `skyGradient`, `fogDensity` | **Reuse as-is (backdrop only)** | Pure functions; gives the "same world" backdrop without importing a renderer. |
| `hud.js` | `createHud`, `update` | **Do not import** | The lab panel is not a game HUD, and R5 captures already suffer from HUD intrusion. |
| `lab.js` (WP-09 page) | — | **Do not reuse as the lab** | Draws cylinders plus joint balls with per-bone geometry, no fixtures, no body parts (§2). |
| `spike2/live/main.js` | — | **Reference only, do not import** | 3 178 lines of production spike: streaming, flora, fauna admission, HUD, capture hooks. The lab must reproduce the *emission semantics* it needs, not link the file. |

---

## 2. Why the WP-09 lab page is not the control

`spike2/procedural/lab.js` is a useful page and it is where the modules were first drawn. It is not a comparison
instrument:

- its animal block builds `FAUNA.anatomy(SEED + ':fauna', PLAN, {})` directly, with no fixture descriptor, no
  `fixtureSpecies`, no contact type and no provenance;
- it imports `fauna.js` and `rig.js` only — no `fauna-body.js`, so no head shell, eyes, muzzle, feet, tail tip,
  fins or wing membranes; no `fauna-record.js`, so no shape overrides, no colour from diet, no cost model;
- each bone gets `new THREE.CylinderGeometry(r1, r0, joint.length, 6, 1)` and a `SphereGeometry(max(r0,r1)*1.25, 8, 6)`
  ball, each with its own `MeshStandardMaterial`, so the drawn object is a cylinder-and-ball skeleton, not the
  ellipsoid proxy stack the R5 captures show;
- its triangle counter adds the constants `6*4 + 8*6*2` per joint rather than counting index buffers.

A comparison of "cylinders and balls" against "a loft" would answer a question nobody asked and would contradict
the PLAYER-002 diagnosis, which was written from the live captures. The control must be the live emission:
one shared `SphereGeometry(1, 6, 4)`, scaled to `(radius, length/2 + radius, radius)` and oriented along the posed
bone, plus `bodyParts` capsules and one shared quad for membranes, all through `InstancedMesh`.

**Lab consequence.** `representations/capsule.js` reproduces the live emission *semantics* in lab code: same
shared unit sphere, same scale rule, same part list from `bodyParts`, same membrane quads, instanced per
representation. It must not import `main.js`.

---

## 3. `axialChain` is not a body axis

Measured on the pinned modules at pose 0.25:

| Fixture | `axialChain(rig)` |
|---|---|
| quadruped | `spine, chest, neck, head, tail2` |
| biped | `spine, chest, neck, head` |
| hexapod | `spine, chest, neck, head, tail2` |
| fish | `body1 … body12` |
| worm | `body1 … body12` |
| flyer | `spine, chest, neck, head, tail2` |

Two separate problems:

1. **Order.** The list is hierarchy order, not a path. `tail2` follows `head`, so a loft over this list connects the
   head to the tail. `tail1` is missing: it attaches at the pelvis *head*, so `axialChain` calls it an attachment,
   not a weld.
2. **Root direction.** The pelvis is the root and its bone points forward (quadruped: head `z = −0.185`,
   tail `z = +0.026`). The spine continues from the pelvis front, the tail from the pelvis rear. For serpent plans
   the head *is* the root and the body hangs off it, with the snout at `head.head` rather than `head.tail`.

`bodyAxis(rig)` therefore has to be new code in the lab (`axis.js`), not a re-export. See
[REPRESENTATION-INTERFACE.md](REPRESENTATION-INTERFACE.md) §5.1 for the required algorithm and its test cases.

---

## 4. Triangle accounting discrepancy

`fauna-body.js` declares `CAPSULE_TRIANGLES = 48` and reports
`triangles: { capsules: capsules.length * CAPSULE_TRIANGLES, … }`. The renderer's shared sphere emits 36. So for the
quadruped fixture `body.triangles.capsules` reports 576 while the emitted body capsule triangles are 432.

`fauna-record.js` is careful about exactly this (`CAPSULE_TRIANGLES = 48` charged, `CAPSULE_TRIANGLES_ACTUAL = 36`
emitted), but the actual constant is applied to skeleton bones only. **The lab must not sum `body.cost` and a
skeleton actual and call the result emitted.** Emitted triangles are counted from `geometry.index.count / 3` per
representation, and the conservative charge is reported beside them, never merged.

This is a reporting gap, not a rendering defect, and it is out of scope to fix here.

---

## 5. What the lab may borrow from `main.js` as semantics

Read-only reference, reimplemented in lab code:

| Semantic | Where in R5 | Lab use |
|---|---|---|
| Capsule placement | `faunaCapsuleLocal`: midpoint of the posed bone, quaternion from `+Y` to bone direction, scale `(r, len/2 + r, r)` | Control representation |
| Part placement | posed bone frame, offset applied by the bone quaternion, length along the bone | Control representation |
| Contact measurement | `minEmitted` over emitted matrices, `faunaMatrixLowest`, per-region `lows` | Must become a shared anchor (F5) |
| Cache pressure | `FAUNA_GEO_CAP = 24`, LRU, evictions counted separately from residency | Capacity and eviction policy for variant geometry |
| Fixture admission | `fixtureFor` refusal, `derived-fixture` provenance, fixture-only anatomy overrides | Fixture manifest |
| Disposal | `disposeFauna`, `trackDisposal`, `userData.owned = false` for shared geometry | Ownership rules |

---

## 6. Minimal import set for the laboratory

```js
// pure geometry / descriptor layer — no three.js
import * as FAUNA_RECORD from '../../procedural/fauna-record.js';
import { anatomy, PLANS } from '../../procedural/fauna.js';
import * as RIG from '../../procedural/rig.js';
import * as ANIM from '../../procedural/animation.js';
import { bodyParts } from '../../procedural/fauna-body.js';
import { validateSweep } from '../../procedural/fauna-habitat.js';
import { coverageGate, visibilityState } from '../../procedural/fauna-inspect.js';
import * as MAT from '../../procedural/materials.js';
// renderer
import * as THREE from '../../../vendor/three/three.module.min.js';
```

`fauna-budget.js` is deliberately absent from the first run: the matrix budget governs instanced matrices, and the
loft does not write matrices. Reusing it would produce a number that looks like a budget verdict and is not one.

---

## 7. Dependencies the lab imposes on R5 (none change)

| Dependency | Requirement | Current state |
|---|---|---|
| Stable bone names per plan | `head`, `neck`, `chest`, `spine`, `pelvis`, `tail{n}`, `body{n}`, `{id}_upper/lower/foot`, `wing{side}_{humerus,forearm,hand}` | Present and deterministic |
| Stable pose output | `poseLocomotion` → `posed.joints[name] = {pos, tail, quat, parent}` | Present; lab consumes it unchanged |
| Stable part roles | `body`, `neck`, `head`, `muzzle`, `eye`, `foot`, `tail-tip`, pectoral/dorsal/tail fin, wing membrane | Present via `bodyParts` |
| Stable fixture contract | `fixtureFor` total function, `derived-fixture` label, declared anatomy | Present |
| Local three.js | no network import | `vendor/three/three.module.min.js` |

No R5 file needs to change for the laboratory to work. If the lab finds that one does, that is a finding for the
Director, not an edit to make inside the lab branch.

---

## 8. Unresolved

1. `fauna-budget.js` has no analogue for vertex work. Should the lab propose a named policy (a vertex/millisecond
   cap with the same deferral language), or only report measurements?
2. `fauna-inspect.js` needs a subject volume. A loft has one; the current capsule path derives it from proxy
   extents. Should the lab compute the volume from the emitted geometry of each representation, or from a shared
   declared envelope?
3. Is it acceptable for the lab to keep its own copy of the capsule emission (a few dozen lines) rather than
   importing `main.js`? This package assumes yes; the alternative is extracting an emission module from production,
   which is production work and out of scope.
