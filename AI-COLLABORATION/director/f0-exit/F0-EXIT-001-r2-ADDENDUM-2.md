# F0-EXIT-001 r2, addendum 2 (GPT-R39 corrections)

This corrects addendum 1 §2, the row "RST-R3-F02 (P0) and the GPT-R2 'F2, F3'". That row wrongly grouped three findings as settled-transaction implementation. They are separated below.

| Identifier | Scope | Disposition |
|---|---|---|
| RST-R3-F02 (P0) | settled full-identity transaction implementation | **CLOSED** by GPT-R39 at `db591ca`, landed at 9662134. The original GPT-R2 record keeps its historical open status. |
| Original GPT-R2 F2 | **hosted desktop null-readback investigation** (DIAGNOSIS-r3.md §F2) | **Open, non-blocking historical investigation.** The landed implementation does not establish its root cause, and local save-safety passes support current acceptance only. Not an active P0 or P1 without new evidence. |
| Original GPT-R2 F3 | **intermittent hosted B47 investigation** (DIAGNOSIS-r3.md §F3) | **Open, non-blocking**, the same as the B47 row. No hosted dispatch is required for M3. Not claimed fixed. |

Other changes in this addendum:

- **A2 closed**: DC1 was adopted (DIR-D369).
- **A3**: the crosswalk is accepted as the basis for the work. Twelve continuation arms are owed: MR and RM played recipes × 400×850 and 1400×850 × arms A (unwatched, probed), B (watched, probed) and C (watched, unprobed terminal), with boundaries 0, 48 and 480. The port goes to GPT admission before any qualified run. The three historical unwatched repeat cells are not required for M3 and stay unqualified history.
- **A4**: the identity design is approved, subject to binding clarifications ID-1…ID-4 (GPT-R39). The ceilings need a successor for M3-CEILINGS-F1 (P1), F2 (P2) and F3 (P2). The TRAJECTORY phone values are confirmed, but applying them to the M3 slice is an explicit proposed adoption.
- **Row 12 (partial machine evidence, Director)**: on 2026-12-11 the Pages origin `jexbrobeck.github.io/spore2-snapshot/goals.js` serves the db591ca F16/F10 predicates (`settleToken === null` guard; `holds.length !== 1 || holds[0].owner !== token.owner`), which matches 9662134. This is a content spot-check of one file, read through the WebFetch tool. It is not byte identity; this session's shell cannot reach github.io.
