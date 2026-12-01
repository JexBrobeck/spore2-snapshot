# PERF-003-A — candidate runtime verification plan

**Archive record.** Revision 1 · 2026-12-01. Candidate `b4b2a01822efa300b3c4b61203f8ced77a97c62f` (source-approved;
runtime verification and integration pending). Frozen successor `2b21e91bb0c05656c61cf00b2b518e388a6a0550`.
Status: **submitted for approval**. Nothing in this plan has been implemented, no tooling has been retargeted, and no
browser has been run here (this environment has none).

## 1. What has to be decided

Two things, and only two:

1. **How the candidate's numbers are obtained without weakening the production guard.** The canonical tools must keep
   rejecting drift from `2b21e91`; the candidate's performance evidence must still be attributable to an exact commit.
2. **What the evidence is allowed to decide.** A p99 at or below 33 ms on the candidate is the first M1 performance
   measurement of a candidate build. It is not M1 acceptance, which needs the full criteria set, the visual record and
   independent verification.

## 2. Why the canonical guard rejects the candidate (the constraint, stated exactly)

`lib/audit.js` compares the shipped tree against the frozen successor:

```
git diff --quiet 2b21e91bb0c05656c61cf00b2b518e388a6a0550 -- . ':(exclude)AI-COLLABORATION'
```

Three paths differ on the candidate — `vis3d-surface.js`, `tests/t_terrain_identity.js`, `tests/run.js` — so
`repoState().productionMatchesFrozen` is `false`, `productionGuard` records
`production-matches-frozen: false … a real difference, not a git failure`, `validityOf` turns that failed guard into
`validity: invalid`, and `A.finish` returns `failed: 1`. This is correct behaviour and must not change.

The practical consequence: on a candidate worktree the unchanged tools still **write their full measurement JSON**
(standing p99 sample, descent windows, profiles, traces, equivalence records) but label the run `invalid` with the drift
reason. The numbers exist; the verdict does not. That is the right shape for comparative candidate evidence, and it is
what the plan uses.

## 3. Approach A — recommended, no tooling change

An **isolated verification worktree** at the candidate commit, plus a **candidate-identity adapter** that sits beside the
evidence, not inside canonical tooling.

```
git worktree add --detach /path/to/verify-b4b2a01 b4b2a01822efa300b3c4b61203f8ced77a97c62f
```

The adapter (a new script written into the evidence directory when the run is authorized, in the same style as the
deposit's `readiness-adapter.js`; it is *not* added to `AI-COLLABORATION/reference/audit-tools/`):

1. **Asserts the exact diff, before anything is measured.** `git diff --name-only 2b21e91 <candidate> -- . ':(exclude)AI-COLLABORATION'`
   must equal exactly    `vis3d-surface.js`, `tests/t_terrain_identity.js`, `tests/run.js`. One extra path, or one of these
   missing, refuses the run. `git merge-base --is-ancestor 2b21e91 <candidate>` must be true, and the candidate's parent
   must be `be6c610` (the approved evidence-integration commit it was cut from), or the run is refused and the reason
   reported. Both assertions hold on the branch as pushed: `2b21e91` is an ancestor of `b4b2a01`, and the production diff
   between them is exactly those three paths.
2. **Records both identities** in `candidate-identity.json`: `frozenTarget`, `candidateHead`, `frozenAncestor`, the exact
   path list with blob hashes of each of the three files at both commits, and the criteria source `2caed75`.
3. **Runs the unchanged tools** (readiness adapter + `AUDIT_MODULE`), exactly as the PERF-002 evidence was produced:
   `preflight.js`, `perf-closeup.js` (uninstrumented, then profiled), `transitions.js`.
4. **Preserves their results unedited**, including `production-matches-frozen: false` and `verdict: invalid`. The adapter
   adds one guard of its own, and only to its own summary file: `candidate-diff-exact` (the assertion in 1). It never
   rewrites, suppresses or reinterprets a canonical guard, and it sets no pass.
5. **Runs no canonical self-test on the candidate tree.** The canonical self-test is run in a clean worktree at
   `2b21e91` (it is 90/90 there), where its guards are meaningful; the drift-path crash acknowledged by the director is
   therefore never part of candidate evidence.

What this buys: numbers with a proven provenance, and a canonical record that still says "this tree is not the frozen
successor" — which is true. What it does not buy: a canonical `pass`. Any statement that the candidate "passes" is made
by the director reading the evidence, not by a tool verdict.

## 4. Approach B — optional, requires explicit authorization first

If a canonical verdict for the candidate is required, the minimal mechanism is an **optional identity target** in
`lib/audit.js`:

- `AUDIT_IDENTITY_SHA` (unset by default). When unset, nothing changes: the target is `FROZEN_M1` and every canonical
  guard behaves exactly as now.
- When set, the diff is taken against that SHA, and the result records **both** `identityTarget` and `frozenTarget`,
  plus a distinct guard id (`production-matches-identity-target`) so a run against a candidate can never be mistaken for
  a run against the frozen successor.
- `M1.source` and every threshold stay on `2caed75`/`2b21e91`; the acceptance criteria do not move.

This is a tooling change. It is **not implemented here** and should not be until it is reviewed as one, because it edits
the file that defines the guard. It also needs a self-test addition proving that the default path is unchanged — which
is the same file whose drift-path crash is currently acknowledged.

**Rejected outright:** pointing `FROZEN_M1` at the candidate in the verification worktree; marking drift as "unknown";
suppressing the guard in the adapter; editing the frozen commit; running the tools outside git so the guard cannot see
the tree. Each of those would make the evidence unable to say which build produced it.

## 5. The runtime verification itself

Environment: the machine and profile that produced the accepted PERF-002 evidence (Windows, Chrome 158, 1400 × 850, DPR 2,
ANGLE Intel UHD 630 / D3D11, no CPU throttle, `?nostart`), so the numbers are comparable to the failure they must be
compared with. One page per run; the same fixture `settled.s2w.txt`; the same tile chosen by `findTile`.

| Step | Tool / check | What it is for |
| --- | --- | --- |
| 1 | `node --check` on the two changed JS files; `tests/t_terrain_identity.js` | the candidate's own regression suite: **14/14** on the candidate worktree |
| 2 | `preflight.js` | harness valid: fixture, living tile, surface mounts, 3D active |
| 3 | `perf-closeup.js`, `AUDIT_PROFILE=0 AUDIT_TRACE=0` | the acceptance-shaped sample: 3D standing p99 against ≤ 33 ms |
| 4 | `perf-closeup.js` profiled | `reliefKey`'s share must collapse: the frozen build shows 4.966 %, the candidate should show it only at mount, not per frame. This is the direct confirmation that the change did what the source says, independent of frame timing |
| 5 | `transitions.js` | descent maximum and the climb; A is not expected to move them, and a move is a finding |
| 6 | `v_3d_surface.js` (+ desktop) | the page-level surface test still passes on the candidate |
| 7 | Equivalence, read from the results | for the same tile: `surfaceInfo()` triangles / calls / plants / fungi / animals and `surfaceDebug()` structural and ecology keys must be **identical** to the frozen build; `debug().frame.winKey` must be the same signature, `winStale` false, heights present, and `frame.instances` unchanged |
| 8 | Repeated: steps 3–5 three times per build, alternating | the difference between builds must be larger than run-to-run variance to mean anything |

Explicitly **not** done: no threshold change, no organism or geometry reduction, no deselection of samples, no re-running
until a pass appears. A sample that misses 33 ms stays a failure.

## 6. What each outcome would mean

- **Candidate p99 ≤ 33 ms, and the profiled run shows `reliefKey` gone from the per-frame path, and equivalence holds.**
  The correction is verified: it removes the measured per-frame work without changing what is drawn. M1 performance
  acceptance for the standing criterion becomes arguable; the descent criterion is unaffected by A and still fails until
  PERF-003-B attributes it.
- **Candidate p99 between 33 and 33.4 ms.** Inconclusive: the gap is inside the run-to-run variance the PERF-002 evidence
  already shows (33.4 uninstrumented, 33.6 profiled). Do not call it a pass.
- **Candidate p99 > 33.4 ms.** The correction made the standing sample worse or the variance dominates. Report it as a
  failure and do not integrate.
- **Equivalence differs in triangles, calls or the terrain signature.** The correction changed output, not just cost:
  stop, do not integrate, and treat it as a defect in the change.
- **`reliefKey` still appears per frame in the profile.** The change is not in effect on that build (wrong worktree, or
  an older tree): stop before interpreting any frame timing.

## 7. Approval requested

1. **Approach A** as the verification mechanism: isolated worktree at `b4b2a01`, evidence-side adapter, unchanged tools,
   results preserved with their `invalid` identity verdict, no tooling change. (Recommended.)
2. If a canonical verdict is wanted, authorization for **Approach B** as a reviewed tooling change before any candidate
   run, or a decision to proceed with comparative evidence only.
3. The acceptance frame: whether a verified candidate with p99 ≤ 33 ms should then be **held** (as this plan assumes)
   until PERF-003-B's attribution is available, since the descent criterion independently fails today.

## 8. What this plan does not do

- It does not merge `b4b2a01`, retarget `FROZEN_M1`, change thresholds, fixtures, hashes or save formats.
- It does not implement Approach B, or any part of the adapter, before approval.
- It does not treat the audit self-test's drift-path crash as a reason to relax the guard.
- It does not make M1 accepted. M1 remains unaccepted, and M2–M6 remain held.
