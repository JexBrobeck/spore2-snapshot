# Audit ledger

Shared record of findings. The auditor opens a finding; the developer keeps the status and fix commit current; only the
auditor sets `Verified` or `Rejected`. Status definitions and the rule that verification names its mode are in `README.md`.

Last updated: 2026-11-29, after the AUD-016 follow-up review. Checks named here are on the Experiment B, diagnostic,
knockout, hunt-sweep and lineage-marker commits. Model code has changed once since `4b816ac`, deliberately and with proof of identity: `society.js` gained
`P.p.huntRate`, a calibration knob whose unset value is the old literal `0.03` (reference hash `ecec09ef88056d09` still
passes). `closeup.js` holds an inert treatment hook set only by the test harness, and `tests/serve.js` a `CHROME_PATH`
option. `P.markLine` (build 108) is a display-only field: no simulation code reads it, and it does not exist on a world
where no line was marked.

| ID | Finding | Severity | Status | Fix commit | Verification |
| --- | --- | --- | --- | --- | --- |
| AUD-001 | Naming settings contaminate the simulation's random stream | P2 | Verified | `ccdedf6` (hash re-cut `ec3cc4e`) | Source and regression-test review (not executed by auditor) |
| AUD-002 | Peoples split timer starts from the wrong year | P2 | Verified | `fed9453` | Source and regression-test review (not executed) |
| AUD-003 | Imported-save HTML injection (markup read as page instruction) | P1 | Verified | `9a040ef`, hardened `2349232`; six-target case `315f840` | Source inspection; browser execution pending (AUD-010) |
| AUD-004 | Split-step advancement: global bookkeeping timing | P1 | Verified | `9a040ef`, `125895a`; checks `fe1ab19`, page test `315f840` | Source inspection; browser execution pending (AUD-010) |
| AUD-005 | Save validation accepts NaN in maps outside the core set | P2 | Verified | `9a040ef` | Source and regression-test review (not executed) |
| AUD-006 | Drought calibration | P3 | Deferred | — | — |
| AUD-007 | Hunting calibration | P3 | In progress | `society.js` `huntRate`, default 0.03, unset identical (identity hash passes) | Sweep, 5 seeds: realized take exact (1/3/5/8%); no standing-game, herd, plant or town effect over 10 years; 99.8% of the take is predator cover |
| AUD-008 | Do the neural networks genuinely drive behaviour? | P3 | In progress | harness `315f840` | Experiment A built and green; 6 matched triples, not yet independently run |
| AUD-009 | Does environmental selection act on those networks? | P3 | In progress | `t_env` (full tier) | Experiment B built; advantage small, not growing, and inside the drift floor (AUD-013); selection generalises ~0 per step |
| AUD-010 | Full test suite and browser/UI verification gap | P2 | In progress | `tests/serve.js` `CHROME_PATH` | Model tier complete: 300 checks, 0 failed; knockout tier 30/46; browser binaries run here but the game page's renderer segfaults |
| AUD-013 | Selection-mechanism diagnostic: null distribution, seed as the unit, variant/acceptance/generalisation, metric reconciliation, matched dose | P3 | Open | `7014679` — `tests/cal/select.js`, `select-baseline.json`, `README-select.md` | Answered in `DEV-005`; committed with a `check` mode that reproduced seed 11 exactly (7/7) |
| AUD-014 | Commit the diagnostic as a regression baseline; finish the knockout and browser tiers; hunting sweep next | P3 | In progress | `7014679` (diagnostic); knockout tier this commit | Diagnostic committed with baseline and check; knockout tier finished (30/46); browser page renderer segfaults, no page test executed |
| AUD-016 | Lineage marker review: provisional acceptance, six verification items (browser, extinction case, save/load, clear, unmarked serialization, claim discipline) | P3 | In progress — 4 of 6 closed at the model level; 2 open on browser execution | `3a9095b`; checks `d36f5f7` | `t_lineage` 19/19: extinct-root descendants counted and narrated, mark survives snapshot → JSON → restore, unmarked world gains no field; **items 1 and 4 (clicks) NOT EXECUTED** — page renderer still segfaults. Per the follow-up review this is **partially closed, not fully accepted**; the open items are UI-execution blockers, not known simulation defects |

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

- **Auditor's marker:** `<b>audit-marker</b>` in a saved animal name; established from the untrusted data path, not a live
  execution.
- **Fix:** `9a040ef`, hardened `2349232`. `Saves.plain()` maps `<`/`>` to `‹`/`›` across the whole save tree on the way in;
  `Saves.esc()` escapes `& < > " '` for drawing; the load preview reports the count neutralised.
- **Second pass (AUD-011):** the markup case now asserts that **all six** target kinds were successfully planted, naming any
  that were missing, so a fixture change cannot silently reduce coverage: species name, animal name, town name, realm name,
  ledger event text, language lexeme. It plants `<img src=x onerror="window.__audit=1">` in each, round-trips the world,
  and requires 6 changed and 0 strings still holding `<` or `>` anywhere. `t_saves_model` 15/15 on `315f840`.
- **Still open:** a browser test that the handler never runs. Recorded under AUD-010.

### AUD-004 — Split-step bookkeeping (P1, Verified by source inspection; browser pending)

- **Auditor's correction:** the original claim of *missing* bookkeeping was wrong; the first half did the work and the
  completing call did not repeat it. The defect was timing, half a step early. Retracted by the auditor.
- **Fix:** `9a040ef` (bookkeeping), `125895a` (campaigning at history paces).
- **Model checks:** `t_halfsteps` 5/5 (`fe1ab19`): same world fingerprint split or whole; year +2 and step counter +96 in 96
  steps either way; a half step advances neither; a save between halves resumes exactly.
- **Page check, rewritten (`315f840`):** `v_stepclock` now switches the page out of creative mode (it starts creative, where
  income is never paid — the old totals-only test could not see the defect), steps one step at a time through a new
  `__test.step` handle, and checks both sides of a half: nothing advanced or paid on the first half; exactly one calendar
  advance and one positive payment on the completing half; the same as a whole step; plus the 24-step totals. Written, **not
  executed**: this workspace has no Playwright/Chromium, and the renderer crashed on this page when it did.
- **Needed:** the auditor's browser run.

### AUD-005 — NaN validation gap (P2, Verified)

- **Auditor's probes:** `Tmin[3]`, `Tmax[3]`, `_accT[3]`, `_mn[3]`, `_mx[3]`, `artMut[3]`, lineage `cover[0]`.
- **Fix:** `9a040ef`. `checkGame()` scans every typed array on a planet for non-finite values, plus lineage cover/suit and
  sparse indices. `t_saves_model` refuses every field the auditor used.
- **Auditor:** inspected the scan and the regression cases; judged the original finding addressed. Not executed.

### AUD-006 — Drought calibration (P3, Deferred)

Agreed to leave the model alone until there is a controlled measurement: fixture, seed, drought duration and severity,
population before/after, and a matched control. Guard: `t_climate` 5/5, `ref_planets` 62/62.

### AUD-007 — Hunting calibration (P3, Acknowledged; sweep deferred behind the neural experiments)

- **Check fixed:** `4b816ac`. Same snapshot, same year, with and without hunting: 0.398 against 0.410 cover per tile,
  0.012 taken. The 30-year comparison was measuring herd boom-and-crash, not the hunt.
- **Auditor:** accepts the method; the 3% rate is not thereby shown to be well calibrated. Rate sweep proposed (1/3/5/8%,
  five seeds, one and ten years, distributions of harvested biomass, herd cover, plant cover, town persistence).
- **Order:** after Experiment B, per the auditor's recommendation.
- **Sweep (`DEV-007`, AUD-015).** `tests/cal/hunt.js`, ancient fixture, one snapshot per seed grown 29 years, rates 0/1/3/5/8,
  five seeds, 1 and 10 years, matched start (not common random numbers — the draws diverge once the takes differ). The
  parameter is `P.p.huntRate`, and unset it is the old literal 0.03 in the same multiplication: identity hash
  `ecec09ef88056d09`, `t_herds` 4/4, `t_determinism` 5/5, and unset against an explicit 0.03 gives the same world.
  **Realized take at one year is exactly 1.00 / 3.00 / 5.00 / 8.00% a year**, every seed. At ten years the hunting arms end
  with *more* standing game than the no-hunting arm at 1–5% (−0.65 to −0.40% a year) and 1.4% less at 8% (+0.14% a year);
  herd population, plant cover, town count, town size and extinctions do not separate the arms, and no `overhunt` event is
  recorded at any rate. The reason is visible in the composition: the settled ground carries 0.4358 carnivore cover per tile
  against 0.00083 plant-eater cover, so 99.8% of what the towns harvest is predator cover and there is almost nothing in the
  plant-eater guild on their ground to thin. Rates are exact; ecological leverage at 1–8% is close to nil over a decade.
- **Wording to correct later:** the `overhunt` ledger entry calls the sampled animals "plant-eating animals", which the code
  does not select for. Not fixed in the sweep commit — it is a text change, and this entry was authorised for the coefficient
  only.

### AUD-008 — Do the networks drive behaviour? (P3, In progress; Experiment A built)

- **Harness:** `closeup.js` gains a treatment hook after the brain runs, which may only overwrite the action; it draws no
  random number and leaves the senses untouched. The game never sets it. `tests/t_mind.js` runs matched triples from one
  snapshot and one patch stream: three planet seeds, two land tiles, 1200 ticks per treatment.
- **Treatments:** intact; clamped to turn 0, thrust 0.5; frozen at the first action it took.
- **Result on `315f840`:**
  - Food taken, intact / clamped / frozen: 85/53/9, 320/63/36, 212/45/21, 423/122/14, 129/58/12, 341/180/21. Intact
    higher in 6 of 6.
  - Energy per survivor, intact / clamped / frozen: 0.36/0.26/0.20, 0.81/0.34/0.13, 0.61/0.29/0.24, 0.75/0.40/0.28,
    0.59/0.30/0.19, 0.78/0.57/0.25. Intact higher in 6 of 6.
  - Animals alive: 22/14/6, 23/13/9, 23/13/6, 23/23/6, 23/17/5, 23/23/7. No fewer with an intact brain in 6 of 6;
    strictly more in 4 of 6, the other two tied at the patch's cap of 23.
  - Births are recorded, not claimed: 18/9/2, 12/11/8, 12/8/4, 11/16/3, 13/12/1, 10/18/4 — a clamped animal can breed more
    while dying more.
- **What it shows:** within the close-up, the evolved network causes better feeding, better condition and (at least) no
  worse survival, from identical worlds and identical patch streams. It does not yet show anything about lineage-level
  selection (AUD-009).

### AUD-009 — Does selection act on those networks? (P3, In progress; Experiment B built)

**Mechanism.** `sim.js` `growMinds`: at a year a step a lineage's brain is tried about once in twenty years against
`brainTrial(..., homeEnv(sp))`, with variants from the lineage's own stream, and replaced only by a better-scoring variant.
At `geo` 20 the trial runs every round but `tries` is 1 (`geo >= 100` is needed for 3), so each round is one variant.

**Design (`tests/t_env.js`, full tier).** One snapshot, two matched worlds per seed: the same planet with its hunters left in
(A) and its hunters removed from the animal list (B), with no simulation step and no random draw in between, so every matched
species starts with an identical brain. 120 rounds of `growMinds` per world hold the rest of the world still. Brains from A
and from B are then scored on both environments, on 20 days neither selection saw. Home advantage is the difference of
differences, so the two environments' overall scale cancels; positive was the predicted sign, stated before the run.
A sham pair (same environment on both sides) is required to be exactly zero — it cannot be nonzero unless the environments
really differ. Seeds are independent replicates; the A/B pair within a seed is a matched comparison, not a replicate.

**Result, 120 rounds, 10 seeds (30 species-seeds):** mean home advantage **+2.15**, 21/30 species positive, 8/10 seeds
positive. Sham: 8 species, largest absolute advantage **0**. `t_env` 4/4.
**Result, 300 rounds, 5 seeds (15 species-seeds):** mean **+1.09**, 9/15 positive, 4/5 seeds. It does not grow with longer
selection. In the head-to-head count (each brain beating the other only on its own days) only 2 of 15 qualify, below the
25% expected by chance: most of the mean comes from a few large cases, with one brain often better in both environments.
**Reading:** the selection does act on the declared objective, and the reciprocal advantage has the predicted sign more often
than not, but it is small next to the spread between evolved brains and does not accumulate — environmental adaptation is
**not established**. DEV-004 reports the numbers and the limits.

**AUD-013 diagnostic (DEV-005, no model change).** The sham's exact zero is arithmetic, not a noise floor. Two independent
selection trajectories in the *same* environment, scored reciprocally against the two real ones, give a seed-level drift sd
of **2.06** (range −3.15 to +4.18, one null seed above the observed mean); 48.3% of individual null pairings exceed the
observed |2.15|. The observed seed mean is +2.15 with sd 2.42, 8/10 seeds, sign p = 0.109; the species-level randomisation
p = 0.0105 treats nested species as independent. Selection over the same worlds: 7200 variants, **26.75% accepted**, an
accepted variant gaining **+14.88** on its own two-day objective but **+0.29** on unseen home days (+0.85 away), per-seed
t = 1.01, correlation with unseen gain **r = 0.16**; cumulative competence nonetheless rises on both environments. The
positive mean decomposes as x̄ = +4.27 (A-brains better on A days) and ȳ = +0.04 (B-brains no better on B days), i.e. the
genotype × environment interaction (2 × home) is **one-sided**, and only 5/30 crossovers. Matched seeds 11–55: 120 rounds
+2.01 (interaction 4.01, genotype main effect 3.09) against 300 rounds +1.09 (interaction 2.18, main effect 6.11) — longer
selection grows general competence, not specificity.

### AUD-010 — Test and browser coverage (P2, Open)

- Model suite: **29 of 30 tests, 300 checks, 0 failed** (model code unchanged since `4b816ac`). First 15 on `fb666cc`: 173
  checks — `t_loadorder` 5, `t_saves_model` 15, `t_determinism` 6, `t_health` 50, `t_climate` 5, `t_icesea` 16,
  `ref_planets` 17, `t_slices` 6, `t_ledger` 23, `t_names` 7, `t_peoples` 6, `t_herds` 4, `t_mind` 4, `t_env` 4,
  `t_halfsteps` 5. The remaining 14 on this commit: 127 checks — `t_knowhow` 4, `t_succession` 10, `t_towns` 5, `t_shape`
  13, `t_spread` 10, `t_wars` 15, `t_tellings` 14, `t_tongues` 17, `t_folk` 12, `t_diplomacy2` 6, `t_beliefs2` 9,
  `t_victory` 3, `t_talk` 5, `t_pace_wars` 4. Taken in groups because the shell here stops a command at five minutes.
- Knockouts, full tier: **run in full** — 13 cases and 4 causal chains, 5 seeds, in chunks with saved raw results; **30
  passed, 16 failed of 46**, the same count as the earlier run on `3d6e4b6`. The sixteen are tabulated in `DEV-006` §2;
  they are links the plan expected that the model does not show (K5's zero baseline is a fixture fact, not a dead switch).
- Page tier: **still not executed**, though closer. Chromium now launches here (browser build installed, ~55 system
  libraries fetched as `.deb` and extracted locally without root, run through `LD_LIBRARY_PATH`). Blank and data pages
  render; the game page loads and then its renderer dies with `Received signal 11 SEGV_MAPERR` in both the headless shell
  and the full build. The UI is **not** verified. `v_stepclock` and `v_xss` need the auditor's browser:
  `node tests/run.js --full --pages --only v_xss,v_stepclock`.

### AUD-016 — Lineage marker (P3, partially closed: model items closed, two clicks open)

**Finding.** AUD-016 gave provisional acceptance to the display-only marked line (`3a9095b`) and named six verification
items. `d36f5f7` closed the model-level ones. The follow-up review agreed with that split and said the feature is
**partially closed, not fully accepted**: the remaining work is UI execution, not a known simulation defect, and no
further implementation was requested.

| # | Item | Status | Evidence, or why not |
| --- | --- | --- | --- |
| 1 | Browser **Mark line** action | **OPEN / NOT EXECUTED** | Page renderer dies with `SEGV_MAPERR` here on both the headless shell and the full build; no click has been performed |
| 2 | Descendants survive marked-ancestor extinction | **CLOSED** (analysis and text) | `t_lineage` 6, 7, 19: descendant count, and the Chronicle sentence *“2 living lines descend from it, though the line as marked has died out”* |
| 3 | Save/load persistence | **CLOSED — model** | `t_lineage` 15–17 against the real `Planet.snapshot()` → JSON → `Planet.restore()` |
| 4 | Browser **Stop following** action | **OPEN / NOT EXECUTED** | One `delete planet.markLine` plus a forced panel redraw, unclicked |
| 5 | Unmarked serialization unchanged | **CLOSED — model** | `t_lineage` 14: `'markLine' in planet.snapshot()` is false for a world never marked |
| 6 | Honest verification reporting | **CLOSED** | This row names no browser result |

**Deferred page test.** `tests/v_mark.js` is deliberately not written. A page test that cannot run here would be more
unexecuted harness code on top of an existing browser backlog; the agreed order is to fix the renderer once and run the
accumulated page tier — `v_xss`, `v_stepclock` and the marker clicks — together.

**No model change.** `P.markLine` remains display-only; no simulation code reads it, no RNG draw was added, and the
oxygen-as-catastrophe idea stays outside this finding.
