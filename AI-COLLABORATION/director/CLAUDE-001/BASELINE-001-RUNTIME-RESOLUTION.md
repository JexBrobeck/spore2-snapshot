# BASELINE-001 — runtime resolution (closure record)

**Status: CLOSED operationally (DIR-D126, 2026-12-04).** Protected qualification-policy record, not a reference-expectation change.

| Field | Content |
|---|---|
| Authority | DIR-D108 (supersedes the prospective-recut portion of DIR-D107), DIR-D109, DIR-D116, DIR-D117, DIR-D124, DIR-D126; GPT-6.2 G-A7 response and GATE-RUNTIME delta approval |
| Reference expectation | **`1738def7c7ddf5d5`, unchanged** (`t_herds`, `t_knowhow`, `t_towns` exact-world assertions) |
| Historical investigation | Preserved: C-A6 (`codex/fd-ver-ca6-ca5` `9041fe6`, `e0740b2`), `tests/cal/fate_hash_cause.js` (result "CAUSE NOT CONFIRMED" unchanged), all unsuccessful reproductions |
| Environment contract | Linux x64, Node 24.23.0, V8 13.6.233.17-node.66, acorn 8.19.0, in `tests/REFERENCE-RUNTIME.json`. The gate verifies platform, arch, Node, V8 and acorn version; binary SHA-256 is provenance only (DIR-D117) |
| Positive evidence | `BASELINE-001-RUNTIME-EVIDENCE.md` (both pins, fresh-process repeat, Node 24.22.1 and 24.23.0 Linux); `evidence/gate-runtime-aee94fe/`; on merged `main` `c901ab8`: `evidence/main-c901ab8/reference-qualified.txt` (ALL GREEN, 18 checks) |
| Negative evidence | Node 22.23.5 → `944bcbfc8807cddb` → ENV-MISMATCH (exit 2, behavioural checks still run); planted wrong expectation under the qualified runtime → FAIL (exit 1) |
| Causal attribution | The digest depends on runtime and OS: Windows with Node 24.22.x or 24.23.0 (including an LF clone) → `58b00dc47b11db82`; Linux with the same V8 → `1738def7c7ddf5d5`; V8 12.4 → `944bcbfc…`. **The internal numerical operation is not localized**, and nothing here claims it is |
| Infrastructure | GATE-RUNTIME-001 merged as `c901ab8` (`--no-ff` of `679d2a1` = approved `aee94fe` plus a preflight doc) |
| Independent verification | Codex execution (Windows controls), GPT-6.2 audits (`1b08e92` RETURN, `aee94fe` APPROVED), Director qualified-runtime execution |
| Historical records | No historical failure was rewritten, and no unexecuted assertion is claimed as passed |
| Rollback | `git revert -m 1 c901ab8`; the expectations stay the original ones either way |

**Closure statement (auditor's wording):** BASELINE-001 is closed operationally through an explicitly qualified reference runtime. The committed expectation `1738def7c7ddf5d5` remains unchanged and is independently reproducible under the recorded environment. Other observed runtime-dependent digests are retained as diagnostic evidence. Unqualified environments receive ENV-MISMATCH status and no reference pass credit. No historical result has been rewritten, and no unexplained cross-runtime numerical difference is asserted to have been fully localized.
