# R4 source map and authority boundary

Repository `JexBrobeck/spore2-snapshot`; pinned source `15906d9d6eabf4a82be04e2616980b7f793bd9ab` (AOD surfaces R2); archive parent canonical `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Source sections independently inspected via GitHub. No live runtime checkout loaded here.

| Source | Observed contract | Implication |
|---|---|---|
| `wealth.js` 1–45, 73–112 | Each family line describes `k` households, `w` wealth per household; `st.lineSeq` gives settlement-local IDs, aggregate counts follow town size. | Use weights for an explicitly proposed count projection only; do not invent individual household/person IDs. |
| `folk.js` 1–70 | Ordinary folk regenerated from town, year, index; deterministic presentation, no saved individual; sample weights by line share. | Existing ordinary-person keys are not persistent individual identity. |
| `persons.js` 1–45 | Named small cast has individual brains and bounded effects on existing people's model. | Map these causal records explicitly in a future reconciliation; never add them as extra residents without accounting. |
| `lives.js` 1–78 | Followed lives are saved, max 4 alive followed, private stream, ledger-derived backfill, noncausal. | Current followed lives are not proof that a historical citizen independently existed; any promotion to causal identity requires explicit provenance and authority. |
| `saves.js` 1–36 | S2W tagged JSON, base64 typed arrays, gzip, 50 MB file / 400 MB text / 5m nodes / 200 depth limits. | R4 binary format is independent, not approved S2W extension. Compression and multi-world memory not measured. |
| R2 source map and fixture | 148 recorded residents in 3 settlements, 5 household lines, 12 house records. | The projection apportions only residents, not physical houses or people. |
| R1 `research/world-persistence-001` at `9fc50d027d0d5551da096514e1291275f915f4d1` | Synthetic site/structure/occupancy distinctions. | Home IDs in R4 are placeholders; explicit resolution and capacity needed. |
| R2 `research/world-persistence-001-r2` at `48e0e7250ff97effac6657ec0fda0ec53c810173` | Read-only canonical projection; actual fixture extract. | R4 fixture copied unchanged, host restore still pending. |
| R3 `research/world-persistence-001-r3` at `2f4ec70babde8c58ddf6e5a6dac229b9e84b82cc` | Synthetic road and parcel planning. | No claim of actual historical physical residences. |
| CODEX-005 intake `b8054664c74e1cf94542f9e0db87888260c1e3cf` | Original archive integrity, R2 host and R3 runtime adversarial work pending. | Independent verification of R4 is new work, subordinate to host coordination. |

## Explicit induction update

HA2-03 has additional direct developer-reported evidence: Freebuff's R4 transcript reports an `--only` invocation ran zero tests and returned ALL GREEN; the result was discarded and direct suites were run (user-relayed transcript, lines 204 and 227). This corroborates the aggregate-runner finding but does not mean Codex independently reproduced it yet. R2 27/27 local reproduction was reported separately from the pending full host restoration. These are additive status notes, not alterations to HYPER-AUDIT-002 or historical evidence.
