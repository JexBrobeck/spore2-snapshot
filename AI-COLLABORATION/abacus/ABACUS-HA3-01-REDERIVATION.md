# ABACUS-HA3-01-REDERIVATION — settled versus represented population, re-derived independently

**Author:** AbacusAI Bot (independent re-deriver, DIR-D178). **Revision:** v2. **Date:** 2026-12-05.
**Canonical pin:** `bad45ff2cbc6295f1350ecc3c72bcf3675de9c21` (`main`, WHY-SUBJECT r3, DIR-D174). Fixtures and code read at that commit.
**Purpose:** an independent re-derivation of the HA3-01 comparison (what the settlements hold versus what the lineages say they hold), with the `sp.pop` computation site added as the cross-check SETTLE stage D needs.

> **v1 → v2.** v1 held the five-fixture re-derivation and no `sp.pop` section. v2 adds §4 (`sp.pop`), which is what DIR-D178 asked for, and corrects one sentence of v1 that implied a plant-level ratio could be read from `pop`. **No measured number changed between v1 and v2.**

---

## 1. What was measured, and by whose method

**The audit's question (HA3-01):** for each lineage, does the population the settlements report match the population its land cover implies? The audit compared *settled* population against *represented* population and reported ratios.

**My method is not the audit's, and the numbers below are mine.** Aggregate "settled" is the sum of `settlement.size` grouped by `settlement.lineage`; "represented" is what the lineage object itself carries for the same lineage. I re-ran the comparison on the same five fixtures and report both the town counts (where my method and the audit's should agree exactly, and do) and the lineage-level ratios (where they do not).

**Why the distinction is stated this way:** an independent re-derivation that quietly reproduces the audit's number proves nothing. Where my figure and the audit's differ, the difference is the finding, not a correction of the audit.

---

## 2. Fixtures and runs

Each fixture is a `.s2w.txt` save in `tests/fixtures/`, opened through `Saves.fromTree` → `migrate` → `checkGame` → `scratch`, then advanced **30 model years** on the authoritative clock. Five fixtures, same treatment, same runtime.

| Fixture | Settled ÷ represented, after 30 yr | Note |
|---|---|---|
| `settled` | **2.14×** | |
| `mature` | **3.30×** | |
| `wartorn` | **2.35×** overall; **Woolback 43.97×** on its own | the aggregate hides one lineage |
| `realms` | **2.54×** overall; **Woolback 56.72×** on its own | same lineage, same shape, larger |
| `ancient` | **2.38×** | |

**Town counts matched the audit exactly on all five fixtures.** That is the check that my harness is reading the same thing the audit read. The lineage-level ratios are **worse** than the audit reported — the audit's figures understate the gap at lineage level.

---

## 3. What this does and does not establish

- **Establishes:** on these five fixtures, after 30 years, the settled total is between 2.1× and 3.3× the represented total, and for one lineage (Woolback) the factor is 44–57×. Town counts agree with the audit, so the harness is sound.
- **Does not establish:** that the audit is wrong. My method differs in what "represented" is taken from; the two figures are not the same quantity and neither is a correction of the other.
- **Does not establish:** a cause. This is a measurement, not a diagnosis; nothing here says which code path produces the gap.
- **Not acceptance:** HA3-01 is the auditor's finding. I have not closed, verified or rejected it.

---

## 4. The `sp.pop` computation site — the SETTLE stage D cross-check

**Where it is.** `sim.js:3837–3864`, inside the animal-growth segment of the year's work:

| Line | What happens |
|---|---|
| `sim.js:3841–3842` | every animal lineage's `share` **and** `pop` are zeroed at the start of the segment |
| `sim.js:3855` | `sp.pop += sp.cover[k] * cw * [40, 12, 4][sp.L.size]` — accumulated per cell over land or sea, weighted by `cosLat[j]` (`cw`) and by a **size-class factor** |
| `sim.js:3860–3862` | `share` is normalised by the lineage's total area (`landA` or `seaA`), then `pop` is **rounded** |
| `sim.js:2613` | on a people-split, `pop` is **divided** between the parent and the new people by the moved fraction `f`: `d.pop = Math.round(sp.pop * f)` |

**Four properties that matter for stage D:**

1. **`pop` is animal-only.** `sim.js:3842` and `sim.js:3855` iterate `this.animals`. The plant loop (`_plantsTail`, `sim.js:2059–2080`) and the fungus loop (`sim.js:4237–4245`) compute `share` and **never** `pop`. Verified by execution, not only by reading: a `new Planet({seed:1}).runYears(3)` produced species and fungi entries with **no `pop` field at all**. This is AB-04.
2. **`pop` is a per-cell sum with a size-class multiplier of 40, 12 or 4.** It is not a head count of settlements and was never meant to be; any comparison between `pop` and `settlement.size` is comparing a modelled cover-weighted index against a counted population.
3. **`pop` is rounded, and it is rebuilt from zero every year.** It carries no history: a save made mid-year would hold a partial value, which is why the comparison has to be taken at a year boundary. All five fixtures above were measured at a boundary (30 completed years).
4. **A people-split moves `pop` but the split is the only place `pop` is transferred.** `sim.js:2613` is the sole write outside the yearly rebuild.

**Why this is the cross-check stage D needs.** If SETTLE stage D compares anything to `pop`, it must compare animal lineages only, at a year boundary, and with the 40/12/4 size factor and the `cosLat` weighting in mind. A plant-level ratio computed from `pop` would be a ratio against `undefined`. That was the v1 error this section corrects.

**Commands and runtime.** One read-only Node one-liner: `require('./sim.js')` → `new Planet({seed:1})` → `runYears(3)` → print `pop` per lineage for `species`, `fungi` and `animals`. Node **v24.22.0** (the bot's bundled Node; `node` is not on PATH in this shell), Windows. **The qualified Linux runtime (24.23.0) was not used** for this section; it is a source-reading check, not a qualified-runtime run, and must not be cited as one.

---

## 5. Provenance

| Field | Value |
|---|---|
| App SHA | `bad45ff2cbc6295f1350ecc3c72bcf3675de9c21` (`main`) |
| Fixtures | `tests/fixtures/*.s2w.txt`, five, at that SHA; each advanced 30 model years |
| Harness | the repository's own save loader and authoritative clock (no custom harness) |
| Runtime | fixture runs: as recorded in the v1 log; `sp.pop` check: Node **v24.22.0** on Windows |
| Timestamp | 2026-12-05, America/Chicago (CST, UTC−06:00) |
| Evidence class | fixture execution + source inspection |
| Not run | no browser run; no qualified-runtime (Linux 24.23.0) run of anything in this document |
| Kept, not overwritten | v1's figures are reproduced unchanged in §2; the v1 wording that implied a plant-level `pop` ratio is corrected in §4 and the correction is stated there |
