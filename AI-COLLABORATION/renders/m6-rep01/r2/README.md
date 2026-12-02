# M6-REP-01 Revision 2 — evidence

Branch `m6-rep-01-stable-anchors`, from `872ea2c`. Node and browser evidence are kept separate below.

## Node (mathematical)

`t_m6_rep01_anchors_r2.txt` — 39 passed, 0 failed; Revision 1 still 33 passed; edge suites 10 / 18 / 33.
Fixture uses the real canonical grid (W=144, H=72), a 109,000 × 68,000 m cell, near tiles at nw=4096 and a mid tile at
nw=128 whose rectangle equals a 32 × 32 block of near tiles, so the comparison is equal geography.

Key readings: 31 ids shared by two adjacent near tiles: 0. Canonical→local round trip error: 0.00e+0. Density: 14 anchors
in 442 m² against a target of ~8.3. Candidates: 30 sub-buckets, bounded by area. Mid tile 518 anchors, 518/518 nested in
the near population, horizontal displacement 0. Under simultaneous caps (near 12, mid 6) with 892 and 512 suppressions,
6/6 mid anchors still nested. Antimeridian `i=-1` and `i=143` mint identical ids and positions. High latitude finite.

## Browser (actual rendered evidence)

Page: `spike2/live/index.html?anchors=1&nostart=1` at 1400×850, served from this worktree.

- Initial load: 60 resident tiles, **3,291 anchored instances**, 0 duplicate ids across all resident tiles, 0 rendered
  without a matrix; example tile `c88:50:L8x9:128:255` kept 43 with matrices written.
- After `advance(60)` ×4: 3,304 ids, 0 duplicates.
- After `walkBack(60)` ×4: 3,291 ids, **3,291 of 3,291 retained**, lon/lat displacement 0.
- `screenshots browser-anchors.png`, `browser-anchors-moved.png`.

Not measured in the browser: an explicit near↔mid band transition (LOD swap under camera), eviction/reconstruction of a
tile, and native performance. Those remain Node results only.
