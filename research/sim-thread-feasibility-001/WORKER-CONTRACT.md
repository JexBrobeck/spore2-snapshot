# PART B — Proposed simulation-worker contract

**Design only. No Worker exists, no production file changes.**
Base pin `4dc39a828d4179ed114985a6391d5a3d6cd37180`.

## 1. Shape

One authority per world. The Worker owns `Planet` (already DOM-free, `sim.js`), the clock, the
calendar, the energy bank and every mutation of them. The main thread owns the DOM, canvas, input
and camera. They meet at one disciplined boundary: commands in, versioned frames out.

    main thread                      boundary                      worker
    input, camera, DOM    --command{seq, epoch, kind}-->   world + clock + RNG
    paint                 <--frame{seq, epoch, tick, ...}--   snapshot or delta

No SharedArrayBuffer is assumed. Nothing in the design needs it.

## 2. Worker-exclusive state

The Worker owns, and the main thread may never write:

| Object | Source | Why exclusive |
|---|---|---|
| `planet` per claimed body | `sim.js:946` | Every field, including `p.seed`, arrays, lineages and `rs` |
| the planet's RNG stream `rs` | `sim.js:2900-2902` | One stepper, one stream |
| `system.t`, `system.bodies[].planet` | `loop.js:33`, `game.js:11` | Calendar and lifecycle |
| `_job`, `_jd`, `_half` | `sim.js:1384-1390, 1725-1753` | The pending half belongs to the world that started it (`loop.js:22-27`) |
| `Clock.owed`, speed, dropped count | `clock.js:14-45` | The step budget is an execution decision |
| energy bank, unlocked set | `loop.js:13`, `game.js:54` | Spent by commands only |
| close-up `Patch` and `Roamer` per world | `closeup.js:156,1350` | They are authority, not view (`feedBack`, `closeup.js:699`) |
| save capture and restore | `saves.js:369,394,525` | The record is formed where the state is |

The main thread keeps: `view`, camera, selection highlight, tool choice, panel scroll, banners,
and its own cache of the last frame. Selection and camera are *presentation* state; if selection
affects simulation (for example which world is split, `loop.js:26`), it must be sent as a command,
not read across the boundary.

## 3. Commands

One envelope, one queue, one order.

    { v: 1, epoch: <world-epoch>, seq: <monotonic per epoch>, kind: "...", args: {...} }

| Kind | Args | Effect | Ack |
|---|---|---|---|
| `setSpeed` | `{ x: 1|4|16|64 }` | Clock speed | `applied` at the next boundary |
| `pause` / `resume` | `{}` | Stop or resume owing time | `applied` |
| `stepSteps` | `{ n }` | Exactly n whole steps, no timing (tests, replay) | `done` with the final tick |
| `claim` | `{ body }` | Claim a body and materialize its planet | `applied` with a full snapshot |
| `selectAuthority` | `{ body }` | Declare which world may be split | `applied` |
| `intervene` | `{ body, action, args }` | Grant energy, start or restart a world, apply a close-up treatment | `applied` with a full snapshot |
| `requestSave` | `{ slot, why }` | Capture at the next transaction boundary | `save{record, identity}` |
| `requestSnapshot` | `{ reason }` | Full snapshot | `frame` with `kind: "snapshot"` |
| `load` | `{ record }` | Replace the world | `loaded` with a new epoch |
| `reset` | `{ params }` | New world from a seed | `loaded` with a new epoch |

Rules:

1. **A command is applied only at a step boundary**, except `pause`, which is applied immediately
   and is itself a boundary marker. A half step is not a boundary: the completing call finishes the
   transaction first (`loop.js:22-27`).
2. **Sequence numbers are per epoch and strictly increasing.** A command received out of order, or
   with `seq <= lastApplied`, is rejected with `rejected{reason: "stale-seq"}` and has no effect.
3. **Ack carries the applied seq and the tick.** A command is "done" only when its effect is in a
   frame the main thread has received, never when it was merely posted.
4. **No command may mutate presentation state.** Camera, view and selection are main-thread only,
   except `selectAuthority` as declared.
5. **One outstanding ack per command kind that returns a snapshot.** The main thread may not post a
   second snapshot or save request while one is pending; it queues it (bounded, see §9).

## 4. Frames

Two frame kinds, one version header.

    { v: 1, epoch, seq, tick, step, kind: "snapshot" | "delta", base, payload }

| Field | Meaning |
|---|---|
| `epoch` | Changes on `load` and `reset`; anything from an older epoch is discarded |
| `tick` | Completed whole steps since the epoch began (integer, monotonic) |
| `step` | `step_` within the year, 0..47 (`sim.js:10`) |
| `seq` | The last command seq reflected in the frame |
| `base` | For a delta, the `tick` it applies to |
| `payload` | Presentation fields only: terrain layers needed, lineages, counts, persons near the camera, event lines, energy, calendar |

A full snapshot is authoritative. A delta applies only to its declared `base`; if the main thread
is at a different tick, it discards the delta and requests a snapshot. Frames are never "best
effort": a gap is a gap.

## 5. Deterministic ordering of interventions

Today an intervention is a direct call in event order. At the boundary:

1. The main thread stamps `seq` at the moment of the user's action, not when the Worker is free.
2. Commands are applied in `seq` order at the next boundary. Two commands in one boundary are
   applied in that order.
3. A command that arrives after the boundary but before the next one is applied at the next one, so
   the *step count* between two commands is a function of the command stream and the clock policy,
   not of thread timing. In `stepSteps` mode it is exact by construction.
4. Replaying a command log plus the seed reproduces the run only if the clock is also replayed. In
   realtime mode the step count depends on elapsed time and the 12 ms budget, so a replay needs the
   recorded step timings. This is a real limit and must be stated in any test plan: the *state*
   evolution is deterministic given a step sequence; the *step sequence* in realtime is not.

## 6. Complete versus unfinished steps

- The Worker never publishes a frame from inside a half step. `Planet.step()` returning `false`
  (`sim.js:1384-1390`) is an internal transition.
- `tick` counts only completed steps, matching the clock's rule that a half step is not counted
  (`clock.js:31`).
- `requestSave` is honoured only when no `_half` is pending and no `_jd` stage is mid-slice, or
  explicitly *with* the pending record (the existing save already carries `_jd` and reloads
  mid-year, `tests/t_determinism.js`). The contract chooses: save at a completed-step boundary with
  `_jd` included, which is the stronger option and already proven by the existing test.
- `pause` while a half step is pending leaves the half pending. The next `resume` completes it
  before counting anything.

## 7. Read-only presentation snapshots

- Frames are copies. The Worker builds them with `snapshot()` (`sim.js:2905`), which already drops
  functions and packs sparse arrays, then trims to the fields the presentation needs.
- The main thread may not send a frame back, and may not mutate a received buffer that the Worker
  still holds. Transferred buffers move ownership; clone-copied buffers do not.
- A presentation-side cache is keyed by `{epoch, tick}` and is discarded on a new epoch.
- Mutation of a simulation field by presentation code remains possible in JavaScript (there is no
  runtime protection). The enforceable rule is structural: presentation never receives a live
  simulation object, only a copy. A negative control must attempt the mutation and show that it
  cannot reach the authority.

## 8. Pause, speed, save, load

- **Pause** is a command. The Worker stops owing time. The existing view pauses (`loop.js:56`) become
  either explicit commands from the router or a declared policy sent once ("pause while view is
  close/cells/battle").
- **Speed** is a command; the Worker owns `owed` and the 12 ms budget, so the step count is decided
  where the work is.
- **Save** is a request at a boundary. The Worker forms the record and returns it; the main thread
  writes it to storage. The hold flag (`window.__saveHold`) becomes "pause, then request", and the
  write no longer stops the simulation, because the record is already a copy.
- **Load** replaces the world, bumps `epoch`, and the main thread drops every pending frame and
  every queued command for the old epoch.
- **Stale rejection** is by `epoch` first, then `seq`, then `base`. Three independent guards,
  because a stale frame that paints is worse than a missing one.

## 9. Failure, termination and bounds

| Failure | Behaviour |
|---|---|
| Worker throws inside a step | The step is not published; the Worker reports `error{step, tick, message}` and stops at the last completed boundary. The main thread freezes presentation at the last good frame and offers restore-from-save. No silent retry: a retried step after partial mutation is not equivalent. |
| Worker dies (`onerror`, `onmessageerror`, termination) | Same freeze. The epoch is dead. Recovery is a new Worker plus a save restore, never a resume. |
| Message fails to deserialize | Discard, count, request a snapshot. Never guess. |
| Command queue over budget (for example 256 pending) | Refuse new interventions with a visible "busy", keep pause and save. Do not drop commands silently. |
| Frame rate faster than the main thread can paint | The Worker keeps at most one undelivered frame; older frames are dropped and counted (`skippedFrames`), and the next frame is a snapshot, not a delta from a dropped base. |
| Load while messages are pending | Epoch bump, discard all, then `loaded`. |

## 10. Transport comparison

| Option | What it is | Fit here | Cost and risk |
|---|---|---|---|
| Structured clone (default `postMessage`) | Copies the payload | Baseline. `snapshot()` is already clone-safe by design | Copy cost on every frame; large arrays are copied twice |
| Transferable `ArrayBuffer`s | Ownership moves, no copy | Good for terrain layers and large typed arrays: send, then the Worker allocates a new one | The main thread's old buffer becomes detached; painting must not hold references across frames |
| Bounded snapshot plus deltas | Full snapshot every N ticks or on demand, small deltas between | The default recommended shape: snapshots at boundaries, deltas for counts and event lines, typed arrays only when they changed | Delta correctness needs `base` handling and a gap rule |
| SharedArrayBuffer | Shared memory, no copy | **Not assumed, not needed.** Would require cross-origin isolation headers and a lock-free or seqlock protocol, and it reintroduces the aliasing this design removes | Adds a second authority model and a new class of race |

Recommendation for a spike: structured clone first, then one targeted transferable for terrain, and
no SharedArrayBuffer. A delta design is worth trying only after the clone baseline is measured.

## 11. What the contract deliberately does not do

- It does not promise a faster game. It moves work and adds messages; the net is an empirical
  question (Part C).
- It does not make the close-up a separate thread. The close-up is authority (`feedBack`), so it
  must move with the world or stay on the main thread as a declared second authority. A spike must
  choose one and say which.
- It does not define a save format change. The record is the existing one.
- It does not let the main thread "help" with simulation work. Two steppers means two RNG streams
  and no determinism.
