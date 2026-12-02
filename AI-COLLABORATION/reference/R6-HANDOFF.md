# Spike 2.5 — Revision 6 handoff (not an acceptance)

Frozen Revision 5 reference remains `m6-spike2-candidate-5` @ `4eae46f3038c96e2a37bd3a61dcf5859a23d6070`, unchanged.
This revision continues on `m6-spike-2-5-scale`.

## Reproduction

```
git clone https://github.com/JexBrobeck/spore2-snapshot.git
cd spore2-snapshot
git checkout m6-spike-2-5-scale        # or the Revision 6 SHA given in the delivery
node tests/t_m6_spike2_5_representative.js
node tests/t_m6_spike2_5_representative_r4.js
node tests/t_m6_spike2_5_ownership.js
node tests/t_m6_spike2_5_stream.js
python3 -m http.server 8000            # there is no package.json at the repository root
```
Open `http://127.0.0.1:8000/spike2/live/index.html`. Fixtures: `?site=forest|grass|fungus|zero`,
`?lat=&lon=` for geographic overrides, `?pace=90` accelerated capture, `?bench=1` benchmark.

Diagnostics: `__live.selfTest()`, `__live.live()`, `__live.segments()`, `__live.vertexProbe()`,
`__live.poseSignature()`, `__live.advance(m)`, `__live.walkBack(m)`, `__live.clearTiles()`,
`__live.disposeRenderer()`. Expected: `problems: []`, per-category HUD counts summing to the presented total,
`rebaseLog()` showing `disposedByRebase: 0`.

## Known defects

1. The mixed fixture still selects the wooded cell; no distinct mixed environment is demonstrated.
2. Projection is a bounded planar approximation at the home latitude; unrestricted spherical walking is not claimed.
3. The 64-subdivision cap was never stressed (max observed grid 8), so representability is unproven.
4. No negative-control test for the projection verifier.
5. Shared-edge height agreement and triangle-interior continuity unmeasured.
6. Stable representative identity across LOD transitions unimplemented.
7. Context loss/restore, native performance and the production aggregate were not executed.

## Verification status

All measurements here are developer-supplied, from a cloud browser (ANGLE Metal, ~3 fps rAF). Independent native
qualification has not been performed.
