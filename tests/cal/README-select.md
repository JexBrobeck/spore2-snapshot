# Selection diagnostic: what is committed here, and why

`select.js` is the AUD-013 selection-mechanism diagnostic and `select-baseline.json` records what build 108 produced.
Unlike the other scripts in `tests/cal/` (developer diagnostics, kept untracked), these two are committed because the
auditor asked for the result to be reproducible and to serve as a regression baseline (AUD-014).

## Reproduce

Run from the game directory, with `NODE_PATH` pointing at a directory holding the test dependencies if they are not
installed beside the game:

    node tests/cal/select.js treat 120 11,22,33,44,55,66,77,88,99,111   # both worlds, instrumented: ~50 s a seed
    node tests/cal/select.js null  120 11,22,33,44,55                   # drift null: four worlds a seed, ~25 s each
    node tests/cal/select.js dose  120 11,22,33,44,55
    node tests/cal/select.js dose  300 11,22,33,44,55
    node tests/cal/select.js report                                     # the DEV-005 tables, read from out/
    node tests/cal/select.js baseline                                   # rewrite select-baseline.json
    node tests/cal/select.js check treat 11                             # rerun one seed and compare (~50 s)

`out/` is scratch and untracked (about 4 MB of brains, deterministic from the seeds). The baseline holds the four scored
numbers for every species-seed plus per-seed selection aggregates and the configuration — fixture, snapshot hash, `geo`,
evaluation days, treatment, null and units — so the arithmetic in DEV-005 can be checked without rerunning the worlds.

## What the numbers are

- `brainTrial(brain, nh, carn, day, social, env)` is one trial of 21 episodes; its score is in trial points.
- `aA` is the A-evolved brain on A's 20 unseen days, `aB` the same brain on B's days; `bA` and `bB` are the B-evolved
  brain likewise. `x = aA − bA`, `y = bB − aB`.
- Home advantage = ((aA − aB) + (bB − bA)) / 2 = (x + y) / 2. That is **half the genotype × environment interaction**;
  the interaction is x + y and the genotype main effect is (x − y) / 2. The head-to-head statistic is a count of
  x > 0 and y > 0 (a strict crossover), not a mean.
- The null is drift only: two independent selection trajectories in the *same* environment (same world and selection
  days, a different variant stream taken from the planet's seed field), scored reciprocally against the real pair. It
  estimates how much apparent home advantage drifts produce, which the identical-environment sham cannot: that sham is
  identically zero by arithmetic.
- The treatment is "hunters removed from `p.animals`: no step, no draw, no brain change". It is **not** threat-free:
  `homeEnv` still puts hunter days in the mix at a lower weight, and its threat-speed fallback is 1.0 when no hunter is
  measured. DEV-005 records the two environment keys for every species.

## Reproducibility

The diagnostic is deterministic: the only randomness is the model's own seeded streams (the fixture seed and the planet
seed field) and a seeded LCG in the report's randomisation test. `check` compares home advantage to 0.05 trial points
and acceptance to 1.5 percentage points, and passes clean on build 108. If a later change moves these numbers, `check`
names the species and the size of the move; regenerate the baseline only with a new build number and a DEV entry that
records why.
