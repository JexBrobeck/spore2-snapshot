# PART D — Acceptance plan and bounded feasibility spike

Research only. Base pin `4dc39a8`. Nothing here is implemented, scheduled or approved.

## 1. Spike scope

A single, bounded experiment that answers one question: **can the authoritative planet run in a
Worker and produce exactly the world it produces on the main thread?**

| Item | Value |
|---|---|
| Duration | 2 developer days, hard stop |
| Code | Harness only, under `tests/` or a research folder. No production file changes |
| Entry point | The existing page harness (`tests/serve.js`) and `tests/fixtures/mature.s2w.txt` |
| Extra fixture | One small seeded world, so the run fits in the budget |
| Mode | Step-count mode first (exact steps), realtime second (if time remains) |
| Transport | Structured clone first; one transferable terrain layer only if time remains |
| Out of scope | Save format change, close-up redesign, multi-worker coordinator, SharedArrayBuffer, production load, mobile |

The spike is a measurement and an equivalence test. It is not a refactor and not a prototype of the
shipping architecture.

## 2. Required equivalence

The same seeded execution must produce the same world with and without transport, on the same
qualified runtime.

1. Baseline: run the fixture on the main thread for N steps; record the fingerprint at 0, 48 and
   480 steps, using the existing fingerprint helper and the existing exclusions
   (`sliced, splitSteps, _job, stageMs, _noise`).
2. Transport: run the same fixture in a Worker for the same number of steps; record the same
   fingerprints.
3. Compare exactly. Any difference is a failure, not a tolerance question.
4. Repeat three times per arm. Record every run.
5. Record: runtime version, browser version, fixture hash, seed, exact steps, command log, exit
   codes.

A pass requires all checkpoints equal in all runs, and the baseline itself reproducible (two
baseline runs equal) so a flaky harness is not mistaken for a thread defect.

## 3. Negative controls

Each control is planted on purpose and must be caught by a named check. A control that passes
silently is a failure of the plan.

| ID | Control | How it is planted | Must be caught by |
|---|---|---|---|
| N1 | Duplicated command | Post the same `intervene` twice with the same `seq` | Rejection of `seq <= lastApplied`; world equal to the single-command run |
| N2 | Out-of-order command | Post seq 5 before seq 4 | Boundary applies 4 then 5; if applied as received, the fingerprint differs and the control fails loudly |
| N3 | Save during a split transaction | Request a save after the first half (`_half` set) | Save either waits for completion or includes `_jd`; reload must equal a straight run |
| N4 | Delayed and stale snapshot | Deliver a frame from an old `epoch` or `tick` | Epoch and `base` guards discard it; the canvas never shows the stale `tick` |
| N5 | Load while messages remain pending | Send `load`, then deliver an old command | Epoch bump discards it; the loaded world is unchanged |
| N6 | Worker failure mid-step | Throw inside the step after some mutation | `error{step}` reported, no frame for that step, freeze at the last completed boundary, restore offered |
| N7 | Presentation attempts to mutate simulation state | Presentation writes to a received frame and to any cached object | The authority fingerprint is unchanged; the attempted write is local only |

N1 and N2 are the command-order oracle. N3 is the transaction oracle. N4 and N5 are the lifecycle
oracle. N6 is the failure oracle. N7 is the authority oracle. Each is separate because each can
fail alone.

## 4. Measurements in the same spike

From `SCALE-AND-MEASUREMENT.md`: M1 (step time), M2 (frame interval and draw), M3 (bytes and copy
time), M4 (command latency), M5 (memory), M6 (save latency and size), M7 (continuation). All seven
are recorded even if the equivalence test fails, because a failed equivalence with good timings is
still useful, and a passed equivalence with no timings answers nothing about feasibility.

## 5. Pass and fail

| Outcome | Meaning |
|---|---|
| Equivalence passes, no negative control escapes, timings acceptable | The design is feasible at the envelope's scale; propose the next stage |
| Equivalence passes, negative control escapes | The spike is inconclusive: the contract is not yet enforceable |
| Equivalence fails | The transport or the contract changes the world. Stop and diagnose; do not proceed |
| Equivalence passes, timings worse | Feasible but not useful; record and stop. A negative result closes the question honestly |

There is no partial pass on equivalence. Timings are a trade-off; state equality is not.

## 6. Product requirements versus experimental criteria

Keeping these apart is the point of the exercise.

| Kind | Example | Decided by | Status |
|---|---|---|---|
| Product requirement | The game remains playable at the declared desktop baseline; a save made at any time reloads to the same world | Owner and Director | Not implemented, not tested here |
| Product requirement | No world state is lost when the Worker dies | Owner | A design rule, not a measurement |
| Experimental criterion | Same seed and same steps give the same fingerprint across the boundary | This plan | To be tested by the spike |
| Experimental criterion | Command latency stays under a predeclared margin | This plan | To be tested |
| Experimental criterion | Copy cost stays below step time saved | This plan | To be tested |
| Non-goal | Faster simulation from threading alone | — | Explicitly not claimed |
| Non-goal | A save format change | — | Out of scope |

## 7. What the spike must not do

- Change any production file, the save format, the test runner or the CI workflow.
- Use `SharedArrayBuffer`.
- Run on a different runtime for baseline and transport arms.
- Report a timing without the runtime, the fixture hash and the number of runs.
- Treat a green happy-path run as evidence that a negative control works.

## 8. Exit report

The spike reports: exact commands, runtime and browser, fixture hashes, per-run fingerprints,
negative-control results with the check that caught each one, all seven metrics as distributions,
and a short statement of what the numbers do and do not show. A one-paragraph recommendation is
allowed; a roadmap is not.
