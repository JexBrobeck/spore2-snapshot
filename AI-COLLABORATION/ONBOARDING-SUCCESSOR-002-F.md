# Onboarding — current successor (002-F)

**Status:** documentation-only successor combining `ONBOARDING.md` (`a9125d8`) and
`ONBOARDING-CURRENT-STATUS.md` (`2419061`). Prepared for separate Director approval. **Not merged.**
**Date:** 2026-12-03. **Pre-induction checkpoint:** corrected after independent verification of the four
branch heads and inspection of all six R5 captures. Developer-reported results are labelled as such;
independent verification is named separately.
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
| **Freebuff** | Implements, measures, publishes evidence on a working branch; **implementation and reproduction support** for WORLD-PERSISTENCE-001 | Merge, self-accept, alter a gate, change simulation rules |
| **Codex** | Native-environment execution; **independent verification** of WORLD-PERSISTENCE-001 and other items where separate | Accept on the developer's behalf |
| **GPT-6.2** | **Research ownership** of WORLD-PERSISTENCE-001; audits source, evidence and repository identity; withholds acceptance | Implement or silently revise the record |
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

### 3.1 Which worktree holds each playable entry

| Entry | Worktree in this workspace |
|---|---|
| Canonical 2D and canonical 3D (`main` `5011a3c`) | `spore2-snapshot/` |
| Fauna R3 (`81e0935`) | `R3-fauna/` |
| Fauna R4 (`8e5c389`) | `R4-fauna/` |
| Fauna R5 (`18b5653`) | `R5-fauna/` |
| Audit evidence and reports | `hyper-audit-002/` |
| Onboarding documents | `onboarding-status/` |
| WORLD-PERSISTENCE R1 (`9fc50d02`) | `wpi-r1-286062b2e6824d2fb1800841115d4aea/` |
| WORLD-PERSISTENCE R2 (`48e0e725`) | `wpi-r2-252ec868f05c4dd8bd1557705a3ae80e/` |
| WORLD-PERSISTENCE R4 Freebuff archive (`ee0c6c8e`) | `wpi-r4-archive/` |
| Living Atlas, M2–M5, M6 spurs, terrain R3.1 | **No worktree here**; branch-only pins. Create one with `git worktree add ../m5 13f407c` (or the named pin). |

`R2-baseline/` is a detached worktree at `15906d9`, not a playable milestone. Serving any worktree root
still exposes the same entry paths in §4.

---

## 4. Exact preview pins (not accepted builds)

| Target | Branch / SHA | Entry | Expect | Do not claim |
|---|---|---|---|---|
| Canonical gameplay | `main` `5011a3c` | `/index.html` | 2D planet, speciation, lineage, saves, ledger, editor | 3D, M2–M6 or fauna; accepted status |
| Canonical 3D | `main` `5011a3c` | `vis3d-loader.js` path from `index.html` | Optional WebGL globe, system view, close-up | That 3D began with the later visual branches |
| Living Atlas | `visual-005-living-atlas-interface` `810af9c3` | `/index.html` | Atlas/observation interface | Acceptance; independence from M5 |
| Cosmic / planetary | `visual-003-m2-cosmic-exploration` `982d5c8e`; `visual-005-m4-planetary-immersion` `188a4964` | `/index.html` | System view; one derived planetary look | That “conditional” means accepted |
| M6 terrain | `m6-spike-1` `ee3d925c` (2D); `m6-spike-2` `82c33dd8` (3D) | `/index.html`; Spike 2 also `/spike2/index.html` | Streamed continuous terrain | Production streaming, GPU/frame pacing |
| Terrain R3.1 | `m6-edge-01-continuity` `d08d5b1` | `/spike2/index.html` (branch-only worktree) | Periodic detail and repaired seam comparison | Continuity, production streaming or M6 acceptance |
| M5 living planet | `visual-006-m5-living-planet` `13f407c` | `/index.html` (branch-only pin; the branch has no `spike2/` tree) | Living-planet surface presentation | Acceptance, worker cancellation or GPU qualification |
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
| WP-03c fauna | Freebuff | R4 technical gates; R5 successor `18b5653` with mixed visual result; visual acceptance withheld |
| BASELINE-001 | Codex / GPT-6.2 | Reference-provenance expectation unresolved; no recut |
| PERF-003 | Codex | Evidence branches; shader follow-up; no Candidate 6 timing verdict or acceptance |
| QA-002 | Codex | QA-002-SAVE remains intermittent; toolkit is a separate research package; no acceptance |
| WORLD-PERSISTENCE-001 | GPT-6.2 / Codex / Freebuff | R1–R4 published; both R4 archives; research ownership GPT-6.2, independent verification Codex, implementation/reproduction support Freebuff |
| Independent verification | GPT-6.2 / Codex | Per item; no self-acceptance |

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
| **Implemented** | R5 habitat/coverage/anatomy corrections; audit reconciliation | `wp-03c-r5` `18b5653`; audit `7bf0ba3` |
| **Verified (independent)** | All four published branch heads; all six R5 captures personally inspected; additive audit reconciliation approved within its corrective scope; R5 nonfinite/zero-sample/missing-flight-level rejection given scoped source approval | Independent Auditor checkpoint |
| **Developer-reported (not independent)** | Coastal 12/42/22; diagonal probes; water depth; area gate; locomotion (23/24 moved, max 2.93 m in 2 s); cache/eviction counts | Freebuff measurements and tests |
| **Verified (historical scope)** | AUD-001 naming, AUD-002 split timer, AUD-003 save markup, AUD-004 split-step and the other rows marked in the audit crosswalk | Original report; scope and caveats retained |
| **Accepted** | No current milestone or visual surface | Director acceptance only |
| **Failed** | R4 visual qualification (four images); R5 visual qualification of biped, hexapod, flyer; fish only partly legible | Personally inspected captures |
| **Unevaluated** | Canonical 2D page at the exact pin; production M6 streaming; M7 save schema; WPI R4 acceptance; visual acceptance of all six organisms | No run or no decision |

“No current milestone is accepted” does **not** mean nothing was ever verified. The narrow historical
findings above remain verified within their recorded scope.

---

## 8. WORLD-PERSISTENCE-001

**Ownership:** research ownership GPT-6.2; independent verification Codex; implementation and reproduction
support Freebuff.

**All four research increments are published:**

- **R1:** `research/world-persistence-001` `9fc50d02`.
- **R2:** `research/world-persistence-001-r2` `48e0e725`.
- **R3:** `research/world-persistence-001-r3` `2f4ec70b`.
- **R4, Codex transport-preserving archive:** branch `codex/research-audit-archives`, commit `8f89c381`,
  path `AI-COLLABORATION/research/WORLD-PERSISTENCE-001/R4/` (README and `SHA256SUMS` present).
- **R4, Freebuff reproduction archive:** branch `research/world-persistence-001-r4`, commit `ee0c6c8e`,
  path `research/world-persistence-001-r4/`; `sha256sum -c` passed and `node --test` reported 40/40 on
  archival.

Both R4 archives preserve the delivered bytes; they are archival, not acceptance. R2 fixture bytes remain
byte-identical; do not recut them.

---

## 9. Audit perspectives

Three perspectives, three actual locations:

1. **Freebuff implementation audit** — branch `audit/hyper-audit-002-freebuff`,
   `AI-COLLABORATION/audits/HYPER-AUDIT-002/FREEBUFF-REPORT.md` (`6ed473c`), with its R4 image bytes.
2. **Codex independent HYPER-AUDIT-002 report** — branch `codex/env-001-runner`, commit `23bad92`,
   `AI-COLLABORATION/audits/HYPER-AUDIT-002/CODEX-REPORT.md`. It records BASELINE-001, ENV-001/HA2-03,
   HA2-04, WP-03c, PERF-003 and QA-002 findings.
3. **GPT-6.2 report** — supplied through the independent auditor channel,
   `AI-COLLABORATION/AUDITOR-RESPONSE.md` on `main`; the repository contains no separate
   `GPT-REPORT.md`, and no such path is invented here.
4. **Three-perspective reconciliation** — branch `audit/hyper-audit-002-freebuff`,
   `AI-COLLABORATION/audits/HYPER-AUDIT-002/FREEBUFF-RECONCILIATION-002-F.md` (`7bf0ba3`).

The corpus therefore has a Freebuff report, a Codex engineering report and a GPT auditor report, plus the
reconciliation that states where they agree and where they do not.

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
   TAXONOMY-001 remain absent.
7. **BASELINE-001 reference provenance** — the reference expectation is not resolved; see §11.1. No
   recut is authorised.
8. **PERF-003** — evidence exists, but no accepted performance verdict or Candidate 6 timing result.
9. **QA-002** — `QA-002-SAVE` remains intermittent; the toolkit is a separate research package and no
   acceptance is claimed.

No branch-count claim is made in this document. Counts drift; use `git ls-remote --heads origin | wc -l`
with a date if a count is needed.

---

## 11. Protected decisions

- **D-001** naming must not consume the simulation random stream; reference hash `ecec09ef88056d09`.
- No reference-hash re-cut, save-schema change, simulation-rule change or threshold adjustment without
  Director authorisation.

### 11.1 Reference provenance — three different values, no recut

These are three distinct things and must not be conflated:

| Value | Meaning |
|---|---|
| `ecec09ef88056d09` | Historical reference identity for the naming test (`t_herds`); the D-001 digest. |
| `1738def7c7ddf5d5` | The **committed expectation** for `t_towns` in the campaign record. |
| `58b00dc47b11db82` | The **current unexplained result** for `t_towns`; no accepted explanation, no recut. |

The mismatch is recorded in `AI-COLLABORATION/COLLAB-001-EVIDENCE-DISPOSITION.md`. BASELINE-001 remains
open; the historical recut has not been reproduced in its original runtime. Do not “fix” the digest.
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

## 13. R5 concerns still open after the checkpoint

Visual acceptance is withheld. These concerns remain recorded against R5:

1. **Continuous habitat containment remains unproven.** The sweep samples at a bounded step; a violation
   narrower than that step can still be missed.
2. **Land-margin comparison does not incorporate nonzero `waterLevel`.** The land test still compares
   against the default water line.
3. **Subject-area coverage, projected subject size and anatomical readability require separate
   qualification.** The coverage gate does not establish that the subject is large enough to read or that
   its anatomy is credible.
4. **Coverage omission by legacy callers remains possible.** A caller that does not supply `covered`
   defaults to covered, preserving old behaviour rather than proving visibility.
5. **Aquatic movement remains unverified.** Fish and worm were admitted and inspected, not observed
   swimming a verified path.
6. **Resident anatomy objects can survive eviction and be reconstructed.** The cache/residency report
   shows live objects outside the cache after diagnostic pressure; this is a workload limitation, not a
   bound that was solved.
7. **The artistic quality of the creatures remains insufficient.** Quadruped and worm are legible;
   fish is partial; biped, hexapod and flyer are not visually credible.

## 14. Handoff

The intensive execution window is released to Codex once every Freebuff browser, capture and test process
has exited. Documentation-only corrections may continue without competing intensive execution. No
additional browser qualification is requested before that handoff, and no merge, reference recut,
simulation-rule change, save-schema change or milestone acceptance is authorised.

---

*Proposal only. `PLAYTEST-CHARTER.md` is retained unchanged. This document does not merge, recut a
reference, change a save schema or alter a threshold.*
