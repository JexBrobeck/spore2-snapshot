# SCI-001 R1 — independent scientific verification

Status: isolated research/audit utility. No production acceptance, new simulation law, save migration, or change to existing thresholds. Local environment Node 22.16.0. The 41 tests pass on synthetic inputs, including a temporary mock Git checkout for the collector. No actual game fixture was executed here.

## Source grounding

Read-only inspection of `JexBrobeck/spore2-snapshot` at `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`: `tests/lib.js`, `tests/t_health.js`, `tests/t_climate.js`, `tests/ref_planets.js`, `tests/knockouts.js`, and the fixture directory. Existing R1–R20 and knockout protocols remain authoritative for their own established gates. This is complementary evidence, not a replacement for those suites. The existing fixtures include young, living, settled, mature, ancient, frozen, hothouse, realms, seafaring and wartorn.

## Reproduce

From this directory with Node 22+ and Git available:

```
node --check sci001.mjs
node --check collect-fixture.mjs
node --test test-sci001.mjs
node example.mjs
node sci001.mjs planet synthetic-planet.json
node sci001.mjs pairs synthetic-plan.json synthetic-observations.json
```

The example overwrites only its four named synthetic JSON files in this directory. The checker writes reports to stdout and does not mutate input objects. CLI status: 0 valid supplied evidence, 1 failed consistency/evidence or invalid invocation, 2 incomplete. For pairs, status 0 says the evidence matched the declared protocol, NOT that the scientific hypothesis was supported. Always read `hypothesis` separately. No universal Earth-like climate expectation.

## Mathematical contract

Equal-angle spherical grid, full longitude and latitude extent, uniform angular increments. Cell area fraction in row j (north first; weights symmetric for south first) is `(sin(pi/2-j*pi/H)-sin(pi/2-(j+1)*pi/H))/(2*W)`. Exact spherical strip weighting avoids counting polar cells as equivalent to equatorial cells. The fraction is independent of radius. Land/ocean uses existing reference test convention elev > 0 / <= 0. Ice fraction uses ice >= 0.5, not the reference suite's combined ice/lasting-snow definition. Mean rain retains model units; summed lineage cover is an area-weighted sum, NOT a union of occupied areas. It can exceed one. Regional temperature masks use cell centers and may have no eligible cells on coarse grids (null); not fractional overlap integration. No calculation of real planet climate equilibrium or actual biomass mass.

## Evidence shapes

`inspectPlanet` accepts plain arrays or numeric typed arrays from a planet object. W/H must be positive integers, grid <=10 million cells. Required fields: Tmean,Tmin,Tmax,ice,elev,rain; species,fungi,animals,settlements arrays and finite year. N and seaLevelM are checked if supplied. Lineages need string/numeric id and cover array of length W*H; covers in [0,1.0001], unique IDs within each kingdom, finite nonnegative populations if supplied. Settlement size must be finite nonnegative. Other supplied Float32/64Array values are checked for finiteness in direct in-memory mode only; ordinary JSON arrays outside the named contract are not auto-scanned. Temperature extrema ordering and ice bounds are proposed sanity checks, not authorized acceptance criteria. Unknown fields are not interpreted. Missing required fields give incomplete; malformed present fields fail. Absent optional inputs do not fail. Additional checks may be needed for actual game version peculiarities.

`inspectSeries` consumes an array of samples `{worldId,revision,step,fingerprint,inspection}`. For an uninterrupted forward run, checks same world/revision, increasing step, nondecreasing year and supplied health. Does not independently validate reported fingerprints or prove year/step conversion, and is not a save-load or branching chronology validator. Do not combine separate worlds or rewinds into one series.

`evaluatePairs(plan, observations)` uses exact JSON serialization SHA-256 of the parsed plan (property order significant). See synthetic-plan.json and synthetic-observations.json. Pin plan before execution. Require all declared seeds and both arms, same start fingerprint within each seed, matching revision/steps/fixture/environment/planHash, specified intervention and healthy runs. End fingerprint must exist but need not match across arms. Positive signed delta >= minEffect supports the requested direction, zero does not. Report absolute/relative deltas, mean and median, support count, and sample-level conclusion. No inference of statistical significance or general causal truth. Hashes are declarations, not signatures; preregistration time, genuine intervention execution, complete capture and independent origin still need an external archive/reviewer. Do not discard failed runs or quietly change seed sets. Same starting RNG state does not imply equal random-number consumption after divergence.

## Actual fixture collector (pending real-game verification)

Use isolated scratch checkout at exact full SHA and clean tracked files. Untracked files are not checked; keep the runtime/dependencies controlled and the output outside the checkout. Adapter delegates fixture decoding and model snapshot fingerprinting to pinned `tests/lib.js`; metrics are independent. It sets GAME to the checkout, uses T.openFixture and T.fp, and advances only the restored in-memory planet when requested. Zero steps inspects load only. Steps capped at 480 for a bounded first pass, interval >=1; use an external process timeout appropriate to the environment, preserve timeout evidence. Collector is a separate process to isolate model globals. No change to production files. Inspect git status again after run. stdout JSON may need separate handling if a future game version emits logs. Use the mock adapter test to verify the adapter mechanics, not the real model.

Example (replace absolute paths):

```
node collect-fixture.mjs /path/to/pinned/spore2-snapshot 5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5 young.s2w.txt 0 12 > young-load.json
node collect-fixture.mjs /path/to/pinned/spore2-snapshot 5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5 living.s2w.txt 48 12 > living-48.json
```

## Limitations and next steps

The fixture adapter has not been executed against actual Spore2 saves in this environment. No live simulation, climate, extinction, civilization, natural selection, speciation or performance claim is made. No automatic knockout executor: current game switch dependencies and restore semantics must be reviewed before any actual paired run. No independent measurement of lineage ancestry, mutation selection, individual history, causal event ordering, atmospheric composition, orbital physics, or resource conservation beyond included checks. See SCENARIOS.md for proposed extensions. Independent verification under Node 24.22.3, actual fixture results and repository archival are outstanding.
