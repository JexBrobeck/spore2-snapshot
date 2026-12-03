# AOD-002 WP-03c R4 — corrective record (not accepted)

**Branch:** `wp-03c-r4`, parent `81e09358ea9acc7e5ddfe619ad2a3bcb1deba060` (`wp-03c-r3`).
**Scope:** the R4 correction assignment only. No merge, no reference recut, no simulation-rule change, no milestone
acceptance.

R3 and its failed evidence are unchanged. This record supersedes R3's conclusions where it says so, and it keeps the R3
images and measurements exactly as they were filed.

---

## 1. What was wrong, and what changed

### R4.1 — inspection camera: **corrected**

Three separate defects, not one:

1. **Coordinate space.** The ray origin used `targetY - rt.group.position.y` for its vertical coordinate while its
   horizontal coordinates and the camera destination were world-space. On a rebased tile this subtracts the tile
   translation twice and aims the pitch at a point kilometres away. The origin is now built once, in world space, from
   the same terms as the target: `(group.x + lastX, targetY, group.z + lastZ)`.
2. **Occluders.** R3 collected only instanced meshes whose `userData.kind` was a number or began with `fungus:`. That
   excluded the tree canopies and trunks in the subject's own tile — the geometry that filled the failed R3 frames. Every
   opaque scene mesh is now a candidate, excluding only the subject's own meshes and the transparent water plane
   (212 occluders on the grass fixture, against 0 useful ones before).
3. **Verdict.** `blocked: null` meant "no hit among the objects I chose to test", not "visible". The five-state verdict
   in `spike2/procedural/fauna-inspect.js` is now the only judge: `subject-not-found`, `subject-outside-frame`,
   `camera-inside-geometry`, `line-of-sight-obstructed`, `qualified-unobstructed`. A camera clearance volume (instanced
   bounding sphere, tested at the volume centre) answers what a ray cannot.

**Negative control (required).** `inspect(..., { probeOccluder: true })` stands the lens at the centre of the nearest
tall occluder's volume and aims it at the subject. Observed on every fixture:

```
visibility: camera-inside-geometry, qualified: false,
gates: { found: true, framed: true, cameraInside: true, obstructed: true },
blocked: { kind: "2", distance: 2.13, surfaceToCamera: 1.6 },
probe: { kind: "2", radius: 2.14, distance: 3.72 }
```

This is the R3 failure — a camera buried in foliage — reproduced and refused. It is a fixture control, labelled
`negativeControl: true`.

A first attempt at this control silently passed: it placed the lens at a low grass tuft's origin, which encloses and
blocks nothing. The control was wrong, not the verdict, and it was fixed rather than accepted.

### R4.2 — isolated fauna fixtures: **built; terrestrial qualified, aquatic blocked**

`?faunaFixture=<id>` (`?faunaPlan=` accepted only as the R3 spelling, validated identically) now selects a validated
descriptor, not a plan string. `fauna-record.js` exports `FIXTURE_IDS`, `FIXTURE_BODIES`, `fixtureFor`, `fixtureSpecies`.

| id | family | plan | contact | built from |
|---|---|---|---|---|
| `quadruped` | terrestrial-quadruped | quadruped | land | record-derivable |
| `biped` | terrestrial-biped | biped | land | declared (limb count cannot express a stance) |
| `hexapod` | terrestrial-hexapod | hexapod | land | declared |
| `fish` | finned-aquatic | serpent | water | record-derivable (limbs 1) |
| `worm` | limbless | serpent | water | record-derivable (limbs 0) |
| `flyer` | airborne | flyer | air | record-derivable (limbs 3) |

R3's allow-list omitted `fish` and `worm`, so those families were never admitted; an unknown value parsed to `null`,
which was indistinguishable from "no fixture requested". An unknown id now produces a visible banner and
`fixture.refused.reason`, and no fauna is built. Control `C-invalid-fixture.png` records `unicorn` refused with
`unknown fixture id "unicorn"; expected one of quadruped, biped, hexapod, fish, worm, flyer`.

A fixture admits exactly one synthetic representative in the first near tile; it never populates the landscape with its
own species and never depends on a chance lineage admission. It is placed in a searched clearing (no tall occluder within
5 m), recorded as `clearanceSource: fixture-clearing`.

### R4.3 — whole-body terrain contact: **corrected and measured**

Contact is now measured per body region from the matrices that are actually emitted — foot, torso, head, tail, and
appendage (limbs, wings, fins) — not from the skeleton's endpoints and not from the whole-body minimum alone.

| fixture | foot | torso | head | tail | appendage | penetration |
|---|---|---|---|---|---|---|
| quadruped | 0.010 | 0.545 | 0.697 | 0.671 | 0.014 | 0 |
| biped | 0.010 | 1.469 | 1.872 | — | 0.032 | 0 |
| hexapod | 0.010 | 0.161 | 0.204 | 0.181 | 0.003 | 0 |
| flyer (air) | 1.200 | 1.296 | 1.384 | 1.364 | 1.201 | 0 |

The reported R3 **−4.781 m** flyer penetration does not reproduce: the flyer's lowest emitted point is 1.200 m above the
surface and the terrain clearance is 1.200 m. Two things changed: the y coordinate is no longer derived from a
`hover` that was never checked against geometry, and the reported clearance is `lowestEmitted − surface`, not
`y − surface`. Land stance is still feet-only by design: the body is measured and *reported* if it dips, rather than the
whole animal being lifted and the feet left floating.

### R4.4 — habitat-envelope validity: **validator built; aquatic unverified**

`spike2/procedural/fauna-habitat.js` sweeps the whole path at a bounded step (≤ 0.5 m, finer than the body radius),
tests the body footprint (centre + four points at the radius) at every sample, treats unsampleable ground as failure, and
validates a stationary fallback as a zero-length path. `maxGapMetres` is returned as a declared tolerance with the note
that a violation narrower than it can be missed.

Discriminating cases: a 0.6 m invalid strip between two valid coarse probes is caught by the sweep and missed by nine
probes; a valid centre with an overhanging body is rejected; an invalid stationary point is rejected; water rejects land
and land rejects water.

`__live.faunaEnvelope(id)` runs the validator on a resident representative's own walked circle. The fixture animals are
stationary (`radius 0`), so their envelope is a single sample; that is reported as such, not as a swept guarantee.

**Aquatic remains unverified.** The page has no coastal or aquatic site: every selectable fixture (`forest`, `grass`,
`fungus`, `mixed`, `zero`) requires `heightAtCell >= 40`, and the water plane sits at y = 0 while land is at ~155 m. A
`fish` or `worm` fixture therefore finds no water and admits nothing (`A-fish-absent.png`, `A-worm-absent.png`). The
validator exists and is tested against synthetic bathymetry; the rendered aquatic case does not. This is not waived.

### R4.5 — strict animation budgeting: **corrected**

The loop's stop condition required `written > 0`, so the first organism was always admitted however expensive. The
contract is now `spike2/procedural/fauna-budget.js` (`planFrame`), with a declared policy
`hard-matrix-cap;defer-in-order;skip-unaffordable`:

- no write may take the frame above the allowance;
- an organism whose own cost exceeds the whole allowance is `unaffordable`, counted and skipped, never written and never
  allowed to block the queue;
- a candidate that would fit on its own but not after earlier writes stops the frame *at itself*, and the cursor lands on
  it, so it is first next frame;
- zero matrix/zero organism budgets write nothing and name the cause.

Tests cover zero budget, sub-organism budget, exact fit and one over, many high-complexity organisms, fairness under
sustained pressure, immediate recovery, and 500 deterministic cost/allowance combinations asserting the cap.

In the landscape frames the organism cap binds before the matrix cap: 24 animated, 147–198 deferred,
`budgetStopReason: organism-budget`, matrices used 48–704 of 4000.

### R4.6 — anatomy residency: **measured by object identity**

The report now counts live objects, not keys: `residentAnatomyObjects`, `distinctLogicalKeys`,
`duplicateLiveObjects`, `referencedObjectsAbsentFromCache`, `cachedObjectsNotReferenced`, and high-water marks for both
cache occupancy and resident objects.

Pressure run (`__live.faunaPressure(40)`, diagnostic only, no simulation write): cache 1 → 24 (cap), **17 evictions**,
resident objects 1, duplicate live objects 0, **referencedObjectsAbsentFromCache 1**. That one reference is exactly the
case R3's key count could not show: a live record that has been evicted from the LRU map and is still used by a tile.
Disposal is by dropping the last reference; two geometries and two materials are shared and never evicted.

The bound shown is `cache ≤ 24` **and** one live object per resident entry; it is not claimed that the map size alone
bounds residency.

### R4.7 — identity semantics: **stated, no new scheme**

`representativeId` now documents its scope in the module: a tile-scoped presentation representative, compatible with
M6-REP-01's separation of authoritative structures from representatives; `lineage` remains the record's handle;
`individualId` stays null; a renderer eviction is not a death, birth or move. No competing permanent identity was
introduced.

### R4.8 — evidence reproducibility: **harnesses committed**

`tools/fauna-evidence/capture.mjs` and `hash-evidence.mjs` are committed. Raw images and JSON stay outside the repository
(`visual-r4/`, `measurements/r4/`); every image sidecar carries its SHA-256 and every shot's provenance, and the run
manifest lists all of them so the external set can be checked without committing it.

**Correction to the R3 record.** R3 §9 says "the runtime-dependence hypothesis is untested" while R3 §2 says the runtime
hypothesis is refuted. §2 is correct: the tested hypothesis — that the `1738def7`/`58b00dc4` digest difference follows
the Node patch version — was refuted by running the same suite under 24.22.1 and 24.23.0 with the same result. R3 §9's
sentence is superseded here; the R3 file is left unchanged as evidence.

### R4.9 — real landscape: **captured; not qualified**

`visual-r4/B` holds two ordinary first-person frames for each of forest, grass, mixed and a no-fauna forest control, with
`fauna()`/animation state per frame. The fauna is present (24 animated), but no frame gives an unobstructed close view:
the landscape path still presents distant proxies, and no close subject was framed. This set therefore does not
demonstrate credible landscape presentation.

---

## 2. Visual qualification — **failed, not passed**

Set A: 26 images, 17 technically qualified views, 6 occlusion controls (all correctly refused), 2 absent aquatic
fixtures, 1 failure preserved.

| family | qualified / attempted | disposition |
|---|---|---|
| quadruped | 4/5 | `close-side` obstructed after 10 lifts; preserved |
| biped | 5/5 | qualified |
| hexapod | 3/5 | `close-rear` camera-inside; `distant` obstructed; preserved |
| flyer | 5/5 | qualified |
| fish | 0 | no aquatic habitat on any site; not attempted as a fake |
| worm | 0 | same |

**Why this is still a failure.** I inspected every image. The technical gates pass, but the bodies do not read as
credible animals:

- `A-biped-close-side.png`: the torso is a near-spherical four-metre faceted mass on thin legs, with a small stub head.
  It reads as a boulder with legs, not a biped. Body capsules at `bodyBulge 1.4` on a 900 kg fixture dominate the
  silhouette; the legs and neck do not carry the mass.
- `A-quadruped-close-rear.png`: legible as a four-legged body, but small in frame and beetle-like; the head is a narrow
  snout with no visible neck.
- `A-flyer-close-side.png`: the animal is small and partly hidden behind a shrub; the wing membranes are not readable at
  this angle.
- `A-hexapod-medium.png`: six legs are visible, but the body is a flattened blob.

So R4 corrects the *measurement* of the presentation and proves the gates, but it does **not** deliver a visibly credible
fauna presentation. Claiming otherwise would repeat R3's error. Anatomy proportion and pose readability remain the
blocking finding.

---

## 3. Tests and checks actually run

| check | result |
|---|---|
| `node spike2/procedural/wp03c-r4.test.mjs` | **26 passed, 0 failed** |
| `node spike2/procedural/wp03c-r3.test.mjs` | 17 passed, 0 failed (no regression) |
| WORLD-PERSISTENCE-001 R2 supplied package | 27/27 tests, all file checksums verified; archived on `research/world-persistence-001-r2` at `48e0e72` |
| `node tests/t_aod_fauna_live.js` | **22 passed, 0 failed** |
| `node tests/t_aod_fauna.js` | **29 passed, 0 failed** |
| `node --check spike2/live/main.js` | pass |
| fixture capture, Set A | 26 images, 17 qualified, 6/6 controls refused |
| landscape capture, Set B | 8 frames, fauna present, no close subject |
| invalid-id control | refused with explicit reason |

The full 50-suite model gate was **not** run, and no performance or digest measurement was made: Codex owns the digest
and performance qualification, and R4 is a visual/source correction. The two fauna source suites above were run and are
reported as source checks, not as a model-gate pass.

## 4. Changed files

- `spike2/procedural/fauna-record.js` — validated fixtures, identity scope, `fixtureFamily`.
- `spike2/procedural/fauna-budget.js` — new strict per-frame contract.
- `spike2/procedural/fauna-inspect.js` — new five-state verdict.
- `spike2/procedural/fauna-habitat.js` — new swept envelope validator.
- `spike2/procedural/wp03c-r4.test.mjs` — 26 discriminating cases.
- `spike2/live/main.js` — world-space inspection, full occluder set, camera volume, fixture placement/clearing, per-part
  contact, airborne stance, budget integration, object-identity residency, new evidence hooks.
- `tools/fauna-evidence/capture.mjs`, `hash-evidence.mjs` — committed harnesses.

## 5. Unresolved

1. **Anatomy credibility** — proportions (especially the biped torso and the neck/head) and pose readability. Blocking.
2. **Aquatic visual qualification** — no coastal site; a real water tile or basin is required, and the fixture must not
   fake one.
3. **Four failed fixture views** (quadruped close-side; hexapod close-rear, distant) — preserved, not hidden.
4. **Reference digest** `1738def7` → `58b00dc4` — cause still unknown; Codex owns it; no recut.
5. **Landscape close observation** — proxies only; no close subject framed in Set B.
6. **Swept envelope on moving fixtures** — the fixture animals are stationary, so only the zero-length case was
   exercised in the page; the swept case is covered by unit tests and the hook is available for a moving subject.
