# SPEC — LIVING-GLOBE-001 (Phase B)

**Status:** Director specification under DELEG-001. It authorizes **planning and a dry-run rebase only** until
FRONTDOOR-001 is merged. Implementation starts when the Director publishes the A-line merge SHA.

## 1. Objective

Bring the M5 globe, the best planetary image in the project, onto the integration line, so the scale ladder's middle
rung (Planet) is readable at every zoom on phone and desktop, without changing world behaviour.

## 2. Player-visible benefit

- The globe shows distinct land, shelf and deep water, relief and a soft limb at every zoom, which retires CL-017's
  grey veil.
- Watching deep time on a turning globe: the game's best moment, framed at its best.
- Drag (mouse) and swipe (touch) rotate reliably, and a rotate gesture never selects a tile (PH-06, globe part).

## 3. Source

| Item | Pin |
|---|---|
| Base | FRONTDOOR-001 merge SHA (the A line) |
| Visual stack | M2 `982d5c8e` → M3 `f20f36f8` → M4 `188a4964` → M5 `13f407ca`, which descends from the M1+BOOT successor `2b21e91`, not from current `main` |
| Contract list | INTEGRATION-COMPATIBILITY-001 `52b6fdf` (Source compatibility matrix rows VISUAL-003 through VISUAL-006) |

## 4. Approach (decided)

1. **Dry run first (allowed now).** Freebuff rebases or merges the M2→M5 stack onto `main` `5011a3c` in a throwaway
   branch `research/living-globe-dryrun` and publishes only the conflict inventory: files, hunks, and which IC-001
   contract each touches. No candidate, no host.
2. **Take the stack whole, not by cherry-pick.** IC-001 warns that partial picks can omit companion files. If a stage
   (M2 cosmic, M3 organism presentation, M4 atmosphere) carries behaviour we don't want yet, it's switched off
   behind its own setting, not cut out.
3. **Reconcile Atlas deliberately.** Atlas and M4/M5 share `index.html` script order, DOM, focus and pause surfaces.
   The A line's Atlas behaviour wins on chrome; M5 wins on globe rendering.

## 5. Scope and exclusions

**In:** globe rendering, field cache, module worker, globe navigation, the globe↔map transition as it exists in M5.
**Out:** M6 terrain/spike2, AOD, fauna R5, PERF-003 candidates (measurement only), continuous zoom (Phase C), any
simulation, RNG, save or reference change.

## 6. Contracts that must hold (from IC-001 and ACCEPTANCE-STATE-001)

1. **World identity.** Field cache and worker replies keyed by world object/generation, planet and quality. A
   same-seed replacement world never shows the old world's field.
2. **Worker lifecycle.** Rapid planet switch, view switch and new game cancel pending jobs. Stale replies are dropped.
   Worker termination on teardown. No leak across 20 switches.
3. **Fallback.** Lost context or no WebGL drops to the flat map with a message (CL-004's lesson). Never a silent
   no-op.
4. **Clocks.** Presentation clock and simulation clock stay separate. Watching never advances the world.
5. **Waterline placement** consistent between globe and map at the same tile.

## 7. Acceptance criteria

- Phase gates from `PRIORITIZED-ROADMAP.md` (model tier and reference results identical to base, BASELINE-001
  mismatch reproduced exactly, no schema diff, fixture round trips through the UI).
- Contracts 1–5 each shown by a named test or recorded run, including a same-seed replacement and 20 rapid switches.
- CL-017 state (zoomed-in globe, Codex's tile and layer) is clear at 1400×850 and 400×850.
- Zero page exceptions in a 10-minute session per viewport. Atlas behaviours re-verified.
- **Phone tier:** globe interaction at 400×850 touch, plus a phone-class device report from Codex. PERF-003-style
  timing is reported, never inferred from screenshots.

## 8. Verification and rollback

Codex executes (its own host window). GPT-6.2 audits the diff for invariance and contract coverage. Claude playtests
unprompted at both viewports. Rollback: revert the merge; the A line stays playable. With no schema change, saves stay
compatible in both directions.

## 9. Addendum (2026-12-03): dry-run result

`F-B0-LIVING-GLOBE-DRYRUN.md`: `13f407c` merges cleanly onto `5011a3c` and `e2e2405`. **Add to §7 acceptance:**
re-verify on the merged tree (a) item 14 / CL-004 3D behaviour and lost-context fallback (`vis3d-loader.js`), (b)
script order, `t_loadorder` and `?frame=0` (`index.html`), (c) banner display-only formatting and status rail in
globe view (`frame.js`), (d) five view buttons inside the viewport at both sizes (`frame.css`). Run the 13 M-series
tests in the model tier.
