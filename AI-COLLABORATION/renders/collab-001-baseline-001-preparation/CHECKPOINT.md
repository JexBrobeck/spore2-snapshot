# BASELINE-001 preparation

Await Freebuff confirmation of exclusive host use before model execution. Node syntax validation completed. Pin canonical 5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5, R2 15906d9d6eabf4a82be04e2616980b7f793bd9ab, R3 81e09358ea9acc7e5ddfe619ad2a3bcb1deba060, and transition pair 3b4881948c117af9bf9832ce371fc1fbf8bb8001 / f3d4361cffb22bbb9642bf0503e11a5853648fbc. The three current pins share fixture blob d64fbc662872278968007c6ea8f1107a77b6bde0. The authority in capture is the current tests/cal/fate_hash_cause.js fixture setup, switch configuration and digest exclusions.

Run the existing reproducer first on the canonical pin. For each capture, run node baseline-probe.cjs capture <pinned worktree> <fresh JSON path>. Compare parent and child with node baseline-probe.cjs compare <parent JSON> <child JSON>. Top-level changed fields are the starting point for nested archive metadata, event-reference and RNG trace inspection. The script preserves complete serialized starting and final state, alongside the full and archive-removed digests.

Source lead: ledger.add increments the per-planet event counter. The gate strips the ledger itself, so numerical event references in retained state are worth tracing independently. Source inspection alone establishes neither a saved-field difference nor a causal model regression.

ENV-001 should reuse the published qualified Chrome/Intel and CDP verification utilities, with shared-runner configuration and artifacts tested separately. WP-03c external harness sources were absent from the published R3 tree and local filename search. WORLD-PERSISTENCE-001 R2 package is published at 48e0e7250ff97effac6657ec0fda0ec53c810173 and documents a Node real-host check against the pinned R2 checkout.
