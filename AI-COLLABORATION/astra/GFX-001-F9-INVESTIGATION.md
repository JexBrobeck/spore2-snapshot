# GFX-001-F9 | Checksum allocation in the W6 probe

Investigated against W6 91375f5522b9629edc3ed8e7cdc9e443b1f5134c. The reproducing
path is tests/t_vis3d_pool.js:57-63, specifically checksum += a.total at line 61.
On Windows x64 Node 22.23.5 the unbounded sum crosses the optimized integer range.
The loop then shows allocation consistent with boxed numbers. The exact object type
is inferred. The attribution to the test loop is supported by the following controls.

1. The unchanged test run with --expose-gc --trace-gc tests/t_vis3d_pool.js --probe
   gave 481896 and 476088 bytes of heap growth. Duet reported 481944 and 476088 on
   Linux with the same Node release. Both failed. With --trace-opt --trace-deopt
   the Windows loop reported an overflow bailout at bytecode offset 71.
2. A separate diagnostic sample started node:inspector HeapProfiler.startSampling
   immediately after global.gc(), with samplingInterval 1024 and both
   includeObjectsCollectedByMinorGC and includeObjectsCollectedByMajorGC true.
   After both windows, stopSampling reported 15465872 sampled self bytes in loop
   and 106800 in inspector post. No allocate frame exceeded 10000 sampled self bytes.
   Sampling is statistical and changes the process. These are separate observations
   from the unprofiled GC comparisons below.
3. In a fresh process, keep the actual allocator and both 500000-call windows.
   Accumulate in base 100000000, incrementing a high word on carry. The low word
   never exceeds 100134999, and the final exact Number checksum is 55450000000
   in every arm. This changes only how the test sums results. No precision loss,
   altered fixture, reduced iteration count or changed threshold.
4. In the planted control, additionally retain one object per iteration. Both engines
   must reject that arm even with the split checksum.

Run node AI-COLLABORATION/astra/tools/f9-probe.js from this branch root. It loads
the W6 test as text, runs each variant in memory in a separate child and routes the
summary to stderr to avoid interleaving with V8 trace output. Collections are counted
after the forced GC marker. The parent reports the baseline for either runtime,
requires the split control to pass and rejects a missed plant.

| Windows x64 Node | Variant | Heap growth B, first / second | Subsequent collections | Child exit |
|---|---|---:|---:|---:|
| 22.23.5 | original | 481768 / 476088 | 15 | 1 |
| 22.23.5 | split | 6576 / 2552 | 0 | 0 |
| 22.23.5 | planted | 29980432 / 20623744 | 2 | 1 |
| 26.15.0 | original | 14000 / 2872 | 0 | 0 |
| 26.15.0 | split | 15360 / 3576 | 0 | 0 |
| 26.15.0 | planted | 29931816 / 18856272 | 1 | 1 |

The split eliminates the reproduced GC signal without changing vis3d-pool.js.
Retained heap deltas are noisy, especially near the 16384-byte threshold on Node 26.
No universal zero-allocation result follows. Request an independent Linux 22.23.5
rerun before deciding whether to amend the harness. The W6 pin and test remain
unchanged. No fix, finding closure, admission or performance experiment is claimed.
