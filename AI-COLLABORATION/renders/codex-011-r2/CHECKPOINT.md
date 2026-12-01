# CODEX-011 M5 R2 independent verification

Frozen production candidate: `0b5b95007e77d1b29c44a090129b55288040d891`. Reviewed browser portability files copied into the isolated Codex branch from `39977b78693574b2ff2559dc3d845bdf681d2233`. No production code changed. M5-to-R2 production changes are confined to renderer, geography worker and frame styling files. No model, save version or reference hash change in the revision diff.

Windows Chrome with D3D11 requested and the established Playwright configuration. Run `node tests/<suite>.js` for model gates and `node tests/serve.js tests/<gate>.js` with W=400 or 1400 and H=850 for page gates. BROWSER_ARTIFACT_DIR points at this durable directory.

| Gate | Result |
| --- | --- |
| t_m5r2 | 27/27, includes shoreline pose and waterline contract |
| t_m5_geography | 18/18 |
| t_m5_exploration | 17/17 |
| t_rendered_frame | 43/43 |
| v_3d_surface | 24/26 at each viewport, exit 1, zero page errors |
| v_3d_loss | 11/11 at each viewport, exit 0, zero page errors |
| Worker normal | Worker initialized, 10,368 bytes matched sync exactly, same-seed replacement assertion failed |
| Worker absent | Sync fallback at full size, 2/2 |
| Worker script blocked | Fast sync texture remains visible, error is reported, 2/2 |
| Cold desktop switch | 0/1, known cold input failure retained |
| Warm desktop switching | 6/6, same texture-key and paused-world checks as prior QA |

Fidelity: both original surface runs failed submitted matrix/coverage and earlier-frame fidelity. The desktop read-only diagnostic rerun yielded 25/26 and captured 15 transform mismatches in one frame. Example agent 2 body Y (matrix component 13) was 0.7450000047683716 submitted versus 0.615736 expected. This establishes a verifier/renderer disagreement. It does not by itself show which expected or submitted pose is correct. The new shoreline pose is a candidate explanation requiring comparison with authoritative wet/dry inputs.

Cache invalidation: after worker refinement settled, restore a snapshot with the same seed, dimensions, year and index but a changed elevation. Fingerprint changed from `118holb.104` to `1xss9v.104`, while the texture key and build count (2) stayed unchanged. Source explains the path: `idKey` includes a fingerprint but the rebuild branch is first gated by `stale`, whose inputs omit it. The probe uses the game's restore path and does not modify saved files. This is a demonstrated same-seed refresh defect. No production repair was applied.

Still open: controlled stale-reply race and worker disposal, refresh during time progression, atmospheric descent visual assessment, narrow-screen pointer/focus, actual touch gesture and explicit enter/cancel scenarios. R3 is not yet present at the fetched M5 branch head. Keep M5 and M1 acceptance open.
