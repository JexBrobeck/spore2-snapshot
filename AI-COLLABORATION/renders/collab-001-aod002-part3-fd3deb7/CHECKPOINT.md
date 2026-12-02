# AOD-002 Part 3 archive and execution checkpoint

Reviewed and tested candidate fd3deb75bab3c028383d26e2addcf6f3b5860ce4. The original pasted document was copied byte-for-byte to AI-COLLABORATION/reference/AOD-002-AUDIT-PART-3.md. SHA-256 908cc5cbd812040624cb4837e9bc54d5deaf08c24989af54e577b84b321700da.

Independently reproduced all 241 reported assertions on Node 24.22.3 under Windows. Run the following unchanged commands from the pinned checkout.

| Command | Passed | Failed | Exit |
| --- | ---: | ---: | ---: |
| node tests/t_aod_rig.js | 30 | 0 | 0 |
| node tests/t_aod_fauna.js | 29 | 0 | 0 |
| node tests/t_aod_fungi.js | 29 | 0 | 0 |
| node tests/t_aod_settlement.js | 67 | 0 | 0 |
| node tests/t_aod_tilestream.js | 23 | 0 | 0 |
| node tests/t_aod_flora.js | 32 | 0 | 0 |
| node tests/t_aod_camera.js | 19 | 0 | 0 |
| node spike2/procedural/lab-exports.test.mjs | 12 | 0 | 0 |

The fixtures in these suites cover their existing assertions. The separate independent Part 1 and Part 2 counterexamples are preserved at collab-001-aod002-successor-fd3deb7. New camera, material and HUD scenarios in the audit remain proposed coverage. This run does not establish live renderer integration, visual results, or independently benchmark polar candidate enumeration. The target working tree stayed clean. No integration or milestone decision.
