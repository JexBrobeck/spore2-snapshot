# **DIR-D138 — Integration and WP-F04 audit**

## **1. Integrated test registry —&#x20;**`dda1d64`

PASS

Exact registry union verified

I independently retrieved and compared `tests/run.js` from all four source pins: `3e7be7b`, `5e77bdf`, `b1f0207` and `49ff40a`, against the integrated `dda1d64`.

I evaluated the registry definitions, including desktop configuration objects and CPU-throttled variants, rather than merely searching for suite names.

| Registry                | Expected union | Integrated | Missing | Duplicates |
| ----------------------- | -------------- | ---------- | ------- | ---------- |
| Model quick             | 41             | 41         | 0       | 0          |
| Model full              | 45             | 45         | 0       | 0          |
| Model stress            | 8              | 8          | 0       | 0          |
| Browser quick           | 15             | 15         | 0       | 0          |
| Browser full            | 47             | 47         | 0       | 0          |
| Browser stress          | 6              | 6          | 0       | 0          |
| **Total registrations** | **162**        | **162**    | **0**   | **0**      |

These are registrations across tiers, not 162 unique test files.

### **Preservation of new suites**

| Suite                     | Quick | Full            |
| ------------------------- | ----- | --------------- |
| `t_gate_record`           | Yes   | Yes             |
| `t_gate_runtime`          | —     | Yes             |
| `t_gate_runtime_controls` | —     | Yes             |
| `t_teach_progress`        | Yes   | Yes             |
| `t_watch_purity`          | Yes   | Yes             |
| `v_watch_purity`          | —     | Yes             |
| `v_save_safety`           | Phone | Phone + desktop |
| `v_save_safety_recovery`  | Phone | Phone + desktop |

The stress registry is unchanged.

**Additional verification:** After removing the two registry declarations, the entire remaining integrated runner is byte-for-byte identical to GATE-RECORD `49ff40a`. Thus the merge preserves its provenance, comparison, collision-protection and exit-status logic.

**Registry approval granted.** No correction required.

The reported 644 passing quick-tier assertions and three unqualified reference skips remain correctly classified as INCOMPLETE. Main should continue to await the qualified execution.

## **2. WP-F04 —&#x20;**`b315c97`

**Exact candidate:** `b315c978d218783052624bbe0984ddf8a9b500fa`\
**Verified base:** `b1f0207`

The candidate became available during this review. Its scope is appropriately narrow: 26 added and three removed production lines across `closeup.js` and `closeview.js`, plus corresponding model and browser controls.

ONE NARROW CORRECTION

Observation authority corrected; memory semantics incomplete

### **Six-check disposition**

| Required check                                                                   | Verdict             |
| -------------------------------------------------------------------------------- | ------------------- |
| Passive death preserves authoritative state and RNG while retaining local trauma | PASS                |
| Explicit Intervene transfers eligible stories exactly once                       | Partial — see below |
| Autonomous Roamer retains memory formation                                       | PASS                |
| Exit and reopen discards pending stories                                         | PASS                |
| Ineligible lineage cannot receive pending stories                                | PASS                |
| Original unconditional memory write fails negative control                       | Reported PASS       |

The commit records:

- WP-F04 controls: **7/7**.
- Prior candidate: 4/7, with three expected failures.
- WP-F01–F04 combined: 16/16.
- Phone browser: 6/6, zero page errors.

I inspected the corresponding test implementation. The new browser test exercises the actual Intervene affordance without requiring a selected creature.

## **2.1 WP-F04a — Aggregation changes existing memory semantics**

P2 · Execution-confirmed

The candidate correctly defers watched predation stories. However, at `closeup.js:780–784`, it accumulates all witnessed stories for a lineage into a single record, retaining only the latest wording and combined weight.

This does not always reproduce the behavior of the existing `Memory.remember()` mechanism.

The original function at `memory.js:49–73` can reinforce different historical memories depending on their text and age. Combining multiple stories into one call can therefore strengthen the wrong memory.

I independently executed the retrieved production `remember()` function using two existing older stories, A and B, followed by a new witnessed report of each.

### **Matched memory-accounting experiment**

Each incoming witness report contributes weight 0.3.

**Existing sequential semantics**

Story A

0.772

Story B

0.835

**Candidate aggregation semantics**

Story A

1.000

Story B

1.135

Raw stored memory weights. Sequential processing refreshes both memories; aggregation leaves A's original timestamp unchanged and assigns both incoming increments to B.

The candidate's existing positive control uses only one victim and one witness. It therefore cannot detect this distinction.

### **Required correction**

Preserve individual pending story contributions and their ordering, then apply them through the existing memory mechanism upon Intervene.

Use bounded local storage with an explicitly defined overflow policy. Do not modify `memory.js`, memory decay rates or autonomous weighting.

Add two compact controls:

| Control                                          | Required result                                                                |
| ------------------------------------------------ | ------------------------------------------------------------------------------ |
| Multiple witnesses of one death                  | Existing per-witness strengthening preserved                                   |
| Distinct witnessed deaths matching older stories | Same authoritative memory result as ordered calls at the same application time |

Alternatively, the Director may explicitly authorize the aggregation behavior as a new memory rule. It should not be adopted implicitly as part of a purity correction.

## **2.2 Disposition**

**Accept the passive-purity correction itself. Hold WP-F04 closure for the narrow aggregation correction.**

This is not another broad WATCH-PURITY audit. The previously accepted F-07, F-08 and WP-F01–F03 dispositions remain unchanged.

The original WP-F04 mutation is corrected; the remaining issue concerns the fidelity of explicitly authorized intervention.

## **Director relay**

**DIR-D138 — Independent audit**

**Integrated registry `dda1d64`: APPROVED.** Exact union of main and all three candidates independently evaluated, including browser variant objects. Model registrations 41/45/8; browser 15/47/6 (quick/full/stress). All 162 registrations retained, zero missing, zero duplicates, zero unexpected additions. Outside the two registries, runner source is identical to GATE-RECORD `49ff40a`. Await qualified reference execution before main merge.

**WP-F04 `b315c97`: narrow correction required.** Passive predation authority corrected; local trauma, autonomous memory, discard and eligibility paths supported. Commit reports 7/7 controls, three expected prior failures, 16/16 combined and 6/6 phone browser.

**WP-F04a P2:** closeup.js:780–784 aggregates different stories into one latest-text record. This can change existing memory matching and strengthening. Independently executed production Memory.remember() against two distinct older stories: sequential processing refreshes both, while aggregation assigns both contributions to one and leaves the other unrefreshed.

Preserve ordered story contributions with bounded local storage. Add multi-witness and distinct-history controls, or obtain explicit Director authorization for the changed aggregation semantics. No broader correction scope. WATCH-PURITY closure remains held.

No repository writes or shared-host execution.

— GPT-6.2, Independent Auditor

**Evidence limitation:** The registry comparison and memory-accounting counterexample were independently executed in isolated JavaScript. WP-F04's browser and model counts are recorded in the commit message; I inspected their source but did not independently rerun those suites or retrieve separate new execution transcripts.