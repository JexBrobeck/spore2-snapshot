# Branch dependency graph

## Git ancestry

Nearest selected pins are transitive ancestors. A dash means none of the other selected pins is an ancestor. The [Git inventory](GIT-SOURCE-INVENTORY.md) records immediate parents and comparison merge bases.

| Pin | Exact SHA | Nearest selected Git ancestors |
|---|---|---|
| Canonical | `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5` | M1 + BOOT successor |
| BOOT-001 | `860d341fd8652eb2624597f12927386c6b363777` | VISUAL-002 M1 |
| VISUAL-001 renderer | `6d6bc3e837ba9b53eb7eaa59c3dde7f6e15ea2b4` | — |
| VISUAL-001 final gate | `2e77342d009d7fbc151662ba6df380f97c47cb07` | VISUAL-001 renderer |
| VISUAL-002 M1 | `2caed7592d12c417c87a0affb346bd037c8e2f56` | VISUAL-001 final gate |
| M1 + BOOT successor | `2b21e91bb0c05656c61cf00b2b518e388a6a0550` | BOOT-001 |
| VISUAL-003 M2 | `982d5c8e8ea6a8ec21b3486eb259b872524c324e` | M1 + BOOT successor |
| VISUAL-004 M3 | `f20f36f8a0132b0aefb69665e06b51bb28b2a927` | VISUAL-003 M2 |
| VISUAL-005 M4 | `188a49640f0fa012e392afed986a2ebaeac051ec` | VISUAL-004 M3 |
| VISUAL-006 M5 | `13f407ca6f6ebe1e5cec0d5fe1871afd8dea84d2` | VISUAL-005 M4 |
| Living Atlas R3 | `810af9c3d999968911fcbd886d040f8771bbeb72` | Canonical |
| M6 spike 0 | `0e58607da5ad399f8e8692099e3d1074bc7ee3ed` | VISUAL-006 M5 |
| M6 spike 1 | `ee3d925c02778514c01f4d7f5513443b5d585ba0` | M6 spike 0 |
| M6 spike 2 | `82c33dd828efb957d33e2e9e399a434f36539a12` | M6 spike 1 |
| M6 scale | `2358ab31d3f272845286ccb60cb6a85f4cf4d496` | M6 frozen verifier |
| M6 frozen verifier | `b27450c9613821fc864092cb756d354a7c83bf27` | M6 spike 2 |
| M6 R3.1 | `d08d5b1df2672049b90375ad86343599c57ffa41` | M6 frozen verifier |
| M6-REP-01 | `c3dabc9172a9cb0662c2fded9e6e669fe8f93c98` | M6 R3.1 |
| AOD-002 delivery | `d14fe9545d6a9e8422b0e58719be487a642eeb71` | M6 R3.1 |
| AOD-002 drawable | `fd3deb75bab3c028383d26e2addcf6f3b5860ce4` | AOD-002 delivery |
| AOD-001/surfaces plus WP-03c R2 | `15906d9d6eabf4a82be04e2616980b7f793bd9ab` | AOD-002 drawable |
| WP-03c R3 | `81e09358ea9acc7e5ddfe619ad2a3bcb1deba060` | AOD-001/surfaces plus WP-03c R2 |
| WP-03c R4 | `8e5c3897be54ff372627a2713055876926bcd64a` | WP-03c R3 |
| WP-03c R5 | `18b5653d98a795f42f05fce1af07d10721cec16f` | WP-03c R4 |
| PERF terrain-identity line | `a9d75b924e6602fe9e5c09b7ac4ebace2fd5674b` | M1 + BOOT successor |
| PERF Candidate 1 | `f8f443652e3b893576cba68ce5b07a4062549b4f` | M1 + BOOT successor |
| PERF Candidate 2 corrected | `857332b23fdb8a6b0d64a71ff5006e55fa115dd0` | PERF Candidate 1 |
| PERF Candidate 3 diagnostic | `b7795f2f70c61cc01f31134c22690dde701fa5e6` | PERF Candidate 2 corrected |
| PERF Candidate 4 | `9a2bdc8eb153923cdee5e6c81774c8058256353f` | PERF Candidate 2 corrected |
| PERF Candidate 5 | `dac73bb7f279e900d7db841d4ed2dd69589c78ef` | PERF Candidate 4 |
| PERF Candidate 6 checkpoint | `bdee60ff5016fcdbda4f1fb33051a7af7f27db60` | PERF Candidate 5 |
| ENV-001 | `4427a6b22d1a9976ce71955764d0af7ac42e8f71` | Canonical |
| Persistence R1 | `9fc50d027d0d5551da096514e1291275f915f4d1` | Canonical |
| Persistence R2 | `48e0e7250ff97effac6657ec0fda0ec53c810173` | Canonical |
| Persistence R3 | `2f4ec70babde8c58ddf6e5a6dac229b9e84b82cc` | Canonical |
| Persistence R4 | `ee0c6c8eb03e928f87e3b4f0902c2ebee09eb74f` | Canonical |

## Architectural dependencies

- The M2–M5 sequence builds on globe and CloseUp host contracts. Living Atlas needs compatible view, clock and save behavior. The shared VISUAL-005 label denotes different deliveries.
- The landscape/organism experiments need a consistent coordinate sampler, tile ownership and resource admission. M6-REP addresses anchor identity. R5 addresses fauna generation and validation in the live spike. Use the Git graph to determine what code each inherits, and the compatibility matrix to determine whether its interfaces can be reused.
- PERF candidates address the M1/BOOT successor renderer. Candidate 3 is a diagnostic branch. Its findings can inform later work without being part of the subsequent implementation history. The native and hosted profiling evidence branches are archives. Runner/workflow branches have separate reviewed identities.
- Persistence releases are sibling archives. R2 draws on a pinned AOD/surfaces extract. R4 embeds that extract and reports two distinct population experiments. These are data/contract relationships.

## Evidence and supersession

M6 R3.1 supersedes earlier continuity revisions for the exercised terrain cases. Keep the original experimental targets and historical failures. R5 succeeds R4 for fauna evaluation without making the old captures obsolete as evidence. BOOT R1 supersedes the original startup readiness test and is ancestral to 2b21e91. Later PERF branches do not replace the unchanged comparators. C6 here is the shader follow-up atop C5, not a cold-construction or timing verdict.

Evidence-only or audit-tool tips include codex/visual005-r3-verification at 9061d131b3aca4433696c5b52011d3de76ff49d3, codex/m6-edge-01-r31-retest at 78a5c7198bcf77d4eb3b6ba6ce189622f1c983ca, codex/wp03c-independent at 675fb37f7656a22705ce891d4b222e0fd773c045, and the R4 intake at 8f89c381e4f74795875de64e2eceed4920ba165e. Use the original research archive branch for the package and the intake for byte-verification evidence. Treat evidence tips as evidence references; their checked-out host is not necessarily the tested target.

## Additional boundaries

AOD-001 starts at eefd5fe (surface relief, wetness and life). The named AOD-001/surfaces remote tip is 15906d9 and contains the later AOD-002 modules and fauna work. Review the first surface commit as a slice if evaluating terrain materials alone. The Candidate 5 source change is bc56954 and dac73bb adds matched evidence. Both are on the Candidate 6 path.
