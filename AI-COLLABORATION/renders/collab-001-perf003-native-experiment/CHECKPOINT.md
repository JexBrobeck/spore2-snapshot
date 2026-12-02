# COLLAB-001 · PERF-003 native experiment identity stop

The launch script exited 1 at the byte-for-byte tooling verification gate before offline regression, browser preflight or browser launch. Zero attribution descents ran. The tooling checkout and frozen worktree resolved to 1fb2447be05876b16b6efcc019c0d823f5224bcb and 2b21e91bb0c05656c61cf00b2b518e388a6a0550, respectively. The production status check found no differences.

The existing frozen overlay had CRLF for all 87 newlines in lib/provenance.js. The reviewed checkout copy had LF for all 87. Both resolve to reviewed Git blob 3383001eb4b4e9b79296c51719d8db3f1034ed0a after Git normalization. The actual SHA-256 values differ. The raw identity transcript records both hashes and the exact error.

The director's stop condition was applied without repairing the overlay or bypassing the byte check. The next attempt would require a byte-identical audit-only transfer and fresh authorization to proceed after this stop. No new regression, preflight, renderer, descent or performance results exist for this attempt. The two hosted archives still match their original checksums. No production changes, dispatch, retry or merge occurred.
