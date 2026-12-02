# Spike 2.5 — Revision 7 handoff (not an acceptance)

Frozen Revision 5 reference unchanged: `m6-spike2-candidate-5` @ `4eae46f3038c96e2a37bd3a61dcf5859a23d6070`.

## Commands

```
git clone https://github.com/JexBrobeck/spore2-snapshot.git
cd spore2-snapshot
git checkout m6-spike-2-5-scale            # exact Revision 7 SHA in the delivery report
node tests/t_m6_spike2_5_fixtures.js
node tests/t_m6_spike2_5_representative.js
node tests/t_m6_spike2_5_representative_r4.js
node tests/t_m6_spike2_5_ownership.js
node tests/t_m6_spike2_5_stream.js
python3 -m http.server 8000                # no package.json exists at the repository root
```
Open `http://127.0.0.1:8000/spike2/live/index.html`; fixtures `?site=forest|grass|fungus|zero`, overrides `?lat=&lon=`, `?pace=90`, `?bench=1`.
Diagnostics: `selfTest()`, `live()`, `segments()`, `negativeControls()`, `vertexProbe()`, `poseSignature()`, `advance(m)`, `walkBack(m)`, `clearTiles()`, `disposeRenderer()`.

## Task dispositions

1. **Fixtures** — module + 9 tests pass; two-pass selection proven including a late-winning candidate. **Not wired into the renderer**: the page still uses its inline selector, so the mixed fixture there remains duplicated.
2. **Projection** — inverse probe corrected to the session scale; three negative controls detected; the auditor's 8× bound is consistent with the observed maximum grid of 8 and is guarded only by a cap check. Shared-edge vertical agreement and triangle interiors unmeasured.
3. **Identity** — stable species ids and per-instance ids; geography, ground and instance identity match on return, but the aggregate instance metric differs by ~6e-7 relative, so matrices are equivalent, not bit-identical. LOD continuity and multi-direction routes unexecuted.
4. **Lifecycle** — listeners actually registered and removed; shutdown idempotent; post-shutdown movement refused; 286/286 tiles cleared, 1,401 instance buffers released, 0 shared disposals. Context loss untested.
5. **Evidence** — revision-specific transcripts under `renders/m6-spike2/r7/`; the original Revision 4 transcript restored to its earlier identity and not overwritten.

## Limitations

All numbers are developer-supplied from a cloud browser (~3 fps rAF). No native qualification. Mixed-fix wiring, shared-edge continuity, LOD identity, context loss and the production aggregate remain open.
