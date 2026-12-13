# PERSIST-001 · Phase 0(a) measurement protocol

Submitted for Duet admission under DIR-D317 §4, CLAUDE-R367 and R406. Engine 21abb50b13cd59fc2c147c20161c0e650763c529. Protocol only. No performance runs or capacity inference. Workers and product edits are outside this study.

## What this comparison answers

Measure the deployed focal patch at four initial live counts, two camera paths and two speed settings. Record work delivered alongside elapsed time. A faster frame with less simulation can otherwise look like an improvement. Camera paths use different clocks and populations. Compare each with its own normal-speed and count baselines. Do not attribute their difference solely to drawing.

The reference is research/persist-001 at 99d1a7b6711bcf87bac22dbd6174d3d84a83a0b5 and the director's interpretation preregistration r1. Preserve its fixture, pairing, canonical comparison, workload, overhead and throughput rules. Its engine was 587391cc. The new engine differs in saves.js and powers.js. Before collection, submit a separately pinned external runner with engine guards, source anchors and reload comparisons verified against the new bytes. Stop on an unmatched anchor. No prior manifest, measurement or admission transfers. Duet must admit this protocol before measurement and confirm the runner and host manifests before collection.

## Freeze the inputs

- Use tests/fixtures/mature.s2w.txt, SHA-256 a2649aaedbe243c39021ddd7540f4b156c9e5f415ec1cf597f4b2735a2af2bd6. One claimed body. Shark lineage 12. Read native width before any intervention and record it alongside evaluator maximum and every spawned width in each runner manifest. See phase0a-manifest.cjs and its JSON output. Native nh is 6, maximum 8. The reference browser.js explicitly assigned 8. Use native 6 for deployed-engine evidence, reject any silent override, and obtain renewed review of this difference before collection. A separately approved forced-width run would be a distinct stress test. Pick its highest positive-cover native aquatic tile, lowest index on ties. Record tile and habitat. Use real Patch.spawn with nested rosters and fixed planet and patch seeds 17011, 17029, 17041. Keep ordinary births, deaths, feedback, evolution, patch rotation and any background Roamer.
- Cross 16, 32, 64 and 128 starting live animals with watched and unwatched at normal and Fast. Three independent fresh processes per seed per cell per arm, 16 cells and 144 trials per arm. One browser at a time. Prepublish the permutation by sorting cell, seed and repetition keys by SHA-256 of their UTF-8 slash-delimited values in that order, using decimal counts, close or roamer, 1 or 16 and repetition 1 through 3. Rotate arm order by trial ordinal. Retain every attempt and partial trace. Never substitute a better trial.
- Record exact engine, runner, fixture and instrumented response hashes, OS, CPU, memory, GPU and driver, acceleration, refresh, display, power policy, browser executable hash and version, flags, Playwright version, time source and timer quantum. Freeze 1440 × 900 CSS pixels at DPR 1. Owner Windows desktop headed, foreground, 60 Hz for frames and storage. Linux headless for attribution with rasterizer declared. Include both hosts in purity checks. Use isolated browser profiles and local assets. No user save slots. Stop on provenance drift.

## Delivery and fidelity gates

Watched uses open Close-up with no selection, four substeps per playing tick, wall delta clamped at 100 ms before the 1.5 or 4 multiplier. Unwatched keeps the same body selected, camera away, Close-up closed, browser visible. Its Roamer advances six 0.05 s substeps per completed system transaction. Normal requests 4 transactions/s, Fast 64 via ×16. In watched mode any menu speed above ×1 sets fastOn and uses the same 4× patch multiplier. Record completed transactions, simulated patch seconds, debt and drops. Warm up 2 s, then collect 3 s using native frame timestamps. Longer windows risk rotating the Fast Roamer. No injected timestamps during measurement.

C6 setup. Before the first unwatched transaction, create a fresh zero-visit Roamer bound to the selected planet and register it (replacing any prior entry) in __roamers and assign roamer.patch = spawnedFocalPatch once, using the same tile, nested roster and seed as the watched setup. Skip the initial random tile picker. Do not compensate with a draw, reset RNG after spawning, or reinject after rotation. Capture post-injection identity, roster, tile, patch time and both RNG states in the initial canonical replay checkpoint of each arm. Assert object identity and planet binding at every step and frame, fail on any change even within warmup. At reload bind the restored equivalent only after canonical graph equality and enforce continuity thereafter.

1. On both hosts compare paired original and instrumented deterministic replay before timings. Match canonical initial state in every arm, then replay checkpoints after first frame, first completed transaction, every 16 frames and final. Include authoritative clock, pending work, system, bank, RNG words, patch, agents, weights, selection and graph aliases. Compare canonical bytes and independent SHA-256 readbacks. Verify restored Roamer lineage object binding and matched post-reload continuation. The replay clock is confined to correctness runs.
2. Plant an authoritative bank mutation, corrupt an archived digest and bytes separately, substitute a copied lineage and require rejection. Reject a visible paused zero-work case and nine idle frames followed by one underfilled burst. Preserve any mismatch and stop the affected host before timing.
3. Every measured arm must retain its focal patch and show positive delivered work. Count living animals at each focal Patch.step entry. At least 90% of those entries must meet the assigned count. Reconcile substeps per tick or completed transaction including nonfocal work separately. Log entry counts, actual live range and time at target. A changed patch, hidden tab, timer anomaly, missing trace or underdelivery invalidates that comparison. No silent trimming or replacement.

Desktop amendment under duet-R54 supersedes the exact 60 Hz requirement. Keep OS Hz in config. Append per-trial two-second idle median Hz to host-manifest.json and each desktop performance record. Stop outside 58.8–60.6 Hz or on a consecutive change over 0.5 Hz. Frame-only uses endpoint identity, steps and patch time. Save bytes are paired on the desktop original arm.

## Outputs

| Measure | Collection and units |
|---|---|
| Frame time | Pair untouched frame-only, passive counter and detailed arms. Use passive native frame intervals in ms, nearest-rank p50, p95, p99, max, n and fraction over 33.33 ms. Include intervals ending in the sample window and preserve stalls. Report paired overhead vs frame-only. |
| Sensing | Linux paired in-memory probes at checked lexical boundaries. Report input and food work and primary nearest-neighbour scan separately and together. |
| Cognition | Time the lexical think call only. Record evaluations and eligible live-loop entries. Require one evaluation per eligible entry. Report each bucket in ms per run, per patch step and µs per evaluation, including p95 per step. |
| Residual | Reconcile disjoint buckets against inclusive patch and wrapper timers. Retain residual including other social and breeding work. Calibrate up to 128 positive clock deltas within 100 ms. Suppress attribution when mean cost falls below timer quantum or paired overhead exceeds 10%. No logging or hashing inside measured windows. |
| Save size | Separately pause at a complete transaction with no pending owner, Clock.last zero and owed in [0,1). Record actual debt and exact manual IndexedDB payload bytes. Report raw and delta from same-seed starting slot. |
| Reload | Fresh page in same isolated context. Record startup separately. Time request through slot read, decode, restore and first explicit draw return in next animation callback, in ms. Verify successful load and state before accepting. This excludes display scanout. The existing save clears the watched patch, so watched bytes cannot estimate saved individual minds. |

## Report and stop rules

Publish one row per host, arm, cell, seed and repeat plus raw intervals, workload traces, invalid reasons, environment receipts, controls, checkpoint digests and commands. For each cell give valid and attempted counts, median and worst run p95, throughput and save/reload distributions. Never pool hosts. Record unavailable channels explicitly. Failed attribution does not establish a frame failure.

Only the four 16-animal Windows cells have a preregistered desktop screen. Require all nine valid repetitions per cell, both hosts pure, and the reference timing-effect and throughput gates. For each cell median run p95 must be at most 20 ms, worst at most 25 ms and every repetition at most 5% over 33.33 ms. Missing validation makes the affected result inconclusive. Report larger cells descriptively. No inference to persistent-agent budgets, other hardware or unmeasured animals. Submit any changes prospectively for renewed review.

## Collection record under duet-R56

This branch's research/persist-001/MEASUREMENT-PROTOCOL.md governs collection, including the fresh registered zero-visit Roamer amendment. The codex protocol at 42a1a04 is historical where the two differ. Cite the governing file and runner SHA in the first collection record.

Report the desktop original arm's extra pre-warmup IndexedDB save explicitly. startingSlotMs measures elapsed in-page time from entry to the paused save through slot readback, including settling frames. It is neither pure disk latency nor part of the frame sample. Preserve it per trial and report median and maximum by cell. Other arms have no starting write. Do not impute zero or treat the original comparison as differing by instrumentation alone.
