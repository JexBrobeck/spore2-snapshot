# Benchmarks — Spike 2.5

| File | Produced by | Holds |
| --- | --- | --- |
| `sampling.json` | `node spike2/sampling-report.js` | Three sampling conventions at 10,368 cell centres: field error, coastal land/sea disagreement, boundary continuity |
| `radii.json` | `node spike2/radius-study.js` | Five experimental radii: cell footprint, relief/cell, walking time, implied vegetation spacing, band composition, float32 spacing |
| `fidelity.json` | `node spike2/fidelity-report.js` | Three seeds × four difficult regions (forest, coast, ridge, high latitude): between-centre field error, chord sag, ground intersection, camera separation |
