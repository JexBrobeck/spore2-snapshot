# WATCH-PURITY-001 preflight

Base b6d1da2 (rebased SIM-FIX-001A on c901ab8), branch candidate/watch-purity-001. Git records the candidate SHA and exact file counts. The production changes are limited to closeup.js (local pending ideas and revalidated intervention), closeview.js (the Intervene affordance), and cells.js (view-local seed and wild colonies). Under tests, run.js registers the model and browser cases, t_watch_purity.js runs the model controls, v_watch_purity.js drives the page, and this directory contains the Chrome adapter and evidence. Simulation, fixtures, reference hashes, save serializers and thresholds in the base remain unchanged. Pending ideas and view counters live off the saved objects.

| Coverage | Result and command |
|---|---|
| WP-A01…A11, F-08/F-08a, autonomous Roamer | Model results in model.log from `node tests/t_watch_purity.js`. The authoritative hash covers complete planet snapshots, including skills, progress, curiosity, customs, logs and RNG. |
| WP-A12 and Cells negative controls | PASS discrimination. Run the same model test with `--negative` and GAME pointed at the base or at a scratch candidate with the three production files restored to base. Their logs match. The forced wave changes state and RNG on both controls. Wild cells found one planetary animal on both controls. |
| Browser | PASS 5/5 at 1400×850 DPR 1 and 400×850 DPR 2 on headless Chrome. Run `node tests/evidence/watch-purity/chrome-run.cjs 1400` and repeat with 400. Both ran three forced insight waves through the real processing path, three Cells visits, 120 simulated seconds, and a matched 48-step continuation. They also sent pointerdown to the real Intervene button with no creature selected. |

The newer browser runs import the committed mature save, exercising a restored Roamer patch. The first browser attempt exposed that restored patches do not rerun their constructor. The final implementation keeps pending ideas in a WeakMap and marks a patch autonomous when its Roamer runs. The existing autonomous feedback and explicit colony Release have positive controls. No qualified Linux exact-world run, physical touch input or wall-clock 120-second watch was performed. The UI driver uses synthetic pointer events and deterministic simulation time.

Audit the b6d1da2-to-candidate delta for observation purity, scope, revalidation through teach(), discard on leaving the patch and preservation of existing autonomous feedback and explicit release.

## Round 2 delta preflight

WP-F01 stages successful and unsuccessful food reports per watched Patch and lineage in a WeakMap. The Intervene button advertises the pending reports. It applies eligible live-lineage counts exactly once and preserves the existing cap. Autonomous patches continue to apply their own counts immediately. WP-F02 removes language initialization from passive construction. The autonomous Roamer initializes missing languages for live speaking lineages, including legacy-compatible restored state. WP-F03 tests the actual tools research increment and independently suppresses just that teach call. Roamer bookkeeping still occurs in both runs.

`node tests/t_watch_purity.js --audit-only` runs the nine delta checks. The same file with GAME pointing at the previous `b55c06d` checkout fails the four intended passive and Intervene assertions. The legacy setup loads the mature fixture, removes its speaking lineage's language object, serializes through Saves.toTree and restores through Planet.restore. No committed fixture changes.

**Separate confirmed gap (P2): passive witnessed predation can still write lineage memory.** Open the mature fixture, use a speaking settlement's tile, and place two living agents of that lineage at the same location. Force a caught death through `Patch.die(victim, 'caught by a test predator')`. The existing `Mem().remember` call changes the settled lineage's memory and the authoritative fingerprint. Its before/after hashes and witness count are in `round2-predation-gap.log`. This round addresses the three assigned findings. The gap prevents a general passive-purity claim and remains for Director disposition. The revised UI describes what Intervene shares without a broad purity promise.

Round 2 browser regressions passed 5/5 at each viewport with zero page errors. This covered the original forced insight and Cells observation paths. The new news and legacy controls were model-level.
