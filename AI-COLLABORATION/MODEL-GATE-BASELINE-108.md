# Model gate — full-tier baseline at build 108

Run at commit `38da612`, 2026-11-30. Machine-readable record: `tests/results/baseline-108-38da612.json`.

Scope: every suite in the full list, run with `--full`, one Node process per group so the durations are not contended and
no suite shares a process with another. Nothing was changed to make a result green.

## Result

| | Count |
| --- | --- |
| Suites in the full list | 33 |
| Suites run | 30 |
| Passed / failed checks | **369 passed, 3 failed** |
| Suites that could not complete inside the environment limit | 3 (`ref_planets`, `knockouts`, `t_slices`) |
| Page gate | **not run** |

## Every suite

| Suite | Result | Passed | Failed | Time |
| --- | --- | --- | --- | --- |
| t_icesea | ok | 16 | 0 | 73.5 s |
| t_env | ok | 4 | 0 | 161.7 s |
| t_peoples | ok | 6 | 0 | 138.2 s |
| **t_herds** | **FAIL** | 3 | 1 | 119.1 s |
| **t_knowhow** | **FAIL** | 3 | 1 | 50.7 s |
| t_succession | ok | 10 | 0 | 88.8 s |
| **t_towns** | **FAIL** | 4 | 1 | 20.3 s |
| t_shape | ok | 13 | 0 | 58.0 s |
| t_spread | ok | 10 | 0 | 18.6 s |
| t_wars | ok | 15 | 0 | 88.2 s |
| t_tellings | ok | 14 | 0 | 84.2 s |
| t_tongues | ok | 17 | 0 | 91.6 s |
| t_folk | ok | 12 | 0 | 0.5 s |
| t_diplomacy2 | ok | 6 | 0 | 85.9 s |
| t_names | ok | 7 | 0 | 4.5 s |
| t_beliefs2 | ok | 9 | 0 | 81.7 s |
| t_halfsteps | ok | 5 | 0 | 3.2 s |
| t_victory | ok | 3 | 0 | 86.1 s |
| t_talk | ok | 5 | 0 | 2.2 s |
| t_pace_wars | ok | 4 | 0 | 44.5 s |
| t_mind | ok | 4 | 0 | 5.6 s |
| t_loadorder | ok | 5 | 0 | 0.4 s |
| t_saves_model | ok | 15 | 0 | 1.3 s |
| t_determinism | ok | 6 | 0 | 96.1 s |
| t_health | ok | 50 | 0 | 27.4 s |
| t_climate | ok | 5 | 0 | 8.0 s |
| t_lineage | ok | 19 | 0 | 0.2 s |
| t_lineage_fate | ok | 33 | 0 | 2.1 s |
| t_tomb | ok | 43 | 0 | 24.5 s |
| t_ledger | ok | 23 | 0 | 161.3 s |
| ref_planets | **not run** | — | — | exceeded 290 s |
| knockouts | **not run** | — | — | exceeded 285 s |
| t_slices | **not run** | — | — | exceeded 285 s |

Three suites that ran under the quick tier earlier (at `da31045`, same simulation code) passed there: `ref_planets` 17
checks in 77 s, `knockouts` 4 in 15 s, `t_slices` 2 in 15 s. Those are quick-tier results and are **not** recorded as
full-tier passes.

## The three failures are one failure

All three fail the same check with the same numbers:

- `t_herds` — "New herds and hunting switched off: exactly the reference world"
- `t_knowhow` — "Every leap switch off: exactly the reference world"
- `t_towns` — "Every leap switch off: exactly the reference world"

Expected `ecec09ef88056d09`, measured **`1738def7c7ddf5d5`**.

**Cause, demonstrated rather than assumed.** `tests/cal/fate_hash_cause.js` grows the mature fixture
10 years with every leap switch off, then hashes the same state twice — once as it is, once with `planet.deadLines`
deleted (exact command and output under [Reproducer, kept with the evidence](#reproducer-kept-with-the-evidence)):

| State hashed | Hash |
| --- | --- |
| with the archive | `1738def7c7ddf5d5` |
| without the archive | `ecec09ef88056d09` (the stored reference) |
| stored reference | `ecec09ef88056d09` |

`Planet.snapshot()` copies every non-function own property, so the death archive entered the reference world's identity the
moment it was implemented (`cc8d275`). The three constants were cut before that and never re-cut, because these suites were
not run again between then and now. **This is not a simulation change**: removing the archive field reproduces the recorded
reference bit for bit.

**No expectation was edited.** Whether to re-cut the three constants — the comments in those files already record earlier
re-cuts with dates and reasons — or to exclude the archive from that particular reference hash is the director's decision.

## Reproducer, kept with the evidence

The audit of `b11e7f9` noted that this experiment was untracked at the time: the result was in the record, the script that
produced it was not. It is now committed with `tests/cal/README-fate-hash.md`, on the same footing as `select.js`, and it
exits non-zero if the cause does not hold instead of only printing a boolean.

Command, from the game directory, at `b11e7f9` (2026-11-30, repeated at `b63eb2e` with `NODE_PATH` unset):

```
cd <game directory>
node tests/cal/fate_hash_cause.js
```

Nothing outside the checkout is required — no `NODE_PATH`, no installed packages — so the command is the whole
environment apart from the interpreter: **Node v24.22.1** in this one. The repeat at `b63eb2e` printed the same output
and exited 0.

Output:

```
archive present: true {
  chain: 2,
  shape: 2,
  deathsTotal: 2,
  dropped: 0,
  tombDropped: 0,
  tombLen: 0
}
with archive   : 1738def7c7ddf5d5
without archive: ecec09ef88056d09
reference      : ecec09ef88056d09
archive alone explains it: true
CAUSE CONFIRMED: the death archive is the only difference between the measured and stored reference worlds.
```

Exit code 0. The script puts the `deadLines` field back before the process ends; it does **not** restore the world itself,
which has already been grown the ten years above. That is enough for the comparison — nothing downstream in the process
sees a planet without an archive — but this is not a claim that the fixture is untouched. The run is present-day evidence
at `b11e7f9`, not a reconstruction of the build at which the constants were cut.

The machine record `tests/results/baseline-108-38da612.json` still describes the script as untracked, which was true of
that run; that dated record is not rewritten, and this document is where the later state is stated.

## Environment limits, stated plainly

- Every command here has a hard five-minute limit. `ref_planets` in full tier did not finish in either attempt (290 s and
  285 s, no suite output at all); `knockouts` and `t_slices` likewise consumed the whole budget when run first in a group.
  They are recorded as **not run**, not as passed and not as failed.
- Background execution does not survive the command that starts it in this environment, so a longer run cannot be parked
  and polled.
- Earlier, the suites that ran in groups under `--only` without `--full` were quick-tier runs; this baseline is the first
  one that is full tier end to end, and `t_health` (50 checks) and `t_determinism` (6) show the difference.

## What remains outstanding

1. The three reference-hash constants: a decision, then a re-run of `t_herds`, `t_knowhow`, `t_towns`. The audit of
   `b11e7f9` recommends the re-cut and asks that it stay a director-approved change; **no re-cut has been made**, and the
   three suites still fail as recorded above.
2. Full-tier runs of `ref_planets`, `knockouts`, `t_slices` on a host without the five-minute cap.
3. The page gate — still not run; the UI-002 screenshots at `f2311ae` are rendering evidence, not a gate.
4. `t_ledger` 161 s here against 57 s in the build-60 record; now measured twice in this environment (110 s and 161 s at
   different commits), so it is drifting or the machine is variable. Still a measurement question, not a defect claim.
