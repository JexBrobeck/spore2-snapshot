PERSIST-001 Phase 0(a) qualified Linux execution at harness 99d1a7b6711bcf87bac22dbd6174d3d84a83a0b5, engine 587391cc.
Started 2026-12-11 06:28:23 UTC, finished 08:08:18 UTC, exit 0. Single execution, not rerun.

Files:
- persist-001-linux-99d1a7b-meta.tar.xz: every run-directory file (command, logs, exit codes, host manifests, receipts)
  and every non-.gz evidence file by its original name, plus EVIDENCE-SHA256SUMS (sha256 of all 2834 evidence files).
- persist-001-linux-99d1a7b-canonical-unique.tar.part-NN: one copy of each distinct .canonical.json.gz save (559 of 2013;
  the rest are byte-identical duplicates). Concatenate parts in order: cat *.part-* > ...canonical-unique.tar; check ORIGINAL.sha256.
- Rebuild the full evidence directory: extract both tars, then for each line in EVIDENCE-SHA256SUMS whose file is missing,
  copy the extracted file with the same sha256 to that name; finally run sha256sum -c EVIDENCE-SHA256SUMS inside EVIDENCE-LINUX.
