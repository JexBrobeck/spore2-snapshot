# M6-REP-01 — geographically stable representative identity (open finding, not implemented)

**Status:** open finding and architecture proposal. Nothing here is implemented, and no LOD identity continuity has been measured.

## Finding

Presentation representatives are chosen per resident tile and carry ids of the form `lineage@cell:si:sj:u:v`. Identity therefore survives a walk-back only while the same tiles, the same subdivision and the same selection order recur. When a tile is rebuilt at a different level, or a neighbour's boundary constraint moves a candidate, a representative can change identity without any ecological change. Presentation identity is not model identity.

## Proposal

- **Anchor identity in the model, not the mesh.** A representative's key is `(lineageId, canonicalCellAnchor, ordinalWithinCell)`, where `canonicalCellAnchor` is a quantised position in model-cell units — never tile-local coordinates, tile index or build order.
- **Derive the LOD population from the anchor.** Each band selects representatives by a stable ordering of anchors (hash of lineage and anchor, not array position), so a coarser band is a subset of the finer one rather than an independent draw.
- **Keep the two-band lattice explicit.** With near 40 m and mid 300 m bands, an anchor sits on the canonical geographic lattice of the model cell, defined by the cell's own geographic extent and never by the streaming subdivision or the latitude-selected coarse tile. A coarser band keeps an anchor exactly where it is or omits it; it never rounds an anchor inward. Rounding is therefore a description of an earlier draft, not a permitted behaviour.
- **Separate presentation from ownership.** A representative remains a presentation sample unless LIFE-001 authority allocates a model individual. Stable keys must not be read as population, consumption or identity of a living organism.
- **Test the contract before building it.** Requirement: the same anchor keeps its key across a band change, a rebuild, a walk-back and a save/resume; a coarser band's key set is a subset of the finer band's; and a boundary constraint may move a representative's rendered position while leaving its key unchanged.

## Refinement (Revision 3 review)

- **No horizontal drift across LOD.** A representative retained into another band keeps its canonical anchor exactly. A coarser band may keep it or omit it; it must not round the anchor to a coarser lattice, because that would move the organism sideways for a presentation reason.
- **Bounded anchor set, nested subsets.** Anchors are only materialised for the resident superset: each coarse tile owns a bounded quota of anchor slots, and the fine band derives its representatives by filtering and ranking that same set rather than drawing independently. A band change therefore replaces the anchor list with a suffix/prefix of itself, not with a new global allocation, and no planet-wide inventory of possible representatives is ever allocated.
- **Ordering is by key, not position.** Rank is derived from the hash of lineage and anchor, so insertion order, tile order and rebuild order cannot reorder the population.
- **Rounding is recorded, never applied silently.** If a band genuinely cannot address an anchor, it reports the anchor as unrepresentable in that band instead of relocating it.

## Not claimed

No implementation, no measurement, no acceptance. VISUAL-005 and M6 are unaffected.

## Reconciliation (R3.1 review)

The earlier "round inward to its own lattice" sentence is withdrawn. It conflicted with the no-horizontal-drift contract: rounding would move a retained representative sideways for a presentation reason, and because the coarse tile a view happens to select depends on latitude and residency, the rounded position would also depend on streaming rather than geography. Anchor buckets are canonical geographic buckets — fixed by model cell extent — so the same anchor exists before and after any residency change. A band that cannot address an anchor reports it as unrepresentable; it does not relocate it. Still unimplemented.
