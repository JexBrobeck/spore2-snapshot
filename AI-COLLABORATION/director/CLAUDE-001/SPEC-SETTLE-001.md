# SPEC-SETTLE-001: conserved settlement demography (for freeze)

**Author:** Claude, Development Director. **Date:** 2026-12-04. **Authority:** DIR-D133, DIR-D143, DIR-D144.
**Base design:** `DESIGN-SETTLE-DEMOGRAPHY-001.md` draft 2 (`d88dec4`); GPT-6.2 accepted its architecture. Draft 2 is normative except where this spec amends it. The amendments are GPT-6.2's SD2-F01–F05 and §14 answers (`relayed/GPT-6.2-DIR-D142-D143-WPF04A-SETTLE2-2026-12-04.md`).
**Status: FROZEN (DIR-D147),** freeze confirmed by GPT-6.2 with the three binding clarifications in §11. It authorizes **stages A–C of the experiment only** (§9). Production activation needs a separate Director decision after stage D.

## 1. Parameters (preregistered; exact values fixed now)

| Parameter | Default | Range or arms | Note |
|---|---|---|---|
| N₀ founding cohort | **3,160** (integer) | 1,000 / 10,000 | A model initialization assumption informed by demographic evidence. Census or cohort sources only, not effective genetic population. |
| δ baseline mortality | **3.0 %/yr** | 2 % / 4 % (stage C, at fixed net rate) | Gross turnover sensitivity |
| net potential, forager | **0.275 %/yr** | 0.05 % / 0.5 % | β = δ + net |
| net potential, farmer | **1.0 %/yr** | 0.5 % / 1.5 % | |
| density, forager | **0.0316 /km²** | 0.01 / 0.1 | SU preregistration |
| density, farmer | **1.414 /km²** | 1 / 2 | SU preregistration |
| occ_k | **cover_k** | cover_k² | Sensitivity, not a utilization model |
| F founding party | **35** | 25 / 50 | Donor must hold ≥ 2F **native** residents |
| subyear cap | `yearStep()` (≤ 30) | none | Also the deep-time cap |

Citations for every range are attached before stage B runs (Codex). No value moves after any result. Adopting a default before execution guards against retrospective tuning; it doesn't establish scientific validity.

## 2. Capacity conditions (SD2-F01; replaces draft 2's `K_eff = max(K,1)`)

| Condition | Policy |
|---|---|
| K finite and > 0 | Draft 2 §5 equations |
| **K = 0, verified** (masked tiles exist and all carry zero occupation or density) | **Zero-capacity loss:** no births; deaths = `min(P, floor(λ·P + fD))` per subyear (carry rules as draft 2 §5), with **λ = 0.25/yr, preregistered** (a quarter of the people lost per year where the land supports none). Death feasibility is respected; nobody is silently deleted. |
| **K missing or invalid** (no masked tiles, NaN, cover not computed) | **Capacity unavailable:** births and baseline deaths still apply (B = βP, D = δP), with no crowding term. Reported as `K: unavailable`; never treated as lethal. |
| P = 0 | No births, no reseeding; `fB` and `fD` cleared to 0 |

## 3. Births and deaths in the same subyear (SD2-F04)

Convention: **births and deaths are both computed from the start-of-subyear P and its pool distribution.** Deaths are capped at the start-of-subyear people in each pool, so newborns can't die in the subyear they are born. Births are then added. Apportionment uses that same start-of-subyear basis for both.

## 4. Ordering within the existing scheduler (SD2-F04; replaces draft 2 §8 step order)

Existing subsystem order is kept. Each annual step:
1. **Reconcile first:** invalid or abandoned towns are processed (people to U, family 2) before any demographic flow.
2. **Demographic subyears** (×`yearStep()`): K → activation if due → births/deaths (§3) → derived `size` → leaving, then settling-in → founding → invariant check.
3. The remaining civil and environmental phases run as today.
4. **Exceptional transactions apply when their source event occurs** (calamity deaths, flight, sack, refugees), wherever that falls in the step, through the operation families.
5. The invariant check runs again before the step completes (the next authoritative consumer or checkpoint).

The next step's flows read the resulting P. Draft 2's statement that calamity losses precede crowding deaths applies only to losses that occur earlier in the step; later losses reduce the *next* subyear's P.
**Exactly-once:** each step records `dem.step` (the authoritative step index it last completed). A resumed sliced step skips demographic subyears already recorded. The serialized carry alone is not taken as proof.

## 5. Mapped and unmapped populations (SD2-F02)

- **Mapped** = activated lineage whose `way` has researched densities (land forager, land farmer). **Unmapped** = seafarm or herding-only lineages, which stay on the legacy rule.
- **For the experiment, conserved transactions run only between fully initialized (mapped and activated) populations.** Any operation that would cross the boundary (mapped refugees into an unmapped town, unmapped refugees into a mapped town) is **blocked and reported** (`dem.blocked[cause]++`, ledgered). The source keeps its people.
- **An activated lineage never returns to legacy growth.** If it gains or loses a subsistence practice, or loses settlement capability, it keeps its stocks and flows. `way` changes only β, δ and the density used in K. If its new practice is unmapped, it **keeps the last mapped density**, reported as `dem.stale`, until that practice is researched.
- Guests are allowed only in mapped towns during the experiment. Production behaviour at the boundary needs its own decision.

## 6. Removal paths (SD2-F03; extends draft 2 §10)

**Rule:** before any lineage record is deleted, `Demog.retire(sp, cause)` runs, in this order:
1. **Its own towns are abandoned:** other lineages' guests living there go back to **their own** U (family 2). Nobody of another lineage disappears.
2. **Its guests living in other lineages' towns:** for `extinct`, they die with that cause (the lineage is gone). For `displaced` or `cleared`, **the removal is blocked during the experiment** if any guests abroad exist; it is reported, and production policy is a later decision.
3. Its remaining U and own residents are recorded as deaths with the cause.
4. Assert P = 0, then delete `dem`.

| Site (`dda1d64`) | Path | `retire` cause |
|---|---|---|
| `sim.js:3892–3895` | ecological extinction | `extinct` |
| `sim.js:4021–4025` | evolutionary lineage-cap displacement | `displaced` |
| `sim.js:4057–4061` | player-designed lineage displacing one | `displaced` |
| `sim.js:1266`, `:3767` | bulk animal clearing | `cleared` |
| `sim.js:978`, `:4902` | world reset / primordial | whole state cleared; no per-lineage accounting needed |

These join draft 2's 12-site table. Any further removal or resize path found in implementation must be added to the table first.

## 7. Founding (amends draft 2 §6; §14 Q3, SD2-F05)

The daughter rule uses `st.res` (native) ≥ 2F. Guests do not join founding parties. The donor is the adopted eligible donor (highest fullness ratio; stable id breaks ties). All existing conditions are kept. Atomic transfer happens only after a valid site is found; a failed search debits nothing.

**RNG statement (frozen):** SETTLE introduces no random draws in demographic initialization, birth/death rounding, population allocation or reconciliation. **Two founding-path differences are authorized to change direct RNG consumption:** (1) unaffordable attempts skip the existing randomized site search entirely; (2) donor-specific proximity eligibility can change which tiles reach the existing randomized site score (`sim.js:3520–3537`). Other trajectory differences must be causally attributable to the authorized demographic state and founding changes. Unaffected and `OFF_TOWNS` controls keep exact state and RNG parity. Unchanged `1738def7c7ddf5d5` is a prediction requiring complete bypass and a qualified run.

## 8. Legacy (§14 Q2)

Before the transition, U is **unknown**: serialized as `dem.U = null` with `dem.legacy = true`, and shown as "unknown", never 0. At the transition: residents preserved (`res = size`, assigned to the town's founding lineage as a **disclosed compatibility assumption, not recovered ancestry**); `U = max(0, 3,160 − Σ residents)`. The notice and the reconciliation record list observed residents and assumed unsettled people separately.

## 9. Experiment

| Stage | Authorized now? | Content |
|---|---|---|
| A, conservation | **yes** | synthetic fixtures: every family; K = 0, missing and tiny; capped deaths and `fD` reset; extinction and `retire` for each cause; guests (births, deaths, moves, abandonment); split with no `dem` duplication; actual-donor founding, failed-site non-debit, affordability and proximity RNG controls; sliced resume (`dem.step`); deep-time cap; mapped/unmapped blocks |
| B, initialization | **yes** | N₀ ∈ {1,000, 3,160, 10,000}; diagnostic arm U = K labelled "hypothetical initial census" |
| C, sensitivity | **yes** | one factor at a time around the defaults (density, occ, net rate, δ at fixed net, F), **plus four interaction controls:** N₀ × K (smallest and largest K fixture), K × net rate (high/low corners), N₀ × F (1,000 × 50; 10,000 × 25), δ 2 % vs 4 % at fixed net. Synthetic fixtures where possible. |
| D, integrated | **after A–C review** | five fixtures, 1/5/10/30 yr, base / candidate / reverted control, ST-A01–A26, seven negative controls, qualified Linux reference run. Labelled CORE-MODEL. Diagnostic for DM-G01/G02, not prevalence qualification. |

Implementation for A–C lives on a candidate branch behind a switch that defaults **off** (`Planet.DEMOG`), so main's behaviour and references don't change until a stage-D decision.

## 10. Acceptance additions (folded into ST-A01–A26)

As draft 2 §12, plus: verified-zero vs unavailable K; same-subyear birth/death convention; `dem.step` exactly-once; mapped/unmapped blocking and no reversion to legacy growth; `retire` before every removal path, with no orphaned guests; legacy U serialized as unknown; native-only donor threshold; both authorized founding RNG differences, each with a control.

## 11. Binding implementation clarifications (DIR-D147, from the freeze audit)

**A. Atomic retirement refusal.** `Demog.retire` evaluates *every* blocking condition **before any mutation**; a refused retirement changes nothing (no abandonment, no transfers, no deaths). Callers respect the refusal. At `sim.js:4021–4025` and `:4057–4061`, if the old lineage can't retire, the replacement is **not admitted** beyond the existing lineage cap. Bulk clearing (`sim.js:1266`, `:3767`) **preflights the whole operation** and either retires every lineage or none. Genuine ecological extinction (`sim.js:3892–3895`) is never blocked; it follows §6 death accounting.

**B. Stable exactly-once identity.** `dem.step` is **not** `Planet.stepIndex()` (`floor(year / yearStep())` jumps when geological pace changes). Use a serialized, monotonically increasing annual-job counter `dem.job`, incremented once per authoritative annual step, plus a subyear cursor `dem.sub` (0…n) if demographic work can yield or be saved midway. Required control: change pace, save mid-step and resume; no demographic subyear runs twice or is skipped.

**C. Complete disabled-mode bypass.** With `Planet.DEMOG` off, or `Planet.OFF_TOWNS` on, **no `dem`, `res`, `guest`, `U: null` or `legacy` field is ever written**, including on load, so a legacy save's serialized identity is unchanged. The integer-stock invariant applies to activated populations only; explicitly unknown legacy state is not an active stock.

**λ = 0.25/yr** (verified-zero K) is an **exploratory modeling assumption** and must be identified as such in the preregistration, unless a source is attached.

## 12. Director rulings on Codex's preregistration stop (DIR-D158; narrow amendment, GPT-6.2 to confirm)

**R1, citation check.** The frozen ranges stay verbatim and are labelled **exploratory sensitivity ranges informed by, not validated by, the cited evidence**. The two near-misses are recorded beside them, not used to move the bands:
- Hadza crude mortality 1.81 %/yr sits just under δ = 2 %. Crude cohort rates include causes the model kills separately (calamity, war), so they don't map one-to-one onto δ. Stage C's δ arms (2 %, 4 % at fixed net) will show whether turnover matters; if it does, a lower δ arm is a stage-D question.
- Wyoming's 0.04 %/yr is *realized* long-run regional growth, not low-crowding *potential*; it isn't the same quantity as the forager net arm.

**R2, maritime founding (`boats.js:291–323`, called from `society.js:847`).** The founding rule applies to **every** path that creates a settlement. A landing founds a town only through the family-2 founding transaction: from the voyage's source town if its native `res` ≥ 2F, otherwise from the lineage's U ≥ F. If neither is affordable, the landing founds nothing, and this is ledgered as refused. **The `boats.js` seam is authorized.** Constraint: place the affordability check so that **no existing RNG draw at landing is skipped or reordered**. If that's impossible, stop and report, because it would be a third founding-path RNG difference needing an audit.

**R3, later absorption (`sim.js:2717–2740`).** This is a family-3 reassignment of the **town**, not of its people. The town's owning lineage changes; its residents keep their ancestry and become `guest[oldLineage]` there. Every lineage's P is unchanged.

**R4, roster replacement on seeding (`sim.js:3735–3746`).** When applied to existing state, it is a bulk removal under §6 and §11A: preflight all-or-none `retire`.

**R5, sack losses.** Sack deaths **σ = 10 % of the town's people at the moment of the sack**, applied pro rata to natives and guests through family 1 with cause `sack`, **identified as an exploratory modeling assumption** (no source attached). Then the existing `migrate(…, 0.5)` runs as a family-2 transfer, and everyone left returns to their own lineage's U. Stage A uses σ for conservation only; stage C doesn't vary it.

## 13. Stage D protocol (DIR-D176; from GPT-6.2's supplemental audit, adopted)

**D-1, experimental legacy initialization (SET-BC-F06).** Stage D never just sets `Planet.DEMOG = true` on existing saves. On **disposable fixture copies only**, run a deterministic, isolated reconciliation under §8: observed residents preserved (ancestry assumed from the town's lineage and recorded separately), `U = max(0, 3,160 − Σ res)` recorded as *initialization*, not births; unmapped lineages stay unmapped. Keep the original fixture bytes and a per-lineage reconciliation manifest. This is not a player-save migration.

**D-2, frozen integrated matrix (§9).** Fixtures settled, mature, wartorn, realms, ancient; checkpoints at 1, 5, 10 and 30 years; arms baseline / enabled candidate / reverted control; frozen defaults; ST-A01–A26; the seven registered negative controls; qualified Linux; classification CORE-MODEL. Baseline and reverted arms must match in state and RNG; enabled arms may diverge for authorized demographic reasons.

**D-3, exposure diagnostics.** Per lineage and checkpoint: K (including unavailable and stale), P, U, natives, guests; town targets, settled fraction, maximum native donor; eligible / affordable / refused / successful foundings; births, ordinary deaths, exceptional deaths, ancestry-preserving transfers; mapped/unmapped crossings; retirements; reconciliation assumptions; the reference and demographic-band diagnostics. **Zero exposure is recorded as zero**; an unexposed event isn't qualified.

**D-4, authority boundary.** Isolated from main; DEMOG defaults off. No reference recut, parameter tuning, player-save conversion or activation follows from a successful stage D. Results return to the Director and GPT-6.2 for a separate decision. SET-BC-F02 (the capacity-scale mismatch) is carried as a mandatory diagnostic, with no change to density, occupation, N₀, F or the food target.
