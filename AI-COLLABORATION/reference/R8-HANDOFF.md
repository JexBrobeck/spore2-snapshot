# Spike 2.5 — Revision 8 implementation manifest (not an acceptance)

Frozen reference unchanged: `m6-spike2-candidate-5` @ `4eae46f3038c96e2a37bd3a61dcf5859a23d6070`. Exact implementation SHA is in the delivery report.

## Reproduce

```
git clone https://github.com/JexBrobeck/spore2-snapshot.git
cd spore2-snapshot && git checkout m6-spike-2-5-scale
node tests/t_m6_spike2_5_fixtures.js
node tests/t_m6_spike2_5_representative_r4.js
python3 -m http.server 8000     # no package.json at repository root
```
`http://127.0.0.1:8000/spike2/live/index.html?site=forest`; fixtures `?site=forest|grass|fungus|mixed|zero`, `?lat=&lon=`, `?pace=90`, `?bench=1`.

Diagnostics: `fixtures()`, `ownershipGuard()`, `exportRegion(1..3)`, `listeners()`, `selfTest()`, `live()`, `segments()`, `poseSignature()`, `advance(m)`, `walkBack(m)`, `disposeRenderer()`.

## Dispositions

- **A** — the page loads `spike2/fixtures.js` and selection comes from `selectFixtures`; the inline best-cell scan is gone, leaving only candidate construction. The module reports mixed **unavailable** (reason: no eligible cell after excluding the wooded cell); `?site=mixed` therefore shows forest and `mixedAvailable` is false. No mixed fixture is published because none exists.
- **B** — touch-pad handlers now go through the registry; 18 listeners registered, 0 after shutdown; shutdown remains idempotent; movement after it is refused; 128/128 tiles and 629 instances released, 0 shared disposals. Counters for per-event disposal were added after the reported run, so no event totals are claimed.
- **C** — `exportRegion` returns bounded read-only geometry (positions, indices, world matrix), hole masks, origin/projection, pose and instance records with lineage ids. The Revision 7 matrix-equivalence claim is withdrawn: `poseSignature` metrics measured identifier length and scale, not matrices.
- **D** — every hole edge is checked against the real grid: the segment count must be a multiple of the hole denominator. 36 holes checked, 0 violations, max 8 segments. Valid only for the current two-band configuration.

## Unexecuted

Per-event disposal totals, shared-edge vertical agreement, triangle interiors, representative continuity across LOD, matrix equivalence, context restoration, native performance, production aggregate.

All figures are cloud-browser developer measurements; no native qualification.
