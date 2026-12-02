# Evidence index — M6 Spike 2, Revision 3 (retroactive)

**Implementation commit:** `18a4256` (branch `m6-spike-2`, pushed)
**Captured:** 2026-12-02, seed 424242, planet year 4
**Report:** [`VISUAL-008-M6-SPIKE2-3D-LANDSCAPES.md`](../../../reference/VISUAL-008-M6-SPIKE2-3D-LANDSCAPES.md) (Revision 3 part, §22–32)
**Note:** this index was compiled after delivery, under the supplemental evidence policy. Nothing here is re-generated
unless it says so.

## Repository location of the captures

The Revision 3 captures live at `spike2/renders/` (their published location, linked from the report and the R3
manifest). They are indexed here rather than moved, so that every existing link and the auditor's comparison still
resolve. A later milestone may move them; if so, this index will be updated with the new paths.

## Captures (`spike2/renders/`)

| File | Pose (cell) | Lon, lat | Eye | Requirement / finding | Demonstrates |
| --- | --- | --- | --- | --- | --- |
| `r3-opening.png` | 62, 23 | −24.9°, 32.2° | 0.95 u | Forest as environment (B1) | Success: trunks, layered crowns, sky gaps |
| `r3-forest-095.png` | 62, 23 | −23.2°, 31.4° | 0.95 u | Walkable forest interior | Success |
| `r3-forest-095-b.png` | 62, 23 | same | 0.95 u | Second direction at the same pose | Success |
| `r3-forest-edge.png` | 17, 28 | −136.3°, 18.8° | 0.95 u | Edge transition; coastal alignment | **Failure**: trunks at the waterline, bay reads as water (cause found in 2.5: half-cell sampling) |
| `r3-grass.png` | 137, 31 | 163.7°, 11.3° | 0.95 u | Open grassland | Partial: visible cell-edge relief |
| `r3-ridge.png` | 18, 21 | −133.3°, 36.6° | 1.35 u | Hills and slopes | Partial: relief readable, sparse population |
| `r3-coast-095.png`, `r3-coast-450.png` | 72, 8 | 1.3°, 68.8° | 0.95 / 4.0 u | Coastal colour defect (C1) | Success: no black band, seabed visible |
| `r3-coast-water.png`, `r3-coast-nowater.png` | 72, 8 | same | 0.95 u | Diagnosis pair for the black band | Success: band is the seabed, not the water |
| `r3-distant.png` | 17, 28 | same | 2.2 u | Distant woodland silhouette | Success |
| `r3-fungal.png` | 51, 51 | −51.5°, −38.5° | 0.95 u | Fungal/mixed environment (B3) | Success: caps, shelves, moulds |
| `r3-mixed.png` | 62, 24 | −23.9°, 29.2° | 1.2 u | Mixed ecosystem | Success |
| `r3-highlat.png` | 40, 60 | −78.8°, −61.1° | 0.95 u | High latitude | Success (no polar capture exists) |
| `r3-antimeridian.png` | 0, 1 | −178.8°, 86.3° | 0.95 u | Antimeridian + high latitude | Success |
| `r3-move-1..3.png` | 62, 23 → | 33.24° → 37.36° N | 0.95 u | Continuous traversal | Success |
| `r3-mobile.png`, `r3-mobile-dock.png`, `r3-mobile-after.png` | 62, 23 | 390 × 844 | 0.95 u | Mobile interactions | Success for dock open/close; drag-look not driven |
| `r1-forest-56/135.png`, `r2-forest-055/135/56.png`, `r2-coast.png` | same poses | — | 0.55–7.5 u | Before/after comparison | Reference baselines |

Poses are the values reported by the page HUD at capture time and in the report's §31 table.

## Benchmarks (`benchmarks/`)

| File | Source | Notes |
| --- | --- | --- |
| `page-bench-r3.json` | `spike2/bench-results.json` at `18a4256` | Page bench: terrain/population timings, draw calls, overdraw 183.6×, frame intervals, `traversalRepeat` (`component: "none"`) |
| `node-bench-r2.json` | `spike2/bench-node.json` | Node storage bench, unchanged between R2 and R3 |

## Tests

The Revision 3 test transcripts were **not committed at delivery**; that is a gap, stated rather than papered over. The
suites are reproducible from `18a4256`:

```
git checkout 18a4256
node tests/t_m6_spike2_r3.js   # 110 passed
node tests/t_m6_spike2.js      # 111 passed
```

A re-run on the Spike 2.5 tree (after the sampling fix) is archived at
`../r2-5/tests/r3-suite-on-2-5.log` and `../r2-5/tests/r2-suite-on-2-5.log`; both pass with unchanged expectations.

## Retroactive recovery, Spikes 0–2

| Milestone | What survives | What is gone / re-generated |
| --- | --- | --- |
| Spike 0 | `spike0/` source; captures are not in `spike0/renders` (no such directory) | Spike 0 captures were never committed; unrecoverable |
| Spike 1 | `spike1/renders/` (10 captures), `tests/t_m6_spike1.js`, the Spike 1 report | Its browser evidence JSON, if any, was not committed; the suite reproduces the model |
| Spike 2 R1/R2 | `spike2/renders/r1-*`, `r2-*` captures, `spike2/bench-node.json`, `spike2/bench-results.json` (R3 content), the R2 report | R1/R2 page bench JSON was overwritten by R3's page bench (the file is versioned in git, so the R2 content is recoverable at the R2 commit); R1/R2 test transcripts were never committed |
| Spike 2 R3 | `18a4256`: captures, bench, report, manifest | Original test transcripts; three diagnostic captures were removed from the R3 tree during cleanup (`r3-forest-135`, `r3-diag-055`, `r3-coast-high`) — they remain retrievable from `18a4256`'s history, not lost |

No re-created capture is presented as original anywhere in this index. Where evidence was never committed, this table says
so and names the reproducible command instead.

## Audit limitations

The auditor did not execute these captures or benchmarks; the visual claims are the author's observation at the stated
poses, and the numerical claims are reproducible from the commands above.
