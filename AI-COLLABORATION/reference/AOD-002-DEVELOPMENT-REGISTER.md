# AOD-002 Development Register

Campaign: procedural content modules, built independently of the renderer.
Governance unchanged: no merge to main, no reference-hash re-cut, no save-schema change,
no self-acceptance. M6-REP-01 R4 (`c3dabc9`) stays CANDIDATE READY FOR AUDIT and is not revisited here.

Status values: NOT STARTED / IN PROGRESS / IMPLEMENTED / IMPLEMENTED — PARTIAL VERIFICATION /
CANDIDATE READY FOR AUDIT / BLOCKED / EXPERIMENTAL / SUPERSEDED / REJECTED BY DEVELOPER.

## Queues

**A — Implementation.** Unblocked; runs whether or not a browser exists.

| ID | Package | Status | Commit | Evidence |
|----|---------|--------|--------|----------|
| WP-02 | Procedural tree and plant architecture (`spike2/procedural/flora.js`) | IMPLEMENTED — PARTIAL VERIFICATION | `d14fe95` | 22 checks; 1,075 tris default tree, 394 under a 400 cap, 200 trees in 247–296 ms |
| WP-03 | Animal anatomy and gait mathematics (`fauna.js`, `animation.js`) | IMPLEMENTED — PARTIAL VERIFICATION | `d14fe95` | 29 checks; 20/15/24/17/18 bones by plan; seam delta 3.9e-4 rad; IK residual 0 reachable |
| WP-04 | Fungal morphology (`fungi.js`) | IMPLEMENTED — PARTIAL VERIFICATION | `d14fe95` | 13 checks; five forms, 132–220 tris; 500 bodies in 40.4 ms |
| WP-05 | Ground camera, terrain materials, atmosphere (`camera.js`, `materials.js`) | IMPLEMENTED — PARTIAL VERIFICATION | `d14fe95` | 19 checks; 437 rebases, world position bit-identical, naive control drifts 0.815 m |
| WP-06 | Settlement geometry and shared budget (`settlement.js`, `budget.js`) | IMPLEMENTED — PARTIAL VERIFICATION | `d14fe95` | 29 checks; 2,000 buildings in 6 ms; growth 20 → 233 keeping all ids |
| WP-07 | Tile streaming planner and contextual HUD (`tilestream.js`, `hud.js`) | IMPLEMENTED — PARTIAL VERIFICATION | `d14fe95` | 16 checks; 200-frame boundary shuttle, 0 evictions; antimeridian and pole cases |
| WP-09 | Procedural harness page (`procedural/index.html`, `lab.js`) | IMPLEMENTED — PARTIAL VERIFICATION | `d14fe95` | 12 export checks; not drawn in a browser yet |

**B — Browser verification.** Ordered, independent of A.

| # | Target | Why it is queued |
|---|--------|------------------|
| B-1 | `spike2/procedural/index.html?view=wide&seed=1` | **PARTIAL** — rendered at 320x899: scene is lit, sky/fog/terrain visible, HUD shows 223 instances / 25,105 tris / 25 draw calls. Defects seen: pale near-white ground and large white settlement fields, trees read as bare twigs at this distance, and the legend panel overlaps the HUD at narrow widths. |
| B-2 | same page, `?view=forest`, `?view=fungi`, `?view=fauna`, `?view=town` | **QUEUED** — the four subject views were not opened; the count above is the harness's arithmetic total, not `renderer.info`. |
| B-3 | `?seed=1` twice, `?stats=1` | Determinism of instance and triangle counts across loads |
| B-4 | Wire `flora`/`fungi` into `spike2/live/main.js` behind a flag, then the same four views | Integration with real terrain, not the synthetic patch |
| B-5 | `tilestream` adopted in `main.js` residency | Multi-tile ring, hysteresis feel, frame cost |
| B-6 | Camera and materials in `main.js` | Ground-level walk, snow line by latitude, fog range |
| B-7 | HUD model rendered | Notice expiry and prompt bar in the real panel |

**C — Independent audit.** `M6-REP-01` R4 `c3dabc9` (queued). AOD-002 modules: not yet submitted; browser evidence is a prerequisite for a fair visual audit.

**D — Integration.** Not started. Requires B-4/B-5 evidence plus Director authorisation.

## Findings worth carrying forward

- `settlement.js` and `budget.js` are UMD; every other procedural module is an ES module. The harness loads them with classic script tags. Unifying them is a one-file change each, deliberately not made yet because their suites and evidence are frozen at `d14fe95`.
- The harness's triangle figure is arithmetic from module budgets, not `renderer.info`. B-2 must replace it with a measured number.
- The animal rig in the harness poses independent bone pivots; there is no skinning or hierarchical solve yet.
