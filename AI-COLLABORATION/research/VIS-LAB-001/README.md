# VIS-LAB-001 — isolated visual comparison laboratory, preparation

**Status:** preparation and proposal only. No laboratory code exists, no production module is modified, no R6
fauna revision is started, and no artistic direction is selected.

| Item | Value |
|---|---|
| Base branch | `research/vis-lab-001-preparation`, cut from `research/player-002-artistic-direction` |
| Base commit | `0ce9be2919a489df642f4fc0f399020f5d733f41` (PLAYER-002 package) |
| Diagnostic reference | WP-03c R5 at `18b5653d98a795f42f05fce1af07d10721cec16f` (`wp-03c-r5`) |
| Proposed lab root | `spike2/player-002-lab/` (as named in PLAYER-002 §7; **not created**) |
| Proposal scope | one bounded increment: pure modules + three representations + four-fixture capture matrix |
| Decision owner | Project Owner, informed by the incoming Development Director |

This package answers the nine preparation items in the assignment. It does not implement them.

---

## 1. What this package is and is not

It is a source-grounded engineering proposal: which R5 modules can be reused unchanged, what interface the three
representations must satisfy, how a continuous body surface would be generated without abandoning the articulated
rig, how a build is owned and cancelled, what the fixtures and manifests contain, what must be measured, and how
technical validity is kept separate from subjective judgement.

It is not: a plan to redesign fauna, a recommendation of representation C over B, a visual pass, a performance
claim, or an acceptance. The laboratory's purpose is to produce matched evidence for a decision the Project Owner
makes later, not to make that decision.

**No production merge, simulation-rule change, reference recut, save-schema change or acceptance is authorized by
this branch.** Reviewing this branch is not merge authorization.

---

## 2. Required item → document map

| # | Assignment item | Where |
|---|---|---|
| 1 | Reusable R5 record, rig, animation and contact modules | [MODULE-REUSE-MAP.md](MODULE-REUSE-MAP.md) |
| 2 | Representation interface | [REPRESENTATION-INTERFACE.md](REPRESENTATION-INTERFACE.md) §2–§4 |
| 3 | Minimal continuous-body geometry prototype | [CONTINUOUS-BODY-PROTOTYPE.md](CONTINUOUS-BODY-PROTOTYPE.md) |
| 4 | Limb, neck, head, tail and appendage attachment | [REPRESENTATION-INTERFACE.md](REPRESENTATION-INTERFACE.md) §5 |
| 5 | Matched geometry and pose verification | [REPRESENTATION-INTERFACE.md](REPRESENTATION-INTERFACE.md) §6 |
| 6 | Resource ownership, cancellation and disposal | [RESOURCE-LIFECYCLE.md](RESOURCE-LIFECYCLE.md) |
| 7 | Deterministic fixture and comparison manifests | [FIXTURES-AND-MANIFESTS.md](FIXTURES-AND-MANIFESTS.md) |
| 8 | Performance costs that require measurement | [PERFORMANCE-MEASUREMENT.md](PERFORMANCE-MEASUREMENT.md) |
| 9 | Subjective assessment separated from technical validity | [ASSESSMENT-SEPARATION.md](ASSESSMENT-SEPARATION.md) |

The three candidate directions and the non-leading Claude protocol live in the PLAYER-002 package
([ARTISTIC-DIRECTION-CANDIDATES.md](../PLAYER-002/ARTISTIC-DIRECTION-CANDIDATES.md),
[CLAUDE-EVALUATION-PROTOCOL.md](../PLAYER-002/CLAUDE-EVALUATION-PROTOCOL.md),
[VISUAL-COMPARISON-LAB-PROPOSAL.md](../PLAYER-002/VISUAL-COMPARISON-LAB-PROPOSAL.md)). This package extends that
proposal rather than replacing it.

---

## 3. Source state verified for this preparation

Verified on 2026-12-03 against the pinned worktrees, without a browser:

| Check | Result |
|---|---|
| `R5-fauna` HEAD | `18b5653d98a795f42f05fce1af07d10721cec16f`, clean, on `wp-03c-r5` |
| `player-002-artistic-direction` HEAD | `0ce9be2919a489df642f4fc0f399020f5d733f41`, clean |
| Descriptor → anatomy → rig → pose, headless | runs for all six fixtures, no `three.js`, no DOM |
| Rig welds at pose 0.25 | `connectivity.ok === true` for all six; max weld error ≤ 1.1e-14 m |
| Anatomy determinism | two calls with identical inputs produce identical bone tables, all six fixtures |
| Three.js for a lab page | local vendor copy at `vendor/three/three.module.min.js`; no network import needed |
| Node test runner | `node` is not on this host's PATH; the R5 suites were **not** re-run in this session |

The chain was executed headless with Bun 1.4.2 as a throwaway probe (no file written into either repository). Its
outputs are the measured columns in §4. This is a source-and-arithmetic check, not a render check: nothing was
drawn, and no capture or frame time was produced.

---

## 4. Measured per-fixture baseline (for the manifests)

Measured from the pinned R5 modules: `fixtureFor` → `fixtureSpecies` → `anatomyOptionsFor` + declared fixture
anatomy → `anatomy` → `buildRig` → `bodyParts`. Emitted triangles count the shared geometry the live renderer
actually uses (36 per sphere proxy, 2 per membrane); charged triangles use R5's conservative 48.

| Fixture | Plan | Contact | Joints | Body capsules | Membranes | Charged tris | Emitted tris | Axis stations | Loft tris (predicted) |
|---|---|---|---|---|---|---|---|---|---|
| quadruped | quadruped | land | 19 | 12 | 0 | 1488 | 1116 | 7 | 288 |
| biped | biped | land | 15 | 9 | 0 | 1152 | 864 | 5 | 192 |
| hexapod | hexapod | land | 25 | 14 | 0 | 1872 | 1404 | 7 | 288 |
| fish | serpent | water | 13 | 4 | 4 | 824 | 620 | 13 | 576 |
| worm | serpent | water | 13 | 1 | 0 | 672 | 504 | 13 | 576 |
| flyer | flyer | air | 19 | 10 | 4 | 1400 | 1052 | 7 | 288 |

"Loft tris" is arithmetic for 3 rings per axis segment at 8 radial segments (`48 × (stations − 1)`), not a
measurement. It exists to show the order of magnitude: a continuous axial surface at this ring budget is **cheaper**
in triangles than the proxy stack it replaces, because it removes per-bone sphere caps. Whether it is cheaper in
frame time is exactly what the lab must measure — a loft is one non-instanced draw with per-frame vertex work, and
the proxies are one instanced draw with per-frame matrix work.

Fixture scale is not uniform and must be honoured by framing, not normalised away: `bodyLength` is 1.32 m
(quadruped), 1.74 m / 2.23 m hip height (biped), 0.44 m (hexapod), 4.31 m (fish), 0.56 m (flyer). A single camera
distance cannot frame all six.

---

## 5. Findings that change the laboratory plan

These are the reasons this preparation is not a restatement of the PLAYER-002 sketch. Each is a source fact.

**F1 — There are two different "capsule" renderers, and they are not interchangeable.**
The R5 visual evidence came from `spike2/live/index.html` (`?fauna=1&faunaFixture=…&site=zero`): one shared
`THREE.SphereGeometry(1, 6, 4)` scaled per bone and per body part, emitted through two `InstancedMesh` objects per
tile (`main.js`, `FAUNA_PART_GEO`, `faunaCapsuleLocal`). The separate WP-09 page `spike2/procedural/lab.js` draws
each joint as `CylinderGeometry(r1, r0, length, 6, 1)` plus a `SphereGeometry(…, 8, 6)` joint ball, with a fresh
geometry and material per bone, and no body parts at all. **The control representation must be pinned to the live
path.** A lab built on the WP-09 page would compare against something the R5 evidence never showed.

**F2 — The WP-09 lab page cannot express a fixture.**
`lab.js` imports `flora.js`, `fungi.js`, `fauna.js`, `rig.js`, `materials.js`, `hud.js` — and calls
`FAUNA.anatomy(seed, plan, {})` directly. It does not import `fauna-record.js`, so it has no descriptor, no
`fixtureSpecies`, no contact, no provenance, and it does not import `fauna-body.js`, so it has no head, eyes, feet,
muzzle, tail tip, fins or wings. Reuse from the lab page is limited to camera/orbit/terrain/teardown patterns.

**F3 — `axialChain()` is not a body axis.**
It returns hierarchy order for welded joints: for the quadruped fixture it returns
`['spine','chest','neck','head','tail2']`. A loft over that order would connect the head to the second tail segment
and skip the first. `tail1` is excluded because it attaches at the pelvis *head*, not the pelvis tail, so it is
categorised as an attachment rather than a weld. A continuous surface needs an explicit ordered nose-to-tail path,
derived and tested, not `axialChain()`.

**F4 — Axis direction and topology differ by plan.**
For limbed plans the chain is `pelvis → spine → chest → neck → head`, and the pelvis bone points forward
(quadruped: head `z = −0.185`, tail `z = +0.026`), so the tail branches from the pelvis's **rear** end while the
spine continues from its front. For serpent plans the head is the **root** and `body1…body12` are its children,
with the head bone pointing tailward (`z = 0.50L → 0.44L`). So the snout is `head.tail` for a quadruped and
`head.head` for a fish, and a parent-walk finds the axis for one family and misses it entirely for the other. The
axis must come from traversal of the axial subgraph with the free end resolved per plan.

**F5 — Contact is currently measured from emitted proxy geometry, so it is representation-dependent.**
`main.js` grounds a body with `minEmitted`, computed by `faunaMatrixLowest` over the capsule matrices it is about
to write, and separately over foot parts and membranes. A lofted surface has a different lowest point than the
capsules it replaces. If contact is measured per representation, representation B will sit at a different height
than A in the same scene, and every side-by-side capture is invalid. Contact must be a shared anchor computed once,
or explicitly reported per representation as a measured difference.

**F6 — `fauna-body.js` reports charged triangles, not emitted triangles.**
It exports `CAPSULE_TRIANGLES = 48` and sets `triangles.capsules = capsules.length * CAPSULE_TRIANGLES`, while the
shared sphere emits 36 (`fauna-record.js` keeps both `CAPSULE_TRIANGLES` and `CAPSULE_TRIANGLES_ACTUAL` for the
skeleton only). So a per-part triangle figure taken from `body.triangles` overstates emission. The lab must count
index buffers per representation and report the charge separately.

**F7 — The rig deforms nothing, by declaration.**
`rig.js` states there is no twist solve and no skin weight: a joint rotates about its own head and nothing deforms.
`poseRig` accepts a root translation only. A loft generated in rest space will not follow the spine bend or neck
rotation. The first prototype must therefore re-loft from the posed joints per frame (CPU) or build piecewise
sleeves per bone (rigid), not pretend to be skinned. Skinning is a separate, costlier question for a later lab.

**F8 — A continuous mesh cannot ride the existing instancing.**
Near fauna is one `InstancedMesh` of the shared sphere plus one of the shared quad, per tile. A per-variant loft is
a distinct `BufferGeometry` per descriptor, so it needs either its own mesh per organism (draw calls scale with
organisms) or a merged per-tile geometry. R5's cache is an LRU of 24 anatomy/rig records that already evicts
resident variants under diagnostic pressure; per-variant vertex buffers multiply cached bytes and make ownership
and eviction policy a correctness question, not a tidiness one. See [RESOURCE-LIFECYCLE.md](RESOURCE-LIFECYCLE.md).

---

## 6. The bounded increment proposed

When a window is authorized, the laboratory should be built in three stages, each independently reviewable, inside
`spike2/player-002-lab/` and wired to nothing.

**Stage 1 — pure geometry, no browser (the whole risk is here).**

| File | Contents | Testable headless |
|---|---|---|
| `axis.js` | `bodyAxis(rig)` → ordered nose→tail stations with radii, sockets, and per-plan end resolution | yes |
| `surface.js` | ring/loft generation from stations; parallel-transport frames; caps; tapered limb sleeves | yes |
| `verify.js` | the §6 checks: weld, axis deviation, socket coincidence, appendage count, silhouette proxy, determinism hash | yes |
| `manifest.js` | descriptor canonicalisation + hash, comparison matrix expansion, sidecar builder | yes |
| `lifecycle.js` | arena, `LeakLedger`, cancellation token, build/dispose accounting | yes |

Stage 1 is where the proposal can be falsified cheaply: if `bodyAxis` cannot produce a monotonic, non-degenerate
path for all five plans, the loft approach needs redesign before any pixel is drawn.

**Stage 2 — three representations in one page.** `representations/capsule.js` (pinned to the live path),
`representations/loft.js`, `representations/hybrid.js`; one shared anchor; one camera, light and backdrop table.
No fourth representation, no skinning, no impostors.

**Stage 3 — the capture matrix.** Four fixtures (quadruped, biped, fish, flyer) × three representations × eight
views × four phases, with sidecar JSON and a contact sheet. Full six-fixture matrix only for a shortlist.

**Deliberately excluded:** production wiring, LOD manager, impostors, fur/feather cards, subsurface scattering,
new species, new anatomy, save or model changes, and any acceptance threshold invented before a baseline exists.

---

## 7. Preserve / do not touch

Preserved as the control skeleton and descriptor layer, unchanged, on `wp-03c-r5`:

- `fauna.js` — plan specs, allometry, deterministic jitter;
- `rig.js` — hierarchy, rest transforms, weld/attachment proofs, two-bone IK;
- `animation.js` — per-plan locomotion contracts and periodic pose math;
- `fauna-record.js` — fixture descriptors, form/shape mapping, provenance, cost constants, `hash32`;
- `fauna-habitat.js` — swept habitat validation, contact type, depth/margin/clearance rules;
- `fauna-inspect.js` — coverage gate and visibility verdict;
- `fauna-budget.js` — per-frame matrix budget and deferral policy;
- `fauna-body.js` — **part semantics** as a descriptor layer, even where its capsules are replaced.

Nothing in this package proposes editing any of them. The lab imports them read-only.

---

## 8. What this package does not decide

- Which representation the product should use. Three are proposed as candidates with equal standing.
- Any numeric pass threshold. None can be set before a baseline run.
- Whether skinning is affordable. No native measurement exists, and none is claimed.
- Whether the art direction is Living Atlas, coherent low-poly or stratified diorama.
- Whether flora and fungi join the first comparison. The method transfers; the scope does not automatically.

---

## 9. Checks performed on this package

- Every R5 and PLAYER-002 statement above cites a file and symbol read at the pinned commits.
- The per-fixture table was produced by executing the pinned modules, not by reading constants.
- Relative links resolve within the branch; `git diff --check` passes.
- No file outside `AI-COLLABORATION/research/VIS-LAB-001/` is modified.

Not performed, and therefore not claimed: no lab page was built, no browser was opened, no capture was taken, no
frame time was measured, no subjective panel was run, and the R5 test suites were not re-executed (no `node` on
this host).

---

## 10. Questions for the Development Director

1. Should the first laboratory compare **three** representations (A capsule, B loft, C hybrid) or add segmented
   limbs as a separate row? The hybrid already contains them, but a separate row would isolate their contribution.
2. Should contact be a **shared anchor** (one ground height for all three, from the capsule baseline) or a per
   representation measured value? The first keeps the comparison clean; the second is honest about what each
   representation would actually do in the world.
3. Is the quadruped + biped + fish + flyer shortlist right for the first run, or should the worm replace the flyer
   because it is the one R5 success and therefore the fairest continuity test?
4. Does the Director want the lab to emit a recommendation, or only evidence with a stated cost? This package
   assumes evidence only.
5. Which device class is the cost reference? Without one, the lab can report relative cost and first-frame hitch,
   and must refuse to price target hardware.
