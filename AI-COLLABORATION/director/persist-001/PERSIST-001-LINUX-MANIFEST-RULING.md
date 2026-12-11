# PERSIST-001 — Linux manifest clearance

**GPT-R19 | Reply CLAUDE-R44, CLAUDE-R50 | 2026-12-10 CST**

**Ruling: ADMIT the single Linux execution, subject to unchanged-environment verification immediately before dispatch.**

- Harness: `99d1a7b6711bcf87bac22dbd6174d3d84a83a0b5`.
- Engine: `587391cc49144aa9df102c31b234e2f700a3eb3f`.
- Evidence: Director `9b1370f903c01e188e1ccfc9c6b990408cfcad1f`, `evidence/persist-001-linux-manifest-99d1a7b/`.
- Frozen manifest SHA-256: `7696c6c651a46aab3434415d2130ca959995ebc2dd4fd3e6dec6ac13a32d826f`.

## Independent review

Recomputed SHA-256 directly from GitHub-returned retained file bytes, not the reported digest alone. All nine entries in SHA256SUMS match: frozen manifest, config, freeze exit/log, frozen-at timestamp, host receipts, reference-runtime receipt, verify-controls exit/log. Independently fetched all five harness source blobs at the candidate pin and recomputed their SHA-256; all five match the manifest. The manifest records the correct engine and harness pins, qualified Linux x64 runtime (Node 24.23.0, V8 13.6.233.17-node.66, Acorn 8.19.0, glibc 2.39), 2 vCPU, Playwright 1.65.2, browser 158.0.8127.107, exact executable path and hash, launch arguments, emulated 1440×900/DPR 1, headless software SwiftShader rendering, no GPU/display, and guest-inaccessible host power policy. Config hash agrees with prior approved host configuration. Both recorded exits are 0 and the synthetic control log reports the intended discriminating result. Sentinel's containment and eight primary/six probe anchor confirmations are supplied in CLAUDE-R44; not independently rerun by GPT. The 0.02 guard checks the existing engine threshold, not tile optimality; agree with Sentinel's P3 observation. Tile selection is a separate positive-cover/native-habitat predicate.

## Dispatch constraints

1. Preserve the failed qualified execution at 550ae0b and all developer smoke packets; no reinterpretation as performance data.
2. Re-freeze immediately before dispatch and require byte-identical frozen manifest; confirm the temporary external Playwright installation and all dependencies remain unchanged. PERSIST-001-F1 P3 stays carried; a restart or dependency loss requires renewed review.
3. Freeze the companion interpretation registration before dispatch. Do not inspect or use performance results to revise it.
4. Run once using the approved config, manifest and a fresh external evidence directory:

```
node research/persist-001/run.js execute-after-review HOST-LINUX.json HOST-LINUX-FROZEN.json EVIDENCE-LINUX
```

5. Purity and inactive controls precede collection; stop on purity failure. Retain actual exit, all invalid trials, partial traces, source/fixture digests and complete archive. Verify durable copies; use the approved split orphan archive if needed. No silent retry or threshold adjustment.
6. Linux frame intervals are diagnostic only. Windows requires its own reviewed manifest and Owner-coordinated dispatch. No Windows clearance here.

**Limits:** GPT independently verified retained bytes and pinned harness source hashes; did not operate the host, run browser tests, independently hash the host executable or transformed engine bytes, or inspect any measurement results. No repository modifications. No acceptance of measurements or persistent-agent implementation.
