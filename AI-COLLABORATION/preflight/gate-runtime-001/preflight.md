# Preflight — GATE-RUNTIME-001

**Branch:** `candidate/gate-runtime-001`, cut from `61b09cd`. **Scope:** `tests/` plus the `.nvmrc` and the reference manifest. No simulation source, fixture, expectation, exclusion or `tests/cal/fate_hash_cause.js` byte changed.

## What changed

| File | Change |
|---|---|
| `tests/REFERENCE-RUNTIME.json` | Qualified identity: Linux x64, Node 24.23.0, V8 13.6.233.17-node.66, binary sha256 `20cde0…35ec7`, required `acorn`, reference hash `1738def7c7ddf5d5`. |
| `.nvmrc` | `24.23.0` for a local match. |
| `tests/reference-runtime.js` | Pure gate: compares platform/arch/Node/V8 (and acorn when required) and reports `{ok, reasons, environment, executed:false, skipped}`. No digest participates in the decision. Adds `exitCode()` and `caught()` (only exit 1 is a caught planted defect). Holds the suite's **one acorn resolver**, `acornModule()` (GR-F1): installed `acorn`, else `$ACORN_PATH`, else `/tmp/ac/node_modules/acorn`; `hasAcorn()`, `acornVersion()` and `t_loadorder` all use it. The resolver is documented in `REFERENCE-RUNTIME.json` → `dependency_resolution.acorn`. |
| `tests/lib.js` | `exactWorld()` / `envGate()` / `acornGate()`; a skipped exact check is counted as skipped, never passed; `done()` exits 2 for ENV-MISMATCH, 1 for a genuine failure or zero executed checks, 0 otherwise. |
| `tests/t_herds.js`, `tests/t_knowhow.js`, `tests/t_towns.js` | Only the exact-world assertion (including its setup and hash) is wrapped in `exactWorld`; every behavioural check still runs on every runtime. |
| `tests/t_loadorder.js` | Missing acorn is `SKIP … ENV-MISMATCH` and exit 2 before the load-order analysis; it is no longer a FAIL check. Its private `require('acorn')` / `/tmp/ac` fallback is gone: it parses with the gate's resolver, so what the gate accepts is what the analysis gets (GR-F1). |
| `tests/run.js` | Propagates child exit 2 as overall exit 2, genuine failure 1, complete pass 0; records per-test `status`, `environment` (the child identity when it reported one), `executed{passed,failed}`, `skipped`, `envMismatch`; prints the run environment identity line; planted mode counts only exit 1. Adds `t_gate_runtime` to the full tier. |
| `tests/t_gate_runtime.js` | GR-A01…A12 suite; pure cases use injected identities and child processes, so the gate can be exercised without pretending this host is qualified. |

## Director review: GR-F1 and GR-F2 (applied)

| ID | Fix |
|---|---|
| GR-F1 | One shared acorn resolver: `reference-runtime.js` exports `acornModule()`, `lib.js` re-exports it, and `t_loadorder` parses with it. The order — installed package, `$ACORN_PATH`, `/tmp/ac` — and its use by the gate and by `t_loadorder` are recorded in the manifest, so a future host can reproduce the qualification without reading the source. |
| GR-F2 | The planted FAIL compared the reference hash with a literal and printed the reference as "expected". It now compares the reference hash with a named corrupt expectation and prints the expectation it compared: `FAIL corrupted expectation — expected not-the-reference, measured 1738def7c7ddf5d5`. GR-A04 asserts that exact line, so a misprinted expectation can no longer pass. Reproduced on this host with an injected qualified identity: exit 1, that line (`/tmp/gr-f2-probe.js`, not committed). |

## Qualified runtime result (Director, `1b08e92`)

The Director's qualification run — `GATE-RUNTIME-DIRECTOR-QUALIFICATION-1b08e92.md` — recorded GR-A01 exit 0 with all three exact-world assertions PASS, a planted bad expectation exit 1, and Node 22 exit 2. That run predates these two fixes; GR-A04's assertion changed (GR-F2), so it needs one re-run at the pushed commit. Nothing else in the gate changed.

## Checks executed here

This host has no Node executable (Bun 1.4.2, Node identity 26.3.0, win32-x64). It is **not** the qualified runtime, so the real-runtime checks are correctly incomplete, not green.

| Command | Result |
|---|---|
| `bun tests/t_gate_runtime.js` | **9 passed, 0 failed, exit 2**; GR-A01/A04 correctly SKIP with ENV-MISMATCH. Log: `checks.log`. |
| `bun tests/t_herds.js` | behavioural checks **3 passed, 0 failed**, exact-world **1 skipped**, **exit 2**; log ends with the ENV-MISMATCH record. Log: `t_herds.log`. |
| `bun tests/run.js --only t_herds` | **exit 2**, table `INCOMPLETE: 0 of 1 tests, 3 checks passed, 0 failed, 1 skipped`; mismatch printed. Log: `run-t_herds.log`. |
| `bun tests/cal/fate_hash_cause.js` | Runs unchanged; exit 1 on this unqualified host (`with archive 6342544e…`, `without 8e2cea2c…`, reference `ecec09ef…`), which is the expected unqualified world digest, not an assertion about the gate. Log: `fate_hash_cause.log`. |
| `bun tests/t_loadorder.js` | 5 passed, exit 0 via the shared resolver (`t_loadorder.log`). Bun ships acorn 8.19.0, so the missing-dependency path still could not be exercised live; GR-A05 covers it with an injected identity. |
| `git diff --name-only 61b09cd -- tests/fixtures tests/cal sim.js culture.js saves.js speech.js closeup.js frame.js frontdoor.js story.js` | empty. |

## GR-A01…A12 disposition

| ID | Disposition |
|---|---|
| GR-A01 | **BLOCKED LOCALLY** — requires the qualified Linux x64 Node 24.23.0 + acorn runtime. `t_gate_runtime` runs it there by executing the three suites and requiring exit 0 with all three exact-world PASS lines. |
| GR-A02 | **PASS** — injected win32 identity returns ENV-MISMATCH with `executed:false` before any assertion. |
| GR-A03 | **PASS** — mismatch record has 0 executed passes, 1 skipped; `exitCode` = 2. |
| GR-A04 | **BLOCKED LOCALLY** — the corrupted-expectation child must run under the qualified runtime; the suite runs it there and requires exit 1 with a FAIL line and no ENV-MISMATCH. |
| GR-A05 | **PASS (unit)** — a null acorn identity returns the dependency reason before execution. Live missing-acorn could not be produced because Bun ships acorn; source order in `t_loadorder.js` places `acornGate` before the analysis. |
| GR-A06 | **PASS** — child mixed suite: exact SKIP, behavioural PASS, summary `1 passed, 0 failed`, exit 2. |
| GR-A07 | **PASS** — zero-check child exits 1 with `NO CHECKS RAN`. |
| GR-A08 | **PASS** — `record()` keeps `environment`, `executed`, `skipped` separate; `run.js` emits the same fields plus per-test status. |
| GR-A09 | **PASS** — protected diff empty. |
| GR-A10 | **PASS** — `tests/cal/fate_hash_cause.js` unchanged and it ran. |
| GR-A11 | **PASS** — `caught(1)=true`, `caught(2)=false`, `caught(0)=false`; `run.js` uses it in planted mode. |
| GR-A12 | **PASS** — the check now expects exit 2 + ENV-MISMATCH only when this process is unqualified, and exit 0 when it is qualified; on this host direct `bun tests/t_herds.js` exits 2 with ENV-MISMATCH (log `t_herds.log`). |

## Correction round — GPT-6.2 audit GR-F1…GR-F8 (DIR-D117)

| ID | Fix | Evidence |
|---|---|---|
| GR-F1 | One resolver: `reference-runtime.js` `acornModule()` (installed `acorn`, `$ACORN_PATH`, `/tmp/ac/node_modules/acorn`), re-exported through `lib.js`; `hasAcorn`, `acornVersion` and `t_loadorder` all use it. Documented in `REFERENCE-RUNTIME.json` → `dependency_resolution.acorn`. | `tests/t_loadorder.js` 5/5 exit 0 (`t_loadorder.log`) |
| GR-F2 | One expected-value variable: `t_knowhow.js` and `t_towns.js` now compare and print `want` (`t_herds.js` already did). The planted negative control compares the reference hash with a named corrupt constant and prints the expectation it compared: `FAIL corrupted expectation — expected not-the-reference, measured 1738def7c7ddf5d5`, exit 1. GR-A04 asserts that line. | gate suite; probe with injected identity |
| GR-F3 | `run.js` uses `Runtime.aggregate()`: any genuine failure is FAIL exit 1 even when another suite is incomplete, and both counts print (`Both conditions hold: …`). | `t_herds` aggregate: INCOMPLETE exit 2; unit cases in GR-F3/F4 |
| GR-F4 | Empty or unmatched selection, and any run with zero executed checks, are INCOMPLETE exit 2 with `NO TESTS RAN` / `NO CHECKS RAN`; a child reporting zero checks is classified incomplete, never green. | `bun tests/run.js --only doesnotexist` → `INCOMPLETE: 0 of 0`, exit 2 |
| GR-F5 | `Runtime.mutantCredit()`: credit needs a passing matched control, mutant exit 1 and an identifiable FAIL line; infrastructure suites (`t_loadorder`, `t_runner_gate`, `t_gate_runtime`, `t_env`) are excluded. `run.js` runs the control of the catching test before crediting. Mutation anchors are CRLF-tolerant (two were silently unmatched on Windows). | `planted-credit.log`: saves mutation `caught by t_saves_model (control passed)`; others `NOT CREDITED` |
| GR-F6 | The fixed-base containment audit left the runtime suite. `AI-COLLABORATION/preflight/gate-runtime-001/containment.sh` runs it in candidate qualification (`containment.log`: protected paths byte-identical to `61b09cd`). | containment exit 0 |
| GR-F7 | The manifest pins `acorn: 8.15.0` and the gate enforces it (`acorn 8.19.0 ≠ pinned 8.15.0` is ENV-MISMATCH). The binary hash is renamed `node_binary_sha256_provenance` and `verification_policy` states it is recorded provenance, never compared — the V8 build is the semantic determinant and byte-pinning would block legitimate installs. | GR-A05/GR-F7 |
| GR-F8 | The final gate call hands over the detected identity whole; relaxing `requireAcorn` is gone, so a missing acorn cannot hide the skipped GR-A01/A04 behind green checks. | GR-A01/A04 SKIP line carries the acorn reason |

Checks on this host (Bun, Node identity 26.3.0, acorn 8.19.0): gate suite **9 passed, 0 failed, exit 2** (GR-A01/A04 correctly skipped); `t_loadorder` 5/5 exit 0; empty selection exit 2; `t_herds` aggregate INCOMPLETE exit 2; containment exit 0; planted credit as above. The pinned acorn makes this host unqualified by design, which is the intended effect of GR-F7.

**Still required:** one qualified run at this commit (Linux x64, Node 24.23.0, V8 13.6.233.17-node.66, acorn 8.15.0) for GR-A01 and GR-A04.

## Limitations / next

- GR-A01 and GR-A04 remain to be executed on the qualified Linux x64 Node 24.23.0 + acorn environment (Codex/WSL); this host cannot provide it.
- The combined `run.js --only t_herds,t_knowhow,t_towns` run exceeded the 295 s local limit; `t_herds` alone and the gate suite were run to completion. The three suites are unchanged apart from the gate wrapper.
- No closure record was written; the spec asks for it after merge, not in this candidate.
