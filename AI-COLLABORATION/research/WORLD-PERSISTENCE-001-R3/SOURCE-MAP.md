# R3 source map and integration boundaries

Canonical main: `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Reviewed game pin `15906d9d6eabf4a82be04e2616980b7f793bd9ab`. Earlier inspections in R1/R2 supply the following facts; no game runtime restored or executed for R3.

| Source | Observed contract | R3 implication |
|---|---|---|
| `buildings.js` L625–803, L804–864 | Annual building records, renovation/vacancy/decay; owner associations represent family lines; one drawn house represents several households (capacity comment L598–605) | A proposed site cannot be silently attached to a historical home ordinal or treated as a literal dwelling |
| `buildings.js` L882–919 | Settlement ruin summaries contain aggregate home counts, no individual location or identity | R3 retains its own sites; no fabricated legacy reconstruction |
| `town.js` L19–144 | Layout uses viewport dimensions, settlement size, road count and seeded placement | Separate authoritative geographic plans from viewport projections |
| `sim.js` L946–998 | 144×72 default model grid, elevation, biome, flow and ownership fields | R3 metric grid is not that model grid; actual local terrain sampling and geodesy are future adapter gates |
| `loop.js` tick | Close-up stepping and global stepping have distinct paths | Do not allocate roads/buildings as a rendering effect; LP-01 session boundary remains separate |
| `wealth.js`, `folk.js`, `persons.js`, `lives.js` | Fractional family-line weights, generated citizens, named causal agents and followed observational lives | No population materialization or occupancy inference in R3 |
| `saves.js` | Existing version-2 shared-state save and scratch restoration | Prototype JSON is research-only; not an extension to the real save |
| M6-REP-01 R4 at `c3dabc9172a9cb0662c2fded9e6e669fe8f93c98` | Stable representative identities; not authoritative individuals | Permanent building sites require causal records separate from presentation representatives |

Prior research: R1 `9fc50d027d0d5551da096514e1291275f915f4d1`; R2 `48e0e7250ff97effac6657ec0fda0ec53c810173` confirmed remote. R3 extends the concepts but remains standalone; it does not import or change R1/R2. LP-01, LP-01-STREAM, canonical adapters and CIV-ADAPTER-02 must be reconciled before integration. Original executable packages were incomplete at earlier audit; no claim of complete overlap reconciliation.

Proposed future seam: causal settlement construction event -> explicit proposed geographic request -> bounded validated plan -> atomic authorized record publication -> read-only 3D representation. A renderer may load/evict a representation but never allocate a site. Failed or stale proposals must not mutate the authoritative simulation. Actual placement responsibility, global coordinate system and event lifecycle require Director-approved design.
