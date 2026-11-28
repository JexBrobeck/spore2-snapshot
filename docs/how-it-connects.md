# Spore 2: how the code connects (build 80)

> **Status, 28 November 2026: this map was written at build 80 and is behind the source (build 107 plus the build 108 fixes).**
> Its structure still holds; some counts and build references do not. Where this document and the code disagree, the code is right.
> Fixed in 108 so far: the people-split clock, wars at history paces, the identity reference, and the names-off random stream.


This is the map of the program: which file owns what, who may call whom, and when each part runs. For how the *simulations* feed each other (climate → plants → animals → peoples → climate), see the second half of the project doc `how-it-connects.md`.

## The page

`index.html` holds the markup and the styles, a small confirm-tap guard, and the loader.

The loader paints the start screen first. It then loads the game's nine parts in order. They are classic scripts sharing one scope, so a name declared in one part is visible to the parts after it.

The parts are preloaded, so they download while the start screen paints.

## Load order

```mermaid
flowchart LR
  subgraph Simulation["Simulation (no drawing, no DOM)"]
    sim[sim.js<br/>Planet: climate, plates, life] --> soc[society.js<br/>food, trade, raids, realms]
    sim --> cult[culture.js] & lang[language.js] & mem[memory.js]
    sim & soc & mem & wond & dz & boats --> led[ledger.js<br/>causes, written as they happen]
    soc --> wealth[wealth.js] & works[works.js] & persons[persons.js] & dz[disease.js] & camp[campaign.js] & boats[boats.js] & builds[buildings.js] & wond[wonders.js] & tools[tools.js]
  end
  subgraph Views["Views (draw only what they are given)"]
    closeup[closeup.js] & cells[cells.js] & town[town.js] & art[art.js] & ground[ground.js] & battle[battle.js] & speech[speech.js] & mind[mind.js]
  end
  clock[clock.js<br/>fixed steps] --> loop
  subgraph Game["The game page, in load order"]
    game[game.js] --> render[render.js] --> closeview[closeview.js] --> places[places.js] --> ui[ui.js] --> input[input.js] --> powers[powers.js] --> view[view.js] --> loop[loop.js]
  end
  Simulation --> Game
  Views --> Game
  Game --> frame[frame.js / panel.js / mapui.js<br/>the frame around the map]
  Game --> saves[saves.js] & story[story.js] & goals[goals.js] & editor[editor.js] & lab[lab.js, on demand]
```

## Contracts

Each part's contract is written at the top of its file.

| Part | Owns | Reads | Runs |
| --- | --- | --- | --- |
| game.js | The star system, planets, current world and view, playing/paused | PlanetSim | At start; when a world is made or claimed |
| render.js | Colour ramps, camera, map and globe drawing | Game state | Every drawn frame; never advances time |
| closeview.js | Close-up, cell stage, ask box, talking with a person | CloseUp, Cells, Speech, Persons | Only while those views are open |
| places.js | Town view, gifts, homes, battles, chronicles | Settlements, realms, wars; Town, Buildings, Battle | When a town or chronicle is open |
| ui.js | Organism card, lineages, legend, technology, Peoples tab | Planet; Insight, Culture | Every sixth frame and on demand; writes only the page |
| input.js | Buttons, sliders, taps on the map | Game state through its setters | On input |
| powers.js | Save picture (snapshotGame/restoreGame), energy, power tree | All planets; Saves | On save/load, purchase, income |
| view.js | View switching, breadcrumbs, Find | View, camera | When the view changes |
| loop.js | `tick()`, `stepAll()`, the `window.__` handles, `window.__test` | Everything above; Clock | Every animation frame (the clock decides how many fixed steps) |

Rules that hold across the program:

- **Time advances only in `stepAll()`** (loop.js), and only in whole fixed steps (48 a year). The amount comes from clock.js. Drawing never steps the planet.
- **Watching never changes the future.** Close-ups, roamers, cells and battles draw from their own random streams, never the planet's. This is tested.
- **Story, goals and the Lab only read the planet.** Goals may add energy; the Lab works on copies.
- **The cause ledger only records** (ledger.js, build 61). Code that makes something happen writes one entry with its causes at that moment; nothing in the simulation reads the ledger, and switching it off changes no world (tested by `t_ledger`). Why? reads it first and says when it has to infer instead.
- **Saves** come from `snapshotGame()` (powers.js), are tagged, versioned and fingerprinted by saves.js, and are restored by `restoreGame()`.
- **Named slots, not positions.** Code that adds controls to the page puts them in a `data-slot` element (e.g. `data-slot="editor-open"`).

## When things run

| Every frame | Every fixed step (1/48 year) | Every year (spread over frames) | On demand |
| --- | --- | --- | --- |
| render.js draws the current view<br/>ui.js refreshes every 6th frame<br/>ground.js redraws only what moved | sim.js `step()`: light, heat, water, ice, plants growing, seasons | `_yearStages`: plants, fungi, animals, society.year, disease, campaigns, boats, persons, `recordYear` (the record Story and Why? read) | Story and goals (timers); saves and autosaves; the Lab |

**Build 61: how the year's work is cut up on the page.** One piece a step (48 steps a year): plants (segments), fungi (segments), one lineage's brain trial each, animals (one lineage at a time), culture and settling, then town life in segments (who holds which ground and the routes; then society.js `yearGen`: boats and tools; ground; production; food, trade and money; raids three pairs at a time; campaigns; sickness; family lines; works and wonders and houses; realms and laws), then the year's end in parts (rivers and carbon; classify; ice and the sea; and, only when the shore moves, heights, rivers, currents, tides, a last classify; then the stats and the yearly record). Pieces with nothing to do this year (`free`: a lineage whose brain is not tested this year, the shoreline steps when the sea did not move) run in the same step as the piece before them. A save made part-way keeps where the work stands in `_jd` (town life: `_jd.soc`, a plain copy of what the rest of the year still needs) and carries on exactly (tested at every step by `t_slices`). Off the page the year runs straight through, exactly as at build 60. Saves made mid-year by build 60 finish that year in the old layout (`_jd.v` absent).

## Checks

- `tests/t_loadorder.js` checks the page's files and the order of its parts. It also checks that no part, while loading, uses a name declared in a later part. Functions are hoisted only within their own file.
- The full suite runs with `node tests/run.js --full --pages`; the README has the rest.

## The civilization leap (builds 61–72), in one place
Each leap system has a switch that gives back the build before it; with all of them on (the default) the game runs the new systems, with all off it
is exactly the reference world (identity hash `a29061680e772764`, checked by t_towns, t_knowhow and t_herds).
That hash was re-cut twice in build 108: once for the Build 102 random-stream fix (`1fec1fef0e926567`) and once because the independent
audit found the names-off fallback drawing from the planet's own stream, so a cosmetic switch reshaped the world. Turning naming off no longer
spends a single planet draw, which necessarily changes the all-switches-off world; the build 60 value (`79b388166c103d91`) is kept for history.
The reference was re-cut in build 108 for the build 102 random-stream fix, as agreed when 102 was approved. The build 60 value, kept on record,
was `79b388166c103d91`; the two differ only because 102 changed the order random draws are consumed in, not because a new system leaks.

| Build | System | File | Switch |
|---|---|---|---|
| 61 | Cause ledger; the year in slices | ledger.js, sim.js `_yearStages` | `Ledger.OFF.all` |
| 62 | Peoples split when cut off | sim.js `splitPeoples` | `Planet.OFF_SPLIT` |
| 63 | Animal numbers, herds, hunting | sim.js, society.js | `PlanetSim.OFF.herds`, `Society.OFF.hunt` |
| 64 | Know-how by need, quality that grows | sim.js `_pickByNeed`, `improveCrafts` | `Planet.OFF_NEED` |
| 64b | Ecological succession on a new world | sim.js `succession` | `Planet.OFF_SUCCESSION` |
| 65 | Towns as big as their food; daughter towns | sim.js | `Planet.OFF_TOWNS` |
| 66 | Answers by need ("told") | sim.js `teach` | (with OFF_NEED) |
| 67 | Upkeep and ruin, taste in works, great works from parts | works.js, wonders.js, town.js | `Works.OFF.shape` |
| 68 | Crafts along routes, loanwords, refugees, absorption | sim.js `spreadBetween`, society.js `migrate`, language.js | `Planet.OFF_SPREAD` |
| 69 | Grievances, wars with reasons, terms, alliances | diplomacy.js | `Diplomacy.OFF.all` |
| 70 | Tellings, beliefs, rite places | tellings.js | `Tellings.OFF.all` |
| 71 | Number and direction words, scripts, the deeper why | language.js, sim.js `_tongues`, speech.js | `Planet.OFF_TONGUE` |
| 73 | Climate and growth loops read arrays once (bit-identical) | sim.js | (none: identical results) |
| 74 | Townsfolk from households, who speak of home | folk.js, closeup.js, speech.js | (view only, never saved) |
| 75 | Raids as the small war; envoys, marriages, leagues; tribute on suing | diplomacy.js, society.js | `Diplomacy.OFF.deep` |
| 75b | Names of their own, with Latin binomials | names.js, sim.js | `Planet.OFF_NAMES` |
| 76 | Beliefs from the land, rites that cost, keepers, beliefs that travel | tellings.js, town.js | `Tellings.OFF.wide` |
| 77 | Craft bars, Working toward, a 10-years-a-step pace | town.js, ui.js, index.html | (view and controls) |
| 78 | Market section, city quarters, carts | ui.js, town.js | (view only) |
| 79 | Wars declared at the history pace | diplomacy.js | `Diplomacy.OFF.deep` |

Rules kept throughout:
- **The world never reads the ledger.** Diplomacy is told of wrongs by society.js as they happen; tellings come from memories. Entry numbers kept
  in other records (grievances, war reasons, tellings) are records only; t_ledger zeroes them when it checks that ledger on and off give one world.
- **New randomness uses private streams** (seeded by year and the ids involved) wherever it would otherwise shift every later draw of the planet:
  loanwords, tellings, tongue growth. A small change then stays small.
- **Scratch arrays live off the planet** (build 73): a field on the planet is saved, so a scratch buffer there would change saves and the hash; sim.js keeps them in a module-level cache by size.
- **Views draw people on demand** (folk, rite keepers): seeded by town, year and place, never the planet's stream, never saved.
- **Stage counts in the sliced year are frozen** (saved worlds keep the v61 layout); work is split inside a stage's generator instead
  (build 72: fungus evolution is its own segment).

Long runs: `node tests/gate_emergence.js <fixture> <seed> [years] [--dry] [--replay] [--geo N]`, then `--report`.

