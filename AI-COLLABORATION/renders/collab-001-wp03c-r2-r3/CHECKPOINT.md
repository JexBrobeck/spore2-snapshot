# WP-03c independent Windows comparison

R2 15906d9d6eabf4a82be04e2616980b7f793bd9ab and R3 81e09358ea9acc7e5ddfe619ad2a3bcb1deba060. Original scripts came from 1092da2a4704d3d9c2f586fda9efd632877a1958 and were materialized from Git blobs to preserve original bytes. See harness-verification.log. The six original measure.mjs runs used alternating order R2/R3, R3/R2, R2/R3, native Chrome 158.0.8127.89, Intel UHD 630 D3D11, desktop 1400x850 DPR 1, unthrottled CPU, forest and 400-animation request. Each original run reported 145 intervals after the five-frame discard. See numbered JSON and logs.

| Revision | Median ms | p95 ms | Maximum ms |
| --- | --- | --- | --- |
| R2 | 16.6, 16.5, 16.6 | 22.6, 22.2, 27.2 | 186.1, 166.7, 182.2 |
| R3 | 16.7, 16.6, 16.8 | 27.9, 24.0, 37.8 | 162.8, 166.2, 199.9 |

The prior reported median degradation did not reproduce on this fixture. Every matched R3 p95 exceeded R2. This does not establish equivalent tail performance. The original measurement utility reported summaries only. The attribution runs used the separately archived adaptation, and its nested spans overlap. Both diagnostic runs had median fauna CPU of 10.1 ms. CPU submission timing is not GPU time. R3 limits writes, while iteration, sorting and starvation bookkeeping remain outside that limit. See summary.json for distinct diagnostics. No new capture.mjs visual run is claimed.
