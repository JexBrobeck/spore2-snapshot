# M6-REP-01 — geographically stable representative identity (open finding, not implemented)

**Status:** open finding and architecture proposal. Nothing here is implemented, and no LOD identity continuity has been measured.

## Finding

Presentation representatives are chosen per resident tile and carry ids of the form `lineage@cell:si:sj:u:v`. Identity therefore survives a walk-back only while the same tiles, the same subdivision and the same selection order recur. When a tile is rebuilt at a different level, or a neighbour's boundary constraint moves a candidate, a representative can change identity without any ecological change. Presentation identity is not model identity.

## Proposal

- **Anchor identity in the model, not the mesh.** A representative's key is `(lineageId, canonicalCellAnchor, ordinalWithinCell)`, where `canonicalCellAnchor` is a quantised position in model-cell units — never tile-local coordinates, tile index or build order.
- **Derive the LOD population from the anchor.** Each band selects representatives by a stable ordering of anchors (hash of lineage and anchor, not array position), so a coarser band is a subset of the finer one rather than an independent draw.
- **Keep the two-band lattice explicit.** With near 40 m and mid 300 m bands, an anchor sits on the finest lattice that both bands can address; a coarser band rounds the anchor inward to its own lattice and records the rounding.
- **Separate presentation from ownership.** A representative remains a presentation sample unless LIFE-001 authority allocates a model individual. Stable keys must not be read as population, consumption or identity of a living organism.
- **Test the contract before building it.** Requirement: the same anchor keeps its key across a band change, a rebuild, a walk-back and a save/resume; a coarser band's key set is a subset of the finer band's; and a boundary constraint may move a representative's rendered position while leaving its key unchanged.

## Not claimed

No implementation, no measurement, no acceptance. VISUAL-005 and M6 are unaffected.
