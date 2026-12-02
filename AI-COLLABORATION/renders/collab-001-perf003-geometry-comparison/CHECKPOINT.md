# PERF-003 candidate 1 · native comparison and session handoff

Baseline 2b21e91bb0c05656c61cf00b2b518e388a6a0550. Candidate f8f443652e3b893576cba68ce5b07a4062549b4f. Correctness, raw test logs and candidate screenshots at 868bce86b0a54b06dd9e376c750cd1332aedaad4. PLAYER-001 published byte-identically on docs/player-001 at 61fccaff7c77342c2e4af3c40f26e8b5c3bf87d6. Source and Git blob SHA-256 afd27ccf0397f21a248d91ac0a8b8cacca50258f6222521e6c6380e6d6ce36a1.

Both variants completed three contexts, 3/3 each. Native Windows Chrome 158.0.8127.38, Playwright 1.65.1, Intel UHD 630 ANGLE D3D11, 400×850 DPR 2, CDP ×4. Each context loaded the identical settled fixture once, paused, selected tile (7,32), and reentered without replacing the world. Every measured entry started with save hash 75c9a1ecc7bef735. The default camera and tier were unchanged. Resource IDs represent terrain and used plant/fungus geometries. They are compared only within the same context. The renderer reported 28 resident geometries for all sampled active CloseUps. This counter is a resource count.

| Warm context | Reused / new baseline → candidate | Terrain ms | Plants/fungi ms | Trigger ms | First 3D callback ms | Longest observed interval ms |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 0/10 → 10/0 | 52.7 → 0.6 | 84.6 → 2.0 | 159.9 → 18.4 | 119.2 → 94.1 | 166.8 → 99.9 |
| 2 | 0/10 → 10/0 | 48.5 → 2.9 | 14.1 → 4.4 | 74.1 → 23.7 | 108.4 → 96.4 | 116.7 → 100.1 |
| 3 | 0/10 → 10/0 | 130.9 → 1.8 | 69.8 → 10.6 | 218.8 → 38.5 | 268.3 → 87.5 | 283.6 → 83.4 |

Warm geometry preparation occurs synchronously in the trigger because the retained globe snapshot already knows the tile. Cold preparation occurs inside the first 3D callback. Cold first-callback medians were 476.4 ms baseline and 402.6 ms candidate. Both had zero cold reuse. Baseline ran before candidate, so the cold difference may include ordering, system load or caches. No cold performance improvement is claimed. Full cold and warm values are in the raw JSON. Native diagnostic rAF coverage begins one callback before trigger and ends after the first CloseUp timestamp plus 500 ms. These intervals do not evaluate the M1 descent threshold.

The lower warm times were measured, and the observed hits are consistent with the intended mechanism. Independent replication should interleave implementation order, compare controlled-camera pixels, and collect exited and context-disposed resource counts. Candidate correctness screenshots are available in the prior checkpoint. No new controlled baseline/candidate screenshot pair or GPU memory byte count was collected.

## Reproduction

Use the existing sibling frozen and candidate worktrees. In PowerShell set NODE_PATH to C:/Users/Brendan/AppData/Local/spore2-audit-deps/packages/node_modules, CHROME_PATH to C:/Program Files/Google/Chrome/Application/chrome.exe, W=400 and H=850. Leave CPU, RAF, Q and CHROME_ARGS unset. Set ISOLATION_TOOLS to the reviewed audit-tools directory in the frozen overlay, ISOLATION_BOOTSTRAP to the accepted bootstrap-readiness.js in the native experiment evidence, and ISOLATION_RESULT to a fresh output JSON path per variant. From each worktree run the isolated Node 24.22.3 executable with tests/serve.js and the absolute path to comparison.js. The harness applies and checks CDP ×4 and the Intel renderer. The two worktrees must have no production changes relative to the target SHAs. Each run supplies three cold/warm contexts. Use summarize-native.js to aggregate nested spans, including the warm trigger.

No production integration, main merge or next optimization candidate. PERF-003 remains unresolved and M1 acceptance is withheld.
