# VISUAL-005 R2 independent page verification

Implementation a9146b42ea51b878fccf88e8eaf04deba62fa248. Headless Chrome 158 and Playwright 1.65.1 on Windows, ?nostart and DPR 2, mobile emulation below 700 px, no CPU or rAF emulation. The original supported page test ran directly via tests/serve.js. Neither implementation nor original test changed.

| Viewport | Original | Supplemental follow-up |
| --- | --- | --- |
| 1400×850 | 15 passed, 2 failed | 10 passed, 1 failed |
| 400×850 | 16 passed, 1 failed | 10 passed, 1 failed |
| 360×800 | 16 passed, 1 failed | 10 passed, 1 failed |

All six runs exited 1 with zero browser page errors. **VISUAL005-A11Y-01** is missing breadcrumb navigation landmark. The named button is accessible and physical Tab then Enter travels to Solar system and retains trail focus. Its containing DIV has no navigation role on all three viewports. Add the existing group landmark and rerun the original gate.

Desktop overlap failed only in the original check. It compares only the y coordinates. Actual rectangle intersection had zero width, including a state with 1.219 px of vertical overlap. The evidence does not demonstrate overlay collision.

Original checks verified combined manual and synthetic save hold. Supplemental runtime checked actual numeric hold acquisition and release during an IndexedDB save, verified the stored bytes, advanced the world, loaded the same saved hash, energy and speed, then resumed and observed further clock advancement. We did not observe the short real hold in the rail text, which polls every 800 ms. Measured behind-speed at requested ×64 and deep time 10 appeared together on all three viewports. The Game dialog was nonmodal, focused on opening and restored icon focus on Escape.

Normal-mode cancellation used the real unlocked Raise land tool with finite authoritative bank and full save hash. Both stayed equal after Escape. Designer placement increased the authoritative lineage count using an actual map click. Move Land changed the world on its first click. Escape cleared the carry and prevented the second change. It left the first change applied on all three viewports. No rollback was observed.

The first supplemental attempt tried a locked quake tool in normal mode and overrequired the appearance of a short real hold in the rail. Its logs and source remain archived independently of the corrected checks.

## Reproduction

Set NODE_PATH and CHROME_PATH to the existing audit Playwright directory and Chrome executable. From the pinned checkout run node tests/serve.js tests/v_visual005_r2.js with W/H 1400/850, 400/850 and 360/800. For the supplement set V5_BOOT to the native bootstrap adapter directory from c26656bd5223b9c81426b0be210f035ed42db93e, set NATIVE_BOOT_TIMELINE to a fresh path and run node --require the absolute bootstrap-preload path, followed by tests/serve.js and the absolute supplement.js path. Raw logs, screenshots and boot timelines are adjacent.
