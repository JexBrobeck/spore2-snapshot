# T112 · Region exceeds the phone geometry budget

Chrome for Testing on Windows, RX 550 over ANGLE D3D11. Emulated touch viewport 400 × 850, DPR 2, automatic high tier. These are desktop GPU results. The same paused mature save contains nursery families at 6070 and a mooring at 3896, so the coast is a second pass. No artificial population or weather. Base 1f778d5f, before the other changes in this batch.

Run `node tests/life-slice-1/phone-pass.cjs` and repeat with `coast`. Each row samples 180 animation frame intervals after a 1.5 s settling period. Calls and triangles are Three renderer counters on the last frame, including the globe behind the region. Both runs preserved world, RNG, step and clock. A passing sample means the capture worked. The budget verdict is below.

| View | p50 ms | p95 ms | p99 ms | Calls | Triangles | Limit | Excess |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Globe, both | 16.7 | 16.8 | 16.8 | 5 | 78,016 | 80,000 | 0 |
| Region 6070 at h 0.27 | 16.7 | 16.8 | 16.8 | 18 | 96,646 | 90,000 | 6,646 |
| Ground 6070 | 16.7 | 16.8 | 17.0 | 21 | 46,624 | 90,000 | 0 |
| Region 3896 at h 0.27 | 16.7 | 16.8 | 16.8 | 18 | 99,740 | 90,000 | 9,740 |
| Ground 3896 | 16.7 | 16.8 | 16.9 | 23 | 31,117 | 90,000 | 0 |

Both windows showed haze, rain, rivers and 11 detailed homes. The nursery had three residents and no boat. The coast had one boat and no nursery residents. All rows met 35 ms p95 and 50 ms p99. DIR-D431 bounds ground by the smaller of 90,000 phone and 138,000 high tier, with 48 calls. Low would have an 88,000 ceiling. Globe and region met their 8 and 75 call limits.

## Proposed drop order

1. Shadows are already off on narrow layouts. Keep them off.
2. Reduce fine detail before losing populations. Region here has no body fibre draw to cut. Test the existing medium globe mesh behind the phone region. At 192 × 96 instead of 256 × 128 it would save 28,544 triangles, enough at both locations even with the 288-triangle T111 sheet. Check the seam and picking before adopting it.
3. Apply the 360,000 phone pixel cap. The observed 651 × 1383 buffer used 900,333 pixels at every level. This helps fill cost but cannot reduce triangle submissions.
4. If still over, thin far vegetation first, then distant instances while preserving the nearest mark per lineage. Recheck the combined build. No runtime settings changed in T112.
