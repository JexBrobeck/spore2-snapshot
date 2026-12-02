# TILESTREAM — integration with the existing M6 terrain authority

AOD-002 §8. Branch `aod-001/surfaces`. Files: `spike2/procedural/tilestream.js`,
`tests/t_aod_tilestream.js`. No renderer, no page change.

## 8.1–8.3 Verdict: it was a second authority, and now it is a proposal layer

**Before this change.** `tilestream.js` kept its own notion of residency (`residentAfter`), its own eviction order
(farthest-first, `maxEvict`) and its own identity (`t|rows r|cols c|row|col`). `spike2/stream.js` — the module the live
page actually drives — also owns residency (`commit(keys)` with an LRU cap) and identity (`c<i>:<j>:L<level>:<si>:<sj>`).
Two modules deciding which tiles exist, with no join between their key spaces, is a competing terrain authority even when
both are individually correct: the page has to choose, and a mismatch is silently unrenderable content.

**After this change.** The authority is unchanged and singular:

| Concern | Owner | `tilestream.js` |
| --- | --- | --- |
| Which tiles exist | `SpikeStream.plan` → `resolve` → `commit` | none |
| Eviction order and capacity | `SpikeStream.commit` (LRU, `maxResident`) | advisory `releases` only |
| Ownership with holes | `SpikeStream.resolve` | not duplicated |
| Geographic identity | cell `(i, j)` + level + sub-index | same numbers, projected into the owner's key |
| Build priority | distance bands, in the owner's own order | ranked proposals, accepted or ignored |

`planFrame` is now explicitly **pure**: it does not mutate the resident array it is given (asserted in check Q), returns
`mode: 'proposal'`, `ownership: 'proposal-only'`, `releaseAuthority: 'SpikeStream.commit'`, and names its previous
`residentAfter` output `projectedResident` (the old name is kept as an alias so nothing breaks). `tilesToBuild` and
`tilesToEvict` keep their names for compatibility but are documented as proposals and advisory releases.

**The mapping is exact, not approximate.** `ownerGrid(tileSize, { W, H })` picks the smallest level `L` whose subcell is
at least as fine as `tileSize`, builds `cols = W·2^L`, `rows = H·2^L`, and `ownerAddress()` returns
`c<cellI>:<cellJ>:L<L>:<si>:<sj>` — byte-identical to `stream.js`'s `keyOf(i, j, lw, lh, si, sj)`. Consequences:

- a tile **is** a subcell of the existing cell quadtree, at a fixed level, so tile edges fall on owner edges and the M6
  seam constraints are inherited rather than re-derived (§8.4);
- canonical geography is untouched: no longitude normalisation beyond the wrap the owner already uses, latitude clamped
  in the same way, and `sj` counts southward because `stream.js` numbers its cell rows from the north pole down;
- a standalone grid (no `{W,H}`) still plans, but `ownerAddress()` returns **null** rather than inventing a mapping.

Check R walks 1,000+ tiles of the aligned grid and asserts every one maps to a distinct owner key of the right shape, and
that the southernmost tile row belongs to the southernmost owner cell.

## The hook the owner must call

```js
import * as TILES from './spike2/procedural/tilestream.js';   // or window.SpikeTilePlan on the UMD page

// `tiles` is main.js's resident Map: the owner's truth. Nothing here writes to it.
const owned = [...tiles.keys()];
const plan = TILES.planFrame({
  camera: { lat, lon }, heading: yaw,
  viewDistance: NEAR_BAND_RADIUS, tileSize: NEAR_TARGET_METRES,
  grid: { W: W, H: H },                       // PlanetSim grid, the authoritative cell count
  resident: owned,
  budgets: { maxBuild: 2, maxEvict: 2, maxResident: 400 },
});

// Join against what the owner actually drew. Only the intersection is renderable.
const drawn = ST.resolve(ST.plan(lon, lat).items).drawn.map((it) => it.key);
const join = TILES.joinWithOwner(plan, drawn);
// join.matched   → owner keys, in priority order, that the page may build first
// join.unmatched → proposals the owner did not produce at this level; the page must not invent terrain for them
```

`joinWithOwner` is the adapter that makes the boundary testable. A proposal is a key, not content: if the owner did not
produce that key, the page has nothing to render and this module must not pretend otherwise.

**What is still missing for a behaviour change, stated plainly.** `stream.js` has no public entry point that admits a
specific key (`plan()` enumerates by band, `commit()` only records keys already planned). So today the realistic
integration is: the owner plans, `joinWithOwner` measures how much of the owner's plan this ranking would have
prioritised, and the page keeps its current build order. Turning `join.matched` into an *admission* path needs one small
addition to `stream.js` (an `admit(keys)` that seeds the resident map with owner-valid keys, or a band parameter), and
that file is outside this assignment's ownership. Until then this is a ranking and diagnostics layer, and the register
should say so.

## 8.6–8.9 Bounded enumeration, measured

`planFrame` enumerates before doing per-tile work, in one of two modes:

- **full** — the estimated candidate count fits in `budgets.maxCandidates` (default 4,096), so every candidate is
  measured and the build/defer/release lists are exact;
- **distance-ordered** — rows are visited nearest-first in latitude and columns nearest-first in longitude, and
  enumeration stops when the admission cap fills or the next row's nearest point is outside the hysteresis band. Work is
  `O(cap + rows)`, not `O(tiles in the disc)`.

Measured with `viewDistance = 4000 m`, `tileSize = 2000 m`, `maxCandidates = 4096`, resident empty:

| camera latitude | before (candidates) | after (enumerated) | mode |
| --- | --- | --- | --- |
| 0° | 98 | 77 | full |
| 60° | 126 | 113 | full |
| 80° | 260 | 175 | full |
| 89.5° | 4,634 | 3,530 | distance-ordered |
| 89.9° | 17,441 | 4,096 | distance-ordered |
| 89.99° | 15,751 | 4,096 | distance-ordered |

The old planner never exceeded the 60,000 hard ceiling, so this is a cost and bound improvement rather than a crash fix:
at 89.9° it measured 17,441 tiles per frame (each with a `tileBounds` call) to propose 40. The new planner stops at the
cap. Near-polar enumeration is now bounded by the admission cap, and the deferral mechanism drains the rest across
frames as resident tiles move the frontier outward (§8.10, §8.11).

The camera's own tile is admitted first, is never in the advisory release list, and is always present in
`projectedResident` (§8.9). Releases are computed from the **resident set**, not from enumerated candidates, so a tile
that drifted out of the ring is still releasable — the old code could only release tiles it happened to enumerate.

## 8.13 Anti-churn

Hysteresis is unchanged in intent and now applies to every resident: release requires `distance > viewDistance ×
evictFactor` (default 1.25), while admission only wants `distance ≤ viewDistance`, so a tile in the band is neither
released nor rebuilt. `createPlanner()` is a diagnostics driver (not an authority) that records proposals per key and
reports `{ frames, builds, distinctBuilt, rebuilds, churnRate, releases, worst }`.

Measured, check T: 480 frames, ~600 m east and 50 m north per frame (~289 km total), 3,000 m view, owner-aligned grid —
**598 tiles, 598 builds, 586 advisory releases, 0 rebuilds, churnRate 0**. Returning to a visited place (check U)
regenerates a byte-identical plan; the antimeridian and 85° frames (check V) are finite, deterministic and inside the cap.

## Tests

`node --check spike2/procedural/tilestream.js` — clean.
`node tests/t_aod_tilestream.js` — **23 passed, 0 failed** (A–V, including the 16 checks that predate this change, which
still pass unchanged). New: Q proposal-only purity, Q2 owner join, R owner-key bijection, S enumeration bound at four
latitudes with determinism, T 480-frame traversal and churn, U round-trip regeneration, V seam and 85° behaviour.

## Rollback

Nothing outside these two files changed, and no page imports this module yet (`grep tilestream spike2/live/main.js` is
empty), so rollback is a revert of the commit that carries this change:

```
git revert <commit>
# or, before committing:
git checkout -- spike2/procedural/tilestream.js tests/t_aod_tilestream.js
```

No save format, no reference hash, no simulation rule and no canonical geography was touched. `SpikeStream` is
unmodified.

## Unverified

- No browser run: this module still has no page consumer, so nothing here was seen rendering. Browser verification is
  queued with the rest of WP-08.
- The owner-admission path described above does not exist in `stream.js`; the join measures feasibility, it does not
  change what the page builds.
- Enumeration counts are for one grid (`W=144, H=72`, `R=2,500,000 m`). Other `W/H/radius` combinations go through the
  same cap but were not measured.
- `maxCandidates` below ~64 was not characterised; the planner clamps it to 16.
