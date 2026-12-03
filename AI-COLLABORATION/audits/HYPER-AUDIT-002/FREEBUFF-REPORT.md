# HYPER-AUDIT-002-F — Implementation and induction readiness

**Author:** Freebuff (developer).
**Date:** 2026-12-03.
**Target:** Claude induction on 2026-12-03.
**Canonical baseline inspected:** `main` = `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`.
**Report branch:** `audit/hyper-audit-002-freebuff` (documentation and evidence only).
**Status:** independent assessment, not an acceptance. No milestone is accepted here.

This report is written under the HYPER-AUDIT-002 restriction: Codex owned the exclusive intensive
execution window while it was prepared. **No browser capture, model suite, performance measurement or
page test was run for this report.** Everything below is source inspection, Git metadata, or evidence
already committed by an earlier session, and each claim is labelled with its verification mode. Where a
question needed execution, it is listed as open rather than answered.

---

## 0. Method and evidence rules

1. **Branches.** Every remote branch was read with `git for-each-ref` and `git ls-tree`; ancestry was
   measured with `git rev-list --count main..branch` and `git merge-base --is-ancestor`. No branch was
   checked out into a shared tree, deleted, rewritten or merged.
2. **Documents.** Registers and handbooks were read from the branch that carries them, because `main`
   is an early snapshot. The applicable branch is named beside each document.
3. **Source.** Camera, materials, HUD, habitat, fixtures and budget were read at `wp-03c-r4`
   (`8e5c3897be54ff372627a2713055876926bcd64a`) and, where the finding predates it, at the Codex
   evidence commit `ff9542b538adcaedac605cf3825e98d1d6028f51`.
4. **Evidence.** The actual R4 pixels and sidecars were copied byte-for-byte into
   `evidence/fauna-r4/` on this branch (6.1 MB, 93 files). Hashes alone were judged insufficient for
   Claude or the auditor to inspect the visual result.
5. **No self-acceptance.** A green suite, a merged branch or a later milestone's existence is not
   treated as acceptance. Where the record says "not accepted", this report repeats it.

---

## 1. Independent assessment

### 1.1 Strongest existing implementations

| Rank | Implementation | Why it is strong | Where |
| --- | --- | --- | --- |
| 1 | **Deterministic simulation core and reference identity** | The world hash `ecec09ef88056d09`, protected decision `D-001` (naming stream separated), split-step bookkeeping, save validation and the ledger are the only places in the repository where "same input, same world" is both designed and regression-guarded. AUD-001/002/004/005 were real architectural fixes, not cosmetic ones. | `main` `5011a3c`; `AUDIT-LEDGER.md` |
| 2 | **WORLD-PERSISTENCE-001 R2 settlement bridge** | A read-only bridge that reproduces 27/27 checks against a settled extract, with projection evidence, a source map, explicit non-goals and checksums. It is the cleanest research artefact in the repository: it states what it does not prove. | `48e0e725`; `AI-COLLABORATION/research/WORLD-PERSISTENCE-001-R2/` |
| 3 | **Single-sourced pure modules in M6-REP-01 and R4** | `fauna-budget.js` (`planFrame` with a strict policy string), `fauna-inspect.js` (five-state visibility verdict), `fauna-record.js` (validated fixture descriptors), `fauna-habitat.js` (swept validator) and the M6 stable-anchor work replace duplicated literals with one authority and discriminating tests. This is the correct direction for a codebase this size. | `wp-03c-r4`; `m6-rep-01-stable-anchors` `c3dabc9` |
| 4 | **Evidence discipline in the R3/R4 fauna record** | Failed frames are preserved, the negative occlusion control was fixed twice rather than accepted when it silently passed, the aquatic family is reported as unverified rather than faked, and the R4 record says "not accepted" in its title. | `wp-03c-r3` `81e0935`; `wp-03c-r4` `8e5c389` |
| 5 | **R4 inspection camera** | The R3 ray was wrong in three independent ways (coordinate space, occluder set, null-means-visible). R4 fixes all three and makes the verdict a five-state function with a camera-volume clearance test and a required negative control. This is the strongest single correction in the repository. | `spike2/live/main.js`; `fauna-inspect.js` |

### 1.2 Most consequential remaining defects

1. **The browser-execution gap is still open and it blocks every visual acceptance.** AUD-010 has been
   open since 2026-11-29: the model tier runs, the page tier does not in this workspace (renderer
   segfault), and the M5 register still lists 26 page checks as Codex's. Every "conditional" or
   "submitted" visual status rests on that missing run.
2. **Two renderers, one of which is not canonical.** The canonical game is the 2D root (`index.html`,
   `game.js`); the visual milestones and fauna are a separate `spike2` Three.js stack. The procedural
   modules are explicitly **not integrated** (`AOD-002` B-4 to B-7 are `QUEUED`). A player who opens
   `main` never sees M2–M6 or fauna; a player who opens `wp-03c-r4/spike2/live` is not playing the
   canonical simulation.
3. **Visual qualification has failed twice for fauna and once for M3-era anatomy.** R4's technical
   gates pass 17/17 qualified views, but the biped reads as a boulder on thin legs, the quadruped as a
   beetle, the hexapod as a flattened blob, and the flyer is partly hidden. Gate pass is not
   credibility. The R4 record correctly refuses acceptance.
4. **Camera, materials and HUD findings from AOD-002 Part 3 are mostly still present.** Of 18
   observations, one is corrected in part (HUD-04 now rejects backward ticks), one is not reproducible
   through the movement API (CAM-03), and the rest remain true of the current source (§6).
5. **The aquatic half of fauna is unverified, and the habitat validator can return a false pass.**
   No reachable site has ground below the water line, so fish and worm were never rendered. Separately,
   a non-finite path point produces `valid: true` with `samples: 0`, and the five-point footprint
   samples only axes, so a diagonal ground break inside the footprint can be missed (§5.4).
6. **Acceptance vocabulary is fragmented.** `AUDIT-LEDGER.md`, `VISUAL-ACCEPTANCE-REGISTER.md`,
   `AOD-002-DEVELOPMENT-REGISTER.md`, `M6-REP-01-OPEN-FINDING.md` and `R5-ACCEPTANCE-CANDIDATE.md` use
   different status scales, different canonical SHAs and different owners. There is no single place a
   collaborator can answer "is this accepted?".

### 1.3 Least polished player-facing surfaces

Source inspection only (no page run); each is a candidate for visual confirmation, not a measured
verdict.

| Surface | Observation | Class |
| --- | --- | --- |
| New-world creation | The start card is rich and has 64 `aria-*` attributes, but no source-level guarantee that generation progress is announced; `lab.js` is lazy-loaded behind a Promise with no visible rejection path at the call site. | usability / loading feedback |
| Navigation | Canonical is a 2D map; `spike2` uses a ground camera whose collision depends on a world `occupied()` predicate that the camera module does not require. A world without it lets the camera walk through obstacles (CAM-01). | defect (integration) |
| Camera controls | `inFront` means "in front of the near plane", not "visible": off-screen and beyond-far points report `true` (CAM-04). Any UI that reads it as visibility will be wrong. | defect (API semantics) |
| Tooltips and terminology | `title=` is used on non-focusable containers (energy HUD, copy button); keyboard users cannot reach those explanations. | accessibility improvement |
| Loading feedback | No build step and no asset manifest; first paint depends on many sibling scripts. `document.readyState === 'loading'` is handled, but slow/failed script loads have no user-facing text. | usability improvement |
| Observation panels | The procedural HUD model rejects `fungus` as a focus kind (HUD-01), so the richest kingdom cannot be inspected in the panel that was built for it. | defect |
| Lineage inspection | Plant/fungi lineage exists in `spike2`; canonical lineage inspection is the 2D panel. They do not share a record shape, so "lineage" means two different things depending on the page. | architectural duplication |
| Save/load feedback | This is the best-handled surface: loading warns that it replaces the world, autosaves first, and reports neutralised markup. | strength |
| Error messages | No `alert()`/`confirm()` in root scripts (good), but several pure modules throw on invalid input (`hud.js`, `planFrame`) and the page call sites were not inspected for catches. | open |
| Keyboard accessibility | 64 `aria-*` attributes and focus handling were added in M5 R3 (`573ab7e`); the canonical page's focus order was not tested here. | unverified |
| Narrow-screen layouts | Media queries at 460/640/899 px exist in the stylesheet; the M5 register records a narrow-screen control. No current screenshot was taken. | unverified |
| Visual coherence | Canonical 2D and `spike2` 3D share neither palette nor camera language; switching branches changes the game's look entirely. | architectural |
| Recorded vs generated state | The M5 register and `fauna-record.js` are explicit that fixtures are `derived-fixture`; the UI does not always carry that label into the player's view. | presentation risk |

### 1.4 Architectural duplication

- **Two worlds.** `main`'s `game.js`/`cells.js` 2D planet and `spike2`'s `planet.js`/`tilestream.js`
  streamed 3D planet are independent implementations of geography, scale and biome. They agree on
  intent, not on code.
- **Two tile paths.** `m6-spike-1`'s `SpikeStream`/`tilestream.js` ranks and measures tiles but cannot
  change build order (`B-5` queued); `spike2/live/main.js` builds its own ring directly.
- **Two HUDs.** `spike2/procedural/hud.js` is a pure model; `main`'s DOM HUD is separate. The model's
  findings (no fungus focus, no notice cap) therefore do not automatically affect the canonical HUD.
- **Settlement identity.** `buildings.js:912` and `society.js:451` replace arrays outright; M7's
  placement audit measured one new house moving all eight existing houses (up to 231 px) and losing
  6/8 records on index re-label. The proposal (explicit `pid` + local coordinates) is written but not
  applied.
- **Evidence duplication.** 23 `codex/*` branches and multiple `renders/` trees preserve overlapping
  captures. This is honest but expensive: the same milestones are re-verified per revision, and there
  is no index that says which capture is authoritative.

### 1.5 Incomplete integration

`AOD-002-DEVELOPMENT-REGISTER.md` (on `origin/m6-spike-2-5-scale`) is explicit: B-4 (`flora`/`fungi`/
`rig` in `main.js`), B-5 (tilestream as ordered admission input), B-6 (camera and materials in
`main.js`) and B-7 (HUD model in the real panel) are **QUEUED**. Only the procedural harness page and
the isolated `spike2/live` page consume them. This is the single largest gap between "implemented" and
"playable".

### 1.6 Technical debt

- `spike2/live/main.js` is a ~2,500-line monolith carrying inspection, fixtures, contact, budget,
  residency, HUD hooks and capture hooks. R4 added pure modules, but the page still owns orchestration
  and several literals.
- Magic constants with no single authority: land threshold `0.4 m`, water line `0`, air clearance
  `0.5 m`, budget caps and matrix cap `4000` are spread across modules and reports.
- `tests/serve.js` is Codex-owned; the page tier cannot be run by the developer without violating that
  ownership.
- A 21 MB archive zip is carried in the repository history, which makes clones expensive for an
  induction session.
- Evidence lives outside Git (`visual-r4/`), so preserving it requires a manual durable transfer —
  exactly the failure this audit was asked to prevent.

### 1.7 Misleading or stale documentation

| Document | Staleness | Risk |
| --- | --- | --- |
| `AI-COLLABORATION/AUDIT-LEDGER.md` | "Last updated 2026-11-29"; canonical named as `be6c610`; statuses predate all visual/M6 work | A reader concludes the ledger is current when 30+ later commits are unrepresented |
| `VISUAL-ACCEPTANCE-REGISTER.md` | Says "Canonical: main = be6c610"; main is `5011a3c` | Acceptance ancestry table is one merge behind |
| `AOD-002-DEVELOPMENT-REGISTER.md` | Session head `fd3deb7`; branch `aod-001/surfaces` is now `15906d9` (85 ahead of main) | Status table omits the latest R4/live integration |
| `ONBOARDING.md` (`a9125d8`) | No canonical SHA, no current blockers, no playable-target list, no Claude start instructions | The document an incoming collaborator needs is the least current one |
| `AI-COLLABORATION/README.md` | Lists "Playtest AI (Claude, from Thursday)" but no authority boundary beyond the charter | Ambiguity between playtest charter and delegated direction |

### 1.8 Where the development strategy is inefficient

1. **Verification is serialised behind one host.** Browser evidence is the bottleneck for every visual
   milestone, yet the project keeps producing new visual revisions before the page tier is closed.
2. **Acceptance is re-litigated per revision.** Codex re-verifies R1, R2, R3, R3.1 of the same item
   (M6-EDGE-01 has four retest branches). A single cumulative acceptance record with revision deltas
   would cost less and be easier to audit.
3. **Evidence is produced faster than it is indexed.** 23 Codex branches, several render trees and two
   research archives have no single manifest that maps claim → SHA → file → mode.
4. **The canonical path is starved.** The most polished work (M2–M6, fauna) is not reachable from
   `main`; induction risks showing Claude a branch rather than the game.

---

## 2. Repository and branch inventory

**49 remote branches** were enumerated. Columns: HEAD (short), parent, commits ahead/behind `main`,
class, and purpose taken from the branch's own head subject. "Ahead/behind" counts commits, not
content: many branches are "behind 2" only because they forked before `main`'s merge commit
`5011a3c` and the PERF-003 registration commit before it.


### 2.1 What the inventory establishes

- **Canonical is one branch.** `main` = `5011a3c` is the only branch that is an ancestor of everything
  intended for production; `codex/perf-003-registration` (`e440d681`) is its immediate pre-merge
  content (0 ahead, 1 behind).
- **The largest family is independent evidence.** 23 of 49 branches are `codex/*`, almost all
  one-to-five commits of archived observations. They are evidence, not implementation; none should be
  presented to Claude as a build.
- **The visual lineage is linear but not merged.** M1 evidence → M2 `982d5c8` → M3 `f20f36f` → M4
  `188a496` → M5 `13f407c` → M6 `0e58607`/`ee3d925`/`82c33dd`. No visual branch contains a merge from
  another; each is a separate stack off the previous.
- **Fauna is its own line.** `wp-03c-r3` `81e0935` → `wp-03c-r4` `8e5c389` is the only fauna
  implementation; `aod-001/surfaces` `15906d9` is the broader procedural integration branch it depends
  on.
- **Research is additive and small.** WPI R1/R2 and the archival branch are three single-commit
  branches off `main`; they do not modify game code.
- **Docs-only branches exist and are legitimate.** `onboarding-handbook` `a9125d8` and
  `docs/player-001` `61fccaf` add documentation only; `handoff/codex-004-r3-harness` `1092da2a` adds
  the byte-identical R3 harnesses.

### 2.2 Smallest coherent induction set

| Need | Branch | SHA | Why |
| --- | --- | --- | --- |
| Canonical gameplay | `main` | `5011a3c` | The only production-intended build; 2D simulation, saves, lineage |
| Living Atlas interface | `visual-005-living-atlas-interface` | `810af9c3` | The observation/atlas UI Claude is most likely to review |
| Cosmic and planetary exploration | `visual-003-m2-cosmic-exploration` + `visual-005-m4-planetary-immersion` | `982d5c8e` / `188a4964` | Two distinct visual capabilities; M4 depends on M3 R2 |
| Continuous terrain (M6) | `m6-spike-2` (3D) and `m6-spike-1` (stable 2D) | `82c33dd8` / `ee3d925c` | Spike 2 is the visually strongest terrain; Spike 1 is the better-documented baseline |
| Experimental fauna | `wp-03c-r4` | `8e5c3897` | The only corrected fauna inspection/fixture build; explicitly experimental |
| Current status overlay | `onboarding/current-status` (proposed) | new | Documentation successor to `a9125d8`, pending Director approval |

Everything else is either evidence (`codex/*`, `handoff/*`), research (`research/*`), superseded
(`boot-001-frame-init`, behind 12), or a sub-revision of one of the six (`m6-spike-0`,
`m6-spike-2-5-scale`, `m6-spike2-candidate-5`, `m6-rep-01-stable-anchors`, `m6-edge-01-continuity`).
No branch is deleted or consolidated by this report.

| Branch | HEAD | Parent | Ahead / behind main | Class | Purpose (head subject) |
| --- | --- | --- | --- | --- | --- |
| `aod-001/surfaces` | `15906d9d` | `1e8abe8f` | 85 / 2 | implementation | Give live fauna local ecology, stable ids and jointed bodies |
| `boot-001-frame-init` | `860d341f` | `fa362098` | 0 / 12 | implementation | Test that the start screen is initialized, then prove it renders when opened. |
| `codex/aod-002-audit-01` | `ff9542b5` | `d840aae2` | 5 / 0 | evidence | Archive independent camera material and HUD counterexamples |
| `codex/collab-001-m1-evidence` | `964cff5b` | `dadf124c` | 7 / 22 | evidence | docs: archive PERF-002 successor evidence |
| `codex/m5-r2-verification` | `8f3b86b0` | `e2c73082` | 18 / 2 | evidence | docs: hand off R2 pose, worker ordering and observation findings |
| `codex/m6-edge-01-r1-retest` | `22f9473c` | `4cf19e8b` | 68 / 2 | evidence | Archive independent M6 EDGE-01 Revision 1 verification |
| `codex/m6-edge-01-r2-retest` | `b35385b3` | `75b88cd7` | 69 / 2 | evidence | Archive independent M6 EDGE-01 Revision 2 verification |
| `codex/m6-edge-01-r3-retest` | `2c38a57e` | `6aeace78` | 70 / 2 | evidence | Archive nonvacuous M6 Revision 3 geometry and lifecycle checks |
| `codex/m6-edge-01-r31-retest` | `78a5c719` | `47e88855` | 72 / 2 | evidence | Record checksums of published evidence bytes |
| `codex/m6-independent-b27450c` | `a5d4f61e` | `1da38bd1` | 68 / 2 | evidence | Archive M6 traversal and independently observed lifecycle events |
| `codex/perf-003-bottleneck-isolation` | `a6f32e2b` | `c26656bd` | 13 / 2 | evidence | Archive targeted native PERF-003 bottleneck isolation |
| `codex/perf-003-closeup-geometry-reuse` | `a5c555e0` | `51a68c94` | 8 / 5 | evidence | Archive authorized PERF-003 cold-entry split experiment |
| `codex/perf-003-closeup-staged` | `318e524a` | `857332b2` | 4 / 5 | evidence | Archive qualified native staged CloseUp comparison |
| `codex/perf-003-cpu-landing` | `1db0ac3c` | `4705674f` | 5 / 2 | evidence | ci: require descent attribution self-test before PERF-003 |
| `codex/perf-003-cpu-throttle` | `2ca93a2b` | `1c9c397f` | 12 / 2 | evidence | test: apply PERF-003 throttle to both browser targets |
| `codex/perf-003-experiment-2-evidence` | `ecedfe81` | `1fb2447b` | 8 / 2 | evidence | Archive PERF-003 controlled experiment 2 evidence |
| `codex/perf-003-first-submission` | `b7795f2f` | `318e524a` | 5 / 5 | evidence | Archive bounded CloseUp first-submission isolation |
| `codex/perf-003-native-experiment` | `c26656bd` | `0092dfee` | 12 / 2 | evidence | Archive bounded bootstrap recovery and native PERF-003 attribution |
| `codex/perf-003-native-qualification` | `0c1b72f9` | `1fb2447b` | 8 / 2 | evidence | Qualify native Windows environment for PERF-003 |
| `codex/perf-003-provenance` | `1fb2447b` | `c589ae9a` | 7 / 2 | evidence | Freeze PERF-003 sampling boundaries and count distinct frames |
| `codex/perf-003-registration` | `e440d681` | `be6c6100` | 0 / 1 | evidence | ci: register approved PERF-003 manual workflow |
| `codex/perf-003-shader-readiness` | `eaa213c2` | `9a2bdc8e` | 6 / 5 | evidence | Archive bounded shader readiness native comparison |
| `codex/qa-001-browser-artifacts` | `c1fe5080` | `dc1ac0af` | 28 / 2 | evidence | Archive QA-002 independent save-data retest |
| `codex/visual005-r2-verification` | `d2cf0c79` | `a9146b42` | 5 / 0 | evidence | Archive independent VISUAL-005 R2 browser findings |
| `codex/visual005-r3-verification` | `9061d131` | `b3b230c8` | 7 / 0 | evidence | Record checksums of published evidence bytes |
| `docs/player-001` | `61fccaff` | `5011a3cd` | 1 / 0 | implementation | docs: preserve PLAYER-001 player experience design specification |
| `handoff/codex-004-r3-harness` | `1092da2a` | `5011a3cd` | 1 / 0 | evidence | Publish the exact R3 measurement and capture harnesses for Codex |
| `m6-edge-01-continuity` | `d08d5b1d` | `6aeace78` | 70 / 2 | implementation | Make generated detail periodic and repair the seam comparison |
| `m6-rep-01-stable-anchors` | `c3dabc91` | `60532285` | 74 / 2 | implementation | Make membership, area, classification and budget single-sourced |
| `m6-spike-0` | `0e58607d` | `a5a0ad6e` | 29 / 2 | implementation | Merge branch 'visual-006-m5-living-planet' into m6-spike-0 |
| `m6-spike-1` | `ee3d925c` | `0e90218a` | 34 / 2 | implementation | Record the Revision 2 delivery commit in the report and the register |
| `m6-spike-2-5-scale` | `2358ab31` | `45691fe7` | 98 / 2 | implementation | Record WP-03c R2 body, ecology and contact evidence honestly |
| `m6-spike-2` | `82c33dd8` | `18a4256a` | 39 / 2 | implementation | Remove unrelated calibration scratch swept into the R3 commit |
| `m6-spike2-candidate-5` | `4eae46f3` | `8677b6b1` | 57 / 2 | implementation | Report the five-model catalogue correctly and unify the projection scale |
| `main` | `5011a3cd` | `be6c6100` | 0 / 0 | canonical | Merge pull request #1 from JexBrobeck/codex/perf-003-registration |
| `onboarding-handbook` | `a9125d8d` | `795b869c` | 2 / 0 | implementation | Correct the onboarding roles and evidence wording |
| `perf-003-attribution-landing` | `ea3b01c0` | `a1f4be9e` | 2 / 2 | implementation | Make the dispatch inputs real, and reject the ones that are not |
| `perf-003-attribution` | `1c9c397f` | `795838c3` | 11 / 2 | implementation | Record the six corrections, the validation, and the throttle that is not there |
| `perf-003-terrain-identity` | `a9d75b92` | `b4b2a018` | 2 / 2 | implementation | Investigate the 550.6 ms descent interruption without attributing it. |
| `research/archival-2026-12-02` | `606f5627` | `d4972a05` | 2 / 0 | research | Preserve the local WORLD-PERSISTENCE-001 reproduction output |
| `research/world-persistence-001-r2` | `48e0e725` | `5011a3cd` | 1 / 0 | research | research: WORLD-PERSISTENCE-001 R2 read-only canonical settlement bridge |
| `research/world-persistence-001` | `9fc50d02` | `5011a3cd` | 1 / 0 | research | research: WORLD-PERSISTENCE-001 R1 synthetic site and structure identity |
| `visual-003-m2-cosmic-exploration` | `982d5c8e` | `e27d659d` | 5 / 2 | implementation | Answer the R3 evidence questions and close the M2 acceptance gaps |
| `visual-004-m3-living-worlds` | `f20f36f8` | `457afd67` | 7 / 2 | implementation | Build each organism from its own record, and let the player read it |
| `visual-005-living-atlas-interface` | `810af9c3` | `a9146b42` | 5 / 0 | implementation | Name the trail, test overlap in two dimensions, say what cancel cannot undo |
| `visual-005-m4-planetary-immersion` | `188a4964` | `1c980b4d` | 10 / 2 | implementation | Record what the model suite actually ran |
| `visual-006-m5-living-planet` | `13f407ca` | `1c70c8a9` | 25 / 2 | implementation | Separate source approval, model verification and pending browser verification |
| `wp-03c-r3` | `81e09358` | `5ba581b5` | 90 / 2 | implementation | Preserve the complete R2 model gate log alongside the record |
| `wp-03c-r4` | `8e5c3897` | `81e09358` | 91 / 2 | implementation | Correct fauna inspection, contact, budgeting and residency for R4 |

---

## 3. Onboarding consolidation

A documentation-only successor to `onboarding-handbook` (`a9125d8d81aa378033219822fb0dece047bf9f59`)
has been prepared on `onboarding/current-status` (pending Director review). It is an **overlay**, not a
rewrite: no historical document is modified, and it states its own date and canonical SHA. This report
describes its content so the Director can approve or reject it independently.

### 3.1 Root collaborator entry point

- Start at `AI-COLLABORATION/ONBOARDING-CURRENT-STATUS.md` on the new branch.
- It links, rather than copies, `AI-COLLABORATION/README.md` (protocol), `PLAYTEST-CHARTER.md`,
  `PLAYTEST-SCENARIOS.md`, `GATE-POLICY.md`, `BUILD-PROCESS-001.md` and `AI-COLLABORATION/reference/INDEX.md`.
- It names the canonical SHA and tells the reader to verify it before trusting any status statement.

### 3.2 Role and authority matrix (proposed, unchanged in substance)

| Participant | Authority | May not |
| --- | --- | --- |
| Director (Brendan) | Final authority: gates, specifications, merges, acceptance | — |
| Freebuff | Implements, measures, publishes evidence on a working branch | Merge, self-accept, alter a gate, change simulation rules |
| Codex | Native-environment execution and independent verification | Accept on the developer's behalf |
| GPT | Audits source, evidence and identity; withholds acceptance | Implement or silently revise the record |
| Claude | Independent playtester under the charter: explores, observes, reports | Modify code, gates, expectations or the baseline |

### 3.3 Claude's charter versus delegated direction

The charter (`PLAYTEST-CHARTER.md` v1.0) makes Claude a **playtester, not a developer**. It permits
structured, exploratory and stress play, requires reproducible evidence, and forbids code changes,
gate changes and causal claims without evidence.

HYPER-AUDIT-002 raises the possibility that the Director may delegate "additional direction
responsibilities". The overlay resolves this without changing authority:

- Playtest authority comes from the charter and is unchanged.
- Any additional direction (for example, prioritisation or scenario selection) must be a **separate,
  written delegation from the Director**, recorded in the overlay.
- A delegation of direction does not confer acceptance authority, code ownership or the right to change
  gates. If the Director wants that, it is a new role and must be written as one.
- Until such a delegation exists, Claude is presented to the repository as playtester only.

### 3.4 Launch instructions (current, no build step)

There is no `package.json` and no build step in any inspected branch. The pages are static ES modules
served from the repository root.

```bash
# from a branch worktree, any static server over the root:
python -m http.server 8080        # or: npx --yes http-server -p 8080
# canonical:
http://127.0.0.1:8080/index.html
# spike2 live (fauna / 3D):
http://127.0.0.1:8080/spike2/live/index.html
# procedural harness:
http://127.0.0.1:8080/spike2/procedural/index.html
```

Node 24 is required for the test suites (`tests/run.js`, plain ESM). The page-test runner
`tests/serve.js` is **Codex-owned** and must not be modified by the developer or by Claude.

### 3.5 Current canonical SHA and approved playable previews

- Canonical: `main` = `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`.
- No preview is "approved" in the acceptance sense. The playable branches are listed in §8 with their
  known limitations. The overlay says "runnable preview", not "accepted build".

### 3.6 Active workstream ownership

| Workstream | Owner | State |
| --- | --- | --- |
| Canonical 2D simulation and saves | Freebuff | Implemented; AUD-010 browser tier open |
| M2–M5 visual stack | Freebuff | Implemented per milestone; conditional/submitted; no acceptance |
| M6 continuous terrain | Freebuff / Director (budget) | Spike 0/1/2 delivered; production not authorised |
| M6-REP-01 anchors | Freebuff | R4 `c3dabc9` candidate ready for audit; further correction required |
| WP-03c fauna R3/R4 | Freebuff | R4 `8e5c389`; visual qualification failed; not accepted |
| PERF-003 | Codex | 12 evidence branches; no acceptance |
| WORLD-PERSISTENCE-001 | Freebuff | R1/R2 published; R3 absent |
| Independent verification | Codex / GPT | Per-item; no self-acceptance |

### 3.7 Current blockers

1. Codex's exclusive host window (temporary; this report was produced under it).
2. Browser/page-tier execution gap (AUD-010) — blocks visual acceptance.
3. Fauna anatomy credibility and the absence of a water site.
4. M6 content budget (Director's number) and M7 placement schema decision.
5. No single acceptance record; status is split across five documents.
6. External research archives (CIV-ADAPTER-02, LP-01 family, WORLD-RESEARCH-001, TAXONOMY-001) are
   absent from this repository.

### 3.8 Research and design index

The overlay points to `AI-COLLABORATION/reference/INDEX.md` and adds a current-status table (§9 of this
report). Historical proposals remain unchanged and none authorises implementation.

### 3.9 Protected decisions

- `D-001`: naming must not consume the simulation's random stream (AUD-001), reference hash
  `ecec09ef88056d09`.
- No reference-hash re-cut, save-schema change, simulation-rule change or threshold adjustment without
  Director authorisation.
- No self-acceptance; Codex verification is not acceptance; a later milestone does not accept an
  earlier one.
- `tests/serve.js` is Codex-owned.
- R2 research bytes stay byte-identical.

### 3.10 Evidence retrieval

The overlay gives four routes: `AI-COLLABORATION/renders/<milestone>/` (in-repo captures),
`AI-COLLABORATION/research/` (WPI), the Codex-004 handoff branch `1092da2a` (exact R3 harnesses), and
this audit branch's `evidence/fauna-r4/` (actual R4 bytes). It warns that `visual-r4/` in the working
folder is not durable and that hashes without bytes are not inspectable.

---

## 4. Acceptance reconciliation

**Rule applied:** the disposition is taken from the document that owns it, at the revision named. A
later milestone or a green suite does not upgrade it. "Mode" is what was actually executed, not what
the status word implies.

| Item | Implementation SHA | Evidence | Verification mode | Disposition (as recorded) | Remaining work |
| --- | --- | --- | --- | --- | --- |
| AUD-001 naming stream | `ccdedf6` / re-cut `ec3cc4e` | `t_names` 7/7, `t_determinism` 6/6 | Source + model | **Verified** (AUDIT-LEDGER, 2026-11-29) | None recorded; ledger predates current main |
| AUD-002 split timer | `fed9453` | scenario + source | Source + model | **Verified** | Ledger stale |
| AUD-003 save markup | `9a040ef`, `2349232`, `315f840` | `t_saves_model` 15/15, six-target case | Source + model | **Verified by inspection; browser pending** | Browser execution (AUD-010) |
| AUD-004 split-step | `9a040ef`, `125895a`, `fe1ab19` | `t_halfsteps` 5/5 | Source + model | **Verified by inspection; browser pending** | `v_stepclock` not executed |
| AUD-005 NaN maps | `9a040ef` | regression | Source + model | **Verified** | — |
| AUD-006 drought | — | — | — | **Deferred** | Calibration |
| AUD-007 hunting | `society.js` `huntRate` | 5-seed sweep | Model | **In progress** | No standing-game/herd effect measured |
| AUD-008 networks drive behaviour | `315f840` | Experiment A | Model | **In progress** | 6 triples not independently run |
| AUD-009 selection acts | `t_env` | Experiment B | Model | **In progress** | Advantage inside drift floor |
| AUD-010 suite/browser gap | `tests/serve.js` `CHROME_PATH` | model 300 checks | Model only | **In progress** | Page renderer segfaults; page tier not run |
| AUD-013/014 selection diagnostic | `7014679` | baseline + check | Model | **Open / in progress** | Knockout tier 30/46; browser tier |
| AUD-016 lineage marker | `3a9095b`, `d36f5f7` | `t_lineage` 19/19 | Model | **Partially closed** | Two click items not executed |
| PERF-002 successor | `main` baseline `be6c610` | `codex/collab-001-m1-evidence` `964cff5` | Evidence only | **No acceptance recorded** | PERF-003 supersedes investigation |
| VISUAL-002 M1 | `a4891fd` (archived `964cff5`) | M1 render set | Model + captures | **Pending** | Independent visual review; formal decision |
| VISUAL-003 M2 | `982d5c8e` | M2 preview set | Model + captures | **Conditional** | Page-level acceptance |
| VISUAL-004 M3 | `457afd6` | `t_m3_visuals` | Model + captures | **Conditional** (visually superseded) | Formal acceptance |
| VISUAL-004 M3 R2 | `f20f36f8` | 52-check biology suite + 3 captures | Model + captures | **Conditional** | Independent "at a glance" lineage judgement |
| VISUAL-005 M4 | `188a4964` | 14-check look suite + 9 captures | Model + captures | **Conditional** | Page gates; device verification |
| VISUAL-006 M5 | `13f407ca` (R3 corrections `8503589`, `573ab7e`, `1c70c8a`) | 402 model checks across 12 suites; 16+ captures | Model + scripted browser observations | **Submitted** | Codex's 26 page checks; hardware pacing |
| M6 Spike 0 | `0e58607d` | 42-check suite; traversable prototype | Model | **Delivered; not accepted** | Director's content budget; hardware pacing |
| M6 Spike 1 Rev 2 | `0e90218` (branch head `ee3d925c`) | 202-check suite; 10 captures | Model + captures | **Delivered; not accepted** | Production streaming; 3D cost |
| M6 Spike 2 (3D) | `82c33dd8` | spike2 landscape evidence | Model + captures | **Experimental** | No production integration, no acceptance |
| M6 Spike 2.5 scale | `2358ab31` | scale/convention comparison | Model | **Experimental** | Not an acceptance of M6 |
| M6-REP-01 R4 | `c3dabc91` | `renders/m6-rep01/r4/` | Model + browser JSON | **Candidate ready for audit** | Audit requires further correction (register) |
| M6-EDGE-01 R3 / R3.1 | `2c38a57e` / `78a5c719` | geometry/lifecycle checks + checksums | Independent Codex | **Verified evidence archive** | Not a milestone acceptance |
| WP-03c R2 | `2358ab3` | body/ecology/contact evidence | Model | **Experimental** | Superseded by R3/R4 for inspection |
| WP-03c R3 | `81e09358` | 17/17 model; 4 failed views preserved | Model + captures | **Not accepted** | Visual credibility; inspection defects (R4) |
| WP-03c R4 | `8e5c3897` | 26/26 R4 model; Set A 26 images, 17 qualified, 6/6 controls refused | Model + captures | **Not accepted; visual qualification failed** | Anatomy, aquatic, validator, recapture |
| QA-001 / QA-002 | `c1fe5080` (QA-002 retest) | `QA-001-ARTIFACTS.md`, `QA-001-BROWSER-RUN.md` | Browser archive | **Evidence archived** | No acceptance claim |
| WPI R1 | `9fc50d02` | `research/WORLD-PERSISTENCE-001/` + checksums | Model/reproduction | **Research, reproduced** | — |
| WPI R2 | `48e0e725` | 27/27 + checksums + source map | Model/reproduction | **Research, reproduced** | — |
| WPI R3 | **absent** | — | — | **Missing** | Do not recreate as an original |
| LP-01 / LP-01-STREAM / LP-01-BRIDGE | **absent** | — | — | **Missing** | Locate externally or record as lost |
| AOD-002 Parts 1–3 | `d14fe95` / `ff9542b` | audit probes + observations | Independent Codex | **Findings only** | See §6 |
| PLAYER-001 | `61fccaff` | design specification | Document | **Reference only** | Authorises no implementation |
| Living Atlas interface | `810af9c3` | branch captures | Model | **No separate acceptance** | Page gate; depends on M5 |

### 4.1 Crosswalk conclusions

- **Nothing is accepted.** The strongest status in the repository is M5's "Submitted", which explicitly
  excludes acceptance, and M6-REP-01's "Candidate ready for audit", which the AOD-002 register says
  requires further correction.
- **Two milestones are "conditional" on the same missing thing:** page-level execution. M2/M3/M4 cannot
  close while AUD-010 is open.
- **The ledger is not a current source of truth.** Its newest entry predates the entire visual campaign.
  It should be read as the simulation-core record, not the project record.
- **R4 does not inherit R3's acceptance.** R4 corrects specific R3 defects and preserves R3's failed
  evidence; the R4 title itself says "not accepted".

---

## 5. WP-03c R4 fauna assessment

### 5.1 What R4 actually changed

| Area | R3 | R4 |
| --- | --- | --- |
| Inspection ray origin | Mixed tile-local and world space | One world-space origin built from the same terms as the target |
| Occluders | Instanced meshes with numeric/fungus kind only | Every opaque scene mesh except the subject; transparent water excluded (212 on grass) |
| Verdict | `blocked: null` read as visible | Five-state `visibilityState` + camera clearance volume |
| Fixtures | `?faunaPlan=` allow-list, `fish`/`worm` omitted, invalid → ordinary run | `?faunaFixture=` validated descriptor, explicit refusal (`unicorn`), aquatic allowed |
| Contact | Centreline/height only | Per-region contact from emitted matrices; penetration 0 |
| Budget | Inline | `planFrame` with `hard-matrix-cap;defer-in-order;skip-unaffordable` |
| Residency | Untested | Object identity; 40 variants → 24 cached, 17 evictions, 1 referenced object absent |
| Habitat | Nine point probes | Swept validator (≤0.5 m, footprint probes) |

R4's model suite is 26/26; R3's is 17/17; the live fauna suites are 22/22 and 29/29; `node --check
main.js` passes. Those are model-level results from the earlier session, not re-run for this audit.

### 5.2 The geographic coordinate override and the coastal claim

**The override exists.** `spike2/live/main.js` (R4) reads:

- `?site=` → one of the named terrestrial sites (default `forest`), lines 518–536;
- `?lat=` / `?lon=` → converts degrees to radians and replaces `START`, lines 538–545;
- `FORCED` then becomes `HOME`, so the page starts at the requested coordinate.

Two weaknesses are visible in source: there is no range validation (`lat=95` is accepted), and the
override changes the start point, not the planet's sea level or the site's habitat class.

**The specific claim is not in the repository.** A `git grep` across all 49 refs for `167.5`, `-167.5`
and `17.5` finds no record of a coastal site at 17.5° N, 167.5° W. The only hits for `17.5` are frame
times. Therefore:

- The "previously reported coastal location" is external to this repository (a GPT/Codex session note,
  not a committed observation).
- There is no stored evidence that the coordinate was ever loaded, nor a recorded ground height there.
- This audit cannot confirm or deny that water exists at that coordinate without executing the page.
  It does **not** treat the coordinate as an available aquatic site.

**Named fixtures are not geography.** `?faunaFixture=fish` declares `contact: 'water'`; it does not
create water. The fixture search admits a synthetic representative only where the habitat validator
passes. Since no reachable site has ground below the water line, the fish and worm were never rendered,
and Set A records them as absent. This is the correct behaviour: refusing to fake a basin.

**Bounded test to run when the host is free** (not run here):

1. Load `spike2/live/index.html?lat=17.5&lon=-167.5&stats=1` on `wp-03c-r4`, record the seed and SHA.
2. Read the home cell's `ground`/`heightAtCell`. If `ground < 0`, water exists at that coordinate;
   if `ground >= 0`, the report was wrong or referred to a different seed.
3. Only if water exists, run `faunaEnvelope` with `contact: 'water'` and capture `fish` and `worm`.
4. Preserve the JSON and image bytes in the branch, not only their hashes.

### 5.3 Anatomy: proportions, neck, limb mass, silhouette, locomotion

Declared reference proportions (`spike2/procedural/fauna.js`, reference mass 70 kg):

| Plan | bodyLen | hipH | legLen | neck | head | tailSegs |
| --- | --- | --- | --- | --- | --- | --- |
| quadruped | 1.10 | 0.64 | 0.60 | 0.24 | 0.20 | 3 |
| biped | 0.62 | 0.95 | 0.92 | **0.10** | 0.15 | 0 |
| flyer | 0.34 | 0.17 | 0.15 | 0.07 | 0.10 | 1 |
| serpent (fish/worm) | 2.20 | 0.10 | 0 | 0.06 | 0.06 | 0 |

The biped fixture is declared at size level 2 (`SIZE_MASS` = 900 kg). Mass scaling multiplies the
linear dimensions, but the **ratios** are what the eye reads: a body only 0.62 long on legs 0.92 long,
with a neck 0.10 long and a head 0.15, is a short, deep torso on long thin legs. That is the
"boulder with legs" silhouette seen in `A-biped-close-side.png`. The neck is 16 % of body length and
the chest-to-head offset is 0.14·L, so there is almost no visible neck attachment; the head sits on the
torso.

The quadruped is more plausible (body 1.10, legs 0.60, neck 0.24) but reads beetle-like because the
torso is deep relative to leg length and the four legs are evenly spaced. The hexapod fixture is size
level 0 with `legLen` 0.26 and `hipH` 0.24, so its body sits close to the ground and the six legs merge
into a flattened mass. The flyer is small (body 0.34) and was partly hidden behind a shrub in the
close-side view.

**Locomotion credibility is unverified.** Set B contains ordinary frames with fauna present but no
close moving subject, and `faunaEnvelope` was only exercised stationary (length 0, one sample). No gait,
foot-slide, turning or slope-transition evidence exists in R4. The R3/R4 images are stills; a still
cannot establish locomotion.

These observations come from the prior session's inspection of the preserved images. The bytes are now
on this branch so Claude and the auditor can inspect them independently; they were not re-inspected
during this report.

### 5.4 Habitat validator: real sampling limitations

Read at `spike2/procedural/fauna-habitat.js` (R4). The validator is a genuine improvement over nine
point probes, but its guarantee is narrower than its comment claims.

| # | Limitation | Consequence | Source |
| --- | --- | --- | --- |
| 1 | **Non-finite path point yields a false pass.** A `NaN` coordinate makes `leg.length` `NaN`; `Math.ceil(NaN/step)` is `NaN`; the sample loop never runs; `valid` stays `true` and `samples` is `0`. | A corrupted path is reported habitat-valid with zero coverage. | `validateSweep`, loop over `legs`; `out.valid` initialised `true` |
| 2 | **Five probes only** (centre + ±radius on X and Z). | A diagonal ground break inside the footprint (e.g. at 45°, 0.7·r) is not sampled even though the body overlaps it. "Conservatively" is true only if ground is monotone across the footprint, which is not established. | `probes = [[0,0],[r,0],[-r,0],[0,r],[0,-r]]` |
| 3 | **Air validity is conditional.** With `flightY == null`, `contact: 'air'` checks only that ground is sampleable. | A flyer sweep can pass "air" without any clearance being established. | `if (contact === 'air' && flightY !== null)` |
| 4 | **Water has no depth requirement.** `contact: 'water'` requires `g < waterLevel` (0). | A 1 cm puddle is valid aquatic habitat; a fish could be admitted to a damp depression. | same block |
| 5 | **Land threshold is a literal.** `g < 0.4` is "not land", independent of water level or site. | A site whose water line is not 0 is misclassified; the 0.4 m margin is undocumented policy. | `if (contact === 'land' && g < 0.4)` |
| 6 | **No slope or roughness test.** Only height is sampled. | A vertical cliff between two valid samples at the same height passes. | no slope term |
| 7 | **Path width is a disc, not the body.** Radius is horizontal only. | A tall body can overlap a canopy/overhang that the ground probes never see. | `bodyRadius` only |
| 8 | **Step bound is a sampling claim, not containment.** `MAX_STEP = 0.5` and `radius * 0.5`; the result reports this, which is honest, but a narrower violation is still missed. | The returned `tolerance` must be read; a caller that reads only `valid` over-trusts it. | `MAX_STEP`, `out.tolerance` |

The false pass in row 1 is the most serious because it is silent and produces `samples: 0`, which a
caller could mistake for a stationary success. It is reproducible by inspection alone and should be
fixed before any aquatic qualification.

### 5.5 Durable evidence transfer performed

`evidence/fauna-r4/` on this branch contains:

- `set-A/`: 26 PNGs and JSON sidecars (including the four failed views and the fish/worm absence);
- `set-B/`: 8 ordinary frames and sidecars;
- `set-C/`: the control set;
- `evidence-manifest.json`: the R4 81-file manifest as committed on `wp-03c-r4`;
- `../measurements/`: the R4 model, gate and capture logs (43 KB).

Total: 93 files, 6.1 MB. `SHA256SUMS` is generated on this branch at commit time. These are byte
copies of the session output, not a fresh render, and the JSON sidecars carry the camera, fixture and
gate data Claude needs to judge them.

### 5.6 Next bounded correction proposal (not implemented)

**P0 — validator correctness (source-only, model-testable, no host needed):**

1. Reject any non-finite point, radius, step or returned ground; require `samples > 0` for `valid`.
2. Add four diagonal probes at `r/√2` or a documented perimeter ring; update `tolerance.footprintProbes`.
3. Require `flightY` for `air` (or return `valid: false, reason: 'no-flight-level'`).
4. Require a minimum depth for `water` (e.g. `waterLevel - g >= declaredDepth`).
5. Parameterise the land margin and water level; remove the `0.4` literal.
6. Add discriminating tests: NaN point → invalid/0 samples is impossible; diagonal gap → violation;
   puddle → not water; missing flight level → invalid; cliff → slope violation if slope is added.

**P1 — anatomy credibility (source + model tests, no capture required to land the change):**

7. Biped: raise neck to ~0.18·L, reduce torso girth by ~15 %, and either lengthen the body or shorten
   the legs so the torso is not a sphere on stilts. Keep the change behind the fixture descriptor and
   report the before/after ratios.
8. Hexapod: raise `hipH`/`legLen` so the body clears the ground and the legs read separately.
9. Quadruped: reduce torso depth relative to leg length; keep the recorded-shape path unchanged.

**P2 — aquatic availability (needs the host after Codex releases):**

10. Run the 17.5/−167.5 probe in §5.2. If water exists, qualify fish/worm with `faunaEnvelope` moving.
11. If it does not, scan candidate coordinates deterministically for `ground < 0` and publish the scan;
    do not add a synthetic basin.

**P3 — recapture (only after P0–P2):**

12. Re-run Set A for all six fixtures, preserve failures, and submit for independent visual review. No
    acceptance claim is made by this proposal.

---

## 6. AOD-002 Part 3 findings: corrected or outstanding?

Codex's `ff9542b` archives 18 observations against `fd3deb7`. The table below re-checks the **specific
behaviour in the current R4 source**, not whether the module was revised. "Open" means the behaviour is
still present in the file at `8e5c389`; "not re-tested" means the source is ambiguous or the page
convention differs.

| ID | Observation at `fd3deb7` | Status at R4 | Evidence in current source |
| --- | --- | --- | --- |
| CAM-01 | Camera traversed a narrow obstacle | **Open** | `tryMove` only refuses when `world.occupied` exists; the camera does not require it. A world without occupancy walks through. |
| CAM-02 | Non-finite ground treated as zero | **Open** | `heightAt`: `Number.isFinite(h) ? h : 0`. It hides the error rather than refusing the step. |
| CAM-03 | 2049.5 m local displacement, 0 rebases at 32 m | **Disputed / not reproducible via the API** | `stepWalk` and `stepFly` call `rebase` at `rebaseDistance` (default 150; test set 32). The probe wrote `rig.world` directly, which bypasses the only rebase calls. A teleport/restore path still needs an explicit contract, but this is not a movement-path defect. |
| CAM-04 | Point beyond far depth and off-screen reported `inFront` | **Open (semantics)** | `inFront: w > cfg.near`: true for off-screen and beyond-far; false only behind the camera. If a consumer reads it as visibility, it is wrong. |
| CAM-05 | Eight 10 ms steps consume 200 ms, remainder 0, no dropped-time counter | **Open** | `makeStepper`: at `n === 8` it sets `acc = 0`; it reports no dropped time. |
| CAM-06 | Direct +π/2 yaw reports E while forward is −X; separate east/north conversion reports W | **Not re-tested** | The page composes `camera.rotateY(Math.PI + yaw)` and its own movement basis; the probe's axis convention may not be the page's. A page-level compass check is still missing. |
| MAT-01 | Land diagnostics total 1.312 with mixed snow/rock | **Open** | `weights`: `ground + rock + snow + water` sums to `1 + shore`; `shore` is added, not partitioned. |
| MAT-02 | Same snow weight for hot and cold fixtures at the same latitude/elevation | **Open** | `albedoFor` has no temperature input; snow is a function of latitude, altitude, slope and moisture only. |
| MAT-03 | 0.607 transmission vs FogExp2 0.779 | **Open** | `lightTransmission` is Beer–Lambert `exp(-k·d)`; three's `FogExp2` is `exp(-(d·density)²)`. The module's own comment says it is a laboratory comparison, not a pixel verdict. |
| MAT-04 | Non-finite channels with non-finite moisture | **Open** | `clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v`; `clamp01(NaN)` is `NaN`, which propagates into albedo and weights. |
| MAT-05 | Future integration | **Not implemented** | No integration path exists. |
| HUD-01 | Rejects fungal focus | **Open** | `normaliseFocus` accepts only `terrain`, `plant`, `animal`, `settlement`. |
| HUD-02 | Notice created at tick 0 in a HUD created at 500 | **Open (constructor)** | `notices: (options.notices || []).map(normaliseNotice)` uses the default tick `0`, not `options.tick`. |
| HUD-03 | Retains all 1000 distinct notices | **Open** | `notice` concatenates with no cap; expiry is tick-based only. |
| HUD-04 | Rejects backward tick; no reset event | **Unchanged** | `tick` throws on backwards; there is still no reset event. This was already the behaviour Codex recorded, not a correction. |
| HUD-05 | Retains duplicate action IDs | **Open** | `normalisePrompts` filters and sorts but does not dedupe by `id`. |
| HUD-06 | Reuses focus across worlds with the same record ID | **Open** | `sameFocus` compares `kind` and `id` only; no world identity. |
| HUD-07 | Rendered-frame ticks need live clock verification | **Not verified** | No page run. |

**Conclusion:** one item is partially different (CAM-03 is a probe artefact, not a movement defect), one
is unchanged (HUD-04), and the remaining 16 are still present or unverified at the current source. None
of them was fixed by merely revising the module; the specific lines are still there. This contradicts
any claim that the Part 3 findings were "addressed by R4".

---

## 7. Player-facing polish

Source inspection only. "Class" follows HYPER-AUDIT-002: **defect** (wrong behaviour), **improvement**
(usable but weak), **feature** (not present). Priorities are for safe, bounded work; none is authorised
by this report.

| # | Surface | Finding | Class | Priority |
| --- | --- | --- | --- | --- |
| 1 | New-world creation | Start card is rich and accessible; generation has no explicit progress contract beyond the lazy `lab.js` load. | improvement | P2 |
| 2 | Navigation (3D) | Camera collision depends on an optional `occupied()`; without it the camera crosses obstacles (CAM-01). | defect | P1 |
| 3 | Camera controls | `inFront` is not visibility; off-screen/beyond-far read `true` (CAM-04). Rename or add `onScreen`. | defect | P1 |
| 4 | Tooltips | `title=` on non-focusable containers (energy HUD, copy button) is unreachable by keyboard. | improvement | P2 |
| 5 | Loading feedback | No visible rejection path for a failed lazy script at the call site; a failed `lab.js` leaves the start card waiting. | improvement | P1 |
| 6 | Observation panels | HUD model rejects `fungus` focus (HUD-01); the richest kingdom cannot be inspected. | defect | P1 |
| 7 | Observation panels | Notices are unbounded (HUD-03) and not deduped (HUD-05); a long session accumulates duplicates. | defect | P2 |
| 8 | Lineage inspection | Canonical 2D lineage and spike2 organism lineage use different record shapes; "lineage" means two things. | improvement | P2 |
| 9 | Save/load feedback | Strong: replaces-world warning, autosave first, markup neutralisation notice. | strength | — |
| 10 | Error messages | Pure modules throw on invalid input; page call sites were not inspected for catches. | open | P2 |
| 11 | Keyboard accessibility | 64 `aria-*` attributes and M5 R3 focus handling exist; canonical focus order untested. | unverified | P2 |
| 12 | Narrow-screen layouts | Media queries at 460/640/899 px exist; no current capture. | unverified | P3 |
| 13 | Visual coherence | Canonical 2D and spike2 3D share neither palette nor camera language. | improvement | P3 |
| 14 | Recorded vs generated | Fixtures are labelled `derived-fixture` in records, but the player view does not always carry the label. | defect (trust) | P1 |

The safest bounded corrections are 2, 3, 5, 6, 7 and 14: each is a local source change with a
model-testable contract, and none requires a visual redesign.

---

## 8. Claude demonstration preparation

**Run mode for every target:** serve the branch worktree root over HTTP; there is no build step. Use a
fresh worktree per branch so the canonical page is not overwritten. The page-test runner is Codex-owned;
do not edit it.

| Target | Branch / SHA | Entry | Expected capability | Known limitations — do not overstate |
| --- | --- | --- | --- | --- |
| **A. Canonical gameplay** | `main` `5011a3cd` | `/index.html` | 2D planet, speciation, lineage, saves, ledger, editor | No 3D, no M2–M6 visuals, no fauna. Page tier unverified in this workspace (AUD-010). |
| **B. Living Atlas interface** | `visual-005-living-atlas-interface` `810af9c3` | `/index.html` | Atlas/observation interface over the M5 stack | No separate acceptance; depends on M5; page gate pending. Do not call it "accepted". |
| **C. Cosmic and planetary visual exploration** | `visual-003-m2-cosmic-exploration` `982d5c8e`; `visual-005-m4-planetary-immersion` `188a4964` | `/index.html` | System view, rotation, atmosphere (M2); one derived planetary look (M4) | Both **Conditional**; M4 depends on M3 R2; no page acceptance; frame pacing unverified. |
| **D. M6 continuous terrain** | `m6-spike-1` `ee3d925c` (stable 2D); `m6-spike-2` `82c33dd8` (3D) | `/index.html`; Spike 2 also `/spike2/index.html` | Streamed continuous geography; M6 Spike 1 202 checks; Spike 2 3D landscapes | **Experimental, production not authorised.** Timings are synchronous CPU work, not GPU/frame; no hardware pacing; no content budget. |
| **E. Experimental fauna** | `wp-03c-r4` `8e5c3897` | `/spike2/live/index.html?faunaFixture=biped` (also `quadruped`, `hexapod`, `flyer`; `fish`/`worm` unavailable) | Corrected inspection, fixtures, contact, budget, residency | **Synthetic diagnostic fixtures, not ordinary gameplay.** Visual qualification failed; anatomy unconvincing; no aquatic site; `unicorn` is refused by design. |

**Demonstration script that does not overclaim:**

1. Open A, create/load a world, show a lineage and a save round-trip.
2. Open B and C as interface/visual studies, saying "conditional, not accepted".
3. Open D as a terrain experiment; state that production streaming is not authorised.
4. Open E with one terrestrial fixture; state that it is a synthetic representative and that fish/worm
   were never rendered. Show the failed biped side view rather than hiding it.

Do **not** present `?faunaFixture=` as "the game has fauna", and do not present a spike branch as the
canonical build.

---

## 9. Research preservation

| Archive | Present? | Location / SHA | Status | Gap |
| --- | --- | --- | --- | --- |
| WORLD-PERSISTENCE-001 R1 | Yes | `research/world-persistence-001` `9fc50d02`; `research/WORLD-PERSISTENCE-001/` | Reproduced, checksums | — |
| WORLD-PERSISTENCE-001 R2 | Yes | `research/world-persistence-001-r2` `48e0e725`; 27/27 | Reproduced, checksums, byte-identical requirement met | — |
| WORLD-PERSISTENCE-001 R3 | **No** | — | Missing | Do not recreate and present as original |
| CIV-ADAPTER-02 | **No** | — | Missing from every ref | External original needed |
| LP-01 | **No** | — | Missing from every ref | External original needed |
| LP-01-STREAM | **No** | — | Missing | External original needed |
| LP-01-BRIDGE | **No** | — | Missing | External original needed |
| M6-REP-01 revisions | Yes | `renders/m6-rep01/r1`–`r4`; R4 `c3dabc9` | R1–R4 evidence; R4 candidate | Audit requires further correction |
| WORLD-RESEARCH-001 | **No** | — | Missing from every ref | External original needed |
| TAXONOMY-001 | **No** | — | Missing from every ref | External original needed |
| QA-001 / QA-002 | Yes | `QA-001-ARTIFACTS.md`, `QA-001-BROWSER-RUN.md`; QA-002 `c1fe5080` | Evidence archived | No acceptance |
| Biological research | Yes | `AOD-002-AUDIT-PART-2-BIOLOGY.md` + run + frozen probes | Independent findings | Not an acceptance |
| Design bible | Yes | `reference/DESIGN-BIBLE-INDEX.md` | Index only; proposals authorise nothing | — |
| Player experience | Yes | `docs/player-001` `61fccaff`; `reference/PLAYER-001.md` | Specification | No implementation authorisation |
| Archival inventory | Yes | `research/archival-2026-12-02` `606f5627`; `ARCHIVAL-2026-12-02/INVENTORY.md` | Local reproduction preserved | — |

No missing archive was recreated. The absence of the LP-01 family and the three named research
documents is a genuine preservation gap, not a naming difference: a case-insensitive search of every
ref returns no file with those identifiers.

---

## 10. Recommended safe corrections and outstanding decisions

### 10.1 Safe, bounded corrections (no acceptance implied)

| Priority | Correction | Files | Test |
| --- | --- | --- | --- |
| P0 | Habitat finite-input guard; `samples > 0`; diagonal probes; require `flightY`; water depth; parameterise land margin | `fauna-habitat.js` | New discriminating cases in `wp03c-r4.test.mjs` |
| P0 | Camera: name `inFront` honestly or add `onScreen`; refuse non-finite ground instead of 0; count dropped time | `camera.js` | Unit checks for off-screen, NaN ground, 200 ms backlog |
| P0 | Materials: normalise weights; reject NaN inputs; add temperature or document its absence | `materials.js` | Weight sum, NaN, hot/cold fixtures |
| P1 | HUD: cap notices, dedupe prompts, admit `fungus`, key focus by world, reset event | `hud.js` | 1000-notice cap, duplicate ids, cross-world focus |
| P1 | Biped/hexapod proportions behind the fixture descriptor | `fauna.js`, `fauna-record.js` | Ratio assertions + fresh captures later |
| P1 | Label fixtures in the player view | `spike2/live/main.js` | UI text assertion |
| P2 | Coastal probe and, only if water exists, aquatic qualification | harness | `faunaEnvelope` moving |
| P2 | Mark the stale canonical SHAs in the ledger/register, or add a current-status header | docs | Review only |
| P3 | Single acceptance index generated from the registers | docs | Review only |

These are recommendations. Nothing in this list was implemented on this branch.

### 10.2 Outstanding integration decisions (Director)

1. **Canonical renderer:** does the 3D spike stack become the game, or remain a separate experience?
   No merge is authorised either way.
2. **M6 content budget:** the one number that fixes ring radius/LOD; without it production streaming
   cannot be specified.
3. **M7 placement schema:** explicit `pid` + saved local coordinates, or accept that one new house
   moves every existing house. This is a save-schema decision and is not taken here.
4. **Claude's authority:** playtester only, or a written delegation of direction. The overlay proposes
   the former plus an explicit delegation mechanism.
5. **Evidence location:** keep captures in Git (size cost), Git LFS, or a durable external archive with
   manifests. The R4 transfer on this branch is a stopgap.
6. **Acceptance ownership:** one register with one status vocabulary, or keep the current five. The
   current split is the main reason status questions take a repository audit to answer.

---

## 11. Induction checklist

- [ ] Verify `git rev-parse main` = `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`; do not trust a copied SHA.
- [ ] Read `PLAYTEST-CHARTER.md` and the current-status overlay; confirm the role is playtester.
- [ ] Serve A from a clean worktree; create a world; record the build SHA in the session note.
- [ ] Exercise one save round-trip and one lineage inspection; note the exact labels the UI uses.
- [ ] Open B/C as conditional visual studies; do not record them as accepted.
- [ ] Open D as an experiment; expect CPU-only timing claims, no hardware frame claim.
- [ ] Open E with a terrestrial fixture; record that it is synthetic; view a failed image too.
- [ ] Report findings with branch, SHA, fixture, seed and reproduction steps; modify nothing.
- [ ] Send the session note to the Director; acceptance remains the Director's.

---

## 12. Disagreements with other auditors, preserved

1. **The 17.5° N, 167.5° W "coastal location".** HYPER-AUDIT-002 asks me to investigate a previously
   reported coastal location. No such report, coordinate or evidence exists in any of the 49 refs. The
   coordinate override exists; the coastal claim does not, in this repository. I therefore treat aquatic
   availability as **unverified**, not as a known site. If GPT holds the original note, it should be
   attached; until then this is an external assertion, not a repository fact.
2. **CAM-03 (2049.5 m, zero rebases).** Codex recorded it as a camera defect. The movement API rebases at
   `rebaseDistance`; the probe wrote the world position directly and never called `step`. I classify it
   as a probe artefact plus an unspecified teleport/restore contract, not a confirmed movement defect.
   The distinction matters because fixing the wrong layer would add a rebase to a path that already has
   one.
3. **"M5 is submitted" read as "M5 is done".** The register is careful; a reader can still conflate
   "402 model checks green" with acceptance. I keep them separate: model verification is not page
   verification, and neither is acceptance.
4. **R4's 17/17 qualified views.** A gate pass is not visual credibility. I agree with the R4 record's
   own refusal to accept; I disagree with any summary that presents 17/17 as "fauna is qualified".
5. **MAT-03.** Codex itself labels the 0.607 vs 0.779 comparison a numerical/source observation, not a
   pixel verdict. I agree with that caveat and still record the mismatch as open, because the module
   claims an aerial-perspective term that does not match the renderer's fog.
6. **"Findings resolved because the module was revised."** I explicitly reject this inference. §6
   re-checks the behaviour; 16 of 18 observations survive it.

---

## 13. Limitations of this audit

- **No execution.** No browser, page test, model suite, performance run or capture was performed. Every
  "passes" in this report is quoted from an earlier session, and every "open" is a source observation.
- **No visual re-inspection.** The R4 images were inspected in the earlier session; this report preserves
  the bytes but did not re-open them. Claude and the auditor should judge them directly.
- **Branch purpose is inferred** from each head subject and, where present, its report. Not every one of
  the 49 branches was read in full; the evidence-only ones were classified from their file trees and
  subjects.
- **Player-facing findings are source-level.** No page was rendered, so layout, contrast, focus order and
  loading behaviour are candidates, not measured defects.
- **GPT's and Codex's full reports** were available only as the archived text quoted here. Where a claim
  was not in the repository, I say so rather than reconstructing it.
- **No Claude session.** The onboarding overlay is a proposal; the Director has not approved it, and
  Claude has not been inducted by this work.
- **No production changes.** No merge, recut, threshold, simulation rule or save schema was changed. This
  branch adds documentation and evidence only.

---

## Appendix A — evidence carried on this branch

```
AI-COLLABORATION/audits/HYPER-AUDIT-002/
  FREEBUFF-REPORT.md
  evidence/
    fauna-r4/
      set-A/            26 PNG + 26 JSON (includes failed views, fish/worm absence)
      set-B/            8 PNG + 8 JSON
      set-C/            control set
      evidence-manifest.json
    measurements/       r4 model, gate and capture logs (43 KB)
  SHA256SUMS
```

The R4 manifest lists 81 files; this transfer carries 93 because the measurement logs are included.
Verify with `sha256sum -c SHA256SUMS` from the audit directory.

## Appendix B — commands used (read-only)

```bash
git for-each-ref --format='%(refname:short)|%(objectname)|%(committerdate:short)|%(subject)' refs/remotes/origin
git rev-list --count main..origin/<branch>; git rev-list --count origin/<branch>..main
git merge-base --is-ancestor main origin/<branch>
git log --all --diff-filter=A --name-only --pretty=format:
git grep -n -i 'coastal\|17\.5\|167\.5' wp-03c-r4
git show origin/onboarding-handbook:AI-COLLABORATION/ONBOARDING.md
git show origin/m6-spike-2-5-scale:AI-COLLABORATION/reference/AOD-002-DEVELOPMENT-REGISTER.md
git show ff9542b:AI-COLLABORATION/renders/collab-001-aod002-part3-probes-fd3deb7/CHECKPOINT.md
```

No command in this audit wrote to a game branch or ran a test.
