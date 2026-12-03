# F-B0 — LIVING-GLOBE dry-run conflict inventory (done by the Director, Git analysis only)

**Date:** 2026-12-03. **No code changed, no branch created.** `git merge-tree --write-tree` (Git plumbing).
Takes F-B0 off Freebuff's queue.

## Inputs

| Line | Pin |
|---|---|
| Globe stack tip (M2→M3→M4→M5) | `visual-006-m5-living-planet` `13f407ca6f6ebe1e5cec0d5fe1871afd8dea84d2` |
| Canonical | `main` `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5` |
| FRONTDOOR candidate (the A line) | `integration/frontdoor-001` `e2e24055c56942f9c940f5ad69576a94a8386364` |
| Merge base (both) | `be6c61002f4231f6db05c97392319f75af8c4c7c` (main's first parent) |

The stack is 28 commits past the M1+BOOT successor `2b21e91`.

## Results

| Merge | Textual result |
|---|---|
| `13f407c` into `5011a3c` | **Clean** (exit 0, no conflicts) |
| `13f407c` into `e2e2405` | **Clean** (exit 0, no conflicts) |

**Globe stack delta vs merge base (code):** 31 files, +4,852 / −235: new `vis3d-cache.js`, `vis3d-geo.js`,
`vis3d-geo-worker.js`, `vis3d-nav.js`, `presentation.js`; major changes to `vis3d.js`, `vis3d-surface-core.js`,
`vis3d-surface.js`, `vis3d-loader.js`; 13 new tests (`t_m3_*`, `t_m4_*`, `t_m5_*`, `t_identity_roundtrip`,
`t_lifecycle_populated`, `t_orbit_cycle`, `t_presentation`, `v_locked_orbit`) and `tests/run.js` registration.
**No protected simulation files** (`sim.js`, `saves.js`, `speech.js`, `culture.js`, `clock.js`, `ledger.js`,
`persons.js`, reference planets) are touched.

## Semantic overlap (clean text, so behaviour must be re-verified)

Files changed by **both** the globe stack and FRONTDOOR:

| File | Why it matters | Phase B check |
|---|---|---|
| `vis3d-loader.js` | FRONTDOOR item 14 (3D Switch/Stay, no silent no-op) **and** M5 loader/lifecycle changes | Re-run item 14 and CL-004 behaviour on the merged tree. Fallback message on lost context. |
| `index.html` | M5 adds `presentation.js`, `vis3d-nav.js`, `vis3d-cache.js` script tags; FRONTDOOR adds `frontdoor.js` / `.css` and the `#views` changes | Script order (BOOT-001 contract), `t_loadorder`, `?frame=0` fallback. |
| `frame.js` | Atlas status rail + FRONTDOOR banners/formatter **and** M5 frame changes | Banners still format display text only (1a-3); status rail reads correct state in globe view. |
| `frame.css` | FRONTDOOR view-switcher grid (1a-7) **and** M5 styles | All five view buttons inside the viewport at 1400×850 and 400×850 on the merged tree. |

## Disposition

Phase B can be cut as **one merge of `13f407c` onto the FRONTDOOR merge commit**, matching SPEC-LIVING-GLOBE-001 §4.2
("take the stack whole"). Its acceptance adds the four overlap checks above to the spec's five lifecycle contracts.
The 13 new M-series tests join the model tier on the merged tree. Their expectations come from the stack as it is,
and any failure gets investigated, not edited (REF-POLICY-001).
