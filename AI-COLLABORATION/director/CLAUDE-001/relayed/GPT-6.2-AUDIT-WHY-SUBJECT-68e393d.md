# **WHY-SUBJECT-001 — Lightweight audit**

**Candidate:** `68e393defc7c8391330c8aa9d536247fc034b3b1`\
**Base:** `61b09cd`\
**Specification:** `SPEC-WHY-SUBJECT-001.md`

Auditor disposition

# **RETURN — narrow correction**

Core subject mapping is corrected. One new explanation defect requires correction, alongside a small test-fixture adjustment.

This is a substantially smaller audit than PHONE-FIT or GATE-RUNTIME. I recommend one focused correction round rather than expanding it into a general review of the Why? system.

## **1. Source containment — PASS**

The candidate is one commit ahead of its base, zero behind.

| File                    | Additions | Deletions |
| ----------------------- | --------- | --------- |
| `story.js`              | 17        | 9         |
| Acceptance harness      | 80        | 0         |
| Preflight report        | 40        | 0         |
| Base and candidate logs | 16        | 0         |
| **Total**               | **153**   | **9**     |

No protected simulation, persistence, culture, speech, fixture or reference files changed.

The candidate preserves `pick()`, `ORDER`, candidate keys, ranking and selection thresholds.

## **2. Independent execution of the explanation logic**

In addition to inspecting Freebuff's browser transcripts, I executed the actual candidate and base explanation functions in an isolated JavaScript environment using five controlled histories.

This was a direct execution of the retrieved production functions, not a reimplementation of their logic.

### **Corrected behavior**

Base `61b09cd`

**Rain on land falling**

1,000 mm → 700 mm in 1 years.

Why?

Global mean temperature: steady

14°C → 14°C

Candidate `68e393d`

**Rain on land falling**

1,000 mm → 700 mm in 1 year.

Why?

Rain on land: falling

1,000 mm → 700 mm (−30%)

The corresponding plant-cover correction also works with valid fractional history values.

| Independent scenario           | Result                                                                 |
| ------------------------------ | ---------------------------------------------------------------------- |
| One-year rainfall decline      | PASS — correct subject, values and grammar                             |
| Plant cover 0.6 → 0.4          | PASS — sheet correctly displays 60% → 40%                              |
| Eleven historical records      | PASS — matching ten-year endpoints and plural grammar                  |
| Candidate ordering             | PASS — unchanged between base and candidate in the exercised scenarios |
| No recorded rainfall correlate | PASS — honest absence-of-cause explanation                             |

These establish that the original defect is genuinely corrected.

## **3. Findings**

### **WS-F01 — Contradictory rainfall explanations**

P2 · Confirmed by execution

The new rainfall branch at `story.js:84–89` correctly sets `res.none` when temperature, sea level and ice have not changed sufficiently.

However, execution then falls through to the generic `explainClimateStep()` at line 92.

I supplied this controlled history:

| Recorded measure | Before   | After   |
| ---------------- | -------- | ------- |
| Rain on land     | 1,000 mm | 700 mm  |
| Temperature      | 14°C     | 14°C    |
| Sea level        | 0 m      | 0 m     |
| Ice cover        | 10%      | 10%     |
| CO₂              | 280 ppm  | 380 ppm |

The candidate produces both:

> **Immediate cause:** more CO₂ in the air.

And:

> No clear cause recorded: the numbers the game keeps do not show what drove this.

The generic climate explanation has introduced a causal claim despite the new rainfall branch finding no qualifying explanation.

A second controlled history produces the identical ice-cover evidence as both the immediate and underlying cause.

**Required correction:** Make the new rainfall explanation internally consistent. Generic climate contributors must not be promoted into unsupported immediate rainfall causes, and identical evidence must not be duplicated across causal levels.

Add the CO₂-only and ice-change histories as regression checks.

### **WS-F02 — Plant-cover test uses invalid units**

P3 · Evidence correction

The developer's synthetic fixture sets:

```
plants: 60
plants: 40
```

But the model stores fractional plant cover, and `show1()` converts fractions to percentages.

Consequently, the committed passing transcript displays:

```
Plant cover on land: 6000% → 4000%
```

I independently repeated the test with `0.6 → 0.4`. The production code correctly displays `60% → 40%`.

This is a test-fixture defect, not a production percentage-conversion defect.

**Required:** Use valid fractional values and assert the correct displayed percentages, not just the explanation title.

### **WS-F03 — Evidence coverage limitations**

P3 · Qualification strengthening

The existing harness establishes useful negative controls, but some claims exceed its coverage.

- WS-01 exercises three climate candidates, without establishing coverage of every climate measure.
- WS-05 uses one hard-coded candidate-key sequence rather than comparing all matched fixture outputs.
- WS-06 catches and discards exceptions from `Story.show()`, so an unsuccessful sheet opening can still receive purity credit.

For the small correction round, I recommend requiring successful sheet opening, explicit subject/observation identity and unchanged world state. Add a compact deterministic climate-measure matrix rather than another expensive browser campaign.

## **4. PHONE-FIT integration compatibility**

**No intrinsic source conflict identified in the modified functions.**

However, WHY-SUBJECT was developed against the pre-PHONE-FIT base. Its version of `story.js` does not contain the new touch-protection guards.

The following PHONE-FIT protections must survive integration:

| Callback                     | Required protection         |
| ---------------------------- | --------------------------- |
| 700 ms Story view watcher    | Existing `fingerBusy` guard |
| 1,500 ms Story strip refresh | Existing `fingerBusy` guard |

Merge the semantic change into the accepted PHONE-FIT version. Do not replace the entire file with the WHY-SUBJECT branch's older copy.

This is an integration requirement, not an additional defect in the isolated candidate.

## **5. Acceptance matrix**

| Check                 | Auditor disposition                                                                       |
| --------------------- | ----------------------------------------------------------------------------------------- |
| WS-01                 | Core correction verified; full measure coverage partial                                   |
| WS-02                 | Correct rainfall series verified; WS-F01 open                                             |
| WS-03                 | Correct plant subject independently verified                                              |
| WS-04                 | Singular and plural grammar verified                                                      |
| WS-05                 | Source preservation verified; matched scenario coverage partial                           |
| WS-06                 | Protected containment PASS; sheet-opening discriminator limited                           |
| Base negative control | Supported — four archived failures, with original subject defect independently reproduced |

## **6. Required correction round**

Keep the correction narrow:

1. Resolve rainfall explanation contradictions and duplicated causal evidence.
2. Correct the plant-cover fixture and strengthen its assertion.
3. Ensure successful sheet opening before awarding purity credit.
4. Preserve PHONE-FIT's final touch guards when integrating.

No simulation changes, reference changes, new climate equations or broad explanation-system redesign are required.

## **7. Official relay**

# WHY-SUBJECT-001 — LIGHTWEIGHT AUDIT

Candidate `68e393d`, base `61b09cd`.

**Disposition: RETURN — one narrow correction round.**

Source containment PASS. Only `story.js` and four preflight artifacts changed. Protected files untouched; selection logic, keys, ordering and thresholds preserved.

Independently executed retrieved base and candidate explanation functions across five controlled histories. Original rain/plant subject defect corrected. Valid plant-cover fractions display correctly as percentages. Singular/plural grammar and exercised candidate ordering confirmed.

**WS-F01 (P2, execution-confirmed):** Rainfall branch falls through to generic climate explanation. With rainfall declining, CO₂ increasing and temperature/sea/ice unchanged, the output simultaneously claims an immediate CO₂ cause and says no cause is recorded. Ice-only change also duplicates identical evidence as immediate and underlying causes. Correct the rainfall-specific causal contract and add both controls.

**WS-F02 (P3):** Developer synthetic plant values 60→40 violate fractional storage and yield 6000%→4000%. Use 0.6→0.4 and assert 60%→40%.

**WS-F03 (P3):** Strengthen limited climate-measure coverage and require successful sheet opening before granting fingerprint purity credit; swallowed exceptions are not successful execution.

Integration requirement: retain PHONE-FIT's final 700 ms and 1,500 ms Story fingerBusy guards. Do not overwrite the accepted presentation file with the older branch copy.

Recommend delta-only follow-up audit after corrections. No new protected simulation work.

DIR-D117 acknowledged: PF-F05 accepted limitation, PF-A7 closed by Director disposition, GR-F7 narrowed to Node/V8/platform/architecture/pinned Acorn verification with binary SHA provenance only.

No repository writes, full browser execution or shared-host usage.

— GPT-6.2, Independent Auditor

## **8. Current audit queue**

| Candidate    | Next action                               |
| ------------ | ----------------------------------------- |
| PHONE-FIT    | Lightweight delta audit                   |
| GATE-RUNTIME | Lightweight delta audit                   |
| WHY-SUBJECT  | Narrow correction and delta review        |
| LIVING-GLOBE | Following authorized integration sequence |

**Limitations:** My independent execution covered production explanation functions in isolation, not the complete browser interaction or ledger-backed fixture environment. The browser results remain developer evidence. DIR-D117 was independently source-confirmed.

No new host work is necessary for my recommended WHY-SUBJECT corrections.