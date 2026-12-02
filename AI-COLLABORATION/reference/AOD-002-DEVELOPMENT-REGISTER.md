# AOD-002 Development Register

Campaign: procedural content modules, built independently of the renderer.
Governance unchanged: no merge to main, no reference-hash re-cut, no save-schema change,
no self-acceptance. M6-REP-01 R4 (`c3dabc9`) stays CANDIDATE READY FOR AUDIT and is not revisited here.

Status values: NOT STARTED / IN PROGRESS / IMPLEMENTED / IMPLEMENTED — PARTIAL VERIFICATION /
CANDIDATE READY FOR AUDIT / BLOCKED / EXPERIMENTAL / SUPERSEDED / REJECTED BY DEVELOPER.

Branch: `aod-001/surfaces`. Session 2 head: `fd3deb7` (pushed). Session 1 head: `d14fe95`.

## Queues

**A — Implementation.** Unblocked; runs whether or not a browser exists.

| ID | Package | Status | Commit | Evidence |
|----|---------|--------|--------|----------|
| WP-02 | Procedural flora: species descriptors, LOD, wood/leaf split (`flora.js`) | IMPLEMENTED — PARTIAL VERIFICATION | `fd3deb7` | 32 checks. 11 species (7 tree forms, shrub, fern, grass, ground cover); LOD triangles 1,183 > 430 > 142; pairwise species aspect spread 0.25–0.97; 200 trees 322,879 tris in 299 ms |
| WP-03 | Animal anatomy, gait and hierarchical rig (`fauna.js`, `animation.js`, `rig.js`) | IMPLEMENTED — PARTIAL VERIFICATION | `fd3deb7` | 30 rig + 29 fauna checks. Weld error ≤ 2.0e-15 m across 5 plans × 9 phases; rest pose equals anatomy to 1e-9; IK reports unreachable targets without NaN; serpent/flyer get their own contracts |
| WP-04 | Fungal records, morphology, LOD, grounding (`fungi.js`) | IMPLEMENTED — PARTIAL VERIFICATION | `fd3deb7` | 29 checks. Five kinds, per-kind LOD (cap 174/88/4 tris), stand-in aspect drift 0.000, silhouette distance between kinds 0.616–1.492, grounding refusals on water/steep |
| WP-05 | Ground camera, terrain materials, atmosphere (`camera.js`, `materials.js`) | IMPLEMENTED — PARTIAL VERIFICATION | `d14fe95` | 19 checks; 437 rebases, world position bit-identical, naive control drifts 0.815 m |
| WP-06 | Settlement identity, persistence, grounding, lifecycle (`settlement.js`, `budget.js`) | IMPLEMENTED — PARTIAL VERIFICATION | `fd3deb7` | 67 checks. World+site identity, recorded vs regenerated provenance, growth keeps ids, lifecycle reason codes, duplicate/boundary detection, foundation report |
| WP-07 | Tile streaming as a proposal layer; HUD model (`tilestream.js`, `hud.js`) | IMPLEMENTED — PARTIAL VERIFICATION | `fd3deb7` | 23 checks. Enumeration 77/113/175 at 0/60/80°, bounded 4,096 at 89.9°; 480-frame traversal 598 builds, 0 rebuilds; owner-key bijection over 1,000+ tiles |
| WP-09 | Procedural harness page (`procedural/index.html`, `lab.js`) | IMPLEMENTED — PARTIAL VERIFICATION | `fd3deb7` | 12 export checks + rendered in a cloud browser (B-1/B-2) |

**B — Browser verification.** Ordered, independent of A.

| # | Target | Result |
|---|--------|--------|
| B-1 | `?view=wide&seed=aod2&stats=1` | **VERIFIED FIXED.** Ground is now grass/soil/rock/sand/water distinct; palettes are converted sRGB→linear and the sun/sky were cut from 2.35/1.05 to 1.85/0.62. HUD/legend intersection measured at 0 px for 320/480/768/1280 px widths. |
| B-2 | `?view=forest|fungi|fauna|town`, `?ui=0`, 1280×800 | **VERIFIED.** Five captures in `AI-COLLABORATION/renders/aod-002/wp09-lab/`. Measured `renderer.info`: wide 99,217 tris / 46 calls; forest 179,344 / 45; fungi 133,987 / 5; fauna 137,822 / 45; town 80,560 / 5. Arithmetic build totals are reported separately. |
| B-3 | `?seed=` determinism across loads | **QUEUED** — two-load comparison not run; determinism is currently proven at module level only. |
| B-4 | `flora`/`fungi`/`rig` inside `spike2/live/main.js` behind flags | **QUEUED** — source integration not started (WP-02b). |
| B-5 | `tilestream` adopted as `SpikeStream`'s ordered proposal input | **QUEUED** — needs an admission hook in `spike2/stream.js`; ranks and measures today but cannot change build order. |
| B-6 | Camera and materials in `main.js` | **QUEUED** |
| B-7 | HUD model in the real panel | **QUEUED** |

**C — Independent audit.** `M6-REP-01` R4 `c3dabc9` (queued). AOD-002 at `fd3deb7`: ready to submit for source
audit; a fair *visual* audit now has evidence, but the integrated renderer does not exist yet.

**D — Integration.** Not started. Requires B-4/B-5 evidence plus Director authorisation.

## Session 2 — defects the browser found

Everything below was invisible to the module suites and visible in the first screenshot of each view.

1. **Chalk ground.** `materials.js` returns sRGB triples and says the caller converts; `lab.js` uploaded them as
   linear vertex colours. Fixed with one `srgbToLinear()` applied at every colour upload.
2. **Leaf budget overrun.** Thinning divided remaining budget by a fixed 4 triangles per anchor, but needle and
   frond styles emit 3 quads (6 triangles). Alien trees overran their cap. Fixed by deriving the divisor from
   `LEAF_QUADS`; the test asserts budget equality for every species.
3. **LOD shrank trees.** A coarse LOD drops generations without rescaling the ones it keeps. Fixed by sizing the
   first segment against the summed chain, so total reach equals species height at every LOD.
4. **Rig stood animals on their tails.** `poseRig` gave the root joint an identity quaternion, discarding the
   bone's rest orientation; children were all built against that rest frame, so the whole animal rotated 90°.
   Its 29 checks passed because they only compared the hierarchy with itself. Fixed, and a new check asserts the
   rest pose equals `fauna.anatomy()` for every plan.
5. **Settlement measured terrain 1,370 km away.** The harness sampler treated `toGeo`'s *absolute* latitude as an
   offset, displacing every foundation sample by `lat · R`. Fixed to subtract the anchor. Foundation relief for
   40 buildings fell from 3.58 m to 0.035 m, 0 of 40 outside the 0.35 m tolerance.
6. **Stale ES modules.** The static server sends no cache headers and the browser reused a cached `rig.js`, making
   a correct fix look inert. Module URLs now carry `?v=` build tags.

## Known defects, carried forward

- **Sparse mid/far canopies.** At LOD 1–2 the arid and needle styles keep so few anchors that a tree can still read
  as sticks at 100 m+. LOD-2 leaf size is boosted 2.6×; more is needed.
- **One draw call per bone.** The animal is drawn as one mesh + one joint ball per bone, which is 40 of the 46
  draw calls in animal views. A merged dynamic mesh per plan is the obvious fix; not done.
- **Town wall and outer streets overshoot.** The wall is straight segments across the shelf and the outer street
  ring extends past the buildings; both read as floating ribbons from the town camera.
- **No authoritative world or settlement id in the lab.** `worldId` is the documented default
  (`world:unspecified`) and provenance is `regenerated`, so §7.1/7.2 are satisfied in mechanism, not in data.
- **No skinning.** The rig is welded and hierarchical but bones are rigid capsules; feet slide and IK targets the
  ankle only. Declared approximation, unchanged.
- **`tilestream` cannot reorder admissions.** `spike2/stream.js` exposes no "admit this key" entry point.
- **UMD/ESM split remains** for `settlement.js` and `budget.js`.
- **The lab ground is synthetic** and 520 m across; it is a verification instrument, not recorded geography.

## Next three tasks

1. **WP-02b** — integrate `flora.js` into `spike2/live/main.js` behind `?flora=1`: select species from real
   ecological records, derive model seeds from species + canonical anchor id (never camera), keep the existing
   instanced vegetation as the default fallback, dispose on tile eviction, and keep M6-REP-01 R4 marked as an
   experimental dependency.
2. **WP-03b/WP-04b** — `?fungi=1` and `?fauna=1` in the same renderer using the same anchor and budget rules.
3. **B-4** — browser-verify those flags on the real terrain, then add the `stream.js` admission hook so
   `tilestream` can order builds (B-5).
