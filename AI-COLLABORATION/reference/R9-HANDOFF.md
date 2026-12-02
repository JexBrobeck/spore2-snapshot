# Spike 2.5 — independent verification handoff (not an acceptance)

Frozen reference unchanged: `m6-spike2-candidate-5` @ `4eae46f3038c96e2a37bd3a61dcf5859a23d6070`. Exact implementation SHA is in the delivery report; evidence is in `AI-COLLABORATION/renders/m6-spike2/r9/`.

## Reproduce

```
git clone https://github.com/JexBrobeck/spore2-snapshot.git
cd spore2-snapshot && git checkout m6-spike-2-5-scale
node tests/t_m6_spike2_5_fixtures.js
node tests/t_m6_spike2_5_representative_r4.js
python3 -m http.server 8000     # no package.json at repository root
```
`http://127.0.0.1:8000/spike2/live/index.html?site=forest|grass|fungus|mixed|zero`, with `?lat=&lon=`, `?pace=90`, `?bench=1`. Add a cache-buster when reloading: a stale `main.js` has produced misleading numbers before.

## Diagnostic contract

- `fixtures()` → `{available, mixedAvailable, mixedReason, mixedCell, selected{fixture:{cell, eco}}, moduleLoaded}`
- `listTileKeys({after, limit})` → resident keys in insertion order plus `nextAfter`
- `exportRegion(keys | {keys, limit} | number)` → up to 8 keys; per tile `key, anchor, width, depth, segment, holes`, `world{matrix, layout:'column-major', convention}`, `geometry{position (complete), positionCount, positionStride:3, index (complete), indexCount, indexTriangles, complete, arraysTruncated}`, `instances[{representationId, lineage, model, u, v, scale, matrixIndex, matrix}]` read from `InstancedMesh.getMatrixAt` after `updateMatrixWorld(true)`, `instanceCount`, `matricesComplete`, `instanceMatrixLayout`, `correspondence`, `origin`, `projection`, `pose`, `terrain{W,H,metresPerRadian,latScale,nearBandMetres,midBandMetres,sampling,params}`, `requested`, `missing`, `truncatedTiles`
- `sampleTerrain(lon, lat)` — read-only field sample, no simulation advance
- `disposalEvents()` → `{events{category:count}, since, logged, log[≤40], live, listeners}`; `disposeRenderer()` also returns `disposal` and `resolved{sharedGeometryEvents, sharedMaterialEvents}`
- `ownershipGuard()` → per-hole grid validation, `bound{configuration, levelDelta, ratio, maxSeg, exceedsBound, supported}`

## Verified in this revision

Mixed selection now reads `eco` and explicit land eligibility: 10/10 fixture tests, and the browser selects mixed cell 5786 (woody 0.8615, fungal 2.1631) with no forest fallback. Export returns complete 81-vertex/276-index geometry, 46 instance records whose 16-element matrices come from the rendered InstancedMesh in 1:1 order, and read-only sampling. Diagnostics created zero disposal events at load. Shutdown recorded 60 tile geometries, 60 tile materials, 299 instanced meshes, 6 shared geometries, 2 shared materials; 0 tiles and 0 listeners remain, a second shutdown is a no-op and movement is refused. Ownership guard: 36 holes, 0 violations, max 8 segments within the conditional 8× bound.

## Known defects and unexecuted checks

Shared-edge and triangle-interior correctness, matrix and identity continuity, context loss/restoration, native performance, GPU memory release and the production aggregate remain unmeasured; this handoff supplies data, not conclusions. Figures are cloud-browser developer measurements at roughly 3 fps.
