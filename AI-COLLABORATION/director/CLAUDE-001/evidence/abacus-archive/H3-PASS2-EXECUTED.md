# H3 PASS 2 — EXECUTED: Codex evidence and research bundles

**Status: EXECUTED and verified.** DIR-D263 decision rule applied and met.

Author: Abacus · Cycle: DIR-D263

---

## 1. Decision rule outcome

DIR-D263: if a single chained bundle is ≥25% smaller than 377 MiB (≤ ~283 MiB), execute it;
otherwise execute the eight proven groups.

| Form | Size |
|---|---|
| Eight chained groups | 395,521,723 B (377 MiB) |
| **Single chained bundle, all 61 refs** | **285,903,086 B (272.7 MiB)** |
| Reduction | **27.7%** |

**27.7% ≥ 25% → the single bundle was executed.** Note how close that is to the threshold:
a 1.2 MB difference either way would have flipped the decision. The margin is recorded so the
call can be audited rather than trusted.

---

## 2. What is archived

Draft release **473059322** (tag name `h3-archive-2026-12-07`), the same draft used in pass 1.
**Still a draft.** No published release, no pushed tag.

| Asset | Name | Size | sha256 |
|---|---|---|---|
| 848207324 | `h3-pass2-codex-research-all61.bundle` | 285,903,086 B | `de07a94cd1778a2b5df3f8fecac4b5576cd52221d361f370cf503ffc890778d6` |

**61 refs** across 8 register-named packages. 3 ancestor refs excluded (already in main's
history): `codex/exec-parity-b-played`, `codex/perf-003-registration`, `codex/watch-purity-f04`.

### Excluded per DIR-D261 — KEEP REFERENCE, live, not deletion candidates

`aod-001/surfaces`, `audit/voice-research-001`, `candidate/living-globe-001`,
`m6-rep-01-stable-anchors`, `wp-03c-r5`. **No bundle, by ruling.**

### Included

`wp-03c-r3` (DELETE-conditional) and `candidate/phone-layout-002-r2` (bundling only —
VISUAL-005 r2 mapping **not** accepted, retirement **not** proposed).

---

## 3. THE DEPENDENCY — read before restoring

**This bundle does not restore on its own.** It is cut `--not` the archived `310b79e` tip, so
the base bundle must be restored **first**.

- Base asset: **847974864**, `310b79e.bundle`,
  sha256 `774b63463439640d2b0352f5cbf78c9235e91f277a19765d2dde812d14f6c55b`
- Without it: `error: Repository lacks these prerequisite commits:`

**A restore of pass 2 that does not start with the base bundle is not a restore.**

---

## 4. Verification performed

1. **Bundle alone fails as required.** Fetching any ref without the base gives
   `Repository lacks these prerequisite commits:` — proven, not assumed.
2. **Base first, then bundle, in a fresh `git init` repo.** Base downloaded from the draft
   release and its sha256 re-checked. **61 refs, 61 tree MATCH, 0 mismatch.**
3. **Round-trip.** The uploaded asset was downloaded back from GitHub and its sha256 compared
   to the local bundle: **identical**. Then the full 61-ref restore was repeated **from the
   downloaded bytes**: **61 tree MATCH, 0 mismatch.**

Step 3 is the one that proves GitHub hands back what was verified.

### A verification failure worth recording

My first round-trip download used `gh api --input`-style streaming and produced a **0-byte
file** — sha256 `e3b0c442…` (the hash of empty). All 61 refs then reported MISMATCH. **The
bundle was fine; my download was not.** Re-downloaded with `curl -L` and the hash matched
exactly. **I am recording this because a bare "61 MISMATCH" would otherwise look like a
corrupt archive** — the failure was in the verification path, not the artefact.

---

## 5. Restore commands

```sh
# 1. the base FIRST - the pass-2 bundle will not restore without it
gh release download h3-archive-2026-12-07 --repo JexBrobeck/spore2-snapshot \
  --pattern '310b79e.bundle' --dir ./h3
sha256sum ./h3/310b79e.bundle   # 774b63463439640d2b0352f5cbf78c9235e91f277a19765d2dde812d14f6c55b

# 2. then the pass-2 bundle
gh release download h3-archive-2026-12-07 --repo JexBrobeck/spore2-snapshot \
  --pattern 'h3-pass2-codex-research-all61.bundle' --dir ./h3
sha256sum ./h3/h3-pass2-codex-research-all61.bundle   # de07a94cd1778a2b5df3f8fecac4b5576cd52221d361f370cf503ffc890778d6

# 3. restore - note: git clone <bundle> does NOT work for these, use init + fetch
git init restored && cd restored
git fetch ../h3/310b79e.bundle 'refs/h3/bundle/310b79e:refs/heads/base'
git fetch ../h3/h3-pass2-codex-research-all61.bundle 'refs/h3/g/<ref>:refs/heads/<ref>'
git rev-parse <ref>^{tree}   # compare to the table in section 6
```

---

## 6. Every ref, its SHA and its tree

| Package | Ref | SHA | Tree |
|---|---|---|---|
| G1 | `codex/baseline-001-attribution` | `91170885a483` | `df79ecbb1e05` |
| G1 | `codex/baseline-divergence` | `75e9b8cc57c4` | `abdc60f2ad72` |
| G1 | `codex/baseline-divergence-towns` | `2ce02083d18b` | `854016f88387` |
| G1 | `codex/baseline-wages-trace` | `01fef32af723` | `27eacb8f12ad` |
| G1 | `codex/ca2-remaining` | `b68e8ec2d12c` | `549c1b4a7f1a` |
| G1 | `codex/collab-001-m1-evidence` | `964cff5b22d7` | `18dfc7f2c0c3` |
| G2 | `codex/m5-r2-verification` | `8f3b86b0b65f` | `571560a9138b` |
| G2 | `codex/m6-edge-01-r1-retest` | `22f9473ca94a` | `fc22ea1d2c3d` |
| G2 | `codex/m6-edge-01-r2-retest` | `b35385b3b052` | `2117742790bf` |
| G2 | `codex/m6-edge-01-r3-retest` | `2c38a57e89cd` | `0073aab529a9` |
| G2 | `codex/m6-edge-01-r31-retest` | `78a5c7198bcf` | `573212c2b99b` |
| G2 | `codex/m6-independent-b27450c` | `a5d4f61edade` | `b9a43d79496e` |
| G3 | `codex/perf-003-bottleneck-isolation` | `a6f32e2b357f` | `306ff6c5e3ce` |
| G3 | `codex/perf-003-bounded-construction` | `dac73bb7f279` | `77c03f6f2463` |
| G3 | `codex/perf-003-candidate6` | `bdee60ff5016` | `696200763081` |
| G3 | `codex/perf-003-closeup-geometry-reuse` | `a5c555e0eadd` | `354762b03c26` |
| G3 | `codex/perf-003-closeup-staged` | `318e524a8afe` | `234fca29d1b0` |
| G3 | `codex/perf-003-cpu-landing` | `1db0ac3c4c92` | `12322e6a8e1a` |
| G3 | `codex/perf-003-cpu-throttle` | `2ca93a2bfbc8` | `fc376032198b` |
| G3 | `codex/perf-003-experiment-2-evidence` | `ecedfe81af40` | `26911f25a6d9` |
| G3 | `codex/perf-003-first-submission` | `b7795f2f70c6` | `7135444dd6b4` |
| G3 | `codex/perf-003-native-experiment` | `c26656bd5223` | `7ade1143104c` |
| G3 | `codex/perf-003-native-qualification` | `0c1b72f99822` | `ed45a8894584` |
| G3 | `codex/perf-003-provenance` | `1fb2447be058` | `4ec47222509e` |
| G3 | `codex/perf-003-shader-readiness` | `618f139a3f6d` | `287c8f3d8bc1` |
| G3 | `codex/aod-002-audit-01` | `ff9542b538ad` | `54688d08d1e4` |
| G3 | `codex/wp03c-independent` | `675fb37f7656` | `d2fafa2fe7f6` |
| G3 | `wp-03c-r3` | `81e09358ea9a` | `c31b75062c7f` |
| G4 | `codex/settle-recon` | `ecc979547759` | `2714ddb2b249` |
| G4 | `codex/settle-stage-d` | `99629db2f856` | `53eedca64d3f` |
| G4 | `codex/settle-stage-d-windows-out` | `9252fd0e808d` | `eefe557cbf9b` |
| G4 | `codex/settle-units-001` | `23f9da4e7116` | `50842b614a8b` |
| G4 | `codex/watch-purity-qual` | `e6596842f9b7` | `565af64fb5f7` |
| G4 | `codex/windows-pages-b2cf4ea` | `e2c5c403eb00` | `801461bd8e8e` |
| G4 | `codex/integrate-d138-windows` | `4d414cf41df9` | `66ed09b9c66c` |
| G4 | `codex/qa-001-browser-artifacts` | `c1fe5080cc96` | `ff34cd300ae0` |
| G5 | `codex/exec-parity-a` | `d95da7fd7c16` | `f0d69691b6b3` |
| G5 | `codex/exec-parity-b-design` | `9eeaec8265de` | `83e5472008a4` |
| G5 | `codex/exec-parity-design` | `ac03c3b8a8e4` | `6e880762d5c7` |
| G5 | `codex/env-001-runner` | `4427a6b22d1a` | `ec2d6ce061aa` |
| G5 | `codex/cal-pilot-ha3-04` | `7bec4d06091b` | `7ea0408c91c7` |
| G5 | `codex/cal-pilot-infra` | `26aa0c2816b6` | `b4cb58fc8531` |
| G5 | `codex/codex-004-induction` | `a71f8739870f` | `a2fdfc4f7af5` |
| G5 | `codex/codex-007-qualification` | `341ed8311df6` | `b8fbc5b1eba5` |
| G5 | `codex/project-hyper-audit-001` | `135654705348` | `3009e050882c` |
| G5 | `codex/research-audit-archives` | `8f89c381e4f7` | `b894833c579f` |
| G6 | `codex/layout-direction-codex` | `4b933fb6485b` | `b92515bda222` |
| G6 | `codex/visual005-r2-verification` | `d2cf0c79a658` | `b92f6018c795` |
| G6 | `codex/visual005-r3-verification` | `9061d131b3ac` | `e7d68935c586` |
| G6 | `codex/fd-ver-ca6-ca5` | `e0740b2b9871` | `0deacf7fbfc8` |
| G6 | `candidate/phone-layout-002-r2` | `b9f2cde19672` | `120a9d6446d9` |
| G7 | `research/world-persistence-001` | `9fc50d027d0d` | `4b6180c2caa2` |
| G7 | `research/world-persistence-001-r2` | `48e0e7250ff9` | `d26b2334d03a` |
| G7 | `research/world-persistence-001-r3` | `2f4ec70babde` | `9f1b72f690fe` |
| G7 | `research/world-persistence-001-r4` | `ee0c6c8eb03e` | `5769d1c904dd` |
| G7 | `research/world-persistence-001-r5` | `244ee78715fd` | `5dd06836d11b` |
| G7 | `research/archival-2026-12-02` | `606f5627dbb7` | `df8cb546a3e0` |
| G7 | `research/branch-map-001` | `039e403b0a4a` | `271e645be215` |
| G7 | `research/integration-compatibility-001` | `52b6fdf58ab8` | `25805ee8fdf1` |
| G7 | `research/vis-lab-001-preparation` | `2d3eff3263f1` | `b794726509f4` |
| G8 | `research/player-002-artistic-direction` | `0ce9be2919a4` | `a6b2040bafc3` |

---

## 7. Guarantees

- No deletions. Zero deletions authorized, none proposed.
- No branch touched, no tag pushed, no release published.
- The large m6 blobs (18.9 / 18.3 / 13.4 MB) are **H2's question, not H3's** per DIR-D263.
