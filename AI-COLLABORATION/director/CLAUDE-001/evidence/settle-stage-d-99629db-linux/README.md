# SETTLE stage D — exact-pin Linux run of `codex/settle-stage-d@99629db`

Run by the Director, 2026-12-05 ~00:35 CST, Linux x64, Node v24.23.0 (`/opt/node24230`, sha256 `20cde0b1…5ec7`), V8 13.6.233.17-node.66, Acorn 8.19.0. Commands exactly as `AI-COLLABORATION/evidence/settle-ac/DIR-D176-STAGE-D.md`; reference worktree detached at `051d63b`.

**Result: qualified.** Matrix exit 0 (no ENV-MISMATCH): 15 arms to year 30; baseline vs reverted state and RNG match at all 25 checkpoints. Mechanism and mutation controls: ALL GREEN, 8/8 tests, 89 checks.

**Cross-platform:** enabled-arm towns and town headcount, start → year 30, match Codex's Windows table on every fixture: settled 3→10 / 523→4,256; mature 9→10 / 5,522→7,417; wartorn 14→15 / 7,379→10,744; realms 18→30 / 10,225→15,533; ancient 12→13 / 7,389→9,915. Hash-level Windows comparison is **not done**: Codex's Windows output JSON is not in the repo (evidence gap, not a pass).

**Superseded, kept:** `sd-linux-SUPERSEDED-wrong-runtime-node22.log` is a first attempt that ran on Node 22.23.5 because of a Director PATH error; it correctly reported ENV-MISMATCH (exit 2) and is not evidence.

Files: `sd-linux.log`, `run.json`, `*-comparison.json`, `stage-d-evidence.tar.xz` (the complete output directory incl. `originals/`).
