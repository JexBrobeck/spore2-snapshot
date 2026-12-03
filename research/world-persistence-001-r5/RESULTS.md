# R5 author experiment results

Environment: Linux x64, Node v22.16.0, Intel Xeon Platinum 8573C as reported by Node. No browser, GPU, local Windows host or game frame harness. These are single-threaded offline measurements. Original raw results in `evidence/experiment.json`; stderr lists all twelve completed processes. Each process performs four committed epochs and a snapshot/restore fingerprint check; each group verifies stock conservation and job/meal caps.

| Population | Slots/pump | Median full epoch ms | Slice p95 ms | Worst slice ms | Slices >4 ms / total |
|---:|---:|---:|---:|---:|---:|
| 1,000 | 1,000 | 0.562 | 1.502 | 1.502 | 0/8 |
| 1,000 | 10,000 | 0.705 | 1.408 | 1.408 | 0/8 |
| 100,000 | 1,000 | 11.333 | 0.437 | 9.624 | 2/800 |
| 100,000 | 10,000 | 7.091 | 4.540 | 9.758 | 7/80 |
| 1,000,000 | 1,000 | 53.439 | 0.119 | 2.965 | 0/8,000 |
| 1,000,000 | 10,000 | 49.038 | 0.836 | 7.533 | 5/800 |

Medians of four epochs per process and two processes per configuration; slice quantiles pooled across those eight epochs. Full epoch timing includes the synchronous pump loop but excludes begin/init/snapshot/restore. It is not wall latency when yielding between frames. No recorded slice exceeded 16.67 ms (`over16ms` in JSON is a legacy shorthand for that cutoff). This does not guarantee future bounds; note the outliers even at 100k. A one-million-slot epoch with 1,000 slots per pump would require 1,000 pumps; one pump per 60-Hz frame would take about 16.7 seconds, not 53 ms. Throughput, simulation cadence, and latency must be jointly designed.

## Memory and non-sliced costs at 1M

19,000,000 bytes of agency typed arrays (two six-byte buffers, uint16 group, uint32 partner, one-byte worker flag per used slot). R4 caller's allocated record arrays 34,000,000 bytes. Combined nominal core arrays 53 MB, excluding duplicate ledger/snapshot and overhead. The actual agency holds its own R4 ledger and serialized copy; consult raw memory snapshots rather than interpreting 53 MB as total memory. Snapshot 40,000,454 bytes. Across the two budgets, median initialization 1,931–2,133 ms, snapshot 176–338 ms, restore 2,081–2,145 ms. These synchronous boundary operations are unacceptable in a rendering callback. Do not generalize beyond this fixed cohort, simple action set or environment.

## Determinism and regressions

27/27 R5 tests: resource arbitration, consumption/production lag, reciprocal pairing, dead/empty cohorts, namespace, observation independence, cancellation/retry, variable slice budgets, detached values, restore continuation, invalid inputs, checksum and recomputed-checksum malformed fields, long 250-epoch conservation. 40/40 unchanged original R4 tests in original regression log and again from packaged exact references. All 12 scale runs match within population-size group; no claim of differing traversal orders, architecture/runtime portability, fairness or arbitrary thread scheduling. The only supported order is deterministic rotated slot traversal.

## Fixture-derived matched experiment

All three runs share a synthetic 148-person cohort from the recorded aggregate extract (74 at Ilquer, 74 at Zelverholm, 0 at Nornora). Initial hunger 70, energy 80, isolation 65, same occupations, job capacities (24 per populated settlement), storage (222 each). Only initial stock changes. Twelve epochs, pump size 17. All resources and individual identities are experimental.

| Condition | Starting total stock | Epoch 1 meals | Denied food requests | Work | Produced | Mean hunger after epoch |
|---|---:|---:|---:|---:|---:|---:|
| Abundant | 148 | 148 | 0 | 0 | 0 | 33.00 |
| Scarce | 4 | 4 | 144 | 48 | 144 | 76.78 |
| Empty | 0 | 0 | 148 | 48 | 144 | 78.00 |

Production cannot feed the same epoch. The stock-poor cases respond with work or rest. By epoch 12 all three have mean hunger 31 and stock 440 under the simplistic rules; this convergence is evidence of the toy model's strong replenishment and lack of calibrated long-run constraints, not a credible famine simulation. The experiment includes no starvation deaths, price, land, time units or external shocks. R4 input fingerprint remains unchanged. See full trajectories in `evidence/settled-scenario.json`.
