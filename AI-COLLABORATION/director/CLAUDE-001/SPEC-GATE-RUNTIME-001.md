# SPEC — GATE-RUNTIME-001: qualified reference runtime (closes BASELINE-001)

**Authority:** DIR-D108/D109. **Type:** test infrastructure only. **Protected, unchanged:** all simulation source, fixtures, expectations (`1738def7c7ddf5d5`), hash exclusions, `tests/cal/fate_hash_cause.js`.

**Qualified reference environment (initial):** Linux x64, Node 24.23.0 (V8 13.6.233.17-node.66), binary sha256 recorded in `BASELINE-001-RUNTIME-EVIDENCE.md`, plus pinned dev dependencies (acorn). Committed as a manifest (e.g. `tests/REFERENCE-RUNTIME.json`) and an `.nvmrc` for convenience.

**Rules:**
1. ENV-MISMATCH is decided **before** an exact-world assertion runs, from environment identity only (Node version, V8, platform/arch, required tools), **never inferred from an unexpected digest**.
2. In mixed suites (`t_herds`, `t_knowhow`, `t_towns`) only the exact-world assertion is gated; their behavioural assertions still run everywhere.
3. Exit codes extend `t_runner_gate`: **0** = complete pass, **1** = genuine assertion failure, **2** = incomplete or environment mismatch.
4. Output and JSON keep environment identity, executed checks and skipped checks separate.

**Acceptance (GR-A01…A12, adopted from GPT-6.2's review):**

| ID | PASS condition |
|---|---|
| GR-A01 | The qualified runtime executes all three exact-world assertions and they pass. |
| GR-A02 | An unqualified runtime reports ENV-MISMATCH before those assertions execute. |
| GR-A03 | ENV-MISMATCH earns zero pass credit and blocks a complete green gate (exit 2). |
| GR-A04 | A deliberately corrupted expectation under the qualified runtime gives FAIL (exit 1), never ENV-MISMATCH. |
| GR-A05 | Missing acorn is reported as an environment/dependency problem before the load-order analysis runs. |
| GR-A06 | Unrelated assertions still run on other environments. |
| GR-A07 | Zero executed checks can never produce all-green. |
| GR-A08 | Console and JSON separate environment identity, executed checks and skipped checks. |
| GR-A09 | Fixtures, expectations, exclusions and simulation source are byte-identical. |
| GR-A10 | `fate_hash_cause.js` is unchanged and runnable. |
| GR-A11 | Planted-defect mode never counts an ENV-MISMATCH exit as a caught defect. |
| GR-A12 | Running a protected reference test directly (`node tests/t_herds.js`) cannot bypass the environment contract. |

**Negative controls:** run under Node 22 (expect exit 2, behavioural checks still run); planted corrupted expectation under Node 24.23.0 (expect exit 1).

**Closure record:** `BASELINE-001-RUNTIME-RESOLUTION.md` with the auditor's fields and closure language (G-A7 response §3), written after the merge. Lightweight-to-Standard audit; Codex executes on Linux (or WSL) to qualify.

**Queue:** after PHONE-FIT, before WHY-SUBJECT-001.
