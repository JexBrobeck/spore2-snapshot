# PART A — Simulation authority inventory

**Research only. Read from source at `4dc39a828d4179ed114985a6391d5a3d6cd37180`. Nothing was
executed for this inventory; every statement below is a source reading, not a measurement.**

The question: what actually owns simulation state and time today, and which of those owners would
block moving execution into a dedicated Web Worker?

## 1. Fixed-step scheduling

| Item | Where | What it does |
|---|---|---|
| Step grid | `sim.js:10,13` | `STEPS_PER_YEAR = 48`; one step is `YEAR_S / 48` |
| Clock | `clock.js:14-58` | Real time fills `owed`; whole steps are paid out of it at up to `BUDGET_MS = 12` per frame; debt is capped at `CAP_S = 2` |
| Speeds | `clock.js:14` | `SPEEDS = [1, 4, 16, 64]` × `4` steps a second |
| Frame driver | `loop.js:55-67` | `tick()` runs from `requestAnimationFrame`, calls `Clock.frame(stepAll)`, then `draw()` |
| Whole-step rule | `clock.js:31` | A call that returns `false` (a half step) is not counted and does not pay debt |
| Idle rule | `clock.js:41` | `Clock.idle()` clears the account, so a paused view owes nothing |
| Test path | `clock.js:52` | `runSteps(n, step)` runs exactly n steps with no timing |

The clock is presentation-paced but not presentation-owned: it decides *when* work happens, and the
planet decides *what* work is. Both live on the main thread today.

## 2. Split-step completion and system-step atomicity

| Item | Where | What it does |
|---|---|---|
| Split rule | `sim.js:1384-1390` | With `sliced && splitSteps`, a step with last year's queued work runs the work, sets `_half = 1` and returns `false`; the completing call clears `_half` and runs the climate |
| Queued work | `sim.js:1725-1753` | `_job` is the remainder of the year's stages; `_jd = { i, n, nm, sl, gy, mature, v }` records where it stands so a save can resume exactly |
| Stage runner | `sim.js:1816-1836` | `_jobStep()` advances one stage or slice |
| Owner selection | `loop.js:22-27` | The pending half is found from the worlds (`b.claimed && b.planet && b.planet._half`), not from the selected world |
| Completion | `loop.js:23-24` | Each owed world completes, then `endStep()` once |
| Calendar and energy | `loop.js:33-35` | `system.t += 1/48` and the energy income happen once per complete step |
| Split request | `loop.js:26` | `b.planet.sliced = true; b.planet.splitSteps = b.planet === planet` — only the watched world is split |

This is the single most thread-sensitive area. The transaction is a *pair* of calls with the owner
stored on the planet. A Worker contract has to make the pair one command and keep the owner inside
the authority, not derived from the presentation's current selection.

## 3. Simulation state and RNG authority

| Item | Where | What it does |
|---|---|---|
| Planet state | `sim.js:946-949` | `Planet(params, W, H)`; `this.p` holds the world parameters, including `p.seed` |
| Seeded stream | `sim.js:2900-2902` | `rand()` draws from `nextRand(this.rs)`, the planet's own stream |
| Stream seeding | `sim.js:844-845` | `seedState(n)`: the same seed and the same player actions replay the same history |
| Private streams | `sim.js:871-874` | `lineRand(seed)`: one lineage-year's brain variants from its own mixed stream |
| Noise | `sim.js:878-880` | `makeNoise(seed)`: value noise keyed by seed, no global state |
| Unseeded randomness in the simulation modules | counted at read time | `Math.random` appears **0** times in `sim.js`, `loop.js`, `saves.js`, `closeup.js` and `persons.js` |

RNG authority is already local. There is no global `Math.random` fallback in the simulation path,
which is the reason an equivalence test is plausible at all. It is *not* a reason to assume any
threading change is safe: the stream is a mutable field on the planet, so whichever thread holds
`rs` is the only one that may step.

## 4. Planet and system lifecycle

| Item | Where | What it does |
|---|---|---|
| System build | `game.js:11-26` | `makeSystem(seed, plain)`: one home world claimed, the rest barren and unclaimed |
| Materialize | `game.js:28-40` | `ensurePlanet(b)` creates a planet for a claimed body |
| Custom system | `game.js:42-52` | `makeCustom(spec, seed)` |
| Claim state | `game.js:22,24,54` | `b.claimed`, `b.home`; `owned()` reads the current body |
| Replace | `sim.js:1350-1351` | A seed change builds a new `Planet`, keeping `sliced`/`splitSteps` |
| Restart | `loop.js:38` (`window.__restart`) | `restart(o)` |
| New game | `start.js:44` | `window.__newGame({ mode, name, custom })` |
| Snapshot | `sim.js:2905-2913` | `snapshot()` copies every non-function field except `_job`, `sliced`, `splitSteps`, `stageMs`; packs sparse cover arrays; the comment says it is safe for `structuredClone` or IndexedDB |
| Restore | `sim.js:2914-2925` | `Planet.restore(snap)` rebuilds and copies fields, then rebuilds waiting work from `_jd` |

Lifecycle is a main-thread operation that mutates `system.bodies` and replaces `planet`. A Worker
design has to own those replacements too, or a restart would split authority.

## 5. Player interventions

| Intervention | Where | Effect on authority |
|---|---|---|
| Pause | `input.js:61` | Flips `playing`; the tick stops stepping |
| Speed | `input.js:62-64` | `setSpeed(x)` → `Clock.setSpeed`, `fastOn` |
| View switch | `game.js` (`view`, `setView`) and `loop.js:56` | Chooses which view runs; close/cells/battle pause the planet |
| Claim, grant, world actions | `game.js`, `loop.js:13` (`__grant`), `start.js:44` | Mutate `system`, `energyBank`, `unlocked` |
| Close-up actions | `closeup.js:156` (`Patch`), `:1406` (`setTreatment`) | Mutate the close-up world and, through `feedBack` (`closeup.js:699`), the lineage's inherited weights |
| Lab tools | `lab.js`, `editor.js` | Handled at page level; they call the same page functions |

Interventions are not a queue. They are direct calls into live objects, in event order, from
whichever handler ran. Today that is safe because there is one thread and one scope. It is exactly
what a command boundary has to replace.

## 6. Pause and speed

`playing` (`game.js:61`) and `Clock` (`clock.js`) are two different authorities. The tick pauses on
`view === 'battle' | 'cells' | 'close'` and on `window.__saveHold` (`loop.js:56`). A Worker cannot
see any of those flags; each must become an explicit command, and the decision to pause for a view
must either stay on the main thread as a command or move into the Worker as a declared policy.

## 7. Save capture and restore

| Item | Where | What it does |
|---|---|---|
| Capture host | `saves.js:369` | `window.__save.snapshotGame()` and `livePlanets()` |
| Snapshot | `saves.js:394-400` | Builds the record from the live page, binds live class instances |
| Hold | `saves.js:374-376`, `:594` | `window.__saveHold` increments; the clock stops while it is set |
| Queue | `saves.js:412-421` | The snapshot starts before the action; commits happen in invocation order |
| Write | `saves.js:431-451` | Freeze, then write; read back |
| Identity | `saves.js:453-458` | `captureIdentity` hashes the world and settings |
| Restore | `saves.js:525` | `host().restoreGame(g)` |
| Determinism proof | `tests/t_determinism.js` | 48 years straight versus save mid-year then 48 more: equal fingerprints |

The save path assumes synchronous access to live planets and a main-thread hold flag. At a Worker
boundary, a save is a *request at a transaction boundary*, not a read of live objects.

## 8. Renderer and UI reads

| Item | Where | What it reads |
|---|---|---|
| Draw loop | `loop.js:57-66` | `draw()` every frame; panel text every 6 frames |
| Live handle | `loop.js:12` | `window.__sys()` returns `system, cur, sel, view, bank, creative, owned, glon, glat, orgId, patch, frame, probe, layer, tool, townId` — live references, not copies |
| Readouts | `frame.js:276,429` | Poll `__sys().view` and `window.__planet` |
| Map and view | `view.js`, `render.js`, `mapui.js`, `panel.js` | Read planet arrays directly for drawing |

The renderer does not mutate the world intentionally, but it is handed mutable objects. "Read-only"
is a convention today, not a type.

## 9. Close-up observation and intervention

The close-up is a second simulation domain, not a camera. `Patch` (`closeup.js:156-700`) owns
individuals, and it is stepped on the main thread from the tick at fixed sub-steps
(`loop.js:59-61`). `Roamer` (`closeup.js:1350`) keeps one unwatched tile alive per planet and is
stepped inside `stepAll` (`loop.js:24-26`). `feedBack` (`closeup.js:699`) takes what happened in the
close-up and moves the lineage's inherited brain toward it. Observation and authority are already
mixed there: looking at a tile is what keeps it alive.

## 10. Existing deterministic execution and recovery tests

| Test | What it establishes |
|---|---|
| `tests/t_determinism.js` | Same seed twice: identical fingerprints at 1, 10, 100 years; save mid-year then continue equals a straight run; `snapshot()` does not change the world; different seeds differ |
| `tests/t_exec_parity_a.js` | Executed-module parity across switches and checkpoints 0/48/480 |
| `tests/exec-parity-b-*.js`, `tests/v_exec_parity_b_played.js` | Played-world parity through save and reload |
| `tests/evidence/system-step-atomicity-001/` | The split-step transaction, including duplicate-advance mutants, reload arms and the first-visit absent-Roamer case |
| `tests/t_saves_model.js`, `tests/v_save_safety*.js` | Save model and save/recovery behaviour |

These are the tests a Worker design would have to keep meaningful, not replace.

## 11. Concrete dependencies that block a Worker move

| # | Dependency | Source | Why it blocks | Smallest honest change |
|---|---|---|---|---|
| D1 | One shared scope for page scripts | `loop.js:1-6`, `index.html` BOOT order | `__sys`, `planet`, `system` are globals that every panel reads and some write | Replace live handles with a query API returning copies |
| D2 | Live mutable objects handed to presentation | `loop.js:12` | A Worker boundary cannot share objects without becoming shared memory | Versioned snapshots or deltas |
| D3 | Close-up and Roamer are page code | `closeup.js:156,1350`; `loop.js:24-26` | They step authoritative state but live with DOM code | Move the domain into the authority, or declare it a second authority with its own boundary |
| D4 | Direct intervention calls | `input.js:61-64`, `game.js`, `loop.js:13` | No command ordering exists | Command queue with sequence and step boundary |
| D5 | Save reads live planets synchronously | `saves.js:369,394` | A Worker cannot be read synchronously | Save request at a declared boundary, reply with a formed record |
| D6 | Hold flag is a page boolean | `saves.js:375`, `loop.js:56` | Worker cannot see the flag | Explicit pause/hold command |
| D7 | View-driven pause | `loop.js:56` | Presentation decides whether time runs | Declared pause policy or explicit commands |
| D8 | Battle, cells, close-up steppers | `loop.js:58-62` | Separate domains stepped from the tick | Declare domains and their owners |
| D9 | Tests drive live handles synchronously | `loop.js:36-38`, `__test` | Becoming asynchronous changes the harness | Step-count mode with acknowledgements |
| D10 | No module boundary around page code | classic scripts | A Worker cannot import `game.js`, `loop.js`, `closeup.js` as they are | Load `sim.js` (already DOM-free) plus a thin authority module |

`sim.js` itself is the good news: its header says engine-agnostic with no DOM and no rendering, and
it already exports through `window.PlanetSim` or `module.exports`. The blockers are the page
orchestration around it, not the planet model.

## 12. What this inventory does not establish

- No Worker prototype exists, so no timing, transfer or memory claim is made.
- No browser was run. Line numbers are from the pinned source only.
- The exact cost of a snapshot was not measured. `snapshot()` packs sparse arrays, which suggests
  the author already expected it to be transported; that is an intent, not a measurement.
