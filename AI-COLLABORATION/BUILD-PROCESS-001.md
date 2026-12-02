# BUILD-PROCESS-001 — Spore 2: Planet Lab | Collaboration and Build Handbook

**Revision:** 1 — December 1, 2026 (project local date). **Status:** proposed consolidated onboarding and operational handbook, for Director ratification and documentation-only publication. **Author:** independent auditor. **Intended path:** `AI-COLLABORATION/BUILD-PROCESS-001.md`. **Repository:** `JexBrobeck/spore2-snapshot`.

This handbook gathers existing rules and the practices established in recent relayed directives. It does not authorize implementation, accept a milestone, merge a branch, replace an existing approved protocol, or grant a new permission. Historical source records remain unchanged. A short proposed root `AGENTS.md` accompanies this document. Where a proposed consolidation conflicts with a ratified rule, the ratified rule governs until the Director records a resolution.

## 1. Start here: every collaborator

Before changing or testing anything:

1. Establish your role and the latest assignment from the Director. If there is no implementation authorization, read and investigate only within the assigned scope. A proposal is not authorization.
2. Read `AI-COLLABORATION/README.md`, `AI-COLLABORATION/reference/COLLABORATION-PROTOCOL.md`, `AI-COLLABORATION/GATE-POLICY.md`, and the relevant accepted specification, audit findings, evidence succession record and acceptance register. Playtesters must read their charter and scenario matrix.
3. Inspect the actual Git state: repository, branch, full HEAD, remote head, working-tree cleanliness, base and the intended target SHA. Never assume `main`, a branch name, a screenshot, a report's abbreviated SHA or a previous session's context is the target.
4. Identify active freezes, allowed files, prohibited changes, existing failures and the required evidence. Report conflicts before acting outside scope. Use an isolated worktree or branch for changes; preserve any existing uncommitted work.
5. Use the repository as durable project memory. Chat is for relaying assignments and findings, not the only copy of technical evidence. A fresh collaborator must be able to resume from published artifacts.
6. The Director relays instructions between tools. No collaborator may invent a message from another AI, claim it has executed work without evidence, or grant itself authority.

Suggested opening handoff (not a new mandatory gate): `Role / assignment ID / target SHA / branch / allowed scope / required gates / known blockers / next action`.

## 2. Roles, authority and independence

| Role | Responsibility | Boundary |
| --- | --- | --- |
| Director (human) | Product priorities, resource allocation, protected decisions, final authority, approved integration | Resolves conflicts and grants or withholds authority |
| GPT — independent auditor, advisor and designer | Inspect source and reports; reproduce when possible; raise findings; assess evidence and proposals; develop specifications; approve bounded work within delegated scope | Source inspection is not execution; no self-verification of its own implementation; no unilateral protected decisions or main merge |
| Freebuff — developer | Implement authorized features and corrections, run gates, deliver source and evidence, respond to findings by ID, maintain registers and documentation when assigned | Cannot mark its own fix independently verified or self-accept a milestone |
| Codex — technical engineer and independent execution verifier | Native/browser diagnostics, tooling, reproducible performance attribution, bounded candidate implementation when specifically authorized, validation of another agent's work | Separate worktrees; if Codex implements a candidate, its own tests are developer-side evidence for that candidate and independent review remains necessary |
| Claude — independent playtester | Actual player-facing play, observe behavior, classify findings, report evidence and emergent stories, recommend tests | No source fixes, no altered fixtures, no debug tools unless the assigned scenario explicitly permits them; does not close audit ledger findings |

The existing README names GPT-6, Freebuff, Claude and the Director. This handbook includes Codex's subsequently established role. Names describe responsibilities rather than a guarantee of the model or tool available in a particular session. Delegated auditor approval is specific to the scope granted by the Director. The Director remains final authority. If the auditor is acting as designer, review of its own proposal is still distinct from independent acceptance of implementation.

## 3. Protected decisions and boundaries

The six protected decisions in the existing README are authoritative:

- **D-001:** Cosmetic randomness is isolated from simulation randomness. Naming, presentation and decoration use separate deterministic streams.
- **D-002:** Watching never changes the world. Compare matched worlds at the same completed model step; do not confuse different clock speeds, pauses or camera residency with causal effects. Explicit intervention is distinct from observation.
- **D-003:** Causes are recorded when events happen, with the state that produced them. Inference after the fact is labelled as inference, never substituted for an actual cause record.
- **D-004:** A save resumes exactly, including mid-year work and the future sequence. Reference identity hashes and migrations are protected.
- **D-005:** `seaLevelM` is physical; display smoothing (`seaReadM`) cannot feed the model.
- **D-006:** A check must measure its own claim, comparing identical starting state and matched times or controlling drift.

Changes to these require the Director's agreement recorded as a new decision, not a code comment or an updated expectation. Refer to COLLAB-001 for visual decisions D-A through D-K and subsequent amendments; do not substitute this summary for their exact terms.

Additional active working practices established in relayed development directives: no unapproved simulation changes, save-format changes, reference-hash recuts, acceptance-threshold changes, integration of experimental rendering, main merges, or progression to a held milestone. Presentation-only density, reconstructed layouts and generated fine relief must not be reported as authoritative populations, historical structures or recorded geography. Preserve actual recorded quantities and their units. Renderer quality, camera and observation cannot decide which causal individuals exist. These are working constraints, not a newly numbered D-series amendment.

## 4. Precedence and scope control

A ratified Director decision and the specifically authorized specification govern the assignment. An older freeze remains in force unless a later explicit authorization changes its scope. A permission to explore on an isolated branch is not permission to integrate. A permission to publish evidence is not permission to edit production. A design library entry, including MASTER-001 and ART-001, is guidance only until a bounded implementation directive names its scope.

Source establishes what the named build does; accepted specifications establish what it is meant to do. When they disagree, record a finding rather than silently modifying the spec or assuming current behavior is correct. Raw evidence governs over a narrative that overstates it. Neither a later report nor a more recent timestamp automatically overrides the prior acceptance specification.

Use explicit stages: proposal → direction reviewed → authorized implementation → candidate delivered → independent evidence review → accepted for a named purpose → authorized integration. A candidate can be accepted for a narrow diagnostic or correctness purpose while the encompassing milestone remains withheld. Record which stage is meant; do not compress them into “done.”

## 5. The build loop

```
Director priority / scoped assignment
    -> auditor and developer clarify contracts and measurable acceptance
    -> isolated implementation and developer-side tests
    -> durable source + evidence checkpoint, published and identified
    -> independent source/test/runtime review, findings by ID
    -> focused revision or evidence collection
    -> independent disposition of each finding and gate
    -> explicit integration approval (if all applicable conditions met)
    -> post-integration identity/gate checks and recorded succession
```

A development report must name parent/base, implementation SHA, evidence SHA, branch, exact manifest, tests and raw outputs, changes outside scope (if any), remaining risks, and what is held. Report observed failures, including failed attempts that led to the final design. A report's statement of completion is not an acceptance decision.

The auditor's response identifies the reviewed SHA and evidence paths; states what was independently executed, source-reviewed, reported by another agent, or not accessible; names findings and their concrete source/reproduction; gives disposition, authorization and held scope. A follow-up directive answers the observed findings and must not silently expand a held feature. Keep the implementation task narrow enough to finish or checkpoint safely. If blocked, preserve valid partial results; do not fabricate a green run.

## 6. Git discipline and parallel workstreams

- Canonical `main` is a protected integration line. Use isolated candidate branches/worktrees from the authorized base. The frozen production target, diagnostic tooling commit, candidate commit, evidence commit and current main commit can be five different identities.
- Record `git status --short`, `git rev-parse HEAD`, base/head and changed paths. Inspect both tracked changes and relevant untracked state before evidence execution. If the worktree contains another person's changes, do not reset, clean or overwrite them.
- Keep source implementation, pure documentation and raw evidence changes distinguishable. Use ordinary additive commits; no rebase, amendment, squash, force-push or history rewriting over a frozen or reviewed line. Preserve rejected candidates when they carry meaningful evidence.
- Publication: use the authorized credential mechanism or Director's explicit publish action. Confirm remote head with the actual full SHA and check direct artifact paths at that commit. Do not store secrets or tokens in source, logs, command history or evidence. A local commit is not a remote publication.
- If push fails, preserve local commit identities, exact changed files and evidence. Where authorized and feasible provide a durable Git bundle plus manifest/checksums or equivalent recovery artifact; do not claim remote review readiness. If neither route works, stop destructive operations and report the blocker.
- No implicit branch merges, cherry-picks, deployment or retargeting. An approved evidence SHA permits only that named diff when integration is explicitly authorized, not the whole branch or its parents. Confirm resulting source identity and artifact bytes. A new target requires explicit evidence succession, with old evidence still labelled by the old SHA.
- Evidence branch publication and candidate acceptance are separate. COLLAB-001 describes the established Codex detached-worktree and human publication workflow; direct agent publication is permissible only when authorized and successful, not a new default permission.

## 7. Gates and tests

The gate policy requires distinct model and page records. A pass in one never implies a pass in the other.

| Gate | What it establishes | Required record |
| --- | --- | --- |
| Model | Simulation, saves, model invariants, relevant documentation/contract checks | Actual suite invocation, tier, SHA, per-suite counts, timestamps, exits, ran/notRun, failures |
| Page | Browser functionality and layout | Named tests, environment, SHA, phone 400×850 and desktop 1400×850, errors and output |
| Feature-specific | The exact new contract or defect | Named fixture, independent expected values, positive and negative controls, commands, outputs |
| Performance | Defined timing and resource bounds in a qualifying environment | Matched baseline/candidate, validity guards, sufficient observations, raw samples, exact measurement semantics |
| Visual/UX | Specific visual properties and player experience | Actual captures or playtest observations, view/camera, expected vs observed, known limitations |

The last three rows summarize supplementary gates; they do not replace the two canonical gates or invent new pass thresholds. Refer to the active visual acceptance register and audit tooling specification for criteria. A screenshot is evidence of one state, not a browser gate; phone-emulated viewport is not a physical phone test; a playtest is not an automated gate.

Existing `tests/README.md` documents `node tests/run.js`, `--full`, `--stress`, `--pages`, `--planted`, `--only a,b`, `--build N`, and individual page harness `node tests/serve.js tests/v_saves.js` with W/H/CPU/RAF options. Confirm commands against the target revision. Do not run the full suite merely to produce a count if constraints make completion impossible; record incomplete execution and missing suites. Do not confuse a targeted suite with full aggregate acceptance.

Expected values must come from frozen fixtures, approved ranges, independent calculations or invariants, not from reusing the code under test to generate its own answer. Include negative controls when appropriate; a constant zero counter cannot verify no duplicates or no disposal. Preserve known-defect assertions as explicit evidence, not passing acceptance criteria. Replace them only with a genuine positive test after a supported fix and record the rationale.

A valid run can fail. An invalid run is not a performance failure or pass. A valid but insufficient run cannot evaluate the gate. Record skipped, timed out, blocked, insufficient and not-run separately; no silent retry until the invalidity is understood and authorized. Historical results are never backfilled. A new baseline is a current measurement at that named commit, not a claim about a historical build.

## 8. Performance and renderer evidence

Use the established PERF-003 discipline: validate environment and bootstrap, isolate variables, bind to exact implementation and tooling, preserve raw artifacts before interpretation. For native comparisons, match device, GPU/driver/backend, OS, browser, runtime, viewport, DPR, quality, fixture, camera, timing windows, instrumentation, clock state, CPU emulation and entry history. Distinguish genuinely cold entry, warm reentry and steady-state movement. Use predeclared repeat counts and sufficiency requirements, not a best run selected afterward.

Measure distinct things distinctly: elapsed frame interval, CPU callback, driver/API call duration, trace span, render submission, JS heap and geometry/material/instance residency. Inclusive intervals may overlap; do not add them as independent costs. Counts and estimated allocation sizes are not measured GPU bytes. A throttled cloud browser is useful for visual or functional checks but not proof of native hardware smoothness. Separate emulated CPU throttling from actual physical mobile performance.

For renderer changes, verify resource lifetime and actual disposal events, shared versus owned resources, context loss and recovery, final teardown, repeated transitions, compatibility invalidation and stale state. Compare actual mesh topology, edge heights, placement identities and transforms when the claim is visual/geographic equivalence. Planner statistics are not rendered geometry. Cache hits are not speedups. Establish fidelity and non-mutation separately from timing. Do not move thresholds because a candidate is slow.

## 9. Permanent evidence preservation (standing relay practice)

Meaningful evidence checkpoints must survive chat history, session resets and tool exhaustion. Store under `AI-COLLABORATION/renders/<milestone>/<revision>/` or the existing deposit convention; follow GATE-POLICY for `tests/results/` and `docs/screens/` where applicable. Do not rename historical directories gratuitously. Include raw JSON/logs, test output and exits, before/after and rejected screenshots, desktop/mobile captures, traversal sequences or video where available, profiles/traces, reproduction scripts, environment and acceptance decisions. For large artifacts use approved durable retrieval with checksum and path; no ephemeral link as the sole copy.

Each evidence deposit has a checkpoint and manifest or EVIDENCE-INDEX.md naming path, revision, exact SHA, requirement/finding, expected/observed, pass/fail/not evaluated, device, viewport, DPR, quality, camera/coordinates, seed, calendar/geological time, controls, tool versions and commands when relevant. Capture failures and unavailable artifacts are explicit. Preserve original bytes and SHA-256 for supplied documents, raw results and meaningful files. A Git blob hash and SHA-256 are different identifiers. Verify actual remote access. Never fabricate, overwrite, trim or normalize a historical artifact to make a report consistent. Correct by additive note or successor revision. Recreated screenshots are labelled recreations, not original captures.

When the author is unable to write, the Director may relay the original text. The developer copies without edits, records date and measured checksum, and reports discrepancies. Do not claim byte identity from a filename, size or interface digest alone if actual bytes cannot be checked. Use a separate index/archive record to preserve unchanged originals; the file cannot contain its own future commit SHA, so record that SHA in the delivery or an additive follow-up.

## 10. Findings, disposition and decision records

Use `AUD-NNN`, `DEV-NNN`, `D-NNN` as in the existing README; workstream labels such as `PERF-003` or `LIVE-R2-01` identify the subject and should be cross-referenced rather than silently renumbered. Record owner, severity, confidence, reproducibility, scope, commit, evidence, expected and actual behavior and next step. Keep disagreements visible.

Audit severity: P0 corruption/loss/forgery; P1 broken invariant; P2 subsystem or measuring-contract defect; P3 calibration/clarity/question. Claude's charter has a separate playtest severity scale including P4 observation; retain its preliminary category and confidence and let the auditor map it into the audit ledger. Do not change the established definitions.

Statuses from README: Open (auditor), Acknowledged / Disputed / In progress / Fixed (developer), Verified or Rejected (auditor), Deferred (both with Director and recorded reason/revisit condition). Fixed is not Verified. Verification explicitly names mode: source-and-test review or independent runtime execution. The auditor can verify a particular source-level correction and still withhold a wider gate. A milestone acceptance requires all applicable criteria or an explicit authorized exception; status must be expressed by scope and SHA.

Decision record: decision ID, date, question, alternatives, evidence, chosen rule, rationale, Director authorization or delegated scope, impacted files/gates, remaining limitations. Keep decisions traceable to the relevant specification and register. Do not hide a new rule in a regression expectation.

## 11. Claude's first session

The authoritative playtest procedure is `PLAYTEST-CHARTER.md`, including its Annex A, and `PLAYTEST-SCENARIOS.md`. The charter is Director-authored; do not replace it with this onboarding summary.

- Obtain the Director-approved playable target SHA. Do not assume that the most recent experimental branch is ready to play or that main passes all gates. Serve the target repository folder as a static site and open root `index.html`. Record the exact SHA, environment, platform/browser and viewport. No `?nostart`, no test harness, no privileged console by default. If the page cannot run, record a stability finding and stop that scenario rather than drawing conclusions about the model.
- Choose one assigned scenario. The existing matrix includes S0 lineage marker, S1 untouched world, S2 struggling ecosystem, S3 predator pressure, S4 catastrophe, S5 evolution, S6 civilization, S7 pressure, S8 deep time, S9 intervention and S10 historian. The original suggested order begins with S0; check whether earlier findings have been resolved and which scenario the Director wants now. No claim that a historical open item is still open without checking its current disposition.
- Use the actual start menu and Normal/Unlimited as specified. For fixtures import `tests/fixtures/<name>.s2w.txt` (not the companion recipe JSON). If needed rename a copy to `.s2w` without altering content. Record mode, seed if known, initial year, conditions, lineages, populations, pace and whether new or imported. Pause at checkpoints; distinguish calendar time from geological time and local Close-up pause. Follow the exact revision's clock rules.
- Observe naturally in exploratory play; distinguish structured and stress tests. Record the actual action, observation, interpretation, hypothesis and proposed discriminating test. Do not call an unfamiliar outcome a defect solely because it is unfamiliar. Do not call simulated activity meaningful emergence without evidence. Prior calibration results are not new findings.
- No Lab, debug globals, scripted driving, save edits, source fixes or privileged manipulation except the specific Lab use authorized in the scenario matrix or a later explicit directive. Reading source is not a substitute for playing. Do not modify another agent's worktree.
- Preserve screenshots, the in-game Chronicle Markdown where relevant, logs and exact exported fixture for reproducible defects. Do not disclose unrelated private information. One scenario, one session, one report named `PLAYTEST-YYYY-MM-DD-S<nn>.md` per the matrix; if unable to write, relay the same text unchanged. The developer/auditor manage the audit ledger; Claude reports findings and does not self-close them.

Report sections: session summary; start/end world state; chronological major events; finding cards with category, severity, confidence, evidence, reproduction and expected-vs-observed; emergent stories; system assessment; unanswered questions; smallest follow-up tests. A successful playtest can reveal severe defects; a technically correct game can be boring. Evaluate both.

## 12. Closeout templates

### Developer / engineer delivery

```
Assignment / role / date:
Base / implementation / evidence SHA / branch / verified remote head:
Scope and manifest:
Finding-by-finding changes and residual risks:
Commands, environment, fixtures, exit codes, raw artifact paths:
Model gate: pass / fail / incomplete / not run (details)
Page gate: per viewport and environment (details)
Feature/perf/visual gates: validity, sufficiency, result, limitations
Evidence index / checksums / missing artifacts:
Protected decisions unchanged? Exceptions authorized by:
Unpublished work / blockers / exact resume instructions:
Explicitly NOT claimed / NOT authorized:
```

### Independent audit

```
Assignment / exact reviewed SHA / evidence identity:
Scope: inspected source, reviewed tests, independently executed tests (separate)
Verified results vs developer-reported results:
Finding ID / severity / confidence / source or repro / expected / actual:
Disposition by finding and applicable gate:
Approval granted for exactly:
Approval withheld for exactly:
Next corrective directive / blockers / limitations:
```

### Session handoff

Use one short, persistent record: branch + full remote SHA; frozen target and tooling; next bounded task; unfinished gates; existing evidence index; known failures and invalid attempts; reproduction command; ownership and exclusions. A usage limit or inaccessible browser is a blocker, not an excuse to silently omit the handoff. Preserve what is already valid before opening a new candidate.

## 13. Verified snapshot and how to avoid stale onboarding

Repository tree and source inspected on December 1 project local date:

| Identity | Role at this review, not perpetual current state |
| --- | --- |
| `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5` | canonical main; hosted workflow-only integration |
| `2b21e91bb0c05656c61cf00b2b518e388a6a0550` | frozen M1 production successor for existing PERF investigation; M1 acceptance withheld |
| `f8f443652e3b893576cba68ce5b07a4062549b4f` | isolated geometry-reuse candidate, provisionally approved for comparative testing |
| `868bce86b0a54b06dd9e376c750cd1332aedaad4` | candidate correctness evidence, native benefit not established |
| `61273da5778f431bf2883147c3b8cab4a4dae88f` | last inspected M6 Spike 2.5 experimental branch, revision 3 assignment underway; milestone unaccepted |

The existing README, gate policy, collaboration protocol, charter and evidence succession records exist on main. Several contain dated current-position tables. Read them as records of their revision, not a live status service. The latest verified branch, actual ledger and authorized directive govern current work. This handbook's snapshot is likewise historical from the moment a new commit lands.

At this review, the experimental branch contains seven design proposals including the Cosmos batch and PLAYER-001; MORPH-001, MASTER-001 and ART-001 are awaiting or undergoing publication through relays. Do not assume a document is on main because it exists on another branch. Use `reference/DESIGN-BIBLE-INDEX.md` and `reference/INDEX.md` at the named branch for actual availability. No long-term design implementation is authorized here.

## 14. Source map and adoption

Existing canonical sources (all inspected at main `5011a3c` except as labelled):

- `AI-COLLABORATION/README.md` — roles, channel, protected D-001…D-006, severity/status and verification distinction.
- `AI-COLLABORATION/reference/COLLABORATION-PROTOCOL.md` — repository archive, scope freeze, D-A…D-K, Codex evidence publication and exact SHA integration.
- `AI-COLLABORATION/GATE-POLICY.md` — model/page gates, historical evidence policy.
- `AI-COLLABORATION/COLLAB-001-EVIDENCE-SUCCESSION.md` and `COLLAB-001-EXECUTION-EVIDENCE-DISPOSITION.md` — successor identity and validity distinctions.
- `AI-COLLABORATION/PLAYTEST-CHARTER.md` and `PLAYTEST-SCENARIOS.md` — Claude role, instrumentation, scenarios and report conventions.
- `tests/README.md` — test invocations, fixture recipes, independent checks, switch-off experiments.
- `AI-COLLABORATION/reference/VISUAL-ACCEPTANCE-REGISTER.md` on experimental branch `61273da` — consult active version for visual status. Its existence was verified; this handbook does not recut its thresholds.
- Recent relayed permanent evidence policy, PERF-003 and M6 audit directives — later working practices consolidated in §§3–9, not a claim that all these practices are already recorded together in main.

Proposed adoption: preserve this file and the short root `AGENTS.md` in a separate documentation-only commit based on the authorized branch; update existing README/index with a pointer only if explicitly assigned. Verify exact bytes, direct links, and all referenced paths. Director approval is needed to adopt it as governing onboarding guidance; canonical integration remains a separate decision. Do not alter the Director's charter, historical records, technical gates or original design proposals.

This review inspected repository trees and documents, not a new runtime test. It cannot guarantee behavior of a new AI or access to private tools; the purpose is to make the shared standards discoverable and auditable. The proposed root entry point and consolidated templates are new recommendations, not already adopted rules.
