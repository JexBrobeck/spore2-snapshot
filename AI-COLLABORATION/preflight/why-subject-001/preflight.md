# Preflight — WHY-SUBJECT-001 (correction round r3)

**Base:** `051d63b` — `integrate-d157`, the merged-main candidate: PHONE-FIT-001 r2 (`4529ec8`, code `940e76f`) plus
RECOVERY-TESTFIX-002 (`31fb9b0`). This round is **stacked** on it at DIR-D156; the two WHY-SUBJECT commits were replayed
onto it from r2 with no conflicts; the isolated candidate (`68e393d`) was cut from `61b09cd`.
**Branch:** `candidate/why-subject-001-r3` (`fcda0c5` and `3768506` replayed onto `051d63b`).
**Head at the check run:** `3768506`; this commit adds the four logs and this text.
**Candidate:** this branch. **Working tree:** `story.js` and this preflight directory only.
**Protected:** `sim.js`, `culture.js`, `saves.js`, `speech.js`, `tests/`, `references/` — unchanged by this delta
(`BASE_SHA=051d63b git diff --name-only 051d63b -- …` is empty, reported by WS-06 in every run; the base is named
explicitly because after the replay `HEAD~1` is the first WHY-SUBJECT commit, not the merged head).

## 1. What changed (the WHY-SUBJECT change, replayed)

1. `candidates()` passes `{type:'climate', what:'rain'}` for "Rain on land" and `what:'plants'` for "Plant cover" (both
   previously `what:'T'`). No line, order, `pick` or key changed.
2. `explainClimate()` understands `what:'rain'`: the observation is the `landRain` series; temperature, sea level and ice
   are offered as causes only when they moved past the same-style thresholds (0.2 °C, 4 m, 0.01).
3. `explainClimate()` understands `what:'plants'`: it reuses the existing `underlying(P, 'plants', …)` explanation.
4. Grammar: `years(n)` prints "1 year" for one year, "N years" otherwise. Display only.

`story.js` still only reads `P.hist` and the live lists. PHONE-FIT's two touch guards (700 ms view watcher, 1,500 ms strip
refresh) are present on this branch — the commit was replayed onto PHONE-FIT, not merged over it.

## 2. Correction round — GPT-6.2's three findings (`GPT-6.2-AUDIT-WHY-SUBJECT-68e393d.md`)

### WS-F01 (P2) — the rainfall answer contradicted itself

`explainClimate()` appended `explainClimateStep()` as an **Immediate cause** whenever the specific branch had produced
none, so a rainfall sheet could say "more CO₂ in the air" and "No clear cause recorded" in the same card, and could cite
the same ice evidence as both the immediate and the underlying cause.

The correction is structural, in `explainClimate()` only:

- `cited` starts with the subject's own measure and grows by each step's evidence. A step's evidence is filtered against it,
  so no measure is cited twice across causal levels (the old ice-only filter is now the general rule).
- A step left with no evidence of its own is not a cause and is dropped.
- The general climate chain may be an **immediate** cause only for the climate measures it explains (T, sea, ice). For
  rain and plant cover it may only be an **underlying** cause behind a cause that measure actually has — so a rainfall
  history with no weather cause says so and stays silent about CO₂.
- `res.none` is deleted whenever `steps` ends non-empty, so the card cannot claim a cause and deny one at once.

| Controlled history | Candidate | Pre-fix `68e393d` |
|---|---|---|
| Rain 1,000→700 mm; T, sea, ice steady; CO₂ 280→380 ppm | No step. "No clear cause recorded …" | **FAIL** — Step "more CO2 in the air" *and* "No clear cause recorded" |
| Rain 1,000→700 mm; ice 0.10→0.20; CO₂ steady | One step (ice). No path cited twice | **FAIL** — ice cited as immediate *and* underlying |
| Plant cover 0.6→0.4, rain 1,000→700 mm | "drier land" citing `landRain` | same (already correct) |

### WS-F02 (P3) — the plant-cover fixture used invalid units

`plants` is a fraction; the old synthetic fixture wrote `60`/`40` and the sheet displayed **6000% → 4000%**. The fixture now
writes `0.6`/`0.4`, and WS-03 asserts the displayed **"60%" → "40%"** and rejects `6000%`/`4000%`, not just the title.
This was a test defect: the production percentage conversion was already correct.

### WS-F03 (P3) — coverage and sheet opening

- **WS-07 (new):** a deterministic matrix over every climate measure — T, sea level, ice cover, rain, plant cover — with a
  controlled two-record history each. Every row must name its own subject in the title **and** open its sheet with the same
  title, and must not carry `steps` and `none` together. Before this round only three measures were exercised.
- **Sheet opening is now asserted, not assumed.** WS-02, WS-03, WS-06 and WS-07 call `Story.show()` and require the
  `.st-why` card to be visible with the expected title; a throw is reported and fails the check. WS-06 used to swallow
  exceptions with `try { … } catch (e) {}`, so a sheet that never opened still earned purity credit; it now requires every
  sheet to open and still leaves the world fingerprint byte-identical.
- **WS-05** no longer compares one hard-coded key sequence: it compares all five captured scenarios (living, ancient,
  wartorn, a fresh world after 30 s at ×16, and the synthetic rain/plant scenario) against `keys-base.json`, captured from
  the **pre-fix build** with `CAPTURE=1`.

## 3. Acceptance checks — matrix

Runner: `tests/serve.js` (Chromium, `hasTouch`, `isMobile`, DPR 2), this directory's `check-why-subject.js`.
Rerun on `3768506`, the WHY-SUBJECT head after it was replayed onto `051d63b` at DIR-D156, with `BASE_SHA=051d63b` so
WS-06's protected-file diff is taken against the merged head; the four logs below are that run, replaced in place.
Exit codes per `tests/runner-gate.js` (0 every check passed, 1 anything failed, 2 infrastructure).

| Viewport | Result | Log |
|---|---|---|
| 360×740 | **9 passed, 0 failed**, exit 0 | `checks-360x740.log` |
| 400×850 (gate size) | **9 passed, 0 failed**, exit 0 | `checks-400x850.log` |
| 430×932 | **9 passed, 0 failed**, exit 0 | `checks-430x932.log` |
| 1400×850 (desktop) | **9 passed, 0 failed**, exit 0 | `checks-desktop-1400x850.log` |

The nine checks are WS-01, WS-02, WS-03, WS-04, WS-05, WS-06, WS-F01a, WS-F01b and WS-07. `page errors: none` in every run.

## 4. Negative control — the new checks fail on the old code

The same harness was run in a detached worktree at the pre-fix candidate `68e393d` (`checks-prefix-430x932.log`):

| Check | Pre-fix `68e393d` |
|---|---|
| WS-F01a | **FAIL** — "more CO2 in the air" beside "No clear cause recorded" |
| WS-F01b | **FAIL** — ice cited as immediate and underlying |
| WS-07 | **FAIL** — the rain row is inconsistent |
| WS-01…WS-06 | pass (subject mapping, grammar, keys, protected files) |

`runner: 6 passed, 3 failed — FAILED`. The three corrections are therefore discriminating, not decorative: they name
exactly the defects the audit confirmed by execution.

The original base control still stands from the isolated round (`checks-base.log`, base `61b09cd`): WS-01, WS-02 and WS-03
fail there, because plant cover and rain both opened the temperature subject. `checks.log` is that round's candidate log.

## 5. Not checked / limitations

- **WebKit was not run this round.** `tests/serve.js` launches Chromium only, and this delta is explanatory text in
  `story.js` — no touch handling, no layout. The phone matrix above is Chromium at four widths; a WebKit pass would add
  nothing this change can affect, and it is stated rather than implied.
- **The strip line still prints the fraction.** "Plant cover falling: 0.6 → 0.4 in 1 year." while the sheet prints
  60% → 40%. That is how `mv()` has always formatted plant cover (no unit passed) and is outside this round's three
  findings; recorded here as an observation for a later round rather than changed silently.
- **The fresh-world scenario** is the simulation's own output after 30 s at ×16 — not a synthetic fixture. At DIR-D156
  the first 1400×850 run saw one extra line there (`ord:Rain on land` beside the baseline's `ord:Plant cover`); the same
  viewport then passed WS-05 twice on re-runs, and the recorded run passed too. The number of steps a fresh world takes in
  30 s depends on the host's frame rate, so a rain record can fall inside or outside that window. Every recorded log is a
  clean 9/9 run; this is a fixture-timing caveat on WS-05's fifth scenario, not a key or order change, and a later round
  should pin that scenario to a fixed step count.
- **`keys-base.json` provenance:** captured from `68e393d` with `CAPTURE=1` on this host. It proves the selection is
  unchanged; it is not an independent oracle.
- No simulation, reference, fixture or protected file is touched. No new climate equations.
