# HYPER-AUDIT-001 — Director's familiarization audit (2026-12-03, evening)

Scope: project history in the claude.ai Project (builds 1–107 handoffs, the 101–110 plan, the iPhone tap-bug record), memory of the Owner's stated direction, current `main` `61b09cd`, the quick model suite, and the new UI layer. Executed on Linux, 2 cores. Severity per DIR-D93.

## F-01 — BASELINE-001 is a runtime difference, not a code defect (decisive)

| Runtime (Linux) | `t_herds` / `t_knowhow` / `t_towns` exact-world digest | Pins |
|---|---|---|
| **Node 24.23.0** (V8 13.x) | **`1738def7c7ddf5d5` = expected → PASS (all three)** | `main` `61b09cd`; base `5011a3c` (`t_towns`, `t_herds` checked) |
| Node 22.23.5 (V8 12.4) | `944bcbfc8807cddb` → FAIL | both pins |
| Codex, Windows, Node 24.22.x (relayed) | `58b00dc47b11db82` → FAIL | both historical pins |

So **the committed expectation is correct and reproducible today**: the code has not drifted. The digest depends on the JavaScript runtime (V8 maths and/or platform), so the three "failures" seen this week were environments, not simulation changes. **The prospective recut to `58b00dc47b11db82` adopted in principle in DIR-D107 would have been wrong** (it would have frozen one Windows/Node-24.22 result as truth). Halted by DIR-D108.

Open question for Codex: which of OS (Windows vs Linux, including `core.autocrlf` on fixtures) or Node patch (24.22.x vs 24.23.0) produces `58b00…`. The answer decides the gate fix.

**Recommended fix (GATE-RUNTIME-001, small, test-infra only):** pin the reference runtime (`.nvmrc` / `engines` = the Node that reproduces `1738def7…`), make the runner print and check the runtime before exact-digest checks, and report a runtime mismatch as **ENV-MISMATCH (not run)** instead of FAIL. No expectation, fixture, oracle or simulation change. This **closes BASELINE-001 without any recut.**

## F-02 — The iPhone tap rule from build 30-era is not followed by the new UI layer (P2, likely contributor to the Owner's "Why? won't tap")

The project's own rule (Project doc `tap-bug-iphone.md`, 2026-11-14): never rewrite page content while a finger is down; no control may rely on the browser's click alone. `loop.js` honours it (`fingerBusy()`), and `input.js` self-clicks **buttons** on pointer-up within 14 px / 0.9 s. But `frame.js`, `frontdoor.js` and `story.js` rewrite or move content on their own timers **without checking `fingerBusy()`**:
- clock rate text (`frame.js:71`), the Atlas rail (800 ms), the armed-tool line (800 ms), the minimap (600 ms), banner watch (700 ms);
- Recent-events label (2 s);
- the Story strip text and the `--st` layout offset (1.5 s), which **moves the cards under the finger**.

A layout shift under the finger defeats the self-click (the pointer-up lands on a different element), and Safari drops the native click when the page changes mid-tap. This is consistent with the recording. **Action:** add to PHONE-FIT as PF-10: every periodic rewrite in `frame.js`/`frontdoor.js`/`story.js` skips while `fingerBusy()`. Check: inject a 600 ms touch hold on each Why? and Pause while timers run; the DOM mutation count under the finger must be 0.

## F-03 — Banner Why? `hold` flag is dead (P3)
`frame.js:331–333`: `hold` is set when Why? is tapped but never read, so a banner disappears after 5.2 s regardless. Harmless since the sheet is separate; remove or honour it.

## F-04 — The 101–110 plan was cut short; calibration never happened (direction)
Builds 101–107 were delivered (one clock, determinism, accounting, watching is pure, the brain decides). **108 became audit experiments; the planned 108 calibration suite (distributions over 50–200 seeds with target ranges written first), 109 performance and 110 gate were never built.** Open items from build 107 remain unresolved: at the 10-year pace there are about 4× the wars and 3× the raids per year (`t_clock` passes at the edge); and the hunting/herds puzzle. The stalled technology (9 skills) and runaway towns found this week are calibration problems as much as bugs. **Recommendation:** after SIM-FIX-001A/B, run CALIBRATION-001 (the original 108), with GPT-6.2 writing the target ranges first and Codex executing.

## F-05 — Direction drift since 27 Nov (for the Owner to confirm)
The Owner's stated core (memory and Project): evolution → tribe → civilization where everything evolves naturally, a brain that decides, and an AI voice that asks questions from each individual's own history. The week before the Director's appointment went mostly to 3D visuals (M1–M6, PERF-003, terrain, fauna) and to heavy process (UI-001 P2 alone has 7 design resolutions plus a validation). Both are valuable, but neither moved the civilization core. **The current plan rebalances:** phone fit → Why? → LIVING-GLOBE (visual) → BASELINE (now trivial, F-01) → SIM-FIX A/B → CALIBRATION → the voice (Phase E). Owner confirmation requested.

## F-06 — Smaller items
- The quick tier says "about a minute" (`tests/run.js` header); it takes over 10 minutes on 2 cores (timed out at 9 m 40 s here after 24 suites). Update the comment or split the suite. P3.
- `t_loadorder` needs `acorn`; the runner should report ENV-MISMATCH instead of FAIL when a tool is missing. P3 (fold into GATE-RUNTIME-001).
- Root `Spore 2 Planet Lab.zip` is stale (REL-01, known).
- `°C` is hard-coded in about 80 UI strings and converted afterwards by a MutationObserver (`units.js`). It works (the Owner sees °F), but every rewrite triggers a second rewrite, adding to F-02's churn. P3; revisit after PHONE-FIT.

## Quick suite on `main` (Node 22, partial)
20 suites ok. FAIL: `t_herds`/`t_knowhow`/`t_towns` (F-01, runtime) and `t_loadorder` (acorn missing). The run timed out before the remaining suites. Log: `evidence/hyper-audit-001/quick-tier-main-61b09cd-node22.txt`.
