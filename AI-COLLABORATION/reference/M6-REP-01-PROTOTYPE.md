# M6-REP-01 — stable geographic representative identity, prototype

**Branch:** `m6-rep-01-stable-anchors`, from the frozen R3.1 target `d08d5b1`. **Evidence:** `AI-COLLABORATION/renders/m6-rep01/r1/`. Not merged, not the landscape qualification target.

These are presentation representatives. They are not authoritative individuals, not population and not consumption.

## The defect, reproduced first

`representative.js` derives each instance's position from the tile key it was planned for. Two subdivision levels over the same ground therefore produce unrelated points, and there is no identifier at all: 24 fine and 24 coarse instances, **0 records with a stable id**, and **0 of 24** fine points matched a coarse point within 1e-6 in normalized cell coordinates. Nothing could be retained across LOD, a rebuild or a return.

## The contract

`spike2/stable-anchors.js` anchors identity in geography: bucket `(world, cell i, j)`, identity `world|i,j|L<lineage>|S<slot>`, where the slot is a fixed 16×16 dyadic position inside the model cell. Tiles, levels, request order and camera latitude never enter the identity, and no anchor is rounded to a band's lattice.

The population of a bucket is the first `n` entries of a hash-ranked slot list, `n` from recorded cover; a coarser band takes the first `ceil(n × bandShare)` of that same list. Coarse sets are therefore strict subsets, not fresh draws. Position, morphology, rotation and lineage are functions of the anchor, so they survive LOD; only rendered elevation may change, to stay on the current rendered surface.

Allocation is lazy and bounded: only requested cells are planned, per-bucket and total caps apply, cells are processed in canonical `(j, i)` order so request order cannot change what gets truncated, and everything dropped is reported — never relocated.

## Measured results

| Check | Result |
| --- | --- |
| Fine vs coarse (cell 88,50) | 43 anchors vs 6 at share 1/8; coarse is nested in fine |
| Retained across LOD | 6 / 6 keep identity, position, scale, rotation and lineage; **horizontal displacement 0**, scale delta 0 |
| Walk away and return | identical id/position signature, 43 anchors |
| Request order | shuffled cell order gives an identical plan |
| Eviction then rebuild | 0 anchors after eviction; all 43 return with the same ids and positions |
| Rebase | identity and position unchanged |
| Antimeridian | `i = -1` and `i = W-1` agree, `i = W` and `i = 0` agree, the two sides stay distinct, no non-finite values |
| High latitude (row 2) | 29 anchors, all finite and inside the cell |
| Budget pressure | 172 → 100 anchors, 72 suppressed, truncation is the canonical prefix |
| Mixed plant and fungal | 24 plant / 12 fungal anchors, distinct ids, cover share respected |
| Recorded ecology change | 43 → 14 anchors, every survivor previously known, no renumbering |
| Negative controls | changed world: 0 shared ids; altered anchor detected; duplicate identity detected; invalid non-subset rejected |

`tests/t_m6_rep01_anchors.js`: **33 passed, 0 failed**. Edge suites still pass: 10, 18, 33.

## Page hook

`?anchors=1` switches the live page from the tile-keyed planner to this module and exposes `__live.anchorReport()`; without the flag the qualified default path is untouched.

## Limitations

**No browser execution of the hook**, so there is no rendered evidence here: no screenshot, no measured instance matrices, no confirmation that the anchors look right on the mesh. Everything above is mathematical and Node-measured. The anchor quota also uses a presentation budget (`cover × cap`) as a second ceiling beside the physical stem estimate, because the experimental cell is ~9.6e9 m² and the physical estimate saturates for any real cover; that is a presentation decision, stated rather than hidden. Native performance is not measured.

## Revision 2 — geographic ownership and vegetation-scale anchors

Revision 1 mapped anchors with `(si + u)/nw`, which put the same population in every tile of a cell; the audit rejected
rendered continuity. Revision 2 converts canonical to local as `u = a.u*nw - si` and rejects anything outside the owned
rectangle, leaves ownership-hole ground to the nested tile, and uses a canonical **4 m sub-bucket** inside the cell
addressed by index arithmetic, so density is vegetation-scale without a planet-wide inventory.

Membership is a hash threshold rather than a list prefix: an anchor exists in a band when `hash(id) < p`, with `p`
proportional to recorded cover (normalised across lineages) and to the band's density. That makes mid a strict subset of
near regardless of which tile asks, and removes the order dependence a truncated list would have.

Morphology is the anchor's own rotation and scale; retained individuals no longer take the tile-index rotation or the
mid-band 1.9 stand multiplier, which stay with the aggregate representation. World identity is the planet seed
(`w424242`), not the constant `live`.

Measured: Node 39/39, edge suites preserved. Browser: 3,291 anchored instances over 60 resident tiles with 0 duplicate
ids and 0 rendered without a matrix; after walking away and back, 3,291/3,291 ids retained at 0 displacement. Known
limits: no explicit LOD swap, eviction/reconstruction or native performance measured in the browser; a suppressed anchor
is never relocated, but same-position anchors of different lineages are legal and drawn as separate individuals.

## Revision 3 — absolute density, canonical geometry, transition accounting

- **Volume.** `?anchors=2` selects Revision 3; Revision 2 stays on `?anchors=1` so its evidence remains reproducible.
- **Absolute density (A).** Membership is `band density (per m²) × canonical bucket area × recorded cover`, so total cover acts again; relative lineage shares fall out of the same product. Measured: 0.4 cover gives 7.6e-3 eligible/m² against the 8.4e-3 expected within 25%, trace cover is sparse but nonempty, 0.9 cover hits the per-tile cap with 900 kept, and the physical stem estimate is reported separately (it exceeds the presentation cap). Lowering cover 0.9 → 0.2 keeps every survivor at identical position, scale and rotation.
- **Canonical geometry (B).** Buckets come from `cellExtentMetres(planetR, W, H)`, so bucket centres are cell fractions: the same world and region give identical ids and positions regardless of the session's home latitude or local origin, and no scene-projection parameter is read.
- **Transition accounting (C).** `classifyTransition` separates retained, omitted-by-target-band, budget-suppressed, no-longer-eligible and vanished-lineage ids, measured against the new plan built from actual resident tile records. No hysteresis: an anchor the target band does not contain expires at once, and a lineage whose recorded cover has gone cannot be retained.
- **Region allocation (D).** `allocateRegionR3` applies a shared cap over canonically ordered tiles with retained anchors first; two enumeration orders produce the same kept set, and a mid allocation stays nested inside the near allocation while both are capped.
- **Diagnostics (E).** Planned, eligible, admitted, written-matrix and resident-instance counts are separate, and occupancy collisions (legal) are counted apart from duplicate identities (a defect). An independent audit asserts `writtenMatrices === residentInstances` rather than assuming it.
- **Browser (F).** 60 tiles, 143,468 planned candidates, 10,463 eligible, **10,034 written matrices and rendered ids, 0 duplicates**, 1,518 same-bucket cross-lineage collisions. After `advance(60)` twice: 10,806 ids on screen, 10,806 retained, 0 vanished. After `walkBack(60)` twice: 10,034 ids, 10,034 retained, 60 tiles, the original pose. The count is ~22% higher than the qualified planner's 8,195, which absolute cover explains.
- **Not exercised:** near↔mid band swap under camera movement, eviction/reconstruction by object identity, high latitude, antimeridian traversal and budget saturation in the browser. `tests/t_m6_rep01_anchors_r3.js` passes 35/35, Revision 1 33/33 and Revision 2 39/39; the three edge suites pass 10/18/33.

## Revision 4 — corrections for the R3 audit

`planOwnedRegionR4`, `allocateRegionR4`, `classifyTransitionR4`, `auditMatricesR4` and `bucketAreaAt` are the authoritative
path; Revision 3's planner and classifier remain exported only so Revision 3 evidence stays reproducible. The page selects
Revision 4 with `?anchors=2`.

**Membership is current (R4.1).** The retained-id exception is gone: a bucket is admitted only when its hash passes
`bucketProbability(cover, physicalArea(lat), density)`. Retention now merely orders allocation among eligible anchors.
Measured: supply 199 ids from a 0.9-cover plan to a 0.05-cover plan and 9 survive — exactly those whose score still
passes; supply a single id whose score fails and it is absent and the plan is empty. Near→mid with retained ids supplied
drops 199 to 6, all from the mid band's own population.

**Physical area (R4.2).** Canonical bucket area stays 16.000 m² at every latitude; physical area falls 16.00 → 11.31 →
4.14 → 0.28 m² at 0°/45°/75°/89°, matching cos(latitude), and scene area reports the session projection separately. The
same region at 75° keeps identical ids when the session projection changes.

**One classifier (R4.3).** The renderer no longer classifies locally; it snapshots resident identities before disposing
anything, passes that immutable map plus destination evidence into `classifyTransitionR4`, and reports the eight required
categories. Every previous identity receives exactly one. Non-residency is never extinction.

**Shared allocation in the renderer (R4.4).** `updateResidency` now plans every target tile in canonical order under one
candidate-work budget, allocates once across the region with retained-eligible anchors first, distributes admitted anchors
to their owning tiles, and only then builds. A tile with no admitted anchors renders none rather than falling back to a
local population — that fallback was a real defect found while verifying saturation.

**Diagnostics (R4.5).** Buckets enumerated, membership evaluations (counted per lineage, 1,147,744 in the forest fixture),
density-eligible, ownership and habitat rejections, region-admitted, tile and region suppression, matrix writes and resident
instances are all reported separately. Matrix writes and resident ids are collected independently; a deliberate
disagreement between them is detected (test R4.5c), as are duplicate identities.

**Browser (R4.6).** Verified: stationary (8,019 = 8,019 matrices = 8,019 residents, 0 duplicates, 0 mismatches), region cap
400 (400/400/400, 7,619 suppressed) and recovery, 300 m out and back (8,019 → 8,341 → 8,019, final identical, 2 rebases),
eviction and reconstruction (identical 8,019), antimeridian (10,740, no duplicates), 60° north (62 tiles, 0 anchors because
the region records no vegetation). Not verified in the browser: per-category counts for an isolated band change (a rebase
forces a second refresh, so the classifier's last reading mixes two), lineage removal and cover reduction from live
ecology, and native performance.
