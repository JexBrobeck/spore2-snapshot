# SPEC — WHY-SUBJECT-001: every Why? explains what its line says

**Priority:** small candidate right after PHONE-FIT. **Base:** `main` at the time. **Files:** `story.js` only (presentation/insight; reads history, never writes simulation state). **Protected:** `sim.js`, `culture.js`, `saves.js`, `speech.js`, tests' expectations, references.

**Defect (P2, pre-existing since `5011a3c`):** `story.js` `candidates()` maps "Plant cover rising/falling" and "Rain on land rising/falling" to the temperature subject `{type:'climate', what:'T'}`, so their Why? explains "Global mean temperature". Found in the Director's PHONE-FIT re-check (`PHONE-FIT-DIRECTOR-CHECK-1f322af.md`).

**Required:**
1. "Rain on land" opens a rain explanation: its own yearly series (`landRain`) as "what happened", with temperature, sea and ice as candidate causes only when they actually moved enough (same thresholds style as the existing climate step). Otherwise it says honestly that nothing recorded explains it.
2. "Plant cover" opens the existing `what === 'plants'` explanation (rain, warmth, CO2), which already exists in `explainStep`.
3. Fix the unit-count grammar in these lines: "in 1 years" → "in 1 year" (display only; keys unchanged).
4. No change to which lines are chosen or their order (`pick`, `ORDER`, keys).

**Executable acceptance (PASS/FAIL):**
- WS-01: for every candidate `candidates()` produces on the three fixtures plus a fresh world after 30 s, the subject's title names the same measure as the line (a table of label → expected subject type/what; a mismatch prints FAIL with both).
- WS-02: Rain line → sheet's "What happened" cites the rain series with the same start/end values as the line.
- WS-03: Plant-cover line → plants explanation.
- WS-04: "in 1 year" singular, "in N years" plural.
- WS-05: same seed → identical candidate keys and order before and after the change (no selection change).
- WS-06: protected files byte-identical; world fingerprint unchanged after opening every sheet.
- **Negative control:** WS-01/02/03 FAIL on the base.

Lightweight audit. Preflight required.
