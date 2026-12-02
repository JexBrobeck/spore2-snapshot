# AOD-002 WP-03c R3 — qualification record (interim)

Candidate: branch `wp-03c-r3`, commits `d600f6e` (corrections) and `ff3a911` (inspection hook + identity boundary cases).
Base: `15906d9d` (the R2 pin). Canonical main at the time of this work: `5011a3cd`.

This record states what was run, what was measured, and what failed. Implementation acceptance is not claimed.

## 1. Configuration

Fixed for every run on both pins; nothing was tuned per pin.

| item | value |
|---|---|
| browser | native Chrome via Playwright `channel:'chrome'` |
| launch args | `--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist --disable-gpu-driver-bug-workarounds` |
| renderer, every run | `ANGLE (Intel, Intel(R) UHD Graphics 630 (0x00003E92) Direct3D11 vs_5_0 ps_5_0, D3D11)` |
| viewport | 1400×850, deviceScaleFactor 1 |
| throttling | none; no requestAnimationFrame substitution; no CPU throttle |
| harness | `.tools/pw/measure.mjs` (Chrome, static server, 3 repeats per scene) |
| host | i5-9500, 6 cores, 15.8 GB, Windows; Node v24.23.0 |

A SwiftShader result is refused by the harness rather than filed as hardware. Both files report
`hardware: true` and the renderer string above. No other intensive process was running: the R2 model gate was
completed and allowed to exit before the first capture, and Codex's node process is an idle host daemon.

## 2. R2 model gate (unmodified pin, `15906d9d`)

`node tests/run.js` (quick tier): **47 of 50 suites passed, 992 checks passed, 3 failed.**

| suite | result |
|---|---|
| t_herds | 3 passed, 1 failed |
| t_knowhow | 3 passed, 1 failed |
| t_towns | 4 passed, 1 failed |

All three failures are the same assertion:

```
Every leap switch off: exactly the reference world
  expected 1738def7c7ddf5d5, measured 58b00dc47b11db82
```

This is the **unmodified pin** producing a different world digest than the one committed in those three suites.

**The runtime hypothesis is refuted, and the mismatch is not R2's.** The same suite was then run under four
combinations, and every one measured `58b00dc47b11db82` while the committed expectation stayed `1738def7c7ddf5d5`:

| commit | Node 24.22.1 | Node 24.23.0 |
|---|---|---|
| `5011a3cd` (canonical main) | — | `58b00dc4` (fail) |
| `15906d9d` (R2 pin) | `58b00dc4` (fail) | `58b00dc4` (fail) |
| `f15e0bd` (this candidate) | — | `58b00dc4` (fail) |

So the digest disagreement predates this candidate, predates the R2 pin, and does not follow the Node patch version.
It is a repository-level baseline finding for the auditor, not a WP-03c R3 regression, and it is **not explained here**:
the cause was not established. Nothing was re-cut and no expectation was changed to make it pass.

## 3. Matched measurements (24 animated animals, default settings)

3 repeats per scene, median of the per-run medians:

| scene | R2 median | R3 median | R2 p95 | R3 p95 | R2 trisMax | R3 trisMax |
|---|---|---|---|---|---|---|
| forest | 16.7 ms | 16.7 ms | 27.3 | 29.3 | 490 057 | 488 419 |
| grass | 16.6 ms | 16.7 ms | 28.1 | 26.6 | 488 196 | 488 196 |
| fungus | 16.7 ms | 16.7 ms | 29.0 | 29.3 | 566 529 | 566 529 |
| mixed | 16.7 ms | 16.7 ms | 25.7 | 28.1 | 586 878 | 586 878 |

**The light scene cannot discriminate.** Every run sits on 16.6–16.7 ms, i.e. the 60 Hz display cap: the workload fits
inside the frame budget on this GPU, so the figure measures the display, not the renderer. The only signal in this table
is the triangle count, which is ~1 640 lower on R3 in forest — consistent with 36 emitted triangles per capsule instead
of the 48 charged.

## 4. Work-limited measurements (400 animated animals)

| scene | R2 per-run medians | R3 per-run medians | R3 unbounded medians |
|---|---|---|---|
| forest | 17.0 / 17.4 / 17.8 ms | 25.6 / 21.6 / 27.9 ms | 18.0 / 18.0 / 25.4 ms |
| grass | 16.6 / 20.1 / 23.0 ms | 29.1 / 21.5 / 22.0 ms | 31.8 / 25.5 / 30.7 ms |

**The spread inside one configuration exceeds the difference between configurations.** R3 is 8 ms slower in forest and
2 ms slower in grass; R3 bounded is slower than R3 unbounded in forest and faster in grass. With 3 repeats these are
not separable effects, and no speed claim is made in either direction. What the runs do establish is that the
animation work is now *reported*: `poseMs` is 8.0–14.3 ms per frame for ~180 posed animals on R3, and R2 has no such
counter at all.

## 5. What the counters show (item 5 of the directive)

| property | evidence | verdict |
|---|---|---|
| emitted-geometry contact | `faunaContactReport()`: quadruped `lowest 2016.693`, `ground 2016.683`, `footError 0.01`, `stance 0.1424`, 29 emitted matrices | measured on emitted foot matrices, not the skeleton |
| actual animation workload | `poseMs`, `matrixWrites`, `capsuleMatrices`, `membraneMatrices`, `animated`/`deferred` per frame | reported; R2 reports none of these |
| bounded anatomy residency | `faunaCache()`: capacity 24, occupied 3–4, referenced 3–4, evictions 0 in every scene | **reported but not exercised** — the scenes never approach the cache cap, so eviction behaviour is untested |
| habitat envelope | contact kinds and clearance recorded per animal; `contact:'land'`, depth/clearance `null` where not applicable | recorded; no habitat-specific assertion was made |

The cache result is deliberately called out: occupancy and residency agree here because nothing was evicted. That is
not evidence that the distinction works under pressure.

## 6. Visual qualification — **failed, not passed**

Eight images were captured and every one was inspected. The outcome is a failure of the isolated-fixture path, and it
is recorded as such.

### Set A — isolated fixture (4 images, 0 qualified)

| image | provenance | verdict |
|---|---|---|
| `A-quadruped.png` | `inspect` found, `fauna:31@c88:50:L11:1024:1023:0`, gap 3.4 m, lift 1.1, `blocked: null`, `liftTries: 0` | **unusable**: the frame is filled by a green faceted mass, i.e. the camera is inside tree geometry. The occlusion test reported no obstruction, so the test itself is at fault |
| `A-fish.png` | `inspect: {found:false, reason:'no representative for fish'}` | **no subject**: `?faunaPlan=fish` admitted no fish; the frame is an ordinary landscape |
| `A-worm.png` | `inspect: {found:false, reason:'no representative for worm'}` | **no subject**; mislabelled, withdrawn |
| `A-flyer.png` | `inspect` found, plan `flyer`, **form `quadruped`**, contact `lowest 2011.813` vs `ground 2016.595`, **error −4.781 m**, `footError 0.01`, `stance −0.1165` | **two failures**: camera inside foliage again, and a forced flyer plan on a quadruped record puts the body 4.78 m below the terrain while the feet report 1 cm |

The −4.781 m body clearance is the more serious of the two. Feet are placed correctly (`footError 0.01`) while the body
sits below ground, so contact, stance and the fixture plan disagree with each other. It is a fixture-only path
(`derived-fixture`), and it is still wrong.

### Set B — real landscape (4 images, 1 with an animal)

| image | frame | verdict |
|---|---|---|
| `B-forest-fauna.png` | 16.0 ms | one quadruped visible at ~8 m, standing on the ground, legs separated, body clear of terrain. **The only usable image.** Too distant to judge fins, membranes or foot contact |
| `B-grass-fauna.png` | 24.8 ms | no animal in view |
| `B-mixed-fauna.png` | 16.6 ms | no animal in view |
| `B-forest-control.png` | 16.7 ms | control (no `?fauna=1`), 132 draw calls vs 194 with fauna; correctly animal-free |

**No image qualifies the fin/membrane fix, the stance fix or the path fix.** Those remain unverified visually.

## 7. Identity: admission order versus geographic transition

Three cases were added to `spike2/procedural/wp03c-r3.test.mjs` (17/17 pass):

- the same lineage in the same tile is named identically after a tile rebuild (`REPRESENTATIVE_SLOT` fixed);
- the id is unchanged when the recorded cover changes (0.9 → 0.05);
- the id **changes** across a tile boundary (`fauna:…@tileA:0` vs `…@tileB:0`) while `lineage` is unchanged.

The third is the distinction the register requires: identity is tile-scoped presentation, and the **lineage** is the
continuity handle across a geographic transition. Admission-order stability does not imply continuity, and no code
claims that it does.

## 8. Reproduction

```
node tests/run.js --only t_herds,t_knowhow,t_towns     # on R2-baseline @15906d9d
node spike2/procedural/wp03c-r3.test.mjs                # 17 passed on R3
node tests/t_aod_fauna_live.js                          # 22 passed on R3
node .tools/pw/measure.mjs --root R2-baseline --label R2 --scenes forest,grass,fungus,mixed --repeats 3
node .tools/pw/measure.mjs --root R3-fauna    --label R3 --scenes forest,grass,fungus,mixed --repeats 3
node .tools/pw/capture.mjs --root R3-fauna --out visual/setA --set A
node .tools/pw/capture.mjs --root R3-fauna --out visual/setB --set B
```

`data/` holds the measurement files with per-animal item lists omitted (the full files stay outside the repository).
`images/` holds each PNG with the sidecar JSON written at capture time.

## 9. Not done

- Set A not repaired: the inspection camera's occlusion test still misses tree geometry, and the plan fixture names
  (`fish`, `worm`) do not exist on this page.
- The −4.781 m fixture body clearance is recorded, not fixed.
- Cache eviction untested (no scene reaches the cap).
- The reference-digest failure under Node 24.23.0 is unresolved; the runtime-dependence hypothesis is untested.
- No coastal scene exists on this page; forest, grass, fungus, mixed and zero are the only fixtures, so "coastal fauna"
  was not measured and is not claimed.
