# SPEC — CELL-STAGE-001: our own cell stage (build spec)

**Authority:** OWN-CELL-1…3 (the Owner's pillars), OWN-DIR-1 (the Owner delegated remaining choices to the Director), DIR-D85…D90 (science), DIR-D122 (this spec and the four decisions below). **Concept:** `DESIGN-CELL-STAGE-001.md` draft 2. **Science:** `audit/cell-science-001` (CELL-SCIENCE-001, CS-01…CS-12). **Status:** spec ready; implementation is a **lane-A candidate after PHONE-LAYOUT-002 and LIVING-GLOBE**, unless the Director re-orders. Replaces the Planetary Life–derived rules in `cells.js` (DIR-D59).

## 1. The four open questions, decided (DIR-D122)

| # | Question | Decision | Why |
|---|---|---|---|
| Q1 | Pace | **About 15 minutes for a first-time player** (Act 1 about 6, Act 2 about 9), measured by UX-01 rather than assumed. Players who know what they're doing can finish in about 5. | Long enough to feel the choices, short enough not to delay the planet. |
| Q2 | Death | **No game over.** If your cell dies, control passes to its **closest living relative in your lineage**; the ledger notes "the line went on through a sister cell". Only if the **whole lineage** dies does the stage restart from a new founder in the same world, and the ledger records that extinction. | The game is about lineages, not one body: "a planet that remembers why". |
| Q3 | Other lineages | **Yes: 2–4 rival lineages** evolve under the **same rules** (simple drives, same commitment rule). A rival that reaches hand-off with a trajectory the planet lacks **founds that kingdom**, so a world where you go animal still gets plant-like and fungus-like life. Each founding is ledgered with its cause. | It keeps worlds ecologically whole, and rivals give Act 1 stakes. |
| Q4 | Skip | **Yes.** New Game offers "Start from a generated lineage", which commits a lineage from the same carry-over contract with generated traits. The record is marked **skipped**, and the ledger says so. | Respects returning players and the sandbox flow. |

## 2. Playing it is an act, not a view (observation purity)

Today the cell view can **found planetary lineages on its own** while open (`cells.js` `wildSeed()`, about lines 533–560, "checked every few seconds; once per kingdom per visit"). This is the same class of problem as F-07: opening a view changes the world. **Recorded as HYPER-AUDIT F-08 (suspected P2; GPT-6.2 to confirm).**

The new stage fixes it by design. **Entering the cell stage is an explicit player action** ("Play the cell stage here"), recorded in the ledger as the player's act; everything it does to the planet is therefore authorized and attributed. Merely looking (Cells view without playing) never changes the planet. Rival foundings (Q3) happen only inside a played stage.

## 3. Mechanics

### Act 1 — the cell (steer)
- One-thumb steering. Tap a target to engulf; drift to absorb dissolved food; light is strongest near the surface; vents and decay enrich dissolved chemicals (heat is not food).
- **Energy** is measured as assimilated usable energy from three channels: Light (needs light machinery **and** nutrients), Absorb (transporters plus optional secreted enzymes; minerals don't count as energy), Engulf (capture plus digestion; prey-size limit). Channels can run at once.
- **Parts arrive by heritable variation**: each division offers 2–3 daughters with one small random variation each. The hint explains why a daughter might do well *here*, never intent. **Light machinery is mainly gained by endosymbiosis**: an engulfed phototroph is rarely kept rather than digested, as a ledgered moment.
- Part trade-offs as in the concept: a wall protects but hinders engulfing; the eye-spot steers relative to light and is never a plant gate; tail/cilia cost energy; secreted outer material helps sticking and occurs in all three trajectories. Organelle numbers are labelled game values.

### Commitment (the kingdom read-out)
A three-way meter shows recency-weighted energy shares across generations. A lineage **commits** when (a) one share dominates over a minimum number of generations, (b) the lineage inherits working machinery for it, and (c) it keeps reproducing that way. Starvation produces no share. Hysteresis stops flicker. Capabilities outside the committed line are kept. The ledger records measured values, the window, the traits and the time, written at that moment. **Commitment before exit is a declared game rule.**

### Act 2 — the colony (guide)
- Colony formation is a **heritable attachment trait** (incomplete separation or sticky outer material). Only connected cells count.
- The player guides drift and job assignment (guard / feeder / sensor). **Shape matters**: compact clumps starve inside; open or branched shapes feed better but break more easily.
- Milestones: connected → viable together → reproduces as a group → divides labour (measured benefit and cost) → hand-off.
- **Exit:** committed trajectory, milestones 1–4, and a **size floor chosen by calibration** among 8/16/32/64 (CS calibration below). "Two jobs" is a declared game rule.

## 4. Carry-over contract (hand-off record)

Written once at hand-off and attached to the new lineage as an optional `origin` object:

| Field | Meaning |
|---|---|
| `trajectory` | `plant` / `fungus` / `animal` (game analogue labels) plus the commitment cause (shares, window, machinery, time) |
| `channels` | Light / Absorb / Engulf capability levels, including those outside the committed line |
| `surface` | wall, outer material, transporters (structural and exchange starting traits) |
| `motility`, `senses` | tail/cilia, eye-spot, chemical sensing as starting points (not instant limbs, eyes or brains) |
| `investment` | colony job shares → starting protection / feeding / sensing investment (not tissue percentages) |
| `habitat` | tiles lived on and how the lineage fared there → starting preference and tolerance |
| `cohesion` | attachment and group-reproduction competence |
| `provenance` | `played` / `rival` / `skipped`, stage seed, entry year, hand-off year |

**Mapping to the existing planet API:** the hand-off calls the existing `designAt` / `designFungusAt` / `designAnimalAt` with starting levels derived from the record (a mapping table goes in the implementation preflight and must be reviewed). Earned capabilities that the target schema can't express are kept in `origin` and shown in "Why?", never silently dropped.

**Save schema (protected decision, DIR-D122):** `origin` is a new **optional** field. Old saves without it load unchanged; new saves round-trip it; nothing is migrated. This is the only schema change authorized here.

## 5. Determinism and the planet clock
- The stage has its **own RNG stream** (seeded from the planet seed and the stage's entry index). It consumes **no planet RNG** before hand-off; the hand-off itself uses the existing design calls.
- The planet clock is **paused** while the stage is played (it is an act in time). Hand-off happens at the entry year, and the ledger shows it.
- Same seed + same inputs → identical stage outcome, commitment record and hand-off (CS-09).

## 6. Implementation shape
- New module `cellstage.js` (classic script like `cells.js`), with its own UI in the Cells view. **`cells.js` stays until acceptance**, then retires with its Planetary Life attribution comments preserved in history (DIR-D72).
- No change to `sim.js` rules; the only planet touch is the hand-off through existing design calls plus the optional `origin` field (and save/load of it in `saves.js`).
- Phone-first layout following PHONE-LAYOUT-002's rules (bottom controls, nothing over the playfield).

## 7. Acceptance (PASS/FAIL)

**Science (from CELL-SCIENCE-001):** CS-01…CS-12 as written, adapted to this module.

**Stage:**
- CE-01: entering the Cells view without "Play" changes nothing (full authoritative state and planet RNG identical after 2 minutes); the base's `wildSeed` founding is the negative control.
- CE-02: a played stage reaching hand-off founds exactly one lineage with a complete `origin` record; rivals found only kingdoms the planet lacks, each ledgered.
- CE-03: Q2: the player's cell dies → control moves to the closest relative; whole-lineage extinction → restart, ledgered; no game-over screen.
- CE-04: Q4: skip produces a committed lineage with `provenance: skipped` and a valid `origin`.
- CE-05: an old save (no `origin`) loads and plays identically; a new save round-trips `origin` exactly.
- CE-06: no planet RNG is consumed before hand-off; the planet clock doesn't advance during play.
- CE-07: `designAt` / `designFungusAt` / `designAnimalAt` receive levels from the reviewed mapping table; any capability the schema can't express is kept in `origin` and appears in Why?.
- CE-08: phone layout: nothing covers the playfield's tap targets (PHONE-FIT rules), at all five sizes plus WebKit; the Owner's UX-01 session on his iPhone.

**Calibration hooks (CAL-01):** time-to-commit and time-to-exit distributions (median and tail) per trajectory and colony shape; the size floor chosen from 8/16/32/64 by those distributions and readable play, never borrowed.

## 8. Order of work
1. GPT-6.2 reviews this spec (host-free), including confirming F-08.
2. Freebuff builds after PHONE-LAYOUT-002 and LIVING-GLOBE (lane A), behind a switch, with preflight.
3. Codex runs the calibration batch for the size floor and commitment window.
4. Owner UX-01 on his iPhone; then merge, then retire `cells.js`.

## Amendment A (DIR-D125, from GPT-6.2's review). Supersedes the sections above where they differ.

**Q1–Q4 retained.** Clarifications:
- **Q1:** UX-01 stays the Owner's 10-minute observation. A **separate pacing measurement** covers complete sessions (both acts, pauses, deaths, restarts, failed attempts). "About 15 / 5 minutes" are design goals, not results.
- **Q2:** "closest relative" = **shortest genealogical distance** along recorded parent→daughter links, with ties broken by the lowest lineage-local cell id. Never physical distance. The ledger says "a sister cell" only when it is one; otherwise "a relative".
- **Q3:** rivals **earn** success under the identical rule. No rival is ever granted commitment or founding because the planet lacks a kingdom (CE-14). Ordinary succession still applies.
- **Q4:** skip runs the real New Game path and produces a valid hand-off record marked `skipped`; it never claims the stage was played.

**Science (CS-S01…S04):**
- **Energy share** `s_j = A_j / (A_L + A_A + A_E)` uses gross assimilated energy over the documented generation window, with maintenance and activity tracked separately. A zero denominator means **no valid share**. Sustained mixotrophy is distinct from starvation and from no data. Reaching Act 2 never forces a winner.
- **Endosymbiosis** counts only when the kept phototroph isn't being digested, the light capability works under suitable resources, and **daughters inherit it** through division.
- **Geometry:** compact vs open is measured on matched colonies (equal cell count, comparable traits): resource access, viability, cohesion. There is no unconditional penalty attached to a shape label.

**Persistence (resolves CE-S01, protected decision DIR-D125):** a second **optional** save field, `stage`, holds an in-progress played stage: cells, colony, commitment meter, local journal, stage RNG state and step index. It is absent when no stage is in progress, and old saves load unchanged. At hand-off it is removed and the lineage's `origin` written, as one transaction. No migration; no defaults written to old lineages (no `origin: null` or `{}`). Records are bounded, finite and validated on import (invalid → explicit refusal).

**Authority boundaries:**
- **Ledger:** pre-hand-off events (entry, deaths, commitment, extinction) go to a **local stage journal** and are written to the planet ledger **at hand-off**, with their stage timestamps. Only the "Play the cell stage here" entry itself is ledgered immediately, as the player's act.
- **Entry index:** advances **only on Play**; passive navigation never touches it.
- **Determinism:** fixed simulation steps; player actions are recorded against step indices; frame rate, touch sampling and cosmetic randomness can't change the outcome.
- **Founder identity:** the exact new lineage is found by a synchronous before/after lineage-id comparison around the `design*At` call (no API change).
- **At lineage capacity:** the hand-off **inherits the existing displacement rule** of the `design*At` APIs, and the displacement is ledgered explicitly with the displaced lineage named. No silent refusal after a completed stage.

**Acceptance:** CE-01…CE-08 strengthened per the review's §6 table, plus **CE-09…CE-15** as proposed (Play authorizes once; frame-rate-independent replay; no duplicate founding; failed hand-off leaves no false record; same-rule rivals; no manufactured founders; clock restored with no catch-up backlog). The science checks CS-01…12 need positive and negative evidence per §6.2. The size floor is chosen by a rule declared before measuring ("the smallest readable colony that reliably shows the functional milestones and meets the pacing goals"), then approved under REF-POLICY-001.

**F-08 / F-08a** (Cells view founds lineages; entering it consumes planet RNG at `cells.js:205`) are **fixed now in WATCH-PURITY-001** (DIR-D124), not left waiting for the new stage.
