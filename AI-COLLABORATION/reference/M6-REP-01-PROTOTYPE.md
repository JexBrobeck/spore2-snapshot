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
