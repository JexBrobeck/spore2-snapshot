# PART C — Scale, level of detail and the measurement plan

Research only. Base pin `4dc39a8`. **No measurement in this document is a result. Every number is
either a source constant or a proposal for a future experiment.**

## 1. The scale envelope used here

The Owner's envelope, as supplied with this assignment:

- Individuals are simulated where the player looks; populations elsewhere.
- About 50 to 75 creatures are visible at the closest zoom.
- Large societies are represented mainly through aggregate populations.
- Detailed history is bounded, with significant events preserved.
- Desktop-first release target.

I could not find this envelope written down in the pinned tree, so it is treated as a supplied
requirement, not a verified property. Two source anchors are consistent with it:

| Anchor | Value | Meaning |
|---|---|---|
| `closeup.js:277` | `max = 60 * (1 + sp.L.size)` | A close-up tile holds about 60, 120 or 180 agents depending on body size |
| `lives.js:18` | `MAXLIVE = 4` | At most four followed lives are kept in detail at once |
| `persons.js` | per-town persons | Named individuals exist per town, not per planet |

The close-up cap is the closest thing in the source to "50 to 75 visible": 60 agents at small body
size is the base case.

## 2. What a Worker would and would not change at this scale

**Would change:** where step time is spent relative to painting, whether a long year can stall the
UI, and how much state must be copied per frame.

**Would not change:** the arithmetic per step, the number of agents that can be stepped in a frame,
the cost of drawing 60 individuals, or the size of a save.

Explicitly: **threading alone does not make large populations feasible.** If a year of work costs
more than a frame, a Worker moves that cost off the paint thread; it does not reduce the cost. The
plan below measures both, and a negative result is a valid outcome.

## 3. Level of detail

| Concern | Where it lives now | Effect of a Worker design |
|---|---|---|
| Full planet step | `sim.js:1384` (`Planet.step`) | Must be inside the authority. It is the expensive part and the reason to move anything |
| Split step | `sim.js:1387`, `loop.js:22-27` | Must not cross the boundary; one command, one owner |
| Unwatched tile (`Roamer`) | `closeup.js:1350`, stepped in `loop.js:24-26` | This is LOD stepping and is authoritative. It must move in, or the Worker and the Roamer will disagree |
| Watched tile (`Patch`) | `closeup.js:156`, stepped in `loop.js:59` | Same choice; `feedBack` (`closeup.js:699`) writes lineage weights, so it is authority |
| Aggregates | `sim.js` lineage arrays | Already aggregate; nothing to move beyond the planet |

A Worker design therefore has to decide *where the LOD boundary is* before it decides anything
about messages. Two options, both honest:

1. **Everything in the Worker.** Planet, Roamer and Patch. The main thread receives a render list.
   Cleanest authority; the close-up becomes asynchronous, and its input path must go through commands.
2. **Planet in the Worker, close-up as a declared second authority.** Then `feedBack` becomes a
   recorded promotion message, and the two authorities must never step the same lineage in the same
   frame. Simpler to build; harder to keep deterministic.

Do not mix them silently.

## 4. Individual identity promotion and demotion

`lives.js` follows up to four lives; `persons.js` evaluates named individuals; `closeup.js` spawns
and culls agents. Promotion (aggregate to individual) and demotion (individual to aggregate) must be
authority operations on both sides of the boundary:

- Promotion changes representation, not history. The identity, birth year, lineage and recorded
  events must survive the move.
- Demotion must not delete significant events; the existing bounded history (`lives.js:30-31`
  keeps the first event, caps at 60) is the model.
- If the close-up lives in the Worker, promotion is internal and invisible to presentation. If not,
  the boundary must carry the identity, or the same creature will exist twice with different state.

## 5. Save growth

The record is the existing one (`saves.js:394`, `sim.js:2905`): planet fields, packed sparse arrays,
lineage lists, followed lives. A Worker design adds nothing to the record if frames are never
saved and the snapshot is the same `snapshot()` output.

Risks that would grow it: saving the close-up agent list twice, saving deltas, or saving the
presentation cache. All three are avoidable. The measurement plan includes record size (M6) so a
regression is visible rather than argued about.

## 6. Rendering

Drawing stays on the main thread. A Worker can only help if the draw is cheaper than the step it
replaces; for 60 agents on a canvas that is not obvious. The frame contract therefore sends only
what is drawn (terrain layers when changed, agent positions, counts and text), never whole planets.

## 7. Future multi-world instances

`makeSystem` (`game.js:11`) already creates several bodies, and each claimed body materializes its
own planet (`game.js:28`). Two shapes:

| Shape | Authority | Ordering | Cost |
|---|---|---|---|
| One Worker per world | One world per Worker, simple rules | Independent steps; the calendar (`system.t`, `loop.js:33`) needs a single owner, so it must live outside the world Workers or in a coordinator | Copies per frame per world; memory per Worker |
| One Worker, N worlds | One Worker steps the bodies in order, as `stepAll` does today | Exactly today's order, so the calendar and the atomicity transaction keep their current shape | One queue, one thread; the largest single-thread cost is N planets in one budget |

The second shape is closer to the code as it stands and avoids a distributed calendar. It also
means one slow world delays the others, exactly as today. A spike should prove the single-worker,
N-world shape before considering a coordinator.

## 8. Measurement plan

Seven metrics, separated on purpose. Each has one instrumentation point and one question.

| ID | Metric | How | Where | Question it answers |
|---|---|---|---|---|
| M1 | Simulation execution time | `performance.now()` around one whole step; report p50/p95/max and steps per second at x1, x16, x64 | Inside the authority, around `Planet.step` and the Roamer visit | How much time is the work, independent of painting? |
| M2 | Main-thread presentation time | Frame interval, long-task count, `draw()` duration | `loop.js` tick and the draw call | Does the main thread stay responsive? |
| M3 | Message serialization and transfer | Bytes per frame, clone/post time, transfer time for typed arrays | Boundary, both sides | Is the copy the bottleneck? |
| M4 | Input latency | Command posted → applied ack received, p50/p95, at each speed | Boundary | Do interventions feel immediate? |
| M5 | Memory residency | Worker heap, main heap, snapshot size, after 10 minutes at x16 | DevTools memory or explicit accounting | Does the split cost memory? |
| M6 | Save capture latency | Request → formed record; record bytes; compare with today's hold | Save boundary | Is saving still acceptable, and did it grow? |
| M7 | Deterministic continuation | Fingerprints at 0/48/480 steps, three runs, with and without transport | Existing fingerprint helper (`tests/lib.js`) | Does transport change the world? |

Protocol for every metric:

1. Fixed runtime, recorded exactly; the same runtime for baseline and transport runs.
2. Fixed fixture and seed; record the fixture hash.
3. Three runs, warm-up excluded, all values kept, not just the best.
4. Baseline (main thread) and Worker run in the same session where possible.
5. Report the distribution, not a single number.

A metric answers "is it better?" only when M1 improves meaningfully *and* M2, M3 and M4 do not
degrade beyond a declared margin. The margin is set before the spike, not after.

## 9. What would make this design not worth doing

- M1 shows the step is already well under a frame at the envelope's scale, so there is nothing to move.
- M3 shows copying costs more than the step, and deltas cannot reduce it.
- M4 shows command latency above a declared threshold at x1.
- M7 shows the transport changes the world, which would be a correctness failure, not a trade-off.
