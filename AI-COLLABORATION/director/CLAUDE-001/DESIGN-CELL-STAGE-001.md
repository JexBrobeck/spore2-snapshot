# DESIGN — CELL-STAGE-001: our own cell stage (concept, draft 1)

**Status:** Director concept built on the Project Owner's choices of 2026-12-03 11:17 CST (OWN-CELL-1…3). For owner
review. **No implementation authorized** until this concept is approved and a spec follows. This is an **original
design for independent release**; it replaces the current stage's Planetary Life–derived kingdom rule (DIR-D59).

## Owner's pillars (decided)

1. **One cell, then a colony.** You start as a single cell you steer. As it multiplies, control shifts to guiding the
   colony.
2. **Strong carry-over.** The cell's chemistry and parts set the lineage's starting body plan and its limits in later
   stages.
3. **Kingdom emerges from how it eats**: photosynthesis, absorption or engulfing. No fixed switch, no coat rule.

## The fantasy

*You are the first thing on this world that wants anything.* A drop of warm sea, a vent's heat, a slant of light. You
learn what feeds you, and what you become follows from that.

## Act 1 — The cell (steer)

- **Control:** drag or tap to steer, one thumb on phone. You can tap a target to **engulf**, or just drift to
  **absorb** what's around you. Light falls from above, warmer near vents, food scattered by currents.
- **The three ways to eat**, each tracked as a running share of your lifetime energy:
  - **Light:** stay in the bright upper water. It builds toward photosynthetic machinery.
  - **Absorb:** sit in rich water near vents or decay, taking up dissolved food. It builds toward an absorptive
    surface and protective wall.
  - **Engulf:** chase and swallow smaller cells. It builds toward motility, sensing and digestion.
- **Parts are earned, not bought.** Each way of eating unlocks parts that make it better (light-catching bodies; a
  tough outer layer; a whip-like tail and a primitive eye-spot). The parts that cost energy to keep are the
  "evolution budget", as in the rest of the game.
- **Division.** When you've gathered enough, you divide. You keep playing the daughter. **Mutation shows as a choice
  of two or three daughters**, each a small, honest variation, with a one-line "why it might help here".

## The kingdom read-out (pillar 3)

There's no button. A small three-way meter (Light · Absorb · Engulf) shows your lineage's feeding history. When one
way dominates for long enough **and** the parts that support it are present, the lineage **commits**, with a recorded
cause that fits the game's ledger ("Took to the light: 7 in 10 meals were sunlight; built chloroplasts"):
- dominant Light → **plant-like** line;
- dominant Absorb → **fungus-like** line;
- dominant Engulf → **animal-like** line.

Mixed strategies can persist (as real mixotrophs do), but a lineage must commit before it can leave the stage.
Commitment is a decision the world records, not one the player picks from a menu.

## Act 2 — The colony (guide)

- At a threshold of divisions the daughters **stay together**. The camera pulls back. You no longer steer one cell;
  you guide the colony: where it drifts, which cells take which job (outer guards, inner feeders, a sensing edge).
- **Specialisation is the bridge to multicellular bodies.** The share of cells given to each job becomes the
  starting tissue budget of the first organism (pillar 2).
- **Leaving the stage** requires: a committed kingdom, a colony past a size threshold (number to tune, not
  borrowed), and at least two specialised jobs.

## Carry-over contract (pillar 2)

When the stage ends, a single record passes into the lineage and the ledger. *Draft; the exact fields come in the
spec.*

| From the cell stage | Becomes |
|---|---|
| Committed kingdom and its recorded cause | The lineage's kingdom; it appears in "Why?" forever after |
| Parts present at the end (light bodies, wall, tail, eye-spot, digestion) | Starting traits and their energy costs |
| Colony job shares | Starting tissue budget (protection vs feeding vs sensing) |
| Feeding history meter | Diet tendencies of the first organisms |
| Environment it came from (light / vent / open water) | The habitat preference the lineage starts with |

## What we keep from the current engine

The organelle/energy framework, steering, division and the daughter choice are sound, and they're generic. What we
**retire** is the coat-sets-the-kingdom rule and anything else the originality audit (G-A8) flags as Planetary
Life–derived. Biology references (eye-spots, chloroplast origin, Volvox colonies, choanoflagellate collars) are
real-world science and stay.

## Open questions for the owner

1. **Pace:** about how long should the cell stage last for a first-time player (5, 15 or 30 minutes)?
2. **Death:** if your cell dies, do you continue as a relative, or restart the stage?
3. **Other lineages:** should rival cells evolve around you, and can one of them become the planet's other kingdoms
   (so the world still gets plants if you go animal)?
4. **Skip:** may a player skip the cell stage and start from a generated committed lineage (as the sandbox does now)?

## Next steps

Owner answers the four questions → Director writes SPEC-CELL-STAGE-001 (mechanics, carry-over fields, numbers to tune,
tests) → the originality audit (G-A8) informs naming and visual language → implementation is scheduled. It's a new
system, so it lands **after** FRONTDOOR and CONVERSE, and it's subject to REF-POLICY-001 where it touches simulation
state.
