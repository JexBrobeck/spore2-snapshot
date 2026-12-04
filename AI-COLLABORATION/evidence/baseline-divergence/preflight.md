# Windows/Linux per-step divergence preflight

Base c901ab8 and branch codex/baseline-divergence. The commit records the candidate SHA and file line counts. The delta contains the diagnostic tests/cal/divergence_dump.js, this preflight, the raw JSONL, and the raw command log. Protected files, fixtures and the committed oracle match the base.

Reproduce with `node tests/cal/divergence_dump.js /tmp/linux-node24.23.0.jsonl` on qualified Linux, using a new output file. On this Windows run the output was AI-COLLABORATION/evidence/baseline-divergence/windows-node24.23.0.jsonl. Node 24.23.0, V8 13.6.233.17-node.66 and fixture SHA-256 are recorded in checks.log.

- **PASS** 480 JSONL rows, one per successful step, at world steps 7125 through 7604. The log separately records step-zero fingerprints. The JSONL records independent elevation, temperature, rain, productivity and town fingerprints, per-lineage cover and brain fingerprints, ledger length, and persisted RNG state/seed-field fingerprints. Locally seeded streams without persisted state have no independent snapshot.
- **PASS** a separate uninstrumented ten-year continuation produced the same Windows final digest, 58b00dc47b11db82. The final digest uses the original oracle exclusions.
- **INCOMPLETE / ENV-MISMATCH** Windows cannot qualify the reference assertion. The diagnostic exited 2 after preserving raw evidence. The measured Windows digest is evidence only.
- **INCOMPLETE** first differing Linux group and step await the matched Linux trace. Compare the INITIAL records first, then align JSONL rows by index and inspect the earliest differing group, lineage or RNG path. Compare parsed JSON to avoid checkout line-ending differences.

Audit the c901ab8-to-evidence delta for exact switch parity and observation without state mutation. No production change, expectation change, browser run, or reference recut.
