# DESIGN — CELL-STAGE-001: our own cell stage (concept, draft 2)

**Status:** Director concept built on the Project Owner's choices of 2026-12-03 11:17 CST (OWN-CELL-1…3). For owner
review. **No implementation authorized** until this concept is approved and a spec follows. This is an **original
design for independent release**; it replaces the current stage's Planetary Life–derived kingdom rule (DIR-D59).

**Revision:** Draft 2 (2026-12-03) incorporates GPT-6.2's CELL-SCIENCE-001 (archived unmodified at
`audit/cell-science-001` `ea08afc`; dispositions DIR-D85…D90). Draft 1 is preserved at director commit `a5ac778`.
The owner's three pillars are unchanged; the science changes *how* they work, not *what* they are.

## Owner's pillars (decided)

1. **One cell, then a colony.** You start as a single cell you steer. As it multiplies, control shifts to guiding the
   colony.
2. **Strong carry-over.** The cell's chemistry and parts set the lineage's starting body plan and its limits in later
   stages.
3. **Kingdom emerges from how it eats**: photosynthesis, absorption or engulfing. No fixed switch, no coat rule.

## Three things kept separate (from CELL-SCIENCE-001)

- **Metabolism:** how the lineage actually gets usable energy (measured).
- **Inherited machinery:** what parts descendants carry (heritable).
- **Collective life:** whether cells stay connected, survive together, reproduce as a group and divide labour.

The game's three kingdoms are **plant-like, fungus-like and animal-like trajectories**, functional Earth-inspired
analogues for alien worlds, not a claim about real taxonomy. Player-facing text says "plant-like line", etc.

## The fantasy

*A single cell in a young sea, already complex, already alive, and about to start a lineage that will remember why.*
Light from above, dissolved food from vents and decay, smaller cells drifting in the current. What feeds your line,
generation after generation, shapes what it becomes.

## Act 1 — The cell (steer)

- **Control:** drag or tap to steer, one thumb on phone. Tap a target to **engulf**; drift to **absorb** what's
  dissolved around you. Light is strongest near the surface; vents and decay enrich the water with dissolved
  chemicals. (Heat itself is not food.)
- **Three ways to get energy**, each measured as **usable energy actually assimilated**, never as meal counts:
  - **Light (phototrophy):** needs light-harvesting machinery **and** nutrients; darkness or missing nutrients limit it.
  - **Absorb (osmotrophy):** membrane uptake of dissolved food, optionally helped by secreted digestive enzymes.
    Mineral uptake is not counted as energy.
  - **Engulf (phagotrophy):** capture, swallow, digest; limited by prey size and digestive throughput.
- **Mixing is legitimate.** A cell can run several at once (mixotrophy), each with its own costs.

### How parts arrive (no "earned by use")

Using a strategy does **not** create the part for it. Parts arrive the way they really do, as **heritable
variation**, and the world selects:
- **Division** offers two or three daughters, each a small random heritable variation. The one-line hint explains
  **why it might do well *here*** (selection), not that the cell is trying to become something.
- **Capture a light-harvester:** engulfing a photosynthetic cell can, rarely, end in it being **kept rather than
  digested**, an endosymbiosis event that gives the lineage inherited light machinery. This is the main route to
  Light, and it's a moment the ledger records.
- **Each part has a real job and a real cost:**
  - **Wall:** shape and protection, costs upkeep, **hinders engulfing**. Composition varies; walls are not "green".
  - **Eye-spot:** steers toward or away from light. Helpful, **never required** for the plant-like line.
  - **Tail (flagellum) or cilia:** swimming and feeding currents, energy cost.
  - **Secreted outer material:** organizes cells and helps them stick. Found in all three lines.
  - **Transporters:** do the absorbing. Secretion machinery makes the enzymes.
  - **Food vacuoles/digestion:** digest what's engulfed. Engulfing also needs a flexible membrane.
- Mitochondria/oxygen numbers and the division discount are **game values** and are labelled as such internally.

## The kingdom read-out (pillar 3)

No button. A small three-way meter (Light · Absorb · Engulf) shows the lineage's **energy shares over a rolling,
recency-weighted window across generations**, so a lineage can change course when its world changes.

The lineage **commits** to a trajectory only when all three hold:
1. one share has dominated across **several generations** (minimum observation; one big meal or a sunny spell can't
   do it; **starvation produces no share** and can never cause commitment);
2. the lineage **inherits working machinery** for that strategy;
3. it keeps **reproducing successfully** that way.

Hysteresis stops the label flickering. Values are tuning, not biology.

The ledger records **measured values, the window, the traits and the time**, written at the moment, never
reconstructed: *"Took to the light: most usable energy came from light over 6 generations; inherited light-harvesting
bodies."*

**Commitment before leaving the stage is a game rule**, stated as such in-game. **Earned capabilities outside the
committed line are never erased.** A plant-like line that can still engulf carries that forward.

## Act 2 — The colony (guide)

- **Colony formation is a heritable trait, not a count.** A daughter variation can **stay attached after division**
  (incomplete separation or sticky outer material). Only connected cells count as one colony.
- Once attached, the camera pulls back. You guide the colony: where it drifts and which cells take which job (outer
  guards, inner feeders, a sensing edge). **Shape matters:** compact clumps starve their interior, while open,
  branched or hollow shapes feed better but are fragile.
- **Milestones**, each shown and each ledgered:
  1. **Connected:** daughters stay attached and the group persists.
  2. **Viable together:** the group keeps its energy balance and survives stress as one.
  3. **Reproduces as a group:** it sheds a piece or a propagule that grows back the same form.
  4. **Divides labour:** at least two jobs with a **measured** benefit and cost, not just two colours.
  5. **Hand-off.**
- **Leaving the stage requires** a committed trajectory, milestones 1–4, and a **size floor chosen by calibration**.
  The candidates 8/16/32/64 are tested against the functional milestones. The number is never borrowed, and never
  picked just to differ from 10. "Two jobs" is a declared **game** rule; real simple multicellularity exists without
  it.

## Carry-over contract (pillar 2)

When the stage ends, a single record passes into the lineage and the ledger, written at hand-off. *Draft; the exact
fields come in the spec.*

| From the cell stage | Becomes | Guardrail |
|---|---|---|
| Committed trajectory and its recorded cause | The lineage's kingdom; it appears in "Why?" forever after | Analogue, not taxonomy |
| All feeding capabilities present, including those outside the committed line | Starting energy traits and their costs | Nothing earned is silently erased |
| Wall, outer material, transporters | Structural support, protection, exchange costs | Not a kingdom switch |
| Tail/cilia, eye-spot, chemical sensing | Movement and sensing starting points | Not instant legs, eyes or brains |
| Colony job allocations and shape | **Starting functional investment** (protection vs feeding vs sensing) | Not literal tissue percentages |
| Habitat it lived in, and how well it fared there | Starting habitat preference and tolerance range | Exposure is not proof of an evolved optimum |
| Colony cohesion and group reproduction | The first organism's developmental competence | One founder; no duplicates or orphans |

If the existing plant/fungus/animal schema can't hold an extra capability, the spec must name an explicit
compatibility rule. **Existing saved worlds are never silently migrated.**

## Scope notes

- **Chemosynthesis (vent worlds):** deferred. It's a genuine option for dark, chemical-rich worlds, but it's a separate
  scope decision.
- **Abiogenesis / prokaryote play:** out of scope. The stage starts with a complex cell.

## What we keep from the current engine

The organelle/energy framework, steering, division and the daughter choice are sound and generic. We **retire**:
- the coat-sets-the-kingdom rule (`cells.js` 167–190);
- "Golgi absorbs";
- chloroplasts from light exposure;
- the eye-spot gate on plants;
- `COLONY_GOAL = 10`.

The historical Planetary Life attribution comments stay in the record (DIR-D72).

## Open questions for the owner (unchanged)

1. **Pace:** about how long should the cell stage last for a first-time player (5, 15 or 30 minutes)?
2. **Death:** if your cell dies, do you continue as a relative, or restart the stage?
3. **Other lineages:** should rival cells evolve around you, and can one of them become the planet's other kingdoms
   (so the world still gets plants if you go animal)? If yes, rivals obey the same commitment rule as the player.
4. **Skip:** may a player skip the cell stage and start from a generated committed lineage (as the sandbox does now)?

## Next steps

1. Owner answers the four questions.
2. Director writes SPEC-CELL-STAGE-001, including mechanics, carry-over fields, the calibration plan and tests. The
   acceptance tests are seeded from **CS-01…CS-12** (CELL-SCIENCE-001 §7).
3. A calibration experiment (Codex, SIM-EXP style) picks the size floor and the commitment window. It records
   time-to-exit (median and tail), failure causes, diversity and determinism across all three trajectories and both
   colony shapes.
4. Implementation lands after FRONTDOOR and CONVERSE, under REF-POLICY-001 wherever it touches simulation state.
