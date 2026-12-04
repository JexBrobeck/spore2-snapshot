# Preflight — WHY-SUBJECT-001

**Base:** `61b09cd` (the commit this branch was cut from). **Branch:** `why-subject-001`.
**File changed:** `story.js` only. `sim.js`, `culture.js`, `saves.js`, `speech.js`, `tests/` and `references/` are byte-identical.

## What changed

1. `candidates()` now passes `{type:'climate', what:'rain'}` for "Rain on land" and `what:'plants'` for "Plant cover" (both previously `what:'T'`). No line, order, `pick` or key changed.
2. `explainClimate()` understands `what:'rain'`: observation is the `landRain` series; temperature, sea level and ice are offered as immediate causes only when they moved past the same-style thresholds (0.2 °C, 4 m, 0.01). If none moved it sets the honest "nothing recorded" note instead of inventing a cause.
3. `explainClimate()` understands `what:'plants'`: it reuses the existing `underlying(P, 'plants', …)` explanation (rain, warmth, CO2) as the immediate cause.
4. Grammar: a `years(n)` helper is used by every candidate line; `n === 1` prints "1 year", everything else "N years". Display only.

No simulation state is read differently or written; story.js still reads `P.hist` and the live lists.

## Acceptance checks — `check-why-subject.js`

Run (Chromium, 430×932, touch, DPR 2):

```
NODE_PATH=/tmp/pw/node_modules CHROME_PATH=<chromium> W=430 H=932 bun tests/serve.js AI-COLLABORATION/preflight/why-subject-001/check-why-subject.js
```

The script loads `living`, `ancient`, `wartorn`, runs a fresh world for 30 s at ×16, and builds a one-year rain/plant scenario on the loaded history (1000→700 mm, 60→40 cover) so both lines exist deterministically.

| Check | Candidate | Base `61b09cd` |
|---|---|---|
| WS-01 every climate line names its own measure | **PASS** (3 climate lines, 0 mismatches) | **FAIL** — Plant cover and Rain on land both `{type:'climate', what:'T'}` |
| WS-02 rain line's What happened cites `landRain` with the line's 1,000→700 | **PASS** — "Rain on land: 1,000 mm in year 39 → 700 mm in year 40 (-30%)" | **FAIL** — "Global mean temperature: steady" |
| WS-03 plant-cover line opens the plants explanation | **PASS** — "Plant cover on land: falling", step "drier land" | **FAIL** — "Global mean temperature: steady" |
| WS-04 singular/plural years | **PASS** | **FAIL** — "in 1 years" |
| WS-05 identical candidate keys and order for the same scenario | **PASS** — `["ord:Plant cover","ord:Rain on land"]` | **PASS** — same keys on base |
| WS-06 protected files and world fingerprint | **PASS** — `git diff` empty for protected paths; save hash unchanged after opening six sheets | **PASS** |

Logs: `checks.log` (candidate, 6 passed / 0 failed), `checks-base.log` (base, 2 passed / 4 failed). The required negative control holds: **WS-01, WS-02 and WS-03 fail on base**.

## Notes / limitations

- The rain/plant lines were exercised with a synthetic one-year history because no fixture currently emits those lines on its own; the subject mapping is the actual production path (`Story.candidates` → `Story.explain`), and the negative control fails on the base exactly there.
- `underlying('plants')` already existed; WS-03 confirms it is reached, not a new explanation.
- No change to `pick`, `ORDER`, keys, line text (apart from the year grammar) or chosen lines.
