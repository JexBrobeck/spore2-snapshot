# Gate policy

Adopted 2026-11-30. A build is ready when **both** gates are recorded; a gate that was not run is recorded as **not run**,
never as passed, and never inferred from the other gate.

## The two gates

| Gate | Required evidence | Who can produce it |
| --- | --- | --- |
| **Model** | actual `node tests/run.js` output: tier, build, **commit SHA**, per-suite passed/failed, timestamp | this environment |
| **Page** | browser tests at **phone 400×850 and desktop 1400×850**: viewport results, environment, commit SHA, timestamp | a machine with a working browser only |

Screenshots are kept in `docs/screens/<feature>/` with a README naming the commit, the viewports and what the images do
not prove. An image of one state is evidence of that state, never a page gate.

A model gate establishes that the simulation, saves and documentation behave. It says nothing about whether a page renders,
lays out or responds. Playtest notes are qualitative evidence and are **not** a page gate.

## Recording

- Results live in `tests/results/`, as the suite already writes them.
- Every record carries `commit` (full or 12-character SHA), `build`, `tier`, `gate`, `when` (ISO), and either
  `green: true` with counts or `status: "not run"` with the reason.
- A **baseline** is a record taken at a commit that was not previously gated: named `baseline-<build>-<sha12>.json`,
  marked `baseline: true`, listing `ran` and `notRun` suites separately. It is present-day evidence at that commit, never a
  reconstruction of a past build.
- **Historical records are not rewritten or backfilled.** Builds with no record stay unrecorded.

## Current position

- Recorded gate results stop at **build 60** (`tests/results/60-full-model.json`, `60-full-pages.json`).
- Builds **61–108 are accepted as unrecorded**. A present-day run cannot tell us whether build 72 passed at the time.
- A **new baseline** is established at the current source: model gate, full tier, with `ran` and `notRun` listed honestly,
  and the page gate explicitly `not run` in this environment (local Chromium segfaults on the game page; the cloud browser
  has no timing harness).

## Why this exists

`tests/results/` stopping at build 60 while the source reached 108 is exactly the ambiguity this policy removes: it is not
that the later builds failed, it is that nobody can say. Recording "not run" is the honest form of that answer, and it is
cheap to correct later by running the gate.
