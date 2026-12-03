# WORLD-PERSISTENCE-001 R3 — Geographic Settlement Planning

**Research only. Not accepted. No production integration or schema migration.** GPT-6.2, 2026-12-02. Source baseline `15906d9d6eabf4a82be04e2616980b7f793bd9ab`; publication base `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. R1 and R2 remain unchanged; R3 does not import legacy houses or modify game state. R2 publication confirmed `48e0e7250ff97effac6657ec0fda0ec53c810173`. This is a prototype of allocation contracts, not the final urban design.

## Contract and chosen experimental assumptions

- An immutable, fingerprinted local rectangular grid is supplied through `terrain()`. Each 4 m square in the supplied synthetic examples has a height and whole-cell water classification. A single settlement has a stable root and explicit world/settlement namespaces. A plan owns permanent road cells and parcel identities, not rendered objects. Construction occurs only in explicit `expand` calls. No camera, viewport or legacy house-array ordinal enters the allocation.
- For this experiment only, a road reservation grid every five cells (20 m) and alternating residential/agricultural blocks prevent early lots from consuming all egress or all farm land. The road corridors are reserved, not automatically built; each constructed road cell must attach cardinally to the existing road network and pass the terrain rule. No bridges. This is **grid-based incremental planning**, not organic historical street morphology. Phase-specific ordering (houses then farms) and alternating zoning are deliberate prototype decisions, not Director-approved game rules. Replaying identical ordered requests is deterministic; different construction histories are not promised identical outcomes.
- A building parcel occupies 2×2 cells (8×8 m), a farm parcel 3×3 (12×12 m). These are illustrative proposed sites, not the number or size of real dwellings, farms or recorded houses in Spore 2. Every occupied cell must be dry and >=0.5 m above the declared water level. Internal cardinal edge slopes must be <=0.18 for houses or <=0.10 for farms. Road cells use the stricter 0.12 limit against all adjacent dry cells, a conservative rule. No continuous slope or terrain interpolation proof is implied. There is no diagonal/within-cell terrain model, hydrology, build cost, agricultural productivity, pathfinding or transport capacity simulation.
- Footprints may not overlap existing roads, any parcel, or future road corridors; every parcel requires cardinal road frontage. Growth adds new records without modifying old records. Vacant and ruined sites remain reserved. Reclamation changes site status, not geographic identity. R1's separate structure IDs and occupant lifecycle are still needed; this prototype does not invent a replacement structure history.
- Candidate scans use deterministic score/tie order. `workLimit` counts examined candidates (including road expansion footprint probes); `roadLimit` bounds new road cells. Validation, array allocation, enumeration and sorting are outside that work counter, so it is **not a wall-clock bound**. A request may produce a valid partial result, with exact placed and unmet counts and a stop reason (`work-budget`, `road-budget`, `no-road-frontier`, `complete`). Some road additions can remain even if the requested parcel cannot subsequently be allocated. No global optimality or impossibility proof is claimed. The caller controls whether to publish the returned plan or discard it.
- Plan save/restore validates the terrain fingerprint, occupancy, identity, lifecycle, road connectivity and frontage. `project` is read-only; LOD changes representation only. A changed terrain revision/fingerprint blocks normal expansion; `auditTerrainChange` reports affected sites and roads without moving them. Reconciliation, flooding, destruction and resettlement policies require a separate approved model.
- Terrain object is a trusted product of the constructor in this experiment. Plan validator is not a security boundary or a production save parser. No cross-settlement occupancy authority, world-wrap/polar mapping, global geographic projection, concurrency protocol, immutable event ledger or R1/R2 migration implemented.

## Executed evidence

`node --test tests/planner.test.mjs` — 36/36 on Node 22.16.0, Linux. All test output archived. Tests include two-stage growth, no relocation, connected roads, independent overlap/slope/frontage checks, lifecycle, LOD, exact restore, namespace separation, bounds, deterministic replay, negative cases, terrain changes and constrained capacity.

Four earlier failed test transcripts are preserved. Initial greedy allocations enclosed their road access (first failure); a single reserved egress was insufficient (second); reserved corridors alone still allowed homes to consume suitable farm blocks (third). Alternating zoning improved capacity but the original 40×32 river fixture still lacked one farm (fourth). The complete-growth test now uses the larger 40×36 fixture; the original constrained case is explicitly tested with one unmet farm, not relabelled as success. The historical failed transcripts are not reproducible from the final source alone; intermediate source variants were not retained.

`node tests/experiment.mjs` — four synthetic scenes, two phases (12 houses/4 farms then 20 houses/8 farms), five repetitions per scene. Medians are elapsed offline planner time, including validation, sequentially run in the same Node process, not cold/warm separated, not frame times. See original JSON for all repeats and exact counters.

| Grid | Placed | Roads | Candidate examinations | Median ms | Serialized plan bytes |
|---|---:|---:|---:|---:|---:|
| 40×32 river | 43/44 | 245 | 398493 | 123.7 | 8134 |
| 40×36 river | 44/44 | 161 | 313257 | 113.1 | 7945 |
| 64×64 flat | 44/44 | 110 | 629098 | 330.3 | 7847 |
| 96×96 river | 44/44 | 110 | 1401898 | 669.2 | 7847 |

The smallest scene leaves one unmet farm and stops with no-road-frontier; the other three satisfy the specified requests. No claim that every physically feasible layout was found. The planner's scanning cost is too high for synchronous frame-loop usage. Future research should use spatially indexed candidates and staged cancellable publication compatible with LP-01-STREAM. Do not optimize by deleting correctness checks or relocating existing buildings.

`python tests/render-map.py` draws the actual stored phase 1 and phase 2 plans from `evidence/settlement-plans.json` (requires Python + matplotlib + numpy; not needed for Node tests or publication). This offline map is synthetic geography, not a 3D game screenshot. Existing parcels/roads are distinguishable from additions.

## Reproduction and transfer

```
node --test tests/planner.test.mjs
node tests/experiment.mjs  # overwrites local experiment outputs; run on an expendable copy, not original archive
python tests/render-map.py # optional map reproduction, on expendable copy
```

PowerShell package default extracts and verifies byte hashes; `-RunTests` tests; explicit `-Publish -RepositoryPath <path> -NodePath <path>` tests and publishes a fresh isolated branch `research/world-persistence-001-r3`. No direct integration. Use repo-local long path support if the existing Windows checkout requires it; do not make global settings changes. Record local reproduction output separately. Do not run experiments during exclusive timing windows. PowerShell executable unavailable in author sandbox; embedded byte verification performed, native script execution unverified.

## Next research gates

1. Compare with LP-01-STREAM, M6 terrain, CIV-ADAPTER-02 and the R2 host result before integration. Establish real model coordinates and terrain/soil/water sample contracts, cross-settlement reservation and deterministic construction event ownership.
2. Improve the planner's capacity efficiency, use non-grid street models only with tested connectivity, cost and persistence. Add staged work budget and revision cancellation; preserve old sites on rejected/invalid plans.
3. R4 population architecture must reconcile fractional household weights, integer individuals and authoritative demographic totals. Do not equate R3 proposed building sites with canonical house records or literal people. No change to save schemas or population rules without explicit approval.
