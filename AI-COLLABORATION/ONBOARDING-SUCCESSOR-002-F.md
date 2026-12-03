# Onboarding — current successor (002-F)

**Status:** documentation-only successor combining `ONBOARDING.md` (`a9125d8`) and
`ONBOARDING-CURRENT-STATUS.md` (`2419061`). Prepared for separate Director approval. **Not merged.**
**Date:** 2026-12-03.
**Canonical:** `main` = `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`.
**Nature:** no role, gate, branch, file or simulation change other than adding this document.

Verify the pin before trusting any status below:

```bash
git rev-parse main        # 5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5
```

Where the historical handbook and this successor differ, this file states the current fact and links to
the historical document unchanged.

---

## 1. Start here

| Need | Read |
|---|---|
| Collaboration protocol, ownership, protected decisions | `AI-COLLABORATION/README.md` |
| Playtest protocol and limits (retained verbatim) | `AI-COLLABORATION/PLAYTEST-CHARTER.md` |
| Reproducible scenarios | `AI-COLLABORATION/PLAYTEST-SCENARIOS.md` |
| Acceptance gates | `AI-COLLABORATION/GATE-POLICY.md` |
| Build process | `AI-COLLABORATION/BUILD-PROCESS-001.md` |
| Design and research index | `AI-COLLABORATION/reference/INDEX.md`, `DESIGN-BIBLE-INDEX.md` |
| Agent instructions | `AGENTS.md` |
| Historical handbook | `AI-COLLABORATION/ONBOARDING.md` |

---

## 2. Roles and authority

| Participant | Authority | May not |
|---|---|---|
| **Director (Brendan)** | Final authority: acceptance, specifications, merges, priorities, delegations | — |
| **Freebuff** | Implements, measures, publishes evidence on a working branch | Merge, self-accept, alter a gate, change simulation rules |
| **Codex** | Native-environment execution; **independent verification** where separate | Accept on the developer's behalf |
| **GPT** | **Research ownership**: audits source, evidence and repository identity; withholds acceptance | Implement or silently revise the record |
| **Claude** | Independent playtester: explores, observes, reports | Modify code, gates, expectations or the baseline |

No participant self-accepts. A later milestone does not accept an earlier one. A green suite is not an
acceptance. A merged branch is not an acceptance.

### 2.1 Claude: charter first; direction only by written Director delegation

Claude's authority comes from `PLAYTEST-CHARTER.md` v1.0: play the player-facing interface, observe over
time, report reproducible findings with evidence, distinguish defect from hypothesis, and change nothing.
The charter authorises structured, exploratory and stress play.

Additional **direction** responsibility exists only if the Director delegates it in writing, dated and
addressed to Claude, recorded here or in a successor, and explicitly without code ownership, gate
authority or acceptance authority. Until then, present Claude as playtester only; do not infer a broader
role from an audit brief.

---

## 3. Launch — loopback only, no build step

There is no `package.json` and no build; the pages are static ES modules. Bind to loopback so the preview
is not exposed on the network:

```bash
git worktree add ../spore2-preview 5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5
cd ../spore2-preview
python -m http.server 8080 --bind 127.0.0.1
```

Then open, on the same machine:

| Surface | URL |
|---|---|
| Canonical 2D game | `http://127.0.0.1:8080/index.html` |
| spike2 live (3D / fauna) | `http://127.0.0.1:8080/spike2/live/index.html` |
| Procedural harness | `http://127.0.0.1:8080/spike2/procedural/index.html` |

Node 24 runs the model suites (plain ESM). `tests/serve.js` is **Codex-owned**; do not modify it. Never
bind `0.0.0.0` for a review session.

---

## 4. Exact preview pins (not accepted builds)

| Target | Branch / SHA | Entry | Expect | Do not claim |
|---|---|---|---|---|
| Canonical gameplay | `main` `5011a3c` | `/index.html` | 2D planet, speciation, lineage, saves, ledger, editor | 3D, M2–M6 or fauna; accepted status |
| Canonical 3D | `main` `5011a3c` | `vis3d-loader.js` path from `index.html` | Optional WebGL globe, system view, close-up | That 3D began with the later visual branches |
| Living Atlas | `visual-005-living-atlas-interface` `810af9c3` | `/index.html` | Atlas/observation interface | Acceptance; independence from M5 |
| Cosmic / planetary | `visual-003-m2-cosmic-exploration` `982d5c8e`; `visual-005-m4-planetary-immersion` `188a4964` | `/index.html` | System view; one derived planetary look | That “conditional” means accepted |
| M6 terrain | `m6-spike-1` `ee3d925c` (2D); `m6-spike-2` `82c33dd8` (3D) | `/index.html`; Spike 2 also `/spike2/index.html` | Streamed continuous terrain | Production streaming, GPU/frame pacing |
| Fauna R4 | `wp-03c-r4` `8e5c3897` | `/spike2/live/index.html?faunaFixture=biped` | Corrected inspection, fixtures, contact, budget | Ordinary gameplay; visual acceptance |
| Fauna R5 | `wp-03c-r5` `18b5653` | `/spike2/live/index.html?faunaFixture=fish&lat=17.5&lon=-167.5` | Habitat guards, area coverage, plan-aware fixtures | Visual acceptance of biped/hexapod/flyer |

**Canonical 3D versus experimental visual advances.** Canonical `main` already contains the optional
WebGL globe/system/close-up through `vis3d-loader.js`. The M2–M6 branches are later, separate,
**unmerged** experimental stacks. Do not present canonical 3D as those milestones, or those milestones as
the only 3D capability.

**Native browser qualification (2026-12-03).** This host rendered the spike2 live R4/R5 pages in Chrome
(1280×800, WebGL via ANGLE/D3D11) with zero page or console errors; the captures in
`wp-03c-r5:evidence/r5/` are from that browser. The canonical 2D `index.html` was **not** re-run in this
session, so the exact-pin page gate for AUD-010 remains open. Do not generalise a spike2 result to the
canonical page.

---

## 5. Current workstreams

| Workstream | Owner | State |
|---|---|---|
| Canonical 2D simulation, saves, lineage | Freebuff | Implemented; AUD-010 page gap open |
| M1–M5 visual milestones | Freebuff | M1 pending; M2–M4 conditional; M5 submitted, not accepted |
| M6 continuous terrain | Freebuff / Director (budget) | Spikes 0/1/2 delivered; production not authorised |
| M6-REP-01 stable anchors | Freebuff | R4 candidate; further correction required |
| WP-03c fauna | Freebuff | R4 technical gates; R5 successor `18b5653` with mixed visual result |
| PERF-003 | Codex | 13 evidence branches; no acceptance |
| WORLD-PERSISTENCE-001 | Freebuff | R1–R3 published; R4 delivered for archival |
| Independent verification | GPT / Codex | Per item; no self-acceptance |

---

## 6. Corrected coastal evidence

The coastal coordinate is documented in the development register at
`2358ab31…:AI-COLLABORATION/reference/AOD-002-DEVELOPMENT-REGISTER.md` (lines 744–750):

```
?lat=17.5&lon=-167.5&fauna=1&flora=1&fungi=1
```

Reproduced against R4 before any R5 change: **76 representatives — 12 fish / 42 flyers / 22 quadrupeds**;
824 matrices (728 capsule + 96 membrane); 0 errors. Evidence: `wp-03c-r5:evidence/r5/coastal-r4.json`.

The earlier statement that no reachable site was below the water line was wrong: the R4 Set A fixtures
were placed at terrestrial sites and did not test this override. Fish and worm are now admitted at this
coast in water at least 0.35 m deep; their **visual** qualification remains partial (fish) or limited
(worm), and is not accepted.

---

## 7. Verified, accepted, failed, unevaluated

| Class | Item | Basis |
|---|---|---|
| **Proposed** | This onboarding successor; R5 visual acceptance | Awaiting Director approval |
| **Implemented** | R5 habitat/coverage/anatomy corrections; audit reconciliation | `wp-03c-r5` `18b5653`; audit `5270ad9` |
| **Verified** | Coastal 12/42/22; non-finite/zero-sample refusals; diagonal probes; water depth; area gate; locomotion (23/24 moved, max 2.93 m in 2 s) | Reproduced measurements and tests |
| **Verified (historical scope)** | AUD-001 naming, AUD-002 split timer, AUD-003 save markup, AUD-004 split-step and the other rows marked in the audit crosswalk | Original report; scope and caveats retained |
| **Accepted** | No current milestone or visual surface | Director acceptance only |
| **Failed** | R4 visual qualification (four images); R5 visual qualification of biped, hexapod, flyer; fish only partly legible | Personally inspected captures |
| **Unevaluated** | Canonical 2D page at the exact pin; production M6 streaming; M7 save schema; WPI R4 acceptance | No run or no decision |

“No current milestone is accepted” does **not** mean nothing was ever verified. The narrow historical
findings above remain verified within their recorded scope.

---

## 8. WORLD-PERSISTENCE-001

- **R1 published:** `research/world-persistence-001` `9fc50d02`.
- **R2 published:** `research/world-persistence-001-r2` `48e0e725`.
- **R3 published:** `research/world-persistence-001-r3` `2f4ec70b` (present on the remote; fetch it before
  citing locally).
- **R4 delivered for archival:** package with its own README/tests; archival branch
  `research/world-persistence-001-r4` (`ee0c6c8e`). 40/40 population tests passed on archival. No
  acceptance is implied by archival.

R2 fixture bytes remain byte-identical; do not recut them.

---

## 9. Audit perspectives

Three independent perspectives, not one:

1. **Freebuff implementation audit** — branch `audit/hyper-audit-002-freebuff`,
   `AI-COLLABORATION/audits/HYPER-AUDIT-002/FREEBUFF-REPORT.md` (`6ed473c`), with its R4 image bytes.
2. **Freebuff reconciliation (this cycle)** — same branch,
   `AI-COLLABORATION/audits/HYPER-AUDIT-002/FREEBUFF-RECONCILIATION-002-F.md` (`7bf0ba3`).
3. **Codex independent observations** — branch `codex/aod-002-audit-01` (`ff9542b5`).

GPT's research ownership and Codex verification are recorded in `AUDITOR-RESPONSE.md` and
`DEV-RESPONSE.md`; they are not merged into the developer report.

---

## 10. Current blockers

1. **AUD-010 page-tier gap** — canonical 2D page not re-run at the exact pin; visual acceptance waits on
   a supported page run.
2. **Fauna visual credibility** — biped, hexapod and flyer remain unqualified; fish is partial. Technical
   admission is not visual acceptance.
3. **M6 content budget** — the Director's number fixes ring/LOD; production streaming cannot be specified
   without it.
4. **M7 placement schema** — explicit `pid` + local coordinates versus array replacement. Save-schema
   decision not taken.
5. **Status fragmentation** — registers carry different vocabularies and stale canonical SHAs.
6. **Missing external archives** — CIV-ADAPTER-02, LP-01, LP-01-STREAM, LP-01-BRIDGE, WORLD-RESEARCH-001,
   TAXONOMY-001 remain absent; WPI R3 is remote-only in this clone.

---

## 11. Protected decisions

- **D-001** naming must not consume the simulation random stream; reference hash `ecec09ef88056d09`.
- No reference-hash re-cut, save-schema change, simulation-rule change or threshold adjustment without
  Director authorisation.
- R2 research evidence stays byte-identical.
- `tests/serve.js` is Codex-owned.
- Fixtures are synthetic (`derived-fixture`) and never replace the record-driven path.
- A milestone is accepted only by the Director, on evidence, in writing.

---

## 12. Induction checklist

- [ ] `git rev-parse main` equals `5011a3c…`.
- [ ] Read the playtest charter; confirm the playtester role and the no-code rule.
- [ ] Serve a clean worktree at `127.0.0.1`; record branch and SHA.
- [ ] Create a world; inspect one lineage; perform one save round-trip.
- [ ] View one canonical 3D surface and one experimental visual branch; label them correctly.
- [ ] View M6 as an experiment, not production.
- [ ] View one fauna R4 failed image and one R5 capture; label both synthetic/experimental.
- [ ] Read the corrected coastal evidence; do not repeat the “no water” claim.
- [ ] Report with branch, SHA, seed, fixture and steps; modify nothing.
- [ ] Send the note to the Director; acceptance remains the Director's.

---

*Proposal only. `PLAYTEST-CHARTER.md` is retained unchanged. This document does not merge, recut a
reference, change a save schema or alter a threshold.*
