# Spore 2 tests

Everything runs from the game folder. Needs Node 18+; page tests also need Playwright's Chromium (`npm i playwright && npx playwright install chromium`). The load-order check needs `npm i acorn`.

| Command | What runs | Time |
|---|---|---|
| `node tests/run.js` | Quick: saves, determinism (years 1 and 10, save mid-year), fixture health, climate sense, reference planets R1, R9, R13, R17 on seed 7 | about 2 min |
| `node tests/run.js --full` | Full model suite (adds 100-year determinism with a save at 50, 10-year health on every fixture, ice and sea, all 20 reference planets on seeds 7, 12, 42) | about 30 min |
| `node tests/run.js --stress` | Long runs: 300-year determinism, 40-year health on every fixture | long |
| add `--pages` | Browser tests at phone (400×850) and desktop (1400×850) sizes | full: about 15 min |
| add `--planted` | Breaks known lines in a copy of the game; every break must be caught | a few min |
| add `--build N` | Writes a result with Git provenance and compares overlapping fields with the last result for the same tier and gate | |
| add `--only a,b` | Just the named tests | |

A recorded run needs a Git checkout. The result stores the full HEAD commit and whether the tree had tracked or untracked changes before execution. The gate is `model` or `model+page`. `requestedSuites` records the selected normal suites and variants. `executedSuites` lists suites that reported at least one assertion, including partially executed suites. Individual test records include skips and environment gaps. A build record filename is single-use. Choose a new build number if its artifact exists. The numeric comparison lists its prior artifact and reports missing suites and keys in each direction. Page variants record effective viewport, CPU throttle, RAF, query and browser launch overrides. Legacy page rows with unknown variants appear as unmatched coverage. An older result without a pinned commit carries a null comparison commit.

One page test by hand: `node tests/serve.js tests/v_saves.js` (`W=1400 H=850` desktop, `Q=` start screen, `RAF=30` frame rate, `CPU=4` slow device).

In the game: Game › Developer › Open the Lab (or add `?lab` to the address) runs the quick checks on the device itself.

## Fixture worlds (`tests/fixtures/*.s2w.txt`)
World files in the build 53 save format, kept as `S2W:` text (the artifact does not serve `.s2w`; the game's Import reads either form), each with a `.json` beside it (recipe, summary and hash when made). Remake them with
`node tests/make_fixtures.js` (grows the planets headless) then `node tests/serve.js tests/wrap_fixtures.js` (puts each into a whole game and writes the file).

| File | Recipe |
|---|---|
| young | seed 1101, year 7 |
| living | seed 1102, year 302, many species |
| settled | seed 4242: one people seeded at year 41 (large brain, first skills), first 3 towns |
| mature | as settled, run until 2 realms and trade routes |
| wartorn | seed 5151: two peoples seeded, run until a war (year 446) |
| seafaring | seed 5151: one people seeded, run until it has boats and 4 towns (no sea crossings or boat redesigns happened within 500 years on seed 4242: designs change only when crossings are wanted) |
| frozen | seed 1107, CO2 60 ppm, sunlight 1290 W/m², year 122 |
| hothouse | seed 1108, CO2 3000 ppm, methane 3 ppm, year 122 |
| v89.s2w.txt | a real version-1 save from v89's code (seed 8901, year 41), kept to test the upgrade chain |

Peoples are seeded because natural growth to towns takes thousands of years (seed 4242 had none by year 560); everything after the seeding is the game's own.

## Rules for checks
- Each line says the case, what was expected, what was measured, and the verdict.
- Expectations come from fixed numbers stored with the fixtures, invariants (no NaN, covers within 0..1, no 10× runaway), or simple calculations done in the test (area-weighted means), never from the code under test.

## Reference planets (`tests/ref_planets.js`, build 55)
R1–R20 from the Foundations plan, each a fixed seed and settings with a range written before the test was first run. Each case is labelled physical, stress or consistency. Where a range was changed, the reason is written beside the case in the file. `ONLY=R1,R9 node tests/ref_planets.js` runs a few (R1 is always included, as every case compares with it).

## Switch-off experiments (`tests/knockouts.js`, build 56)
K1–K13 from the plan: the same fixture world runs twice from the same start and the same random stream, with and without one system, on five random streams. The expected direction of each effect was written in the plan before the first run; a link counts as shown in at least 4 of 5 seeds. Each line reports baseline → knockout, the change and percentage, the median, the change per seed, and how many seeds showed the effect (and how many showed no difference at all). The four causal chains are traced link by link. Quick: K2 and K13 on 2 seeds. Full: everything on 5 seeds with shortened years (shown in each line). Stress: the plan's years (300 for the society cases, 1,000 for K13). Switches live in `PlanetSim.OFF` (plants, predators, fungi, trade, emissions) and each module's `OFF` (disease, campaign, boats, persons, tools, society.talk).

## Build 60
- `t_loadorder` (model tier): every script the page names exists; the nine game parts (game, render, closeview, places, ui, input, powers, view, loop) load in order and are preloaded; no two parts declare the same name; no part uses, while loading, a name declared in a later part.
- `v_story`, `v_goals` (pages): Story/Why? accuracy and taps (build 58); goals, rewards paid once, Lab experiments (build 59).
- The code map is in `docs/how-it-connects.md`.

## Build 61
- `t_slices` (model): the year's work on the page comes in pieces (town life in phases and every three raid pairs, the year's end in parts). A save made at every step where work was part-way, loaded and carried on, must equal a straight run (wartorn, mature, seafaring in the full tier).
- `t_ledger` (model): the cause ledger on the "realms" fixture under a drought (rain at 40%, as in build 56's climate-to-collapse): ledger on/off gives the same world; every famine, town taken or sacked, war and abandoned town the simulation counted has an entry; at least 95% of major entries carry a cause; links point backwards; size under 1.2 MB; replays from the year before each famine (unchanged → it comes back; full granary → it goes away in at least 4 of 5); war drums on the war-torn world (every raid counted is in the ledger); and one forced year (every chance comes up, one realm given a huge army) so the raid, war, conquest, turning and sickness entries are written by real code paths.
- `v_ledger` (pages): Why? on recorded events reads the ledger, every number it shows is the ledger's own, the sheet says when causes were written down and when they are inferred, banners open their entry, and the Next box scrolls when opened.
- New fixtures: `ancient` (seed 4242, one people seeded, run until 6 towns and 400 years past the first: year 443, 11 towns, 2 realms) and `realms` (seed 5151, two peoples seeded, a fixed 1,500 years: 17 towns, 8 realms, 4 wars; no town was taken or sacked and no wonder begun in all that time).
- Known flaky check: v_story "Ground taps open the card of what was tapped" taps a moving animal and misses about one run in three (also on build 60).

## Civilization leap tests (builds 61–72)
t_slices, t_ledger, t_peoples, t_herds, t_knowhow, t_succession, t_towns, t_talk, t_shape, t_spread, t_wars, t_tellings, t_tongues (model);
v_ledger, v_shape, v_tellings (pages, run with CPU=4). The emergence gate: gate_emergence.js (see docs/how-it-connects.md); the phone step budget
on a town world: v_gatebudget.js. Run long ones in the foreground with a timeout under ten minutes; this machine has two cores.

## Next-leap tests (builds 73–80)
t_folk, t_diplomacy2, t_names, t_beliefs2 (model); v_advice, v_folk, v_know, v_market (pages, CPU=4). Speed is measured by v_gatebudget.js; the
second gate's report is in the project (second-gate-build-79).

