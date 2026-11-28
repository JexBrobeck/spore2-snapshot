# Spore 2 — review brief (end of the Foundations leap, build 60)

> **Status, 28 November 2026 — the independent audit's first point, and it is right: this brief is about build 60.**
> The source in this archive is build 107 plus the build 108 work, and many changes since build 60 are not described here (close-up
> observation and player intervention in builds 104–105 among them). Read this brief for intent, invariants and the questions worth
> asking — not as a description of the current game. The code and `tests/` are the authority; each module carries build-tagged notes
> at the points that changed.


Thank you for reviewing this. Please be hard on it. We want what is wrong, weak, misleading or fragile, with file and line where you can, ranked by how much it matters.

## What it is
Spore 2 is a browser game in plain JavaScript, with no build step and no libraries. It is inspired by *Planetary Life* (Steam, early access).

You shape a planet and watch it work: its orbit, tilt, air, oceans and plates, then climate, ice and sea level. Then come evolving plants, fungi and animals with evolved neural-network brains. Then peoples, with skills, settlements, trade, disease, wars, realms and remarkable persons.

The long-term goal is tribal and civilisation stages driven by each people's evolved brain and history.

## This leap (builds 52–60)
This leap added no new simulation. It made the game trustworthy:

| Build | What |
| --- | --- |
| 52 | Fixed-step clock (48 steps a year, the same speed on every device, honest speed readout). Watching never changes the future (close-ups and roamers use their own random streams). |
| 53 | Saves: file export/import, three slots plus autosave, versioned format with migrations, fingerprints, refusing bad files before touching anything. |
| 54 | Test suite inside the repo (`tests/`), an in-game Lab, quick/full/stress tiers, stored results per build. |
| 55 | Reference planets: ~25 cases with expected ranges written before running (`tests/ref_planets.js`). |
| 56 | Switch-off experiments (`tests/knockouts.js`): turn one system off, measure direct, intermediate and long-term effects over five seeds. |
| 57 | Speed: year work sliced across frames; ground-view caches; a phone benchmark at CPU ÷4. |
| 58 | Story strip and Why?: cause chains built only from the planet's yearly record (`story.js`); ground taps; varied creatures. |
| 59 | Optional goals (`goals.js`): six paths, paid once, never alter the simulation; Lab experiments. |
| 60 | index.html split into nine parts with written contracts; code map (`docs/how-it-connects.md`); a load-order check. |

## Where to look
- `sim.js`: the planet (climate, plates, plants, fungi, animals, the yearly schedule `_yearStages`, `recordYear`).
- `society.js` and friends (wealth, works, persons, disease, campaign, boats, buildings, wonders, culture, memory, language): peoples.
- `game.js` … `loop.js`: the game page (see the contracts at the top of each).
- `saves.js`, `clock.js`, `story.js`, `goals.js`, `lab.js`.
- `tests/`: `node tests/run.js --full --pages` (needs Node 18+, `npm i playwright acorn`, `npx playwright install chromium`). Results by build are in `tests/results/`. The world fixtures (15 MB) are left out of this package, so tests that open fixtures will not run from it.
- `docs/how-it-connects.md`: the code map.

## Current results
- Browser tests: 26 of 26 green, 341 checks, phone and desktop sizes.
- Model tests: 127 checks green (determinism, health, climate, ice and sea, reference planets).
- Known gaps:
  - `society.year` (~125 ms) and one brain update (~83 ms) still run whole on a slow phone.
  - The nine page parts share one scope: ownership is documented, not enforced.
  - Why? only sees the last 40 recorded years.

## What we would most like judged
1. Is the climate model physically sensible for a game (energy balance, ice–albedo, CO2, sea level from ice)? Where does it cheat badly?
2. Are the evolution and brain systems genuinely emergent, or scripted in disguise? The knockout results are evidence; are they convincing?
3. Determinism and saves: any way the future can still depend on watching, timing or device?
4. The tests: do any grade themselves, or miss what matters?
5. Code health: the riskiest places to change, and what to restructure first before adding the cultural stage.
6. Player experience: what is confusing, what is missing, what would make someone keep playing.
