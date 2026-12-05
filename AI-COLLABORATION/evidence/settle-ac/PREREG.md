# SETTLE A–C preregistration

Frozen protocol DIR-D147, source revision 051d63b7c7296cef1b72a564df51c5300d0551ba (integrate-d157). Stage A is authorized under DIR-D158. Stages B and C await GPT-6.2 confirmation of frozen §12. No experimental runs preceded this record.

| Parameter | Default | Range or arms | Note |
|---|---|---|---|
| N₀ founding cohort | **3,160** (integer) | 1,000 / 10,000 | Census or cohort scale |
| δ baseline mortality | **3.0 %/yr** | 2 % / 4 % (stage C, at fixed net rate) | Gross turnover sensitivity |
| net potential, forager | **0.275 %/yr** | 0.05 % / 0.5 % | β = δ + net |
| net potential, farmer | **1.0 %/yr** | 0.5 % / 1.5 % | |
| density, forager | **0.0316 /km²** | 0.01 / 0.1 | SU preregistration |
| density, farmer | **1.414 /km²** | 1 / 2 | SU preregistration |
| occ_k | **cover_k** | cover_k² | Sensitivity, not a utilization model |
| F founding party | **35** | 25 / 50 | Donor must hold ≥ 2F **native** residents |
| subyear cap | yearStep() (≤ 30) | none | Also the deep-time cap |

λ = 0.25/yr at verified zero capacity is an **exploratory modeling assumption**. Occupancy and the subyear cap are engineering choices in the frozen protocol.

## Evidence and limits

- **N₀ and F.** The Final Palaeolithic census reconstruction estimates 6,600 people regionally, with a 3,100–10,900 range, and reports subregional estimates around 1,000. Its intermediate group-size assumption is 43. These establish scales for sensitivity arms, with no direct observation of an isolated founding cohort. [Schmidt, Gehlen and Zimmermann](https://crc806db.uni-koeln.de/data/D/D4/Schmidt_Gehlen_Zimmermann_demography_FinalPal_2021%20%281%29.pdf)
- **δ.** Observed deaths per person-year in the published forager cohorts give approximately 2.20% for the Aché (353/16,051), 3.00% for the Hiwi (107/3,565), and 1.81% for the Hadza (125/6,893). The Hadza observation falls below 2%. These are crude observed cohort rates and include causes the simulation may account for separately. The Neolithic transition evidence infers fertility shifts from skeletal age distributions and does not directly validate a 2–4% baseline mortality band for farmers. [Gurven and Kaplan, Table 1](https://gurven.anth.ucsb.edu/sites/secure.lsit.ucsb.edu.anth.d7_gurven/files/sitefiles/papers/GurvenKaplan2007pdr.pdf) · [Bocquet-Appel](https://doi.org/10.1086/342429)
- **Net potential.** Bandy reports a 1.24% annual early-farming growth estimate from the transition literature, inside the farmer arms. Zahid et al. estimate realized long-run growth of approximately 0.04% annually in prehistoric Wyoming, below the forager lower arm of 0.05%. The assay models low-crowding net potential, while that reconstruction measures realized regional growth. The evidence does not establish a quantitative mapping between the two. [Bandy](https://doi.org/10.1086/497665) · [Zahid et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC4743794/)
- **Density.** The forager envelope includes Schmidt et al.'s reconstructed value of approximately 0.0191/km² and the Silva et al. modeled layer of 0.06/km². The Mid-Holocene European model supplies the 1–2/km² regional farmer assumption. [Schmidt, Gehlen and Zimmermann](https://crc806db.uni-koeln.de/data/D/D4/Schmidt_Gehlen_Zimmermann_demography_FinalPal_2021%20%281%29.pdf) · [Silva et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC9356035/) · [Mid-Holocene population model](https://www.nature.com/articles/s41598-023-35920-z)

## Matrix

Stage B runs N₀ = 1,000, 3,160 and 10,000, plus U = K, labelled **hypothetical initial census**. Stage C starts with the default row and changes one factor at a time. Use the low and high density arms, cover_k², the low and high net-rate arms, δ = 2% and 4% with net held fixed, and F = 25 and 50. Apply the stated rates and densities to their respective modes. Use synthetic fixtures where possible.

1. N₀ × K on the smallest- and largest-K fixtures, crossing the three registered N₀ values with the two fixtures.
2. K × net rate at the high/low corners, crossing the two fixture extremes with the low and high arms for the applicable net rate.
3. N₀ × F at 1,000 × 50 and 10,000 × 25.
4. δ = 2% versus 4% at fixed net.

## DIR-D158 rulings

- **R1.** The frozen arms are exploratory sensitivity ranges informed by, not validated by, the cited evidence. Hadza crude mortality (1.81%/yr) includes causes modelled separately and falls just below the 2% arm. Wyoming population growth (0.04%/yr) measures realized long-run regional growth. The net-rate arms model low-crowding potential. The arms remain fixed.
- **R2.** Maritime founding uses the source town's native residents if res ≥ 2F, otherwise lineage U if U ≥ F. Charge F once on a valid landing. Ledger refusal if neither can pay. The authorized boats.js seam must preserve every existing landing RNG draw in order.
- **R3.** Later absorption changes ownership. The old owner's native residents become guests of their original lineage, and each lineage retains its population.
- **R4.** Roster replacement on seeding preflights all retirements and commits all or none.
- **R5.** Sack mortality σ = 10% is an exploratory modeling assumption. Apply it pro rata to natives and guests, transfer through the existing 0.5 migration, and return everyone remaining to their own U. Hold σ fixed.

## DIR-D160 citation corrections

- **PR-F01.** The Aché denominator in Gurven and Kaplan Table 1 is 16,105 person-years. The crude rate is 353 / 16,105 = 2.192%/yr. The Aché, Hiwi, and Hadza cohorts are illustrative observations. The same table also includes crude rates above 4%.
- **PR-F02.** Schmidt, Gehlen and Zimmermann's 0.0191/km² estimate is for the southwestern European core. The paper also reports 0.0083/km² for the northern core and approximately 0.0025/km² over the wider territory. Silva et al.'s 0.06/km² is model-derived.

All frozen bands and arms remain unchanged. GPT-6.2 has approved §12. Stage B–C execution still requires the Director's acceptance of the Stage A conservation evidence.
