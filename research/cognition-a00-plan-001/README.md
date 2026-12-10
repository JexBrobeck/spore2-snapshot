# COGNITION A00 preparation — independent review, plan and worker dispositions

**Research only. A00 is not implemented. No R2, no G0, no Worker migration, no training, no
production change, no CI dispatch.** 2026-12-10.

| Field | Value |
|---|---|
| base | `e6979ab40eaafd3f9aee947bce54b9ca9004ca59` (R1c, frozen) |
| design package | received unchanged in `received-design-package/`, SHA-256 manifest included |
| branch | `research/cognition-a00-plan-001` |
| runtime used for checks | CPython 3.11.9 (Windows), Node v22.13.0 (Windows); not the qualified runtime |
| production files changed | none |

## Contents

| File | What it is |
|---|---|
| `00-INDEPENDENT-REVIEW.md` | Review of the received package: what I re-executed, what matched, findings F1–F14, reconciliation with the full spec, new findings G1–G10 |
| `01-A00-IMPLEMENTATION-PLAN.md` | **Revision 2, against the spec's real ten gates**: modules, data contracts, rejection codes, 2,168 subcases, 33 plants, execution rules, open rulings |
| `02-WORKER-DISPOSITIONS-WF01-05.md` | W-F01 reject out-of-order; W-F02 save at a pending half; W-F03 revision versus tick; W-F04 what recovery really guarantees; W-F05 scale claims only for tested workloads; authority versus observation |
| `03-PROPOSED-A00-ASSIGNMENT.md` | The bounded assignment text for approval |
| `received-design-package/` | The six received files (spec included), byte-identical, with `MANIFEST.sha256` |
| `tools/` | The three independent checks I ran: `verify_locus_and_layout.js`, `verify_legacy_three_paths.js`, `compare_control_results.py` |

## What I checked, and what it showed

I re-ran the received control program unchanged on a different Python version, wrote a new Node
implementation of the locus key and layout, and read the production prefix behaviour at the pin.

- The control program **passes** again: 9 positive cases, 7 plants, same verdicts per row.
- The locus key is **portable**: my Node run gives the package's two variates exactly
  (0.4939034123419014 and 0.2264143939972071), with canonical ASCII bytes.
- The layout counts are **arithmetic, not assertion**: 138 / 202 / 140 / 206 / 202 and the shared
  feed-forward intersections 138 / 104 / 138.
- Cross-runtime floats are **not bit-stable**: 46 differences, largest 2.22e-16, between
  CPython 3.13.5/Linux and 3.11.9/Windows. Verdicts do not change; "exact" must mean same runtime.
- Production enables **8 / 10 / 12 / 14** senses at prefixes 3/4/6/8, so the design's all-14 default
  cannot be used for legacy equivalence.
- Production `brainRun` with nh=12 **does not reject**: it returns a finite, wrong answer.
- The A00-01 battery shape works: **6,000/6,000 exact comparisons** across `brainRun`, `think` and
  `forward` at prefixes 3/4/6/8 with Float32 and Float64 weights, max difference 0.

Revision 2: the full spec arrived after the first delivery. `01` is rewritten against its ten
gates, and `00` §7–§9 reconcile the earlier findings with it.

## Limits

- No A00 module exists; nothing here is an implementation.
- Windows only. The qualified Linux runtime is still owed.
- The received package's promised 12-vector file was not delivered; my check reproduces two of the
  values it describes.
- The findings are about the package and the source at the pin. They are not claims about R1
  results, R2 outcomes or any trained model.

## Containment

All additions are under `research/cognition-a00-plan-001/` and
`AI-COLLABORATION/evidence/cognition-a00-plan-001/`. `research/cognition-001/**` and
`research/cognition-design-001/**` are untouched.
