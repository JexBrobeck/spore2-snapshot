# SETTLE conservation: read-only probe and report

Task: CLAUDE-R398 part 7, the M3 prerequisite in SPEC-M3-FIRST-PEOPLE-001 r4 section 10.
Pin read and run: `21abb50b` (the main the part names). Control: `72ef1760` (next/build-2).
Product code changed: none. The probe is read-only and is not registered in `tests/run.js`.

## What the rule asks

Section 10 puts SETTLE conservation before any M3 build. The part asks whether, over a long continuation of the mature and realms fixtures, each settlement's population reconciles every year with its households and the people's total, with no population created or lost outside births, deaths and migration.

## What the probe measures

`tests/v_settle_conservation.js` opens a fixture, runs it one model year at a time, and after each year reads:

1. every town's people (`st.size`) against its households: `Wealth.householdsOf(st)` (people divided by five, `wealth.js:69-72`) against the sum of `st.hh[].k`;
2. the change in the planet's people, the sum of every town's size, against the flows the model records: `founded` and `abandoned` ledger entries, and `migrated` entries (`society.js:738-739` moves the people from one town to the other, so they net to zero across the planet);
3. the part of each year's change that no recorded flow explains.

Run: `node tests/v_settle_conservation.js` (set `YEARS=n` for another length; default 120). No browser and no page are needed.

## Result

At `21abb50`, 120 years, mature and realms: **0 passed, 4 failed**. The log is `probe-21abb50.log` in this folder. The same four checks fail at `72ef1760` over 40 years with the same numbers: `probe-72ef1760.log`.

### Finding 1: the model records no births and no deaths

The ledger has no birth or death kind (`ledger.js:21-23`). *Famine* and *plague* are events, not counts. Each town's people move each year toward a food target (`sim.js:3475`), and that move is the whole births-and-deaths model.

- Mature, 120 years: the planet's people went from 3,780 to 54,245. 51,102 people, 94% of the end total, changed with no birth, death or migration entry behind them. The first such year is 149: +3,036 people while the town count stayed at 9 (3,780 → 6,816).
- Realms, 120 years: the people went from 7,740 to 67,231, with 71,469 people explained by no flow over the run. The first such year is 1543: +4,325 people as 17 towns became 20.

So the rule cannot hold as written: the only recorded flows are founding, abandonment and migration, and they do not account for the growth.

### Finding 2: households do not always follow their town's people

- Mature: 16 of 5,253 town-years are more than one household off, worst 79.6 households at Galxana (id 27), year 257: 192.8 households against 113.2 expected.
- Realms: 38 of 9,409 town-years are more than one household off, worst 58.6 households at Querpel (id 57), year 1596: 333.0 against 274.4 expected.

In the six cases the probe prints for each fixture, the town's size was the same as the year before, so the move is in the line structure, not in the people. The probe reads state at year ends, so it does not say which wealth path did it: a line split, a line ending, hunger (`wealth.js:307`) or famine (`wealth.js:458`). Naming that needs a probe that watches those calls, which this read-only pass did not add.

### Finding 3: founding, abandonment and migration do move people, and one of them destroys a town

- Mature: 45 towns founded (a new town starts with few or no people and grows later, so founding adds 0 in this run), 1 abandoned taking 637 people with it, 5 migrations carrying 594 people.
- Realms: 104 towns founded (84 people), 27 abandoned taking 12,062 people, 13 migrations carrying 1,106 people.

An abandoned town removes a whole population in one entry, and no birth, death or migration entry covers it. Migration only moves people between two towns, so it can never explain a change in the planet's total.

### Finding 4: the planet keeps no people's total of its own

There is no planet-wide people field. The only total is the sum of the towns' sizes, so this half of the rule has nothing else to reconcile against. The species' numbers on the ground (`sp.pop`) are a different quantity and are not the towns' people.

## What this means for M3

Section 10's rule as written is not satisfied at `21abb50`. Before the M3 build the project must choose one of two routes:

1. record births, deaths and migration per town per year, and keep the households equal to the people after every line event, so a check can reconcile all three; or
2. restate the rule in the model's own terms: people follow the ground's food, households are derived, and the check is that households follow the people within one year and that no town appears or disappears without an entry.

`tests/v_settle_conservation.js` is the check for either route. Today it fails on the baseline, and that failure is the gap.

## What the probe does not cover

- The player's own SETTLE action on the page. This reads the model only.
- Deep time: both fixtures ran at year step 1 with `geo 0`. A long span (`geo` above 1) runs households every other step (`wealth.js:187-189`), which this run did not exercise.
- The species' total on the ground (`sp.pop`) against the towns' people.
- Which wealth path moved the households in Finding 2.
