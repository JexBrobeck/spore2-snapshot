# AOD-002-AUDIT-02 — execution record for `aod002-biology-probes.mjs`

**Not the auditor's run.** The auditor syntax-checked these probes and never executed them. This record is Freebuff's
execution, required by the Director's instruction to run them against the frozen candidate before evaluating successors.
Codex's authoritative pass follows its PERF-003 and Part 1 assignments.

- Report: `AI-COLLABORATION/reference/AOD-002-AUDIT-PART-2-BIOLOGY.md` — byte-identical to the supplied document
  (14,356 B, SHA-256 `9160acafc81f4c167e15c2e24934531d42fc5e763f1d251762e96f8e2dca0d8d`).
- Probe: `AI-COLLABORATION/reference/audit-tools/aod002-biology-probes.mjs`, preserved from the supplied text
  (SHA-256 `75ff45f93e0936e1f7781370bf040d6e93f69f9e3e7558672bfe0561d86b1f5e`). Unlike the report there is no
  independent original digest to compare against — the file was supplied as text, so this is a faithful transcription
  whose digest is recorded for future comparison, not a verified byte-identical copy.
- Frozen snapshot: `git archive d14fe9545d6a9e8422b0e58719be487a642eeb71 | tar -x -C /tmp/snap-d14fe95`, no working
  tree or Git metadata touched.
- Successor: `aod-001/surfaces` at `a624bf0` (WP-02b flora integration).
- Node v24, read-only probes.

## Frozen candidate `d14fe95` — 0 passed, 13 failed, exit 1

```
FAIL FL-01 trunk triangle orientation agrees with vertex normal inward winding
FAIL FL-02 crossed leaf cards are not coplanar leaf cards share one plane
FAIL FL-03 a supported small tree cap is hard actual 69
FAIL FL-03b custom sides cannot overrun the supported cap actual 90
FAIL FL-04 fern requested budget is respected or explicitly rejected actual 352
FAIL FL-04 grass requested budget is respected or explicitly rejected actual 152
FAIL FA-01 limb lengths match emitted skeleton hindL_upper: recorded 0.3, actual 0.30080558505453314
FAIL FA-02 torso girth follows declared girth exponent observed ratio 5.050489510489511
FAIL AN-01 collinear IK pole produces valid reachable knee knee length 0.5
FAIL AN-02 gait stance and footfall lift agree hindL: 0.5 != 0
FAIL FU-01 cap stem faces outward inward stem winding
FAIL FU-02 mature descriptor agrees with built mature geometry descriptor capRadius mismatch 2.659 vs 2.951
FAIL FU-03 unsupported morphologies rejected explicitly Missing expected exception
0 passed, 13 failed (independent proposed requirements)
```

Every proposed requirement fails at the audited revision, which is what the report predicted. Nothing here contradicts
the report's source reading.

## Current head `a624bf0` — 1 passed, 12 failed, exit 1

```
FAIL FL-01  inward winding
FAIL FL-02  leaf cards share one plane
FAIL FL-03  a supported small tree cap is hard actual 84        (was 69 at the freeze)
FAIL FL-03b custom sides cannot overrun the supported cap actual 108   (was 90)
FAIL FL-04  fern … actual 352        FAIL FL-04 grass … actual 152
FAIL FA-01  hindL_upper: recorded 0.3, actual 0.30080558505453314
FAIL FA-02  observed ratio 5.050489510489511
FAIL AN-01  knee length 0.5
FAIL AN-02  hindL: 0.5 != 0
FAIL FU-01  inward stem winding
PASS FU-02  mature descriptor agrees with built mature geometry descriptor
FAIL FU-03  Missing expected exception
1 passed, 12 failed (independent proposed requirements)
```

Three facts matter for the queue:

1. **FU-02 is already corrected.** The session-2 fungi work made `describe` and `build` derive their dimensions from one
   seed namespace, and the probe now passes. Nothing should be re-opened here; the correction predates the report.
2. **FL-03 regressed in absolute terms.** The freeze emitted 69 triangles for a 64-triangle cap and 90 with
   `trunkSides: 12`; the head emits 84 and 108. The session-2 flora work (species descriptors and leaf-style budgets)
   increased the overshoot rather than fixing it. The budget contract was never enforced in either revision.
3. **Nothing else moved.** Twelve findings are unchanged, including every winding defect and both IK/gait mismatches.

## What the probes do not cover

The report lists nineteen findings; the probes exercise eight of them (FL-01 through FL-04, FA-01, FA-02, AN-01, AN-02,
FU-01 through FU-03). These have no probe and must be verified by other means: **FL-05** (crown radius is metadata),
**FL-06** (LOD regenerates the tree instead of simplifying it), **FA-03** (mass rerolls identity), **FA-04** (serpent
chain doubles back), **AN-03** (gait is quadruped-only, no hierarchical FK), **FU-04** (bracket lobe edges), **FU-05**
(puffball origin embedded in the ground), **FU-06** (no caller budget, growth-dependent topology).

A passing probe is not acceptance, and a failing probe is not a bug in the probe: these are requirements the auditor
wrote as expected-to-fail.
