# CODEX — worklist 001 (DIR-D127): a long queue for the remaining ~80 % budget

Work top to bottom. Each item has its own branch, a preflight (`AI-COLLABORATION/DEVELOPER-PREFLIGHT-CHECKLIST.md`), and a pushed evidence folder. **Checkpoint and push after each item** so nothing is lost if budget runs out. Exact-world digest checks can't qualify on Windows (DIR-D108): report them as ENV-MISMATCH (exit 2), and the Director runs them on Linux. **Never** change simulation coefficients, fixtures, reference expectations or protected files outside an item's stated scope. Base everything on `main` `c901ab8` unless stated.

## 1. SETTLE-001 population reconnaissance (measurement only), branch `codex/settle-recon`
For the settled, mature, wartorn, realms and ancient fixtures, at 0, 1, 5, 10 and 30 calendar years (record actual calendar years, geo years and steps), for **every** lineage with towns, record:
- `sp.pop`;
- combined settled headcount;
- the sum of food targets;
- town count;
- catchment overlap: productive tiles counted toward more than one town's target.

Also run the earlier mature (≈ 28 y) and wartorn (≈ 27 y) playtest horizons. Report the ratios (DM-E05/E07) per lineage and per fixture, with raw CSV. **No tuning and no scaling.** This only tells us how far apart `sp.pop` and town headcount are today. Spec context: `CLAUDE-001/relayed/GPT-6.2-GATE-RUNTIME-DELTA-APPROVED-AND-SETTLE-OPTIONS.md` §2–§8.

## 2. First-divergence hunt for the Windows/Linux digest (diagnostic), branch `codex/baseline-divergence`
Write `tests/cal/divergence_dump.js`, which runs the exact BASELINE reference scenario (mature fixture, 10 years, leap switches off, the same oracle) and, **after every successful step**, writes the step index plus a hash of each major state group: `elev`, temperature, rain, npp, each lineage's cover and brain, towns, ledger length, every RNG state. Write it as one JSONL line per step. Run it on Windows Node 24.23.0 and push the JSONL plus the script. The Director runs the same script on Linux; the first differing step and group tells us where the platform difference enters. No change to any production file.

## 3. Rebase SIM-FIX-001A onto `c901ab8`, branch `candidate/sim-fix-001a`
Freebuff's `47be7c0` (`sim.js` `teach()` bookkeeping, `t_teach_progress`). Rebase onto `c901ab8`, re-run `t_teach_progress`, `t_talk` and the matched base/candidate/reverted controls on Windows, and push. The Director runs SF-A15 (exact-world, qualified Linux). Report any conflict instead of resolving it by changing behaviour.

## 4. WATCH-PURITY-001 implementation, branch `candidate/watch-purity-001` (based on item 3's branch)
Spec: `CLAUDE-001/SPEC-WATCH-PURITY-001.md` **including Amendment A** (F-08/F-08a).
- **Close-up ideas:** spread locally; the planetary effect becomes a pending candidate applied by Intervene, revalidated through `teach()`.
- **Cells view:** no passive planetary founding, and entering it doesn't consume planet RNG (seed from the planet seed plus a non-RNG counter).
- **Tests:**
  - WP-A01…A12, including the forced-idea-wave negative control;
  - the Cells controls (open/close parity, a forced eligible wild founding that succeeds on the base and doesn't happen on the candidate);
  - the Cells view added to the watch-purity browser test;
  - a purity fingerprint that includes research, skills, curiosity, customs and logs (F-07b).
- **Scope:** `closeup.js`, `closeview.js`, `cells.js` and tests only.

Standard audit by GPT-6.2 afterwards.

## 5. CAL-PILOT cost and instrumentation baseline (infrastructure only), branch `codex/cal-pilot-infra`
Build `tests/cal/` runner scaffolding per CALIBRATION-001 Rev 2 §10 (manifest, status codes COMPLETE / EXTINCT / CENSORED / TIMEOUT / ERROR / ENV-MISMATCH, JSONL events, checkpoint/resume). Then measure **throughput only** (no outcomes analysed or judged) for 10, 50 and 100 cycles on one seed per family: N-E natural, F-L, F-S, F-M, F-W, F-R. Report wall time, CPU time, peak memory and bytes written per cycle (CP-A12). Prove CP-A07 on one arm: instrumented and uninstrumented runs reach an identical authoritative state. **This is not the pilot**: no calibration judgments, no tuning.

## 6. Spare budget
Re-run the remaining C-A2 suites on `main` `c901ab8` (Windows), report the results, and push. Stop with a clean checkpoint at about 10 % budget.

**Report format:** one short message per finished item, with the branch, SHA, PASS/FAIL/INCOMPLETE per check, and the evidence path.
