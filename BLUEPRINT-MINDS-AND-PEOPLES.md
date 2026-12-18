# BLUEPRINT-MINDS-AND-PEOPLES (T202): brains, lineages, peoples, culture, language, building, wars and history

What the browser build does today, written for the Unity restart (DIR-D441, design/OWNER-DESIGN-001.md), and how each part maps onto the new
design: the three-layer mind (drives, memory, a small learned part), the task system, building culture and the chronicle.
Read at main `0028486` (all files named below are in the repo root unless a path is given) and, for the life slice, next/build-3 `de0b5f10`
(`life/`). Where this file and the code disagree, the code is right. Companions: BLUEPRINT-PLANET.md (T200), BLUEPRINT-LIFE.md (T201).

## 1. Rules that held across the whole browser build

These are the lessons most worth carrying, more than any one system.
- **Time moves only in whole fixed steps** (48 a year, loop.js `stepAll`, clock.js). Drawing never steps the world.
- **Watching never changes the future.** Close-ups, roamers, folk, followed lives, battles drawn soldier by soldier and the cell stage all
  draw from their own random streams, never the planet's, and are not saved (tested: t_folk, t_ledger and others).
- **New randomness uses private streams** seeded by world, year and the ids involved. When a system drew from the planet's single stream,
  any change shifted every later draw: the reference world hash was re-cut in build 102 (stream order) and again in build 108 (naming off
  still spent a planet draw). life/heredity.mjs `word()` is the clean form: a counter-addressed hash of (streamVersion, world, region,
  year, slot, channel), so a missed site or a different visiting order never changes another site's draws.
- **The cause ledger only records** (ledger.js). Code that makes something happen writes one entry with its causes at that moment (other
  entries, or measured factors with their values). Nothing in the simulation reads it; switching it off gives the same world (t_ledger).
  "Why?", the chronicle and tellings read it. This is what makes "she's afraid of the river because her mother drowned there" possible.
- **Every system has an off switch** that gives back the build before it (Planet.OFF_*, Diplomacy.OFF, Tellings.OFF, Persons.OFF and
  others); with all off the world matches a reference hash. That is how each system's effect was measured.
- **Scratch data lives off the saved world.** A field on the planet is saved and hashed; caches live in module-level maps.

## 2. Brains (sim.js BRAIN, growMinds, brainTrial; mind.js; persons.js)

**What exists.** Every animal lineage (not every animal) carries one small network: 14 senses, up to 8 hidden cells, 2 outputs (turn,
thrust). Senses: food ahead and to the side, danger ahead and to the side, own hunger, kin ahead and to the side, an always-on input, food
seen a moment ago (needs a small brain), calls from kin (ganglia, social kinds only), good ground remembered (large brain). The Brain body
line (nerve net 3 cells, ganglia 4, small brain 6, large brain 8) says how many hidden cells are in use and which senses are wired in; a
bigger brain costs upkeep and oxygen. A new lineage inherits its parent's weights (`widenBrain` lays out older 8-sense brains for 14).

**How it evolves.** `growMinds`: in history time a lineage's brain is tested about once in twenty years (every step in deep time). Mutants
change about 30% of weights by a small normal step (sd 0.07 x the square root of the mutation rate), each drawn from the lineage's own
stream; a mutant replaces the brain only if it scores clearly better (by more than 0.3) on the same trials. Trials (`brainTrial`) are 21
short episodes, seven kinds of day three times each, weighted since build 105 by how often each kind of day comes in the lineage's home.

**What it does to the world.** `brainMind` scores the brain against bare instinct (a nerve net), clamped 0.4 to 5, as the lineage's
**mind**. Mind decides how much of the food around it the lineage actually gets on the map and how much it loses to hunters. So minds are
selected through the whole population model, not only in close-up.

**Individuals.** mind.js reads a brain's gains (how strongly each sense pushes each output) as a temperament (food-seeking, caution, and
others) and compares an individual with its lineage. persons.js gives each named person the kind's brain with variation, plus fear learned
from losses; a person decides by being shown a situation as senses (a raid target as food ahead with danger around it) and the network's
answer becomes a lean that tilts the people's odds by at most 0.4 (CAP). battle.js gives each soldier nerve from the lineage brain.
speech.js weighs each thought by how strongly the speaker's network answers to food, danger, kin, memory and calls.

**Maps to the new mind.**
- *Learned part:* this network is the nearest thing. It is evolved per lineage, not learned in a life. Recommended for slice 1 as the
  "how" layer (design/answers/duet.md Q9), with water and place senses added and per-life learning in slice 2.
- *Drives:* there are no explicit drives today; hunger is a sense, fear is a person's number, the rest is implicit in weights. The new
  genes-set drives (hunger, thirst, fear, curiosity, care for young) are new work. The temperament reading shows how to explain a drive
  from what a creature does.
- *Drop:* the 21 fixed trial days as the only selection. In the new game, selection is living and dying in the world itself.

## 3. Lineages (sim.js makeAnimal, evolveAnimals, recordDeath; names.js; insight.js; life/ on next/build-3)

**What exists.** A lineage (`sp`) is a species-level record: climate genes (`g.tOpt`, `g.tW`), eleven body lines each at a level (digest,
limbs, ends, tail, reach, breath, eyes, skin, size, brain, social) with costs and what each level gives, a diet, oxygen need, upkeep, a
brain, and its population as **cover per map cell** plus a planet share. There are no individual animals in the simulation; individuals
exist only when drawn for a view. Plants and fungi have their own lines.

**Speciation.** `evolveAnimals`: a cell with animals is picked, a parent is chosen by its cover there, and a daughter lineage is made with
nudged climate genes and changed body lines. The first animal appears only once the sea is fed and has oxygen (averaging about 100 million
years). A lineage under 1 in 10,000 of the planet for four years running dies out; its death is recorded in an archive (`fate`,
`lostLines`) and in the ledger. names.js gives every lineage a common name made of sounds and a Latin binomial, kept down a line of descent,
from its own stream.

**Life slice on next/build-3.** life/heredity.mjs (the counter-addressed stream above), life/nursery.mjs (a study of births and traits),
life/appearance.mjs (looks projected from the growth program and its mix), life/creatures.mjs and life/region.mjs (marks and bodies drawn
from the study). It is render data held in a WeakMap keyed by the planet, never saved (sentinel's SENTINEL-R111 read). BLUEPRINT-LIFE.md
covers the growth grammar.

**Maps to the new design.** Keep the lineage as the unit of history and the death archive. Change: the owner's creatures are individuals
with needs, so the summary layer keeps per-cell populations while the bubble draws individuals from them (answers Q10). Replace "a
daughter appears by a die roll in a cell" with Astra's Q8 rule (lineages that drift apart past a threshold and stay apart by place).

## 4. Peoples (sim.js skills, `_pickByNeed`, `teach`, `improveCrafts`, `splitPeoples`, `spreadBetween`; culture.js; society.js; wealth.js; thought.js)

**What exists.** A people is not a separate object: it is an animal lineage that has skills (`sp.skills`), a tongue (`sp.lang`) and
settlements (`st.sp` points at the lineage). culture.js is the skill tree: each skill needs other skills and things the body and brain can
do; some needs are yes or no (fire needs air), others a degree (a tool held in hands, feet or a mouth) that becomes the skill's quality.
Know-how comes **by need** (`_pickByNeed`, build 64): the problems the planet measured for the people weight which skill within reach is
found next, plus curiosity and neighbours who show it can be done. Crafts improve each year toward what bodies allow, faster for social,
speaking and writing peoples (`improveCrafts`). Skills spread along routes with loanwords and refugees (`spreadBetween`, build 68).

**Splits.** `splitPeoples` (build 62): towns cut off from the rest of their people for 50 years become a people of their own, made as a
**daughter lineage** with the same body and brain, copies of what it knew (a little worse), customs, laws, memories and a forked tongue.

**Society.** society.js runs food stores, goods and trade (a money good emerges from what partners accept), raids from hunger, crowding
and boldness read from the brain, conquest and realms with forms of rule. wealth.js keeps up to forty family lines per town with
households, wealth, inheritance, prices, debt and laws that arise from trouble; inequality comes out of what can be held and passed on.
thought.js gives a people with philosophy a school of thought that changes how fast related ideas come.

**Maps to the new design.** The idea to keep: institutions and skills appear because a measured problem called for them, never by a
timetable. The structure to change: a people must stop being a species. Today a split people becomes a new species with an identical body,
which is a workaround; in Unity a culture group (people) should point at a species, so several peoples can share one species and a species
can have none. Skills become what a species and its peoples **know**, which also decides what an inhabited creature can build (owner:
"what you can build while inhabiting a creature is what its species knows").

## 5. Memory (memory.js, persons.js, lives.js, folk.js, tellings.js)

**What exists.** A people remembers a short list of what happened to it (famines, raids, towns lost, victories, revolts), each leaving
fear, grief, pride or a lesson. Memories fade: spoken memory about three generations, writing about five times longer, kept stories half as
long again. Grief plus a ruler plus deep inequality can bring "the turning" (a strongman period of 12 to 40 years, remembered afterwards as a
lesson). persons.js keeps a small named cast per people (ruler, heir, rival, maker, keeper, war leader, voice of the poor, elder) with
fear, a goal (keep the people safe, grow rich, avenge, find out how things work, keep the old ways, rise, see that no one goes hungry), up
to four bonds and a grudge, all from what they live through. lives.js lets the player follow one ordinary person, then kept and saved,
living only what the ledger says happened at their town; folk.js draws ordinary townsfolk on demand and saves nothing. tellings.js turns
strong memories into tellings that change as retold (time telescopes, defeats become treachery, victories grow) and into beliefs.

**Maps to the new mind.** This is the model for the **memory layer**: an event, kept as a record with its cause, that moves a drive and
fades unless written down. Carry the fading rule and the cause record. Move it from peoples and a few named persons to every individual
in the bubble and to lineage summaries outside it. A persons' goal is the nearest thing today to a long-term **desire** the owner wants
tasks to come from.

## 6. Language and speech (language.js, speech.js, names.js)

**What exists.** Every speaking people has a tongue as plain data: sounds, and a word for each of about sixty core ideas, plus number and
direction words and scripts (build 71). Core words are replaced at about 14% per thousand years; sounds shift regularly across every word
that has them; daughter peoples fork the tongue and drift apart. speech.js is the communication AI: gather thoughts (body, memories, life,
what the people knows), weigh them by the speaker's brain, turn the heaviest into speech acts fitted to what the animal can do (an urge
without language, a statement or question with it, a "why" with writing or philosophy), and build the sentence from concepts spoken in the
people's tongue. Nothing in it is random, so every line traces to its cause.

**Maps to the new design.** Language ports almost as is: it is data and rules, not drawing. speech.js's first two steps (gather facts,
weigh by the creature's own mind) are the core of a **task generator**: the same gathering, weighed by drives and memory instead of only
by network gains, yields "find water", "avoid the river", "go back to the good ground".

## 7. Building (buildings.js, works.js, wonders.js, design.js, tools.js, boats.js, town.js)

**What exists.** buildings.js gives each settled people an architecture that evolves like a lineage along nine lines (roof, walls,
rooms, storeys, hearth, floor, windows, gutters, storage), each choosing among fixed options by what the people knows, what its land gives
and what its life asks (rain, cold, crowding, famine, wealth). Houses are records: style built in, lived in or empty, decay by material
(thatch 15 to 50 years, mud brick a few decades unroofed, stone centuries); empty houses are reused, ruins rebuilt, sacked towns leave ruins
that later settlers build on. works.js pays for public works along lines (walls, stores, worship, roads, court); wonders.js raises great
works from a ruler's ambition, judged against hands and treasury, worn and ruined if neglected. design.js is one Design Engine for all of
these: limits from skills and land, a design as a small genome, fitness from need, variation, selection, drift, and a history of changes.

**Maps to building culture.** The owner wants no fixed library and no cookie-cutter buildings. Keep design.js's loop (genome, need,
vary, select, drift, history) as the engine of **building culture**, and keep the decay-by-material and ruin-reuse rules for later wear.
Replace the nine fixed option lines with continuous traits (curve, symmetry, height, material, ornament) passed down per people, plus the
builder's body setting scale and doorways. Building is out of slice 1.

## 8. Wars and history (society.js raids, diplomacy.js, campaign.js, battle.js, ledger.js, chronicle.js, story.js, insight.js)

**What exists.** Raids are the small war. diplomacy.js (build 69) keeps grievances as ledger events that fade by half in 80 years; a realm
goes to war when grievances, weighed by relative strength and its ruler's boldness, add up, with a recorded aim; a beaten side pays a tenth
of its income for 50 years and both keep a truce (30 years, or 40 after an even war); shared enemies make alliances. campaign.js moves
hosts that march about eight tiles a season, carry 20 days of food (40 with carts), live off the land, besiege walled towns and come home
with veterans and memories. battle.js fights a battle soldier by soldier for the close-up: standoffs and surges, nerve from the brain,
cohesion, a side breaking at about a third gone, and the pursuit. History is read back from the ledger: chronicle.js writes it as a book
by century, every sentence from an entry; insight.js samples the world through time for the scrubber; story.js answers "Why?".

**Maps to the new design.** The chronicle the owner wants ("species that rose and died, civilisations, wars and their ruins") is the
chronicle.js idea on the ledger: keep both, record at the moment of the event. Diplomacy and campaigns are summary-level and can wait for
civilisation. battle.js is the one piece written at the individual level already, and is the model for fights inside the bubble.

## 9. Carry, change, drop

| Today | Unity | Why |
|---|---|---|
| Private and counter-addressed random streams | Carry, everywhere | Two reference-hash re-cuts came from a shared stream |
| Cause ledger, read-only to the simulation | Carry | Explains memories, tasks and the chronicle |
| Lineage network (14 senses, 8 hidden, 2 outputs) | Carry as the evolved "how" layer, add water and place senses | Already deterministic and cheap |
| No explicit drives | New: genes set drive strengths | Owner's first mind layer |
| People and person memories with fading | Carry the rule, apply to individuals | Owner's second mind layer |
| speech.js gather and weigh | Basis of the task generator | Tasks come from needs and memories |
| A people is a lineage | Change: culture group points at a species | Split peoples should not be new species |
| Know-how by need, culture tree with body needs | Carry for later slices | Matches "builds what its species knows" |
| Language as data | Carry | Portable as is |
| Nine fixed building option lines | Change to continuous traits on the Design Engine loop | Owner: no fixed library |
| Decay by material, ruins reused | Carry for later | Owner: ruins where streets were |
| Mid-year save slices (_jd), page-frame year split | Drop | A Unity loop can save at step boundaries |
| One switch per build, reference hash per switch set | Keep the idea for tests, not the history | Measures what each system changes |

## 10. Tests that pin this behaviour today

t_mind (temperament readings), t_ledger (ledger on and off give one world), t_folk (folk are stable and never change the world),
t_tellings, t_diplomacy2, t_towns and t_knowhow (reference hash with switches off), t_slices (exact resume mid-year), t_saves_model
(save versions and upgrades). I named these by file; their exact assertions should be read before each is ported.

## 11. Open questions for the Director

1. Does a culture group (people) become its own object separate from species in slice 2, or later?
2. Is the evolved network enough as the "how" layer through slice 2, or does per-life learning start there?
3. Who writes drive genes: Astra (body and genes) or duet (minds)? They touch both.
