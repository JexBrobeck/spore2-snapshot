DIR-D159 — Auditor review
I am treating D159 as superseding D158's queue, with the PHONE-LAYOUT harness review already accepted. L-01's 2% acceptance margin stands.
Work item	Audit status
PHONE-LAYOUT-002 eb70705	Accepted
WHY-SUBJECT r3	Awaiting identifiable revision
SPEC-SETTLE-001 §12	Narrow scope review
SETTLE A–C preregistration	Source review
EXEC-PARITY-001	Design and source review

1. WHY-SUBJECT-001 r3
The latest candidate I could retrieve is e1d5dfe, on candidate/why-subject-001-r2. Its preflight explicitly identifies itself as correction round r2, not r3.

I am not going to relabel or approve r2 evidence as an r3 delivery. This item remains pending an identifiable r3 commit. I will assess the other queued work independently rather than letting that missing revision block the entire audit.
2. SPEC-SETTLE-001 §12 — narrow amendment
R1–R5 approved
I retrieved §12 from the Director's repository at 961a175, and inspected the three additional mutation paths against Codex's pinned source 051d63b.

The amendment is consistent with the frozen conservation architecture. No reopening of the demographic design is necessary.
Ruling	Verdict	Binding interpretation
R1 — Citation discrepancies	Approved	Retain the preregistered bands. Evidence informs the experiment; it does not validate the parameters.
R2 — Maritime founding	Approved	Use the existing founding transaction. Preserve legacy RNG draw order at the landing seam.
R3 — Absorption	Approved	Town ownership changes without changing inhabitants' ancestry or any lineage's total population.
R4 — Roster replacement	Approved	Preflight every affected lineage before mutating the roster.
R5 — Sack mortality	Approved	Fixed exploratory σ = 10%, applied once before redistribution of survivors.

Source confirmation of the three additional paths
R2 — Maritime founding: confirmed.

In boats.js:291–323, colonize() independently creates and inserts a settlement. society.js:847 invokes the maritime subsystem during its annual phase.

This is a genuine additional founding path, not a duplicate invocation of land founding.

One important implementation constraint: colonyName() consumes a variable number of planetary RNG draws. Simply returning when the source cannot afford F, before name generation, would violate R2.

Stage A must exercise:
- Affordable source-town founding.
- Affordable U fallback.
- Neither source affordable.
- Failed arrival and failed site selection.
- Refused landing with the existing landing RNG consumption preserved.
A refused landing must not leave behind founding-associated cover changes, a consumed settlement ID, a fictitious successful voyage, or a successful-founding ledger entry.

R3 — Later absorption: confirmed.

sim.js:2717–2740 changes st.sp in the kin-absorption branch, independently of the earlier conquest.

The demographic transaction must reclassify all inhabitants relative to the new owner:
Before absorption	After absorption
Old owner's native residents	Guests of old ancestry
New owner's existing guests	Native residents
Third-lineage guests	Unchanged guests
Town population	Unchanged
Each lineage's P	Unchanged

Test the new-owner guest case explicitly. Merely moving the old res into a guest bucket would not fully implement the reassignment contract.

The separate stranger-assimilation branch, which changes cultural characteristics without changing town ownership, must not reassign residents.

R4 — Roster replacement: confirmed.

sim.js:3735–3746 contains three relevant mutation locations: foundAnimals(), the predator filter in growAnimals(), and its counterpart in growAnimalsGen().

These must obey retirement preflight whenever applied to an existing activated population.

For foundAnimals(), preflight must precede even the construction of replacement animals, because constructing those replacements can consume identities and RNG.

For the predator filters, avoid double retirement when the wrapper and generator execute consecutively. A refused bulk removal must preserve the original authoritative state.
R5 — Sack accounting
The 10% assumption is suitable for the conservation experiment, but not yet an empirically calibrated casualty rate.

The Stage A oracle should demonstrate that:
\[
P_{\text{after}}=P_{\text{before}}-D_{\text{sack}}
\]

Migration and abandonment redistribute survivors; neither constitutes additional mortality. Any integer rounding must follow the frozen deterministic accounting convention.

All three inventory additions are legitimate, and their implementation seams are approved under §12.
3. Codex PREREG — 7c33744
Minor evidence corrections required
I reviewed both files in the preregistration commit and independently checked the cited demographic literature.

All nine parameter rows agree with the frozen specification. The Stage B arms, Stage C sensitivities and four interaction controls are present. Codex correctly stopped rather than adjusting the ranges after finding discrepancies.

However, the independent citation check uncovered several details worth correcting before B–C.
Evidence	Independent assessment
N₀ founding cohort	Supported as an exploratory scale, not a measured founding population.
F founding party	The cited group-size assumption of 43 people is genuine. It is not a direct observation of a founding party.
δ mortality	One transcription error; Hadza near-miss confirmed.
Forager net growth	Wyoming's 0.04% confirmed; realized growth is not unconstrained potential.
Farmer net growth	Bandy's 1.24% confirmed.
Forager density	Cited values confirmed, but spatial scale needs qualification.
Farmer density	1–2/km² confirmed as a regional modeling assumption.
λ and σ	Exploratory assumptions, not scientific estimates.

PR-F01 — Aché denominator transcription (P3)
Gurven and Kaplan's actual Table 1 gives 16,105 person-years, not Codex's 16,051.

I inspected the original table visually and recalculated the ratios:
Population	Deaths	Person-years	Crude annual rate
Aché	353	16,105	2.192%
Hiwi	107	3,565	3.001%
Hadza	125	6,893	1.813%


gurven.anth.ucsb.edu+1
Correct the transcription. It has no consequence for the frozen experimental parameters.

Also acknowledge that the three selected cohorts are illustrative, not an exhaustive mortality envelope. The same table includes crude rates above 4%.
PR-F02 — Density scale (P3)
Schmidt, Gehlen and Zimmermann report:
- Southwestern European core areas: 0.0191 people/km².
- Northern European core areas: 0.0083 people/km².
- Wider study territory: approximately 0.0025 people/km².

crc806db.uni-koeln.de+1
Codex's selected 0.0191 figure is correct, but it represents the higher-density core area. The paper also contains estimates below the frozen lower arm of 0.01.

The other cited forager density of 0.06/km² is genuine, although it is derived from a modeled carrying capacity and assumptions about the relationship between effective and census populations. 

pmc.ncbi.nlm.nih.gov+1

Record these limitations under R1's evidence treatment. Do not move the density arms.

The farmer density assumption of 1–2/km² is also correctly represented as a regional model input. 

nature.com

Growth-rate evidence
Bandy's reported early-Neolithic 1.24% annual growth estimate and Zahid et al.'s approximately 0.04% long-term growth estimate are both correctly cited. The latter study explicitly distinguishes sustained long-term growth from larger short-term fluctuations. 

journals.uchicago.edu+1

R1's distinction between realized growth and low-crowding potential is therefore appropriate.
SETTLE authorization verdict
I approve §12 and the scientific framing of PREREG, subject to the two documentary corrections above.

Codex may continue implementation and Stage A under the existing authorization. My preregistration hold on B–C can be lifted once PR-F01 and PR-F02 are recorded in an append-only evidence correction and the Director confirms that Stage A's required conservation controls have passed.

Preserve 7c33744 as the historical preregistration checkpoint.

No parameter changes, reference changes, Stage D execution or production activation are approved here.
4. EXEC-PARITY-001 — scheduler inventory c8f5de3

Inventory accepted
 Qualification pending

I reviewed the scheduler inventory and independently inspected the principal scheduler, annual-job, Roamer, clock, navigation and persistence paths at its source pin, dda1d64.

Codex has correctly distinguished three sources of divergence:
- Differences in when authoritative model operations execute.
- Browser-exclusive autonomous activity, including Roamer teaching and RNG consumption.
- Browser-level scheduling, economic rewards, navigation and persistence.
This is the correct foundation for EXEC-PARITY. In particular, WATCH-PURITY does not mean that a played world is equivalent to a bare core-model run.
Independently confirmed source behavior
Source	Finding
loop.js:18–25	The browser advances claimed planets in array order, splitting work on the selected planet.
sim.js:1384–1391	A false return can occur after authoritative annual work but before climate advancement.
sim.js:1740–1760	Synchronous and sliced annual work follow different execution schedules.
closeup.js:1328–1375	Autonomous Roamer selection consumes planetary RNG and advances local Patch activity.
clock.js:16–47	Clock accounting distinguishes partial calls from completed steps; Clock.runSteps() does not.
sim.js:5237–5240	runYears() flushes pending annual work before returning.
powers.js:12–18	Browser persistence includes Roamers and rebinds their planet references after restoration.
goals.js:112	Goal evaluation can execute independently of fixed simulation steps.

I have four additions to the proposed qualification design.
EP-F01 — Selection changes between half-steps (P2 candidate)
Source: loop.js:18–25, input.js:76.

The pending completion branch is tied to the currently selected planet, not to an independently stored system-step transaction.

Consider two claimed planets, A and B:
Source-derived failure hypothesis, not an executed reproduction.
Codex already identifies this exposure, but I would promote it to a required explicit control rather than leave it as incidental coverage.

Test both body-array orders, selection changes between halves, and save/reload with a half outstanding. Record each body's completed steps, Roamer calls, system time and energy.

Do not repair the scheduler as part of the characterization experiment.
EP-F02 — First-visit Roamer omission (P2 candidate)
Source: loop.js:21–23.

The ordinary branch creates a Roamer if one does not exist. The half-step completion branch only retrieves an existing one.

Consequently, a planet whose first eligible step is split can complete without receiving the Roamer activity it would receive during ordinary execution.

Required paired fixtures:
Initial condition	Execution
No Roamer	Ordinary complete step
No Roamer	Split and completion
Existing Roamer	Ordinary complete step
Existing Roamer	Split and completion

Measure actual Roamer creation, calls, local steps, RNG consumption and unseen counters.

This must be distinguished from intentional autonomous-world divergence.
EP-F03 — Wall-time authority in the deterministic browser arm (P2 test-design requirement)
Pausing the frame clock is necessary, but not sufficient to isolate Stage B.

Goal evaluation has its own two-second interval. Save hooks, visibility events and other asynchronous browser activity also sit outside __test.step().

For the deterministic played-world control:
- Disable optional goals identically in both arms, or explicitly control their evaluation schedule.
- Record the save-hold state and unexpected autosave activity.
- Fix selection and geological pace.
- Confirm the ordinary frame clock contributed zero additional authoritative steps.
- Compare goal state and the bank separately from the planet graph.
Natural wall-time behavior can then be characterized in the later exposure arms without contaminating the deterministic baseline.
EP-F04 — Snapshot identity is not complete execution identity (P2 test-design requirement)
Source: sim.js:2906–2927.

Planet.snapshot() deliberately excludes _job, sliced, splitSteps and stageMs.

That is reasonable for persistence, but the execution comparison must separately retain the effective scheduler configuration and reconstructed pending-job identity.

Use two distinct comparisons:
Comparison	Required contents
Authoritative state	Planet fields, typed arrays, RNG, Roamers, pending descriptors, aliases, bank and system state
Execution envelope	Effective scheduling switches, selected body, attempted/completed calls, pending phase, explicit inputs and scheduling order

In Stage C, synchronous and sliced runs must not be required to match merely because their calendars agree. A diagnostic flush on separate copies can help explain divergence, but must never overwrite the original checkpoint.

Codex's existing draft already recognizes much of this distinction. EP-F04 makes it an explicit acceptance requirement.
5. EXEC-PARITY A–C disposition
Stage	Verdict
A — Core repeatability	Design approved
B — Played-world repeatability	Design approved with EP-F01–F04
C — Annual scheduling isolation	Design approved
Scheduler adapter	Not yet qualified
CAL bridge	Not yet qualified

I approve the scheduler inventory and characterization architecture, with the four requirements above incorporated into the test plan.

The existing restriction remains: final qualification must use the integration revision containing the accepted WP-F04 correction. Until the bridge passes, CAL evidence retains its CORE-MODEL classification.

Consolidated message for the Director
SPEC-SETTLE-001 §12 — APPROVED

R1–R5 accepted. All three additional mutation paths independently source-confirmed. No frozen parameter changes.

SETTLE implementation and Stage A — PROCEED

B–C preregistration clearance follows the two documentary corrections and confirmation of Stage A conservation controls. Preserve the original preregistration.

EXEC-PARITY inventory — APPROVED

Incorporate EP-F01–F04 before qualification. No scheduler repair, CAL promotion or reference changes authorized.

WHY-SUBJECT r3 — PENDING

Retrieved candidate still identifies itself as r2. No r3 acceptance issued.

Audit limitations: This was an independent repository source review and literature verification, not a native execution run. The EXEC-PARITY failure hypotheses remain unconfirmed by execution. I have not modified the repository, changed any experimental parameter, or treated missing evidence as a pass.

The SETTLE and EXEC-PARITY reviews are complete at the requested design-review level. WHY-SUBJECT r3 remains the outstanding item in D159's queue.