# SPEC — WATCH-PURITY-001: a close-up idea waits for Intervene (F-07)

**Authority:** DIR-D112. **Lane B**, after SIM-FIX-001A. **Confirmed defect (GPT-6.2, source):** `closeup.js:1152–1173`, with talk on by default (`:179`), calls `this.P.teach(sp.id, ns, 'tell', 'idea')` when at least 4 living individuals of a lineage are on the tile and ≥ 60 % share an insight. That changes the planet's research project and progress, its curiosity, its log and possibly a custom, and it **consumes planet RNG**, all while merely watching. This breaks build 104 ("Watching alone changes nothing", `closeview.js`).

**Design: Option A (pending intervention).** Ideas still spread among close-up individuals exactly as now and are shown to the player. The **planetary** effect becomes a pending candidate in the close-up (beside `this.cands`), which **Intervene** applies through `teach()`, revalidating the skill when applied (TECH-02). Closing without Intervene discards it. No change to the idea rules themselves.

**Also fixes F-07b:** `tests/fp.js` doesn't fingerprint research progress, skills, curiosity, customs or logs. Extend the purity fingerprint (in the new test only; existing expectations are unchanged).

**Acceptance:** WP-A01…A12 (GPT-6.2, `relayed/GPT-6.2-F-07-CONFIRMED.md` §5), including the negative control: a forced idea wave on the base **must FAIL** the new purity check. Plus a browser extended-watch test that counts real insight-processing events rather than wall-clock time. Standard audit. Predicted reference effect: none (model references never open a close-up).

## Amendment A (DIR-D124): F-08 and F-08a join this candidate
- **F-08:** `cells.js` `wildSeed()` → `found(kd, true)` → `design*At` founds planetary lineages while the Cells view is merely open. Fix: no planetary founding from a passive Cells view; keep the behaviour local, or route it through an explicit act.
- **F-08a:** `cells.js:205` seeds the stage with `planet.rand()` when no seed is supplied (the production path). Fix: derive the stage seed from the planet seed plus a view counter that is **not** planet RNG.
- **Checks** (from the CELL-STAGE review §1.3): open Cells while paused, then close immediately → full authoritative state and planet RNG identical (FAIL on base). Repeated open/close → identical. Two minutes watching → no mutation. A forced eligible wild founding on a fixture lacking that kingdom must succeed on base through the real API and must not happen on the candidate. Leave and resume → identical matched-step continuation. Add the Cells view to the watch-purity browser test.
