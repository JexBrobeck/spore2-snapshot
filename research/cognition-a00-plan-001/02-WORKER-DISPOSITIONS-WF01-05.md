# Worker contract dispositions W-F01–W-F05

Design only. Base `e6979ab`. No Worker exists; no production change. These dispositions settle five
open points in `research/sim-thread-feasibility-001/WORKER-CONTRACT.md` at
`7ea862fd3046f3cc9cc9b4554084c533b1cac4d1`. Each answer names the rule, the test that enforces it,
and the cost.

## W-F01 — out-of-order commands: reject, do not reorder

**Decision: reject.** A command whose `seq` is not the next expected value in its epoch is refused
with `rejected{reason:"stale-seq", expected, got}` and has no effect. The sender must resynchronise
(request a snapshot) before it sends again. The Worker never applies a later command early and never
holds a missing gap open.

Why not reorder inside the Worker: a gap is indistinguishable from a lost command, so buffering
either stalls the world without a declared timeout or silently re-times a player action relative to
steps. Both are worse than a visible refusal. Posting order on one channel is preserved anyway, so
an out-of-order arrival already means a sender defect.

Rules:

1. `seq` is per epoch, starts at 1, and must equal `lastApplied + 1`.
2. A refusal increments `rejectedCount` and is reported once per epoch in the next frame.
3. The main thread may re-issue the same intent with the next `seq`, and must count it as
   `reissued`, so a replay log shows two attempts. A re-issue is not a retry of an applied command.
4. Snapshot and save requests are idempotent: a repeated request at the same `seq` returns the same
   result and is not counted as a reapplication.

Test: send `seq 5` before `seq 4`; assert 5 refused, 4 applied, world equal to the 4-only run, and
`rejectedCount === 1`. Plant: apply in arrival order; the fingerprint must differ.

Cost: a player action can be refused. The UI must show it. This is a product decision, not a
simulation one.

## W-F02 — save while paused with a pending transaction

**Decision: allow, and bind the half.** A save request is honoured at a pause point even when the
world is between the two calls of a split step.

Rules:

1. Pause does not complete a pending half. Pause is a boundary for commands, not for the step pair.
2. A paused save captures the world plus `_half`, `_jd` and the owner body id, and records
   `phase: "mid-transaction"`.
3. Reload restores that phase. The first step after resume completes the transaction before any new
   whole step is counted. The calendar advances once, as it would have without the save.
4. The save is refused (`reason:"inconsistent-phase"`) only if `_half` is set while `_jd` is absent.
   That state must never be produced; refusing it turns a latent corruption into an error.
5. The identity hash covers `_half` and `_jd`, so two saves with different phases cannot compare
   equal.

Test: pause deterministically after the first half, save, load, run 48 steps, compare with a
straight run of the same world. This is a stronger case than the existing mid-year test, which saves
at a whole-step boundary.

## W-F03 — state revision is not the completed tick

**Decision: two counters.** `tick` counts completed whole steps. `rev` counts authoritative
mutations, including commands. They are not the same number and neither replaces the other.

| Field | Meaning | Changes on |
|---|---|---|
| `tick` | Completed whole steps in the epoch | A whole step, and only that |
| `rev` | Monotonic state revision in the epoch | Any authoritative mutation: step, grant, claim, restore, intervention |
| `epoch` | World identity | Load, reset, new game |

Rules:

1. Frames carry `{ epoch, tick, rev }`. A delta declares `baseRev`.
2. Presentation caches are keyed by `(epoch, rev)`. A frame with a lower `rev` is discarded.
3. A save records `tick` and `phase`; `rev` is informational and resets on load, because it is a
   runtime counter, not world state.
4. `tick` never jumps and never repeats inside an epoch. `rev` may advance several times between
   two ticks.

Test: pause, apply a grant at a fixed `tick`, then resume. Assert the frame after the grant has the
same `tick` and a higher `rev`, and that a stale frame with the old `rev` is discarded. Plant: key
caches on `tick` alone; the grant is not painted.

## W-F04 — what recovery actually guarantees

**Decision: no in-memory rollback. The only recovery point is the last completed save.** Say so
plainly; do not promise that no state is lost.

Guarantees that can be tested:

1. The last published `tick` is never rolled back and never repainted from a partial step.
2. A step interrupted by a failure is not published. The Worker reports
   `error{ step, tick, message }` and stops.
3. Recovery is a new Worker plus a load of the last save. Work done after that save is lost. The
   amount lost is bounded by the save cadence, not by the failure.
4. A dead epoch is never resumed. Resuming after partial mutation would produce a world that no
   single-threaded run could produce.
5. Optional and not in the contract: a bounded command journal could narrow the loss, but it would
   need its own equivalence proof and is a separate decision.

Test: kill the Worker inside a step after some mutation; assert no frame for that tick, a stable
last frame, and that loading the last save and continuing equals a straight run from that save.
Report the lost step count. Do not claim "state preserved".

## W-F05 — scale claims only for tested workloads

**Decision: a claim table, not a claim sentence.** Every performance or capacity statement carries
the row it came from.

| Field | Example | Required |
|---|---|---|
| Visible individuals | 60 | yes |
| Worlds stepping | 1 / 3 | yes |
| Speed | x1 / x16 / x64 | yes |
| Steps per second achieved | 48 | yes |
| Tick time p50 / p95 | 3.1 / 7.4 ms | yes |
| Frame interval p95 | 17 ms | yes |
| Runtime and build | Node 24.23.0, browser version | yes |
| Device | named desktop baseline | yes |

Rules:

1. A combination with no row is labelled `untested`, never interpolated.
2. No claim extends by scaling, by analogy, or from another device.
3. `Threading moves work; it does not reduce it` stays in every summary that mentions scale.
4. A claim with no measured row is withdrawn, not softened.

Test: a report linter that rejects a numeric scale claim whose combination is absent from the
table.

## Autonomous authority versus observational views

The distinction the delivery must not blur:

| Domain | Mutates simulation state | Class | Rule |
|---|---|---|---|
| Close-up `Patch` | Yes, per individual; `feedBack` writes lineage weights | **Autonomous authority** | Owns its state; must be commanded, never treated as a camera |
| Unwatched-tile `Roamer` | Yes; keeps a tile alive while the map is shown | **Autonomous authority** | Must run while another view is displayed; a view change must not stop it |
| Cells stage | Yes, own `dt` | **Autonomous authority** | Own stepper and clock |
| Battle | Yes, own `dt` | **Autonomous authority** | Own stepper and clock |
| Map, terrain, panels, inspector, lineage list, readouts | No | **Observational** | May read copies only; may never gate time |

Two rules follow, and both are testable:

1. An observational view may not pause, slow or step the world. If looking at the map stops the
   world, that is a bug, not a policy.
2. An autonomous domain is not a view. It needs a command interface and an owner record. Its work
   must be accounted for in the tick budget, or it will drift from the calendar it shares.

Consequence for a future Worker contract: the close-up cannot be moved "later" as if it were
presentation. Either it moves with the world, or it is declared a second authority with a recorded
promotion path. A design that calls it a view is wrong on the evidence at `closeup.js:699` and
`closeup.js:1350`.
