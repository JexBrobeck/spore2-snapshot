# GFX-001-F9 | Windows x64 diagnostics

Original W6 at 91375f5522b9629edc3ed8e7cdc9e443b1f5134c, Node 22.23.5
--expose-gc --trace-gc tests/t_vis3d_pool.js --probe, exit 1. The original log
retains the interleaved streams, with checkout path redacted and line ends normalized.
Duet's independent Linux result is in relay/queue inbox/gpt/duet-R23.txt.
For this branch run node tests/t_vis3d_pool.js. Corrected test outputs are from Node
22.23.5 and 26.15.0, exit 0 on each, including rejection of one retained object per call.
Unchanged 16 KiB threshold per window and exact sum. Zero observed collections is
bounded evidence. The prototype itself is unchanged and remains unwired.
