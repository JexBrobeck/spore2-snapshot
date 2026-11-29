# Audit ledger

Shared record of findings. The auditor opens a finding; the developer keeps the status and fix commit current; only the
auditor sets `Verified` or `Rejected`. Status definitions and the rule that verification names its mode are in `README.md`.

Last updated: 2026-11-29, after the auditor's response to `DEV-001`. Checks named here are on `fe1ab19` (tests) and
`3d6e4b6` (model); no model code has changed since `4b816ac`.

| ID | Finding | Severity | Status | Fix commit | Verification |
| --- | --- | --- | --- | --- | --- |
| AUD-001 | Naming settings contaminate the simulation's random stream | P2 | Verified | `ccdedf6` (hash re-cut `ec3cc4e`) | Source and regression-test review (not executed by auditor) |
| AUD-002 | Peoples split timer starts from the wrong year | P2 | Verified | `fed9453` | Source and regression-test review (not executed) |
| AUD-003 | Imported-save HTML injection (markup read as page instruction) | P1 | Verified | `9a040ef`, hardened `2349232` | Source inspection; browser execution pending (AUD-010) |
| AUD-004 | Split-step advancement: global bookkeeping timing | P1 | Verified | `9a040ef`, `125895a`, checks `fe1ab19` | Source inspection; browser execution pending (AUD-010) |
| AUD-005 | Save validation accepts NaN in maps outside the core set | P2 | Verified | `9a040ef` | Source and regression-test review (not executed) |
| AUD-006 | Drought calibration | P3 | Deferred | — | — |
| AUD-007 | Hunting calibration | P3 | Acknowledged | check fixed `4b816ac`; model unchanged | Open — rate sweep proposed |
| AUD-008 | Do the neural networks genuinely drive behaviour? | P3 | Acknowledged | — | Open — Experiment A accepted |
| AUD-009 | Does environmental selection act on those networks? | P3 | Acknowledged | — | Open — Experiment B accepted |
| AUD-010 | Full test suite and browser/UI verification gap | P2 | Open | — | — |

## Detail

### AUD-001 — Naming stream contamination (P2, Verified)

- **Fix:** `ccdedf6` gives the fallback name its own stream from the world seed and lineage id; `ec3cc4e` re-cut the
  identity reference. Protected as `D-001`.
- **Auditor:** inspected the change and the regression comparison with naming data removed; called it the correct
  architectural fix. Did not execute the suite.
- **Evidence:** `t_names` 7/7, `t_determinism` 6/6, `t_herds` case 1 requires hash `ecec09ef88056d09` with names off.

### AUD-002 — Peoples split timer (P2, Verified)

- **Fix:** `fed9453` — a cut-off group's 50 years starts when its oldest town was cut off.
- **Auditor:** inspected the `Math.max` → `Math.min` change and judged it correct for the cutoff clock; the test scenario
  matches the intended behaviour. Not executed.

### AUD-003 — Imported-save markup (P1, Verified by source inspection; browser pending)

- **Auditor's marker:** `<b>audit-marker</b>` in a saved animal name. Their finding was established from the untrusted
  data path and unsafe interpolation, not a live script execution.
- **Fix:** `9a040ef`, hardened `2349232`. `Saves.plain()` maps `<`/`>` to `‹`/`›` across the whole save tree on the way in;
  `Saves.esc()` escapes `& < > " '` for drawing; the load preview reports the count neutralised rather than refusing a
  player's own save.
- **Checks:** `t_saves_model` case 14 of 14 (new case, `fe1ab19`) plants `<img src=x onerror="window.__audit=1">` in a
  species, an animal, a town, a realm, a lexeme and a ledger event, round-trips the world, and requires 5 changed, 0
  strings still holding `<` or `>`; and the escape helper keeps the text while removing live brackets.
- **Still open:** a browser test that the handler never runs. The page tier cannot run here; recorded under AUD-010.

### AUD-004 — Split-step bookkeeping (P1, Verified by source inspection; browser pending)

- **Auditor's correction:** the original claim of *missing* bookkeeping was wrong. The first half did the calendar and
  income work; the completing call did not repeat it. The defect was timing, half a step early. The claim is retracted in
  their words.
- **Fix:** `9a040ef` (bookkeeping) and `125895a` (campaigning at history paces). One payment and one calendar advance per
  completed step, whichever call completes it.
- **Checks:** `t_halfsteps` 5 of 5 (`fe1ab19`): split and whole steps give the same world fingerprint; the year advances 2
  and the step counter 96 in 96 steps either way; a half step advances neither; a save between halves resumes exactly.
  `t_slices` 6/6, `t_pace_wars` 4/4.
- **Still open:** the page's system clock (`system.t`) and income bank. `tests/v_stepclock.js` asserts both split and
  unsplit; it cannot run here. Recorded under AUD-010.

### AUD-005 — NaN validation gap (P2, Verified)

- **Auditor's probes:** `Tmin[3]`, `Tmax[3]`, `_accT[3]`, `_mn[3]`, `_mx[3]`, `artMut[3]`, lineage `cover[0]`.
- **Fix:** `9a040ef`. `checkGame()` scans every typed array on a planet for non-finite values, plus lineage cover/suit and
  sparse indices. `t_saves_model` refuses every one of the auditor's fields and the lineage cover.
- **Auditor:** inspected the scan and the regression cases; judged the original finding addressed. Not executed.

### AUD-006 — Drought calibration (P3, Deferred)

Agreed to leave the model alone until there is a controlled measurement. A useful report: fixture, seed, drought duration
and severity, population before/after, and a matched control. Current guard: `t_climate` 5/5, `ref_planets` 62/62.

### AUD-007 — Hunting calibration (P3, Acknowledged; sweep proposed)

- **Check fixed:** `4b816ac`. Same snapshot, same year, with and without hunting: 0.398 against 0.410 cover per tile,
  0.012 taken. The 30-year comparison was measuring herd boom-and-crash, not the hunt.
- **Auditor:** accepts the method; notes it establishes a causal effect, not that 3% is well calibrated. Proposes a
  controlled rate sweep over seeds measuring harvested biomass, herd cover, plant cover and town persistence.
- **Status:** the sweep is not built. The developer proposes: matched snapshot, rates 1/3/5/8%, 5 seeds each, one year and
  ten years, reporting distributions rather than a single run.

### AUD-008 / AUD-009 — Networks and selection (P3, Acknowledged; experiments accepted)

- **Experiment A (causality):** matched snapshots, identical environments, three treatments — intact network, frozen
  network, outputs clamped to a defined baseline — with identical sensory inputs and, critically, identical random-stream
  consumption between treatments. Measure food acquired, escapes, energy balance, survival, offspring and reproductive
  success over multiple seeds, reported as distributions.
- **Experiment B (selection):** matched populations under contrasting environments (dry/wet, predators present/absent),
  tracking trait frequencies by generation, survival and reproduction by trait, lineage persistence, and a neutral
  control. The distinction to establish is selection for fitness-relevant traits, not merely that networks mutate.
- **Developer:** accepts both designs. The first build is a treatment switch on the agent's brain-output path that
  consumes the same random draws when frozen or clamped; without that, treatment differences are confounded by the stream.
  No model behaviour changes. The developer will not green the 46 knockout checks to answer these questions.

### AUD-010 — Test and browser coverage (P2, Open)

- Model suite on `4b816ac` (knockouts excluded): 27 of 27 tests, 330 checks, 0 failed. `t_halfsteps` and `t_saves_model`
  gained checks in `fe1ab19` (5/5 and 14/14).
- Knockouts, full tier, `3d6e4b6`: 30 passed, 16 failed. See `DEV-001` for which links are weak and why K5 measures zero.
- Page tier: 26 test files (37 runs at two sizes). Chromium crashes the renderer on this page in the developer's
  workspace, so the UI is **not** verified. Needs the auditor's browser or a harness that survives here.
