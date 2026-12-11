# EXEC-PARITY M3 Stage B: qualified Linux execution of the twelve-arm matrix

- **Admission and pin:** harness `3a3e30f51223957882bc47ef2fbe232d80baeeba`, admitted by GPT-R45. Product base `9662134`. Detached worktree, clean tree.
- **Runtime:** Linux x86-64, 2 vCPU. Node 24.23.0 (sha256 `20cde0b1…5ec7`). Playwright 1.63.0 and acorn 8.19.0 (the qualified page-tier environment). Chrome for Testing 158.0.8127.107, `--no-sandbox`. Environment details are in `env.txt`.
- **Command:** the admission document's exact loop, recorded in `run.sh`. Matrix mode with no plant. A fresh output directory for each cell.
- **Run window:** 20:11:38–20:17:09 UTC. One execution, no retry.

## Results

| Cell | Exit | Checks |
|---|---|---|
| MR 400×850 | 0 | 10/10 |
| MR 1400×850 | 0 | 10/10 |
| RM 400×850 | 0 | 10/10 |
| RM 1400×850 | 0 | 10/10 |

- **Aggregate exit 0; 40/40 checks passed.** No page errors in any cell.
- The checks in each cell are:
  - A, B and C continuation invariants;
  - A/B and B/C pre-observation starting authority;
  - A/B authority at 0, 48 and 480;
  - B/C terminal authority;
  - workload and observation receipts.

## Retained evidence

- **In this folder:** logs, exits, timeline, per-cell `provenance.json`, and `EVIDENCE-SHA256SUMS` (71 files).
- **Full output:** about 314 MB, including the start, checkpoint and terminal authority trees, arm receipts and the serialized input. It is archived on `evidence-archive/persist-001` at `b95220d2aa69bd75675eba59a699f401c51fe6cd`, under `m3-stage-b-3a3e30f/`, as a two-part tar.xz. The original sha256 is `0cdd9819a6f3109c47680f502f3bfdf67d844e4871bb021b83baf3a383f47373`.
