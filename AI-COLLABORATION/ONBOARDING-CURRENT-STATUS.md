# Current status overlay — collaborator onboarding

**Status:** proposed successor to `AI-COLLABORATION/ONBOARDING.md` (`a9125d8`), for Director review.
**Date:** 2026-12-03.
**Canonical baseline:** `main` = `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`.
**Nature:** documentation only. This file does not modify `ONBOARDING.md`, the charter, any register or
any game code. Where the historical handbook and this overlay differ, the overlay states the current
fact and links to the historical document unchanged.

Verify the canonical SHA before trusting any status below:

```bash
git rev-parse main        # must print 5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5
```

---

## 1. Start here

| Need | Read |
| --- | --- |
| Collaboration protocol, finding rules, file ownership | `AI-COLLABORATION/README.md` |
| Playtest protocol and limits | `AI-COLLABORATION/PLAYTEST-CHARTER.md` |
| Reproducible scenarios | `AI-COLLABORATION/PLAYTEST-SCENARIOS.md` |
| Acceptance gates | `AI-COLLABORATION/GATE-POLICY.md` |
| Build process | `AI-COLLABORATION/BUILD-PROCESS-001.md` |
| Design and research index | `AI-COLLABORATION/reference/INDEX.md`, `DESIGN-BIBLE-INDEX.md` |
| Agent instructions | `AGENTS.md` |
| Implementation audit and R4 image bytes | `audit/hyper-audit-002-freebuff`, `AI-COLLABORATION/audits/HYPER-AUDIT-002/FREEBUFF-REPORT.md` |

The historical handbook `ONBOARDING.md` remains the record of roles at `a9125d8`. This overlay adds the
current SHA, playable targets, blockers and evidence routes that it does not contain.

---

## 2. Roles and authority (unchanged)

| Participant | Authority | May not |
| --- | --- | --- |
| **Director (Brendan)** | Final authority: acceptance gates, specifications, merges, priorities | — |
| **Freebuff** | Implements, measures, publishes evidence on a working branch | Merge, self-accept, alter a gate, change simulation rules |
| **Codex** | Native-environment execution; independent verification where separate | Accept on the developer's behalf |
| **GPT** | Audits source, evidence and repository identity; withholds acceptance | Implement or silently revise the record |
| **Claude** | Independent playtester: explores, observes, reports | Modify code, gates, expectations or the baseline |

No participant self-accepts. A later milestone does not accept an earlier one. A green suite is not an
acceptance. A merged branch is not an acceptance.

### 2.1 Claude: charter first, direction only by written delegation

Claude's authority comes from `PLAYTEST-CHARTER.md` v1.0: play the player-facing interface, observe over
time, report reproducible findings with evidence, distinguish defect from hypothesis, and change
nothing. The charter authorises structured, exploratory and stress play; the scenarios are the
reproducible core, not the only permitted form.

If the Director additionally delegates **direction** responsibilities (for example, choosing which
surface to explore next), that delegation must be:

1. written, dated and addressed to Claude;
2. recorded in this overlay or a successor;
3. explicit that it does **not** confer code ownership, gate authority or acceptance authority.

Until such a delegation exists, present Claude as playtester only. Do not infer a broader role from the
phrase "additional direction responsibilities" in an audit brief.

---

## 3. Launch (no build step)

There is no `package.json` and no build in any inspected branch; the pages are static ES modules. Serve a
branch worktree root over HTTP:

```bash
python -m http.server 8080      # or: npx --yes http-server -p 8080
```

| Surface | URL |
| --- | --- |
| Canonical 2D game | `http://127.0.0.1:8080/index.html` |
| spike2 live (3D / fauna) | `http://127.0.0.1:8080/spike2/live/index.html` |
| Procedural harness | `http://127.0.0.1:8080/spike2/procedural/index.html` |

Node 24 runs the model suites (`tests/run.js`, plain ESM). `tests/serve.js` is **Codex-owned**; do not
modify it. The page tier is not reliably runnable in this workspace (AUD-010); do not report a page
result that was not actually produced.

---

## 4. Runnable previews (not accepted builds)

| Target | Branch / SHA | Entry | Expect | Do not claim |
| --- | --- | --- | --- | --- |
| Canonical gameplay | `main` `5011a3c` | `/index.html` | 2D planet, speciation, lineage, saves, ledger, editor | 3D, M2–M6 or fauna; accepted status |
| Living Atlas | `visual-005-living-atlas-interface` `810af9c3` | `/index.html` | Atlas/observation interface | Acceptance; independence from M5 |
| Cosmic / planetary | `visual-003-m2-cosmic-exploration` `982d5c8e`; `visual-005-m4-planetary-immersion` `188a4964` | `/index.html` | System view; one derived planetary look | That "conditional" means accepted |
| M6 terrain | `m6-spike-1` `ee3d925c` (2D); `m6-spike-2` `82c33dd8` (3D) | `/index.html`; Spike 2 also `/spike2/index.html` | Streamed continuous terrain | Production streaming, GPU/frame pacing |
| Fauna | `wp-03c-r4` `8e5c3897` | `/spike2/live/index.html?faunaFixture=biped` | Corrected inspection, fixtures, contact, budget | Ordinary gameplay; aquatic availability; visual acceptance |

Fauna fixture ids: `quadruped`, `biped`, `hexapod`, `flyer` (terrestrial/airborne), `fish`, `worm`
(declared aquatic but unavailable because no reachable site is below the water line). `unicorn` is
refused by design. Every fixture is a synthetic diagnostic representative, labelled `derived-fixture`.

---

## 5. Active workstreams

| Workstream | Owner | Current state |
| --- | --- | --- |
| Canonical 2D simulation, saves, lineage | Freebuff | Implemented; AUD-010 page gap open |
| M1–M5 visual milestones | Freebuff | M1 pending; M2–M4 conditional; M5 submitted (not accepted) |
| M6 continuous terrain | Freebuff / Director (budget) | Spikes 0/1/2 delivered; production not authorised |
| M6-REP-01 stable anchors | Freebuff | R4 `c3dabc9` candidate; audit requires further correction |
| WP-03c fauna R3/R4 | Freebuff | R4 `8e5c389`; technical gates pass; visual qualification failed |
| PERF-003 | Codex | 13 evidence branches; no acceptance |
| WORLD-PERSISTENCE-001 | Freebuff | R1/R2 published; R3 absent |
| Independent verification | Codex / GPT | Per item; no self-acceptance |

---

## 6. Current blockers

1. **Browser/page-tier gap (AUD-010)** — the renderer segfaults here; every visual acceptance waits on a
   page run in a supported environment.
2. **Fauna anatomy and aquatic availability** — biped/hexapod silhouettes are not credible; no reachable
   site has ground below the water line, so fish/worm are unverified.
3. **M6 content budget** — the Director's number fixes ring/LOD; production streaming cannot be specified
   without it.
4. **M7 placement schema** — explicit `pid` + local coordinates versus the current array replacement that
   moves/loses houses. Save-schema decision, not taken.
5. **Status fragmentation** — five registers with different vocabularies and stale canonical SHAs.
6. **Missing external archives** — CIV-ADAPTER-02, LP-01, LP-01-STREAM, LP-01-BRIDGE,
   WORLD-RESEARCH-001, TAXONOMY-001 and WPI R3 are absent from every ref.

---

## 7. Design and research index

- Design bible: `AI-COLLABORATION/reference/DESIGN-BIBLE-INDEX.md` (proposals; none authorises
  implementation).
- Player experience: `AI-COLLABORATION/reference/PLAYER-001.md`; branch `docs/player-001` `61fccaff`.
- World persistence: `AI-COLLABORATION/research/WORLD-PERSISTENCE-001/` (`9fc50d02`) and
  `WORLD-PERSISTENCE-001-R2/` (`48e0e725`).
- M6 anchors/edge continuity: `AI-COLLABORATION/renders/m6-rep01/r1`–`r4`.
- QA: `QA-001-ARTIFACTS.md`, `QA-001-BROWSER-RUN.md`; Codex QA-002 `c1fe5080`.
- Biology: `AI-COLLABORATION/reference/AOD-002-AUDIT-PART-2-BIOLOGY.md` and its frozen probes.
- Archival: `AI-COLLABORATION/research/archival-2026-12-02` `606f5627`.

Missing archives are recorded as missing. Do not recreate them and present the copy as an original.

---

## 8. Protected decisions

- **D-001** naming must not consume the simulation random stream; reference hash `ecec09ef88056d09`.
- No reference-hash re-cut, save-schema change, simulation-rule change or threshold adjustment without
  Director authorisation.
- R2 research evidence stays byte-identical.
- `tests/serve.js` is Codex-owned.
- Fixtures are synthetic and must be labelled; they never replace the record-driven path.
- A milestone is accepted only by the Director, on evidence, in writing.

---

## 9. Evidence retrieval

| Kind | Where |
| --- | --- |
| Milestone captures | `AI-COLLABORATION/renders/<milestone>/` (committed with the work) |
| R3 harnesses, byte-identical | branch `handoff/codex-004-r3-harness` `1092da2a` |
| R4 actual pixels, sidecars and logs | branch `audit/hyper-audit-002-freebuff`, `AI-COLLABORATION/audits/HYPER-AUDIT-002/evidence/` |
| Independent Codex observations | branch `codex/aod-002-audit-01` `ff9542b5` |
| Research reproductions | `AI-COLLABORATION/research/` |
| Full implementation audit | `AI-COLLABORATION/audits/HYPER-AUDIT-002/FREEBUFF-REPORT.md` |

A claim without a committed artefact is not evidence. A hash without the bytes is not inspectable
evidence; use the audit branch for R4.

---

## 10. Induction checklist

- [ ] `git rev-parse main` equals `5011a3c…`.
- [ ] Read the charter; confirm the playtester role and the no-code rule.
- [ ] Serve `main` from a clean worktree; record the SHA in the session note.
- [ ] Create a world; inspect one lineage; perform one save round-trip.
- [ ] View the conditional visual branches without recording them as accepted.
- [ ] View M6 as an experiment, not production.
- [ ] View one fauna fixture and one failed fauna image; label both as synthetic/experimental.
- [ ] Report with branch, SHA, seed, fixture and steps; modify nothing.
- [ ] Send the note to the Director; acceptance remains the Director's.

---

*This overlay is a proposal. It changes no role, gate, branch or file other than adding itself. Director
approval is required before it replaces or supplements `ONBOARDING.md` as the entry point.*
