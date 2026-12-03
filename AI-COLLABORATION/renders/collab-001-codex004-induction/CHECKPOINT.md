# CODEX-004 exact-pin induction

Freebuff explicitly released the host. Windows process enumeration with Get-Process found no matching Chrome, Node, Python or capture processes before launch. CIM was unavailable. Runs were serial. Headless Chrome 158.0.8127.89, Node 24.22.3 and Playwright 1.65.1. The native profile reported Intel UHD 630 ANGLE D3D11, desktop DPR 1 and mobile DPR 2. Every game run used an ephemeral browser context and a loopback server. See raw logs for executable command lines, CDP settings, startup states, console events and exit status.

| Exact pin | Viewports | Startup | Disposable save | Readiness elapsed (desktop first) |
| --- | --- | --- | --- | --- |
| 5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5 | 1400×850 and 400×850 | 17/17 each | 2/2 contexts | 2739 and 1895 ms |
| 810af9c3d999968911fcbd886d040f8771bbeb72 | 1400×850, 400×850 and 360×800 | 17/17 each | 3/3 contexts | 1889, 2314 and 2480 ms |
| 13f407ca6f6ebe1e5cec0d5fe1871afd8dea84d2 | 1400×850 and 400×850 | 17/17 each | Outside M5 readiness scope | 2018 and 2210 ms |

All seven exact-pin runs exited zero, with 119 startup assertions and no uncaught page exceptions. Font requests intentionally aborted by the adapter produced network console entries. M5 successfully used /index.html. The positive onboarding report does not alter the earlier erratum: file ONBOARDING-SUCCESSOR-002-F.md at 09cfa391 still names the absent M5 spike entry.

The five independent save contexts began with an empty Slot 3, generated seed 4242, checked stored bytes, reloaded the page, and recovered the sampled planet fingerprint 8ec79c07 (year 1, step 68). Two explicit post-load steps advanced to ec2b8bf0 (step 70). This is sampled world-state evidence with a byte read-back check, not a full cross-version save matrix or a verdict on QA-002-SAVE intermittency. No real saves were accessed.

## Updated browser runner

4427a6b22d1a9976ce71955764d0af7ac42e8f71. The same startup gate passed 17/17 on three native viewports (1400×850, 400×850 and 360×800), desktop formal x4, and desktop deliberate software x1. Individual logs preserve actual renderer, configured screen, DPR and applied CDP rate. Aggregate v_units passed 4/4 with one planned and executed suite and a selective result. The original v_smoke exits are retained. The gate attempted to write C:/tmp/smoke.png and received EPERM on each profile. The Windows scratch test created and exercised the directory junction under platform-approved execution, and refused outside-root reads. Containment qualification is limited to the exercised fixture. Full mutation and page campaigns remain outstanding.

## Reproduction

Run induction.cjs with arguments TARGET_DIRECTORY EXACT_SHA WIDTH HEIGHT save (canonical or Atlas) or startup (M5). Set INDUCTION_QA to the reviewed runner worktree, NODE_PATH to the isolated Playwright modules and CHROME_PATH to the qualified Chrome executable. Use the declared widths and heights. Browser profile qualification uses node tests/serve.js PATH_TO_CANONICAL_BOOT_GATE from the exact runner worktree, with PAGE_PROFILE, W, H, DPR, NODE_PATH and CHROME_PATH as recorded. Selective aggregate confirmation uses node tests/run.js --pages --only v_units. Preserve all logs and individual exits.

## Cold-terrain attribution

One detailed matched pair on Candidate 5 dac73bb7f279e900d7db841d4ed2dd69589c78ef and Candidate 6 bdee60ff5016fcdbda4f1fb33051a7af7f27db60. Same paused settled fixture, GPU, Chrome, viewport 400×850 DPR 2, applied throttle x4 and instrumented route adapter. Original v1 failed before measuring because rotation matched both terrain and water. The v1 script, logs and raw failure records are preserved. The corrected response modules were syntax-checked for both pins before execution.

| Arm and entry | Longest callback CPU ms | Longest descent interval ms | Terrain construction ms | Normals / colors ms | First submission callback CPU ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| C5 cold | 100.3 | 100.1 | 66.4 | 16.7 / 16.2 | 81.3 |
| C6 cold | 99.6 | 100.2 | 76.7 | 23.3 / 22.9 | 73.9 |
| C5 warm | 62.1 | 66.7 | 2.4 | cached | 39.6 |
| C6 warm | 67.0 | 66.7 | 2.7 | cached | 42.8 |

Terrain construction includes its subspans. Normals and colors are the largest individual terrain spans in both cold samples. Browser API and callback spans do not measure GPU time. Both cold frame intervals exceeded 100 ms, and the instrumented one-pair result is not acceptance evidence. The first complete submissions have matching controlled PNG and emitted geometry hashes, and the paused authoritative fingerprint stayed 75c9a1ecc7bef735. Active renderer counters were 28 geometries and two textures, with 16 geometries and zero textures in the final disposal snapshot. These are renderer counts, not measured GPU memory. No new production candidate or cancellation/disposal lifecycle verdict. A bounded successor still needs counterbalanced reproduction and an exact-buffer demonstration for any normals change.

## CODEX-005 research reproduction

| Package | Exact archive pin | Independent result |
| --- | --- | --- |
| R2 | 48e0e7250ff97effac6657ec0fda0ec53c810173 | 27/27 bridge tests. Raw extract plus all five restored-world checks passed on 15906d9d6eabf4a82be04e2616980b7f793bd9ab. Host remained clean. |
| R3 | 2f4ec70babde8c58ddf6e5a6dac229b9e84b82cc | 36/36 planner tests and experiment exited zero. Generated reports and plans preserved from a scratch copy. |
| R4 | ee0c6c8eb03e928f87e3b4f0902c2ebee09eb74f, identical files from intake 8f89c381e4f74795875de64e2eceed4920ba165e | 40/40 population tests and nine independent scale runs. Repeat fingerprints matched at 1,000, 100,000 and 1,000,000 synthetic records. Synthetic Node results only. |

Commands executed with Node 24.22.3: node --test tests/bridge.test.mjs and node tests/host-check.mjs PATH_TO_PINNED_R2_HOST; node --test tests/planner.test.mjs and node tests/experiment.mjs on an R3 scratch copy; node --test tests/population.test.mjs and node tests/experiment.mjs on a checksum-verified R4 scratch copy. Independent outputs are separate from the original package evidence. No additional R3 adversarial campaign is claimed.

Remaining: historical BASELINE-001 state provenance, full paired mutation sweep and comprehensive page qualification, C6 bounded construction and formal timing, and further adversarial research where authorized. No merge, recut, threshold change or milestone acceptance.
