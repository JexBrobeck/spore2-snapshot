# HYPER-AUDIT-003 — Independent project assessment

**Spore 2 / Second Spore (internal working name)**  
**Date:** 2026-12-04  
**Recipient:** Director (Claude)  
**Author:** GPT-6.2, Independent Auditor  
**Canonical source:** `c901ab89116c6135627f7c175d3f9ad5c46d5ec5`  
**Status:** Independent read-only review; recommendations submitted for disposition. Suggested audit designation, not an existing Director-issued ID.

## 0. Executive decision brief

**Overall disposition: continue; narrow the next integration milestones around a coherent, trustworthy playable world.**

The project has unusually broad simulation coverage for its present stage: climate, multiple biological lineages, culture, settlement and political systems, history, causal explanations, saves and several experimental visual layers. The team has also established serious evidence practices: pinned source, protected-change policies, negative controls, separate qualification and player observations, and explicit limitations. Those are substantial achievements.

The main weakness is not a lack of features. It is the growing distance between three products:

1. the headless scientific/gameplay model;
2. the authoritative game actually advanced by the browser; and
3. the player-visible representation of that model across experimental renderers.

These layers need a shared authority contract before the team can confidently claim that a calibrated planet is the planet the player experiences. The project's strongest promise remains **a planet that remembers why**. Its weakest point is the difficulty of seeing, following and trusting the consequences of its already implemented systems.

### Decisions requested on the Director's return

| Priority | Decision | Reason |
|---|---|---|
| 1 | Finish the existing PHONE-FIT qualification; diagnose PF-A15f with real release timestamps, not another broad redesign. | Current correction evidence has a real unresolved assertion. The Owner's primary platform must remain usable. |
| 2 | Complete SIM-FIX-001A and WATCH-PURITY in sequence, including qualified Linux and exact integrated-tree checks. | Both address confirmed authoritative-state defects. |
| 3 | Adopt a model-versus-browser execution-parity investigation before binding CAL targets. | The browser has an authoritative Roamer that direct Planet stepping does not advance. |
| 4 | Keep Option P as the direction, but hold production SETTLE implementation until its population-unit and reconciliation policy is resolved. | New reconnaissance shows a multi-fold population mismatch across every tested fixture, with extreme lineage-level cases. |
| 5 | Preserve the 16 historical knockout failures; split their interpretation into direct mechanisms, exposure failures, proxy limitations and emergent outcomes. | Broad retuning against these endpoints would be scientifically weak. |
| 6 | Refresh SESSION-STATE and require an exact landed-tree matrix for the next visual integration. | The nominal single source of operational authority is stale, and Living Globe predates several accepted changes. |
| 7 | Treat UX-01 as a required qualitative milestone, add an independent cold-start task observation, and select the next visual investment by demonstrated player value. | A game can pass thousands of model assertions and still fail to make the player care. |

No new candidate, merge, implementation, schema change, reference recut or host allocation is authorized by this report. Established findings and Director dispositions stand unless specifically contradicted by fresh evidence. The assigned PHONE-FIT, WHY-SUBJECT and WATCH-PURITY audits remain separate exact-pin gates.

## 1. Scope, evidence standard and current snapshot

### 1.1 Method

I retrieved the live canonical head, Director state and decisions, branch heads, source and new preflight artifacts through the repository connector. I compared candidate ancestry, inspected relevant source paths and independently calculated several descriptive ratios from the reconnaissance CSVs. I also re-read the archived calibration register, integration compatibility report, artistic-direction research and current gate policy. This is a source-and-evidence audit, not a fresh full model or browser execution. All empirical runs cited below were performed by the developer, Codex, Director or Owner; I do not represent them as my own executions. No shared host or repository writes were used.

The following labels apply throughout:

- **Confirmed source finding:** directly supported by retrieved production or harness source.
- **Recorded result:** reported in a pinned raw log, CSV or preflight; not a new independent execution.
- **Architectural risk:** a reasoned consequence that needs an experiment or design decision.
- **Recommendation:** not a binding decision or authorization.

Severity is tied to the affected contract, not to how dramatic a result sounds. A qualification blocker can exist even without a reproduced player-visible defect. I do not classify every risk as P1.

### 1.2 Frozen observations of branch heads

| Workstream | Observed pin | Current evidence / disposition |
|---|---|---|
| Canonical main | `c901ab8` | GATE-RUNTIME merged; BASELINE-001 operationally closed. No recut. |
| Director decisions | DIR-D126–D127 | Option P direction adopted; Codex worklist active. |
| PHONE-FIT | `29c340b` | Evidence commit on tested production `4755c61`; final PF-A15f failure open, not a green submission. |
| WHY-SUBJECT | `68e393d` on `why-subject-001` | Original returned candidate still at branch head at retrieval. Rebase and corrections pending. |
| SIM-FIX-001A | `b6d1da2` (tested code `234fe62`) | Rebased matched-control evidence available; qualified SF-A15 remains incomplete in archived Windows execution. |
| WATCH-PURITY | `b55c06d` | Model, forced controls and headless browser evidence published; not yet given a full Standard disposition here. |
| SETTLE reconnaissance | `ecc9795` | Five fixture families, 27 fixture observations and 38 lineage observations. |
| CAL throughput scaffold | `26aa0c2` | Six-family engineering costs; not outcome qualification. |
| Runtime divergence | `75e9b8c` | Windows trace available; matched Linux comparison pending. |
| Remaining C-A2 | `b68e8ec` | 27 suites completed, 497 PASS / 16 FAIL, all 16 in knockouts. |
| Living Globe | `bbc8a5b` (merge code `26af935`) | LG-Q1 only. Old base `ddc9503`; LG-Q2–Q6 remain unqualified. |

These are observed points, not a claim that no new commit was published after retrieval. Do not infer acceptance from branch existence. The `candidate/why-subject-001` ref did not exist; the actual branch `why-subject-001` was resolved successfully.

### 1.3 Qualitative readiness assessment

| Domain | Assessment | Rationale |
|---|---|---|
| Engineering evidence | Strong | Meaningful negative controls, protected expectations and transparent incomplete states. |
| Simulation breadth | Strong | Numerous independently exercised biological, societal and climatic mechanisms. |
| Authoritative model coherence | Needs work | Demographic inconsistency, observation authority and model/runtime distinction. |
| Scientific calibration | Early | Some good directional evidence, many conditional or weakly exposed effects, no frozen campaign. |
| Mobile usability | Improving, not fully qualified | Native Owner improvements demonstrated, remaining correction assertion open. |
| Integrated visuals | Incomplete | Valuable branch-level work is not an accepted playable integrated stack. |
| Product identity | Promising | Causal history and living worlds are a clearer identity than simply adding Spore-like features. |
| Release readiness | Not established | No basis to claim broad player retention, native sustained performance, fully green gates or production release quality. |

## 2. Critical fresh evidence: population reconciliation is a structural problem

**HA3-01 — High architectural risk; blocks freezing the SETTLE-001 production allocation rule.**

### 2.1 Source and recorded observations

Existing analysis established the town relaxation rule and its indirect size dependence through `townRadius()` (`sim.js:809, 3451–3467`). Towns independently count food in a disk and found daughters when at least one donor is near its target (`sim.js:3496–3560`). The lineage estimate `sp.pop` is calculated from cover weighted by latitude and body-size coefficients (`sim.js:3834–3854`). It is an ecological estimate, not a conserved individual census.

Codex's new reconnaissance at `ecc9795` strengthens the diagnosis substantially. Source: `AI-COLLABORATION/evidence/settle-recon/{preflight.md,fixtures.csv,lineages.csv,recon.cjs,inputs.json}`. The script uses each fixture's actual existing RNG, records calendar/step counters, and reconstructs each extant town's most recent productive catchment using the pre-update radius. It reports one matched mature observation-versus-uninstrumented fingerprint check. This is appropriate descriptive reconnaissance; the sample is not a distributional test.

| Fixture | Towns at start → +30 y | Settled headcount at start → +30 y | Represented lineage population at +30 y | Settled / represented population | Productive overlap tiles |
|---|---:|---:|---:|---:|---:|
| Settled | 3 → 29 | 148 → 31,668 | 11,892 | 2.663× | 44 |
| Mature | 9 → 36 | 3,780 → 38,904 | 11,916 | 3.265× | 35 |
| Wartorn | 12 → 45 | 5,656 → 37,438 | 15,613 | 2.398× | 23 |
| Realms | 17 → 75 | 7,740 → 56,735 | 16,710 | 3.395× | 109 |
| Ancient | 11 → 41 | 5,368 → 38,769 | 16,028 | 2.419× | 43 |

The fixture denominator sums populations of the lineages with towns, once per lineage. It is not all animals on the planet. DM-E07 target sums are incomplete where new settlements lack a recorded target; the old fixtures contain no target at year zero. Missing target data is not evidence of a zero carrying capacity. Overlap tile counts are unique productive tiles shared by at least two catchments, not the amount of duplicated food or a quantified causal effect. The underlying source uses cached `sp.pop`, which may lag the cover after later society operations; a live recomputation is still needed.

The mature continuation's +28 y record is 34 towns and 35,917 settled inhabitants, 3.03 times the represented population. The 30-year mature result is 4× the initial town count and 10.29× the initial settled headcount. Ancient is 3.73× town count and 7.22× headcount. These particular mature/ancient arms lie outside the DM-G01/G02 endpoint interval of 0.5–2×. They cannot establish the proportion of all eligible worlds outside the working bands.

### 2.2 The aggregate ratios conceal more severe lineage-level mismatches

- Wartorn Woolback at +30 y: 1,207 settled inhabitants, **25** represented individuals; **48.28×**. At +27 y it already had 1,489 versus 47 (31.68×).
- Realms Woolback at +30 y: 16,945 settled inhabitants, 1,386 represented individuals; **12.23×**.
- Woolback is already over budget at year zero in both wartorn (321 versus 156) and realms (1,396 versus 1,116).

If one mechanically enforced the current cached population ceiling at these recorded +30 y endpoints, aggregate settled populations would have to be reduced by at least about 58–71%, and the wartorn Woolback case by about 98%. This is an arithmetic illustration of the current mismatch, **not a prediction of the actual Option P trajectory**. A correctly coupled model would evolve differently from the start.

### 2.3 Implication for the adopted Option P direction

Option P remains the stronger architectural direction, but the measurements invalidate any notion that a small cap or founding debit alone can solve it. The ecology and civilization populations are currently incompatible units in at least these continuations. Do not simply multiply `sp.pop` to match town counts, and do not classify the correction itself as an extinction event or migration without evidence.

The Director should make five decisions before the production candidate:

1. **Population unit:** establish what the existing cover estimate is meant to count, what a settlement resident represents, and whether the existing estimate is a suitable ceiling without changing its scale. Distinguish a game abstraction from a physical census. If a scale change is required, authorize it separately with independent rationale and full reference impact.
2. **Allocation:** decide how to allocate limited people among towns and an unsettled population. Deterministic priorities must not systematically sacrifice one lineage or town simply because of array ordering.
3. **Reconciliation checkpoints:** account for cover changes from disease, hunting, famine, raids, conquest, split and other operations. Cached `sp.pop` cannot be blindly treated as live population after these writes.
4. **Legacy saves:** no silent load-time population rewrite. Define and disclose the first authoritative reconciliation of an already over-budget world, including whether it is a model correction, reallocation, or a genuine modeled loss. Do not invent births/deaths or ledger causes to explain a correction.
5. **Founding party:** choose explicit, affordable party size, donor reserve and eligibility policy only after units are resolved. Keep the adopted DIR-D107a deterministic donor selection and ST-A01–A26, subject to a written amendment if the model contract genuinely requires one.

Use the proposed seven forced-defect controls. Add a deliberate over-budget legacy fixture and independently recompute current cover-based population before and after society and split stages. Include a case where the total over-budget ratio looks modest but one lineage is severely over budget. A global cap alone is insufficient.

Do not optimize the catchment formula in the same candidate. The overlap evidence supports a separate diagnostic, not a demonstrated causal attribution. The current rule change already affects the whole civilization economy.

## 3. Authoritative execution: headless and played planets are not the same process

**HA3-02 — Confirmed source-level execution distinction; P1-level qualification risk for any claim that headless CAL validates the complete played world. Not a claim of a newly introduced production regression.**

### 3.1 The overlooked distinction

`loop.js:17–23` drives each claimed planet and advances its `CloseUp.Roamer` six small steps per successful planetary step. `closeup.js:1275–1332` defines that autonomous Roamer: it chooses tiles using `P.rand()`, constructs a local Patch, steps it and records world-level unseen counters. At canonical `c901ab8`, the Patch idea-wave path can call authoritative `P.teach()`. The WATCH-PURITY candidate explicitly preserves that autonomous path while making the observed patch read-only until Intervene.

By contrast, direct `Planet.step()`/`runYears()` drives the planetary model and does not execute the browser's Roamer scheduler. The new CAL scaffold `tests/cal/pilot-throughput.js` directly calls `p.step()` in its cycle loop. It has no Roamer scheduler.

The distinction is important because the Roamer is **not just a renderer**: it consumes planetary RNG and can advance research and customs. Even a perfectly deterministic headless run can produce a different history from the corresponding ordinary browser game.

This also corrects an overly broad earlier statement that `teach()` has no autonomous callers. The accurate narrower claim is that the direct headless reference scenario does not exercise that browser-scheduled caller. SIM-FIX-001A's prediction of unchanged exact-world references can still be valid. WATCH-PURITY's preservation of autonomous feedback is a sensible correction, not an unwanted scope addition.

### 3.2 What is and is not known

The source establishes distinct authoritative execution schedules. It does **not** quantify the resulting differences, establish a particular first divergent field, or prove a user-visible bug in every world. I did not run a matched browser-versus-headless experiment. The current CAL throughput measurements remain valid for their declared direct-model workload.

### 3.3 Recommendation: EXEC-PARITY-001 (proposed small investigation)

Before binding CAL-03/04/05/06/07 as claims about the shipped experience, define two explicitly named modes:

- **Core model:** the current direct `Planet` execution, retaining the qualified historical reference contract.
- **Played-world scheduler:** the same authoritative schedule used by the ordinary browser, including autonomous Roamer work, independent of rendering and the player's gaze.

Do not rewrite old reference tests to include the Roamer. Build a small adapter or diagnostic first, preserving the historical oracle. Freeze the identity and state of the planet **and its autonomous patch**, successful step index, RNG, switches, pending annual work and scheduler position. At least one mature, one early living and one multi-realm fixture should exercise a nonzero autonomous visit and, where feasible, a forced qualifying autonomous idea. Capture matched 48/480-step samples and a longer sample only if the cost is justified. Test:

| Proposed check | Required distinction |
|---|---|
| EP-A01 | Core-versus-core deterministic control; identical initial state and successful steps. |
| EP-A02 | Played-world-versus-played-world deterministic control including autonomous patch state. |
| EP-A03 | Ordinary browser scheduler versus headless played-world adapter: same authoritative state for the same schedule, or exact first divergence recorded. |
| EP-A04 | Rendering, viewport and opening passive views do not alter played-world outcomes under matched successful steps. |
| EP-A05 | Forced autonomous idea genuinely advances the world; matched watched idea does not until Intervene. |
| EP-A06 | Save/reload restores scheduler, Roamer state, pending work and future trajectory; no duplicate or lost events. |
| EP-A07 | Measure overhead and distinguish core-model throughput from played-world throughput. |

A matched wall-clock comparison is not sufficient, since the browser may pause world time in an observational view. Choose a calibration authority explicitly. If the team elects to tune the core model first, label those results as core-only and require a later bridge validation on the played scheduler. This is a decision, not an automatic new workstream to interrupt urgent candidates.

## 4. PHONE-FIT and the mobile experience

**HA3-03 — Existing qualification failure remains open; no new full audit disposition.**

The current branch head `29c340b` records the Amendment E run at production `4755c61`. It is 12 commits ahead and six behind current main relative to merge base `61b09cd`. The correction evidence is substantially better than the original submission:

| Evidence | Reported outcome |
|---|---|
| Chromium 360×740 | 59/60 |
| Chromium 430×932 | 59/60 |
| Desktop 1400×850 | 12/12 |
| WebKit 430×932 | 54/58; non-native gesture limitations remain |
| Final 600-second active session | 22/22, no page errors |
| Original physical iPhone check | Original issues resolved at `8a37f38` per adopted DIR-D119; OW-01–05 added |

The 430 transcript records positive OW-01–05 checks, zero sampled rail drift, simultaneous populated Next/rail separation, accessible dismissal and stronger touch actions. The prior Director's C-A3 disposition stands. Do not reopen the accepted native-vs-synthetic limitation.

PF-A15f fails at both Chromium sizes. `input.js:96–103` retains the 350 ms release guard. The harness at `check-phone-fit.js:287–321` labels a `busy250` measurement after awaiting touchEnd, waiting 100 ms, making a separate page evaluation, then waiting another 60 ms. That is not a measured 250 ms from the actual page pointerup. Browser work, synchronous click actions, driver transport and timer delay can make the sample arrive after 350 ms. The failure could be a measurement-timing issue or an actual guard failure; the transcript does not distinguish them. Do not change the production guard or simply increase a test timeout to get green.

Recommended targeted discriminator: install an in-page observer before touch-down; timestamp actual pointerup/cancel in the same clock domain as `fingerBusy`; record guard truth at measured elapsed times below 350 ms, then at or after the boundary with no intervening input; preserve intended action separately from unauthorized mutations; include the release transition and delayed banner removal. A sample that misses the protected interval is INCONCLUSIVE. The current A15a label says through release, although the observer resets 60 ms after landing and disconnects while the finger is still down; preserve the full required protected-interval meaning in the final delta.

Complete the missing final-size evidence where required by the adopted matrix, or obtain an explicit narrow Director disposition based on evidence. Do not imply that the active 600-second run establishes every individual subcheck. A short, specific follow-up to the current correction is more valuable than another UI rewrite. Formal PHONE-FIT delta remains first in the audit queue when the Director relays the final submission.

### 4.1 Product critique beyond defects

PHONE-LAYOUT-002 Amendment A is the right direction: bottom clock, compact Next chip, no reclaimed invisible hit targets. Treat controls, world and contextual explanation as three different layers. The user should not feel that the planet is a background behind a dashboard.

Preserve the Owner's ability to pause, inspect, understand and resume in a few taps. Do not introduce new control systems merely to display new subsystems. On phone, a useful design rule is to show a small number of primary actions, contextual secondary actions, and expandable expert diagnostics. Maintain equivalent functions on desktop without forcing the same layout.

UX-01 should remain mandatory and qualitative. The Owner knows the game too well to substitute for a first-time player. After the next clean integration, ask an independent naïve tester to complete a short task sequence without coaching: begin a world, identify one meaningful change, explain it using Why?, find a lineage, intervene intentionally or decline, save and return. Record where the tester stalls, wrong turns, whether the explanation matches the event, and what they remember. Do not use success on this task as a new statistical threshold without adoption. This is more useful than adding another menu or another generic satisfaction score.

## 5. Simulation fixes and observation authority

### 5.1 SIM-FIX-001A — progress preservation

At `b6d1da2`, Codex's archived rebase preflight records candidate code `234fe62` over `c901ab8`. `t_teach_progress` 12/12 and `t_talk` 6/6 passed; base and reverted arms fail the same specified controls. The rebase conflict was confined to suite registration; the report records preserving both GATE-RUNTIME and teach-progress registrations. SF-A15 remains ENV-MISMATCH on the Windows run. This is credible causal evidence, not a qualified Linux result. Finish the Director's qualified reference run and independent candidate disposition before calling the fix accepted. It is especially important not to combine this rule with settlement tuning, which would confound technology effects.

### 5.2 WATCH-PURITY — positive progress, separate standard gate

At `b55c06d`, `tests/evidence/watch-purity/model.log` records 23/23; two browser runs report 5/5 each, with forced insight waves, Cells visits, simulated 120-second watching and matched continuation. Base and reverted controls reproduced authoritative research/RNG changes and wild founding. Source shows pending ideas in a WeakMap, guarded by an autonomous-patch marker, and explicit revalidation through `teach()` in `intervene()`. The Cells constructor now derives its local seed without drawing from `P.rand()`, and wild colonies are reported locally rather than auto-founded. The existing explicit Release path has positive coverage.

This is the correct direction for F-07/F-07b/F-08/F-08a. However the preflight expressly lacks qualified Linux reference execution, native touch and a wall-clock two-minute visit. Standard audit still needs the complete applicable WP matrix and exact integrated-tree qualification. The base of this candidate is the rebased SIM-FIX-001A head, so its effects are not an independent merge from main until that predecessor is accepted.

Inspect the negative controls for changed eligibility, absent/replaced lineage, already known skill, repeated Intervene and patch/planet replacement. Confirm that the staged pending idea cannot be applied through a stale reference, that explicit action is ledgered and that existing autonomous feedback remains authoritative. The developer's positive control for the Roamer is important; suppressing it globally would produce a different bug.

The intermediate WATCH spec deliberately allows a view-local seed counter. In `cells.js:200–212`, the candidate advances a WeakMap visit counter on stage construction. This is consistent with WATCH's adopted view-counter amendment, not automatically a candidate defect. The future CELL-STAGE contract is stronger: only explicit Play may advance the played-stage entry index. Its implementation must not inherit the passive visit counter as an authoritative seed source. Otherwise merely looking could alter the next played stage, even though the planet snapshot stays unchanged.

### 5.3 Cross-cutting state authority principle

The same issue recurs in many systems. Establish one shared table of authorities: core simulation, autonomous scheduler, explicit player act, pending observation candidate, renderer/local proxy, historical journal. Every state write should have one owner. Pure inspection, Why?, camera navigation and streamed representation must not accidentally become a gameplay action. Authorized action should produce a causally truthful receipt. This principle should govern future physics/LOD, individual persistence, settlement and cell-stage integrations. It is not a demand for an immediate whole-engine rewrite.

## 6. CALIBRATION-001: evidence readiness before balancing

**HA3-04 — Good infrastructure start; not ready to freeze targets.**

The ratified Rev 2 register is a major improvement over arbitrary tuning. It distinguishes hard invariants, scientific constraints, historical analogues, gameplay preferences and exploratory measures. The 28 working game-design targets, 107 original measures, UX-01 and CP-A01–A14 remain governed by the adopted decisions. DIR-D126 adds DM-E05–E09 as exploratory. Preserve that policy. In particular, upper gameplay prevalence bounds are review signals, not mandates to create disasters or force stagnation in otherwise valid worlds.

### 6.1 What the new throughput measurements support

At `26aa0c2`, `AI-COLLABORATION/evidence/cal-pilot-infra/preflight.md` records six serial Windows arms, each with 10/50/100-cycle samples. The 100-cycle results are:

| Family | Wall seconds | CPU seconds | Peak RSS KiB | Bytes per cycle (observed cumulative rate) |
|---|---:|---:|---:|---:|
| N-E | 39.19 | 37.80 | 129,812 | 28,200 |
| F-L | 46.58 | 43.70 | 139,128 | 44,805 |
| F-S | 57.85 | 53.56 | 203,952 | 43,832 |
| F-M | 59.53 | 53.31 | 203,608 | 46,185 |
| F-W | 70.01 | 61.03 | 197,252 | 51,109 |
| F-R | 68.82 | 62.00 | 208,740 | 55,995 |

Observed median is about 0.587 s/cycle; worst observed family about 0.700 s/cycle. Extrapolating the **4,900 nominal direct-model cycles** gives about 0.80 serial hours at the median and 0.95 at the observed worst, before separately budgeted controls and other overhead. This is a simple planning calculation, not an ETA or a post-fix qualified estimate. Cost varies with state complexity, event retention, checkpoints and the authoritative schedule. The previous conservative budget remains useful until qualified post-fix measurements are available. Under the observed byte rates, naive linear extrapolation would be roughly 138–274 MB, but checkpoints are discrete and their storage cost need not scale linearly. Plan retention and checkpoint frequency before expanding campaigns.

The branch records an instrumented/uninstrumented ten-cycle parity control, synthetic event capture, a local resume control and retained censored/timeout/mismatch attempts. Those are real engineering gains. The preflight explicitly leaves actual pilot metrics, denominator validation, ecological interventions, live EXTINCT/ERROR paths and qualified Linux CP-A02/09 incomplete. It must not be described as the completed CAL-PILOT.

### 6.2 Specific source issues to address before measurement readiness

**HA3-04a — Extinction semantics.** `pilot-throughput.js` defines `counts(p)` as the number of plant, fungus and animal lineages, then uses `hadLife && counts(p)===0` for an optional extinction stop. The model also contains `plank`, `life` and succession (`sim.js:1006–1007, 2436+`). Macro-lineage absence is not necessarily all-life extinction, and future succession may still occur. `hadLife` is initialized from the current state on every attempt, not stored in the checkpoint. Define exactly which terminal outcome is measured, do not terminate a naturally recoverable world silently, and preserve any state needed to classify the same trajectory after resume. This is a prospective measurement defect if enabled as total extinction; the scaffold did not run live EXTINCT cases and does not claim it qualified.

**HA3-04b — Ledger events are not complete denominators.** The scaffold wraps `Ledger.add` and records newly returned entries. This is useful for capturing transient events before bounded ledger retention removes them. It does not count all ecological transitions, eligible realm-pair-years, donor-town-years or actual birth/death quantities. `ledger.js:17–60` retains 200 years of ordinary history, older major entries and at most 3,000 entries, and returns 0 when disabled. A successful synthetic two-event test establishes the wrapper, not all CAL rate accumulators. Build per-measure exposure collectors, forced eligible/noneligible cases and a coverage manifest. Explicitly report unknown/unrecorded events and rejected metric definitions. Do not infer absence from no ledger entry.

**HA3-04c — Resume and auditability.** Checkpoint hashes, model/runner/manifest identity and runtime comparisons are useful. Resumed attempt logs are separate files; reconstruct a single arm history by exact checkpoint provenance, deduplicating events and excluding uncommitted post-checkpoint tails from an earlier interrupted attempt. A timeout can occur within a cycle; its final reported state need not be the last restorable checkpoint. Require positive controls for partial-cycle interruption, duplicate rejection, failure and censored exposure. Distinguish an observed partial event from a committed complete arm. Record actual fixture hash from the location the runner loads; make that association explicit if GAME is a separate tree.

**HA3-04d — Seed semantics.** Fixture arms currently reseed `p.rs` but retain the saved planet's `p.seed`, initial ecology/history and other state. Some locally derived deterministic streams use the planet seed, lineage ID and year (e.g. `sim.js` growMinds). These are conditional continuation replicates, not independent evolutionary origins or independent worlds in the strong statistical sense. Preserve the existing natural-origin/fixture distinction; state which streams vary and which are held fixed.

### 6.3 Statistical discipline

The small pilot's purpose is to demonstrate measurability, cost, reproducibility and exposure, not judge the desired distributions. Retain complete/censored/timeout/error/ENV-MISMATCH status and intent-to-run denominator. Never treat within-world events as independent seeds. Before target freeze, pre-register the sampling unit, pairing, estimand, handling of zero exposure, uncertainty and stopping rule. Validate the chosen thresholds and sample sizes together. For illustration, a two-sided Wilson 95% interval for 20 successes out of 25 is approximately 0.61–0.91, wider than the 70–90% demographic band; even perfect bookkeeping cannot make that sample establish narrow equivalence. A small holdout may be useful for diagnosis, but not necessarily for a formal pass. Keep wide or overlapping intervals inconclusive, not failed-by-default and not green.

Recommend calibration order: upstream purity and teach corrections → SETTLE unit/authority decision → execution-parity characterization → appropriate rule-only settlement experiment → measurement-ready pilot → target freeze → calibrated campaigns. Some infrastructure and independent physical/scientific checks can be run in parallel where source and host authority permit. Do not tune all seven domains at once.

## 7. Knockouts: distinguish mechanism, exposure and emergent result

**HA3-05 — Recorded unresolved causal evidence, not a reason to erase historical tests.**

At `b68e8ec`, the remaining C-A2 inventory completes all 27 listed suites at `c901ab8` on Windows Node 24.23.0. 497 passing and 16 failing assertions; 26 suites pass, the knockout suite fails 16 of 46 checks (30 PASS). This is welcome closure of missing execution coverage, not a complete green model gate. The exact-world cases were outside this inventory and Linux qualification is separate. Preserve the original 30/16 result and the archived comparison to the earlier Windows run.

Several failures are scientifically different kinds of evidence:

| Example from raw knockout log | Interpretation / next discriminator |
|---|---|
| K2 predators removed: herbivores rise in 5/5; plant cover falls in 2/5 | Direct mechanism supported; long feedback depends on growth/recovery and timing. Test matched immediate grazing pressure and full time series. |
| K3 fungi removed: land NPP lower in 5/5; standing biomass rises in only 1/5 | Standing living plant mass is not a dead-matter pool. The latter proxy cannot demonstrate decomposition causality. Label limitation; separate model decision if a dead-matter stock is desired. |
| K4 disease off: deaths from sickness zero in 5/5; town size rises in 2/5 | Direct disabled mechanism works; size is a coupled endpoint. Measure morbidity, losses, recovery and population allocation. |
| K5 campaigns off: conquered/sacked towns 0→0 in all five | No baseline exposure to the requested outcome in those arms. Require an eligible active campaign positive control. It does not establish a broken off-switch. |
| K10 boats off: direct sea trade/fleets result 0.2→0, only one positive baseline arm | Sparse exposure. Force an eligible port/route/fleet fixture before judging the mechanism; natural incidence remains separate. |
| Trade/language/tools, wonders and downstream skill effects | Conditional emergent outcomes; report paired rates, eligibility, mechanism and uncertainty, not only the final sign. |

Do not weaken an existing expected 4-of-5 criterion inside a production fix. Keep old checks visible. For each failed item, write one of four dispositions: confirmed mechanism defect; inadequate baseline exposure; invalid proxy; genuine conditional downstream departure. Add the new discriminator alongside the old evidence and route any actual expectation changes through REF-POLICY-001. Prioritize immediate causality and model consistency over fitting long-horizon endpoints by brute force. More seeds cannot repair an invalid observable.

The existence of multiple active systems is supported by positive results, particularly the producer and predator ecology controls and the disease-off case. It would be equally incorrect to call the simulation fundamentally inert or scientifically validated end to end. This distinction matters for public claims and for calibration.

## 8. Clock, reproducibility, save integrity and historical causality

### 8.1 Time is a model feature, not just a UI speed

`sim.js:3609` distinguishes calendar history paces (2–30 years per update) from deep-time approximation. The current founding loop repeats potential founders for the effective year count, while town size may relax only once over the interval. Other modules approximate or iterate different operations. This is why PA-G01–05 are meaningful but not guaranteed by fixed step scheduling. Preserve the canonical 0.67–1.50× bands only at the 2/5/10-year paces, with the 30-year pace exploratory. Compare equal calendar exposure, not equal update count. Report actual successful steps, geological elapsed years, calendar time and pending annual work. Do not confuse display speed x64 with calendar pace.

### 8.2 Reference runtime closure is sound; cross-runtime replay is still not established

I independently verified `main` at `c901ab8` and read `BASELINE-001-RUNTIME-RESOLUTION.md`. BASELINE-001 was correctly closed operationally with digest `1738def7c7ddf5d5` unchanged and qualified Linux x64 Node 24.23.0, V8 13.6.233.17-node.66, Acorn 8.19.0. Windows and Node 22 mismatches are preserved, not recut or misclassified. The closure expressly says the internal numerical operation is not localized. No reason to reopen this closed operational item merely because a diagnostic remains.

The new `75e9b8c` Windows per-step trace has 480 rows, separate initial fingerprints and an uninstrumented matching final digest. It is a sound next diagnostic. Compare the Linux initial state first, then the earliest differing component and exact field. Investigate operation ordering, mathematical library calls and precision only after localizing the divergence; do not globally round states or switch random sources merely to reproduce a digest. Cross-engine portability, browser save compatibility and exact cross-platform deterministic replay are separate claims. Existing same-environment save/reload success does not establish all three.

### 8.3 A small process gap in the gate artifact contract

**HA3-06 — P3 provenance follow-up, not a reason to reverse the approved GATE-RUNTIME merge.** The canonical `AI-COLLABORATION/GATE-POLICY.md` requires a results record with commit, build, tier, gate and timestamp. `tests/run.js`'s `--build` JSON writer records build/tier/pages/when, environment, green and tests, but does not itself embed the exact commit SHA or explicit gate identity in that object. The surrounding pinned evidence may supply this information; a standalone JSON result can nevertheless lose its provenance. Add commit/tree identity, command, selected inventory and gate type to future generated records or an automatically paired manifest. Preserve historical result files unchanged. This is a lightweight follow-up, not a new blocking round for the already accepted runtime correction.

### 8.4 History and explanation are distinct from omniscient causality

The ledger is bounded. `ledger.js` keeps recent events and older major events, capped at 3,000. Yearly history is a rolling record; an archive or cause edge can be absent. A central product promise of remembering why should not mean every historical cause is permanently retained. Show the difference between recorded event evidence, inferred correlations, missing/evicted evidence and a future hypothesis. Retain the explicit lineage fate states rather than inventing a cause for an unknown disappearance. For long histories, prefer bounded multiresolution summaries and stable event/lineage references before promising an unlimited chronicle. No new schema work is requested here.

The returned WHY-SUBJECT patch is a small example of this principle: a rain label must not open temperature or claim a generic CO2 cause while simultaneously saying no cause is recorded. Close the already authorized narrow correction with valid fractional plant values, non-vacuous sheet-open proof and final PHONE-FIT touch guards. Do not attempt a universal causal-inference engine now.

## 9. Visual development: consolidate rather than accumulate

**HA3-07 — High integration risk; not a verdict against the value of experimental renderer work.**

The archived PLAYER-002 report at `0ce9be29` and compatibility package at `2afe39ce` provide a strong foundation. They explicitly distinguish generated representatives from authoritative individuals and identify separate camera, geography, residency, phenotype and persistent-site contracts. The research documents report that R5 fauna are built from articulated low-poly proxy volumes, so correct kinematics do not automatically produce believable anatomy; the richer flora/fungi work is not necessarily what the default scene draws. M5 globe imagery is stronger than the experimental walked landscapes. These are prior pinned research observations, not fresh screenshots inspected in this audit.

The important distinction: a proof of stable anchors, a unit test of a tree mesh, a triangle budget, an attractive still frame and a responsive integrated phone scene are different achievements. Do not sum these as one accepted visual system.

### 9.1 Immediate integration risk

Living Globe `bbc8a5b` derives from `ddc9503`, not current main: 28 ahead and nine behind relative to that merge base at retrieval. Its preflight covers LG-Q1 only (six checks, 13 affected suites/408 checks under Bun, with useful tamper controls). The old merge `26af935` changed 99 files, including `index.html`, `frame.js`, `frame.css`, `input.js` and `tests/run.js`. PHONE-FIT changes some of the same runtime boundaries; GATE-RUNTIME changes the test runner; future WHY-SUBJECT and PHONE-LAYOUT change the UI behavior around them. A textually clean merge is not semantic integration.

Do not merge the stale prepared tree simply because it once passed containment. Reconstruct the authorized Living Globe stack on the actual accepted base, account for every overlapping file, preserve all approved input/clock/Why?/test contracts, then run the applicable LG-Q1–Q6 gates on the exact final integration tree. Old preflight evidence remains useful historical evidence. Require a real start, load, resume, camera transitions, fallback, resource disposal, repeated descent, and the Owner phone session. LG is a bounded integration; it does not authorize M6, AOD, fauna R5 or unrelated PERF candidates.

### 9.2 Visual value and performance

The prior research is correct that increasing triangle counts is not necessarily the highest-value change. Continuous readable silhouettes, coherent joint transitions, ground contact, lighting depth, shoreline treatment, canopy structure and scale cues matter more to the perception of a living world than drawing more isolated primitive parts. Use the existing visual comparison-lab proposal before a new all-family anatomy rewrite. Compare the same recorded lineage, motion, terrain and camera under proxy, continuous form and distance-specific LOD. Have an evaluator judge recognizability and behavior without being told which implementation is supposed to be better. Preserve existing budget and deterministic identity controls.

Historical PERF-003 results demonstrate attribution work and improvement candidates, but do not certify the integrated game's phone performance. Qualify the actual final candidate on the target hardware: cold first descent, warm revisit, long-running memory/resource growth, touch responsiveness, fallback and a repeated traversal. Report frame intervals and tails alongside medians; average FPS alone can hide a single unresponsive entry. Do not report synthetic throttled performance as native mobile performance. A quality fallback should degrade visuals, not alter the model or erase persistent organisms/sites.

### 9.3 Architectural boundaries for eventual persistent worlds

The next major world-scale feature should reuse one world/planet/generation identity, coordinate system, phenotype adapter and resource ownership contract. Rendering residency is not biological birth or death. A representative plant is not an authoritative individually simulated plant simply because it has a stable visual ID. Generated detail should be visibly distinguishable from measured model traits where that matters to an explanation.

The Owner's long-term vision of persistent settlements, agents with brains, experiments and physical interactions is feasible as an incremental abstraction, not a commitment to simulate every organism in detail at all times. A future aggregate-to-agent transition must conserve represented population, state and historical identity when promoting/demoting detail; camera movement alone cannot change authoritative outcomes. This directly connects EXEC-PARITY, WATCH-PURITY, SETTLE and the world-persistence research. Choose one authority by scale before making the new renderer a second simulation.

## 10. CELL-STAGE-001 and broader scientific credibility

The adopted DIR-D125 amendment is a strong response to the earlier review. It resolves optional stage persistence, deterministic replay, journal authority, founder identity, genuine endosymbiosis, mixed strategy, no artificial rival success and scientific interpretation of colony geometry. Do not reopen Q1–Q4 or reintroduce a universal colony-count biological claim.

The protected schema now permits optional `stage` for an in-progress played stage and optional `origin` on the completed lineage, with no new migration/defaults on old saves. The hand-off is a transaction, and capacity displacement inherits existing rules and is ledgered. The most important future risk is atomicity: a crash, repeated tap, failed founding or reload must not produce both an unresolved stage and a duplicate lineage, or remove the only evidence of progress. Stage journal and exact entry index must survive an authorized save/reload. A passive view must not alter the next played-stage seed. Ensure imported records are bounded and validated; old saves must not acquire synthetic provenance. Those are adopted checks, not a request to implement them now.

The original owner brainstorm (voice, recorded in `OWNER-BRAINSTORM-2026-12-04.md`) raises worthwhile themes, but should remain a parking lot. Suggested sequencing of future research:

- Language/body gates: define capability and alternative communication modes; do not imply speech is the only route to symbolic language or that a single brain-size number proves it.
- Neural networks: first establish that home-specific adaptation and decisions affect survival, learning and behavior under matched controls. A larger network is not evidence of intelligence.
- Physics/experimentation: implement bounded experiments with explicit authoritative inputs and outcomes, rather than treating visual collisions as global scientific discovery.
- Minerals and chemistry: a future material and reaction system should have documented units, stocks and transformations before coupling to biology or industrial economics. Heat is not food; alternative biochemical worlds are a separate scoped model decision.
- Scientific benefit: reproducible model data exports are plausible and valuable. A simplified game with calibrated knobs is not a predictive scientific instrument absent appropriate independent validation.

The game should openly identify its abstractions. Its distinctiveness is a comprehensible, evolving cause-and-effect world, not a claim to reproduce all of biology, anthropology or physics faithfully.

## 11. Development governance and critical path

**HA3-08 — Confirmed operational-document drift, P2 process risk.** `AI-COLLABORATION/director/SESSION-STATE.md` declares itself the single operational authority, yet the retrieved text still assigns the auditor CAL-01–07 drafting and a PHONE-FIT Standard audit, lists the already-decided four cell-stage questions as open, and describes Living Globe as the next candidate in several places despite the newer WHY-SUBJECT/PHONE-LAYOUT sequence. Its date line says Dec 3 while referencing DIR-D126. The decision register and latest actual branch heads are newer. This is a practical risk when multiple AI agents resume from old context. It is not a claim that the Director actually issued conflicting implementation commands.

Refresh the state document at resumption. Record each lane's owner, exact base, candidate pin, next required check, pending decision and host holder; distinguish "candidate submitted", "evidence checkpoint", "approved", "merged", "held", and "research only". The branch search returns a very large inventory including old spikes, tests, research and backups. Preserve history; mark superseded experiments so no agent mistakes them for current production. Do not delete useful evidence merely to simplify the branch list.

### 11.1 Recommended near-term decision order

| Lane A — player-facing | Lane B — authoritative model and measurement |
|---|---|
| PHONE-FIT final targeted correction / delta | SIM-FIX-001A exact rebased qualification |
| Merge only accepted integration tree | WATCH-PURITY standard audit and qualification |
| WHY-SUBJECT rebased delta | SETTLE population-unit and reconciliation decision using fresh reconnaissance |
| PHONE-LAYOUT-002 | EXEC-PARITY characterization (small host-free spec first, measured when authorized) |
| LIVING-GLOBE rebuild on the accepted base and LG-Q1–Q6 | SETTLE rule-only candidate, then CAL-PILOT measurement readiness |
| CELL-STAGE after approved dependencies | Target freeze, then staged campaigns |

Existing Director ordering and authorization control actual execution. The parity investigation can be prepared host-free; the Director may schedule it around SETTLE or pilot work rather than create another overlapping lane. Codex's new evidence checkpoint work is valuable, but one active source-changing candidate per lane remains wise. Separate research tools and evidence-only branches from production eligibility. Do not prioritize a merge quota above a known failed required check. Conversely, do not turn every P2/P3 into indefinite redesign; time-box corrections and use recorded dispositions where safe.

### 11.2 A single integration packet for each merge

Recommend a compact, uniform record of: exact base and candidate tree; authorized diff; applicable checks and prior dispositions; raw commands/status; runtime and viewport identity; P-level findings with exact resolution; regression and mutation evidence; save/rollback implication; native UX evidence if applicable; unresolved nonblocking limits; actual landed commit and post-merge sanity check. Avoid parallel contradictory summaries. A document count is not progress; a qualified playable state is progress. The existing preflight and reference policies already provide most of this structure; reuse them instead of introducing a competing protocol.

## 12. Product and release strategy

The team should define a compact first publicly demonstrable experience before committing to a fully simulated civilization, interstellar expansion, a materials lab or a voxel-scale world. Recommended experience: begin a planet, see climate and life evolve, notice one consequential lineage change, understand its recorded or inferred cause, make one deliberate intervention, watch a meaningful consequence, and return to the same world later. This does not require every planned system. It does require that the world has visual identity, controls are legible, state is trustworthy and the player's action is distinguishable from autonomous history.

A staged approach:

1. **Trustworthy baseline:** mobile layout, truthful Why?, read-only watching, stable saves, model-authority decisions. Current work addresses this.
2. **Coherent world:** demographic allocation, meaningful ecological and technology calibration, actual browser/model execution semantics, reliable clock. Avoid broad retuning until these foundations are clear.
3. **Integrated visual milestone:** Living Globe on the accepted base; credible imagery and navigation on target hardware. Select later M6/AOD/continuous fauna work by player impact and qualified resource cost.
4. **Distinctive agency:** cell-stage carry-over, lineages, history and deliberate intervention; a player can follow a persistent cause/effect thread without needing to understand every diagnostic panel.
5. **Broader civilization/physics/agent research:** persistent sites and identity, material experiments, alternative biochemistry and detailed agents only after the authority, scale and budget contracts have demonstrated viability.

This is a proposed dependency order, not a calendar promise or a commitment to shrink the Owner's long-term vision. The project has room to grow considerably. Its identity will be stronger if each milestone makes the existing game more intelligible rather than merely increasing the number of systems.

Release credibility also requires originality and attribution records, a chosen public title, appropriate review of branding and third-party licenses, a reproducible distribution build, save compatibility, target hardware performance and first-time player evidence. Earlier originality and notices work is valuable; no public title or legal clearance is asserted here. Do not present "Spore 2" as an official sequel or use research/proxy assets as unqualified release assets. Keep scientific claims proportionate to evidence. The reviewed branch snapshot does not establish commercial release readiness or a revenue forecast.

## 13. Consolidated findings and recommended disposition

| ID | Classification | Finding | Next action |
|---|---|---|---|
| HA3-01 | High architectural risk | Settlement and ecological population are incompatible at measured endpoints; extreme lineage-level ratios. | Keep P direction; resolve units, legacy handling, allocation and checkpoint semantics before production SETTLE. |
| HA3-02 | Qualification blocker for played-world claims | Browser-scheduled authoritative Roamer is absent from direct CAL runner. | Define execution modes; small matched parity experiment; preserve historical reference mode. |
| HA3-03 | Existing required-check failure | PHONE-FIT PF-A15f still fails; sample is not tied to actual release time. | Narrow timed discriminator, required matrix/disposition and exact final delta audit. |
| HA3-04 | Measurement readiness risk | CAL scaffold is throughput/collector infrastructure, not calibrated outcomes; extinction/resume and exposure gaps. | Complete affected CP checks with known-count controls, qualified runtime and clear status. |
| HA3-05 | Existing causal evidence gap | 16 knockout failures include invalid proxies and no-exposure cases. | Preserve results; mechanism/exposure/endpoint classification; protected expectation policy. |
| HA3-06 | P3 provenance follow-up | Standalone runner JSON lacks exact commit/gate identity required by policy. | Add metadata or paired manifest in authorized small test-infrastructure work. |
| HA3-07 | High integration risk | Old Living Globe preparation diverges from accepted main and overlaps critical UI/test contracts. | Fresh integration tree and semantic reconciliation; LG-Q1–Q6 exact-pin evidence. |
| HA3-08 | P2 operational process risk | SESSION-STATE is stale relative to actual decisions and assignments. | Refresh single authority at Director return; distinguish evidence from submitted/accepted state. |

The new findings are proposed for Director disposition. They do not reopen GATE-RUNTIME approval, BASELINE-001 closure, PF-A7 or PF-F05 dispositions, the adopted calibration register, or DIR-D125's cell-stage decisions. The assigned audits remain to be completed under their own acceptance contracts. This report has not formally approved PHONE-FIT, WATCH-PURITY, SIM-FIX-001A, Living Globe or CAL-PILOT.

## 14. Source and artifact index

All paths refer to repository `JexBrobeck/spore2-snapshot`. Exact pins shown above permit retrieval without relying on moving branch heads.

| Pin | Primary paths inspected |
|---|---|
| `c901ab8` | `sim.js`, `society.js`, `campaign.js`, `loop.js`, `closeup.js`, `input.js`, `ledger.js`, `saves.js`, `tests/run.js`, `AI-COLLABORATION/GATE-POLICY.md` |
| Director branch | `AI-COLLABORATION/director/SESSION-STATE.md`, `CLAUDE-001/DECISION-REGISTER.md`, `BASELINE-001-RUNTIME-RESOLUTION.md`, `SPEC-WATCH-PURITY-001.md`, `CALIBRATION-001-TARGET-RANGES-REV2.md`, `OWNER-BRAINSTORM-2026-12-04.md` |
| `29c340b` | `AI-COLLABORATION/preflight/phone-fit-001/preflight.md`, `check-phone-fit.js`, `checks-430x932-4755c61.log`; `input.js` |
| `b6d1da2` | `AI-COLLABORATION/evidence/sim-fix-rebase/preflight.md`; `tests/t_talk.js` |
| `b55c06d` | `closeup.js`, `closeview.js`, `cells.js`, `tests/t_watch_purity.js`, `tests/evidence/watch-purity/{preflight.md,model.log}` |
| `ecc9795` | `AI-COLLABORATION/evidence/settle-recon/{preflight.md,fixtures.csv,lineages.csv,recon.cjs}` |
| `26aa0c2` | `tests/cal/{pilot-throughput.js,pilot-throughput-controls.js}`, `AI-COLLABORATION/evidence/cal-pilot-infra/preflight.md` |
| `75e9b8c` | `AI-COLLABORATION/evidence/baseline-divergence/preflight.md` |
| `b68e8ec` | `AI-COLLABORATION/evidence/ca2-remaining/{preflight.md,suites.md,knockouts.log,knockouts-report.json}` |
| `bbc8a5b` | `AI-COLLABORATION/preflight/living-globe-001/preflight.md` |
| `0ce9be29` | `AI-COLLABORATION/research/PLAYER-002/{README.md,PLAYER-EXPERIENCE-REGISTER.md}` |
| `2afe39ce` | `AI-COLLABORATION/research/INTEGRATION-COMPATIBILITY-001/ARCHITECTURE-CONSOLIDATION.md` |

### Limitations and explicit decisions made without new Owner direction

The audit designation, finding labels, qualitative readiness judgments, EXEC-PARITY proposal and sequencing recommendations are mine and await Director adoption. I treated the latest published evidence as checkpoint evidence unless independently accepted, and prioritized issues affecting the existing commitments rather than launching new implementation work. I did not execute a fresh full test suite, use the shared Windows/Linux host, inspect new native-phone video, rerender visual experiments, reproduce the current timing failure, or independently run the settlement and calibration experiments. I did not exhaustively review every branch, every historical file, every security boundary or every scientific assumption; this is a broad, targeted hyper-review of current decision-critical systems, not a certification of every line. The new reconnaissance is a five-fixture descriptive study, not population prevalence or causal attribution. The currently recorded branch state may change after this report. No repository write, merge, reference change, numerical production constant or background work was performed.

**Final judgment:** Keep the ambition. Make the next major accomplishment a coherent, reliably playable planet rather than another separate demonstration. The evidence practices now in place make that realistic, provided the project resolves population authority and played-world execution semantics before using calibration to promise the player's future experience.

— GPT-6.2, Independent Auditor
