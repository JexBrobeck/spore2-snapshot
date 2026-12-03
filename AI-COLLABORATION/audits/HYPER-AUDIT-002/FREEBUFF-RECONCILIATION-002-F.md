# HYPER-AUDIT-002-F — reconciliation and corrective continuation

**Status:** additive successor to `FREEBUFF-REPORT.md` (`6ed473c`). The original report is preserved
byte-for-byte on this branch; this file corrects it and records what was subsequently reproduced.
**Date:** 2026-12-03.
**Canonical:** `main` = `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`.
**Nature:** evidence and status only. No merge, no reference recut, no save-schema change, no threshold
change, no edit to R4 simulation records.

---

## F.1 The coastal coordinate was documented; the earlier aquatic conclusion was wrong

The coordinate is in
`AI-COLLABORATION/reference/AOD-002-DEVELOPMENT-REGISTER.md`, in the measured-scenes table at
commit `2358ab31d3f272845286ccb60cb6a85f4cf4d496` (lines 744–750; the exact row is line 749):

```
| `lat=17.5&lon=-167.5&fauna=1&flora=1&fungi=1` | 76 representatives: 12 fish / 42 flyers / 22 quadrupeds; 728 capsule + 96 membrane matrices at build; flyer clearance 1.22–1.23 m; 0 errors |
```

Reproduced against R4 (`wp-03c-r4` `8e5c3897`) before any R5 change:

- **76 representatives: 12 fish / 42 flyers / 22 quadrupeds.**
- 824 matrices (728 capsule + 96 membrane); 0 console/page errors.
- `homeGroundM = 0.184` — the home point is just above the water line, not dry inland.
- Evidence: `wp-03c-r5:evidence/r5/coastal-r4.json` and `coastal-r4.png`.

The earlier audit statement that no reachable site had ground below the water line was reached from the
R4 Set A fixtures, which were placed at **terrestrial** sites; it did not test this geographic override.
The historical 12/42/22 evidence is therefore valid. Aquatic availability is now demonstrated at this
coordinate, while the visual qualification of the aquatic bodies remains a separate, open question (F.6).

## F.2 Canonical 3D existed before the later visual branches

`main` (`5011a3c`) contains an optional WebGL globe, system view and close-up path through
`vis3d-loader.js` and its siblings (`vis3d-core.js`, `vis3d-models.js`, `vis3d-surface*.js`), wired from
`index.html`. This is canonical, integrated presentation.

The later M1–M6 visual stacks (`visual-003-m2-cosmic-exploration` `982d5c8e`,
`visual-005-m4-planetary-immersion` `188a4964`, `visual-005-living-atlas-interface` `810af9c3`,
`m6-spike-1` `ee3d925c`, `m6-spike-2` `82c33dd8`) are **experimental, unmerged advances**. They must not
be described as the only 3D capability, and canonical 3D must not be described as those milestones.

## F.3 Historical narrow Verified findings remain verified in their recorded scope

This reconciliation does not withdraw earlier acceptance. The original report's acceptance crosswalk
(§4) remains the record: AUD-001 naming-stream determinism, AUD-002 split timer, AUD-003 save markup,
AUD-004 split-step and the other rows marked **Verified** are verified **within the source/model scope and
date recorded there**. Their caveats (for example, browser execution pending for AUD-003) remain part of
the finding.

What is not established is a blanket acceptance of the repository, a milestone, or a visual surface.
“No current milestone is accepted” and “nothing has ever been verified” are different claims; only the
first is true.

## F.4 CAM-03 is provisionally reclassified

The original report recorded a 2049.5 m local displacement with zero rebases as a movement-API defect.
The probe wrote `rig.world` directly, bypassing `stepWalk`/`stepFly`, which are the only paths that call
the rebase at `rebaseDistance`. A direct-position write therefore does not establish a defect in normal
movement.

**Provisional disposition:** not reproducible as a movement-path defect. The **restore/teleport rebasing
contract remains open**: any path that restores or teleports a rig must state whether it rebases, and that
contract is not yet written or tested. This is a narrowing, not an acquittal of every camera/position
path.

## F.5 Branch inventory refreshed; the 49-branch table is a dated observation

The original report enumerated **49 remote branches** at audit time. That table is preserved as the
2026-12-03 audit observation and is not the current exhaustive count.

Current inventory on 2026-12-03, after publishing this cycle's branches:

```bash
git ls-remote --heads origin | wc -l    # 60
```

**60 remote heads.** New this cycle include:

- `audit/hyper-audit-002-freebuff` (this reconciliation; the branch head moves with documentation
  follow-ups, so pin it with `git rev-parse` rather than a number in its own text);
- `onboarding/current-status` (`b4e4f3a0`, documentation successor, pending approval);
- `wp-03c-r5` (`18b5653`, fauna successor);
- `research/world-persistence-001-r4` (`ee0c6c8e`, R4 archival, 40/40).

Other branches also appeared between the audit and this count, so “49 + 4” is not the arithmetic. Counts
drift with every evidence branch. Quote the method and date, not only the number.

## F.6 R5 fauna successor — technical corrections and honest visual result

Branch `wp-03c-r5` (`18b5653`), isolated from R4. The R4 branch is preserved unchanged.

Corrected and tested:

- non-finite habitat points and zero-sample sweeps are now refusals, not passes;
- footprint probes include four diagonals, so a corner between axis probes is tested;
- water contact can require a real `minDepth` (aquatic fixtures request 0.35 m);
- air contact without a `flightY` is `no-flight-level`, not a silent clearance skip;
- land margin is a parameter;
- the inspector gates on **projected-area coverage** (`MIN_COVERAGE = 0.55`), with a new
  `subject-partially-obscured` state, instead of a centre ray only;
- serpents build one tapered axial chain, not a trunk plus a second chain;
- fixture shape is plan-aware, and fixture anatomy is declared (torso, girth, stance, head, neck, limb
  radius);
- aquatic fixtures scan a tile for deep water and are built at full near-band detail.

Discriminating tests: `wp03c-r5.test.mjs` 9/9; the R4 suite remains green. The area gate is not
decorative: on `site=grass` the land fixtures return coverage 0 / `subject-partially-obscured`, which is
the auditor's foreground-overlap finding measured rather than argued.

Personal inspection of the captures:

| Fixture | Result |
|---|---|
| quadruped | legible as a quadruped; crude, not accepted |
| worm | legible limbless aquatic body; no eyes because the record has none |
| fish | partly legible: continuous body, snout, tail fin; dark slab, rectangular tail |
| biped | failed: upright stack of capsules, tiny head, no readable arms |
| hexapod | failed: six legs visible, body a small segmented lump |
| flyer | failed: one wing a flat sheet, the other a stick |

Technically admitted is not visually accepted. R5 does not claim recognizably living organisms for the
three failed fixtures. The captures and sidecars are in `wp-03c-r5:evidence/r5/`, including a 24-animal
locomotion sample (23 moved, max 2.93 m in 2 s) and the residency caveat that diagnostic variant
production evicted all four resident anatomies while they remained alive outside the cache.

## F.7 Boundaries observed

No merge to `main`; no reference recut; no save-schema change; no threshold change; no R4 simulation
record edited. The onboarding successor is documentation only and awaits separate approval.
