# SPEC — WATCH-PURITY-001: a close-up idea waits for Intervene (F-07)

**Authority:** DIR-D112. **Lane B**, after SIM-FIX-001A. **Confirmed defect (GPT-6.2, source):** `closeup.js:1152–1173`, with talk on by default (`:179`), calls `this.P.teach(sp.id, ns, 'tell', 'idea')` when at least 4 living individuals of a lineage are on the tile and ≥ 60 % share an insight. That changes the planet's research project and progress, its curiosity, its log and possibly a custom, and it **consumes planet RNG**, all while merely watching. This breaks build 104 ("Watching alone changes nothing", `closeview.js`).

**Design: Option A (pending intervention).** Ideas still spread among close-up individuals exactly as now and are shown to the player. The **planetary** effect becomes a pending candidate in the close-up (beside `this.cands`), which **Intervene** applies through `teach()`, revalidating the skill when applied (TECH-02). Closing without Intervene discards it. No change to the idea rules themselves.

**Also fixes F-07b:** `tests/fp.js` doesn't fingerprint research progress, skills, curiosity, customs or logs. Extend the purity fingerprint (in the new test only; existing expectations are unchanged).

**Acceptance:** WP-A01…A12 (GPT-6.2, `relayed/GPT-6.2-F-07-CONFIRMED.md` §5), including the negative control: a forced idea wave on the base **must FAIL** the new purity check. Plus a browser extended-watch test that counts real insight-processing events rather than wall-clock time. Standard audit. Predicted reference effect: none (model references never open a close-up).
