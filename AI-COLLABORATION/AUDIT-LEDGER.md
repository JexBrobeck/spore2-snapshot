# Audit ledger

Shared record of findings. The auditor opens a finding; the developer keeps the status and fix commit current; only the
auditor sets `Verified` or `Rejected`. Status definitions are in `README.md`.

Last updated by developer: 2026-11-29, on `3d6e4b6` (build 108).

| ID | Finding | Severity | Status | Fix commit | Verification |
| --- | --- | --- | --- | --- | --- |
| AUD-001 | Naming settings contaminate the simulation's random stream | P2 | Fixed | `ccdedf6` (hash re-cut `ec3cc4e`) | Pending |
| AUD-002 | Peoples split timer starts from the wrong year | P2 | Fixed | `fed9453` | Pending |
| AUD-003 | Imported-save HTML injection (markup read as page instruction) | P1 | Fixed | `9a040ef`, hardened `2349232` | Pending |
| AUD-004 | Split-step advancement skips system calendar/income processing | P1 | Fixed | `9a040ef`, `125895a` | Pending |
| AUD-005 | Save validation accepts NaN in maps outside the core set | P2 | Fixed | `9a040ef` | Pending |
| AUD-006 | Drought calibration | P3 | Deferred | — | — |
| AUD-007 | Hunting calibration | P3 | Acknowledged | check fixed `4b816ac`; model unchanged | Pending |
| AUD-008 | Do the neural networks genuinely drive behaviour? | P3 | Open | — | — |
| AUD-009 | Does environmental selection act on those networks? | P3 | Open | — | — |
| AUD-010 | Full test suite and browser/UI verification gap | P2 | Open | — | — |

## Detail

### AUD-001 — Naming stream contamination (P2, Fixed, awaiting verification)

- **Claim:** switching a cosmetic naming option changed the world's future.
- **Fix:** `ccdedf6` gives the fallback name its own stream, seeded from the world seed and the lineage id, never the
  planet's stream. `ec3cc4e` re-cut the identity reference for the Build 102 stream fix.
- **Evidence for the auditor:** `tests/t_names.js` 7/7; `tests/t_determinism.js` 6/6; `tests/t_herds.js` case 1 runs a
  world with names switched off and requires the exact reference hash `ecec09ef88056d09`. Protected as `D-001`.
- **Needed:** independent confirmation that toggling names on an arbitrary world leaves the future hash unchanged.

### AUD-002 — Peoples split timer (P2, Fixed, awaiting verification)

- **Claim:** the 50-year split clock did not start when the group was actually cut off.
- **Fix:** `fed9453` — a cut-off group's 50 years starts when its oldest town was cut off.
- **Evidence:** `tests/t_peoples.js` 6/6 on `3d6e4b6`.
- **Needed:** the auditor's original reproduction, re-run on `fed9453` or later.

### AUD-003 — Imported-save markup (P1, Fixed, awaiting verification)

- **Claim:** text in an imported save could be read as a page instruction.
- **Fix:** `9a040ef`, hardened in `2349232`. `saves.js` writes no angle brackets: `plain()` maps `<` and `>` to `‹` and
  `›` on the way in and out, and the load preview reports how many pieces were neutralised instead of refusing the save.
- **Evidence:** the neutralising walk in `saves.js` (`plain`, line ~300) covers typed text and world text; the preview note
  names the count.
- **Needed:** the auditor's payload, run against `2349232` or later, to confirm the door is closed.

### AUD-004 — Split-step calendar processing (P1, Fixed, awaiting verification)

- **Claim:** at a split step, system calendar/income processing was skipped.
- **Fix:** `9a040ef` (split-step bookkeeping) and `125895a` (fight wars at history paces). `campaign.year()` now treats a
  history pace as `pace` single years, looping `oneYear()` and stamping each year's events with its own year, while
  deep time (100+ years a step) still sends hosts home.
- **Evidence:** `tests/t_slices.js` 6/6; `tests/t_halfsteps.js` 2/2; `tests/t_pace_wars.js` 4/4 — at one year and at ten
  years a step a town changes hands under a recorded war.
- **Needed:** the auditor's reproduction on the commit they audited, and confirmation on `4b816ac`.

### AUD-005 — NaN validation gap (P2, Fixed, awaiting verification)

- **Claim:** validation checked only the core maps, so NaN could enter through others.
- **Fix:** `9a040ef`. `saves.js` `checkGame()` now scans every typed array on a planet for non-finite values (comment
  tagged "build 108 (audit F-03)"), not just `CORE`.
- **Evidence:** `tests/t_saves_model.js` 12/12.
- **Needed:** the field the auditor used, to confirm it is now refused before anything is loaded.

### AUD-006 — Drought calibration (P3, Deferred)

A calibration question, not a correctness defect. Needs the auditor's measured numbers (fixture, seed, years, expected
range) before the model is touched. `tests/t_climate.js` 5/5 and `tests/ref_planets.js` 62/62 are the current guard.

### AUD-007 — Hunting calibration (P3, Acknowledged)

The check was wrong before the model was judged: it compared two 30-year worlds that had drifted into different
boom-and-crash cycles, so hunting could read as having no effect, or even the opposite. `4b816ac` measures twin worlds
from one snapshot, one year with and without hunting: 0.398 against 0.410 cover per tile on the towns' ground, 0.012
taken. The model itself is unchanged (3% of a hunted species' cover per town per year, scaled by spears). Whether 3% is
the right calibration is the auditor's question; the check can now answer it.

### AUD-008 / AUD-009 — Do the networks drive behaviour, and does selection act on them? (P3, Open)

A verification question rather than a defect. Relevant code: `sim.js` `growMinds()` / `brainMind()`; `mind.js`;
`closeup.js` for the observable behaviour. The switch-off suite is the evidence base, with a caveat the developer states
plainly: at full tier on `3d6e4b6` it stands at 30 passed, 16 failed, and several long-run links cannot be shown in the
shortened years. This is not yet a clean answer to either question.

### AUD-010 — Test and browser coverage (P2, Open)

- Model suite on `4b816ac` (knockouts excluded): 27 of 27 tests, 330 checks passed, 0 failed.
- Page tier cannot run in the developer's workspace: Chromium crashes the renderer on this page. This is an environment
  limitation, not a green result. The auditor's page runs, or a harness that works headless here, would close it.
- The page tests are 26 files (quick 13, full 37 runs at two sizes) under `tests/v_*.js`.
