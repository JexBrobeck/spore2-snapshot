# BLUEPRINT-PLANET (T200): the physical planet as it runs today

Porting reference for the Unity C# rewrite (OWNER-DESIGN-001, DIR-D441). It records the planet rules that the
browser build actually runs on the `blueprint/unity` pin (`main` + design docs, browser code frozen on
`next/build-3`), with inputs, outputs, constants, formulas, source locations and the tests that pin them.
"Today" means this pin. Where the code has a quirk, the quirk is written down, not repaired.

**Scope.** This file owns the physical planet: grid, clock, terrain, geology, deep time, climate, air, water,
ice, sea level, rivers, tides, atmosphere, albedo, tilt/seasons, meteors, quakes, terraforming, artifacts and
saves. Life's own rules (evolution, minds, peoples, towns) belong to the other blueprints. Only the places where
life and people touch the planet are here: plant cover and NPP feeding albedo, evapotranspiration, weathering,
O2/CO2, and the peoples' smoke/forest clearing/industry.

**Source files** (all at repo root unless named): `sim.js` (UMD `PlanetSim`, class `Planet`, ~5,287 lines),
`game.js` (star system and `ensurePlanet`), `mark.js` (peoples' mark), `saves.js` (save format, checks,
migrations, slots), `powers.js` (`snapshotGame` / `restoreGame`), `clock.js` (real-time pacing), `input.js`
and `index.html` (slider ranges and Deep time buttons), `design/OWNER-DESIGN-001.md`,
`design/SLICE-1-QUESTIONS.md`.

---

## 0. Units, grid and clock

### 0.1 Grid

- Default `W = 144`, `H = 72` (`N = W*H = 10,368`). A save may carry any `8 <= W <= 1024`, `4 <= H <= 512`
  (`saves.js checkGame`); `new Planet(params, W, H)` takes them. Everything physical is per cell.
- Cell index `k = j*W + i`, row `j` north to south, column `i` wraps east-west.
- `lat[j] = 90 - (j + 0.5) * (180/H)` degrees. `dl = 180/H`.
- `cosLat[j] = cos(lat[j]*DEG)` (area weight per cell; row total `W*cosLat[j]`).
- `cosEdge[j] = max(0, cos((90 - j*dl)*DEG))`, `j = 0..H` (the cell-edge cosine used by the implicit
  north-south diffusion; 0 at both poles).
- A cell's cell-centre longitude is `(i+0.5)/W*360°`; longitude `lo = ((i+0.5)/W)*2π` radians.
  Neighbour longitude is always `(i ± n + W*2) % W`; latitude neighbours are clamped to `0..H-1` unless stated.
  `biome[k]` is a `Uint8Array` in 0..15 (table in §4.8).
- Type reality: maps are `Float32Array` except `biome` (`Uint8`), `down`/`_order` (`Int32`), `plate`/`bound`
  (`Uint8`), `curU`/`windU`/`windV` (`Int8`), `land0` (`Uint8`). Climate arithmetic is JavaScript `number`
  (IEEE double) and only the stored map values are rounded to float32 at assignment. A C# port that stores
  everything in `float` will diverge; use `double` for intermediate/stored simulation math (or mirror
  float32 stores exactly if matching hashes).

### 0.2 Time

- `YEAR_S = 365.25 * 86400`, `STEPS_PER_YEAR = 48`, `DT = YEAR_S / 48 = 657,450 s` (7.61 days).
- One `step()` is one climate substep. `step_` increments each step and is used modulo 48 for the season.
  `step() === false` only on a page with `sliced && splitSteps && _half` handshake (build 81); off-page `step()`
  always returns `true`.
- `year` is the calendar year; `geoYears` is cumulative deep-time years. `yearStep()` is
  `geo > 1 && geo <= 30 ? Math.round(geo) : 1`. UI Deep time values are `geo = 0, 10, 100, 10000, 1000000`
  (`index.html #geoRow`). At `geo=10`, one model year advances the calendar by 10 years; at `geo=100`,
  `10000`, `1000000` the calendar still advances 1 year per model year while `geoYears += geo`. This is an
  approximation mode; do not read `year` there as 100/10,000/1,000,000 years.
- Climate only runs on real steps. Deep time does not subdivide a step; it multiplies per-year geological,
  carbon, orbit and impact work.
- **No diurnal cycle** in climate: insolation is daily-mean at each latitude. `Tmin`/`Tmax` are the running
  minimum/maximum of the 48 seasonal `Ts` values in a year, not day/night extremes. The one exception is
  `locked = 1`, where sunlight is a fixed longitude pattern (no time-of-day either; one face permanent day, one
  permanent night).
- `clock.js` (page real-time): `STEPS_PER_SEC = 4`, `SPEEDS = [1, 4, 16, 64]` (x1 = 4 steps/s = 12 s per
  game year), `BUDGET_MS = 12` (stop starting new steps after 12 ms in a frame), `CAP_S = 2` (owed time
  capped at 2 s of play; excess is counted in `dropped`), frame delta capped at 0.25 s. A hidden tab
  calls `Clock.hidden(true)` and stops owing; on return it reports time away and the page pauses if >5 s.
  `runSteps(n, step)` runs exactly n steps with no timing. This is presentation pacing, not physics.
- Seed/PRNG: each planet owns `rs` from `seedState(seed | 0)` (sfc32, 4 uint32 state words, warmed 12 draws;
  `nextRand(st)` mutates `st` in place and returns `[0,1)`) and calls `rand()` for stochastic events
  (`quake`, `naturalImpacts`, life). Plate generation uses its own mulberry32-like stream seeded from
  `Math.imul(seed + 1, 2654435761) >>> 0`; terrain uses hash noise `makeNoise(seed)`. The three streams are
  separate, so adding a `rand()` call changes later life/events but not plate geometry. `rs` is saved.
- Tests: `t_determinism.js` (same seed equal at 1/10/100/300 y; mid-year save/load equal; snapshot idempotent;
  different seeds differ), `t_health.js` (finite fields, bounds, no runaway, round trip), `t_slices.js`,
  `t_halfsteps.js` (sliced/split-step/resume exact), `t_saves_model.js` (save format and checks).

---

## 1. Inputs, state, generation and the yearly pipeline

### 1.1 `p`: planet parameters (saved in `p`)

`DEFAULTS` in `sim.js` (line ~12). UI ranges are the page sliders (`input.js SL`, inputs map 0..1 through
linear `ln(a,b)` or log `lg(a,b)` scales). `set(name, value)` has side effects listed in §1.3.

| key | default | page slider range | meaning / consumers |
|---|---:|---|---|
| `seed` | 7 | (seed button/new world; not a slider) | plate/terrain noise, initial lineages, world identity; `set('seed')` replaces the whole planet |
| `tilt` | 23.4° | 0..90° | axial obliquity; season amplitude, declination; deep-time drift if moon weak |
| `day` | 24 h | 4..400 h log | wind-belt width, heat capacity/transport scale, ocean currents, tides only via day; `orbitDrift` lengthens it |
| `volcanism` | 1 (derived) | not a slider | CO2 outgassing & O2 sink relative to Earth; recomputed from plate edges and `core`; `buildTerrain` overwrites |
| `geo` | 0 | Deep time buttons 0/10/100/10,000/1,000,000 | geological years per model year; 0 = all deep-time processes off except climate artifacts/Mark/industry |
| `solar` | 1361 W/m² | 700..2200 | stellar flux at the planet; scales insolation |
| `ecc` | 0.017 | 0..0.4 | orbital eccentricity; seasonal flux variation |
| `ocean` | 0.7 | 0..1 | target fraction of surface under water; also moved by ice sheets, terraforming, comets |
| `relief` | 6000 m | 500..12000 m | top land height (peak height scale) above sea level |
| `pressure` | 1.0 atm | 0.01..10 log | total air pressure; greenhouse pressure term, Rayleigh, heat capacity, moisture access, `liquid`/`liquidAir`, `pO2`, `A` |
| `o2` | 21 % | 0..40 | oxygen percentage; animals' air, fire, O2 cycle, artifacts |
| `co2` | 280 ppm | 10..100,000 log | main greenhouse gas (column amount `co2*P`), plant/plankton growth factor, weathering feedback, artifacts/emissions |
| `ch4` | 0.7 ppm | 0.01..1000 log | methane greenhouse term; no dynamic cycle, fixed unless slider/artifact/save edits it |
| `cloudAlbedo` | 0.24 | 0.1..0.6 log | reflectivity of full cloud cover |
| `moonMass` | 1 | 0..5 | moon pull and tidal range, axial stability (no tidal heating) |
| `moonDist` | 1 | 0.3..3 log | moon distance relative to Earth's Moon (tides ∝ dist⁻³, month ∝ dist^1.5) |
| `extraTide` | 0 | not a slider (set by `ensurePlanet` from a second moon) | additive tide strength |
| `mutRate` | 1 | 0..3 | life mutation rate (life blueprint) |
| `repRate` | 1 | 0.2..3 log | life reproduction/spread rate (life blueprint) |
| `core` | 1 | 0..3 | interior heat: drives plate speed/volcanism (`p.volcanism`), adds `-3*(core-1)` W/m² to OLR, decays in deep time |
| `surfaceAlbedo` | 1 | 0.6..1.4 log | multiplies bare land and open-ocean albedo; snow/ice keep their colors |
| `rainArea` | 1 | 0.4..2.5 log | spreads rain (raises dry-belt rainfall, shrinks deserts); also multiplies catchment term by √rainArea |
| `rainRate` | 1 | 0.4..2.5 log | rain-out rate multiplier (`p.rainRate || 1`; 0 falls back to 1) |
| `locked` | 0 | toggle | 1 = tidally locked: fixed longitude insolation, `hc=90`, no seasons' migration of wind belts (declination still computed but sunlight fixed) |

Hidden/derived fields on `p` used by everything: `p.volcanism` (above); `p.ocean` (mutated by `keepSea`,
`iceSeaA`, impact water, UI). Keep `p` intact in saves; UI reads it live.

### 1.2 Main state (all on the `Planet` instance unless noted)

| field | type / meaning |
|---|---|
| `raw`, `rawBase`, `edit` | Float32. `rawBase` = plates/noise/inst/uplift; `edit` = player/impact/quake additions; `raw = rawBase + edit`. **Height is always derived from `raw` by `_seaLevelElev`.** |
| `elev` | Float32, metres relative to current sea level (>0 land, ≤0 sea; ocean depth to −7000 m) |
| `T`, `Ts` | Float32, °C. `T` sea-level-equivalent temperature (energy balance + transport); `Ts` = `T − 6.5*elev/1000` on land + `artHeat` (surface temperature used by radiation/albedo, water cycle, yearly stats) |
| `Tmean`, `Tmin`, `Tmax` | Float32, annual mean/min/max surface temperature from the 48 steps |
| `rain` | Float32, annual rainfall mm/yr at year boundary; within the year it is a smoothed running value |
| `q`, `soil`, `cloud`, `ice`, `albedo`, `veg` | Float32; column water vapour (mm-equivalent bucket), soil moisture 0..1, cloud fraction, snow/ice fraction, TOA albedo, smoothed vegetation 0..1 |
| `biome` | Uint8 0..15 |
| `flow`, `down`, `_order`, `_no`, `bigRiver` | river discharge m³/s, downstream cell index, priority-flood pop order, count, max flow |
| `curV`, `curU`, `upwell` | ocean boundary current (per cell, + poleward), zonal wind/drift per row (+1 east), upwelling 0..1 |
| `windU`, `windV` | Int8 per row, last water-cycle wind belt |
| `tide`, `tideMean`, `tideMax`, `coastCells` | coastal tidal range m, mean/max over coast cells |
| `iceShare`, `iceShare0`, `land0`, `seaLevelM`, `seaReadM`, `seaAdj`, `_level`, `_levelRef` | ice-sea coupling and natural-shore baseline (§6.3) |
| `volc`, `volcRaw`, `plate`, `bound`, `_P`, `_hot`, `_noise`, `_pend`, `rebuilds` | geology state `_P` plates with `c0,pole,w,cont,th,U,c`; `bound` is 0 outside `bn>0.45` else boundary type 1/2/3; `_pend` pending Myr for rebuild; `rebuilds` counter |
| `dust` | Float32 scalar 0..1, impact dust optical dimming; decays 1.5%/step |
| `planetAlbedo` | scalar, last-step area-weighted planetary albedo (`1 − ΣASR/ΣQ`); 0 if no sunlight |
| `weatherRate`, `geoYears` | last computed dimensionless weathering rate; cumulative deep-time years |
| `artifacts`, `artHeat`, `artMut`, `artRep` | artifacts list and their map effects |
| `fossil`, `burned`, `emitRate` | fossil carbon stock (GtC, initial 3000), cumulative burned, current burn rate GtC/yr |
| `mark` | `mark.js` state (`c`, `tot`, `ppm`, `f`, `sea`, `n`); `mark.f` smoke W/m²; saved because it is on the planet |
| `npp`, `nppLand`, `nppSea`, `biomass`, `bioTotal`, `plank`, `plantTot`, `plantCover`, `fRot` | life→planet interface (see §1.4) |
| `stats` | summary object recomputed by `computeStats` (§4.8) |
| `events`, `hist`, `histNames`, `histDiet` | notes/chronicle; saved (not physical) |
| `_accT`, `_accR`, `_mn`, `_mx`, `_tmp`, `_rs`, `_ws`, `_cp`, `_dp`, `_tropMix` | scratch/accumulators; `_acc*`/`_mn`/`_mx` are saved as part of state; `_tmp`, `_rs`, `_ws`, `_cp`, `_dp`, `_tropMix` get recreated (they are on instance and therefore also saved currently! Treat `_tmp` etc. as saved fields if matching snapshot). `Scratch` module arrays (`C`,`iC`) are not saved. |
| `species`, `fungi`, `animals`, `settlements`, `routes`, `owner`, `succ`, `_spId`, etc. | life/society state; leave to the UNITY-002/003 blueprints. Planet code reads `species[].cover/leaf/...`, `animals[].land/air`, `settlements` for industry/Mark. |

### 1.3 `Planet.set(name, value)` side effects

1. `this.p[name] = value`.
2. `seed`: builds a fresh `new Planet({...p, seed:value|0}, W, H)`, deletes all own keys, assigns the new
   planet, restores only page settings (`sliced`, `splitSteps`). Everything else (history, life, edits,
   mines) is replaced.
3. `ocean` or `relief`: `setSeaLevel()` (redraw heights + rivers + currents + tides + settleLife).
4. `day`: `routeCurrents()`.
5. `moonMass` or `moonDist`: `computeTides()`.
6. `core`: recomputes `p.volcanism = clamp((volcRaw/VOLC0)^0.6 * core, 0.02, 4)` (does not rebuild terrain).
7. Everything else: plain assignment. UI calls `classify()` after ocean/relief; `computeStats()` after
   moonMass/moonDist/core. `tilt`, `solar`, `pressure`, `co2`, `ch4`, `cloudAlbedo`, `surfaceAlbedo`,
   `rainArea`, `rainRate`, `locked`, `ecc` take effect on the next step (some at next year boundary).

### 1.4 `Planet.generate()`, spin-up and life→planet couplings

`generate()` (called from constructor):
1. Clear arrays/lineages: `rain=800`, `edit=0`, `artifacts=[]`, `rebuildArtifacts()`, `dust=0`, `events=[]`,
   NPP/biomass/plankton/plantTot=0, extinct counters=0, `_spId=0`, etc. Call `foundFlora()`, `foundFungi()`,
   `foundAnimals()` to seed founder lineages. If `!Planet.OFF_SUCCESSION`, **clear `species`, `fungi`,
   `animals`**, set `_needSeed/_needSeedF/_needSeedA = false`, and `succ = {stage:0, at:0}`. (So a default new
   world starts with no land plants; succession introduces them later. `Planet.OFF_SUCCESSION` is a test/old
   switch, not set by the game.)
2. `initPlates()`; `buildTerrain(0, true)`; `setSeaLevel()`.
3. Initial maps for every cell: `T = 28 − 45*sin²(lat)`, `q = 15`, `soil = 0.5`, `cloud = 0.55`, `veg = 0.4`,
   `rain = 800`, `_mn = 1e9`, `_mx = −1e9`, `_accT = 0`, `_accR = 0`, `Tmean=Tmin=Tmax=T`.
   `year=0`, `step_=0`, `geoYears=0`, `flow=0`.
4. `if (!Planet._restoring) spinUp()`.

`spinUp()`: sets `_spin = 0.25` (ocean heat capacity ×0.25), calls `step()` `3*48 = 144` times, then `_spin = 0`
and `step_ = 0`. During spin-up each 48th step calls `spinYear()` instead of `endYear()`: compute annual
stats (`Tmean/Tmin/Tmax/rain` from accumulators, reset accumulators), call `growPlants(true)` only if
`life && species.length` (for a default new world species is empty, so vegetation stays at its initial 0.4
potential and no land NPP exists during spin-up), then `computeStats()`. `Planet.restore` sets
`Planet._restoring = true` around the constructor, so restored worlds do **not** re-run spin-up. Comments in
the source: spin-up is about 0.6 s on desktop and prevents the default world from warming ~3 °C and losing
half its ice in its first years.

**Life→planet interface (only what planet code reads or writes):**
- `sim.js _plantsTail()` per land cell: `tot = Σ cover_i`; `plantTot = min(1, tot)`;
  `veg += 0.5*(min(1, Σ cover_i*leaf_i) − veg)`; `npp = (Σ cover_i*(suit_i/vigor_i)*prod_i) * NPP_LAND *
  (1 + 0.15*fRot[k])`; `biomass = Σ cover_i*bio_i*(0.3+0.7*suit_i/vigor_i)`; area factor `0.077*cosLat`;
  `nppLand = Σ(npp*area)` in GtC/yr; `plantCover = Σ(min(1,tot)*cosLat)/Σ(land cosLat)`.
- Sea cells in `_plantsTail`: `veg=0`, `plantTot=0`, `biomass=0`; if `life && !(Tmax < −2)`:
  `dT=(Tmean−14)/16`; `nut = 0.22 + 0.78*max(upwell, 0.65*min(1, tide/2), |lat|>40 ? 0.5 : 0)`;
  `plank = (0.4+0.6*exp(−dT²)) * nut * co2f * (Tmean < −1.5 ? 0.3 : 1) * (1 − sstep(50,73,Tmean)) *
  (OFF.plants ? 0 : 1)`; `npp = plank * 0.35 * NPP_SEA`; `nppSea = Σ(npp*area)` GtC/yr;
  `co2f = clamp((p.co2 − 60)/140, 0, 1)`; `NPP_LAND = 2.1`, `NPP_SEA = 1.08`, `NPP0 = 110` GtC/yr.
  (In `OFF.plants` knockout tests, plankton is forced 0; default is false.)
- `animals[].air = p.o2 * max(0.003, p.pressure) / 100` set each year just before culture/towns.
- `classify()` uses `plantTot[k] < 0.05` to turn non-ice/non-scorched land into `15 Barren ground` once
  `year >= 1`.
- `mark.js` reads `species[].cover` and `g` (height `g.h > 0.35` = tall/wooded) and `settlements`; writes
  `P.p.co2`, `P.mark`.
- `_civilPre()` (society) burns fossil carbon and writes `p.co2`; `artifactsYear()` writes `p.co2/p.o2`;
  `weathering()`/`carbon()` write `p.co2/p.o2`; `impact()` writes `p.ocean`, `edit`, plant cover, `dust`;
  `terraform/quake/keepSea` write `edit`, `raw`, plant cover, `p.ocean`.
- Life rules, evolution, minds and peoples are owned elsewhere. Keep these coupling points as a narrow,
  explicit interface in C#: planet exposes `Tmean/Tmax/rain/elev/Ts/veg/upwell/tide/co2`, receives
  `veg,npp,nppLand,nppSea,plank,fRot` + plant cover edits, and never reads `species` internals directly
  except through those totals and the documented `mark`/impact/quake hooks.

### 1.5 Star system builders (`game.js`)

`makeSystem(seed, plain)`:
- `rs = (seed*9301+49297) % 233280`; `rnd = () => (rs = (rs*9301+49297) % 233280) / 233280`.
- `lum = plain ? 1 : 0.7 + rnd()*0.8`; `n = 4 + floor(rnd()*3)` (4..6).
- Distances: `d = 0.32 + rnd()*0.12`; each next `d *= 1.5 + rnd()*0.45`.
- Choose `home` = body minimizing `|ln(lum / dist²)|`; then set `bodies[home].dist = sqrt(lum)` (so home flux
  is 1361 W/m²).
- Per body: name from `SYLS` syllables (capitalized); `seed = floor(rnd()*1e6)`;
  `tilt = rnd()*rnd()*70`; `day = 8 + rnd()*70`; `size = 0.5 + rnd()*1.5`; `angle = rnd()*6.283`;
  `period = dist^1.5`; `pressure = max(0.02, size^1.5*(0.2+1.2*rnd()))`;
  `co2 = round(300*60^rnd())`; moons: 0 if `rnd()<0.35`, 1 if `<0.8`, else 2, each
  `{mass: 0.1+1.8*rnd(), dist: 0.6+1.4*rnd()}`; `claimed=false`, `planet=null`;
  `flux = 1361 * lum / dist²`.
- Home overrides: `home=true`, `claimed=true`, `tilt=23.4`, `day=24`, `size=1`, `pressure=1`, `co2=280`,
  `moons=[{mass:1, dist:1}]`, `seed=seed`.
- Return `{seed, lum, bodies, home, t:0}`.

`ensurePlanet(b)`:
- If `b.planet` exists return it. Sort moons by `mass/dist³` descending; `base = {seed:b.seed, solar:b.flux,
  tilt:b.tilt, day:b.day, pressure:b.pressure, co2:b.co2, moonMass:m[0]?m[0].mass:0,
  moonDist:m[0]?m[0].dist:1, extraTide:m[1]?m[1].mass/m[1].dist³:0}`.
- Custom start-screen spec (`b.spec && !b.home`): add `ocean = (type==='water' ? (balanced?0.62:0.4) : 0)`,
  `o2=0`, `relief=6000*sqrt(size)`; if `balanced`: `pressure=clamp(size,0.6,2)`, `co2=400`. Build
  `new Planet(base)`.
- Otherwise `new Planet(b.home ? base : {...base, ocean:0, o2:0})` (non-home worlds start dry, no O2).
- For non-home: `planet.wipePlants()`; for all: `planet.runYears(1)`; return planet. Note `new Planet` already
  includes spin-up, then one more year runs before anyone sees it. `wipePlants()` sets `life=false`, clears
  land/fungi/animals, runs growth passes, `classify()` and `computeStats()` (plankton also off).
- `makeCustom(spec, seed)` builds a start-screen row of 1..6 worlds at distances `1.45^(i−home)` from the
  home, flux `1361/dist²`, sizes small 0.6 / medium 1 / big 1.6, moons `[{1,1}]` or `[{1,1},{0.4,1.7}]`, then
  overrides home tilt/day/pressure/co2/seed as above. The first balanced water world is home, else first
  balanced, else slot min(1,n−1). Tested by `v_b48.js`.

---

## 2. Geology and terrain

### 2.1 Plates (`initPlates`, `sim.js` ~1032)

- Seeded PRNG as above. `K = 8 + floor(rnd()*5)` plates (8..12).
- For each plate: random unit centre `c0` and unit `pole` (rejection-spherical: `y=2rnd−1`, `a=2πrnd`,
  `r=sqrt(1−y²)`, `[r cos a, y, r sin a]`); angular speed `w = 0.4 + 0.6*rnd()` (rad per Myr-ish, scaled by
  `0.6*DEG*core*dM` in `tectonics`); `cont = rnd() < 0.42`; `th = 0`; `U = Float32Array(N)` uplift memory in
  the plate's own frame. Force `P[0].cont = true`, `P[1].cont = false`, `P[2].cont = true`,
  `P[3].cont = false` (guarantees both crust types for any K≥8).
- Hotspots: `3 + floor(rnd()*4)` random unit vectors `_hot`.
- `_noise = makeNoise(seed)` (hash-value 3D noise with smoothstep interpolation, scales by octave).
- `_pend = 0`.
- `this.plates` (for display) = per plate `{lat, lon, cont, east, north}` from current centre `A.c`, `A.pole`,
  `A.w` (east/north = polar velocity components at centre in degrees-ish units).

### 2.2 Terrain build (`buildTerrain(dt, init)`, ~1066)

Inputs: `dt` = Myr since last build (`0` on init, `_pend` on rebuild); `init` bool; uses `this.rain[k]` (for
erosion rate), `A.th`, `A.U`, `A.c`, noise, `p.core`.

For each plate `A`: rotate centre `A.c = rot(A.c0, A.pole, A.th)` (Rodrigues rotation formula: `rot(p,k,θ) =
p cosθ + (k×p) sinθ + k (k·p)(1−cosθ)`).

For each cell `k=(j,i)`:
1. Unit position `p = [cos(lat)cos(lo), sin(lat), cos(lat)sin(lo)]`, `lo=((i+0.5)/W)*2π`.
2. Wobble lookup: `q = p + 0.3 * ([noise(2.3px+9, 2.3py+9, 2.3pz+9), noise(2.3px+31, ...), noise(2.3px+57, ...)]
   − 0.5)`. (No normalisation of `q` after wobble.)
3. Nearest two plates by dot product `d = P[n].c · q`; keep largest `d1` (plate `i1=A`) and second `d2`
   (`i2=B`). Angular distance `d = acos(clamp(d2,−1,1)) − acos(clamp(d1,−1,1))` (0 on boundary).
4. Relative plate velocity: `va = cross(A.pole, p)` (`= A.pole × p`), `vb = cross(B.pole, p)`;
   `vr = A.w*va − B.w*vb`. Tangential normal from A toward B: `n = (B.c − A.c) − ((B.c−A.c)·p)p`,
   `conv = (vr·n)/|n|` (>0 converging/compressing at this cell).
5. Weights: `bw = exp(−(d/0.16)²)` (wide boundary belt), `bn = exp(−(d/0.06)²)` (narrow boundary).
6. Crust texture: transform `p` back into plate A's frame `p0 = rot(p, A.pole, −A.th)`, `off = 17*i1`;
   6 octaves: `f=1.3, am=1`; for `o=0..5`: `sum += am*noise(p0.x*f + 11.3o + 50 + off, p0.y*f + 7.7o + 50
   + off, p0.z*f + 3.1o + 50 + off)`, `tot += am`; then `am *= 0.52`, `f *= 2.05`. Texture value
   `tex = (sum/tot − 0.5)*1.6`.
7. Base levels: `base = A.cont ? 0.3 : −0.3`; `other = B.cont ? 0.3 : −0.3`.
8. Boundary uplift (`bw`, `bn`, `conv`), exactly:

   | case | condition | `tgt` | `inst` | `vol` | `bt` |
   |---|---|---:|---:|---:|---:|
   | continent–continent convergent | `conv>0.15 && A.cont && B.cont` | `+0.6·conv·bw` | 0 | 0 | 1 |
   | continent over ocean (A cont) | `conv>0.15 && A.cont` | `+0.5·conv·bw` | 0 | `conv·bw` | 1 |
   | ocean under continent (B cont) | `conv>0.15 && B.cont` | 0 | `−0.35·conv·bn` | 0 | 1 |
   | ocean–ocean convergent, `i1>i2` | `conv>0.15` else | `+0.55·conv·bn` | 0 | `conv·bn` | 1 |
   | ocean–ocean convergent, `i1<i2` | `conv>0.15` else | 0 | `−0.3·conv·bn` | 0 | 1 |
   | divergent, A continental | `conv<−0.15 && A.cont` | 0 | `+0.3·conv·bw` (negative) | `−0.5·conv·bn` | 2 |
   | divergent, A oceanic | `conv<−0.15 && !A.cont` | 0 | `−0.12·conv·bn` (positive) | `−0.5·conv·bn` | 2 |
   | transform/other | otherwise | 0 | 0 | 0 | 3 |

   (In the divergent row `vol = −0.5*conv*bn` is positive because `conv<0`. For ocean–ocean convergent, the
   code checks `A.cont` then `B.cont` first, so "else" requires both oceanic.)
9. Hotspots: for each `h` in `_hot`, `a = acos(clamp(h·p,−1,1))`; if `a < 0.2`:
   `g = exp(−(a/0.055)²)`; `tgt += 0.34*g`; `vol += 1.5*g`.
10. Uplift memory `U`: stored in A's plate frame at the closest cell `k0` to `p0`:
    `la0 = asin(clamp(p0.y,−1,1))`; `lo0 = atan2(p0.z, p0.x)` wrapped to `[0,2π)`;
    `k0 = min(H−1, floor(((π/2 − la0)/π)*H))*W + (floor((lo0/(2π))*W) % W)`.
    `U = A.U[k0]`; if `init` `U = tgt`; else if `tgt > U` `U += (tgt−U)*gUp`
    (`gUp = 1 − exp(−dt/20)`); else `U += (tgt−U)*(1 − exp(−dt*clamp(0.5 + rain[k]/800, 0.5, 2.5)/60))`
    (erosion faster in wet cells). Write `A.U[k0] = U`. Several cells can read/write the same `k0` within a
    build; iteration order is row-major `j` then `i` (see port note).
11. `rawBase[k] = base + (other−base)*0.5*exp(−d/0.07) + tex + inst + U`.
    `raw[k] = rawBase[k] + edit[k]`.
    `plate[k] = i1`; `bound[k] = bn > 0.45 ? bt : 0`; `volc[k] = vol`.
12. Accumulate weighted volcanism `vs += vol*cosLat[j]`, `va += cosLat[j]`.
13. After cells: `volcRaw = vs/va`;
    `p.volcanism = clamp((volcRaw/VOLC0)^0.6 * p.core, 0.02, 4)` with `VOLC0 = 0.045`.
    (For Earth-like seed 7 this lands near 1.)

**Terrain shape:** `_seaLevelElev` turns `raw` into metres `elev`. Every terrain edit must go through
`edit`→`raw` and then one of `keepSea()` / `setSeaLevel()` / `_seaLevelElev()` so heights, coast, rivers and
tides stay consistent. `buildTerrain` itself does not call `setSeaLevel`; `tectonics` and `generate` do.

### 2.3 Sea-level height mapping (`_seaLevelElev(fromIce)`, ~1304)

1. Sort all cells by `raw` ascending (`idx`, JS `Array.sort((a,b)=>raw[a]−raw[b])`; V8 sort is stable since
   ES2019; ties keep index order). `total = Σ_j cosLat[j]*W`; `target = clamp(p.ocean,0,1)*total`; walk sorted
   cells accumulating `cosLat[(idx[n]/W)|0]`; `level = raw[idx[n]]` at the first cell where `acc >= target`
   (if `p.ocean <= 0`: `level = raw[idx[0]] − 0.05`, so dry world's lowest basin is just above sea).
   `hi = raw[idx[N−1]]`, `lo = raw[idx[0]]`.
2. `prevLevel = this._level`; `this._level = level`.
3. Natural shore tracking `_levelRef`:
   - If `fromIce && _levelRef === undefined`: `_levelRef = prevLevel !== undefined ? prevLevel : level`.
   - Else if `!fromIce && _levelRef !== undefined`: `_levelRef = level`.
   - `ref = _levelRef === undefined ? level : _levelRef`; `shift = fromIce ? −(seaLevelM || 0) : 0`.
4. Heights per cell `e = raw[k]`:
   - If `e <= level`: `elev[k] = −min(1, (level−e)/max(1e−6, level−lo))^0.8 * 7000` (max 7000 m deep).
   - Else if `!fromIce || ref === level`: `elev[k] = ((e−level)/max(1e−6, hi−level))^2.2 * relief + 1`
     (land 1 m .. relief+1).
   - Else (ice-driven shore movement): if `e > ref`:
     `elev[k] = max(1, ((e−ref)/max(1e−6, hi−ref))^2.2 * relief + 1 + shift)`;
     else (old sea floor now above the new, lower `level`): `elev[k] = 1 + max(0, shift)*(e−level)/max(1e−6,
     ref−level)`. (Sea-floor laid bare becomes low wet mud between the new shore and old coast; does not
     stack extra ice-water feedback because `land0` marks it not eligible for ice-sheet area, see §6.3.)
5. `setSeaLevel(fromIce)` = `_seaLevelElev(fromIce)` → `routeRivers()` → `routeCurrents()` →
   `computeTides()` → `settleLife()`.
   - `settleLife()` zeroes land species/fungi cover in sea cells (`elev<=0`) and animals whose `land` flag
     disagrees with `elev>0` (land animals in sea or sea animals on land).
   - Default `setSeaLevel()` (UI ocean/relief, generate, comet, keepSea) passes `fromIce` falsy; when
     `_levelRef` is set it refreshes the natural shore.

### 2.4 Player terrain edits and quake

- **`terraform(k, amt)`** (called by UI `raise`/`lower` with `amt = ±0.1`, `moveland` with `∓0.15`):
  for `dj,di` in `−5..5` around `(kj,ki)` (latitude clipped, longitude wrapped):
  `edit[c] += amt * exp(−(di²+dj²)/6)`; `raw[c] = rawBase[c] + edit[c]`; then `keepSea()`.
  The Gaussian falls to ~1.5% at the 5-cell edge; a 11×11 cap.
- **`keepSea()`**: counts area with `raw <= _level` using `cosLat` weights; sets `p.ocean = o/a`; calls
  `setSeaLevel()` (natural shore redraw). **Quirk:** `_level` is the previous level; `keepSea` sets `p.ocean`
  to the current raw fraction at that level, then `_seaLevelElev` recomputes a possibly new level for that
  exact area fraction; repeated calls settle. `keepSea` is used by terraform, quake, non-icy impact.
- **`quake(k)`**: 3 jolts. Start `c=k`; for each `n=0..2`: for `dj,di` in `−3..3` around `c`
  (lat clipped, lon wrapped), `g = exp(−(di²+dj²)/5)`; `edit[x] += (rand()*2−1)*0.08*g`;
  `raw[x] = rawBase[x] + edit[x]`; every plant species `cover[x] *= 1 − 0.35*g`. Then jump
  `c = clamp(cj + round((rand()*2−1)*4), 0, H−1)*W + ((ci + round((rand()*2−1)*4) + W) % W)` (uses two
  more `rand()` draws). After 3 jolts: `keepSea()`; `note('An earthquake shook the land')`.
  It uses `this.rand()` (the planet's saved RNG), so quakes affect future stochastic rolls. UI cost 300
  energy. No direct test pins `quake`; add a golden vector in the C# port.
- **`artifacts`**: `artifacts` is a list of `{k, type}`. Valid `type`s (`ARTIFACTS` in `sim.js`):
  `heat`, `cool`, `co2up`, `co2dn`, `o2up`, `o2dn`, `mutup`, `mutdn`, `repup`, `repdn`, `shield`,
  `energy`, `peace`, `war`. `addArtifact(type, k)` rejects unknown types or a full list
  (`artifacts.length >= (maxArtifacts || 12)`) and calls `rebuildArtifacts()`. Planet code handles
  `heat/cool`, `mut*/rep*`, `co2*/o2*` and `shield`; `energy` is read by `powers.js` income (`0.1/step`
  base + `0.15/step` per energy artifact = `4.8` base + `7.2`/artifact per year); `peace`/`war` are read
  by `society.js` to bias peoples. `rebuildArtifacts()` clears `artHeat=0`, `artMut=1`, `artRep=1`; for
  each artifact over `dj,di = −9..9` (lat clipped, lon wrapped), `g = exp(−(di²+dj²)/14)`:
  `heat += 12*g`; `cool −= 12*g`; `mutup *= 1+4g`; `mutdn *= 1−0.9g`; `repup *= 1+1.5g`; `repdn *= 1−0.8g`.
  `artHeat[k]` adds directly to `Ts` in radiation and after transport (°C offset). `artMut/artRep`
  modulate life mutation/reproduction (life blueprint). `artifactsYear()` once per year:
  `co2up: co2 = min(500000, co2*1.04 + 2)`; `co2dn: max(1, co2*0.96)`; `o2up: min(40, o2+0.2)`;
  `o2dn: max(0, o2−0.2)`.
- **`veins`/`depositsAt`** (below) are read by peoples, not changed by planet code; a landslide/gift can set
  `veins[k]` to a mineral name.

### 2.5 Deposits (`depositsAt`, `depositsAtNow`) — geology-facing material map

- Cache: `key = floor((geoYears||0)/10000)*100000 + floor(year/25)`; when key changes, `_depC = new Array(N)`
  (holes allowed; `restore` preserves holes). `depositsAt(k)` returns cached or computes `depositsAtNow(k)`.
- For land (`e<=0` returns all zeros). Deterministic hashes from sin:
  `hh(salt) = |sin(k*12.9898 + seed*78.233 + salt*39.7)*43758.5453| % 1`;
  `reg(salt) = |sin(((i>>3) + 101*(j>>3))*7.123 + seed*3.77 + salt*11.3)*24634.6345| % 1`
  (8×8-tile provinces); `h0 = |sin(k*12.9898 + seed*78.233)*43758.5453| % 1`.
  `arc = (bound[k]===1) || (volc[k] > 0.3)`. `d = {copper:0,tin:0,iron:0,gold:0,coal:0,obsidian:0}`.
  - copper: `e>350 && h0 < 0.1 + (arc ? 0.08 : 0)` → `0.4 + 0.6*hh(1)`.
  - tin: if `reg(2) < 0.12`: `e>450 && hh(3)<0.15` → `0.4+0.6*hh(4)`; else if `flow>800 && hh(5)<0.12` →
    `0.3+0.3*hh(4)`.
  - iron: `e>150 && hh(6)<0.2` → `0.4+0.6*hh(7)`; else if `e<300 && rain>900 && Tmean<14 && hh(8)<0.25` →
    `0.25+0.25*hh(7)`.
  - gold: `reg(9)<0.25 && ((e>500 && hh(10)<0.05) || (flow>1500 && hh(11)<0.1))` → `0.3+0.7*hh(12)`.
  - coal: `20<e<500 && rain>500 && reg(13)<0.25 && hh(14)<0.3` → `0.4+0.6*hh(15)`.
  - obsidian: `volc>0.3 && hh(16)<0.2` → `0.5+0.5*hh(17)`.
  - If `veins[k]` names a valid key, set that key to `max(current, 0.8)`.
- `resourceAt(k)`: `null` if sea; else `d.copper ? 'ore' : e > 450 ? 'stone' : flow > 800 ? 'soil' : null`.
- Tests: no direct deposits test in `tests/` found by name; city/resource checks in society tests exercise
  it indirectly. Port as written; hashes use JS `Math.sin` and `%` semantics (positive). Keep double and
  the exact expression order if deposits drive saves or gameplay parity.

### 2.6 Geology tests and gaps

- `t_climate.js`, `t_icesea.js`, `ref_planets.js` exercise terrain, sea-level feedback and climate. No
  dedicated unit test pins plate boundary formulas, `buildTerrain` rebuild counts, `terraform`, `quake`,
  `depositsAtNow` or `keepSea` at the pin; treat those as code-read rules and add golden vectors when porting
  (§10). High-risk port spots: sort ties in `_seaLevelElev`, per-plate `U` write collisions, hash noise
  bit-exactness, and `Math.acos` clamp ordering.

---

## 3. Deep time

`geo` is the number of geological years applied per model year. `geo=0` disables tectonics, carbon cycle,
orbit drift, and natural impacts (weathering is still computed for display/stats; `weatherRate` is written
every year, but `co2/o2` do not change from weathering/carbon when `geo=0`). `geo>0`:
`tectonics`, `carbon`, `orbitDrift`, `naturalImpacts` (only if `geo>=1000`), industry/Mark (always when
present, independent of `geo`), artifactsYear (always). Order in a year-end stage list (§3.5) matters.

### 3.1 Tectonics (`tectonics`, ~1219)

- Requires `p.geo > 0`. `dM = p.geo / 1e6` (Myr applied this model year).
- `p.core *= exp(−dM/3600)`: e-fold time is 3,600 Myr. At `geo=1e6`, `dM=1` Myr/model year, so one model
  year multiplies core by `e^(−1/3600) = 0.999722`; after 10 model years (10 Myr) core is `0.99723`;
  after 100 model years (100 Myr) `0.9726`. Cooling is deliberately slow on this clock.
- For each plate `A`: `A.th += A.w * 0.6 * DEG * p.core * dM` degrees. With `w` in 0.4..1.0, at core=1 and
  `geo=1e6` (`dM=1` Myr/model year) plates turn 0.24..0.6° per Myr/model year (times post-decay core).
- `_pend += dM`; if `_pend * 0.6 * p.core >= 0.5` (uses post-decay `core` and post-increment `_pend`):
  `buildTerrain(_pend, false)`; `setSeaLevel()`; `_pend = 0`; `rebuilds++`.
- Rebuild frequency: at core≈1 the threshold is `_pend >= 0.5/(0.6*core) ≈ 0.833` Myr. At `geo=10`
  (`dM=0.00001` Myr/model year) that takes ~83,300 model years; at `geo=1e5` (`dM=0.1` Myr/yr) ~9 model
  years; at `geo=1e6` (`dM=1` Myr/yr) every model year while `core >= 0.833` (since `0.6*core*1 >= 0.5`).
  Because core cools slowly, a 1 Myr/yr world rebuilds most model years for hundreds of model years; once
  core < 0.833 a rebuild waits until `_pend` reaches `0.5/(0.6*core)` Myr (at 1 Myr added per model year,
  every `ceil(0.5/(0.6*core))` model years). On rebuild `_pend=0` and `rebuilds++`.
- `buildTerrain` uses current `this.rain[k]` for erosion and overwrites `p.volcanism` from the new plate
  edges. Because `carbon()` runs **before** `tectonics()` in the year's planet stage (§3.5), this year's
  `carbon()` uses the pre-build `p.volcanism`; the new `volcanism` and rebuilt terrain first affect
  `carbon()` in the next model year. Preserve this order.

### 3.2 Orbit drift and moons (`orbitDrift`, ~4994)

- Requires `p.geo > 0`. `moon = moonMass / max(0.2, moonDist)^3`; `stab = clamp(moon/0.6, 0, 1)`;
  `g = p.geo / 10000`.
- If `stab < 1`: `p.tilt = clamp(p.tilt + (rand()*2−1) * 2 * (1−stab) * min(3, sqrt(g)), 0, 85)` degrees
  (random walk; draws one `rand()` per model year while unstable). Earth-Moon (`moon=1`, `stab=1`) leaves
  tilt stable. Moonless (`moon=0`) random walk ±2*min(3,√g)°/yr; at `geo=1e6` `g=100`, step ±6° per model
  year until clamped 0..85.
- `d = 6.4e−5 * g * moon²`; if `d > 0`: `p.day = min(400, p.day + d)`; then `routeCurrents()` (wind belts and
  ocean drift depend on day length; note `hc` uses `day`, no other climate recompute until next step).
- Tilt changes affect next step's declination. Day changes do not change `C_OCEAN` (fixed 2e8) or
  `C_LAND`; on the next steps, N–S diffusion scales with `clamp(sqrt(day/24),0.35,2.5)`, the water-cycle
  wind width `hc` uses `day`, and `routeCurrents()` has already rerun for the new `day`.
  `month = 27.3*moonDist^1.5` days;
  `tiltStable` threshold `moon >= 0.6`. `tideStrength` includes `moon + extraTide + 0.46` (§6.5).
- Tests: R10 tilt 0 smallest seasonal swing, R11 tilt 80 largest swing and warm polar summer, R12 tidally
  locked hot/cold, R13 no moon vs moon tide 0.25–0.45×, R18 hot core more volcanism/rebuilds/CO2. No direct
  unit test pins `orbitDrift`; verify the formula with a golden vector in port.

### 3.3 Weathering and carbon–oxygen (`weathering`, `carbon`, ~5102)

**`weathering()`** (every year, even `geo=0`; stored `weatherRate`):
- For each land cell with `biome[k] !== 3` (ice sheet excluded):
  `w += cw * (0.4 + 0.6*min(1, veg*1.4)) * (rain²/(rain+1500)) / 250 * exp((clamp(Tmean,−40,60) − 15)/13.7)`
  with `cw = cosLat[j]`; `a = Σ cosLat[j]` over all cells.
- Return `(w/a/W0) * (max(1, co2)/280)^0.3`, `W0 = 0.5`. (Dimensionless relative rate; default Earth-like
  world ≈ 1 so it balances `volcanism ≈ 1`.) Called from `carbon()` after `endYear()` has computed the
  just-lived year's annual `rain` and `Tmean` and after `growPlants` has updated `veg`; `biome` is still
  the previous year's classification because `classify()` runs later in the same year-end. Inputs:
  new annual `rain`/`Tmean`, new `veg`, old `biome`.

**`carbon()`**:
1. `weatherRate = weathering()`.
2. If `!(p.geo > 0)` return (note `geoYears` is not advanced, no CO2/O2 change).
3. CO2:
   - If `p.geo >= 1e5` (100,000 and 1,000,000): `p.co2 = clamp(p.co2 * clamp(sqrt(p.volcanism /
     max(0.02, weatherRate)), 0.8, 1.25), 1, 500000)` (multiplicative ease toward balance, at most ±20/25%
     per model year).
   - Else (`geo < 1e5`, i.e. 10, 100, etc.): `d = p.geo * (280/300000) * (p.volcanism − weatherRate)`;
     `p.co2 = clamp(p.co2 + clamp(d, −0.15*p.co2, 0.15*p.co2 + 5), 1, 500000)`.
     (At `geo=10`: d = 0.009333*(volc−weather) ppm per model year; small.)
4. O2: `src = ((nppLand||0) + (nppSea||0)) / NPP0`, `NPP0=110`;
   `sink = (p.o2/21) * (0.6 + 0.4*p.volcanism)`;
   `p.o2 = clamp(p.o2 + clamp(((src − sink)*21*p.geo)/4e6, −1.5, 1.5), 0, 40)` percentage points.
   (At `geo=1e6`, change is clamped ±1.5%/yr; at `geo=10`, tiny.)
5. `geoYears += p.geo` (after rates; so `recordYear` / history sees incremented total; deposits cache keys
   use it).

### 3.4 Industry, forest clearing and smoke (peoples' mark)

**Industry burn (`sim.js _civilPre`, ~3166):** called each year inside `growCivil` (after towns/culture).
For each animal lineage `a` with `a.skills.industry` and `!a.skills.clean`:
- Sum `heads` and `coal` over settlements `st.sp===a.id`, where coal counts if `st.res.coal>0` or
  `st.stock.coal>0.3`; `coalShare = heads>0 ? coal/heads : 0`; `yrs = max(1, p.geo)`.
- `ramp = min(1, ((geoYears||0) − industry.geo + (year − industry.year) + 1)/200)`.
- `rate = min(12, 10*heads/100000) * ramp * (0.35 + 0.65*coalShare)` (GtC/yr).
- `burn = min(fossil, rate*yrs)`; if >0: `fossil -= burn`; `burned += burn`; `emitRate += burn/yrs`;
  unless `OFF.emissions`, `p.co2 = clamp(p.co2 + (burn/GTC_PER_PPM)*(yrs<=100 ? 0.45 : 0.2), 1, 500000)`.
  `GTC_PER_PPM = 2.12` GtC per ppm. `fossil` starts 3000 GtC. At `geo=0`, `yrs=max(1,0)=1`, burn still
  runs at 1 year's rate. `emitRate` is GtC/yr and is also used by Mark smoke. `burned` is cumulative.
- If the lineage learns `clean`, it stops burning; the remaining `fossil` stays.
- Tests: `knockouts.js` K12 (burned carbon → CO2 → T → ice → sea → coastal towns) and K13 (player);
  `tests/t_towns.js` mentions industry ranks but does not exercise the burn path. No test file calls
  `Mark.year`/`Mark.card` directly at this pin; add Mark golden tests in the C# port.

**Mark (`mark.js`), once per year after town life:**
- If `Mark.OFF.all` or no settlements: return. If no farming settlement and no `P.mark`: return.
  `mk = P.mark || {c:0,tot:0,ppm:0,f:0,sea:P.seaLevelM||0,n:{}}`; `K = P.markStrong ? 4 : 1`.
- **Cleared forest:** for each farming settlement `st` with `prev = mk.n[st.id]`:
  if `prev !== undefined && now > prev`: `g = ((now−prev)*T_PER_HEAD*(0.15 + 0.85*wooded(P,st.k))*K)/1e9`
  GtC (`T_PER_HEAD=25` tC per new mouth; `wooded` = mean over st cell + 4 orthogonal neighbours of
  `min(1, Σ cover_i for species with g.h > 0.35)`, skipping sea; 0 if no land neighbours). Add to `mk.c` and
  `mk.tot`. `mk.n = seen` (only farming settlements' current sizes). When `mk.c >= 2.12`: `whole =
  floor(mk.c/2.12)`; `mk.c -= whole*2.12`; `add = whole*AIRBORNE` (`0.45`); `p.co2 = min(500000,
  p.co2+add)`; `mk.ppm += add` (rounded to 2 decimals in `mk.ppm`); note "Forests cleared ... added about X
  ppm CO2". Whole-ppm quantization means tiny settlements change nothing.
- **Smoke:** `metalHeads = Σ sizes of settlements whose lineage has skills.metal`;
  `f = (0.1*emitRate + 0.02*(metalHeads/1e6)) * K`; `mk.f = f >= 0.05 ? round(f*100)/100 : 0` (W/m²);
  `greenhouse()` subtracts `mk.f` every step (solar dimming via longwave offset; see §5.1).
- **Rising sea response:** `rise = (seaLevelM||0) − mk.sea`; if `rise >= 4`: `mk.sea = seaLevelM`; run
  `flood(P,S,rise,byId,K)`: risk = `2*rise+10` m above current sea; for each coastal settlement
  (`orthogonal sea neighbour`) of a land people with language: record a ledger flood entry; towns with
  `elev <= risk`: if tier>=1, size>=400, has shelter+farming → raise dike by `ceil(rise*(K>1?1.1:1.5))`,
  capped 30 m; else move `round(size*(K>1?0.5:0.25))` people to nearest higher town of same people if one
  exists (`elev > risk`), otherwise record "nowhere higher to go". Dikes let towns stand below sea level
  (used by society/town population code). `mk.sea` only rises when a rise ≥4 is recorded, so a fall and
  return to an old high is not a new flood.
- `Mark.card(P)` returns `{cleared:mk.tot, ppm:mk.ppm, smoke:mk.f, strong:!!P.markStrong, dikes: count of
  settlements with dike}` for UI. `P.mark` is saved via planet snapshot (all instance fields).
- Tests: no test file at this pin calls `Mark.year`/`Mark.card` directly; `knockouts.js` K12 covers the
  industry burn → CO2 → T → ice → sea → coastal-town chain, with `S.OFF.emissions` as the control. Mark is
  switched off only by `Mark.OFF.all`; `OFF.emissions` gates only the industry CO2 write. Add direct Mark
  golden tests in the C# port.

### 3.5 Year-end order (`_yearStages`, version 61; off-page `_yearStages60` same physics)

`endYear()` runs after the 48th step's climate:
1. Compute annual `Tmean/Tmin/Tmax/rain` from `_acc*`, reset accumulators (`_mn=1e9`, `_mx=−1e9`).
2. `year += yearStep()`. If a previous year's `_job` is still pending, finish it (`flushYear`).
3. If `succ` exists, `succession()` (may introduce new lineages; weather/plant dependence waits for next
   year). New lineage states are built before this year's stages.
4. Build stage list and run (sliced page: one stage per step; non-sliced: all in this call):
   - `growPlants` (plant growth/evolution; writes `veg, plantTot, npp, nppLand, nppSea, plank, plantCover`)
   - `growFungi` (fungi effects: `fRot`, etc.)
   - `growMinds` for each animal lineage (as needed)
   - `growAnimals`
   - set `a.air = o2*max(0.003,P)/100`; `growCulture()`; `growSettlements()`
   - `growCivil` (town life, including `_civilPre` industry burn)
   - **planet block, in this exact order:** `rivers()`; `carbon()`; `artifactsYear()`; `naturalImpacts()`;
     `orbitDrift()`; `tectonics()`
   - `classify()`
   - `iceSeaA()`; if sea moves: `_seaLevelElev(true)` → `routeRivers()` → `routeCurrents()` →
     `computeTides()` + `settleLife()` → (after all rebuilds) `iceSeaB()`; set `_seaMove` to skip when no move
   - delete `_seaMove`; `computeStats()`; `recordYear()`
5. `recordYear()` pushes `{y: year−yearStep(), geo: geoYears, T: meanT (1 dp), ice (3 dp), rain, landRain,
   plants, pop, co2, sea: seaLevelM, dust, ...}` keeping last 40 into `hist`; saved.

Order traps for port: (a) `rivers()` writes `flow` before `carbon()`/`iceSea`/`tectonics`; if ice sea moves,
`routeRivers()` is called mid-stages and next year's `rivers()` recomputes flow; (b) `carbon()` uses
`p.volcanism` from before this year's `tectonics` rebuild, and `tectonics()` decays `p.core` after
`carbon()` (`carbon()` itself never reads `core`; next year's `volcanism` reflects the rebuilt plates and
core); (c) `classify()` before `iceSeaA` uses the just-lived year's stats; `iceSeaB` reclassifies after
shore moves; (d) `recordYear` runs after `computeStats`.

---

## 4. Climate engine (`step`, ~1384)

`step()` handles half-steps if sliced (see §0.2). A normal step does, in order:
(0) finish one stage/slice of last year's pending work if `_job.length`, then
(1) radiation, (2) heat transport + `Ts`, (3) water cycle, (4) clouds/stats + increment `step_` and call
`spinYear()`/`endYear()` at `step_%48===0`.

### 4.1 Season, declination, flux and insolation

- `frac = (step_ % 48)/48`; `L = 2π*frac` (0 = northern spring equinox; `L=π/2` = northern summer
  solstice; `L=π` = autumn equinox; `L=3π/2` = winter solstice).
- `decl = asin(sin(tilt*DEG) * sin(L))` (radians, max |decl| = tilt).
- `S = p.solar * (1 + p.ecc*cos(L − 283°))^2 * (1 − 0.25*dust)`. Perihelion at `L=283°` (~Jan 3, shortly
  after northern winter solstice); `S` includes orbital eccentricity and dust dimming. Then `dust *= 0.985`
  immediately (**before** this step used in next step; one-step decay).
- `P = max(0.003, p.pressure)`.
- Daily-mean TOA insolation at latitude `latDeg`:
  `φ = latDeg*DEG`; `c = −tan(φ)*tan(decl)`; `h0 = c >= 1 ? 0 : c <= −1 ? π : acos(c)`;
  `Q0 = max(0, (S/π)*(h0*sin(φ)*sin(decl) + cos(φ)*cos(decl)*sin(h0)))` W/m².
- `locked = 1`: ignore `Q0`; `Q = S * max(0, cos(lat) * cos(((i+0.5)/W − 0.5)*2π))`. Longitude 0 (cell
  centres near `i` for `(i+0.5)/W=0.5`) faces the sun; night side exactly 0. Note local solar zenith is
  computed with `cos(lat)` (not `cosLat` array but same value) and cos of longitude offset, so poles get 0
  even on day side. `hc=90` in water cycle; `wind` belt single cell.
- Test pins: `ref_planets` R10 (tilt 0 smallest swing), R11 (tilt 80 largest swing, warm polar summer),
  R12 (locked hot/cold), R1/R7/R8/R9/R14–R17; `v_m1_l02_preview.js` checks body flux/tilt/seed claims;
  `v_panel.js` locks/unlocks and albedo feedback.

### 4.2 Radiation and surface energy balance

Constants: `OLR0 = 200` W/m²; `B = 2.09` W/m²/K; cooling slope; `TROPIC_CLOUD = 0` (disabled);
`ET_COOL = 14` W/m²; `DIFF = 0.4`.

For each cell `k`:
- `land = elev[k] > 0`.
- Surface temp used for albedo/ice/ET in this first pass:
  `ts = T[k] − (land ? 6.5*elev[k]/1000 : 0) + artHeat[k]` (lapse 6.5 °C/km; `artHeat` °C offset).
- Surface albedo `as`, ice `ice`, evaporative cooling `et`:
  - Land:
    - `ice = sstep(0, −12, ts) * clamp(rain[k]/120, 0.1, 1)` (snow/ice fraction; 0 at ts≥0°C, 1 at
      ts≤−12°C, smoothstep; dry land capped ≥0.1 factor).
    - `sa = surfaceAlbedo === undefined ? 1 : p.surfaceAlbedo`.
    - `bare = (0.31 − 0.085*veg[k]) * sa`; if `land0 && !land0[k]` (recently exposed sea floor), cap
      `bare = min(bare, 0.16*sa)` (wet mud).
    - `as = bare + (0.58 − 0.1*veg[k] − bare) * ice` (snow-covered land between ~0.58 at veg=0 and ~0.48 at
      veg=1; bare plant cover 0.31→0.225).
    - `et = ET_COOL * veg[k] * clamp(rain[k]/700, 0, 1) * clamp(ts/15, 0, 1) * (1 − ice) * liquidAir`
      (`liquidAir = P > 0.006 ? clamp(P/0.3,0,1) : 0`; plants need air to transpire).
  - Sea:
    - `ice = sstep(−2, −5, ts)` (sea ice starts near −2°C, full by −5°C).
    - `as = 0.07*sa + (0.5 − 0.07*sa)*ice` (open sea 0.07; sea ice 0.5; `sa` scales open sea only).
  Write `ice[k] = ice`.
- Cloud + Rayleigh shortwave albedo:
  `ac = clamp(cloud[k]*cloudAlbedo*(1 + TROPIC_CLOUD*sstep(16,28,ts)) + rayleigh, 0, 0.9)`;
  `rayleigh = clamp(0.02*P, 0, 0.25)`; with `TROPIC_CLOUD=0` the storm-cloud term is zero.
- Total TOA albedo `al = 1 − (1−ac)*(1−as)`; `albedo[k] = al`.
- Absorbed shortwave `asr = Q*(1 − al)`; accumulate `sumQ += Q*cosLat[j]`, `sumASR += asr*cosLat[j]`.
- Heat capacity: `C_LAND = 1.6e7 + 1.0e7*min(P,10)` J/m²/K (ground + air above; Earth P=1 → 2.6e7);
  `C_OCEAN = 2.0e8 * (_spin || 1)` J/m²/K (mixed layer; during spin-up ×0.25).
- Outgoing longwave baseline `A = OLR0 − greenhouse() − 3*(core − 1)` (greenhouse in §5.1; hotter core adds
  `−3*(core−1)` so less OLR → warmer by a little); cloud longwave adjustment
  `a = A − 18*(cloud[k] − 0.6)` (above 60% cloud emits less OLR, i.e. warms; below 60% emits more).
- Implicit update: `T[k] = (T[k] + (DT/C)*(asr − a − et)) / (1 + DT*B/C)`.
  (Backward Euler on `B*T`; `et` is a direct cooling flux in W/m².)
- At end of step: `planetAlbedo = sumQ > 0 ? 1 − sumASR/sumQ : 0`.
- Tests: `t_climate` (seed 7 after 10 y in quick tier or 30 y in full: area-weighted mean 9–18°C;
  independent ice share `ice[]>0.5` 2–25%; equator–pole gradient 20–70°C; `frozen` fixture >5°C colder and
  `hothouse` fixture >5°C warmer than the Earth-like run), `ref_planets` R1 (Earth-like T 12–16°C, ice
  6–16%, equator 24–30°C, rain 800–1200 mm, swing 8–30°C, steady sea years 90–120), R3 no atmosphere,
  R4 thick CO2, R5 dry, R6 water world, R7 dim sun, R8 bright sun, R9 doubled CO2 (+1.5–4.5°C, polar
  amplification, less ice, sea not lower), R14 albedo ice age, R15 snowball thaw hysteresis, R16 dust
  winter, R17 no life, R18 hot core, R19/R20 determinism/save; `v_panel` albedo→colder→ice→sea fall;
  `t_icesea` default bit-identical to old env under the qualified runtime.

### 4.3 Heat transport and surface temperature (`step` part 2)

**A. North–south diffusion (implicit, per longitude column):**
- `dphi = π/H`; `Dk = DIFF * P^0.6 * clamp(sqrt(day/24), 0.35, 2.5) / dphi²`.
- `Carr[k]` / `iCarr[k]` = heat capacity and its inverse per cell, computed once per step with current
  `elev` (`C_LAND`/`C_OCEAN` using current `_spin`).
- For each longitude `i`, solve the tridiagonal system over `j=0..H−1` (Thomas algorithm):
  `r = Dk*DT/(C[j]*cosLat[j])`;
  `a = j>0 ? −r*cosEdge[j] : 0` (north coefficient), `c = j<H−1 ? −r*cosEdge[j+1] : 0` (south),
  `b = 1 − a − c`; forward elimination with `cp[j] = c/m`, `dp[j] = (T[j] − a*dp[j−1])/m` (`m = b −
  a*cp[j−1]`); back-substitute from `j=H−1` down. Zero flux at poles via `cosEdge=0`.
- `cosEdge` factor in `r` is cell-edge cosine; `Dk` already divided by `dphi²`.

**B. East–west air mixing (4 passes):**
- `airMix = min(1, P^0.6)`; `tropMix[j] = 1 + 2*exp(−(lat[j]/22)²)` (tropics mix up to 3×; cached as
  `_tropMix`).
- Each pass: copy `tmp.set(T)`; for each row `j`: `rowF = 0.3*airMix*tropMix[j]`;
  for each `i`: `k = row+i`, `ke = row + ((i+1)%W)`;
  `f = (rowF/(iC[k]+iC[ke])) * (tmp[ke]−tmp[k])`; `T[k] += f*iC[k]`; `T[ke] -= f*iC[ke]`.
  (Pairwise conserving east-west exchange; uses `tmp` snapshot per pass, wrap at dateline.)

**C. Ocean currents (one pass using `tmp` snapshot of post-mixing T):**
- `tmp.set(T)`.
- For each sea cell (`elev<=0`) and each row:
  `open = 1 − ice[k]` (ice from radiation step); `v = curV[k]`.
  - Meridional: if `v != 0`: `eq = lat[j] > 0 ? 1 : −1`; `js = clamp(j + (v>0 ? eq : −eq), 0, H−1)`;
    `ks = js*W + i`; if `elev[ks] <= 0`: `T[k] += 0.45 * min(1, |v|) * open * (tmp[ks]−tmp[k])`.
    (`v>0` = poleward: northern source is `j+1` equatorward, southern source `j−1` equatorward; `v<0` =
    equatorward: source is higher latitude.)
  - Zonal: `u = curU[j]`; `ku = j*W + ((i − u + W) % W)`; if `elev[ku] <= 0`:
    `T[k] += 0.2 * open * (tmp[ku] − tmp[k])` (drift from upwind; `u=+1` eastward source is west).
  - Upwelling cooling: `T[k] -= 0.02 * upwell[k] * open` (per step, °C).
- Then recompute `Ts[k] = T[k] − (land ? 6.5*elev[k]/1000 : 0) + artHeat[k]` for all cells. This is the
  `Ts` used by water cycle and annual stats.
- No explicit atmospheric latent/sensible heat transport beyond the moisture advection/ET; no pressure
  gradient winds except wind belts for moisture and currents.
- Tests: `t_climate` gradient, R1 polar/equator, R2 rain belts, R7/R8/R9/R14/R15, `t_halfsteps`
  exact order (`_jobStep` climate split), `t_determinism`.

### 4.4 Water cycle (`step` part 3)

Substep `SUB = 8` per climate step; `rstep` zeroed each step.

- `liquid = P > 0.006 ? clamp(P/0.3, 0.1, 1) : 0` (water can exist as liquid at all; 0 for vacuum/thin
  `<0.006 atm`; ramps 0.1..1 by 0.3 atm).
- `itcz = clamp(0.55*decl/DEG, −35, 35)` degrees (ITCZ follows the sun, capped ±35°).
- `q` Float32 column moisture (mm); initial 15. `hc = locked ? 90 : clamp(30*sqrt(day/24), 8, 90)` degrees
  (one circulation cell width; Earth 30°).
- Saturation `ws[k] = 30 * exp(0.064*(clamp(Ts[k],−60,55) − 15))` mm (at 15°C=30 mm; ~6.5%/°C).
- Global evaporation scaling `tg = stats.meanT` (previous year's; 15 if absent/non-finite);
  `evK = clamp(exp(−0.06*(tg − 15)), 0.25, 2)` (damps evaporation as planet warms so global rain rises
  ~3%/°C, not ~6.5%/°C).
- `rRate = p.rainRate || 1`; `rSq = sqrt(p.rainArea || 1)`.

For each substep `s = 0..7`:
1. `tmp.set(q)` (moisture at start of substep).
2. For each row `j`:
   - `rel = lat[j] − itcz`, `a = |rel|`, `sg = rel >= 0 ? 1 : −1`.
   - `band = floor(min(a, 89.9)/hc)`; `u = band % 2 === 0 ? −1 : 1` (even = trades/polar easterlies:
     westward; odd = westerlies: eastward); `v = band % 2 === 0 ? −sg : sg` (toward the ITCZ for trades;
     toward the pole for westerlies). On `s===0`, store `windU[j]=u`, `windV[j]=v`.
   - Moisture source row for north–south advection: `jv = (s % 3 === 0) ? clamp(j + v, 0, H−1) : j`
     (advects only on substeps 0, 3, 6; `j` increases southward, so `jv` is the upwind row). North of
     the ITCZ (`rel>0`, `sg=+1`): trades (even band) have `v=−1`, so the source is `j−1` (poleward) and
     the air moves equatorward toward the ITCZ; westerlies (odd band) have `v=+1`, so the source is
     `j+1` (equatorward) and the air moves poleward. South of the ITCZ (`sg=−1`) the same rules mirror.
   - `wI = max(5, 8*hc/30)`; `eff = 0.05 + 0.62*exp(−(a/wI)²)` (ITCZ/wet belt); `sink = 1`.
   - For `n=0..3`: `cs = (0.83 + 2n)*hc`, `cf = (1.67 + 2n)*hc`.
     If `cs < 92`: `sink −= 0.85*exp(−((a−cs)/(0.3hc))²)` (dry subtropical belts; floored at 0.1).
     If `cf < 88`: `eff += STORM*exp(−((a−cf)/(0.43hc))²)` (`STORM = 0.6`, storm tracks).
   - `sink = max(0.1, sink)`.
   - If `rainArea !== undefined && rainArea !== 1`:
     `sink = clamp(1 − (1−sink)*(1/rainArea)^0.8, 0.05, 1)` (larger rainArea = less dry subtropics).
   - `es = eff*sink`; `ev0 = 0.2*evK`.
   - For each `i`:
     - `k = j*W+i`; `ku = jv*W + ((i − u + W) % W)` (upwind cell: for westward trades `u=−1` so `i+1`
       east; for eastward westerlies `i−1` west).
     - `w = 0.75*tmp[ku] + 0.25*tmp[k]` (advected + local moisture); `wsat = ws[k]`; `ek = elev[k]`;
       `land = ek > 0`; `rh = clamp(w/wsat, 0, 1.5)` (relative humidity cap 150%).
     - **Evaporation:** `ev = ev0*wsat*max(0, 1−rh)*liquid`.
       - Land: `so = soil[k]`; `ev *= 0.75*so*(0.4 + 0.6*veg[k])*(1 − ice[k])`;
         `ev = min(ev, so*150)`; `soil[k] = so − ev/150` (soil loses `ev/150` fraction; 150 mm = bucket).
       - Sea: `ev *= 1 − ice[k]`.
       - `w += ev`.
     - **Precipitation:**
       - `hu = max(0, elev[ku])`; `hk = max(0, ek)`;
         `oro = hk > hu ? 1 + min(4, (hk−hu)/350) : 1/(1 + (hu−hk)/500)` (orographic lift upwind→cell;
         rainshadow descent factor; sea level treated 0).
       - `f = es * oro * 0.5 * rRate * min(1, (w/wsat)*1.6*rSq)` (fraction rained out; base 0.5 factor).
       - `pr = w * clamp(f, 0, 0.9)`; if `w − pr > wsat`: `pr = w − wsat` (clamp to saturation excess).
       - `w −= pr`; `q[k] = w`; `rstep[k] += pr`; if land: `soil[k] = clamp(soil[k] + pr/150, 0, 1)`.
       - (Soil starts 0.5 at generate; sea soil is not used except soil array still stores; only land
         evaporation/precip modify it.)
     - Note `w` is always in mm column water; rain per substep `pr` adds directly to annual `rstep` (mm);
       there is no explicit `DT` scaling in water cycle — the 48 steps sum to annual mm by calibration.
3. Moisture `q` wraps longitude through `ku`; no explicit soil runoff here (rivers are computed annually
   from rain, §6.4).
- Initial `q=15`, `soil=0.5`; spin-up 3 years; climate is fast/slow as measured by `t_climate`.

### 4.5 Clouds, running rain and yearly statistics (`step` part 4)

For each cell:
- `lq = min(1, liquid*1.2)` (no clouds below ~0.005 atm).
- `ct = clamp(0.2 + 0.42*clamp(q/ws,0,1) + 0.38*(1 − exp(−rstep/22)), 0, 0.95) * lq`.
  (20% baseline + humidity + recent rain; capped 95%; zero in vacuum.)
- `cloud[k] += 0.3*(ct − cloud[k])` (exponential smoothing toward target each step; uses `q` after
  water cycle).
- `rain[k] += (rstep[k]*48 − rain[k]) * (2/48)` (running annualized estimate; smoothed with weight 1/24).
  At year end `rain[k]` is overwritten with exact `_accR[k] = Σ_48 rstep`.
- Accumulate `_accT[k] += Ts[k]`; `_accR[k] += rstep[k]`; update `_mn[k] = min(_mn,Ts)`,
  `_mx[k] = max(_mx,Ts)`.
- After all cells: `planetAlbedo = sumQ > 0 ? 1 − sumASR/sumQ : 0`.
- `step_++`; if `step_ % 48 === 0`: `spinYear()` if `_spin` else `endYear()`.

### 4.6 Spin-up (`spinUp`, `spinYear`)

Covered in §1.4: 144 steps with `_spin=0.25`, annual aggregation each 48 steps, `step_` reset to 0; no
geology/life years during spin-up except `growPlants(true)` if species already exist (only with
`OFF_SUCCESSION`/special seeds). `computeStats()` runs each spin year, so greenhouse `tg` updates with
spin-up climate (`T` feedback). After restore, no spin-up; saved `step_`, `T`, `Tmin/Tmax`, accumulators are
restored exactly.

### 4.7 Temperature, pressure and moisture edge cases

- `pressure` enters `P=max(0.003,p.pressure)` for climate and water. `stats.pO2` uses raw
  `p.pressure*p.o2/100`; `animals[].air` clamps with `max(0.003, p.pressure)`. UI min is 0.01 atm; a save
  may carry a lower value and `P` floors it.
- At `P<=0.006 atm`, `liquid=0`, `liquidAir=0`; the water cycle still advects and rains: `ev=0` so
  `w=0.75*tmp upwind`; initial q=15 persists/advects; precipitation can still fall until q depletes; clouds
  `lq=0`; sea ice still forms from `T`. `ref_planets` R3 "No atmosphere" runs `pressure:0.01, 30 years`;
  its comment records that water can still be liquid below about 7 °C at 0.01 bar, so seas stay and damp
  the coasts; keep the exact `P > 0.006` threshold.
- `T` vs `Ts`: `T` is sea-level-equivalent balanced temperature; `Ts` is what all surface/vegetation
  processes and `Tmin/Tmax/Tmean` use; elevated land cools 6.5°C/km; ocean elevation ~0 so `Ts≈T` for sea;
  `artHeat` applies to `Ts` only, recorded in stats; `T` still transports it indirectly next step because
  radiation uses `ts` only for albedo/ice/ET, while energy balance uses `T` and `asr`; `et` sees `ts`; no
  `artHeat` in `T` energy budget directly.
- `cloud` affects radiation (cloud albedo and longwave) from previous step's end; then water cycle q uses
  `Ts`; cloud update after water cycle. Order is exact.
- `rain` during a year is a blend of previous year's annual rain and current steps, used by radiation
  (snow fraction via `rain/120` and ET via `rain/700`), so rain feedback within a year is smoothed. At the
  start of `endYear()` (after the 48th step) annual `rain/Tmean/Tmin/Tmax` are computed from `_acc*` and
  `rain` is overwritten with the exact annual total; then the stages run. `rivers()` and `weathering()`
  use this new annual `rain` and new `Tmean`; `weathering()` also sees the new `veg` (plants ran earlier)
  and the previous year's `biome`; `iceSeaA()` uses the new `Tmax`.

### 4.8 Biomes (`classify`, ~5136) and stats (`computeStats`, ~5155)

`classify()` per cell, using `e=elev`, `tm=Tmean`, `tx=Tmax`, `r=rain`:
1. Sea (`e <= 0`): `tx < −2 || tm < −6` → `2` (Sea ice); else `e > −900` → `1` (Shallow sea); else `0`
   (Deep ocean). (`e` in metres relative to sea level; shelf shallower than 900 m = shallow.)
2. Land:
   - `tm > 48` → `14` Scorched rock.
   - `tx < 1` → `r > 60 ? 3` Ice sheet : `6` Cold desert.
   - `tx < 10` → `4` Tundra.
   - `tm < 4` → `r > 220 ? 5` Taiga : `6` Cold desert.
   - `tm < 19` → `r<230` Cold desert(6); `<520` Steppe(7); `<1500` Temperate forest(8); else Temperate
     rainforest(9).
   - else (`tm >= 19`): `r<250` Hot desert(10); `<800` Savanna(11); `<1800` Tropical forest(12); else
     Rainforest(13).
3. Barren override: if land (`e>0`) and `b!==3 && b!==14` and `year >= 1` and `plantTot[k] < 0.05` →
   `15` Barren ground. (At year 0 no barren override.)
All boundary comparisons are strict `<`/`>` as written; thresholds in °C and mm/yr. `biome` is used for
display, `stats.ice` and the weathering skip `biome===3`; plant suitability is computed separately by
`computeSuit` from the climate maps (life blueprint). Do not derive `ice` from biome; radiation computes
`ice[]` independently.

**`computeStats()`** (area weighted with `cosLat`; uses `Tmean`, `rain`, `cloud`, `biome`, etc.):
- `a = Σ cosLat`; `meanT = Σ w*Tmean/a`; `ocean = Σ_sea w/a`; `ice = Σ_{biome 2 or 3} w/a` (only sea ice +
  land ice-sheet biomes, not `ice[]` average and not cold-desert snow); `rain = Σ w*rain/a`;
  `cloud = Σ w*cloud/a`; `albedo = planetAlbedo`;
- land (`elev>0`): `la = Σ_land w`; `landT = Σ_land w*Tmean/la`; `landRain = Σ_land w*rain/la`;
  `habitable = Σ_land w * [Tmean>0 && Tmean<32 && rain>250] / la` (0 if no land); `plantCover` from
  `_plantsTail` (area fraction × cover, normalized by land area).
- `minT = min_k Tmin[k]`; `maxT = max_k Tmax[k]` (global extrema over cells; not weighted).
- `pO2 = p.pressure * p.o2 / 100`; `greenhouse = this.greenhouse()`. While `computeStats()` builds the
  new object, `this.stats` is still the previous stats object, so `greenhouse()` inside this call uses the
  previous year's `meanT`; `stats.greenhouse` is therefore one year behind `stats.meanT`. `tide =
  tideMean||0`; `tideMax = tideMax||0`.
- `month = 27.3 * max(0.2, moonDist)^1.5` days (Earth-Moon = 27.3 d); `tiltStable = moonMass /
  max(0.2,moonDist)^3 >= 0.6`.
- counts: nSpecies, extinct, nAnimals, nCultures (animals with skills keys), nSettlements, ...; `emitRate`,
  `burned`, `fossil`; `nppLand`, `nppSea`, `bioTotal`, `life`; `core`; `magnetic = core>0.45 && day<150`;
  `bigRiver`; `weathering = weatherRate||0`; `geoYears`; `forgotten`; etc.
- `balanced = (ocean > 0.05) && (meanT > −10) && (meanT < 45) && (p.pressure >= 0.2) && (p.pressure <= 6)`
  (design-era loose safety flag; not the slice-1 target).
- Stats object also has `year`-derived fields, unseen counts, society summary, etc. `stats` is an own
  object, so `snapshot()` copies it and `restore()` assigns it. On restore no `computeStats()` runs before
  the first steps, so the restored `stats.meanT` feeds `greenhouse()` until the next year-end; preserve.

---

## 5. Air rules at a glance

### 5.1 Greenhouse offset (`greenhouse`, ~1370)

Called every radiation pass and in `computeStats()`:
- `P = max(0.003, p.pressure)`.
- CO2: `co2_term = 5.35 * ln((p.co2 * P + 1) / 281)` W/m². Uses column amount `co2_ppm * P_atm`, not ppm
  alone; at default 280 ppm, P=1 → 5.35*ln(281/281)=0. At 560 ppm/1 atm → 5.35*ln(561/281)=3.70 W/m²;
  at 280 ppm/2 atm → the same 3.70 W/m² (same column amount).
- CH4: `ch4_term = 0.036 * (sqrt(p.ch4*1000) − sqrt(700))` W/m². At 0.7 ppm → 0; at 0.01 ppm → −0.84; at
  100 ppm → +10.43; at 1000 ppm → +35.05 (sqrt(1e6)=1000; sqrt(700)=26.46; ×0.036).
  **Quirk:** methane term does not multiply by pressure; `press` term already handles total air column.
- Pressure: `press_term = 24 * ln(P)` W/m² (negative for thin air, 0 at 1 atm, +55 at 10 atm).
- Moist greenhouse: `tg = (stats && isFinite(stats.meanT)) ? stats.meanT : 15`;
  `wet = clamp(p.ocean*3, 0, 1) * (P > 0.006 ? clamp(P/0.3, 0, 1) : 0)`;
  `moist = wet * min(160, 1.4*max(0, tg−25)*(1 + max(0, tg−25)/40))`.
  Zero at meanT≤25°C; grows superlinearly above 25°C, capped 160 W/m², needs open water and ≥0.006 atm
  (ramps full at 0.3 atm); uses **previous** stats `meanT` (one-year lag).
- Smoke: `−(mark ? mark.f : 0)` W/m² (Mark once-year smoke; see §3.4).
- Return `co2_term + ch4_term + press_term + moist − smoke`.
- No water-vapour feedback outside `moist`; no clouds feedback in `greenhouse()` (cloud longwave handled
  by `−18*(cloud−0.6)` in radiation; cloud shortwave by `ac`). `CH4` has no decay despite UI text.
- `p.co2` changes through UI/`set`, artifacts (`*1.04+2` / `*0.96` per year), weathering/carbon, industry
  and Mark. `p.ch4` changes only through UI/`set` or a save edit: artifacts do not touch it and there is
  no natural methane source, sink or decay in the sim.

### 5.2 Oxygen (`p.o2`)

- Stored percent by volume 0..40. `stats.pO2 = p.pressure * p.o2 / 100` (uses raw `p.pressure`, not the
  clamped `P`); animals' `air = p.o2 * max(0.003, p.pressure) / 100`.
- Sources/sinks only in `carbon()` when `geo>0`: `src = (nppLand+nppSea)/110`; `sink = (o2/21)*(0.6 +
  0.4*volcanism)`; `Δo2 = clamp((src−sink)*21*geo/4e6, −1.5, +1.5)` percentage points; clamp 0..40.
- Artifacts `o2up/o2dn`: ±0.2 % per year; clamp 0..40.
- No fire/combustion feedback in planet code besides life `fire` suitability: plants' `fire` factor
  (in `sim.js` planting) reduces tree suitability when `o2>25`: `fire = sp.tree && o2>25 ? 1 −
  clamp((o2−25)/10, 0, 0.8) : 1` (life blueprint owns this; planet exposes `p.o2`). No lightning/wildfire
  model in planet.
- No pressure change from O2/CO2; `p.pressure` is an input slider, not derived from gas masses. Nothing in
  the yearly stages, artifacts or deep time changes `pressure`; only UI/`set` or a save edit does. This is
  a deliberate game simplification.

### 5.3 Cloud/albedo interactions (air side)

- Cloud fraction is produced by water cycle (`ct` from humidity + rain, `lq` needs `liquid`) and smoothed;
  its shortwave albedo is `cloud*cloudAlbedo` (default 0.24) + Rayleigh `clamp(0.02P,0,0.25)`, capped total
  cloud+Rayleigh `ac` at 0.9; longwave effect `−18*(cloud−0.6)` added to outgoing baseline (reduces OLR
  when cloud>0.6, raises when less). `TROPIC_CLOUD=0` disables extra tropical storm cloud brightness.
- `cloudAlbedo` slider affects only shortwave cloud reflection, not longwave adjustment or fraction.

---

## 6. Water, ice, sea level, rivers, tides and ocean

### 6.1 Reservoirs and units

- `p.ocean`: area fraction of surface below sea level (0..1); also target for `_seaLevelElev`; affected by
  ice sheets, terraform (`keepSea`), comet water, UI slider.
- `q`: atmospheric column water per cell, initialized 15 (mm-equivalent bucket; compared to `ws` mm).
- `soil`: land bucket 0..1 (150 mm capacity), init 0.5; evaporation removes `ev/150`, rain adds `pr/150`.
- `rain`: annual mm/yr at year end; running smoothed within year; `rstep` per step; `flow` m³/s; `ice[]`
  surface fraction; `seaLevelM` metres (positive = sea above natural baseline, negative = sea fell);
  `seaReadM` displayed reading; `seaAdj` cumulative ocean-fraction adjustment from ice.
- No groundwater, lakes, snowpack storage, sea-ice volume or dynamic ocean heat transport beyond currents;
  rivers are diagnostic `flow`, not an interactive water store (they do not feed soil or sea).
- Locked planet hydrology: the water cycle uses `hc=90` (one wind belt: `u=-1`, `v=-sg`); `routeCurrents`
  still uses `hc = clamp(30*sqrt(day/24),8,90)` from day length, so currents exist unless day is very long
  or sea is absent. No separate locked code path beyond `hc=90` and the fixed solar longitude pattern.

### 6.2 Rain belts (`step` water cycle)

- `itcz` shifts with declination ±35°; wet-belt `eff = 0.05 + 0.62 exp(−(a/wI)²)` with `wI=max(5, 8hc/30)`
  (peak 0.67 at a=0). Dry belts subtract at `a = (0.83+2n)hc` for each `n=0..3` with `cs<92°`, width
  `0.3hc`; storm belts add at `a = (1.67+2n)hc` with `cf<88°`, width `0.43hc`. At the default `hc=30°`
  this gives dry dips near 25° and ~85° from the ITCZ and one storm peak near 50°; other `hc` values
  select belts by those cutoffs. Orography multiplies rain by up to 5 on windward slopes
  (`1+min(4,Δh/350)`) and reduces to `1/(1+drop/500)` downwind; supersaturation clamps `pr`; `rainArea`
  reduces dry-belt sink; `rainRate` scales `f`. Tests: `ref_planets` R2 (rain belts), R5 (dry), R6 (water
  world).

### 6.3 Ice sheets and sea level (`iceSea`, `iceSeaA`, `iceSeaB`, ~1771–1835)

- **Baseline:** on the first call to `iceSeaA` (first year-end after generate, or first year end after
  restore if `land0` absent), set `land0[k] = elev[k] > 0 ? 1 : 0` for all cells. This records the land
  that can build ice sheets; shelves later exposed by a falling sea are **not** counted (`land0` gate).
- **Annual ice-sheet share:** `a = Σ_j W*cosLat[j]` over all cells;
  `ice = Σ_{j,i} cosLat[j] * sstep(2,−4,Tmax[k])` only if `elev[k] > 0 && land0[k]`; `share = ice/a`.
  `sstep(2,−4,Tmax)` = 0 at Tmax≥2°C, 0.5 at −1°C, 1 at Tmax≤−4°C (warmest-season temperature; snow that
  never melts piles up even in dry cold). `iceShare = share`.
- First call: if `iceShare0` undefined/non-finite → `iceShare0 = share`, `seaLevelM=0`, `seaReadM=0`;
  return false (no sea change in baseline year).
- If `p.ocean − (seaAdj||0) <= 0.001` (no sea) → return false (ice cannot take/give water).
- Target level: `want = round(−500 * tanh(1800*(share − iceShare0)/500))` metres.
  (Sea falls when share grows, rises when it shrinks; asymptote ±500 m, initial slope ≈ −1800 m per unit
  share, i.e. ~90 m per 5% share; note `1800`, not 3600).
- Display reading: `shown = seaReadM ?? seaLevelM ?? 0`; `read = round(shown + (want−shown)*0.25)`;
  `seaReadM = read` (moves 25% of gap per year, 4-year time constant; only a display, shoreline uses
  `seaLevelM`).
- If `want === seaLevelM` (old `was = seaLevelM||0`): return false (no shoreline move; but `seaReadM`
  already advanced one quarter step above).
- Set `seaLevelM = want`; compute ocean area adjustment:
  - `fall = −min(0, want)` (positive when sea falls).
  - If `want < 0`: `adj = −(0.05*min(fall,120)/120 + 0.05*max(0, fall−120)/400) * (p.ocean − (seaAdj||0))`
    (falling sea bares up to ~5% of the *existing* sea area in first 120 m, then 5% extra slope per 400 m).
  - If `want >= 0`: `adj = (want/70)*0.04*(1 − p.ocean + (seaAdj||0))` (70 m rise drowns ~4% of *land*
    fraction; `+ seaAdj` accounts for prior shelf changes).
  - `o0 = p.ocean`; `oc = clamp(o0 − (seaAdj||0) + adj, 0, 1)`. If `|oc − o0| < 0.0008`: return false
    (deadband prevents coast jitter). Quirk: `seaLevelM` was already set to `want` and `seaReadM` already
    advanced before this return, so the recorded sea level can change while `p.ocean`/shore do not move;
    next year `want` is compared with the new `seaLevelM`, and `seaReadM` keeps converging.
  - `seaAdj = oc − (o0 − (seaAdj||0))`; `p.ocean = oc`; return true (shore must be redrawn).
- Redraw (if true): `_seaLevelElev(true)` (uses `_levelRef` natural shore and `shift = −seaLevelM`; see
  §2.3), `routeRivers()`, `routeCurrents()`, `computeTides()`, `settleLife()`, then `iceSeaB()`:
  `classify()` again; `step = round(seaLevelM/10)*10`; if `|step − lastNoted| >= 20` (lastNoted = `_seaNoted`
  || 0): `_seaNoted = step`; note fall/rise message with approximate metres. Notes use `seaLevelM` (not
  `seaReadM`). `_seaNoted` is an own field, so `snapshot()` copies it and saves carry it.
- Hysteresis / snowball: high albedo → colder → more ice sheets → sea falls → more land/mud exposed, etc.
  R15 snowball thaw requires high CO2 (20k–300k ppm) due to hysteresis; R14 albedo ice age sea fall
  −100..−400 m and return; `t_icesea` covers floor, save/restore, return, rain sliders, seaReadM, locked,
  defaults bit-identical vs old env under qualified runtime; `v_panel` checks colder→ice→sea falls→readout
  says `Sea level −N m`→slider follows (the panel reads `seaReadM`/`p.ocean` display path).
- **Port note:** `iceSeaA` runs after `classify()`; its `land0` baseline is captured lazily; do not
  recompute `land0` after shore moves; keep the 0.0008 deadband and `seaReadM` quarter-step because
  visible tests depend on the exact sea trajectory; preserve `seaAdj` across saves (saved).

### 6.4 Rivers and runoff (`routeRivers`, `rivers`, ~5009, ~5050)

- **Drainage (`routeRivers`):** 8-neighbour priority flood (min-heap keyed by fill level). Seed all sea
  cells (`elev<=0`) with key 0 into heap, `seen=1`; if no sea cells, seed lowest cell (`min elev`) with
  its elev. Pop lowest; if cell is land (`elev>0`), append to `_order[no++]`; for each of 8 neighbours
  (lat clipped, lon wrapped) not yet seen: mark seen, `down[n]=c` (drains to popped cell), push key
  `max(lvl, elev[n])`. `down` initialized −1; `_no = no`. This is a spanning forest draining every land
  cell toward the sea / lowest cell. Cells are popped low-to-high, so each land cell's `down` points to a
  cell already popped (downstream); `_order` records land cells in pop order (downstream first).
  `rivers()` iterates `n = _no−1..0`, i.e. upstream cells before their downstream targets, accumulating
  flow.
  - Priority queue tie behaviour: heap compares `hk[pa] <= key` and `hk[ch] < hk[ch+1]`, not stable by
    index; ties pop according to heap array arrangement. For hash-identical port, replicate push/pop
    exactly; for behavioural port, any deterministic tie-break is fine but rivers may differ slightly.
- **Flow (`rivers`, every year in planet block):** `flow.fill(0)`; for `n = _no−1` down to 0:
  `c = _order[n]`; `r = rain[c]` (new annual rainfall); `runoff = (r²/(r+1500)) * (Tmean[c] < −10 ? 0.1 :
  1)` mm/yr; `flow[c] += runoff * 77000 * cosLat[(c/W)|0] * 3.17e−5` (m³/s; the 77000·cosLat is cell area
  scale, 3.17e−5 converts mm/yr × area to m³/s); `d = down[c]`; if `d >= 0 && elev[d] > 0`: `flow[d] +=
  flow[c]`; track `bigRiver = max(flow[c])`. Flows into sea cells are not added to a sea store; sea cell
  flow stays 0 because `_order` only contains land cells (sea flow never used).
  Called each year after plants/soil; also `setSeaLevel()` calls `routeRivers()` (recomputes `down`/`_order`)
  but not `rivers()` (flow updates next year-end; after a terraform/sea-level call the UI may show old
  flow until next year). Quirk to preserve or explicitly decide in C# port.
- `bigRiver` is in stats; deposits use `flow`; `resourceAt` uses `flow>800` soil. No test named for rivers
  directly; society/soil uses flow; `t_climate` checks rain averages; `t_determinism` / `t_health` cover
  stability.

### 6.5 Ocean currents, upwelling, tides

- **`routeCurrents()`** (called by `setSeaLevel`, `set('day')`, `orbitDrift` day change, generate):
  `hc = clamp(30*sqrt(day/24), 8, 90)`; `D = 5`. Per row `j`: `band = floor(min(|lat|,89.9)/hc)`;
  `u = band%2===0 ? −1 : 1`; `curU[j]=u`; per cell set `curV=0`, `upwell=0`. If `elev>0 || band>1`: skip
  (currents only rows in bands 0/1, i.e. roughly |lat| < 2hc; polar rows/band≥2 no `curV`, only zonal
  `curU` applied to sea cells in step if ocean exists there).
  - `dDown =` nearest land cell up to D in direction `+u` (`i + u*n`) with 1-based distance; `dUp =` nearest
    land in direction `−u` (`i − u*n`). `sD = dDown<=D ? 1 − (dDown−1)/D : 0`;
    `sU = dUp<=D ? 1 − (dUp−1)/D : 0`.
  - `curV = band===0 ? sD−sU : sU−sD` (+ poleward in the model's sign convention; see transport).
  - If `band===0 && dUp<=2`: `upwell = dUp===1 ? 1 : 0.5` (eastern boundary upwelling when land upwind
    within 2 cells; trades blow west so upwind is east).
  - No wrapping issue at poles because rows; longitude wraps for land scan.
  - No direct unit test pins `routeCurrents`; it is exercised indirectly by climate runs (R1, R2),
    plankton nutrient via `upwell` (knockouts K11 and climate tests), and `t_determinism`/saves. Add a
    golden vector for `curV/curU/upwell` in the C# port.
- **Tides:**
  - `tideStrength = moonMass/max(0.2, moonDist)^3 + extraTide + 0.46` (`0.46` = solar tide baseline;
    Earth-Moon mass/dist³=1 → total 1.46). No moon/extra → 0.46.
  - `computeTides()` (called by `setSeaLevel`, moonMass/moonDist `set`, generate): for every cell set
    `tide=0`; skip land. Count `land` = number of cells in the 3×3 block (`dj,di ∈ −1..1`; the centre is
    sea and so never counts; lat clipped, lon wrapped) with `elev>0`. If `land===0` skip
    (not coastal). Else `t = 0.55 * tideStrength * (1 + 0.6*land) * (elev > −900 ? 1.6 : 1)` metres
    (bays/shallow shelves amplify; shallow = `> −900` m). `tide[k]=t`; accumulate sum, n, max.
    `tideMean = n ? sum/n : 0`; `tideMax = mx`; `coastCells = n`. Only coastal water cells have tides;
    tide is used in plankton nutrient (`min(1, tide/2)`), UI, stats; it does not move water elevation or
    flood land directly (flood is via `seaLevelM`).
  - Test R13: no-moon tide mean 0.25–0.45× moon tide (with same `day` etc); K11 moon tide/seaNpp.

---

## 7. Albedo and tilt rules (consolidated)

### 7.1 Albedo components (all in radiation pass, per cell)

- Total TOA albedo `al = 1 − (1 − ac)(1 − as)`, `albedo[k] = al`.
- Surface `as`:
  - Land: `ice = sstep(0,−12,ts)*clamp(rain/120, 0.1, 1)`; `bare = (0.31 − 0.085*veg)*sa` (recently
    exposed shelf capped at `0.16*sa`); `as = bare + (0.58 − 0.1*veg − bare)*ice`.
    So snow-free land albedo: 0.31 at veg 0, linear to 0.225 at veg 1, times `surfaceAlbedo`. Snow-covered:
    0.58 at veg 0 to 0.48 at veg 1. Dry land has at most 10% snow fraction (rain factor floor 0.1).
  - Sea: `ice = sstep(−2,−5,ts)`; `as = 0.07*sa + (0.5 − 0.07*sa)*ice` (open sea 0.07*sa; ice 0.5
    independent of sa).
  - `sa = p.surfaceAlbedo` (default 1; undefined→1). It does **not** scale snow/ice (except bare sea floor
    cap), so the slider changes bare ground/open sea only.
- Cloud + Rayleigh shortwave `ac = clamp(cloud*cloudAlbedo*(1 + TROPIC_CLOUD*sstep(16,28,ts)) + rayleigh,
  0, 0.9)`; `cloudAlbedo` default 0.24; `rayleigh = clamp(0.02*P, 0, 0.25)`; `TROPIC_CLOUD=0` so no
  tropical brightening. `ac` capped at 0.9, so even full cloud+thick air reflects at most 90% shortwave
  before surface; total `al` can still be high from surface.
- `planetAlbedo = 1 − Σ(Q*cosLat*(1−al)) / Σ(Q*cosLat)`; `stats.albedo = planetAlbedo`; `0` if `ΣQ=0`
  (locked night or star off).
- Feedbacks to keep (tested by R7/R8/R14/R15/R17, `v_panel`):
  1. Ice-albedo: cold → ice `sstep` → higher `as` → less ASR → colder; land ice sheet determines sea level
     via `iceSeaA`. Sea ice affects radiation through `as` and slows ocean currents/ET via `open = 1−ice`;
     it has no insulating effect on outgoing longwave in this model.
  2. Vegetation-albedo: `veg` raises → bare/lower `as` (darker) → warms; ET cools (`ET_COOL=14` W/m² max)
     → net +~1.0–1.4°C for vegetated world (comment; test R17 no life +0–2°C).
  3. Cloud-albedo: higher cloud raises `asr` reflection (`cloudAlbedo`) and longwave (`−18*(cloud−0.6)`);
     default cloudAlbedo tuned with OLR0=200.
  4. Dust: `S *= (1 − 0.25*dust)`; `dust` decays ×0.985/step (~half-life 46 steps ≈ 0.96 year; ~1–2 years
     to clear); impact adds; `clearDust()` keeps 20% of current dust.
  5. Surface albedo slider: scales bare/open sea; raising it can trigger a snowball (`ref_planets` R14
     ice age, `t_icesea` snowball/thaw, `v_panel` colder→ice→sea fall).
- `stats.albedo` is last step's weighted value; `albedo[]` map is saved and used for display; no separate
  water/land/ocean albedo stats.

### 7.2 Tilt, seasons, eccentricity and day length

- Season: `decl = asin(sin(tilt*DEG)*sin(2π*(step_%48)/48))`; `itcz = clamp(0.55*decl/DEG, ±35°)`;
  insolation via `insolation(lat, decl, S)` (polar day/night handled by `h0` 0/π; max with 0).
- Tilt range 0..90° UI; can wander to 0..85 via `orbitDrift` when moon weak; default 23.4°. Tests R10
  (tilt 0 smallest swing), R11 (tilt 80 largest swing and warm polar summer), R1 swing 8–30°C, R12 locked.
- Eccentricity: `S` factor `(1 + ecc*cos(L−283°))²`; perihelion at `L=283°`; default 0.017 (small); UI
  0..0.4. `ecc` doesn't shift seasons timing beyond `L` definition; `S` also dust-dimmed `(1 − 0.25*dust)`.
- Day length: water-cycle wind-belt width `hc = clamp(30*sqrt(day/24), 8, 90)` (locked uses 90 in the
  water cycle; `routeCurrents` uses the non-locked formula even when locked). North–south diffusion `Dk`
  uses `clamp(sqrt(day/24), 0.35, 2.5) / dphi²`; E–W mixing `rowF`, ocean current strength and `C_OCEAN`
  do not depend on day; `routeCurrents` uses `hc`; tides do not use day. `day` also changes in
  `orbitDrift`, feeds `stats.magnetic = core>0.45 && day<150`, and is independent of `month` (which uses
  `moonDist`).
- Moon: mass/distance set tides and axial stability; `orbitDrift` randomises tilt if `moon= mass/dist³ <
  0.6`, lengthens day by `6.4e−5*(geo/10000)*moon²` h per model year (cap 400 h), and reroutes currents
  when day grows. `stats.tiltStable = moon >= 0.6`; `month = 27.3*dist^1.5` d; `extraTide` from second moon
  only adds tide, not stability or day drift.
- Tidally locked: `Q` is a fixed daily pattern by longitude; `hc=90`; `insolation` is bypassed but
  `decl` and `itcz = clamp(0.55*decl/DEG, ±35°)` still vary through the year (quirk). `ref_planets` R12
  runs `locked:1` with the default 23.4° tilt and requires the hottest quarter > 50 °C and the coldest
  quarter < −50 °C. `curU/curV` are computed from `day` (default 24 h, so currents exist even when
  locked); the water cycle has one wind belt (`hc=90`, band 0 everywhere, `u=-1`, `v=-sg`). Port exactly.
- Tests: `t_climate.js`, `ref_planets` R10/R11/R12, `v_panel` (locked toggle), `v_m1_l02_preview.js`
  (body flux/tilt claims), `t_determinism` (save mid-season).

---

## 8. Meteors, comets, quakes and player powers

### 8.1 Impact (`impact(k, o)`, ~4611)

- Defaults `o = Object.assign({size:1, speed:1, icy:true}, o||{})`; UI passes `icy` from `#imptype`,
  `size` and `speed` from `#impsize`/`#impspeed` (values vary; comment says size 0.5 small, 1 medium,
  2 large; speed 1 slow, 2 fast).
- `R = 1.5 * size * speed^0.6` cells (crater radius in cells); `depth = min(0.6, 0.16*sqrt(size)*speed)`
  raw-height units; `reach = ceil(R*2.2)+1` cells.
- For `dj,di` in `−reach..reach` (lat clipped, lon wrapped; distance `d = sqrt(di²+dj²)/R` in units of
  crater radius):
  - `edit[c] += −depth*exp(−d²*1.6) + 0.3*depth*exp(−((d−1.05)/0.3)²)` (bowl + raised rim at d≈1.05,
    Gaussian rim width 0.3R; rim extends to d~2.2R).
  - `raw[c] = rawBase[c] + edit[c]`.
  - Every plant species: `cover[c] *= 1 − exp(−d²/3)` (kills fraction near centre; at d=0 cover→0; at
    d=2R factor 1−e^{−4/3}=0.736, keeps 0.264; blast reaches all cells in the square `reach`).
- Water: `water = o.icy ? 0.05 * size^1.3 : 0` (ocean fraction requested; comet adds water, meteor adds
  none). `p.ocean = min(1, p.ocean + water)`; if `water > 0`, `setSeaLevel()` redraws at the new
  `p.ocean`; if `water === 0`, `keepSea()` recomputes `p.ocean` from the cratered terrain at the old
  `_level` (the crater alone can slightly raise or lower ocean cover). This matches the UI's "ocean now X%".
- Dust: `dust = min(1, dust + 0.15*size^1.5*speed)`; `S` shortwave dimming factor `(1 − 0.25*dust)` next
  steps; dust decays 1.5%/step. `note('A ... comet/meteor struck...')`.
- Return `{radiusKm: round(R*275), water, dust}`. **Port caveat:** `*275` km assumes the browser's Earth-
  scale 144×72 grid (cell ≈ 275 km). A 10 km-radius Unity planet has different cell size in metres, so do
  not port this constant to physical crater size; derive from impactor/cell scale. Crater `R` in cells
  (1.5–6 cells) and raw depth/rim shape are the model rule; visual mesh should use local unit conversion.
- `comet(k)` = `impact(k, {size:1, speed:1, icy:true})` (fixed medium slow comet). UI power is named
  "Comet and meteor" (cost 200 energy, `powers.js`); tool id `comet`; `impact` not a separate power id.
- Deaths by simulation: `impact()` currently kills plants only via cover factor; it does not directly kill
  animals or settlements. In Unity slice 1, the meteor must feed the same simulation event so needs/survival
  decide deaths (design answer). In browser code, plants regrow/life evolves; animals/settlements respond
  indirectly via food/NPP etc. `dust`/crater effects do not directly damage animals in this model.
- Tests: `ref_planets` R16 "Dust winter" makes two planets, runs each 2 years, gives one three
  `impact(..., {size:2, speed:1.5, icy:false})` strikes at seeded random cells, then compares meanT for 30
  years; it requires recovery within 1 °C by year 30 (the comment compares three large impacts to a
  decades-long impact winter). Page `v_frame3.js` checks impact/comet journal vs banner. No direct unit
  test of crater formula, water addition or radius; add golden vectors in the C# port.

### 8.2 Natural impacts (`naturalImpacts`, ~4645)

- Called once per model year in the planet block. Returns if `!(geo >= 1000)` or `rand() > (geo >= 1e6 ?
  0.06 : 0.03)` (draws one rand always when geo>=1000; 3% chance at geo 1000/10000, 6% at 1e6 per model
  year). If an artifact of `type === 'shield'` exists: `shielded = (shielded||0)+1`; note "The meteor
  shield stopped a meteor"; return. Else `impact((rand()*N)|0, {size: rand()<0.8 ? 0.5 : 1, speed: 1 +
  rand(), icy:false})` (draws 3 rand: cell, size coin, speed 1..2). Natural meteors are never icy, so no
  water; crater/dust still apply. `rand()` is the saved stream; draw order matters. No direct unit test
  pins the natural-impact probability; knockouts/`t_health` run deep time and exercise the path.

### 8.3 Dust clearing (`clearDust`, ~4678)

- `was = dust*25` (percent sunlight blocked before); `dust *= 0.2`; return `was` (UI displays `was`
  as percent; UI power "Remove dust" cost 150). Not exactly zero; remaining 20% still dims.

### 8.4 Earthquakes and terraform

See §2.4. UI costs: raise/lower 100, get/drop land 250, quake 300, impact 200, dust 150, water level
150, heater/cooler artifact 200, gas vents 300, shield artifact 1000. The water buttons (`waterup` /
`waterdn` in `powers.js`) call `planet.set('ocean', clamp(planet.p.ocean ± 0.02, 0, 1))`, which runs
`setSeaLevel()`; the page then calls `classify()` and redraws.

### 8.5 Damage and mortality

- No explosion kill radius for animals/towns in planet code; impacts clear plant cover in square radius.
  Quake shakes plant cover by factor `1−0.35g` per jolt (3 jolts) and edits land. Terraform only edits
  height. `settleLife` removes misplaced lineages after shore changes. Deaths, evolution and extinction
  are life/society rules (UNITY-002/003).
- Artifacts shield only natural meteors, not player impacts. `Mark` flood dikes etc. in §3.4.

---

## 9. Saving and restoring

### 9.1 Planet snapshot (`Planet.snapshot()`, `Planet.restore(snap)`, ~2905)

- `snapshot()` copies every own property whose value is not a function, except `_job`, `sliced`,
  `splitSteps`, `stageMs`; it copies `_jd` shallowly; it does **not** strip scratch arrays like `_tmp`,
  `_rs`, `_ws`, `_cp`, `_dp`, `_tropMix` (they are own fields and are saved; `restore` overwrites them;
  don't add them as required schema in port, but if matching browser bytes/hash include them). It packs
  lineage `cover`/`suit` arrays with `packArr`: if fewer than 2/3 of entries are nonzero, stores
  `{sp:1, n:length, i:Uint16Array if n<65536 else Uint32Array, v:Float32Array}` of only nonzeros; else
  keeps the dense Float32Array. Other arrays (maps) copy by reference into the snapshot object (then the
  save freeze copies them; tests `structuredClone` works).
- `restore(snap)`:
  1. `Planet._restoring = true`; `q = new Planet(snap.p, snap.W, snap.H)` (so plates/noise/lat grids and
     constructor state are rebuilt, but `generate()` skips `spinUp()` because `_restoring`); finally reset
     flag.
  2. For every own key in `snap`, `q[k] = snap[k]` (overwrites generated maps/state; functions/methods on
     prototype untouched).
  3. If `!('succ' in snap)` delete `q.succ` (old saves keep old all-at-once life; only new worlds get
     succession).
  4. Copy `_jd` shallowly. If `_depC` is Array, rebuild sparse holes (`new Array(N)`, fill defined entries)
     so hash round-trips. `q._resumeJob()` reconstructs `_job` from `_jd` (`_yearStages(d.sl, d.nm, d.v)`;
     if stage partially done, custom `gen` resumes with `{y, mature, iters, soc}`; throws if stage count
     mismatch).
  5. Unpack lineage `cover`/`suit` if `{sp:1}`. Fix older animal saves: if `L.reach` undefined set 0; if
     `brain.length !== BRAIN.NW`, `widenBrain(brain)`, `mind=0`.
  6. Return q.
- `Planet.OFF_*` switches (succession, towns, etc.) are globals not saved; `OFF` knockouts never set by
  game. `rs` stream is saved (part of own fields), so stochastic future is preserved.
- Exactness tests: `t_determinism` compares worlds after save/load and snapshot idempotence; `t_health`
  checks finite/cover bounds/roundtrip; `t_saves_model` checks typed arrays >5000, sharing/cycles, NaN
  refusal, markup neutralization; `t_slices`/`t_halfsteps` check `_jd` resume exact; `ref_planets` R20
  mid-run save/load same; `t_icesea` sea fields save/restore.

### 9.2 Game snapshot (`powers.js`)

`snapshotGame()` returns:
```
{ v: 1, when: Date.now(), cur, bank: energyBank, creative: creativeMode, unlocked: [...unlocked],
  year: planet.year, geoYears: planet.geoYears || 0,
  system: { ...system, bodies: bodies.map(b => ({ ...b,
      planet: b.planet ? b.planet.snapshot() : null,
      roamer: b.planet && roamers.get(b.planet) || null })) } }
```
- `system` includes seed, lum, bodies, home, t; each body includes orbital/name/seed/tilt/day/size/angle/
  period/pressure/co2/moons/claimed/flux/home/spec etc.; roamer (unseen creature) is included because it
  draws on the planet's RNG and teaches lineages (it carries `P` reference in live object, swapped in save).
- `restoreGame(g)`: rebuilds `system`, restores each `b.planet` via `Planet.restore`, reattaches roamers
  (`R.P = newPlanet`, `R.patch.P = newPlanet`, map in `roamers`), sets `energyBank`, `creativeMode`,
  `unlocked` (migrating old `'aid'` → `'gift'`), resets patch/orgId and view fallback, switches to `g.cur`
  if claimed else home/first claimed, sets inspect tool, refreshes panels. See `powers.js` top.

### 9.3 Save format, version and migration (`saves.js`)

- `SAVE_VERSION = 2`; `FORMAT = 'spore2-world'`; `TEXT_HEAD = 'S2W:'`; limits: `MAX_FILE = 50e6` bytes,
  `MAX_TEXT = 400e6` chars decompressed, `MAX_NODES = 5e6`, `MAX_DEPTH = 200`; `CORE` maps every planet must
  have: `elev,T,Tmean,rain,ice,soil,veg,q,cloud,biome`.
- Save object is `snapshot()` = `snapshotGame()` plus `format='spore2-world'`, `v=2`, `settings={goals, speed,
  player}` (settings from page outside world hash; top-level `when`, `settings`, `meta` skipped by `hash`).
  `bindLive` maps live planets/lineages to pictured copies during save.
- **Tree encoding (`toTree`/`fromTree`):** plain JSON with tags:
  - typed arrays → `{$ta: one of f32,f64,i8,u8,u8c,i16,u16,i32,u32, d: base64(bytes)}`;
  - shared objects/cycles → `{$id:n, $v:...}` and `{$ref:n}` (array/object/Map/Set sharing preserved);
  - `Map` → `{$map:[[k,v],...]}`; `Set` → `{$set:[...]}`; `undefined`/functions/symbols/bigint → `{$u:1}`;
    non-finite numbers → `{$num:"NaN"|"Infinity"|"-Infinity"}` (decode records problem then `open` refuses);
    keys starting `$` → `{$o:{...}}`; CloseUp `Patch`/`Roamer` classes → `{$cls:"Patch"|"Roamer", $v:{...}}`
    (unknown class refused). `toTree` skips function-valued object keys.
  - `fromTree` enforces `MAX_NODES`/`MAX_DEPTH`; unknown `$cls`/bad refs throw; non-finite numbers produce
    problem and are rejected by `decode`.
- **Encoding:** `freeze(g)` synchronously serializes to JSON text; `encode` gzip via browser
  `CompressionStream('gzip')` if available, else raw UTF-8 bytes. `decode` accepts Blob/File (size limit),
  Uint8Array/ArrayBuffer (bytes magic gzip `1f 8b` or `{` JSON; also detects text `S2W:` or JSON inside
  arbitrary extension — bytes decide, never filename), or string (trim; `S2W:` base64 or raw JSON `{`);
  gunzip streams with `MAX_TEXT` cap; throws readable reason for too big/damaged/not a world. `open()` =
  `decode` → `migrate` → `checkGame` → `scratch` (rebuild every planet on copies via `Planet.restore`, no
  mutation of running world) → returns `{g, from, preview, size}`.
- **Migrations:** `MIGRATIONS[1]` for v1→v2: set `format=FORMAT`, `settings = {speed:1, player:'', ...old}`,
  for every planet add defaults `seaLevelM=0`, `seaAdj=0`, `seaReadM=seaLevelM` if undefined; set `v=2`.
  `migrate` requires integer v≥1, refuses >SAVE_VERSION ("newer version"), refuses missing step or wrong
  increment. v2 is current. No migration for pre-versioned raw records (legacy raw object in slot1 read via
  `openObject`).
- **Checks (`checkGame`):** format exact; system present, 1..64 bodies, `cur` valid, cur body has planet;
  `year`/`bank` finite; `unlocked` array. For each planet: `W/H` integers in bounds, `N=W*H` agrees, `p`
  object; each CORE map is an `ArrayBuffer` view of length N and every Float32/Float64 map on the planet
  (not only CORE — build 108 added all own TypedArray fields) holds only finite numbers. Each lineage list
  (`species`, `fungi`, `animals`) is an array of at most 5000 objects; each lineage's `cover` must be a
  dense typed array of length N or sparse `{i,v}` with equal-length typed index/value arrays, indices
  integers in `0..N−1`, values finite in `0..1`; `suit` has the same form with limit `4` (suit is scaled by
  vigour). `deadLines`, if present, must be complete and well formed: `chain`≤256, `shape`≤64, integer
  counters (`dropped`/`droppedProtected`/`tombDropped` ≤65,535), unique lineage ids, names/kind strings, valid
  parent/born/died dates (`died ≤ g.year`), shape cells `0..N`; tombstones are `Uint32Array(256)` ids and
  `Uint8Array(256)` reasons (all reason 1), `len` 0..256, unique live ids, empty tail slots. If `_jd` exists,
  `i,n,nm` are integers with `0 ≤ i ≤ n`. `checkGame` then neutralizes `<`/`>` to `‹`/`›` in all strings,
  Map keys/values and Set values down to depth 24 (returns how many strings changed); prevents markup
  injection without refusing a world.
- **Hash (`hash(g)`):** FNV-1a-like pair of 32-bit hashes (`h1=0x811c9dc5`, `h2=0x9e3779b9`, mix with
  imul 16777619 / 0x85ebca6b ^ >>>13); values: undefined tag 1, null 2, number 3 + IEEE double bytes
  (Float64 view / Int32 pair), string 4 + length + UTF-16 code units, booleans 5/6, object 13 + constructor
  name + sorted keys (skip top-level `when/settings/meta`, skip functions); shared objects get ids; typed
  arrays tag 9 + constructor name + length + raw bytes mixed 4 bytes little-endian; Map 10 pairs; Set 11;
  Array 12 + length. Returns 16-char hex `h1h2`. `fingerprint(g)={summary,hash}`; `reSnapshot(g, planets)`
  builds the post-load picture for round-trip hash checks. Note hash uses JS UTF-16 string char codes and
  double bytes, so C# port hashing must replicate exactly if hashes are compared; otherwise use a stable
  new hash version.
- **Slots/storage:** IndexedDB database `spore2`, version 1, object store `saves`. Keys `'slot1'`,`'slot2'`,
  `'slot3'` (plus legacy `'manual'` read as slot1 if slot1 empty), `'auto'` (autosave), `'import-backup'`
  (recovery copy, read-only). Each new record: `{v:2, bytes: Uint8Array(gzip text), meta:{name, planet, year,
  geo, when, size, by: TAB, seq}}`; old records were raw objects (`openObject` fallback). Slot names in
  localStorage `spore2.slotnames`. Autosave every 120 s while playing via `powers.js`, on visibility hidden,
  after export, and at key moments through `Saves.autosave` (events throttled 60 s); `resumeHold` prevents
  overwriting an unconsumed autosave from a past visit until player loads/commits replacement.
- **Export/import:** `exportWorld` snapshots, gzips, offers `.s2w` download and shows `S2W:` + base64 text
  (because downloads can be blocked in embedded viewers); sets `window.__lastExport={name,size,text}`;
  triggers autosave after. Import validates the file/bytes via `open` (decode→migrate→checkGame→scratch),
  previews summary, and on confirmation replaces the world; a recovery backup is kept in `'import-backup'`
  if a newer choice overtakes an import. Loading applies world/settings/goals only after scratch rebuild
  succeeds; failure leaves current world unchanged and warns. Full UI details live in `saves.js`; port the
  storage/validation boundary, not necessarily IndexedDB.
- **Planet-specific saved fields of note:** `p` (all params), all maps and accumulators, `_level`,
  `_levelRef` (may be undefined until the first ice-driven sea change; `toTree` encodes undefined as
  `{$u:1}`), `land0`, `iceShare`, `iceShare0`,
  `seaLevelM`, `seaReadM`, `seaAdj`, `_seaNoted`, `dust`, `artifacts`, `artHeat/artMut/artRep`, `fossil`,
  `burned`, `emitRate`, `mark`, `stats`, `hist` (last 40), `events`, `rs`, `step_`, `year`, `geoYears`,
  `_jd`, `succ` (if present), `_depC` (with holes), `veins`, `_P` plates (with `U` maps), `_hot`, `_pend`,
  `rebuilds`, etc. `snapshot()` copies all own non-function fields, so adding a field to Planet
  automatically saves it — a C# port needs an explicit schema + version migration.
- Tests: `t_saves_model.js` (typed array >5000, v89 fixture upgrade 1→2, newer/missing refused, broken
  ref/cut array refused, sharing/cycles/Map/Set/undefined/`$` keys, NaN maps refused, bad cover refused,
  markup inert on open, escaping, whole-tree strings), `t_determinism.js` (mid-year save/load equal),
  `t_health.js` (world under 20 MB, roundtrip), `t_slices.js`/`t_halfsteps.js` (`_jd` exact resume),
  `t_icesea.js` (sea fields across save), `ref_planets` R20. `t_saves_model.js` pins these validation
  paths at the pin; the list above follows `checkGame` source directly.

---

## 10. C# port map, traps and test coverage

### 10.1 Suggested Unity/C# decomposition (no engine references in the sim)

- `PlanetConstants` (all §0/§4/§5 constants), `PlanetParams` (`p` struct with defaults + UI apply),
  `PlanetState` (grids; use `double[]` or `float[]` matching storage; no Unity types), `PlanetClock`
  (`step_`, `year`, `geo`, `geoYears`), `Tectonics` (`initPlates`, `buildTerrain`, `tectonics`),
  `Terrain` (`_seaLevelElev`, `keepSea`, `terraform`, `quake`), `Hydrosphere` (`routeRivers`, `rivers`,
  `routeCurrents`, `computeTides`, `iceSeaA/B`), `ClimateStep` (radiation, transport, water cycle,
  clouds/stats), `BiosphereCoupling` (write `veg/plantTot/npp/plank` from life; don't pull life code in),
  `CarbonCycle` (`weathering`, `carbon`, industry/Mark), `Impacts` (`impact`, `comet`, `naturalImpacts`,
  `clearDust`), `Artifacts`, `Stats` (`classify`, `computeStats`), `PlanetSnapshot` (explicit DTO +
  version), `Mark` (peoples' mark), `SystemBuilder` (`makeSystem`, `ensurePlanet`, `makeCustom`).
- Keep the public interface planet↔life narrow: planet exposes read-only grids and receives annual totals
  + cover edits; this lets the no-engine C# assembly run `dotnet test` and Unity's EditMode tests against
  the same assembly (align with duet's Q11 answer).
- Use `double` for all internal algebra; convert to storage width only at map writes. Do not use Unity
  `Mathf`, `Random`, `Vector3`, `PerlinNoise`, or Burst intrinsics inside the sim if hash/behaviour parity
  is needed. Implement `acos`, `atan2`, `sin`, `cos`, `exp`, `sqrt`, `tanh`, `ln` via `System.Math`; note
  .NET and V8 libm can differ by 1 ULP, so golden hashes should be generated from the C# runtime or
  tolerance-tested rather than expected bit-identical. `Math.Round` differs from JS `Math.round` for
  negatives and .5 (JS rounds half toward +∞); implement `JsRound(x) = Math.Floor(x + 0.5)` where the
  browser uses `Math.round` (used in `seaReadM` and many life rules; sea level ice code explicitly guards
  `−0`). `%` on negative numbers: JS remainder and C# `%` both keep the sign of the dividend, so they
  match; wrapping code mostly adds `+W` before `% W`. JS `clamp(x,a,b)` is `(x < a ? a : x > b ? b : x)`,
  which returns `x` unchanged when `x` is NaN; write an explicit conditional helper with that semantics
  instead of relying on .NET `Math.Clamp` (which throws for inverted bounds and differs on NaN).
- Grid indexing and iteration order: row-major `j` outer, `i` inner, everywhere. Preserve sequence of
  loops exactly in radiation and water cycle because `_tmp` snapshots and float rounding/order affect
  results. In water cycle, wind `u/v` computed per row and substep; `rstep` reset once per step; `tmp.set(q)`
  each substep; `tmp` for currents is post-mixing `T`.
- 64-bit vs 32-bit PRNG: implement sfc32 with `uint` arithmetic unchecked (wrap), exact seed mixing and
  12 warm-up calls; implement terrain `makeNoise` with `int` 32-bit overflow (unchecked) and exact integer
  hash constants; implement plate mulberry-like `Math.imul` equivalent. All `Math.imul` are 32-bit signed
  multiply wrap; in C# use `unchecked((int)((long)a * b))` for exactness. Keep the three streams separate.
- Port order of year-end stages exactly (§3.5). If you refactor into systems but reorder, tests like
  `t_determinism`/mid-year saves and knockout K12 will shift; document any intentional order change.
- Surface representation (Unity Q2): planet radius 10 km is a rendering/mesh setting. The simulation grid
  stays logical W×H (default 144×72) with wrap and lat rows; map cell to cube-sphere chunk coordinates
  using the same lat/lon cell centres; do not change the sim grid to cubes without a new climate port.
  The `*275 km` impact radius is browser Earth-scale only (see §8.1). Sea level metre values map directly
  to world units (1 Unity unit = 1 m suggested).
- Save schema in C# should be its own versioned DTO/JSON (avoid binary serializer quirks); keep
  `SAVE_VERSION=2` semantics and a migration path from browser `.s2w` only if project requires it. Hash
  parity with JS is not required for gameplay unless cross-opening browser saves; if needed, replicate the
  canonical hash exactly (double little-endian, UTF-16 code units, typed array bytes, constructor names
  like `Float32Array`) or add a v3 "C# hash".

### 10.2 Bugs/oddities to preserve or raise with the Director before "fixing"

1. `iceSeaA` updates `seaLevelM = want` before the 0.0008 ocean deadband return; coast and flood use
   `seaLevelM`, while `p.ocean` may not have moved. Tests pin sea trajectory; do not silently change.
2. `iceSeaB` notes step rounded to 10 and threshold 20 m; `_seaNoted` initial 0.
3. `stats.greenhouse` computed inside `computeStats()` reads previous `stats.meanT` for moist feedback;
   `greenhouse()` during steps uses previous year's stats; during spinUp it updates only at each
   `spinYear()` (48th step). First 48 steps of a fresh planet's spin-up use `tg=15` then stats.
4. `weathering()` skips `biome === 3` using the previous year's `biome` (because `classify()` runs after
   `carbon()`), but mixes it with the just-lived year's new annual `rain`/`Tmean` and the new `veg` from
   `growPlants`. Do not "fix" that to prior-year climate; preserve the order or reconcile deliberately.
5. `carbon()` uses the pre-`tectonics` `p.volcanism`; `tectonics()` then may rebuild (`buildTerrain`)
   and replace `p.volcanism` and `setSeaLevel()`. Next year's `carbon()` sees the new value. `carbon()`
   does not read `p.core` directly; core reaches it only through `buildTerrain`'s `volcanism`.
6. `p.volcanism` slider/value gets overwritten by any `buildTerrain`; UI has no slider for it;
   `p.volcanism` is used in `carbon`/stats and `depositsAtNow`.
7. `impact()` non-icy calls `keepSea()` which recomputes `p.ocean` from `raw <= _level`; icy adds `p.ocean`
   then `setSeaLevel()`.
8. `clearDust()` leaves 20% dust; `dust` multiplied by `0.985` every step regardless of source, and `S`
   uses `dust` before decay in that step (decay happens immediately after computing S).
9. `greenhouse()` methane does not scale with pressure; CO2 does (`co2*P`).
10. `pressure` has no dynamic mass balance; O2/CO2/CH4 changes never alter total pressure; `pressure` only
    changes by UI/direct set (no artifact changes it).
11. Rivers `flow` is not recomputed in `setSeaLevel()`; it updates next `rivers()` (year end). `routeRivers`
    uses priority-flood fill keys `max(lvl, elev[n])`, not actual water accumulation; `down` can point
    across a filled basin. Preserve if matching rivers.
12. `terrain` land height uses `^2.2`, ocean depth `^0.8`, max depth 7000 m; `relief` is top peak, land
    minimum +1 m.
13. `cosEdge` / diffusion boundary and north–south index mapping: row 0 is 90°N. A sign error in `js` or
    `jv` reverses currents/moisture and breaks R1/R2/R13.
14. `Math.round` (`−0` guard in `seaReadM`), `Math.imul`, `%` with `−0` and exact RNG order; `+ 0` used
    in history to avoid `−0` hash differences.
15. `spinUp` with default succession: `species` empty, so `veg` stays initial 0.4 potential during spin-up
    while `npp/nppLand/nppSea` are 0; after start, succession step 0 waits 15 years and plankton >0.02,
    then plants arrive; tests pinned to this start trajectory (R1 steady sea 90–120 years).
16. `p.geo=100` falls outside the `geo>1 && geo<=30` branch of `yearStep`, so the calendar advances 1 year
    per model year while `geoYears += 100` and carbon uses `geo=100` in the small-step formula. The UI
    calls it "100 years a step"; do not infer calendar years from `geo`. `loop.js` (every 12 frames) eases
    a clock above 100 down to 100 when a people first gets farming (`easedFarm`), and eases any `geo>0`
    down to 0 when a people first gets industry (`easedInd`); the flags live on the planet and are saved.
    It never raises the clock.
17. `p.ch4` UI tip says methane breaks down in years, but the sim has no methane decay/cycle; it changes
    only by UI/`set`/save edit, and no artifact touches it.
18. `TROPIC_CLOUD = 0` disabled; comment says calibrated; keep constant for future tuning, but it is not
    an active effect.
19. `p.locked=1`: the water cycle still uses `itcz = clamp(0.55*decl/DEG, ±35°)` from the seasonal
    `decl` even though sunlight is fixed; `hc=90` makes one wind belt; `routeCurrents` still uses `day`.
    R12 pins the hot day side (>50°C) and cold night side (<−50°C); port as-is.
20. `seaReadM` is display-only; floods/dikes/notes use `seaLevelM`; panel shows `seaReadM`/p.ocean via UI.

### 10.3 Tests that pin the planet at this pin

| file | what it pins |
|---|---|
| `tests/t_climate.js` | default seed 7 after 10 y (quick) or 30 y (full): area-weighted meanT 9–18°C, independent ice share (`ice[]>0.5`) 2–25%, equator–pole gradient 20–70°C; `frozen` fixture >5°C colder and `hothouse` fixture >5°C warmer than the Earth-like run; heat/ice/water baseline |
| `tests/ref_planets.js` | R1 Earth-like T 12–16°C, ice 6–16%, eq 24–30°C, poles/gradient, rain 800–1200 mm, swing 8–30°C, ocean T, steady sea years 90–120; R2 rain belts; R3 no atmosphere; R4 thick CO2; R5 dry; R6 water world; R7 dim sun (<−20°C/>80% ice); R8 bright sun (>30°C/<1% ice); R9 doubled CO2 (+1.5–4.5°C, polar amplification, less ice, sea not lower, CO2 450–700); R10 no tilt smallest swing; R11 80° tilt largest swing + warm polar summer; R12 tidally locked hot/cold; R13 no moon tide 0.25–0.45×; R14 albedo ice age sea −100..−400 m and return; R15 snowball thaw 20k–300k ppm CO2 hysteresis; R16 three large non-icy impacts, cooling vs control over 30 y, recovery within 1 °C by year 30; R17 no life +0–2°C; R18 hot core more volcanism/rebuilds/CO2; R19 same seed identical; R20 save mid-run equal. Full seeds 7,12,42. |
| `tests/t_icesea.js` | albedo colder/ice spreads/sea falls/note/floor −500 m/save restore/return; snowball thaw; rain sliders; seaReadM stability/arrival; tidally locked; defaults bit-identical to old env under qualified env |
| `tests/t_saves_model.js` | typed array >5000; v89 upgrade v1→v2; newer/missing version refused; broken ref/cut array refused; sharing/cycles/Map/Set/undefined/`$` keys; NaN maps refused; bad cover refused; markup inert on open; esc; whole-tree strings |
| `tests/t_determinism.js` | same seed equal 1/10/100/300 y; mid-year save/load equal; snapshot idempotent; seeds differ |
| `tests/t_health.js` | fixtures finite/cover bounds/no runaway/<20 MB/round trip |
| `tests/t_slices.js`, `tests/t_halfsteps.js` | page sliced stage order and split-step/resume exactness |
| `tests/knockouts.js` | K11 moon tide/sea NPP; K12 burned carbon → CO2 → T → sea; K13 player; K1–K10 life/society knockouts |
| page `v_panel.js` | albedo slider tip/cooling/ice/sea/readout; locked toggle; clock return |
| page `v_frame3.js` | impact/comet journal or banner, tool flows |
| page `v_b48.js` | system/custom start balanced water world, preview numbers |
| page `v_m1_l02_preview.js` | preview body flux/tilt/seed claims |
| page `v_nb2_sweep_deeptime.js` | Deep time four steps reached 1 million, year/geo progress, readouts |

No test directly pins `terraform/quake/depositsAtNow/routeRivers/routeCurrents/orbitDrift/weathering` exact
values as of this reading; add golden vectors for those when porting and record them in the Unity repo.

---

## 11. One-page formula quick reference

Derived index for quick lookup; §0–§9 and their cited functions are normative. If a formula here and in its
section differ, the section wins.

- Grid: `lat[j]=90−(j+0.5)*180/H`, `k=j*W+i`, weight `cosLat[j]`, area total `Σ_j W*cosLat[j]`.
- Season: `L=2π(step_%48)/48`; `decl=asin(sin(tilt°)*sin L)`; `S=solar*(1+ecc*cos(L−283°))²*(1−0.25*dust)`;
  `Q=insolation(lat,decl,S)`.
- Insolation: `φ=lat°`; `c=−tanφ*tanδ`; `h0=acos(clamp(c,−1,1))`; `Q=(S/π)(h0 sinφ sinδ+cosφ cosδ sin h0)`.
- Greenhouse: `5.35 ln((co2*P+1)/281) + 0.036(√(1000*ch4)−√700) + 24 ln P + wet*min(160,
  1.4 max(0,tg−25)(1+max(0,tg−25)/40)) − mark.f`; `P=max(0.003,pressure)`;
  `wet=clamp(3*ocean,0,1)*clamp(P/0.3,0,1)` if `P>0.006` else 0.
- Radiation: `A=200−GH−3(core−1)`; `a=A−18(cloud−0.6)`; `T←(T+(DT/C)(Q(1−al)−a−et))/(1+DT*2.09/C)`;
  `C_land=1.6e7+1e7 min(P,10)`; `C_ocean=2e8*spin`.
- Albedo: land `bare=(0.31−0.085veg)sa`, `ice=sstep(0,−12,ts)*clamp(rain/120,0.1,1)`,
  `as=bare+(0.58−0.1veg−bare)ice`; sea `ice=sstep(−2,−5,ts)`, `as=0.07sa+(0.5−0.07sa)ice`;
  `ac=clamp(cloud*cloudAlbedo+clamp(0.02P,0,0.25),0,0.9)`; `al=1−(1−ac)(1−as)`; `sa=surfaceAlbedo`.
- ET: `14*veg*clamp(rain/700,0,1)*clamp(ts/15,0,1)*(1−ice)*clamp(P/0.3,0,1)`.
- Transport: `Dk=0.4*P^0.6*clamp(√(day/24),0.35,2.5)/(π/H)²`; implicit N-S with C/weights; 4 E-W passes
  `f=0.3 min(1,P^0.6)(1+2e^{−(lat/22)²})/(1/Ck+1/Cke)*(Tke−Tk)`; currents `0.45 min(1,|curV|)(1−ice)(Tsrc−T)`,
  zonal `0.2(1−ice)(Tup−T)`, upwell `−0.02*upwell*(1−ice)`.
- Water: `ws=30 e^{0.064(clamp(Ts,−60,55)−15)}`; `evK=clamp(e^{−0.06(tg−15)},0.25,2)`;
  `hc=locked?90:clamp(30√(day/24),8,90)`; `ev=0.2*evK*ws*max(0,1−min(1.5,w/ws))*liquid` (land ×
  `0.75*soil*(0.4+0.6veg)*(1−ice)`, cap `150*soil`, soil−=`ev/150`); `f=eff*sink*oro*0.5*rainRate*min(1,
  (w/ws)*1.6√rainArea)`; `pr=w*clamp(f,0,0.9)` (supersaturation clamp `w−ws`); soil+=`pr/150`; cloud target
  `clamp(0.2+0.42 clamp(q/ws,0,1)+0.38(1−e^{−rstep/22}),0,0.95)*min(1,1.2*liquid)`; cloud+=0.3*(target−cloud).
- Sea level: `want=round(−500 tanh(1800(share−share0)/500))`; `seaReadM` moves 25% toward want; ocean
  fraction adj: fall `−0.05*(min(f,120)/120 + max(0,f−120)/400)*sea`, rise `(want/70)*0.04*land`; deadband
  0.0008; heights `_seaLevelElev` power 2.2 land, 0.8 sea, 7000 m max.
- Rivers: runoff `r²/(r+1500)` ×0.1 if Tmean<−10; flow `×77000*cosLat*3.17e−5`, accumulate downstream.
- Weathering: `(1/a/W0) Σ_land,biome≠3 cosLat (0.4+0.6 min(1,1.4veg)) (r²/(r+1500))/250
  exp((clamp(Tmean,−40,60)−15)/13.7) * (max(1,co2)/280)^0.3`.
- Carbon: `geo>=1e5`: `co2*=clamp(√(volc/max(0.02,weather)),0.8,1.25)`; else `Δco2=geo*(280/300000)*
  (volc−weather)` clamped ±15%/+5; O2 `Δ=clamp((NPP/110 − (o2/21)(0.6+0.4volc))*21*geo/4e6,±1.5)`.
- Tides: `tideStrength=moonMass/max(0.2,moonDist)^3+extraTide+0.46`; coastal `t=0.55*strength*(1+0.6*land)*
  (elev>−900?1.6:1)`.
- Impact: `R=1.5*size*speed^0.6` cells; `depth=min(0.6,0.16√size*speed)`; edit `−depth e^{−1.6d²}+
  0.3depth e^{−((d−1.05)/0.3)²}`; plant cover `×=1−e^{−d²/3}`; icy water `0.05 size^{1.3}`; dust
  `+=0.15 size^{1.5} speed` (cap 1), decays ×0.985/step, dims S by `1−0.25dust`.
- Clock: 48 steps/year, `DT=657450 s`; spin-up 144 steps at `_spin=0.25`; `geo` per §0.2.
