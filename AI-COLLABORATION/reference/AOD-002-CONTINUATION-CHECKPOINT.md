# AOD-002 continuation checkpoint

Written at the end of the second AOD-002 session. Read this first; it is enough to resume.

## State

- Branch `aod-001/surfaces` at `fd3deb7` (pushed). Session 1 head `d14fe95`.
- Eleven modules in `spike2/procedural/` (ten ES modules plus UMD `settlement.js`/`budget.js`), seven suites plus
  the harness export test — **241 checks passing**: rig 30, fauna 29, fungi 29, settlement 67, tilestream 23,
  flora 32, camera+materials 19, harness exports 12.
- The harness page has now been rendered in a cloud browser at 1280×800 in all five views, and at 320/480/768/1280
  for the panel layout. Screenshots and measurements:
  `spore2-docs/AI-COLLABORATION/renders/aod-002/wp09-lab/`.
- M6-REP-01 R4 `c3dabc9` on `m6-rep-01-stable-anchors`, awaiting independent audit and requiring further correction;
  queued separately and not revised this campaign.
- **AOD-002-AUDIT-01** is archived at `AI-COLLABORATION/reference/AOD-002-AUDIT-PART-1.md`, with the auditor's
  probe at `AI-COLLABORATION/reference/audit-tools/aod002-independent-probes.cjs` and a Freebuff diagnostic run at
  `AOD-002-AUDIT-PART-1-RUN-AT-fd3deb7.md` (3 passed, 11 failed at `fd3deb7`). Its corrections live in **Queue E**
  of the register and must not be started inside the visual or biologic integration work. Codex runs the
  authoritative probe pass after PERF-003. Published at `ac2802c` on `m6-spike-2-5-scale`; the two archived files
  are byte-identical to the supplied documents (SHA-256 `1b13724f…` and `89a48c21…`).
- **AOD-002-AUDIT-02** (biology, 19 findings) is archived at `AI-COLLABORATION/reference/AOD-002-AUDIT-PART-2-BIOLOGY.md`
  with its probe at `audit-tools/aod002-biology-probes.mjs`. Executed on an archive of the frozen target `d14fe95`
  (0 passed, 13 failed) and at head `a624bf0` (1 passed, 12 failed), recorded in
  `AOD-002-AUDIT-PART-2-BIOLOGY-RUN.md`. Queue F reconciles it: FU-02 already fixed, FL-02/FL-06 are the WP-02b
  canopy defect, FL-01/FU-01/SET-04 are one winding family, and FL-03 regressed since the freeze. BIO-ADAPTER-01 is a
  queued contract, not an authorization.
- **AOD-002-AUDIT-03** (camera, materials, HUD; reviewed `fd3deb75`) is archived at
  `AI-COLLABORATION/reference/AOD-002-AUDIT-PART-3.md` as a transcription of the text delivery. All eighteen findings are
  open, because `camera.js`, `materials.js` and `hud.js` are unchanged since the freeze — there is nothing to
  de-duplicate. Queue G holds them; the camera suite reproduces 19/0 here, and the HUD still has no suite of its own.
  The audit campaign across the ten procedural modules is now complete; the next priority is integration (B-4) over
  further specifications.
- Register: `AOD-002-DEVELOPMENT-REGISTER.md`. Environment limits: `AOD-002-ENVIRONMENT-CAPABILITIES.md`.

## What the browser changed

Four of this session's six fixes exist because the harness was actually looked at: vertex colours were uploaded
as linear (chalk ground), leaf thinning assumed two quads per anchor (frond trees overran their cap), coarse LODs
shrank the tree, and the rig's root ignored its rest orientation (animals stood on their tails). Each now has a
check that fails on the old behaviour. Trust the picture over the green suite.

## Next three tasks, in order

1. **WP-02b — flora into the real renderer.** In `spike2/live/main.js`, behind `?flora=1`, replace instanced
   vegetation with `flora.js`: species from the site's ecological records, model seed = species + canonical anchor
   id, LOD by distance with geometry cached and never rebuilt on camera motion, per-region triangle/instance
   budgets from `budget.js`, geometry disposed on tile eviction, existing renderer untouched as the default path.
   Mark M6-REP-01 R4 as an experimental dependency wherever anchor ids are consumed.
2. **WP-03b/WP-04b** — `?fungi=1` (all five kinds, record → morphology, independent budget) and `?fauna=1`
   (one rigged creature, `poseLocomotion` per plan, ground-following) in the same renderer.
3. **B-4 then B-5** — browser-verify those flags on real terrain and record `renderer.info`; then add the missing
   admission hook to `spike2/stream.js` so `tilestream.planFrame` can order builds rather than only rank them.

If no browser is available: do WP-02b source integration anyway, keep the suites green, commit with "browser
verification pending", and queue B-4 rather than waiting.

## Commands that work

- Suites: `cd spore2-aod && for t in tests/t_aod_*.js; do node "$t"; done` (each prints `N passed, M failed`)
- Export contract: `node spike2/procedural/lab-exports.test.mjs`
- Serve: `cd spore2-aod && setsid nohup python3 -m http.server 3000 --bind 0.0.0.0 > /tmp/srv-aod.log 2>&1 &`
  then `cloud_show_dev_server(3000)` for a ticketed origin; stop by PID, never `pkill -f`.
- Harness flags: `?view=wide|forest|fungi|fauna|town`, `?plan=quadruped|biped|hexapod|serpent|flyer`,
  `?seed=`, `?stats=1` (sets `window.__labStats`), `?ui=0` (no panels), `?flora=0` (stand-in crowns), `?fog=0`.
- Browser work needs `preview_open` with `mode: "browser"`, then `preview_playwright` with
  `page.setViewportSize({width:1280,height:800})`; `preview_screenshot` alone captures a 320 px viewport.
- Push: `git -c credential.helper='!f() { echo username=x-access-token; echo "password=$GITHUB_TOKEN"; }; f' push origin <branch>`

## Bump on change

`lab.js` imports every module with `?v=aod2s2`. A stale ES module in the browser cache once made a correct rig fix
look inert. Bump `LAB_BUILD`, the import suffixes and the two `<script src>` tags in `index.html` together.

## Do not

Merge to main, re-cut reference hashes, alter save formats, touch terrain R3.1 `d08d5b1`, VISUAL-005 R3 `810af9c`,
or M6-REP-01 R3 `6053228` evidence, or mark anything accepted. M6-REP-01 R4 is audited, not revised.
