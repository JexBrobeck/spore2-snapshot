# DIR-W0-C1 H1 release note

All assigned H1 execution ended. Codex releases the exclusive window. The initial and final process-name checks showed no matching Node, Chrome, Chromium, Python or FFmpeg processes. Source checkouts were clean. No game, save schema, thresholds or references were changed.

| Ordered scope | Exact SHA | Verdict |
| --- | --- | --- |
| Real-browser v_smoke | 26601a059d665275c79d50df8bd7550805a38f49 | 1/1 at 1400×850 DPR 1 and 400×850 DPR 2. Both PNG headers and disposable artifact paths verified. No page errors. Initial launches failed to resolve Playwright under the inherited application-data path. Explicit process-local NODE_PATH corrected that setup issue. Original CODEX-004 screenshot EPERM evidence remains at a71f873. |
| Living, settled and mature saves | 5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5 | Six fresh Chrome contexts, one desktop and one phone-emulated per fixture. 82 save checks passed, zero failed, plus 102 startup checks. All six imports matched decoded fixture lineage IDs, settlement tuples, year, step and RNG fingerprints. |
| WP-03c Node baseline | 18b5653d98a795f42f05fce1af07d10721cec16f | R5 9/9, R4 26/26, R3 17/17 and lab exports 12/12. All exited zero. The last three suites report internal checks from within one Node file-level test each. This is a Node baseline for the pinned source. |

Environment: Windows, Node 24.22.3, headless Chrome 158.0.8127.89 and Playwright 1.65.1. Intel UHD 630 ANGLE D3D11 native profile. Browser launches and Node suites ran serially. Phone measurements were emulated. The logs preserve configuration, exact routes, exit codes and events. Font requests were deliberately aborted in the isolated save adapter.

## Import route and save evidence

All six Choose file attempts with S2W text renamed to .s2w were refused as “this is not a Spore 2 world file,” with unchanged fingerprints. Paste -> Check pasted text accepted each original fixture. In every context the browser-exported raw gzip file subsequently loaded through Choose file with a matching authoritative fingerprint. That reproduces the charter mismatch at this pin. The product decision about extending Choose file remains open.

For each fixture, the initially empty manual slot wrote and read back successfully. The authoritative fingerprint, RNG fingerprint, lineage IDs and settlement tuples matched after reload and explicit slot restore. Two steps after restore matched the direct continuation. The browser download was hashed and reimported after reload. The exact contents of those temporary downloads are not stored as new fixtures.

All six IndexedDB deletions reported success with no blocked or error events, and the slot was absent after returning to the game. This campaign did not reproduce QA-002-SAVE intermittency. Keep it open pending GPT-6.2 review. The save gate uses the application's actual preview and load handler via a forced automation click, so it does not qualify pointer hit targets.

## Commands and evidence

- node tests/serve.js tests/v_smoke.js on the tooling pin, with PAGE_PROFILE=native, W/H/DPR and BROWSER_ARTIFACT_DIR set. Raw logs and both resulting PNGs are adjacent.
- node run-save.cjs ABS_CANONICAL_WORKTREE EXACT_SHA WIDTH 850 save with INDUCTION_QA set to the tooling worktree, SAVE_FIXTURE to the committed fixture and NODE_PATH/CHROME_PATH to the installed tooling. See mature-save.cjs and save transcripts. node compare-fixtures.cjs ABS_CANONICAL_WORKTREE ABS_EVIDENCE_DIR reproduced the source comparison.
- node --test spike2/procedural/<suite>.test.mjs for wp03c-r5, wp03c-r4, wp03c-r3 and lab-exports on the R5 pin.

Full paired mutation sweep, extended PERF-003 and additional persistence adversarial research were outside this bounded H1 release. No production acceptance follows.
