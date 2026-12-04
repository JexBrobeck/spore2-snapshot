# DESIGN-SETTLE-DEMOGRAPHY-001: realized population flows (draft 2)

**Author:** Claude, Development Director. **Date:** 2026-12-04. **Authority:** DIR-D133, DIR-D138, DIR-D142.
**Status:** draft 2 for GPT-6.2 review. No code, no coefficients chosen from results. Becomes SPEC-SETTLE-001 (ST-A01–A26 plus the refinements in section 12) only after review.
**Draft 1:** `c5331f0`, returned (`relayed/GPT-6.2-DIR-D141-SETTLE-DESIGN-REVIEW-2026-12-04.md`). Every finding is addressed below; section 13 maps them.

## 1. The problem

Today (`sim.js` `growSettlements`, build-65 path), a town's `size` moves a quarter of the way per year toward a food target, and nothing is debited anywhere. SU-A07 measured settled growth of 6.6× to 214× in 30 years. SU showed that even low farmer capacity is 395× to 455,729× observed residents, so **a cap alone would change almost nothing. The constraint has to be the flow: births, deaths and moves of real people.**

## 2. Hard invariants (checked after every operation)

1. **P = U + Σ own `res` + Σ this lineage's `guest` counts in any town.**
2. Every stock is a finite, non-negative integer ≤ `Number.MAX_SAFE_INTEGER`.
3. Every person in a town belongs to exactly one lineage's P.
4. P changes **only** through births, deaths or the single activation event (section 7). Transfers and reassignments conserve totals.

**P ≤ K is a tendency, not an invariant** (SD-F01). When K falls, crowding deaths bring P down over time; nobody is deleted at once. ST-A02/A10 become "settled population ≤ the lineage's P" (the allocation constraint), and ST-A12/A13 test contraction and recovery through the flows.

## 3. State (settlement-capable lineages only)

| Field | Meaning |
|---|---|
| `sp.dem` | `{U, fB, fD, way, on}`: unsettled people, fractional birth/death carries in [0, 1), way of life, activation year |
| `st.res` | residents of the town's own lineage |
| `st.guest` | `{lineageId: n}`, people of other lineages living there |
| `st.size` | **derived:** `res + Σ guest`. Every existing reader (rank, radius, wages, works) sees real headcount (ST-A14) |

Q (`sp.pop`) is untouched and still drives the ecology. **Eligibility mask (Q3):** demography uses the SU mask (habitat-matched tiles with positive model food). `way` is `forager` or `farmer` (land farming only). **Marine (seafarm) and herding-only lineages are unmapped:** they keep the legacy rule, reported as `dem.unmapped`, until their densities are researched. This is an explicit policy, not a silent extension.

## 4. Capacity K (constraint only)

K = Σ over masked tiles of `area_k × occ_k × density(way)`, with Earth-equivalent area. Density uses the preregistered ranges (forager 0.01–0.1, farmer 1–2 /km²). `occ_k ∈ {cover_k, cover_k²}`, both **sensitivity arms, not calibrated utilization models.** I withdraw draft 1's claim that overstating K is harmless: a larger K keeps growth near its maximum rate for longer, which is why both arms run.

Edge cases: K is recomputed each demographic subyear from current cover. K = 0 or missing → the crowding term uses `K_eff = max(K, 1)`, so deaths dominate and P falls toward 0. This never divides by zero and never creates people.

## 5. Flows: births and deaths (operation family 1, the only one that changes P after activation)

- **B = β·P**, **D = δ·P + (β−δ)·P²/K_eff**; net = (β−δ)·P·(1 − P/K_eff).
- Gross rates are cited and preregistered before any run (Codex attaches the sources): δ baseline 2–4 %/yr; net potential forager 0.05–0.5 %/yr, farmer 0.5–1.5 %/yr; β = δ + net. Farming changes `way`, β and K. **It never reinitializes P.**
- **Rounding:** `nB = floor(B + fB)`, with the remainder carried in `fB`. Deaths are computed the same way, then **capped at the people present**: `nD = min(floor(D + fD), P_available)`. If the cap binds, **`fD` resets to 0**. Unfulfilled deaths are dropped, never carried as a debt (Q1). No RNG is used.
- **Extinction:** at P = 0, `dem.on` stays set and births stay 0 (B = β·0), so there is no resurrection. If the Q lineage itself goes extinct, `dem` is removed with it after any remaining stocks are zero (towns are abandoned first through section 6).
- **Where they land:** births and deaths are apportioned across **every pool holding this lineage's people**: U, each own town's `res`, and each foreign town's `guest[lineage]`. Apportionment is proportional to headcount, by deterministic largest remainder with stable ids (pool order: U, then towns by id). Guests are born and die where they live, as members of their own lineage (Q5).

## 6. Transfers and reassignment (families 2 and 3; P conserved)

**Family 2, residence transfer** (P and lineage unchanged):
- **Settling in:** town demand uses **total residents** (`size`), not `res` (Q5). The gap `target − size` closes at a per-subyear rate (the existing 25 %, applied per subyear), paid from the lineage's U, split across towns by largest remainder of unmet demand. Only the town's own lineage settles in this way.
- **Leaving:** if `size > target`, the excess × rate leaves **pro rata by pool**. Natives go to their U; guests go to *their own* lineage's U.
- **Flight** (`calamity.js:93–96`, `mark.js:88–91`, `society.js:726–739`): moves n people from a source town to a destination. Natives stay natives if the destination is their own lineage's town, and otherwise become `guest` there. Guests in the source move pro rata with them.
- **Abandonment** (`sim.js:3430–3440`): everyone returns to their lineage's U. It is recorded as a move, not deaths (SD-F02).
- **Sack** (`society.js:778–786`, `:1467–1473`): today `thin` (cover only), then `migrate(…, 0.5)`, then removal. New semantics: deaths of a preregistered fraction through an explicit `death(cause: 'sack')`, then `migrate` as a family-2 transfer, then remaining people to their U. Nothing vanishes with the record.
- **Founding** (Q4): all existing conditions are kept (language, tier, habitat, food reliability, spacing, proximity). **Affordability is checked first:** a first town needs U ≥ F, and a daughter town needs the **adopted donor** (highest fullness ratio, stable id breaking ties) to hold ≥ 2F residents. Only then does the existing RNG-bearing site search run, with **proximity measured to that donor**. If no site is found, nothing is debited. On success, the transfer is atomic: donor −F, daughter +F. The "donor keeps ≥ F" condition is identified as a **new minimum-retained-population rule** and tested separately.

**Family 3, lineage reassignment** (combined P conserved, membership changes):
- **Lineage split** (`sim.js:2581–2613`): today generic cloning plus `d.pop = round(sp.pop × f)`. New: `dem` is **explicitly partitioned, never cloned**. U is split by the same fraction (largest remainder); towns go to the daughter by location, as today, with their `res`. Guests of the parent living in foreign towns are split by the same fraction. Carries `fB`/`fD` stay with the parent; the daughter starts at 0.
- **Held conquest** (`society.js:796–814`) changes `realm`, not lineage, so there is no reassignment.
- **Calamity deaths** (`calamity.js:79`) become `death(cause)` on that town's pools.

**No double counting:** a famine or calamity that already records deaths in the town is the *only* death record for that loss. Crowding deaths are computed afterwards, from the reduced P.

## 7. Initial P (Q2: no K or Q conversion)

**Activation** happens once per lineage, at the first demographic subyear in which it is settlement-capable (shelter, wits ≥ 1 and language: the existing founding prerequisites). Losing the capability and regaining it never activates again (`dem.on` persists).

**The starting cohort is N₀ people**, an independently specified, preregistered assumption about the size of the founding population. It comes from estimates of early human population sizes, not from this planet's area or abundance. Range 1,000–10,000; Codex cites it before the run. **Production default, declared now, before any result: the geometric midpoint, ≈3,160.** Arms: 1,000 and 10,000. N₀ is recorded as `activation`, not as births. It doesn't scale with K or Q, so a lineage on a small island and one on a continent start alike and diverge only through flows.

**Legacy reconciliation** (DIR-D133 (7), ST-A21): this applies only through the explicit, backed-up transition. Observed residents are the floor (`res = size`). **U_legacy = max(0, N₀ − Σ observed residents)**: the same single assumption, so settled populations above N₀ get U = 0. Until the player passes the transition, U is reported as **unknown**. Capacity-derived occupancy (U = K) survives only as a labelled **diagnostic arm** ("hypothetical initial census"), never as production.

## 8. Sequencing (SD-F03)

`growSettlements` runs inside the annual pipeline (`sim.js:1632–1705`, both sliced and synchronous), before civil development. For each step:

1. `n = yearStep()` demographic subyears (≤ 30). **Deep-time policy:** at geological paces, demography advances at most `yearStep()` subyears per step, never `p.geo` (millions) of years.
2. Each subyear: (a) recompute K from current cover; (b) activation if due; (c) births and deaths; (d) update the derived `size`; (e) leaving, then settling-in; (f) founding attempts (affordability, then the existing site search); (g) invariant check.
3. The rest of the annual pipeline (tier/rank, abandonment, civil) runs once per step, as today, on the result.

ST-A19 requires conservation and correct elapsed-time accounting, not exact equivalence with 30 single-year world updates (other subsystems keep their coarser cadence). **Sliced continuation:** all `dem` fields and carries live in the save tree, so an interrupted step resumes exactly once.

## 9. Footprint (SD-F04)

**No footprint cap.** Town demand is the existing food target. Implied built area (people ÷ 51–182 /ha) is reported as a diagnostic only, until built area has its own state.

## 10. Mutation inventory and manifest (SD-F05)

Every place that creates, resizes, moves or removes a settlement or changes a town's lineage, found by source search on `dda1d64` (`.size =`, `.size -=/+=`, `S.splice`, `settlements =`, `S.push`):

| Site | Today | New family |
|---|---|---|
| `sim.js:3452` | OFF_TOWNS size formula | **unchanged** (legacy path) |
| `sim.js:3475` | size → food target | demand only; size derived (§6 settling/leaving) |
| `sim.js:3430–3440` | abandonment splice | 2 (to U) |
| `sim.js:3504–3560` | founding (`S.push`) | 2 (affordability, then site search) |
| `sim.js:2581–2613` | lineage split | 3 (explicit partition) |
| `sim.js:978`, `:4902` | world reset / primordial | `dem` cleared with species |
| `calamity.js:79` | eruption/deluge deaths | 1 (death, cause) |
| `calamity.js:93–96` | flight to own town | 2 |
| `mark.js:88–91` | flight from rising sea | 2 |
| `society.js:726–739` | refugee flight (may cross lineages) | 2 (guests) |
| `society.js:778–786`, `:1467–1473` | sack: thin, migrate, splice | 1 then 2 |
| `society.js:796–814` | held conquest (realm only) | none |

Any further path found during implementation must be added to this table before code, not after. **Manifest:** new `demog.js` (pure functions, the three operation families, invariant checker); seams in `sim.js`, `society.js`, `calamity.js`, `mark.js`; `index.html` and the test loader for the new script (BOOT order before `sim.js` consumers); save **schema and validation** for the optional `dem`/`res`/`guest` fields (the generic serializer carries them; validation decides compatibility). `OFF_TOWNS` bypasses everything, **including activation and default fields**, so reference saves gain no new keys.

## 11. RNG statement (as GPT proposed, adopted)

SETTLE introduces no random draws in demographic initialization, birth/death rounding, population allocation or reconciliation. The only intentionally changed direct RNG-consumption rule is that unaffordable founding attempts do not enter the existing randomized site-selection path. Later trajectory differences must be causally attributable to the authorized demographic state and founding changes. Unaffected and `OFF_TOWNS` controls keep exact state and RNG parity. The unchanged `1738def7c7ddf5d5` is a prediction requiring complete bypass and a qualified run, not an assumption.

## 12. Experiment (staged and preregistered before execution)

| Stage | Content | Arms |
|---|---|---|
| A, conservation | synthetic fixtures for every family and edge case: K = 0/tiny/missing, capped deaths, `fD` reset, extinction, guests, split, abandonment, sack, failed site search, history subyears, sliced resume | none (correctness) |
| B, initialization | N₀ ∈ {1,000, 3,160, 10,000}, plus the diagnostic U = K arm, labelled | 4 |
| C, sensitivity | one factor at a time around the declared defaults: density {low, high}, occ {cover, cover²}, net rate {low, high}, F {25, 50} | 8 |
| D, integrated | five fixtures at 1/5/10/30 years at the declared defaults; base / candidate / reverted control; ST-A01–A26 and seven negative controls | 1 + controls |

**Declared defaults (before any run):** density at its geometric midpoints (forager ≈0.032, farmer ≈1.41 /km²), occ = cover, net rate at range midpoints, δ = 3 %, F = 35, N₀ ≈ 3,160. No default moves after results. If stage D fails, the design returns for review. Results are labelled CORE-MODEL until EXEC-PARITY. Five fixtures diagnose large departures from DM-G01/G02; they don't qualify the population-level bands.

**Additions folded into ST-A01–A26** (not a new hierarchy): one-time activation with no Q/K conversion; K edge cases; carry and capped-death accounting; guest births, deaths, moves and abandonment; split with no `dem` duplication; extinction with no reseeding; actual-donor founding, failed-site non-debit and an affordability RNG control; sliced resume and the deep-time cap; the legacy transition with consent and backup; complete `OFF_TOWNS` bypass.

## 13. Draft 1 findings → where addressed

Q1 → §5 · Q2 → §7 · Q3 → §3, §4 · Q4 → §6 founding · Q5 → §5, §6 · SD-F01 → §2 · SD-F02 → §6 · SD-F03 → §8 · SD-F04 → §9 · SD-F05 → §10 · RNG → §11 · experiment → §12.

## 14. Questions for the auditor

1. Is a fixed founding cohort N₀ (cited, independent of K and Q) acceptable as "independently justified"? It deliberately ignores range size.
2. Is `U_legacy = max(0, N₀ − residents)` acceptable as the separately identified legacy assumption, or should legacy U stay unknown (0, reported) until a dedicated decision?
3. Daughter affordability needs the donor to hold ≥ 2F. Acceptable as the explicit minimum-retained-population rule?
4. Is the one-factor-at-a-time stage C adequate, or do you require specific interactions (for example density × net rate)?
