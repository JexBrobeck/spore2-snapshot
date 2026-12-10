# SIM-THREAD-FEASIBILITY-001 — simulation authority and a worker contract

**Research and design only. No Worker exists. No production file changed.**
2026-12-10. Base pin `4dc39a828d4179ed114985a6391d5a3d6cd37180`.
Branch `research/sim-thread-feasibility-001`.

## Question

What owns simulation state and time today, what would prevent moving execution into a dedicated Web
Worker, and what would a minimal honest contract look like if it were tried?

## Method

Read-only inspection of the pinned tree. Every claim in the documents is a source reading with a
file and line. Nothing was executed for this package: no browser, no Worker, no timing, no test run.
No measurement appears anywhere in these files; the measurement plan is a plan.

## Contents

| File | Part | What it holds |
|---|---|---|
| `SIM-AUTHORITY-INVENTORY.md` | A | Step scheduling, split-step atomicity, RNG and state authority, lifecycle, interventions, pause and speed, save and restore, renderer reads, close-up boundaries, existing determinism tests, and ten concrete dependencies that block a Worker move |
| `WORKER-CONTRACT.md` | B | Worker-exclusive state, command envelope and acks, ordering, complete versus unfinished steps, versioned snapshots and deltas, pause and speed, save boundaries, load and reset invalidation, stale rejection, observation purity, failure and termination, transport comparison |
| `SCALE-AND-MEASUREMENT.md` | C | Level of detail, identity promotion and demotion, save growth, rendering, multi-world shapes, and the seven-metric measurement plan |
| `ACCEPTANCE-AND-SPIKE.md` | D | The bounded two-day spike, exact equivalence requirement, seven negative controls, pass and fail rules, product versus experimental criteria |
| `RISK-REGISTER.md` | E | Fifteen risks with detection and mitigation, and the standing constraints for any successor |

## The five findings that matter

1. **The planet model is already separable; the page is not.** `sim.js` states that it is
   engine-agnostic with no DOM and no rendering, and it exports for both browser and Node. The
   blockers are `loop.js`, `game.js`, `closeup.js` and `saves.js`, which hand out live mutable
   objects through `window.__sys()` (`loop.js:12`) and drive the world by direct calls.
2. **The split-step transaction is the hard part.** A step is a *pair* of calls, with the pending
   half stored on the planet (`sim.js:1384-1390`, `loop.js:22-27`). It is already protected against
   world switching and save/reload; a boundary at the wrong place would undo that protection.
3. **RNG authority is already local.** `Math.random` does not appear in the simulation path; each
   planet draws from its own seeded stream (`sim.js:2900-2902`). That makes an equivalence test
   possible. It does not make a thread move safe, because the stream is mutable state.
4. **Observation is not pure in the close-up.** Looking at a tile keeps it alive (`Roamer`,
   `closeup.js:1350`) and the close-up writes back to inherited weights (`feedBack`,
   `closeup.js:699`), so the close-up is authority, not a view.
5. **Saving reads live objects and stops the planet.** `saves.js:394` builds a record from the live
   page, and `window.__saveHold` (`saves.js:375`, `loop.js:56`) is a main-thread flag. At a
   boundary, saving becomes a request at a completed step, not a synchronous read.

## What this package does not claim

- It does not claim that a Worker is faster, smaller or better. No timing was taken.
- It does not claim that threading makes large populations feasible. It moves work; it does not
  reduce it.
- It does not claim the proposed contract is sufficient. It is a design to be tested.
- It does not claim any production behaviour changed, because nothing did.

## Limits

- Windows reading of the tree only; no browser, no qualified runtime.
- Line numbers are from the pinned source and will move.
- The scale envelope (50 to 75 visible creatures, desktop-first) was supplied with the assignment.
  It was not found written in the tree, so it is treated as a requirement, not a verified property.
- The close-up and multi-world questions are left as explicit choices for a spike, not decided here.

## Containment

All additions are under `research/sim-thread-feasibility-001/` and
`AI-COLLABORATION/evidence/sim-thread-feasibility-001/`. No existing file is modified.
