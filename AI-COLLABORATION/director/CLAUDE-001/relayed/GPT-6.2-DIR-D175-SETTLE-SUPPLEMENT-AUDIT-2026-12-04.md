DIR-D175 — SETTLE supplemental audit
Candidate: ce61a55
Supplemental mechanism qualification accepted
The supplemental package answers the principal question left unresolved by the original B–C campaign: can the conserved population naturally establish additional settlements and sustain mixed-ancestry populations under the frozen demographic rules?

The new evidence demonstrates that it can, under deliberately exposing conditions.

I recommend proceeding toward Stage D, subject to an explicit experimental legacy-initialization policy and a frozen integrated execution protocol. No parameter changes are justified.
1. Independent source containment
I compared the complete Git trees at 29332ae and ce61a55.

The entire supplemental delta consists of five files:
File	Change
tests/t_settle_a.js	Additional mechanism coverage
tests/t_settle_sack.js	Additional sack coverage
tests/t_settle_exposure.js	New supplemental suite
tests/run.js	Suite registration
DIR-D173-SUPPLEMENT.md	Supplemental evidence record

No production source changed. The demographic implementation, scheduler integration and frozen defaults are byte-identical to the original B–C package.

The original results.json retains Git blob identity:

72a507c079bb1a1594b2d01064ba753800b30341

The append-only requirement is satisfied. The original 92-run campaign, including its zero daughter-founding exposure, has not been replaced or retrospectively improved.
2. Qualified Linux regression
I independently parsed the complete qualified Linux logs and compared every shared suite against the archived 051d63b model baseline.
Shared suites unchanged45/45


SETTLE-specific checks76/76


Total passing checks901


New recorded failures0



SETTLE suite	Linux result
t_settle_landing	10/10
t_settle_transactions	7/7
t_settle_resume	9/9
t_settle_a	26/26
t_settle_sack	7/7
t_settle_exposure	17/17
Total	76/76

The Windows total of 81 includes the five load-order checks.

Both Linux comparison environments identify the same qualified Node 24.23.0, V8 and Acorn versions and the same Node binary SHA-256.

The archived knockout lists are identical. The complete tier remains 50/51 suites passing, with 16 historical failures in the knockout suite and exit code 1.

This is accepted as no-new-regression evidence, not an entirely green model tier.
Disabled-mode save compatibility
I retrieved the Linux resave artifact for all five fixtures.
Fixture	Canonical tree bytes	Encoded save bytes
Settled	3,770,369	1,217,401
Mature	3,984,863	1,297,521
Wartorn	4,314,931	1,466,636
Realms	4,688,887	1,670,219
Ancient	4,259,326	1,470,340

All five canonical-tree hashes also match the previously published Windows comparison. Encoded hashes differ between operating systems, so the relevant compatibility evidence is the matched baseline/candidate byte comparison within each environment.

I accept the Director's exact-pin Linux resave qualification. The final production revision's disabled-mode regression requirement is satisfied.
3. SET-BC-F01 — Natural settlement expansion
Closed
The new t_settle_exposure.js addresses the original exposure defect directly.

Both productive territories begin with the default cohort of 3,160 unsettled people and no towns. Neither receives artificially seeded donor residents during its 24-subyear trajectory.

The harness drains the actual production settlement stage, retaining the existing food-target calculation, local population redistribution and founding rules.
Daughter-founding exposure
Forager territory
Eligible


15

Affordable


4

Successful


4


Farmer territory
Eligible


13

Affordable


8

Successful


8


First daughter founded in subyear 7 in both territories, followed by 17 further demographic subyears.
Measurement	Forager	Farmer
Initial founding party	35	35
First successful donor's natives	71	118
Maximum native donor	77	131
Successful daughter foundings	4	8
Total founding events	5	9
Final population	3,375	4,012
Final settlement residents	286	697
Settled population fraction	8.47%	17.37%

The test wraps the real funding function to observe its inputs and outputs, without altering its behavior in the clean runs.

Every recorded successful daughter transfer is required to satisfy:
\[
\Delta res_{\text{donor}}=-35
\]

\[
res_{\text{daughter}}=35,\qquad \Delta P=0
\]

It also requires corresponding founding ledger entries and verifies that the production settlements contain the recorded town identities.

This is genuine natural demographic expansion within a controlled static habitat, not merely a successful transaction on a preloaded donor.
Threshold and ancestry controls
Native residents	Guests	Clean outcome
69	0	Refused
70	0	Successful; 35 natives transferred
35	35	Refused

The source contains genuine paired mutations for missing donor debit, insufficient native affordability and guest-funded founding.

Notably, the insufficient-native mutant still conserves global population. The harness rejects it on the actual founding contract rather than relying exclusively on conservation.

SET-BC-F01 is closed. The question of how often these conditions occur in representative worlds properly belongs to Stage D.
4. SET-BC-F02 — The capacity-scale concern remains
The supplemental package reinforces this finding rather than eliminating it.
Capacity versus realized population
Supplemental productive territories · logarithmic scaleForager territory
Capacity K
4,809,511



Population P
3,375



Town residents
286




Farmer territory
Capacity K
215,210,386



Population P
4,012



Town residents
697





The farmer territory has capacity exceeding 215 million, despite a realized population of just 4,012.

This follows from the deliberately extensive, contiguous productive habitat and the existing physical-area capacity model. It is not an observed historical population and should never be displayed as such.

The important result is that the capacity estimate no longer automatically creates that population.

I recommend closing SET-BC-F02 as an A–C execution blocker while retaining it as a mandatory Stage D diagnostic. It remains an unresolved model-calibration question.

No change to density, occupation, N₀, F or the local food-target function is authorized.
5. SET-BC-F05 — Cross-lineage conservation
Closed
The supplemental migration test reaches the actual production civil subsystem through growCivil() and the existing conquest callback, using a controlled campaign outcome.

Its ancestry accounting is considerably stronger than the original global-population-only test.
Verified cross-lineage sack and migration
Only the 30 sack deaths reduce population. The remaining movements preserve the original ancestry.
The test independently compares each lineage's population immediately before and after flight. It also checks source debit, destination guest credit, unchanged host natives, unchanged U during transfer, ledger identities and eventual abandonment reconciliation.

The planted ancestry-rewrite defect is especially valuable:
Mutation	Global P	Per-lineage P	Result
Clean transfer	Preserved	Preserved	Pass
Migration as death	Loses 40	Incorrect	Rejected
Migrants become host natives	Preserved	Incorrect	Rejected

Both mapped/unmapped crossing directions are exposed and blocked. Their matched mutants actually move stock through the legacy transfer path and are rejected.

This satisfies the requested experimental boundary qualification. It does not yet determine the eventual production policy for migration into an unmapped society.
6. SET-BC-F04 — Independent arithmetic
Closed for the supplemental requirement
The new mixed-town continuation does not use D.flow() to generate its expected results.

It compares the production results against literal values calculated independently in the supplemental report, including vital events, largest-remainder allocation, fractional carries and subsequent local redistribution.

I independently checked the hand-table arithmetic. It is consistent with the frozen default rates.
Stage	Host U	Host natives	Refugee U	Refugee guests	Town size
Starting state	20	80	226	40	120
Year 1, after vital events	20	80	228	41	121
Year 1, after leaving	23	77	230	39	116
Year 2, after vital events	23	77	231	40	117
Year 2, after settling	17	83	231	40	123

The ancestry-specific totals reconcile:
- Host: 100 → 100 → 100.
- Refugees: 266 → 269 → 271.
The second subyear correctly draws six people from host U without treating the refugees' unsettled stock as belonging to their host.

The original B–C common-mode oracle limitation remains part of that historical campaign. The supplemental independent arithmetic now provides the requested additional discriminator.

One limitation to retain: the hand-table cases use unavailable capacity. They validate allocation and baseline turnover independently, rather than independently recalibrating the full crowding formula across the original parameter matrix.

7. Final SET-BC finding register
Finding	Disposition
SET-BC-F01 — No natural daughter founding	Closed
SET-BC-F02 — Capacity/settlement scale mismatch	Carry into Stage D
SET-BC-F03 — Deterministic repeated configurations	Interpretation recorded; closed
SET-BC-F04 — Common-mode arithmetic oracle	Closed
SET-BC-F05 — Missing cross-lineage exposure	Closed
SET-BC-F06 — Legacy census reconciliation	Pre-execution ruling required
Exact-pin qualified Linux regression	Accepted
Exact-pin disabled-mode resaves	Accepted

No further supplemental A–C mechanism round is requested.
8. Stage D recommendation
Recommend authorization — bounded integrated experiment
The A–C technical qualification is now sufficient to proceed to the integrated diagnostic stage. I recommend that the Director authorize Stage D preparation and execution once the following experimental protocol is recorded.
D-1 — Explicit legacy initialization
SET-BC-F06 must not be resolved by simply setting Planet.DEMOG = true on the existing saves.

The implementation intentionally preserves existing settled lineages as legacy populations with unknown U. That is safe, but it could also leave the integrated experiment without meaningful exposure to activated demography.

For Stage D only, authorize a deterministic, isolated reconciliation of disposable fixture copies under the existing frozen §8 rule:
\[
U=\max(0,3160-\sum res)
\]

Preserve observed residents, identify assumed ancestry separately and record the assumed unsettled population as initialization, not births.

Retain the original fixture bytes and a reconciliation manifest for each lineage. Unmapped lineages remain unmapped.

This is an experimental preparation procedure, not authorization to migrate player saves.
D-2 — Freeze the existing integrated matrix
Retain SPEC-SETTLE-001 §9:
Dimension	Required
Fixtures	Settled, mature, wartorn, realms, ancient
Checkpoints	1, 5, 10, 30 years
Execution arms	Baseline, enabled candidate, reverted control
Parameters	Frozen defaults
Acceptance	ST-A01–A26
Negative controls	Seven registered controls
Runtime	Qualified Linux
Execution classification	CORE-MODEL

The baseline and reverted controls must establish comparable state and RNG behavior. Enabled trajectories are expected to diverge for authorized demographic reasons.
D-3 — Record exposure, not just successful invariants
In addition to the frozen acceptance checks, require the following diagnostic fields:
- K, P, U, native residents and guests by lineage, including unavailable and stale capacity.
- Town targets, settled fraction and maximum native donor population.
- Eligible, affordable, refused and successful founding attempts.
- Births, ordinary deaths, exceptional deaths and ancestry-preserving transfers.
- Mapped/unmapped crossings, retirement outcomes and reconciliation assumptions.
- The existing reference and demographic-band diagnostics.
Record zero exposure explicitly. A fixture that never encounters a relevant event cannot qualify that event's behavior.
D-4 — Preserve the authority boundary
Stage D must remain isolated from main, with DEMOG defaulting off.

No reference re-cut, production parameter tuning, player-save conversion or production activation follows automatically from a successful Stage D run.

The integrated results must return to the Director and Auditor for a separate decision.
9. Consolidated authorization
Stages A–C
Original campaign and supplemental exposure
Approved


Stage D preparation
Existing frozen matrix and isolated reconciliation protocol
Recommended


Stage D execution
Director authorization after protocol recording
Conditional


Production activation
Separate post-Stage-D decision required
Unauthorized


SETTLE has now progressed from a conserved-population implementation to an experimentally demonstrated mechanism for settlement expansion, ancestry-preserving migration and continued demographic evolution.

That is sufficient progress to justify testing it in representative integrated worlds.

Other DIR-D175 updates
The deployed WebKit rerun is recorded as 56 passed, zero failed, four INCONCLUSIVE, with OW-03 now passing. Retain both logs. This resolves the particular OW-03 exposure miss but does not replace native iPhone acceptance.

The next audit is EXEC-PARITY 1a973c5, including appendix ac03c3b. LAYOUT-SHELL r3 remains pending.

Audit limitations: independent source and Git-tree comparison, regression-log parsing, resave-artifact inspection and hand-table arithmetic verification were performed. I did not independently execute the supplemental simulation or its mutants. The natural-expansion numerical observations are supported by the developer's report and the qualified passing suite, rather than a separate auditor-generated runtime log. The proposed Stage D reconciliation procedure requires Director adoption. No repository files were modified.