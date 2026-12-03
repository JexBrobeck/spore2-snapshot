# PERF-004 — globe and surface frame pacing: attribution preparation

**Status** investigation opened, first attribution measured, **not closed**. No fix shipped. No threshold set.
**Separate from PERF-003** by instruction: PERF-003 is the descent stall on a frozen tree; this is why a frame of the globe or the ground costs what it costs.
**Environment** headless cloud browser, one tab, WebGL2, `ANGLE (Apple, ANGLE Metal Renderer: Apple M5 Pro)`, device scale factor 2, drawing buffer capped by `fitCanvas` at 900k pixels (1183 × 761 at 1400 × 900).
**World** `settled.s2w.txt`, planet Ixlo, simulation paused, globe camera at its fit distance.

---

## 1. What was measured, and how

`window.__vis3d.bench(seconds)` samples the interval between presented frames with `requestAnimationFrame`, which is the interval the compositor actually delivers. Every figure below is from that function; none is a draw-call count standing in for time.

Method, applied identically to every configuration:

- the same save fixture, the same planet, the same camera (the globe's own fit distance, unzoomed);
- the same viewport and the same drawing buffer;
- the simulation paused (the globe's rotation is presentation time, and the clock does not run);
- ≥ 1.2 s of warm-up after any configuration change;
- two or three trials of 3 s each, reported as median, p95 and p99 with the sample count;
- the tab's own ceiling measured in the same session by the same function with the 3D layer disabled.

Sample sizes are small — 12 to 25 frames per trial — because a frame lasts 130–250 ms on this host. Every comparison below is a median of medians, and the doc says so rather than quoting a single number as a result.

**The ceiling moves between sessions.** On the same host, the same idle measurement was 16.7 ms in one session and 50.1 ms in another. The tab's own frame interval is not stable across sessions, so absolute figures are not comparable between them; only ratios within one session are. Every table below is one session.

---

## 2. Ablation: what the frame is spent on

A disposable copy of the build (outside the repository, deleted afterwards) exposed the globe's surviving objects to the measurement so a layer could be switched off and on again. No diagnostic hook was left in the shipped source — `grep __ablate` over `vis3d.js` and `vis3d-loader.js` in the working tree returns nothing, and the diagnostic copy was removed.

All six rows: same session, same scene, same buffer, 1400 × 900.

| Configuration | Draw calls | Triangles | Median (2 trials) | p95 |
| --- | --- | --- | --- | --- |
| full globe | 6 | 34,160 | 250.0 / 233.3 ms | 350 / 283 |
| − atmosphere shell | 5 | 30,192 | 200.0 / 216.6 ms | 217 / 233 |
| − both cloud decks | 4 | 20,096 | 133.4 / 133.3 ms | 167 / 150 |
| − atmosphere and clouds | 3 | 16,128 | 133.3 / 116.7 ms | 150 / 133 |
| − surface texture (`map = null`) | 6 | 34,160 | 183.3 / 183.4 ms | 217 / 200 |
| starfield only (no planet, no shells) | 2 | 0 | 66.6 / 66.6 ms | 66.8 |
| 3D layer off (the tab's ceiling) | — | — | 50.1 ms (n=1 trial) | 66.8 |

The decomposition adds up, which is the useful check that the ablation measured what it claims:

```
 66.6  starfield + loop
+58.4  planet surface with its texture   (133.3 − 66.6, from the no-shells row)
+116.7 the two transparent shells        (250.0 − 133.3, roughly)
=241.7 back to the full globe
```

### The finding

**The two transparent full-sphere shells are about half the frame, the textured planet about a quarter, and the tab's own ceiling the rest.** Draw calls and triangle counts are not the explanation and cannot be: the full globe is 6 calls and 34k triangles, and the solar system — 29 calls and 19k triangles — costs *less* (83.3 ms in this session).

- **Clouds are the largest single cost:** removing two alpha-mapped, lit sphere shells took the frame from ~242 ms to ~133 ms. They cover the whole disc twice, with transparency and depth-write off, so every pixel is shaded more than once.
- **The atmosphere shader is next:** a single additive front-face shell with a `pow(1 − |N·V|, 2.3)` rim, a `smoothstep` term and an `exp(−(sunDot/0.26)²)` sunrise band costs ≈ 33 ms. Removing both shells costs 117 ms, less than clouds + atmosphere separately (142 ms) because they overlap in the same pixels — overdraw is shared, not additive.
- **The texture is ~58 ms:** dropping `map` alone saved that much, which is the anisotropic, mip-mapped fetch over the whole disc.
- **The compositor is not the cost:** in the earlier session, hiding the canvas entirely (`display: none`) left the interval unchanged (216.7 ms against 216.7 ms). The work is spent before presentation.
- **Fill matters, but is not everything:** a genuinely smaller buffer (600 × 600 = 360k px, under the 900k cap) measured 150 ms against 216.7 ms at 900k px in that session. About a third of the frame scales with pixels; the rest does not.

### Main-thread JavaScript

A CPU profile spanning three seconds of the same loop attributed **under 0.5 % of samples to named JavaScript** (`step` in the app loop, `gauss`, `reliefKey`, `bufferSubData`); the remaining samples are `(program)` — native work and waiting.

**Method limitation, stated rather than buried:** the absolute millisecond total from that profile was not usable (the sample counts did not reconcile with the interval), so only the *share* is reported. Treat the JS claim as "no evidence that our JavaScript is the bottleneck", not as a measured percentage of frame time. A proper attribution needs `Performance` trace events around `renderer.render`, which this harness does not expose.

---

## 3. What this does and does not establish

**Establishes.** On one host, in one session, with the scene held constant: the globe's frame cost is dominated by two transparent shells and secondarily by the planet's texture; the solar system, with five times the draw calls, is cheaper; the compositor and the JavaScript are not the cost; and M4 and M5 globe medians were identical (183.4 vs 183.3 ms in one session), so the M5.1 field did not introduce the cost.

**Does not establish.** Anything about a player's machine. This is a headless cloud browser on a virtualised GPU path; the idle ceiling alone varied threefold between sessions on the same host. No GPU timer queries are available here, so "shader cost" is inferred from ablation, not read from a counter. The sample sizes are tens of frames, not thousands.

**Therefore:** the earlier statement that the M4 and M5 samples showed "no measurable pacing regression" is supported; any statement that the two are *equivalent*, or that the globe is fast or slow for a player, is not. That correction is applied to the acceptance register.

---

## 4. Next experiment, in order

1. **Real hardware.** The same bench, same fixture, on a desktop GPU, ideally by the QA owner. Everything above may reorder there: overdraw on a discrete GPU is cheap, while a virtualised ANGLE path penalises exactly this.
2. **Shader-level ablation.** Replace the atmosphere's `exp/pow` terms one at a time, and drop the cloud `alphaMap` fetch, measuring each. That distinguishes "transparent overdraw" from "expensive fragment shader".
3. **One deck instead of two at the high tier**, and a 512 × 256 cloud alpha map instead of 1024 × 512 — both are visual decisions and need direction before they are made, which is why they are not in this package.
4. **`Performance` trace around `renderer.render`** to split submission from GPU wait, which the current harness cannot do.

## 5. Coordination with Codex

Independent QA owns the environment this investigation most needs:

- an **automated page gate** that can run `tests/run.js --pages` where Chromium starts (this host cannot);
- **real-hardware** runs of the method in §1, on a desktop GPU and one phone;
- if useful, the same bench in CI beside the PERF-003 workflow, using the same fixture and the same reported fields so the two are comparable.

Nothing in this document depends on a Codex branch, and no Codex-owned branch was modified.

## 6. Integration recommendation

Do not ship a performance change in this cycle. The next step is a decision between visual trade-offs (one cloud deck, a smaller cloud map, a simpler atmosphere curve) that should be measured with §1's method on real hardware first. The measurement is now cheap and repeatable; the trade-off is the part that needs a decision.
