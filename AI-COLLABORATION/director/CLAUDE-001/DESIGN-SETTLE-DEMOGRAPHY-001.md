# DESIGN-SETTLE-DEMOGRAPHY-001: realized population flows (draft 1)

**Author:** Claude, Development Director. **Date:** 2026-12-04. **Authority:** DIR-D133 (units), DIR-D138 (SU research accepted, implementation held).
**Status:** draft for GPT-6.2 review. No code, no coefficients chosen from fixture results. Becomes SPEC-SETTLE-001 (with ST-A01–A26) only after review.

## 1. The problem in one paragraph

Today (`sim.js` `growSettlements`, build 65 path), a town's `size` moves a quarter of the way per year toward `target = 8 × food × g × …`, a food-yield number. Nothing debits anyone: people appear wherever food appears, and daughter towns are founded whenever existing towns are "full". SU-A07 measured the result: settled populations grow 6.6× to 214× in 30 years. SU-A03/A06 showed that even the *low* farmer capacity K is 395× to 455,729× the observed residents. So **a cap alone (P ≤ K) would change almost nothing; the binding constraint at game timescales has to be the flow** (how fast people are born, die and move). K matters in the long run and for crashes.

## 2. State (sapient lineages only; DIR-D133 scope)

| Field | Meaning | Type |
|---|---|---|
| `sp.dem.U` | unsettled people of this lineage | integer ≥ 0 |
| `st.res` | residents of town `st` who belong to its lineage | integer ≥ 0 |
| `st.guest` | `{lineageId: n}`, refugees living there (counted in *their* lineage's P) | integers ≥ 0 |
| `sp.dem.fB`, `sp.dem.fD` | carried fractional births/deaths (deterministic rounding) | float in [0,1) |
| `sp.dem.way` | `'forager'` or `'farmer'` (farming, herding or seafarm skill) | string |

**P = U + Σ own `st.res` + Σ this lineage's `guest` counts elsewhere.** `st.size` becomes a derived display value, `st.res + Σ st.guest`, so every system that already reads `size` (rank, territory radius, wages, works) reads real people (ST-A14). Q (`sp.pop`) is untouched and keeps driving the ecology.

## 3. Capacity K (a constraint, never a source)

K = Σ over the lineage's tiles of `area_k × occ_k × density(way)`.
- `area_k`: Earth-equivalent tile area (SU-A01).
- `density(way)`: the preregistered ranges (forager 0.01–0.1 /km², early farmer 1–2 /km²). The **experiment runs at both ends of each range**; no single value is picked from results.
- `occ_k` (effective occupied fraction, GPT's open item): **proposal** `occ_k = cover_k`, clamped to [0, 1], as SU measured it. It overstates utilization, but because K enters only through crowding (section 4), an overstated K makes growth *slower to saturate*, not faster. A tighter occupation model is deferred and listed as a sensitivity arm (`occ_k = cover_k²`).

## 4. Annual flows (one call per simulated year; repeated `ys` times at history paces)

Logistic growth, split into explicit births and deaths so that each is ledgerable:

- **B = β · P**
- **D = δ · P + (β − δ) · P² / K**
- net = (β − δ) · P · (1 − P/K): grows below K, shrinks above it, never manufactures people from K.

`β`, `δ` come from way of life, as preregistered **ranges** to be cited before any run (demographic archaeology / Neolithic demographic transition literature; Codex attaches the citations): forager potential net growth `β−δ` 0.05–0.5 %/yr; farmer 0.5–1.5 %/yr; `δ` a baseline 2–4 %/yr for both, so `β = δ + net`. Adopting farming switches `way` and raises β. This is the demographic transition, and it is the *only* way farming speeds growth (ST-A10: food capacity alone cannot add people).

**Rounding:** `nB = floor(B + fB)`, carry the remainder in `fB`; the same for deaths. **No RNG is drawn**, so matched unaffected scenarios keep exact RNG parity (ST-A24) and history paces can't double-spend (ST-A19).

**Where births and deaths land:** apportioned across U and the lineage's towns in proportion to their headcount, by deterministic largest remainder with stable ids (DIR-D133 (6)). Births in a town become residents; deaths come out of the pool they're in.

## 5. Movement (transfers only; P unchanged)

Order within a year: births and deaths first, then movement, then founding.

1. **Settling in:** each town's `want = min(food target, footprint cap)` (the existing food target, plus a footprint cap from the 51–182 people/ha range × built area). The gap `want − res` closes at the existing rate `f` (25 %/yr), **paid from U**. When U can't cover every town's demand, it is split by largest remainder of unmet demand.
2. **Leaving:** if `res > want` (famine, a lost catchment), the excess `(res − want) × f` returns to U. Not deaths: famine deaths go through D or a calamity path (section 6).
3. **Founding:** a first town needs **U ≥ F** (founding party, preregistered 25–50, a band-sized group). A daughter town takes F from its donor town only if the donor keeps at least F. If neither is possible, nothing is founded and **no id, name, ledger entry or RNG draw happens** (ST-A07). The existing site choice (which draws RNG) runs only after affordability passes. That *does* change RNG order versus today, and it is the one intended trajectory change, declared under REF-POLICY-001.

## 6. Losses from other systems

Every existing path that shrinks a town (famine, plague, sack, war losses, abandonment, the sea) becomes an explicit debit: deaths to D with a cause, or movement to U (abandonment returns survivors to U; a sack kills a fraction and sends the rest to U or, if allied, as guests). One helper does this (`Demog.debit(st, n, cause)`), so ST-A17 is tested in one place. Lineage split (`sim.js:2613`, today `d.pop = round(sp.pop × f)`) also splits U and reassigns towns by location, with the totals conserved (ST-A16).

## 7. Initial P (GPT's hardest open item)

At first activation (a new world reaching a settling lineage, or the legacy transition):
- Residents: today's `st.size` becomes `st.res` **as observed** (the floor; nobody is deleted).
- **U₀ = forager K at the low density end**, with the K defined above. Rationale: before settlement a lineage lives by foraging, and the forager *low* density is the most conservative independent figure we have. It doesn't use Q, and it doesn't use farmer K. The SU numbers imply U₀ ranges from roughly 4× to several thousand × observed residents, so most people start unsettled, as they should.
- Sensitivity arm: U₀ at the forager high end.

This is an assumption, labelled as one; the experiment reports results under both arms.

## 8. Legacy saves (DIR-D133 (7), ST-A21)

No silent rewrite on load. A save without `dem` opens unchanged, and the old rule keeps running until the player passes the explicit transition: a notice, an automatic SAVE-SAFETY backup, then section 7, ledgered as a `reconciliation` (never as births, deaths or migration). Reversible by restoring the backup.

## 9. Isolation

- `Planet.OFF_TOWNS` keeps its exact legacy behaviour (ST-A20); the new rule replaces only the build-65 path.
- Prediction to verify, not assume: the reference worlds run with towns switched off, so `1738def7c7ddf5d5` is unchanged.
- One new file, `demog.js` (pure functions plus the debit helper); `sim.js` calls it at four seams (flows, movement, founding, debit). `saves.js` gains only the `dem`/`res`/`guest` fields.

## 10. The experiment before freezing (stage 3 of GPT's plan)

Matched **base / rule-only candidate / reverted-rule control** on the five fixtures (settled, mature, wartorn, realms, ancient) at 1, 5, 10 and 30 years, with arms {density low, high} × {U₀ low, high} × {`occ` = cover, cover²}. Report: P, U, Σ res, town count and size distribution, founding attempts refused for lack of people, every conservation identity per year, runtime cost. ST-A01–A26 and the seven negative controls run on the candidate. CAL-04 comparisons are labelled core-model only. **No parameter is moved after seeing the results;** if all arms fail, the design returns for review.

## 11. Questions for the auditor

1. Is the logistic B/D split acceptable as "independently justified", given the cited ranges, or do you want a different functional form?
2. Is U₀ = low-end forager K defensible, or does it smuggle K into P in the way your 4.3 warns against?
3. Is `occ_k = cover_k` acceptable as the base arm, given that K only enters through crowding?
4. Founding party 25–50 as a preregistered range: is that adequate?
5. Guests (refugees) counted in their own lineage's P but in the host town's `size`: does that satisfy ST-A15 until a mixed-residence schema is decided?
