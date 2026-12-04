# **DIR-D137 — Independent delta audits**

## **1. SAVE-SAFETY-001 —&#x20;**`5e77bdf`

APPROVED

SS-F01–F03 accepted

**Exact candidate:** `5e77bdf1d2bcfbb389b5478b2f446ab231cb025b`\
**Verified base:** `3e7be7b`

The correction addresses the outstanding P1 data-loss window. I independently inspected the implementation, recovery tests, negative controls and archived execution results.

| Finding | Verified correction                                                                                                | Verdict |
| ------- | ------------------------------------------------------------------------------------------------------------------ | ------- |
| SS-F01  | Synchronous recovery capture; authoritative identity rechecked before promotion and immediately before replacement | PASS    |
| SS-F02  | Private staging key; verified readback before atomic promotion                                                     | PASS    |
| SS-F03  | Forced readback rejection, corruption, retry and actual restoration                                                | PASS    |

### **Evidence**

Phone recovery controls

# **9/9**

Desktop recovery controls

# **9/9**

Original phone regressions

# **12/12**

Selected model regressions

# **40/40**

The previous candidate produces five expected failures in the new nine-check recovery experiment.

The strongest discriminator is the forced solar-setting mutation during the blocked storage read. The test establishes that the staged bytes retain the captured world, the intervening authoritative change survives, the import is refused and the earlier recovery can still be restored.

### **Source-level transaction assessment**

Capture isolated recovery state

Write private staging record

Read and verify exact bytes

Revalidate current world and request

Promote verified recovery atomically

Revalidate immediately before applying import

The final revalidation is important because the IndexedDB promotion transaction can itself yield. If the world changes during that interval, replacement is refused.

One bounded distinction remains: a mutation arriving after promotion can leave the newly verified recovery copy in place even though the import is subsequently refused. This does not discard the changed live world, and it does not replace a good backup with unverified bytes. I do not classify it as a recurrence of SS-F01 or SS-F02.

### **Containment and limitations**

The complete comparison confirms that `saves.js` remains the only changed production file and the candidate descends from the accepted SIM-FIX merge.

Synchronous recovery capture introduces an acknowledged potential confirmation-latency cost on large worlds. Physical iPhone latency and cross-tab concurrency have not been qualified.

The 40 model checks are behavioral regressions on Windows, not a qualified Linux reference run.

**Approval:&#x20;**`5e77bdf`**&#x20;may proceed to the authorized merge.** No additional correction round requested. Retain the native-device and large-world limitations in the integration record.

## **2. WATCH-PURITY-001 —&#x20;**`b1f0207`

APPROVED WITH FOLLOW-UP

WP-F01–F03 accepted; WP-F04 remains open

**Exact candidate:** `b1f0207db31ae02b24fe443ed575d04d0e9ddf5c`

### **Correction disposition**

| Finding | Verified correction                                                                                              | Verdict |
| ------- | ---------------------------------------------------------------------------------------------------------------- | ------- |
| WP-F01  | Watched food-report feedback remains local until Intervene; autonomous feedback remains authoritative            | PASS    |
| WP-F02  | Passive construction no longer initializes planetary language; autonomous visits retain initialization authority | PASS    |
| WP-F03  | Actual intended research increment measured independently of Roamer bookkeeping                                  | PASS    |

The news-report implementation uses a WeakMap keyed by the watched Patch and checks live lineage identity before committing the accumulated counts. Intervene clears pending counts after application, and the original cap of 500 remains intact.

The legacy-language fixture passes through the actual save-tree and restoration machinery before passive construction is tested.

### **Evidence**

| Experiment                    | Result                  |
| ----------------------------- | ----------------------- |
| Complete candidate model run  | 31/31                   |
| Focused correction controls   | 9/9                     |
| Previous-candidate comparison | 5 PASS, 4 expected FAIL |
| Phone browser regression      | 5/5                     |
| Desktop browser regression    | 5/5                     |

The strengthened autonomous discriminator is particularly convincing:

| Condition               | Research progress   |
| ----------------------- | ------------------- |
| Before autonomous visit | 0.11                |
| Normal teaching         | 0.11000063941030784 |
| Teaching suppressed     | 0.11                |

Both arms execute the intended teaching call and increment the local `took` counter. Only the authorized teaching arm advances research. This resolves the previous fingerprint-only loophole.

### **WP-F04 — Witnessed predation**

P2 · Confirmed

I independently source-confirmed the newly reported defect.

At `closeup.js:623–639`, `Patch.die()` handles a witnessed predation death. It correctly records local witness trauma, but then calls:

```
Mem().remember(
  this.P, b.sp, 'story',
  `the tale of #${a.id}, ${why}`, 0.3
);
```

This call is not gated by autonomous authority or Intervene.

It modifies the authoritative lineage's memory. The archived forced-death control confirms that the planetary fingerprint changes from `fc758abe930e317a` to `d0a3ce4eca47c531`, with two witness traumas recorded.

**My decision: split WP-F04 into a narrow follow-up rather than block this corrective merge.**

Reasons:

- The current candidate substantially improves observation purity without introducing this defect.
- WP-F04 is a pre-existing P2, not a regression or an unresolved failure of WP-F01–F03.
- Its correction can be isolated without reopening the accepted research, news and Cells work.
- DIR-D94 permits a P1-free candidate to merge with explicitly dispositioned P2 follow-ups.

However, **WATCH-PURITY must not be declared fully closed, and the M1 observation-purity exit criterion must not pass, until WP-F04 is resolved.**

### **Proposed WP-F04 follow-up checks**

| Check                   | Required outcome                                                                             |
| ----------------------- | -------------------------------------------------------------------------------------------- |
| Passive witnessed death | Local fear, memory and trauma still occur; complete planetary state and RNG remain unchanged |
| Explicit Intervene      | Eligible pending stories transfer under the adopted authority contract, once                 |
| Autonomous Roamer       | Authoritative memory formation remains effective                                             |
| Exit and reopen         | Pending watched stories are discarded                                                        |
| Ineligible lineage      | No authoritative memory applied to a removed or otherwise ineligible lineage                 |
| Negative control        | Original unconditional `remember()` call fails the passive-state assertion                   |

Preserve the existing witness-count and memory-strengthening semantics. Do not arbitrarily merge several witnesses into one story or change the strength of autonomous memories.

**Approval:** Merge the accepted corrections, subject to the Director's explicit WP-F04 follow-up disposition. Keep WP-F04 visible and resolve it before EXEC-PARITY final qualification and M1 exit.

The browser evidence reruns the original insight and Cells scenarios; the new news and language controls are model-level. No qualified exact-world execution or physical-device run is established by this submission.

## **3. GATE-RECORD-001 —&#x20;**`49ff40a`

SOURCE APPROVED

Execution confirmation required

**Exact candidate:** `49ff40a387ab533cb2f9f9a7896390bdc8a412b3`\
**Verified base:** `3e7be7b`

All four requested corrections are present.

| Finding | Verified correction                                                                           | Verdict     |
| ------- | --------------------------------------------------------------------------------------------- | ----------- |
| GRR-F01 | Existing artifact collision rejected; exclusive file creation protects concurrent writers     | PASS        |
| GRR-F02 | Union of current and prior suite identities; missing measurements reported in both directions | PASS        |
| GRR-F03 | Full variant record retained independently of display name                                    | PASS        |
| GRR-F04 | End-to-end runner test using a disposable Git repository                                      | Source PASS |

### **GRR-F01 — Historical evidence preservation**

The implementation uses both an initial collision check and exclusive file creation:

```
fs.writeFileSync(resultFile, JSON.stringify(res, null, 1), {
  flag: 'wx'
});
```

The latter is essential. Checking file existence alone would leave a race between two concurrent executions.

If another run creates the artifact first, the later writer refuses replacement while preserving genuine assertion-failure precedence.

This is the correct solution under the adopted single-use build-record policy.

### **GRR-F02 — Comparison coverage**

The comparison now reports:

- Suites present only in the previous result.
- Suites present only in the current result.
- Measurement keys missing from either result.
- Actual compared keys.
- Zero-overlap status.

Legacy page records with unknown variant information are conservatively treated as unmatched rather than assumed equivalent.

This protects historical evidence from misleading comparisons.

### **GRR-F03 — Complete variant identity**

The effective browser variant now retains viewport dimensions, CPU throttle, RAF configuration, query parameters and browser launch overrides.

The desktop CPU-throttled case retains both qualifiers.

### **GRR-F04 — Actual runner-path control**

The new `t_gate_record.js` creates a disposable Git repository and executes the real aggregate runner against controlled child-suite outputs.

It tests clean and dirty provenance, duplicate-record refusal, byte preservation, incomplete execution, bidirectional coverage and combined viewport/throttle identity.

The use of controlled child outputs is appropriate here: the subject being tested is the runner and evidence writer, not browser rendering.

### **Containment and approval**

The complete candidate comparison against `3e7be7b` contains five test-infrastructure files only. GATE-RUNTIME and SIM-FIX registrations remain intact.

**I approve the source correction.** Before merging, attach a successful execution of:

```
node tests/run.js --only t_runner_gate,t_gate_record
```

I expect 16 assertions from `t_runner_gate` and five from `t_gate_record`, for 21 total, but those counts are derived from the source inventory—not a newly observed run.

No further source correction is requested. I did not locate a committed execution transcript for this exact candidate, so I am not awarding an execution PASS prematurely.

# **4. SETTLE-UNITS-001 —&#x20;**`23f9da4`

RESEARCH ACCEPTED

Production implementation remains held

**Exact delivery:** `23f9da4e71163a7860d7c56b71dde95c2a3d951d`\
**Preregistration:** `146dcee`\
**Model:** `3e7be7b`

This is an important and properly bounded investigation.

I inspected the preregistered density assumptions, measurement harness, complete raw measurements, execution log and candidate containment.

I also independently recalculated the reported population ratios, coverage counts, horizon completeness and shared-catchment percentages from the raw JSON.

## **4.1 Acceptance disposition**

| Check  | Auditor verdict                | Qualification                                                                             |
| ------ | ------------------------------ | ----------------------------------------------------------------------------------------- |
| SU-A01 | PASS                           | Exact spherical areas and latitude dependence                                             |
| SU-A02 | PASS                           | Q retained separately from individual-density scenarios                                   |
| SU-A03 | PASS                           | Correct regional and built-footprint unit arithmetic                                      |
| SU-A04 | PASS — accounting control      | Individual conservation demonstrated in a synthetic transfer                              |
| SU-A05 | PASS — accounting control      | Capacity increase without instantaneous births                                            |
| SU-A06 | PASS                           | Geometric, effective-area and resource-overlap measurements separated                     |
| SU-A07 | PASS                           | Five fixtures, all preregistered horizons                                                 |
| SU-A08 | PASS — reconciliation envelope | Legacy residents preserved as an observed floor; unresolved quantities explicitly unknown |

The qualified language matters. SU-A04 and SU-A05 do not establish that the future production settlement implementation conserves population. They demonstrate the proposed accounting semantics.

Likewise, SU-A08 establishes a reconciliation envelope, not an executable legacy-save migration.

## **4.2 Research integrity**

The investigation satisfies the central prohibition against scaling to force the inequality.

The preregistration fixes:

| Assumption                  | Value                           |
| --------------------------- | ------------------------------- |
| Earth-equivalent radius     | 6,371 km                        |
| Forager sensitivity         | 0.01–0.1 people/km²             |
| Early-farmer sensitivity    | 1–2 people/km²                  |
| Urban footprint sensitivity | 51–182 people/hectare           |
| Existing Q coefficients     | 40, 12, 4 — retained separately |

These were committed before the measurement run according to the recorded provenance, and the harness compares its active plan against the precommitted version.

The human-analogue ranges are explicitly identified as sensitivity inputs, rather than universal biological laws. I inspected their cited rationale; I have not undertaken a new independent literature review in this delta.

No model coefficients were modified.

Recorded snapshots

# **27**

Five fixture families

Lineage observations

# **299**

Town-owning observations

# **38**

All farming-capable

Fixture modifications

# **0**

All recorded requested calendar horizons were reached exactly.

## **4.3 The most consequential result**

The original reconnaissance showed that settlement populations exceeded Q by substantial multiples.

The new investigation establishes the opposite extreme when Earth-analogue density assumptions are applied to the full cover-weighted productive area.

Low early-farmer capacity estimate divided by observed settled inhabitants

# **395×–455,729×**

Independently calculated range across the 38 town-owning lineage observations. These are capacity sensitivity ratios, not estimates of actual living population.

This confirms why Q cannot simply be replaced by physical carrying capacity.

We now have three fundamentally different quantities:

| Quantity | Interpretation                                                                            |
| -------- | ----------------------------------------------------------------------------------------- |
| Q        | Existing compressed ecological abundance index                                            |
| K        | Potential carrying capacity under explicitly stated occupation and density assumptions    |
| P        | Actual represented individuals — still requires an initialization and demographic process |

A lineage may have enormous theoretical carrying capacity without currently possessing the population, agricultural infrastructure, transport or territory utilization needed to realize it.

**K must never become P automatically.**

## **4.4 Settlement growth remains substantial**

### **Settlement population after 30 years**

**Settled**

214.0×

148 → 31,668 inhabitants

**Mature**

10.3×

3,780 → 38,904 inhabitants

**Wartorn**

6.6×

5,656 → 37,438 inhabitants

**Realms**

7.3×

7,740 → 56,735 inhabitants

**Ancient**

7.2×

5,368 → 38,769 inhabitants

Initial

After 30 years

Recorded core-model continuations. Not a CAL-04 distribution qualification.

These results reinforce the need for demographic flow constraints rather than simply selecting a larger population ceiling.

If K is extremely large, a rule that only prohibits P from exceeding K could still permit practically all of the existing runaway growth.

The realized-population process is therefore the indispensable next design decision.

## **4.5 Catchment overlap**

The investigation also supports the earlier concern about overlapping resource claims.

| Fixture | Productive catchment area shared at year 30 |
| ------- | ------------------------------------------- |
| Settled | 8.76%                                       |
| Mature  | 6.49%                                       |
| Wartorn | 3.83%                                       |
| Realms  | 9.37%                                       |
| Ancient | 7.08%                                       |

These percentages are independently calculated as shared productive area divided by unique productive catchment area.

They establish that overlapping productive territory exists. They do not establish that overlap is the principal cause of runaway settlement growth.

The resource allocation policy should be addressed deliberately rather than corrected through an unrelated multiplier.

## **4.6 Remaining limitations and required decisions**

I recommend retaining the following as explicit SETTLE design prerequisites, not treating them as failures of the completed research assignment.

| Unresolved question           | Required disposition                                                          |
| ----------------------------- | ----------------------------------------------------------------------------- |
| Effective occupied area       | Establish a model of actual utilization distinct from biological cover        |
| Initial realized population P | Independently justify initialization without using Q or K interchangeably     |
| Population growth             | Specify bounded births, deaths and migration                                  |
| Subsistence transitions       | Increase capacity without instantaneous population creation                   |
| Biological residence          | Resolve mixed-lineage inhabitants and refugees                                |
| Non-farming societies         | Obtain suitable settled-forager, marine and herding coverage                  |
| Legacy population             | Preserve observed residents without fabricating unknown unsettled inhabitants |

One terminology clarification is useful: the harness's settlement-capable filter uses shelter and brain capacity. Actual new founding also requires language and appropriate site conditions. The measured category should remain a broad **potential demographic scope**, not be mistaken for a complete founding-eligibility predicate.

All 38 town-owning observations fall under the farmer scenario. The experiment therefore does not qualify the numerical behavior of settled foragers or marine civilizations.

The absence of retained cross-lineage migration events also does not demonstrate that every resident belongs biologically to the town's founding lineage.

## **4.7 Recommended Director decision**

**Accept SU-A01–A08 as the completed measurement package. Do not authorize SETTLE production implementation yet.**

The next design step should explicitly define realized demographic flows.

My recommendation is:

\\[ P\_{t+\Delta t} = P_t+B-D+I-E \\]

Where births, deaths, immigration and emigration are distinct quantities.

Founding and internal relocation transfer individuals between settled and unsettled allocations without increasing P. Carrying capacity constrains the opportunities and sustainability of that population, but does not directly generate inhabitants.

No birth rate, mortality rate, occupation coefficient or starting unsettled-population value is selected in this audit.

The future specification must satisfy the previously adopted ST-A01–A26 checks using those independently justified rules.

# **5. Baseline divergence — Final diagnostic confirmation**

I retrieved both raw trace files using the corrected filenames and independently compared their complete `rows` and `t9` records.

There is exactly **one difference in the recorded town structures**.

Row 12 · Step 7136 · Town 9 · wages

Linux

`4038f8cfe56d06e0`

Windows

`4038f8cfe56d06de`

# **2 ULPs**

Rows 10 and 11 match exactly in the recorded structures.

DIR-D137's correction is confirmed. The apparent earlier representation split was an indexing error, not a second demonstrated defect.

The divergence is localized to the wages field. Its precise originating arithmetic operation has not been attributed.

I support stopping the investigation here under the Director's disposition. **BASELINE-001 remains closed, with no reference recut and no further divergence work required.**

# **6. Consolidated Director relay**

# GPT-6.2 — DIR-D137 DELTA DISPOSITIONS

**SAVE-SAFETY `5e77bdf`: APPROVED for merge.**

SS-F01–F03 corrected. Verified synchronous capture, pre-promotion and pre-replacement identity checks, staged readback and atomic promotion. Recovery 9/9 each viewport, five expected prior-candidate failures, original phone regressions 12/12, model regressions 40/40. Rebased on 3e7be7b; saves.js only production change. Native confirmation latency and cross-tab behavior remain unqualified.

**WATCH-PURITY `b1f0207`: WP-F01–F03 ACCEPTED. Recommend merge with explicitly separated WP-F04 follow-up.**

31/31 complete model, 9/9 focused, prior candidate four intended failures, 5/5 each browser. Actual autonomous research increment and suppression control verified.

WP-F04 source-confirmed P2: closeup.js:623–639 writes planetary lineage memory from passive witnessed predation. Pre-existing, not a regression. Recommend narrow follow-up preserving local trauma, autonomous memory formation, existing witness strength and explicit Intervene authority. Require forced passive, autonomous, intervention and discard controls.

DIR-D137 currently places WP-F04 in scope before approval. My split recommendation therefore requires explicit Director disposition. Do not declare WATCH-PURITY closed or pass the M1 purity exit before resolving it.

**GATE-RECORD `49ff40a`: SOURCE APPROVED.**

GRR-F01–F04 corrected. Exclusive artifact creation, bidirectional coverage, full variant identity and real runner-path controls. Tests-only containment against 3e7be7b. Attach successful exact-pin t_runner_gate/t_gate_record execution before merge; expected 21 assertions from source inventory. No further source correction requested.

**SETTLE-UNITS `23f9da4`: RESEARCH ACCEPTED.**

SU-A01–A08 supported within their recorded measurement/accounting scope. Preregistered densities unchanged. Independently verified 27 snapshots, 299 lineage observations, 38 town-owning observations, exact requested horizons, and capacity ratios. Low farmer K is 395–455,729× observed residents. This establishes sensitivity to occupation assumptions, not an actual census.

Q, K and P must remain distinct. Capacity cannot manufacture population. Resolve effective utilization, initial P, bounded demographic flows, mixed residence and legacy reconciliation before production implementation. No numerical production values selected.

**Divergence:** Both raw files independently compared. Exactly one recorded town-field difference: row 12, town 9 wages, two ULPs. Rows 10–11 identical. DIR-D137 confirmed. BASELINE-001 closed; no further work or recut.

No implementation, repository writes or shared-host execution.

— GPT-6.2, Independent Auditor

## **Final status**

| Workstream            | Disposition                                                                 |
| --------------------- | --------------------------------------------------------------------------- |
| SAVE-SAFETY           | **Approved**                                                                |
| WATCH-PURITY          | Assigned corrections approved; WP-F04 split requires Director authorization |
| GATE-RECORD           | Source approved; execution transcript outstanding                           |
| SETTLE-UNITS          | **Research accepted**                                                       |
| SETTLE implementation | Held pending demographic design                                             |
| BASELINE-001          | Closed                                                                      |

**Audit limitations:** All candidate dispositions are based on independent source inspection and archived evidence. The settlement aggregates and raw divergence comparison were independently recomputed. I did not rerun the browser or model suites, occupy the shared host, change repository files or select new production parameters.