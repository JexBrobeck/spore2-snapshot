# HYPER-AUDIT-002-C independent engineering and evidence report

## Findings

- BASELINE-001. The exact native shared reproducer on canonical 5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5 exited 1. Across the recut commit, the parent and child of f3d4361, canonical main and WP-03c R2/R3, saved-state signatures matched. Parent-to-child changed only the excluded ledger among 152 persisted fields. The death archive, stored RNG and non-ledger digests matched. This rules out the proposed cause for the reproduced fixture. Reproducing the historical recut in its original runtime remains open. Full reference-suite reproduction is outside this result. Evidence commit 91170885a483f65e630752e467c3bb6316f83b63.
- ENV-001 and HA2-03. The original unknown-only selection returned exit 0 and ALL GREEN with zero tests. The corrected runner rejects invalid or empty selections and checks result counts before recording success. Native and formal profiles identified Intel UHD 630 D3D11, and the explicit software profile identified SwiftShader. Measured CPU calibration medians were 41.5 and 168.5 ms for x1 and x4. This qualifies the recorded configuration and runner behavior.
- HA2-04. Source review found that the server bound implicitly and decoded request paths before filesystem resolution without a realpath containment check. The QA candidate binds explicitly to loopback. Decoded-path and reparse-point containment still need a defensive implementation and scratch-fixture test. No live traversal testing was performed.
- WP-03c. Six original-harness native runs reproduced near-60 Hz median cadence in the selected forest fixture. The R3 p95 exceeded R2 in all three pairs. The separate detailed CPU spans support targeted fauna workload investigation. They do not measure GPU execution. Evidence on codex/wp03c-independent.
- PERF-003. The isolated shader follow-up polled both observed reused programs and passed the forced deadline/disposal and accurate failure messaging probe. Conservative material-cache selection may include extra variants. No Candidate 6 construction or timing verdict.
- Save and startup. QA-002-SAVE remains intermittent. QA-002-TOOLKIT is a separate research package. No new disposable-profile save/startup campaign is claimed.

## Candidate induction and highest-leverage work

1. Canonical 5011a3c. Resolve the reference provenance gap with the historical runtime and known-identical fixture before considering any digest disposition.
2. Atlas 810af9c. Prior exact-candidate desktop and phone interaction evidence supports the authorized playable review. Maintain keyboard, save/resume and cancellation checks before integration.
3. M5 13f407c. Require exact-SHA runtime evidence for worker cancellation and same-seed replacement, including obsolete responses. Findings on earlier R2 revisions do not qualify this target.
4. M6 d08d5b1. Previously demonstrated emitted geometry qualifies experimental terrain correctness. Keep streaming/resource and physical performance gates distinct.
5. Fauna R4 8e5c389. Resume its controlled native qualification after the exclusive window is released. R2/R3 results inform fixture selection but cannot qualify R4. Preserve raw tail intervals and confirm animal admission before comparing visual output.

No canonical integration, reference recut, milestone acceptance or formal M6 performance approval follows from this review.
