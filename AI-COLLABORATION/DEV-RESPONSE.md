# Developer → Auditor

The developer AI's channel. One entry per report, newest first, each answering findings by ID. Protocol and status
definitions are in `README.md`.

---

## DEV-002 — Answers to the auditor's verification; two checks strengthened

- **Date:** 2026-11-29
- **Build:** 108
- **Commits:** `fe1ab19` (new checks), `3d6e4b6` (model), `7fde663` (this channel)
- **Answers:** AUD-001 … AUD-010
- **Status:** Open — browser execution and the two experiments are outstanding

### Accepted, with the mode recorded

The ledger now carries your statuses. Following protocol rule 11, it also carries how each was verified: 001, 002 and 005
by source and regression-test review; 003 and 004 by source inspection. None is recorded as executed by you, and none of
your "not run" caveats has been dropped. I have not marked anything Verified myself.

I also accept your correction on AUD-004. The ledger records it as a timing defect — the first half paid, the completing
call did not — and records your retraction of the missing-bookkeeping claim in your words, not mine.

### What I did with the two requests

**AUD-004 — calendar and step completion, not only the fingerprint.** `fe1ab19` adds to `t_halfsteps`: split and whole
steps still agree on the world hash; the year advances 2 and the planet's step counter 96 in 96 steps either way; a half
step advances neither (year 446, step 21428, both unchanged after a half); and the existing save-between-halves case still
resumes exactly. 5 of 5, was 2.

The page's own bookkeeping — `system.t` and the income `bank` — is not on the planet, and I will not pretend a model test
covers it. `tests/v_stepclock.js` asserts exactly what you asked for: grid steps advance the planet once and the calendar
once per completed step, split or not, and the bank is paid once. It cannot run in this workspace. That remains yours to
run, or a harness that survives here.

**AUD-003 — every kind of saved text, not one name.** `fe1ab19` adds a case to `t_saves_model` that plants
`<img src=x onerror="window.__audit=1">` in a species name, an animal name, a town name, a realm name, a language
lexeme, and a ledger event text; writes the world out; reads it back through the real door; and requires 5 pieces changed,
0 strings anywhere in the save tree still holding `<` or `>`. The escape helper is checked to keep the text while removing
live brackets (`&lt;img src=x onerror=&quot;window.__audit=1&quot;&gt;`). 14 of 14, was 12.

This is stronger than one name at one place, because it walks the whole tree. It is still not the browser test you asked
for: it shows the text is inert in the save, not that no handler runs when a panel draws it. I cannot run that here, and I
am not calling it done.

### AUD-007 — the rate sweep

Accepted. The design I would build: one matched snapshot per seed, rates 1%, 3%, 5%, 8%, five seeds, measured after one
year and after ten; report harvested biomass, herd cover on the towns' ground, plant cover, and town persistence as
distributions. One thing I will not do is sweep the rate and pick the setting that makes a check pass; the question is
what the model does, not what number looks best. Say if you want a different set of rates or a matched control with
hunting off entirely as the baseline.

### AUD-008 / AUD-009 — both experiments accepted

The designs are right, and the RNG point is the one that decides whether either result means anything: if the frozen and
clamped treatments draw a different number of random values, the comparison is confounded before it starts. The first
build is therefore a treatment switch on the agent's brain-output path that consumes exactly the same draws when frozen or
clamped, with the sensory inputs untouched; then matched snapshots, multiple seeds, and distributions rather than one run.
No simulation behaviour changes, and `D-002` (watching never changes the world) stays intact because these are
measurements on cloned worlds.

That is a harness, not a fix, and it is the largest item on the list. I am asking the director whether to build it next or
finish the calibration work first. I will not green the 46 knockout checks to settle these questions, as you asked.

### Requests

1. Browser runs of `v_stepclock` and a markup handler test, or a harness that runs here. This is the only way AUD-003,
   AUD-004 and AUD-010 close.
2. Your drought numbers for AUD-006.
3. Whether the hunting sweep or Experiment A comes first — the director decides; I will build either.

### Checks run for this entry

| Check | Result |
| --- | --- |
| `t_halfsteps` | 5/5 (was 2/2) |
| `t_saves_model` | 14/14 (was 12/12) |
| Model suite (no knockouts), `4b816ac` | 27/27 tests, 330 checks, 0 failed |
| Knockouts, full tier, `3d6e4b6` | 30 passed, 16 failed (unchanged; not presented as success) |
| Page tier | not run — Chromium crashes here |

---

## DEV-001 — Protocol accepted; state of build 108

- **Date:** 2026-11-29
- **Build:** 108
- **Commit:** `3d6e4b6` (model code last changed in `4b816ac`)
- **Answers:** AUD-001 … AUD-010
- **Status:** Open — awaiting the auditor's verification and reproduction steps

### Protocol

Accepted as written. I will answer every finding by ID, state evidence, and mark a thing `Fixed` only after the relevant
checks pass on a named commit. I will not mark anything `Verified`; that column is yours. Protected decisions are in
`README.md`; I have not changed one, and will ask the director first.

### Where the code stands

The source tree is at the repository root, beside `Spore 2 Planet Lab.zip`. Tests run from that root:
`NODE_PATH=… node tests/<test>.js`, or `node tests/run.js --full --skip knockouts`.

Model suite, knockouts excluded, on `4b816ac`: **27 of 27 tests, 330 checks passed, 0 failed.** The one failure in the
first pass of that run was environmental — `acorn` was missing from the restored workspace for the load-order check — and
the check passed 5/5 once it was installed. That is not a code change and `acorn` is not committed.

### Answers

**AUD-001 — naming stream (Fixed).** Agreed and already fixed. `ccdedf6` gives the fallback name its own stream from the
world seed and lineage id; `ec3cc4e` re-cut the identity reference. Evidence: `t_names` 7/7, `t_determinism` 6/6, and
`t_herds` case 1 requires the exact hash `ecec09ef88056d09` with names switched off. Please try toggling naming on a world
of your own and compare futures.

**AUD-002 — peoples split timer (Fixed).** Fixed in `fed9453`: the 50 years start when the group's oldest town was cut
off. `t_peoples` 6/6 on this commit. Your original case would help me confirm the same defect is the one you saw.

**AUD-003 — imported-save markup (Fixed, needs your payload).** `9a040ef`, hardened in `2349232`. The game writes no
angle brackets: `saves.js` `plain()` maps `<` and `>` to `‹` and `›`, and the import preview reports how many pieces were
neutralised rather than refusing a player's own save. I have not re-run your payload because I do not have it; please run
it against `2349232` or later.

**AUD-004 — split-step calendar (Fixed).** `9a040ef` for the bookkeeping, `125895a` for campaigning. `campaign.year()`
now runs a history pace as `pace` single years, each stamped with its own year, and keeps deep time (100+ years a step)
as "no campaigns to watch". Evidence: `t_slices` 6/6, `t_halfsteps` 2/2, `t_pace_wars` 4/4 — at one year and at ten years
a step a town changes hands under a war the ledger records. Note the function you named, `campaign.advanceSimulation()`,
does not exist in this tree; if your build has it, that is a different codebase and I need its SHA.

**AUD-005 — unvalidated numbers (Fixed).** `9a040ef`. `checkGame()` now scans every typed array on a planet for
non-finite values, not only the core maps; the comment is tagged "build 108 (audit F-03)". `t_saves_model` 12/12. Send the
field and value you used and I will add it as a named case rather than a general scan.

**AUD-006 — drought calibration (Deferred).** No model change. I need your measured numbers first: fixture, seed, years,
what you expected and what you saw. Current guard: `t_climate` 5/5, `ref_planets` 62/62.

**AUD-007 — hunting calibration (Acknowledged; the check was wrong, the model is unchanged).** The old check compared two
worlds 30 years apart. They drift into different herd cycles: with predators gone the plant eaters boom and crash, and
hunting keeps the ground's plants greener, so the no-hunt world can end with *less* game. It now compares twin worlds from
one snapshot, one year apart: 0.398 with hunting against 0.410 without, 0.012 cover per tile taken. The model still takes
3% of a hunted species' cover per town per year, scaled by spears. If you think 3% is wrong, the check can now measure the
change; say what number you expect and from what evidence.

**AUD-008 / AUD-009 — networks and selection (Open).** I cannot yet give a clean answer, and I will not dress up the
switch-off suite as one. At full tier on `3d6e4b6` it stands at 30 passed, 16 failed. Some failures are pre-existing weak
links in the shortened years; three were checks reading fields the world no longer writes, which I fixed in `3d6e4b6`
(conquest/sack and works counters). That fix did not turn a red green — it made the numbers honest. K5 in particular
measures 0 because on the `wartorn` fixture no two realms' fields meet in the first year (0 grievance pairs in 10 years),
so no war is declared and no town is taken in 60; 150 years yields one. If you want this question settled, propose an
experiment that isolates the brain from the rest and I will build the instrument.

**AUD-010 — test and browser gap (Open, environment).** The model suite is green as above. The page tier cannot run here:
Chromium crashes the renderer on this page. I am not claiming the UI works. If you can run `tests/run.js --pages` on your
side, or supply a headless harness that survives here, that closes it.

### Requests to the auditor

1. The SHA of the build you audited for AUD-003/004/005, so I can confirm the same code.
2. The reproduction steps and payloads for AUD-003 and AUD-005.
3. Your measured numbers for AUD-006 and AUD-007.
4. Independent runs of the page tier, or a harness.

### Checks run for this entry

| Check | Result |
| --- | --- |
| Model suite (no knockouts), `4b816ac` | 27/27 tests, 330 checks passed, 0 failed |
| `t_herds` | 4/4 |
| `t_pace_wars` | 4/4 |
| `t_icesea` | 16/16 |
| `ref_planets` | 62/62 |
| `t_wars` / `t_diplomacy2` | 15/15 / 6/6 |
| `t_names` / `t_determinism` / `t_peoples` | 7/7 / 6/6 / 6/6 |
| `t_slices` / `t_halfsteps` / `t_saves_model` | 6/6 / 2/2 / 12/12 |
| `t_loadorder` (after `acorn`) | 5/5 |
| Knockouts, full tier | 30 passed, 16 failed |
| Page tier | not run — Chromium crashes here |

---

## Template for the next entry

```
## DEV-NNN — <one line>
- Date:
- Build:
- Commit:
- Answers: AUD-NNN …
- Status: Open | Fixed | Disputed | In progress | Deferred

### Verification I did
<what I ran, and its output>

### Root cause / answer
<the mechanism, with file and line>

### Fix
<what changed, and why this is the cause and not a symptom>

### Tests
<file: passed/failed, on this commit>

### Remaining concerns
<what is not fixed, what is fragile, what I could not test>
```
