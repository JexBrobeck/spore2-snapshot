A = R2 @ 15906d9d (channel:chrome, ANGLE (Intel, Intel(R) UHD Graphics 630 (0x00003E92) Direct3D11 vs_5_0 ps_5_0, D3D11))  
B = R3 @ ff3a9116 (channel:chrome, ANGLE (Intel, Intel(R) UHD Graphics 630 (0x00003E92) Direct3D11 vs_5_0 ps_5_0, D3D11))  
config: 1400x850 dsf 1, ?bench&fauna=1, cpuThrottle 0, hardware true/true

| scene | R2 median | R3 median | R2 p95 | R3 p95 | Δ median | R2 trisMax | R3 trisMax |
|---|---|---|---|---|---|---|---|
| forest | 16.70 ms | 16.70 ms | 27.30 | 29.30 | -0.00 ms | 490057 | 488419 |
| grass | 16.60 ms | 16.70 ms | 28.10 | 26.60 | +0.10 ms | 488196 | 488196 |
| fungus | 16.70 ms | 16.70 ms | 29.00 | 29.30 | +0.00 ms | 566529 | 566529 |
| mixed | 16.70 ms | 16.70 ms | 25.70 | 28.10 | +0.00 ms | 586878 | 586878 |

