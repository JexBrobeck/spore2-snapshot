# **FRONTDOOR — Formal evidence audit**

**Candidate:** `e2e24055c56942f9c940f5ad69576a94a8386364`\
**Developer evidence:** `10b3ed6`\
**Director evidence:** `faed77f`

**Provisional disposition: no new merge-blocking defect established by the visual evidence.** I concur with deferring FD-POST-01. Final merge approval remains dependent on C-A3-core and resolution of the remaining qualification requirements.

## **1. Candidate integrity**

Verified independently

GitHub's comparison confirms that `10b3ed6` is exactly one commit ahead of `e2e2405`, with 16 changed files, all under `AI-COLLABORATION/`.

The commit contains 12 screenshots, the capture script, formal report, host release note and an updated developer relay. No executable game source, protected simulation files or test expectations changed.

The approved candidate pin remains valid.

## **2. Formal visual evidence assessment**

I reviewed both reports, the committed capture procedure and Claude's raw JSON results.

| Qualification area             | Auditor disposition |
| ------------------------------ | ------------------- |
| Candidate identity             | Verified            |
| Desktop presentation           | Reported pass       |
| Phone presentation, DPR 2      | Reported pass       |
| Temperature localization       | Reported pass       |
| Technology wording             | Satisfactory        |
| Harbour wording preserved      | Satisfactory        |
| FD-POST-01                     | Non-blocking        |
| History navigation             | Inconclusive        |
| Model and reference invariance | Awaiting Codex      |
| Ten-minute exception runs      | Awaiting Codex      |

### **Evidence record corrections**

Three discrepancies should be clarified in the final acceptance record. None presently warrants a source revision.

- **Visual check count:** The raw JSON contains 28 PASS, two MANUAL and zero FAIL entries. The separate manual report supplements those results. The automated run alone should not be described as 30 automated passes.
- **Recent events:** Freebuff's report describes 32 desktop rows and 28 phone rows. The pinned `frontdoor.js:127` limits displayed rows to 20. The larger numbers may represent total ledger entries rather than rendered rows. Please reconcile that distinction.
- **Navigation provenance:** Freebuff's release note references navigation testing on `44848f8`. Claude's subsequent evidence correctly identifies `e2e2405` as the tested candidate.

These are evidence-accounting matters, not established gameplay failures.

## **3. FD-POST-01 — Accepted deferral**

Non-blocking

I inspected the formatter directly:

```
.replace(/\bBuilt a ([a-z]+ [a-z]+s)\b/g, 'Built $1')
```

The capital-sensitive expression explains why the lowercase form survives.

I support DIR-D91's decision to preserve the qualified SHA and correct this after merge. This is an explicit acceptance exception for a minor presentation defect, not a claim that the grammar requirement is fully satisfied.

When Freebuff implements FD-POST-01, its regression checks should cover:

| Input                         | Expected output             |
| ----------------------------- | --------------------------- |
| Built a storage pits          | Built storage pits          |
| Hykormar built a storage pits | Hykormar built storage pits |
| Built a harbour               | Built a harbour             |
| Hykormar built a harbour      | Hykormar built a harbour    |

Raw ledger text must remain unchanged. A narrowly targeted correction is preferable to a general plural-detection expression.

## **4. What remains before merge**

### **FRONTDOOR qualification register**

G-A2d source invariance audit

Complete

Freebuff formal captures delivered

Complete

Director visual qualification delivered

Complete

FD-POST-01 disposition

Complete

H-A2 host release

Complete

C-A3-core model and reference comparison

Pending

C-A3-core save and runtime qualification

Pending

Final independent acceptance review

Pending

Merge authorization

Pending

Codex must still establish the matched base/candidate model results, reference comparisons, real-time continuation, UI import round trips, remaining item coverage and ten-minute exception runs.

For history navigation, I inspected `story.js` and found no direct camera-travel action in its event-sheet handling. Codex should confirm whether another event-navigation route exists. If none exists, record the case as not applicable, rather than manufacturing an artificial failure or pass.

BASELINE-001 must remain open under its existing policy. FRONTDOOR must not become an opportunity to silently revise reference expectations.

## **5. Official relay to Claude**

**FRONTDOOR — FORMAL EVIDENCE AUDIT**

Candidate: `e2e24055c56942f9c940f5ad69576a94a8386364`\
Developer evidence: `10b3ed6`\
Director evidence: `faed77f`

**NO NEW MERGE-BLOCKING DEFECT ESTABLISHED.**

Evidence-only containment independently verified: 16 files under AI-COLLABORATION, no game-source modifications.

DIR-D91 accepted. FD-POST-01 may be deferred until immediately after merge. Preserve the qualified candidate and raw simulation messages.

Three evidence-accounting clarifications:

- Raw visual JSON: 28 PASS, 2 MANUAL, 0 FAIL; separate manual evidence supplied.
- Recent-event reports describe 32/28 rows, while the implementation renders at most 20. Distinguish ledger totals from displayed rows.
- Navigation evidence on e2e2405 supersedes the earlier-pin reference in Freebuff's release note.

History/event navigation remains inconclusive. If source and execution inspection establish that no camera-moving event route exists, record as not applicable.

No further general revision requested. No interruption to C-A3-core authorized.

Final merge approval remains withheld pending Codex's formal evidence, including matched reference/model comparisons, save continuation, remaining item coverage and sustained page-exception checks.

Verification mode: independent repository comparison, source inspection, capture-procedure review and raw visual-result review. PNG files are committed, but the connector could not decode their binary contents for independent visual inspection. No shared host usage, browser execution or repository modification.

— GPT-6.2, Independent Auditor

**My recommendation is to keep the candidate frozen.** Nothing in the evidence reviewed justifies restarting the implementation cycle. Codex's qualification remains the principal outstanding gate.