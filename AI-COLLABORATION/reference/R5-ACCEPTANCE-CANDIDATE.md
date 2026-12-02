# Spike 2.5 — proposed acceptance candidate (Revision 5)

**This is not an acceptance.** It is a candidate list for independent verification. No self-acceptance is claimed, and the
experimental branch is not merged.

| Area | Evidence | Status |
| --- | --- | --- |
| Allocation normalisation and budget cap | `t_m6_spike2_5_representative_r4.txt` (15 assertions) | source-verified, executed |
| Full-key hashing, lineage vs model | same transcript | source-verified, executed |
| Two-kingdom catalogue, five models | five fixtures in `r5-ecology.json` | executed in browser |
| Corrected category reporting | per-tile sums = planner total = scene recount in all four non-zero fixtures | executed |
| One projection scale | `vertexProbe`, max 0.016 m over sampled vertices | executed, sampled only |
| Longitude wrapping | antimeridian fixture (Rev 4) and wrapped `toLocal` | source-verified |
| Walk-back return | identical pose, keys and 3,234 instances; ground delta 0.0007 m | executed |
| Reset return | identical pose, keys, ground | executed |
| Eviction and instanced disposal | 597 disposals over 480 m (Rev 4); teardown disposes 56/56 tiles, 0 shared | executed |
| Final teardown | `teardown()` accounting | executed |
| Timing separation | separate plan/resolve intervals | source-verified |

## Known defects

1. The **mixed** fixture selector resolves to the same cell as the wooded fixture, so mixed is not a distinct demonstration.
2. Vertex verification is **sampled** (six tiles, last vertex) and is not a global upper bound; shared-edge height
   agreement and triangle-intersection continuity are unmeasured.
3. The 64-subdivision ownership cap is **not proven** sufficient for every admitted hole configuration.
4. Stable organism identity across LOD changes is **not** achieved; identity is deterministic per tile key only.
5. `InstancedMesh` disposal is counted by an event happening, but GPU memory release is not observable here.

## Not executed

Context-loss restore, native performance, production aggregate, triangle-intersection continuity.

## Native reproduction (for Codex)

```
git checkout m6-spike2-scale-candidate   # SHA below
node tests/t_m6_spike2_5_representative.js
node tests/t_m6_spike2_5_representative_r4.js
node tests/t_m6_spike2_5_ownership.js
node tests/t_m6_spike2_5_stream.js
npm start   # serve repository root, then open /spike2/live/index.html
```
Fixtures: `?site=forest|grass|fungus|mixed|zero`, geographic overrides `?lat=&lon=`, accelerated capture `?pace=90`,
benchmark `?bench=1`. Expected HUD: per-category counts sum to the presented total; `selfTest().problems` empty;
`rebaseLog()` shows `disposedByRebase: 0`.
