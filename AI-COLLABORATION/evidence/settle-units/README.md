# SETTLE-UNITS-001 measurement

Source `3e7be7bcdff3549e5aff22a7196e922c2e7121fe`. Density ranges and the sampling method were committed at `146dcee` before loading any fixture. See [preregistration](plan.md) and [fixed inputs](plan.json) for the primary sources. The experiment applies the Earth-equivalent sphere and human analogues specified in DIR-D133 as sensitivity inputs. It changes no model coefficients.

## SU checks

| Check | Verdict | Evidence |
|---|---|---|
| SU-A01 | PASS | Row boundaries and exact spherical strip areas recover the adopted surface area. Polar areas are symmetric and smaller than equatorial areas. |
| SU-A02 | PASS | The 40/12/4 engine abundance weights are reported separately from people/km². The mammalian allometric comparison has no effect on K. Neither fixture ratios nor rendered body size set a coefficient. |
| SU-A03 | PASS | For 1,000 km², the forager scenario gives 10–100 people and early farming gives 1,000–2,000. For a 10-hectare urban footprint, the urban range yields 510–1,820 people. The urban range never enters K. |
| SU-A04 | PASS in accounting control | Moving 12 of 20 individuals to a settlement leaves P at 20 and U at 8. The integer transfer rejects an overdraft. This establishes the intended accounting unit. |
| SU-A05 | PASS in accounting control | With area fixed at 1,000 km², changing subsistence from foraging to farming raises K to 1,000–2,000. P, U and settlement residents are unchanged at adoption, with zero instantaneous births. Growth rates and subsequent dynamics stay outside this measurement. |
| SU-A06 | PASS | Each snapshot separates reconstructed catchment overlap, repeated geometric claims, food-resource overlap and cover-weighted effective area. Targets already present in the model are recorded separately. |
| SU-A07 | PASS | Same frozen inputs and rules for settled, mature, wartorn, realms and ancient. All requested horizons are in the raw records. |
| SU-A08 | PASS for the reconciliation envelope | Reported headcounts, potential built footprints, conditional capacity overages and retained cross-lineage transfer records quantify what a reconciliation must account for. U and present mixed residence cannot be reconstructed from the fixture fields. Originals were verified against their input hashes and no migrated save was made. |

## How to read the projections

Effective area uses existing cover as a sensitivity proxy on habitat-matched positive-food tiles. Gross area counts those tiles once for each lineage that covers them. It makes no assertion of territorial exclusivity or ownership. World totals combine only town catchment claims, where a tile's area and food are each counted once in the union. Repeated claims record all claims after the first. The shared column counts each multiply claimed tile once. Food uses the model's capped dimensionless term. Existing food targets can reflect an earlier state, especially after resumed annual work and town size changes. Catchments here use the snapshot's current size and food, including at year zero. They represent contemporaneous geometry and resource overlap.

Settlement-capable means shelter plus a large brain under the pinned rules. The existing Q index is retained as observed, including lineages outside K/P scope. Land lineages show both land analogue bands. Selection uses current subsistence skills. Marine and herding-only territories are unmapped. Missing U and unspecified mixed-resident identities are left unknown. Assuming town residents are counted once, their integer sum is a floor on P. Any reported excess is the minimum reconciliation burden under the selected sensitivity band, with no forced resettlement or population reduction implied. Retained migration ledger entries count events and people at those events and cannot determine which refugees still live at the destination.

To reproduce, run `node AI-COLLABORATION/evidence/settle-units/measure.cjs <new-output.json>` on this branch. The harness compares the fixed plan with the pre-run commit, checks model and fixture provenance and verifies unchanged before/after measurement fingerprints at every observed snapshot. Windows exact-world status is ENV-MISMATCH. This is a demographic measurement run, with no qualified exact-world assertions attempted.

## Measured results

The 144×72 sphere sums to 510,064,471.91 km². An actual equator-adjacent row tile is 77,252.43 km² and the polar row tile is 1,685.65 km². If read as a census at full cover on a hypothetical equator-centred tile, the engine weights imply about 0.000518, 0.000155 and 0.000052 individuals/km². Those are dimensional diagnostics for existing Q.

| Fixture | Saved residents | +30 yr residents | +30 yr productive catchment union, million km² | +30 yr shared area, million km² | +30 yr shared food units |
|---|---:|---:|---:|---:|---:|
| settled | 148 | 31,668 | 40.962 | 3.588 | 79.141 |
| mature | 3,780 | 38,904 | 47.708 | 3.095 | 76.179 |
| wartorn | 5,656 | 37,438 | 48.965 | 1.874 | 36.639 |
| realms | 7,740 | 56,735 | 78.509 | 7.354 | 153.675 |
| ancient | 5,368 | 38,769 | 45.009 | 3.188 | 72.620 |

Twenty-seven snapshots contain 299 animal-lineage rows. All 38 town-owning lineage observations use the land farmer scenario. The low farmer K estimate is approximately 395 to 455,729 times observed town headcount. Even the low forager counterfactual exceeds the resident floor in every town-owning lineage observation. These comparisons show how much hinges on the occupation proxy. A lineage's full productive cover covers a much larger footprint than the area supporting its current towns, and the experiment yields no calibrated production occupation fraction. The sampled town histories provide no settled forager or settled marine comparison. Their respective independent unit arithmetic and unmapped classification are recorded separately.

The five original saves carry 22,692 town residents in total, all with resolved settlement owners and integer town sizes. Every year-zero town lacks a recorded food target. The saved residents can be carried forward as an observed floor with zero forced population reduction under the selected bands. No retained cross-lineage migration events were found in these sampled ledgers. That result leaves the present biological composition of settlements and U unknown. All 27 before/after observation fingerprints matched.
