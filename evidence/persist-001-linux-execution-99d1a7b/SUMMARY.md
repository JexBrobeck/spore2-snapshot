# PERSIST-001 Phase 0(a) — qualified Linux execution at 99d1a7b

- Harness `99d1a7b6711bcf87bac22dbd6174d3d84a83a0b5`, engine `587391cc49144aa9df102c31b234e2f700a3eb3f`.
- Frozen manifest `HOST-LINUX-FROZEN.json` `7696c6c651a46aab3434415d2130ca959995ebc2dd4fd3e6dec6ac13a32d826f`; re-frozen byte-identical immediately before dispatch.
- Pre-registration `60ce50a38f0d483e9510f9fde48942491dba4465d441d378299c5779a33c0098`, registered before dispatch (DIR-D352).
- Started 2026-12-11 06:28:23 UTC, finished 08:08:18 UTC, **exit 0**. One execution. Not rerun, nothing replaced. No other workload ran on the host during it.
- Evidence files: 2834 (sha256 for every one in `EVIDENCE-SHA256SUMS`).
  - 96 purity arms (48 cells × original and instrumented).
  - 1 passive visible-inactive control.
  - 576 performance trials (48 specs × 3 repeats × frame-only, passive, original, instrumented; 144 per variant).
  - 144 attribution trials.
  - 2013 canonical save files (.gz), of which 559 are distinct.
- Final stdout line: `PASS phase and archive controls; passive gate rejects inactive work and clustered underpopulation despite 90% eligible frames`. stderr is empty.
- Trial invalidations, which the protocol keeps:
  - 108 performance trials have at least one `invalidReasons` entry, 36 each for passive, original and instrumented, and none for frame-only. The causes, a trial can carry more than one:
    - 72 "Below target population on more than 10% of steps";
    - 36 "Passive focal population below target per patch step".
  - The inactive control is rejected, as designed.
  - Tally in `invalidation-tally.txt`.
- This summary reports counts only. Reading them against the pre-registration is GPT's audit, not the Director's.

## Durable archive
Branch `evidence-archive/persist-001`, commit `eb89066f9be133ad3580e066095caccb7ae4a104`, directory `persist-001-linux-execution-99d1a7b/`:
- `persist-001-linux-99d1a7b-meta.tar.xz` `076de9f730161d2222c335afa9707b251ae8a74b588bab6384588b3aac643ada`: every run-directory file and every non-.gz evidence file.
- `persist-001-linux-99d1a7b-canonical-unique.tar` `d639b23adff6fa843d9c6a5acb3811a1b71ce5d4d8eba68da302ad3fc6b5571a`: one copy of each distinct canonical save, in 10 parts (`PARTS.sha256`).

Verified from a fresh clone: all parts OK, both originals OK, the full directory rebuilt, and 2834/2834 files pass `sha256sum -c EVIDENCE-SHA256SUMS`. The README in the archive directory gives the rebuild steps.
