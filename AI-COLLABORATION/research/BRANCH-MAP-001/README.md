# BRANCH-MAP-001 — every remote head, measured against main

**Status:** read-only inventory. No branch was merged, deleted, renamed, retargeted or pushed to. No code,
simulation rule, save schema or reference hash was changed. One new documentation branch was created from
`main@5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`.

| Item | Value |
|---|---|
| Base | `main` = `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5` |
| Report branch | `research/branch-map-001`, cut from that commit |
| Heads measured | **69** — every `git ls-remote --heads origin` entry at measurement time, including three pushed during the work |
| Heads now | **70** — this report branch is the 70th; a table cannot cite the commit that contains it, so it is excluded by construction and adds only this document |
| Extends | `research/integration-compatibility-001` @ `52b6fdf58ab8ed7b1063734cf11b26ab48a86d31` |
| Measured | 2026-12-03, from refreshed local Git objects |
| Host | none used; only Git plumbing, no server, browser, build or test run |

## Method

Each row was produced by Git itself, not by reading a branch name:

- **Tip** — the SHA from `git ls-remote --heads origin`, verified with `git cat-file -e <sha>^{commit}`.
  (The local clone has remote-tracking refs only, so `rev-parse refs/heads/X` echoes the argument instead of
  resolving; the `ls-remote` SHA is the authority.)
- **Merge-base** — `git merge-base main <tip>`, abbreviated to 10 hex characters. Full names are one
  `git merge-base` call away, and the tip column carries the full 40.
- **Ahead / behind** — `git rev-list --left-right --count main...<tip>`: ahead = commits on the branch not in
  main; behind = commits in main not on the branch.
- **Own delivery delta** — diff from the branch's **nearest ancestor head** (its dependency) or from `main`
  when it has none, to the tip. This is deliberately not the diff from main's merge-base: for a long-lived
  head that value includes ancestral work the branch never authored, which would overstate what it owns.
  "Δ" is the commit count of that delta; the file split is by system.
- **Integrability** — `git merge-tree --write-tree main <tip>`, which performs a real merge without touching a
  worktree. `clean` means the merge produces a tree; `conflicts` names the paths Git reported.
- **Sim / save / hash** — whether the delta touches `sim.js`, a save module, `reference/` paths, a
  `SHA256SUMS` manifest, or code that names a frozen hash constant. This marks the surface; it is not a
  byte-level audit of every frozen value (see Limitations).

## Legend

| Class | Meaning |
|---|---|
| **authoritative simulation** | carries or changes the deterministic world/save authority |
| **derived presentation** | changes what is drawn or surfaced from records; no authority change |
| **harness-evidence** | test harness, verification, audit or documentation/evidence artifact; no product behaviour |
| **experimental** | research prototype or candidate that was not adopted |
| **superseded** | fully incorporated into main, or replaced by a named successor head |

`hash/ref artifacts` = the delta adds or edits `reference/` material or a checksum manifest. It does not by
itself mean a frozen reference hash was rewritten.

**Archive candidate** means "safe to mark historical / read-only". It is not a deletion proposal: nothing on
origin was deleted or renamed, and deleting history is not part of this map.

## Relationship to INTEGRATION-COMPATIBILITY-001 (`52b6fdf`)

`52b6fdf` analyses ~40 **selected pins** and asks whether their source contracts can be combined: host
lifecycle, coordinate/identity contracts, renderer ownership, save/persistence authority. It is the right
place for the *architectural* answer and this document does not repeat it.

This map adds what that study did not have: **coverage of all 66 heads**, a per-head merge-base and
ahead/behind count against `main@5011a3c`, the branch's own delivery delta rather than its whole ancestry, the
resolved dependency edge, the exact merge-conflict paths, and an archive disposition. Where the two agree,
the class and the integrability claim below are consistent with `52b6fdf`'s slice analysis; where this map
adds detail (conflict paths, dependency edges), it is marked as measured here.

---

## The table

Every remote head appears once. Rows are sorted by branch name so the table can be audited directly against
`git ls-remote --heads origin`.

| Branch | Tip | Merge-base | Ahead / behind | Own delivery delta | Class | Sim / save / hash | Integrability with main | Archive candidate |
|---|---|---|---|---|---|---|---|---|
| `aod-001/surfaces` | `15906d9d6eabf4a82be04e2616980b7f793bd9ab` | `be6c61002f` | 85 / 2 | Δ15 · 63 files · docs:34 spike2:18 tests:11 · from m6-edge-01-continuity | derived presentation | hash/ref artifacts | clean — merge | no — current surface carrier (also carries later AOD-002 modules, see 52b6fdf) |
| `audit/acceptance-state-001` | `b5c6c637efdb193e9cbf2a1fe22ed1286e95bdcb` | `5011a3cdb8` | 1 / 0 | Δ1 · 8 files · docs:8 · from main | harness-evidence | hash/ref artifacts | clean — fast-forward | no — current acceptance ledger |
| `audit/hyper-audit-002-freebuff` | `7bf0ba326a89eed8b5d22cdde813c18309002c29` | `5011a3cdb8` | 7 / 0 | Δ7 · 97 files · docs:97 · from main | harness-evidence | hash/ref artifacts | clean — merge | yes — audit evidence, no unique code |
| `audit/sim-investigation-001` | `1a5fecea7ee0dd65378434b289b9fd7fb8a5731f` | `5011a3cdb8` | 1 / 0 | Δ1 · 4 files · docs:4 · from main | harness-evidence | hash/ref artifacts | clean — fast-forward | no — current sim investigation (archives analysis; modifies no `sim.js`) |
| `boot-001-frame-init` | `860d341fd8652eb2624597f12927386c6b363777` | `860d341fd8` | 0 / 12 | — (merged into main) | superseded | — | n/a — ancestor of main | yes — fully merged into main |
| `codex/aod-002-audit-01` | `ff9542b538adcaedac605cf3825e98d1d6028f51` | `5011a3cdb8` | 5 / 0 | Δ5 · 42 files · docs:42 · from main | harness-evidence | — | clean — merge | yes — audit evidence |
| `codex/baseline-001-attribution` | `91170885a483f65e630752e467c3bb6316f83b63` | `5011a3cdb8` | 2 / 0 | Δ2 · 17 files · docs:17 · from main | harness-evidence | — | clean — merge | yes — historical evidence |
| `codex/codex-004-induction` | `a71f8739870f88470f8d679cb1ace2482a0f1eb8` | `5011a3cdb8` | 1 / 0 | Δ1 · 46 files · docs:46 · from main | harness-evidence | — | clean — merge | yes — historical evidence |
| `codex/codex-007-qualification` | `26601a059d665275c79d50df8bd7550805a38f49` | `5011a3cdb8` | 6 / 0 | Δ1 · 5 files · tests:3 docs:2 · from codex/env-001-runner | harness-evidence | — | clean — merge | yes — historical evidence |
| `codex/collab-001-m1-evidence` | `964cff5b22d74248ca98bdf895145de7a943562d` | `89619e2a5a` | 7 / 22 | Δ7 · 21 files · docs:16 core-ui:2 tests:1 other:1 ci:1 · from main | harness-evidence | — | clean — merge | yes — historical evidence |
| `codex/env-001-runner` | `4427a6b22d1a9976ce71955764d0af7ac42e8f71` | `5011a3cdb8` | 5 / 0 | Δ5 · 22 files · docs:13 tests:9 · from main | harness-evidence | hash/ref artifacts | clean — merge | no — unique test harness, not in main |
| `codex/m5-r2-verification` | `8f3b86b0b65f27574b43d3426143eb763e34895b` | `be6c61002f` | 18 / 2 | Δ8 · 103 files · docs:68 tests:25 core-ui:10 · from visual-005-m4-planetary-immersion | harness-evidence | — | clean — merge | yes — evidence for M5 R2 |
| `codex/m6-edge-01-r1-retest` | `22f9473ca94a180949348ce5634f64d6e6d23579` | `be6c61002f` | 68 / 2 | Δ11 · 82 files · docs:76 spike2:4 tests:2 · from m6-spike2-candidate-5 | superseded | hash/ref artifacts | clean — merge | yes — superseded by r31-retest |
| `codex/m6-edge-01-r2-retest` | `b35385b3b052c16b1f46b885348dcce5c8e201ce` | `be6c61002f` | 69 / 2 | Δ12 · 91 files · docs:84 spike2:4 tests:3 · from m6-spike2-candidate-5 | superseded | hash/ref artifacts | clean — merge | yes — superseded by r31-retest |
| `codex/m6-edge-01-r3-retest` | `2c38a57e89cd608d092f588323bbda0d641d0ff0` | `be6c61002f` | 70 / 2 | Δ13 · 106 files · docs:98 tests:4 spike2:4 · from m6-spike2-candidate-5 | superseded | hash/ref artifacts | clean — merge | yes — superseded by r31-retest |
| `codex/m6-edge-01-r31-retest` | `78a5c7198bcf77d4eb3b6ba6ce189622f1c983ca` | `be6c61002f` | 72 / 2 | Δ2 · 51 files · docs:51 · from m6-edge-01-continuity | harness-evidence | hash/ref artifacts | clean — merge | yes — latest retest record; evidence only |
| `codex/m6-independent-b27450c` | `a5d4f61edade87bf9c998e1d5b80a68a12a014de` | `be6c61002f` | 68 / 2 | Δ11 · 90 files · docs:86 spike2:3 tests:1 · from m6-spike2-candidate-5 | harness-evidence | hash/ref artifacts | clean — merge | yes — independent verification record |
| `codex/perf-003-bottleneck-isolation` | `a6f32e2b357f3498541c19bbe79b65bcf7718c86` | `be6c61002f` | 13 / 2 | Δ1 · 15 files · docs:15 · from codex/perf-003-native-experiment | harness-evidence | hash/ref artifacts | **conflicts** —  (CI only) | yes — native evidence archive |
| `codex/perf-003-bounded-construction` | `dac73bb7f279e900d7db841d4ed2dd69589c78ef` | `2b21e91bb0` | 8 / 5 | Δ4 · 150 files · docs:143 core-ui:4 tests:3 · from codex/perf-003-closeup-staged | experimental | hash/ref artifacts | clean — merge | yes — superseded by candidate6 line |
| `codex/perf-003-candidate6` | `bdee60ff5016fcdbda4f1fb33051a7af7f27db60` | `2b21e91bb0` | 9 / 5 | Δ1 · 9 files · docs:6 core-ui:2 tests:1 · from codex/perf-003-bounded-construction | experimental | — | clean — merge | no — latest PERF candidate, unresolved |
| `codex/perf-003-closeup-geometry-reuse` | `a5c555e0eadd26b3afdc95674ab4a9727cd0f273` | `2b21e91bb0` | 8 / 5 | Δ8 · 99 files · docs:94 core-ui:3 tests:1 ci:1 · from main | experimental | hash/ref artifacts | clean — merge | yes — superseded by candidate6 line |
| `codex/perf-003-closeup-staged` | `318e524a8afec0f6492b125a8e114973981197b8` | `2b21e91bb0` | 4 / 5 | Δ4 · 147 files · docs:142 core-ui:3 tests:1 ci:1 · from main | experimental | hash/ref artifacts | clean — merge | yes — superseded by candidate6 line |
| `codex/perf-003-cpu-landing` | `1db0ac3c4c92f6d5b5b7bf1d8e412d59c90f87da` | `be6c61002f` | 5 / 2 | Δ3 · 10 files · docs:9 ci:1 · from perf-003-attribution-landing | harness-evidence | — | clean — merge | yes — CI evidence |
| `codex/perf-003-cpu-throttle` | `2ca93a2bfbc8e5cb3d171be2871c7b0f42bebd31` | `be6c61002f` | 12 / 2 | Δ1 · 9 files · docs:8 ci:1 · from perf-003-attribution | harness-evidence | — | **conflicts** —  (CI only) | yes — CI evidence |
| `codex/perf-003-experiment-2-evidence` | `ecedfe81af4063d47810ad6575c07e62efa2e8d4` | `be6c61002f` | 8 / 2 | Δ1 · 5 files · docs:5 · from codex/perf-003-provenance | harness-evidence | — | **conflicts** —  (CI only) | yes — evidence archive |
| `codex/perf-003-first-submission` | `b7795f2f70c61cc01f31134c22690dde701fa5e6` | `2b21e91bb0` | 5 / 5 | Δ1 · 104 files · docs:104 · from codex/perf-003-closeup-staged | experimental | hash/ref artifacts | clean — merge | yes — superseded first submission |
| `codex/perf-003-native-experiment` | `c26656bd5223b9c81426b0be210f035ed42db93e` | `be6c61002f` | 12 / 2 | Δ4 · 60 files · docs:60 · from codex/perf-003-native-qualification | harness-evidence | — | **conflicts** —  (CI only) | yes — native experiment archive |
| `codex/perf-003-native-qualification` | `0c1b72f998228b97fdb810364f808be33daff66b` | `be6c61002f` | 8 / 2 | Δ1 · 11 files · docs:11 · from codex/perf-003-provenance | harness-evidence | — | **conflicts** —  (CI only) | yes — environment qualification archive |
| `codex/perf-003-provenance` | `1fb2447be05876b16b6efcc019c0d823f5224bcb` | `be6c61002f` | 7 / 2 | Δ2 · 9 files · docs:8 ci:1 · from codex/perf-003-cpu-landing | harness-evidence | hash/ref artifacts | **conflicts** —  (CI only) | yes — provenance evidence |
| `codex/perf-003-registration` | `e440d68100ebfb1e0fc261e2c9c391b18e471808` | `e440d68100` | 0 / 1 | Δ0 · 0 files · from main | superseded | — | n/a — ancestor of main | yes — fully merged into main |
| `codex/perf-003-shader-readiness` | `618f139a3f6d6a2e3c4e7ffbaf03ac8434243599` | `2b21e91bb0` | 7 / 5 | Δ3 · 112 files · docs:107 core-ui:3 tests:2 · from codex/perf-003-closeup-staged | experimental | hash/ref artifacts | clean — merge | yes — superseded by candidate6 line |
| `codex/qa-001-browser-artifacts` | `c1fe5080cc96a3ab1ab9191b5cb3220e9baf733e` | `be6c61002f` | 28 / 2 | Δ18 · 165 files · docs:128 tests:28 core-ui:9 · from visual-005-m4-planetary-immersion | harness-evidence | — | clean — merge | yes — QA evidence archive |
| `codex/research-audit-archives` | `8f89c381e4f74795875de64e2eceed4920ba165e` | `5011a3cdb8` | 3 / 0 | Δ3 · 66 files · docs:66 · from main | harness-evidence | hash/ref artifacts | clean — merge | yes — byte-verification archive |
| `codex/visual005-r2-verification` | `d2cf0c79a65835aa619116b8d8f0b7a1408c4a4c` | `5011a3cdb8` | 5 / 0 | Δ5 · 55 files · docs:50 tests:2 core-ui:2 other:1 · from main | harness-evidence | — | clean — merge | yes — evidence |
| `codex/visual005-r3-verification` | `9061d131b3aca4433696c5b52011d3de76ff49d3` | `5011a3cdb8` | 7 / 0 | Δ2 · 30 files · docs:30 · from visual-005-living-atlas-interface | harness-evidence | — | clean — merge | yes — evidence |
| `codex/wp03c-independent` | `675fb37f7656a22705ce891d4b222e0fd773c045` | `5011a3cdb8` | 2 / 0 | Δ1 · 27 files · docs:27 · from handoff/codex-004-r3-harness | harness-evidence | hash/ref artifacts | clean — merge | yes — independent WP-03c evidence |
| `director/claude-001-induction` | `ebb9be26ce60c7a0426b4b72face6e0c211c6475` | `5011a3cdb8` | 10 / 0 | Δ10 · 65 files · docs:65 · from main | harness-evidence | — | clean — fast-forward | no — active director record |
| `docs/player-001` | `61fccaff7c77342c2e4af3c40f26e8b5c3bf87d6` | `5011a3cdb8` | 1 / 0 | Δ1 · 1 files · docs:1 · from main | harness-evidence | — | clean — merge | no — unique PLAYER-001 specification, not in main |
| `handoff/codex-004-r3-harness` | `1092da2a4704d3d9c2f586fda9efd632877a1958` | `5011a3cdb8` | 1 / 0 | Δ1 · 6 files · docs:6 · from main | harness-evidence | hash/ref artifacts | clean — merge | yes — handoff harness archive |
| `m6-edge-01-continuity` | `d08d5b1df2672049b90375ad86343599c57ffa41` | `be6c61002f` | 70 / 2 | Δ13 · 64 files · docs:56 tests:4 spike2:4 · from m6-spike2-candidate-5 | derived presentation | — | clean — merge | no — current terrain reference (R3.1) |
| `m6-rep-01-stable-anchors` | `c3dabc9172a9cb0662c2fded9e6e669fe8f93c98` | `be6c61002f` | 74 / 2 | Δ4 · 45 files · docs:38 tests:4 spike2:3 · from m6-edge-01-continuity | derived presentation | — | clean — merge | no — identity-anchor contract still open |
| `m6-spike-0` | `0e58607da5ad399f8e8692099e3d1074bc7ee3ed` | `be6c61002f` | 29 / 2 | Δ4 · 13 files · other:6 docs:5 tests:2 · from visual-006-m5-living-planet | superseded | — | clean — merge | yes — superseded by m6-spike-1 |
| `m6-spike-1` | `ee3d925c02778514c01f4d7f5513443b5d585ba0` | `be6c61002f` | 34 / 2 | Δ5 · 21 files · other:17 docs:3 tests:1 · from m6-spike-0 | superseded | — | clean — merge | yes — superseded by m6-spike-2 |
| `m6-spike-2` | `82c33dd828efb957d33e2e9e399a434f36539a12` | `be6c61002f` | 39 / 2 | Δ5 · 73 files · spike2:65 docs:4 tests:3 other:1 · from m6-spike-1 | experimental | save: adds spike2/storage.js | clean — merge | yes — spike-local save module, superseded by candidate-5 |
| `m6-spike-2-5-scale` | `2358ab31d3f272845286ccb60cb6a85f4cf4d496` | `be6c61002f` | 98 / 2 | Δ41 · 101 files · docs:97 spike2:3 tests:1 · from m6-spike2-candidate-5 | superseded | — | clean — merge | yes — superseded by R3.1 |
| `m6-spike2-candidate-5` | `4eae46f3038c96e2a37bd3a61dcf5859a23d6070` | `be6c61002f` | 57 / 2 | Δ18 · 123 files · docs:97 spike2:18 tests:8 · from m6-spike-2 | superseded | — | clean — merge | yes — superseded by R3.1 for continuity |
| `main` | `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5` | `5011a3cdb8` | 0 / 0 | Δ0 · 0 files · from main | authoritative simulation | sim: owns sim.js | n/a — ancestor of main | no — canonical |
| `onboarding-handbook` | `a9125d8d81aa378033219822fb0dece047bf9f59` | `5011a3cdb8` | 2 / 0 | Δ2 · 3 files · docs:3 · from main | harness-evidence | — | clean — merge | no — handbook, not superseded |
| `onboarding/current-status` | `e0ab5eb8d13201ebe2e9e5cd4fa1635b9212034b` | `5011a3cdb8` | 8 / 0 | Δ6 · 2 files · docs:2 · from onboarding-handbook | harness-evidence | — | clean — merge | no — current onboarding status |
| `perf-003-attribution` | `1c9c397ff56df1a1101e2ec0474600b7c00427cf` | `be6c61002f` | 11 / 2 | Δ9 · 7 files · docs:6 ci:1 · from perf-003-terrain-identity | harness-evidence | — | **conflicts** —  (CI only) | yes — CI evidence, conflicts with main |
| `perf-003-attribution-landing` | `ea3b01c0c362b9d630145063a09b19398b77287e` | `be6c61002f` | 2 / 2 | Δ2 · 1 files · ci:1 · from main | harness-evidence | — | **conflicts** —  (CI only) | yes — CI landing only |
| `perf-003-terrain-identity` | `a9d75b924e6602fe9e5c09b7ac4ebace2fd5674b` | `be6c61002f` | 2 / 2 | Δ2 · 6 files · tests:2 docs:2 core-ui:1 ci:1 · from main | harness-evidence | — | clean — merge | yes — diagnostic investigation |
| `research/archival-2026-12-02` | `606f5627dbb7df8dacc89903009be876c318a1e5` | `5011a3cdb8` | 2 / 0 | Δ2 · 2 files · docs:2 · from main | harness-evidence | — | clean — merge | yes — archival output |
| `research/integration-compatibility-001` | `52b6fdf58ab8ed7b1063734cf11b26ab48a86d31` | `5011a3cdb8` | 2 / 0 | Δ2 · 20 files · docs:20 · from main | harness-evidence | hash/ref artifacts | clean — merge | no — extends this map |
| `research/player-002-artistic-direction` | `0ce9be2919a489df642f4fc0f399020f5d733f41` | `5011a3cdb8` | 1 / 0 | Δ1 · 9 files · docs:9 · from main | harness-evidence | — | clean — merge | no — current research package |
| `research/vis-lab-001-preparation` | `2d3eff3263f186a33aee50ba3a2568f1be7a39d0` | `5011a3cdb8` | 2 / 0 | Δ1 · 8 files · docs:8 · from research/player-002-artistic-direction | harness-evidence | — | clean — merge | no — current research package (implementation held) |
| `research/world-persistence-001` | `9fc50d027d0d5551da096514e1291275f915f4d1` | `5011a3cdb8` | 1 / 0 | Δ1 · 7 files · docs:7 · from main | experimental | hash/ref artifacts | clean — merge | yes — R1 archive, no root changes |
| `research/world-persistence-001-r2` | `48e0e7250ff97effac6657ec0fda0ec53c810173` | `5011a3cdb8` | 1 / 0 | Δ1 · 10 files · docs:10 · from main | experimental | hash/ref artifacts | clean — merge | yes — R2 archive |
| `research/world-persistence-001-r3` | `2f4ec70babde8c58ddf6e5a6dac229b9e84b82cc` | `5011a3cdb8` | 1 / 0 | Δ1 · 18 files · docs:18 · from main | experimental | hash/ref artifacts | clean — merge | yes — R3 archive |
| `research/world-persistence-001-r4` | `ee0c6c8eb03e928f87e3b4f0902c2ebee09eb74f` | `5011a3cdb8` | 1 / 0 | Δ1 · 13 files · docs:13 · from main | experimental | hash/ref artifacts | clean — merge | yes — R4 archive |
| `research/world-persistence-001-r5` | `244ee78715fdac65d61171f692bdc8af02de307d` | `5011a3cdb8` | 1 / 0 | Δ1 · 23 files · docs:23 · from main | experimental | hash/ref artifacts | clean — merge | yes — R5 archive, latest |
| `visual-003-m2-cosmic-exploration` | `982d5c8e8ea6a8ec21b3486eb259b872524c324e` | `be6c61002f` | 5 / 2 | Δ5 · 33 files · docs:19 core-ui:7 tests:6 ci:1 · from main | derived presentation | — | clean — merge | no — M2 carrier |
| `visual-004-m3-living-worlds` | `f20f36f8a0132b0aefb69665e06b51bb28b2a927` | `be6c61002f` | 7 / 2 | Δ2 · 19 files · docs:9 core-ui:7 tests:3 · from visual-003-m2-cosmic-exploration | derived presentation | — | clean — merge | no — M3 carrier |
| `visual-005-living-atlas-interface` | `810af9c3d999968911fcbd886d040f8771bbeb72` | `5011a3cdb8` | 5 / 0 | Δ5 · 37 files · docs:31 tests:3 core-ui:2 other:1 · from main | derived presentation | — | clean — merge | no — Atlas carrier |
| `visual-005-m4-planetary-immersion` | `188a49640f0fa012e392afed986a2ebaeac051ec` | `be6c61002f` | 10 / 2 | Δ3 · 18 files · docs:11 core-ui:5 tests:2 · from visual-004-m3-living-worlds | derived presentation | — | clean — merge | no — M4 carrier |
| `visual-006-m5-living-planet` | `13f407ca6f6ebe1e5cec0d5fe1871afd8dea84d2` | `be6c61002f` | 25 / 2 | Δ15 · 52 files · docs:30 core-ui:15 tests:7 · from visual-005-m4-planetary-immersion | derived presentation | — | clean — merge | no — M5 carrier |
| `wp-03c-r3` | `81e09358ea9acc7e5ddfe619ad2a3bcb1deba060` | `be6c61002f` | 90 / 2 | Δ5 · 33 files · docs:28 spike2:4 tests:1 · from aod-001/surfaces | superseded | — | clean — merge | yes — superseded by R4 |
| `wp-03c-r4` | `8e5c3897be54ff372627a2713055876926bcd64a` | `be6c61002f` | 91 / 2 | Δ1 · 10 files · spike2:6 other:2 docs:2 · from wp-03c-r3 | superseded | — | clean — merge | yes — superseded by R5 |
| `wp-03c-r5` | `18b5653d98a795f42f05fce1af07d10721cec16f` | `be6c61002f` | 93 / 2 | Δ2 · 25 files · other:17 spike2:7 docs:1 · from wp-03c-r4 | experimental | hash/ref artifacts | clean — merge | no — current diagnostic reference |
---

## What the map shows

**Authority is concentrated in one head.** Of 69 heads, exactly one — `main` at `5011a3cdb8` — carries the
canonical `sim.js` and is classified authoritative simulation. **No head's delivery delta modifies root
`sim.js`** — including `audit/sim-investigation-001`, which archives an analysis and modifies no code. That is the
strongest safety fact in this map: the branch population is presentation, evidence and
experiment, not competing simulation authority.

**One head touches a save module, and it is spike-local.** `m6-spike-2` at `82c33dd828` *adds*
`spike2/storage.js` (status `A`, verified with `git diff --name-status` against its base `m6-spike-1`). It is
an experimental M6 head, already superseded by `m6-spike2-candidate-5` and then by R3.1. No head modifies the
canonical save contract. `m6-spike2-candidate-5` merely mentions migration in a comment in `spike2/scale.js`;
that is not a schema change and is not counted as one.

**Integrability is almost entirely clean: 58 clean, 8 conflicts, and 3 not applicable because they are already
merged into main or are main itself.** All eight
conflicts are the same file — `.github/workflows/perf-003-attribution.yml` — and all eight heads are PERF-003
workflow/evidence branches. The cause is structural, not semantic: `main` is the merge of `be6c6100` (first
parent) and `e440d681` (perf-003 registration, second parent). Branches still based on `be6c6100` that also
edit that workflow file conflict with the registered version, while every product-code branch merges cleanly.

**The graph has two trunks and one small subtree.**
- 32 heads have merge-base `be6c61002f` — the pre-merge first parent. This is the whole VISUAL → M4 → M5 → M6
  line plus AOD/WP-03c and the PERF branches: the largest single family.
- 28 heads have merge-base `5011a3cdb8` — direct children of main: documentation, onboarding, research
  packages, verification archives and the three heads pushed during this work.
- 6 heads sit on `2b21e91bb0` (the M1 + BOOT merge), the PERF candidate line.
- Three heads have unique merge-bases: `e440d681` (perf-003-registration), `89619e2a` (collab M1 evidence),
  `860d341f` (BOOT).

**Most of the repository is evidence, not product.** 36 heads are harness-evidence, 13 experimental, 11
superseded, 8 derived presentation, 1 authoritative simulation. The working product surface is carried by the
eight presentation heads plus main; everything else is verification, archives or dead ends.

**Most heads are small.** 44 add fewer than five commits, and only 23 touch ten files or fewer. The substantial carriers are narrow:
`m6-spike-2-5-scale` (98 ahead, Δ41 over candidate-5), `wp-03c-r5` (93 ahead, Δ2 over R4), `aod-001/surfaces`
(Δ15 over R3.1) and `m6-rep-01-stable-anchors` (Δ4 over R3.1).

**Dependency chains are real and mostly linear.** `visual-003 → visual-004 → visual-005-m4 → visual-006-m5 →
m6-spike-0 → m6-spike-1 → m6-spike-2 → m6-spike2-candidate-5 → m6-edge-01-continuity → m6-rep-01`, and
`aod-001/surfaces → wp-03c-r3 → wp-03c-r4 → wp-03c-r5`. Two documentation heads are also children of another
head rather than of main: `onboarding/current-status` sits on `onboarding-handbook`, and
`research/vis-lab-001-preparation` sits on `research/player-002-artistic-direction`. Merging either child
without its parent would carry unreviewed parent content.

## Anomalies worth a decision

1. **`aod-001/surfaces` is not only surfaces.** Its head at `15906d9d6eab` also carries later AOD-002 modules
   and fauna work, as `52b6fdf` already notes. A review of terrain material alone must take the `eefd5fe`
   slice, not this tip.
2. **Two heads are already inside main.** `boot-001-frame-init` (`860d341fd8`, 12 behind, 0 ahead) and
   `codex/perf-003-registration` (`e440d68100`, 1 behind, 0 ahead) contribute nothing new; their value is
   historical. They are the only zero-cost archive candidates.
3. **Three heads hold unique content that exists nowhere else.** `codex/env-001-runner` adds nine test files
   not in main; `docs/player-001` adds the PLAYER-001 specification; `codex/perf-003-candidate6` is the latest
   PERF candidate and unresolved. Archiving these would strand work, so they are marked `no`.
4. **`wp-03c-r5` is 2 commits behind main.** It is based on `be6c6100`, so any integration replays it over the
   perf-003 registration merge. It merges cleanly today, but the merge-base is not main.
5. **Every conflict is in CI, none in product code.** If the Director wants the PERF workflow branches usable,
   the fix is one file-level reconciliation of `perf-003-attribution.yml`, not eight branch merges.

## Limitations

- **Classification is path- and content-derived** for most rows, refined by reading the delta of the
  consequential heads (M6 chain, WP-03c chain, PERF line, save-touching head). It is not a line-by-line review
  of all 66 deltas, and the class column says what a head *is*, not whether its work is correct.
- **"Own delta" depends on the dependency edge.** Where a head's nearest ancestor head is itself a large
  archive, the delta is small by construction. That is intended — it measures what the head added — but it
  means file counts are not comparable across unrelated rows.
- **The hash/ref column marks a surface, not a mutation.** It flags `reference/` paths, `SHA256SUMS` manifests
  and code naming frozen hash constants. Byte-level verification of frozen values is `8f89c381`'s job and was
  not repeated here.
- **Conflict detection is a merge simulation.** `merge-tree` reports content conflicts for the current tips;
  it does not prove the merged result compiles, runs or respects the contracts in `52b6fdf`.
- **The head set is a snapshot, and the remote is moving.** Three heads (`audit/acceptance-state-001`,
  `audit/sim-investigation-001`, `director/claude-001-induction`) were pushed while this map was being written
  and are included; a head pushed after that is not. Re-run the command below to confirm the count. The one
  head that exists because of this report is `research/branch-map-001`, deliberately not a row.

## What was not done

No merge, rebase, cherry-pick, delete, rename, force-push or retarget. No branch was checked out except to
create this report branch. No browser, dev server, build, test suite or performance measurement was run — the
host was released to Codex at the start of this directive and this work needed none of it.

## Reproduce

```bash
git ls-remote --heads origin | wc -l                       # 66 at measurement time
git rev-list --left-right --count main...<tip>             # ahead / behind
git merge-base main <tip>                                  # merge-base column
git diff --stat <dep-or-main> <tip>                        # own delivery delta
git merge-tree --write-tree main <tip>                     # integrability
```
