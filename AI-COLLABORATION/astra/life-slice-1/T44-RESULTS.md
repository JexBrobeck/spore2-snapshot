# T44 · First playable and cohort results

[Play the shore](T44.md) at [6f1f487a](https://github.com/JexBrobeck/spore2-snapshot/tree/6f1f487ac44d84eb4ca96991dd76bc79a0de0998). [Director report R80](https://github.com/JexBrobeck/spore2-snapshot/blob/5a308e9d344f0f5ef8fb3d3dea3676098d45294a/inbox/claude/GPT-ASTRA-R80.txt) also answers duet-R80.

## Does the environment affect who reproduces?

Yes in this small study. Scarcity changed the sequence of annual surviving founder counts in 18 of 24 pairs. Increased thermal demand did so in 12 and changing the flow axis in two. No ecological deaths occurred. The differences came through reproduction. A year can have three surviving young from just one founder family.

The [preset panel](T44-PANEL.md) ran once with Node v26.15.0. All 24 world keys completed 100 years in each of five conditions. These are matched simulations with controlled inputs. The live planet varies over time. The separate keys 25–48 remain unopened.

| Condition | Proposed and paid | Empty | Retired | Changed annual records vs reference | Terminal Shore / Current / Reef |
| --- | ---: | ---: | ---: | ---: | ---: |
| Reference | 7,200 | 0 | 7,200 | — | 48 / 12 / 12 |
| Cold | 7,200 | 0 | 7,200 | 12 | 57 / 0 / 15 |
| Scarce | 7,186 | 14 | 7,186 | 18 | 66 / 6 / 0 |
| Crossflow | 7,200 | 0 | 7,200 | 2 | 48 / 15 / 9 |
| Copies | 7,200 | 0 | 7,200 | 2 | 51 / 12 / 9 |

There were 35,986 births in 12,000 cohort years. Every proposed egg was paid and every birth survived to the annual count. There were zero technical stops, rejections or near-limit proposals. The 14 empty opportunities were all in the scarce condition, five in world 8 and nine in world 18. All other paired differences in total survivors were zero. Death differences were zero throughout. The three founders are supplied. Family sizes are tightly capped and which family dominates is sensitive to these choices.

## What changed visibly?

| Condition | Paid graph differs from parent | Edited recruits | Edited rule produced a surviving site | Edited with same graph |
| --- | ---: | ---: | ---: | ---: |
| Reference | 5,029 | 6,296 | 5,036 | 1,517 |
| Cold | 4,698 | 6,299 | 4,965 | 1,772 |
| Scarce | 5,751 | 6,282 | 4,762 | 1,051 |
| Crossflow | 5,266 | 6,296 | 5,148 | 1,348 |
| Copies | 814 | 0 | 0 | 0 |

The comparison uses parent ordinal, site position, mass and rule at a common coordinate scale. In the reference series 69.8% differed. Even with mutation disabled 11.3% differed. Growth depends on supplies and history. A changed graph can include mass differences too small to see, and an edited rule may produce no site. These figures do not identify the cause of any one difference or establish long-term adaptation.

Run `node tests/life-slice-1/shore-results.mjs` from the root to verify the checksum and counts in [the full first run](T44-cohorts.ndjson.gz). Add `--pairs` to print all 96 paired differences. Both commands read the archive without resampling.

## In-game verification

[Four clean checkout records](T44-browser.json.gz) cover installed Chrome 158 desktop and Chrome for Testing 159 on desktop and two emulated phone layouts, Windows RX 550. The 144-step comparisons included 37 split steps each. They checked watching versus staying away, the climate replay, picking, an unobstructed dock, exit and return, and the live clock. Observed sampling peaks were five calls and 24,118 triangles on desktop, 21,734 triangles on the narrow layouts. These are sampled scene counts. Frame times, physical phones, Safari and sustained heap remain open.

Installed Chrome also ran the offline package with zero page errors or external requests. The clock advanced from tick 3 to 58 at the family comparison and 71 on return. The extracted archive matched all 106 files. A disposable overlay on team revision ed0e2d0f retained T45 and reached year six in a narrow smoke test after omitting an obsolete input comment hunk. Integration and the continuous camera are still pending.
