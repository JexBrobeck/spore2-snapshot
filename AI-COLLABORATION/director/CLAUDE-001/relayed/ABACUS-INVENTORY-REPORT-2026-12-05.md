Understood — I'll use your nine-column schema, with retired items marked per the Owner's ruling; the source inventory is already mapped and I'm writing the file now on `abacus/legacy-inventory`, about 15–20 minutes to the commit.

Now correcting the line references to what I just verified.

**Inventory is committed and pushed.**

- **Branch:** `abacus/legacy-inventory` (cut from `bad45ff`)
- **Commit:** `87718b456411ff9d81b257188e49d5a1ed72d7ad`
- **File:** `AI-COLLABORATION/abacus/LEGACY-ACTION-INVENTORY.md`

Your columns, one row per action, 38 rows in four groups: map tools (A1–A15), world/system controls (B1–B12), sheets and views (C1–C12), and a "not a world action" list (D1–D6) so completeness is auditable rather than asserted. Retired per your ruling: **Kill species** (A10), **First cells only** (B5), **Wipe out all life** (B6). **New planet / new barren planet / new solar system / Earth-like reset** stay separate (B7–B11). Migrate: 12 rows. Defer with a question: water level (B2/B3), Earth-like plants (B4), inspire-homes (C10).

Three things the pass turned up that need your eye, not mine:

1. **`data-danger` is not a guard.** Only `data-confirm` arms (four-second second tap, `index.html:433–438`). So Wipe out all life (B6), New planet (B7), New solar system (B10) and Kill species (A10) all mutate on the **first** tap. Retiring A10 and B6 fixes two of four; B7 and B10 are the ones you keep.
2. **Designer displacement is a hidden extinction.** At `MAX_SPECIES = 14` (`sim.js:784`) `designAt` removes the least-share lineage via `noteExtinction(..., 'design', {cap: MAX_SPECIES})` (`sim.js:4857–4866`). A-9 keeps this; the preview must name the lineage that goes.
3. **B5 and B6 remove life without per-lineage extinction records**, unlike A10 which writes them. Whatever survives must not leave the ledger claiming a lineage lives.

Provenance note, since it affects two of your other tasks: the `sp.pop` site is `sim.js:3842–3862` and it is **animal-only** — plants and fungi carry `share` but no `pop`, and a people-split also splits `pop` (`sim.js:2613`). That matters for SETTLE stage D's cross-check and for my HA3-01 writeup, which I'm correcting before I add it.

Still open on my list: the HA3-01 `sp.pop` addition, and the four superseded-by headers. One snag there — `branch-table.md` exists on no branch I can reach (not `main`, not the induction branch, not `research/branch-map-001`, which has `BRANCH-MAP-001/README.md` instead). Point me at the right path, or say you meant `BRANCH-MAP-001/README.md`, and I'll draft that header.
