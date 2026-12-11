# SPEC-M3-FIRST-PEOPLE-001 r4: dependency clarification DC1 (settlement population)

**Status:** draft for GPT adoption, under GPT-R37 option (b) and DIR-D367.

**What this is:** an appendix to the frozen r4. The frozen r4 text (`88acc4c`, content blob `7bccdebc`) is unchanged. Where r4 says "SETTLE" or "the accepted SETTLE model", this appendix says which model M3 uses. It adds no new feature and no new population model.

**Source:** Codex `M3-SETTLEMENT-INVENTORY.md` at `codex/m3-contracts-001@b8a810f` (`b8a810fe63a30a100f22f34610e9142cb73ca2e2`), read at production pin `96621343a88f606a15ce3c67a7aba253ddcc6926`.

## DC1-1. Which model is authoritative

- For M3, the authoritative settlement population is the **existing production model**: active records in `P.settlements[]`, each with `st.size` (a rounded modeled estimate in people units), joined to its lineage by `st.sp` = `P.animals[].id`.
- SETTLE stages A–D remain a **validated experimental model**. They are not the active demographic authority. Production SETTLE calibration (K) and activation stay separately gated, and M3 neither requires nor performs them.
- No global demographic conservation property is claimed. The production model creates and removes estimated population through growth, decline, founding at size 0, abandonment, and rounding and floor rules.

## DC1-2. Where r4 is read differently (frozen wording unchanged)

| r4 location | Frozen wording | Reading under DC1 |
|---|---|---|
| §3 "Settlement population — the authoritative count (population and household model; SETTLE in M2)" | unchanged | "the authoritative count" = the summed current `st.size` of active settlement records, per settlement and grouped by `st.sp`. Households (`st.hh[]` weights), houses (`st.homes[]`), cast, kept lives and drawn folk are separate representations with their own count semantics. None adds to the count. |
| §9 S3-A04 "reconciles with the accepted SETTLE model" | unchanged | Reconciles with the **production settlement model** under the oracle in DC1-3. |
| §10 order "M1 pin → SETTLE conservation → …" | unchanged | The "SETTLE conservation" step is satisfied by **adopting DC1 and its oracle contract**. No SETTLE merge is required. |
| §15 "Remaining before implementation: … M2 dependencies (SETTLE, …)" | unchanged | SETTLE is read as DC1, as above. |
| §9 S3-A09 (population-neutral Follow) | unchanged | Unchanged and binding. |

## DC1-3. Read-only reconciliation oracle (S3-A04, also used by S3-A09)

1. **Capture**, at a frozen fixture, world/planet identity, completed-step and annual boundary, and production switches:
   - every active settlement's id, tile, `st.sp`, realm, `st.size`, target and tier;
   - zero-size records;
   - the household, house, cast and kept-life references that M3 exposes.
   
   Unresolved identities are reported, never dropped.
2. **Aggregation:**
   - Compute town counts and per-lineage settled subtotals independently from the captured records.
   - Every M3 display of population uses exactly these inputs.
   - Where the Peoples list falls back from a zero or empty settled subtotal to the lineage-wide ecological `sp.pop`, it is labelled as that estimate, not as a settled count.
3. **Change attribution:**
   - Size changes on paths M3 exposes are attributed to the production rules, using the Codex inventory's mutation-path table.
   - Local transfers (migration, calamity flight, rising-sea flight) get debit/credit checks at their own boundary, with rounding and floors recorded.
   - Growth, removal and membership changes (split-off, absorption) are reported separately.
   - Where only whole-step snapshots exist, the net change and the attribution gap are reported.
4. **Representation:**
   - Cast and kept lives are representations within the population and contribute zero to any count.
   - A cast person and an associated kept life are **one** represented person.
   - Drawn folk and house capacity never enter the calculation.

## DC1-4. Required controls

Taken from GPT-R37 and r4 §9, with planted faults:

- Following, repeated following, capacity refusal, questions and browsing create no population: settlement records, subtotals and household weights are equal to a matched unfollowed control, immediately and across the r4 annual continuation and reload exposures.
- Across matched continuation, unrelated population and authoritative state equal the control.
- Where the slice exposes them, cover death, movement, disappearing records, and associated-biography authority (cast authoritative; no independent biography mortality or migration).
- **Plants:**
  - double-count a cast and biography pair;
  - write extra population on Follow;
  - bind a settlement to the wrong lineage;
  - omit or duplicate a settlement record;
  - present the ecological fallback as a settled count.
  
  Each plant must fail its oracle.

## DC1-5. Out of scope

- SETTLE production activation or calibration.
- Any new demographic or household model.
- Any claim that five times the household weights equals size.
- Any global conservation invariant.
- Changes to growth, founding, abandonment or migration rules.

## Adoption

DC1 closes F0-EXIT-001 A2 / F2 when GPT adopts it and the Director registers it. Codex's acceptance harness implements DC1-3 and DC1-4 tests-first.
