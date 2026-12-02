# VISUAL-008 — M6 Spike 2.5: planetary scale and continuous world architecture

**Status:** isolated experiment on `m6-spike-2-5-scale`, based on `82c33dd` (cleaned Revision 3 tip).
Not merged, not accepted, production and saves untouched. Spike 3 remains unauthorized.

This revision does not add scenery. It replaces an implicit convention with two explicit contracts — a **scale
contract** (what is authoritative, what is presentation) and a **terrain sampling contract** (what "the ground at this
coordinate" means) — and it measures the consequences of both. It also corrects a diagnosis in Revision 3 that was
wrong, and says so.

## 1. First: Revision 3's scale diagnosis was a category error

Revision 3 reported that the spike draws a cell at 4.889 units while production draws it at 44, and concluded that
relief was "nine times too steep" and canopy "81× too dense". The auditor's objection — that a presentation window is
not an authoritative distance — is the right one, and the repository settles it:

| Source | Statement |
| --- | --- |
| `vis3d-surface-core.js:14` | `const SIZE = 44; // scene units across the window (stylised, never reported as metres)` |
| `vis3d-surface-core.js:15` | `const WINDOW_CELLS = 9; // 9x9 planet cells around the focus tile` |
| `44 / 9` | **4.889 units per cell** — identical to the spike's `CELL_UNITS` |

Production does not draw a cell at 44 units; it draws **nine** cells across 44 units, which is the same local scale the
spike uses. The 44 is a window width, labelled in production's own source as stylised and never reported as metres.
Revision 3 compared a window to a cell and called the difference a defect. It was not one.

What *was* wrong is measured in §3: the spike sampled the recorded grid half a cell east and half a cell south of the
coordinate it named. That single convention error produced the coastal flooding Revision 3 attributed to scale, and it
is now fixed.

## 2. The scale contract (`spike2/scale.js`, 60 checks)

Two layers, and nothing crosses from presentation into authoritative.

### Authoritative (owned by the simulator, read from its own declarations)

| Quantity | Value | Source |
| --- | --- | --- |
| Grid | 144 × 72 cells | `sim.js`: `this.W = W \|\| 144`, `this.H = H \|\| 72` |
| Angular step | 2.5° × 2.5° | `360/144`, `180/72` |
| Cell centre | latitude `90 − (j + 0.5)·2.5`, longitude `−180 + (i + 0.5)·2.5` | `sim.js` |
| Elevation | recorded metres, display clamp −2,500 … +5,000 | `vis3d-surface-core.js`: `worldY` |
| Population | counts per cell | the simulation records individuals, not densities |
| Cell area in metres | **not defined by the simulation** | — |

That last row is the crux. The simulation says how many organisms a cell carries, but never how large a cell is. A
per-cell count is therefore not a density, and any conversion to organisms per square metre is a presentation choice.

### Presentation (declared by the renderer)

| Quantity | Value | Status |
| --- | --- | --- |
| Units per cell | 44/9 = 4.889 | production's window, declared, not authoritative |
| Metres per unit | 1.75 | spike convention |
| Observer height | 0.95 u = 1.6625 m | spike convention |
| Vertical mapping | √ over ±5,000 m → ±4.2 u | spike-local; production is linear |
| Planet radius | 112.045 u, derived from 144 cells of 4.889 u | **derived presentation** |
| Residency | 18 rings, 23 cells | presentation |

### What the contract computes, and why it matters

| Finding | Number | Consequence |
| --- | --- | --- |
| Planet circumference | 704 u = **1,232 m** | the planet is smaller than the relief it draws |
| Recorded relief vs circumference | 7,500 m = **6.1×** | a mountain range taller than the world is round |
| Recorded relief vs equatorial cell | 7,500 m / 8.56 m = **876×** | every cell edge is a cliff unless the vertical axis is compressed |
| Observer vs cell | 1.6625 m / 8.56 m = **19.4 %** | one cell is a thicket, not a landscape |
| Equatorial cell area | 23.9 u² | with ~120 woody individuals per cell, a tower of vegetation |
| Polar vs equatorial cell area | **45.8×** | per-cell counts are not per-area densities at any latitude but the equator |

These are not opinions about style; they are arithmetic on the declared conventions, produced by `contractFindings()` and
asserted in `tests/t_m6_spike2_5_scale.js` (including that the 10,368 cell areas sum to 4πR² within 1e-9, that a row's
area matches a numerical integral, that meridians sum to πR, and that the area ratio matches the sin-difference identity).

### Candidates priced

| | 1. Compressed (today) | 2. Expanded planet | 3. Hierarchical local frame |
| --- | --- | --- | --- |
| Authoritative | angular grid + metres | same | same |
| Radius | 112 u (1.23 km circumference) | 2,500 km declared (109 km cells) | geography only |
| Vertical | √ compression | linear, 1 u = 1.75 m (relief 4,286 u) | linear in a local frame |
| float32 spacing | 6×10⁻⁶ u | **0.125 u = 22 cm** at the planet radius | 1.2×10⁻⁴ u at 2 km |
| Eye vs cell | 19 % of a cell | 0.002 % of a cell | correct by construction |
| Strength | already implemented; whole planet in one scene | honest sizes everywhere | precision, honest metres, both views |
| Limitation | planet smaller than its relief; density forced upward | precision needs camera-relative frames anyway; planet cannot be one mesh | two presentations must meet at a descent seam; largest migration |

**Decision: adopt candidate 3 as the target architecture, and keep candidate 1 as the current *stylised* system view.**
The two are not alternatives to choose between once: the planet seen from space is a stylised body, and the surface a
person walks on is metre-accurate. What candidate 3 removes is the lie that a single global, compressed radius is also
the surface's physical truth. Concretely:

- authoritative state stays `(cell i, j, local metres)`; no presentation distance is ever written back;
- cell footprint is **computed per latitude** (`localFrame().cellWidthMetres` = 109 km at the equator, 77 km at 45°,
  ~2 km at 88.75°), never assumed from a 44-unit window;
- the observer-relative frame renders metres, so a 1.66 m eye, a 4 m tree and a 100 m hill are related honestly;
- residency becomes distance-based (Track D), which is the next implementation step.

Revision 3's canopy budget is retained and reclassified: it is a **presentation** decision about how many individual
crowns to draw per cell, justified by the count-without-area fact above, and it keeps `represented == authoritative`
and `doubleCounted == 0`.

## 3. The terrain sampling contract (`spike2/sampling.js`, 32 checks)

The coordinate convention and the sampler disagreed by half a cell:

```
geoOfCell(i)            = ((i + 0.5)/W)·2π − π      // cell centre at continuous coordinate i + 0.5
S.heightAtCell(P, i, j)                              // integer i means "cell i's value"
heightAt(S, P, fi, fj) = S.heightAtCell(P, fi, fj)  // Revision 3: fi = 62.5 for cell 62 → average of 62 and 63
```

Measured at all 10,368 cell centres, seed 424242, in recorded metres (`spike2/bench-sampling.json`):

| Convention | \|error\| p50 | p95 | max | signed range | coastal cells on the wrong side of the sea datum | max jump at a boundary |
| --- | --- | --- | --- | --- | --- | --- |
| `cornerBilinear` (Revision 3) | 100 m | 824 m | **6,256 m** | −6,256 … +5,227 m | **289 / 1,425 (20.3 %)** | 0.8 m |
| `cellCentredBilinear` (**chosen**) | 0 | 0 | 0 | 0 | **0 / 1,425** | 1.5 m |
| `nearestCell` | 0 | 0 | 0 | 0 | 0 / 1,425 | 307.5 m |

In scene units the maximum is 3.5 u — larger than the observer (0.95 u) — and the +1.57 u Revision 3 reported is a
sample of the same distribution. The worst single coastal cell had its centre drawn 3,839 m away from its recorded
elevation, which is why trunks stood in the water and a bay read as a lake.

**Contract adopted:** continuous coordinates with the cell centre at `i + 0.5`; sample `heightAtCell(P, fi − 0.5,
fj − 0.5)`; bilinear between recorded cells. Proposed tolerances, asserted in tests: centre error ≤ 10⁻⁶ m, land/sea
disagreement = 0 at cell centres, and continuity (no boundary jump beyond the recorded gradient — 1.5 m on the sampled
row, versus 307.5 m for a mesa). The nearest-cell alternative is retained in the module only as the documented failure it
is; Revision 3's note that "sampling at one cell produced cliffs" described this convention, not cell-centred bilinear.

The fix is wired into `spike2/planet.js heightAt`, which all ground heights pass through (mesh, camera, plants, animals),
so mesh and query cannot disagree. Revision 2 and 3 suites pass unchanged — 111 and 110 checks — which is evidence that
the previous tests were not pinning the shifted behaviour.

**Visual check** (`AI-COLLABORATION/renders/m6-spike2/r2-5/screenshots/`): the HUD's "ground under eye vs field" is
`+0.0000 u` at the forest edge, the savanna and the coast; the black band is gone (that was fixed in R3); the forest edge
no longer has trunks at the waterline. The savanna still shows a coarse cell-edge shoreline — a 2.5° cell drawn 8.6 m
wide is a staircase at the shore, and that is a *scale* consequence, not a sampling one (§4).

## 4. Unresolved, and what Track B does not fix by itself

1. **Cell-edge shoreline.** With one cell at 8.6 m, a coast is a staircase of whole cells. Cell-centred sampling is exact
   at centres and continuous, but the shore's shape is the grid's shape. Candidate 3's 109 km cells make this invisible
   at human scale; the compressed presentation cannot.
2. **Vertical compression.** √ still turns 2,500 m into 1.58 u and 5,000 m into 4.2 u. It is now consistent (mesh and
   query agree) but it is not a metre scale.
3. **Density.** Canopy budgets remain the mitigation; the underlying mismatch (120 individuals in a cell whose drawing
   is 8.6 m wide) is unresolved until Track D subdivides cells and streams by distance.
4. **Track D not implemented.** Residency is still 18 rings / 23 cells, not distance bands; large-cell subdivision,
   incremental generation and memory bounds are designed but not built.
5. **Track E not re-run.** Revision 3's crown, fungal and silhouette work is preserved untouched; it has not been
   re-evaluated at the candidate-3 scale because that scale does not exist yet in code.
6. **Track F not measured.** 183.6× overdraw stands from Revision 3. No new geometry was added here, and no GPU timing
   exists; the auditor's point that "fill-bound" was asserted without hardware evidence is accepted.
7. **No hardware qualification.** Everything was measured in Node and a cloud browser; the native-environment
   workstream owns GPU timing.

## 5. Evidence

- `spike2/bench-sampling.json` — the table in §3, raw.
- `AI-COLLABORATION/renders/m6-spike2/r2-5/` — captures, test transcripts, environment record, checksums.
- `AI-COLLABORATION/renders/m6-spike2/r3/` — Revision 3 evidence, indexed retroactively.
- `spike2/R2-5-MANIFEST.md` — every file this branch changes.

## 6. Governance

No production simulation semantics, saves, reference hashes or the canonical renderer were modified. No merge, no
threshold change, no self-acceptance. Revision 3's evidence is preserved, and its scale diagnosis is corrected here
rather than silently rewritten in place.

---

# Continuation — Tracks A–G after the contract review

**Base:** `09b4b20`. Branch `m6-spike-2-5-scale`. Still experimental, still unaccepted.

The contract review accepted the cell-centred sampling direction and the hierarchical architecture, and asked for four
things this section answers with arithmetic: the radius as an experimental parameter, terrain fidelity beyond cell
centres, non-uniform population distribution, and observer-relative streaming. It also asked for two corrections, both
made: the reconciliation's file counts (§F below) and the over-claim that cell-centre exactness is terrain fidelity
(§B — it is not, and the measurements say so).

## A. The radius is a parameter, and no radius makes the recorded counts a forest

`spike2/radius-study.js` → `spike2/bench-radii.json`. Four quantities, five radii, one arithmetic:

| Radius | Cell width | Cell area | Relief / cell | Walk across a cell | Spacing implied by 121 recorded trees | Spacing / 6 m canopy | float32 at the rim |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1,000 km | 43.6 km | 1,904 km² | 0.2 | 8.7 h | 3,967 m | **661×** | 0.06 u |
| 1,750 km | 76.4 km | 5,831 km² | 0.1 | 15.2 h | 6,942 m | 1,157× | 0.06 u |
| **2,500 km** | **109.1 km** | **11,899 km²** | **0.1** | **21.6 h** | **9,917 m** | **1,653×** | **0.125 u** |
| 4,000 km | 174.5 km | 30,462 km² | 0.0 | 34.6 h | 15,867 m | 2,644× | 0.25 u |
| 6,371 km | 278.0 km | 77,277 km² | 0.0 | 55.2 h | 25,272 m | 4,212× | 0.25 u |

The last three columns are the finding. The simulation records a count per cell and never an area, so a count becomes a
density only through a choice of radius. At every planetary radius tested, 121 recorded trees in one cell is **hundreds
to thousands of times sparser than a closed canopy**. At the spike's current presentation (a 4.889-unit cell, 8.6 m) the
same count is a thicket. There is no radius in between: the 144 × 72 grid is a *map*, not a human-scale surface.

Consequences, stated as decisions rather than preferences:

1. **The radius is not the thing to fix.** Treating 2,500 km as "the" radius would be false precision; the table shows
   every radius fails the same density test. 2,500 km stays the experimental default only because it keeps a cell near
   109 km, which makes global geography (`scale.js`) and local streaming (`stream.js`) testable in the same units.
2. **Density is a presentation parameter.** A forest must be declared as "so many rendered representatives per recorded
   individual", with `represented`/`doubleCounted` accounting, exactly as the canopy budget already does. It must never be
   described as the recorded population.
3. **Human-scale surface detail has to be generated below the grid**, constrained by the recorded cell values. That is a
   separate, clearly labelled layer (§B) — not a reinterpretation of the simulation.

## B. Terrain fidelity beyond cell centres (and the over-claim corrected)

Cell-centred sampling is exact at cell centres. It is **not** terrain fidelity, and this revision does not claim it is.
`spike2/fidelity-report.js` → `spike2/bench-fidelity.json`, three seeds × four difficult regions (dense forest, coast,
high relief, high latitude), measured at triangle interiors:

| Property | p95 | max | Units |
| --- | --- | --- | --- |
| Field error (mesh radius vs recorded field at the same point) | **739 m** | **7,243 m** | recorded metres |
| Chord sag (flat triangle below the field) | **2,511 m** | **10,139 m** | recorded metres |
| Ground-query intersection | 2×10⁻¹³ | 4.8×10⁻¹³ | scene units |
| Camera separation (query ground vs rendered triangle along a 40 m walk) | — | **2,077 m** | recorded metres |

Read together: the *query* is exact against the triangle (10⁻¹³), and the *triangle* is a poor approximation of the field
(kilometres of sag). At a 4.889-unit cell with a 7,500 m relief range, an 18-ring chord mesh cannot do better: the
recorded gradient between neighbouring cell centres can exceed 1 km per 8.6 m. This is the strongest argument yet that
the surface must be generated below the grid rather than interpolated across it.

Coast classification after the sampling fix is 0/1,425 disagreements **at cell centres** (measured in
`bench-sampling.json`); between centres the classification is only as good as the triangle, which is why the number above
is reported in metres rather than described as "fixed".

## C. Population distribution: clusters, habitat, and an exact accounting identity

`spike2/distribute.js`, `tests/t_m6_spike2_5_distribute.js` (23 checks). A recorded count is apportioned over 2–5
deterministic grove centres per cell, each individual placed by a hashed radial offset; a placement is rejected if the
ground there is water or outside the cell, retried deterministically, and after the retries the individual becomes
**residual** — represented by a stand, never invented as extra geometry.

- Accounting: `placed + residual == count` in 18/18 cells across three seeds, `doubleCounted == 0`.
- Habitat: 0 placed points on water; a sea cell keeps its whole count as residual (6/6 checked).
- Clustering: 4 clusters, median nearest-neighbour spacing 0.0241 of a cell versus 0.0455 for a uniform fill; 76 % of
  points inside a cluster radius; one quadrant of the forest cell empty.
- Determinism: same seed and cell reproduce identical points in identical order; a different seed or cell does not.

Note what this does *not* do: it does not make the forest denser. At a 109 km cell the same 121 individuals are placed as
four groves separated by kilometres, which is ecologically honest and visually empty — the density decision in §A is what
changes the picture, and it must be declared.

## D. Observer-relative streaming

`spike2/stream.js`, `tests/t_m6_spike2_5_stream.js` (38 checks). Bands are radii in metres (near 150 m, mid 1.5 km, far
60 km), each with a target subcell size; the level is derived per cell from its own width, and enumeration is pruned to
the disc rather than to 4^level, which is what makes a 40 m target inside a 109 km cell affordable at all.

| Observation | Measurement |
| --- | --- |
| Band composition at the forest (2,500 km) | 26 near (level 11), 46 mid (level 8), 700 far (level 5), 441 dropped by the far cap |
| Walking at 1.2 m/step, 240 steps | 0.2 new items per step; no step replaces the plan; no NaN |
| Origin rebasing | 29 rebases over 1,195 m at a 40 m threshold; authoritative position identical to the walk |
| Deterministic return | same keys, same order, same subcells, same geography after a 3 km round trip |
| Disposal | resident map capped at 400; 76,865 evictions reported over 120 moves; re-entry regenerates identical keys |
| Antimeridian / poles | finite, non-empty, bounded plans at ±180° and at ±89.9°; no NaN |

The keys are `c<i>:<j>:L<level>:<si>:<sj>` and contain no origin component, so geographic identity is independent of the
rendering origin by construction. What is **not** done: the live renderer still uses its cell-ring residency. The model is
not wired into `scene.js`; claiming otherwise would be false, and the visual consequence is stated next.

## E. Visual and biological evaluation — honest status

The biological geometry from Revision 3 is preserved untouched; nothing in this revision draws a new organism. The
evaluation that *was* possible is quantitative, and it is not encouraging:

- at 2,500 km, recorded woody counts give one tree per ~98 km² (9,917 m spacing) — the landscapes in Revision 3's
  captures look like forests because the presentation drew a cell 8.6 m wide, not because the simulation holds a forest;
- the terrain mesh sags kilometres between cell centres, so hills read as coarse facets at any radius;
- therefore "a landscape that can be explored, not enlarged tiles" **cannot be delivered by re-scaling the current
  pipeline**. It requires the sub-cell generated layer (§A.3) and the renderer migration to distance bands (§D), neither of
  which exists yet.

No new captures are presented for this revision, because nothing visible changed. The Revision 3 captures remain the
visual evidence, and their limitations stand.

## F. Evidence, and the two record corrections

- Reconciliation corrected: `tests/cal/` went **6 → 94 (+88) → 6 (−88)**; the earlier "82" is replaced with counts taken
  from `git ls-tree` and `--diff-filter`.
- Over-claim corrected: cell-centre exactness is no longer described as terrain fidelity; §B measures what remains.
- Evidence for this continuation: `bench-radii.json`, `bench-fidelity.json`, the two new test transcripts, module
  checksums, and the existing Revision 3 index — all under `AI-COLLABORATION/renders/m6-spike2/`.

## G. What is still open

| Item | Status |
| --- | --- |
| Renderer migration to distance-based residency | **not implemented** (model + tests only) |
| Sub-cell generated terrain detail | **not implemented**; constrained design documented in §A.3 |
| Density convention (rendered representatives per recorded individual) | **decided in principle, not wired** |
| Visual re-evaluation at the local scale | **not possible until the two items above exist** |
| GPU bottleneck / overdraw | unchanged (183.6×), no GPU timing; hardware workstream owns it |
| Hardware qualification of streaming budgets | pending the native-environment workstream |

---

# Track A–D correctness hardening (after `24e2a39`)

Reference directive: M6 Spike 2.5 — Streaming Correctness and Live Landscape Revision. This section covers Tracks A, B, C
and D. **Tracks E, F and G are not delivered** and no capture is claimed (see §Status).

## A. Habitat sampling now uses the corrected contract

`distribute.elevAt` had reintroduced the half-cell shift: it called `heightAtCell(P, i + x, j + y)` where `x, y` are
already continuous cell-local coordinates. It now routes through `sampling.sample(..., CHOSEN)`.

`tests/t_m6_spike2_5_habitat.js` (8 checks) compares five independent quantities on coastal and interior fixtures across
seeds: recorded cell-centre elevation, habitat samples, an analytic bilinear reference computed in the test from `P.elev`,
rendered ground queries, and water classification.

- 360 cell-centre samples: exact.
- 180 between-centre samples: worst |Δ| 9.1×10⁻¹³ m against the test-local bilinear reference.
- The old half-cell path differs on **48/48** sampled points, so the two are genuinely different functions.
- 246/246 placed points lie above the sea datum; 6/6 mesh triangles more than 300 m from the datum classify the same way
  in both paths.
- **5/12 triangles within 300 m of the datum disagree.** This is reported as a measurement, not asserted away: near the
  shoreline the mesh's per-vertex sampling and the cell-centre contract can straddle the datum.

## B. Ownership, replacement, duplicates, budget, hysteresis

`stream.resolve(items)` now performs parent-child replacement with **holes**: a coarser item keeps its uncovered area and
records every finer item inside it as a normalised hole rectangle. An item whose holes leave ≤ 0.1 % of its area is
`replaced` and not drawn. `covers(item, u, v)` is point containment minus holes, and `duplicateProbe` shares no code with
`resolve`.

| Measurement (2,500 km, forest fixture, 3 bands) | Value |
| --- | --- |
| Planned / drawn / replaced | 807 / 807 / 0 (default bands; no coarse item is fully shadowed) |
| Items carrying holes | 6 |
| Overlap area recorded as holes | 1.68 subcell units |
| Duplicate points after replacement | **0 / 1,188** (max cover 1) |
| Duplicate points with replacement disabled | max cover **3** — the probe is not a constant zero |
| Replacement fixture (near 700 m / mid 1,500 m) | 4 replaced of 1,063 planned, 16 holed, 0 shadowed items |
| Budget cap 100 | exactly 100 kept, farthest kept 1,647.5 m, 707 dropped by budget |
| Hysteresis, 12 steps of 3 m | 0.0 band changes per step over ~808 items |

Band edges were also corrected: a subcell whose centre lies just outside a band radius is still admitted when its body
reaches inside, so the edge is covered instead of ringed with holes. The excess is bounded by half a subcell diagonal —
worst case 17.8 % of the near radius, and asserted to stay below 1.5× the radius.

## C. Spherical coverage, checked against an independent enumeration

Coverage is not inferred from finite output. Two independent checks run at the equator, 31°N, 85°N and across the
antimeridian:

1. a slow reference that maps a 2 m grid through `cellOf` to level-12 leaf keys and compares with the planner's expanded
   leaves: **100 %** of reference leaves present at all four fixtures (112, 126, 1,160 and 114 reference leaves);
2. point-in-item containment on a 44 × 44 local grid inside 95 % of the near radius: **100.0 %** at all four.

| Geometry | Value |
| --- | --- |
| Near subcell at 31°N | 53.3 m (level 11) |
| Near level at 85°N | 8 — finer subdivision per metre of latitude, coarser per degree |
| Subcell aspect at 85°N | 11.5 : 1 elongated east-west |
| Subcell aspect at the equator | 1.000 |
| Item keys at ±89.9° | unique, no NaN geometry |
| 6,371 km radius | near band still bounded (≤ 320 items), all distances finite |

## D. Representatives, not new individuals

`spike2/representative.js` separates recorded abundance, habitat distribution, representative density and materialized
geometry, and labels every instance `presentation: true`. Species composition is allocated by largest remainder from the
recorded per-species cover, so no species is invented and none is rounded away.

Recorded forest cell at 31°N (seed 424242): 121 woody individuals, cell area **1.089×10¹⁰ m²** (10,891 km²), best cover
cell on the planet.

| Strategy | Target | Materialized (cap 240) | Representative-only | Unrepresented | Duplicate ownership |
| --- | --- | --- | --- | --- | --- |
| `recorded` | 121 | 93 | 0 | 28 (habitat rejection) | 7 (measured) |
| `canopy` (0.55 cover, 3 m crowns) | 2.12×10⁸ | 188 | 67 | 0 | 25 |
| `density` (250 ha⁻¹) | 2.72×10⁸ | 188 | 67 | 0 | 25 |

The decisive number is the ratio: closing a 3 m canopy over one cell would need ~2×10⁸ instances. That is not a budget
problem to tune away; it means **recorded abundance can never be multiplied into a closed forest**, and the renderer must
build only the representatives local to the observer. Duplicate ownership is computed by recounting ownership keys, and
agrees with an independent recount (test E), rather than returning zero.

## Status after this revision

| Track | Status |
| --- | --- |
| A — habitat sampling | **delivered**, 8 checks, one measured near-datum disagreement reported |
| B — ownership, replacement, duplicates, budget, hysteresis | **delivered at model level**, 28 checks |
| C — spherical coverage and subcell geometry | **delivered at model level**, independently referenced, 28 checks total with B |
| D — representative layer | **delivered at model level**, 22 checks; not wired into the renderer |
| E — live metre-scale landscape prototype | **not delivered**. No streaming integration, no sub-cell reconstruction in the page |
| F — visual captures | **not delivered**. No new capture is claimed; Revision 3 remains the visual evidence |
| G — integrated performance | **not delivered**. `ownership-report.js` is a reproducible Node entry point only; no GPU timing, no claim of smoothness |

Nothing in `scene.js`, `terrain.js`, `crowns.js`, `pop3d.js`, `index.html`, `sim.js`, saves or reference hashes changed.
No merge, no threshold change, no self-acceptance.

---

# Live metre-scale landscape (Track B–E) and ownership corrections

Experimental page: `spike2/live/index.html` (served at `/spike2/live/index.html`). It is isolated: no production module
imports it, and it imports none of the production renderer.

## What the slice actually does

- Samples `P.elev` through `Vis3DSurface.heightAtCell(P, fi - 0.5, fj - 0.5)` — the Track A contract.
- Plans and resolves residency with `stream.plan` / `stream.resolve`; **the mesh honours the hole rectangles**: quads whose
  centre lies in a finer tile's hole are not emitted.
- Builds one metre-scale terrain tile per resident subcell, with a generated relief term (three octaves, ≤ ~9 m, faded
  below 20 m recorded elevation) and a water plane at the sea datum.
- Instances representative vegetation from the recorded species shares (even split when ecology has not run), keyed by
  tile and seed.
- Walks continuously, turns, rebases its origin every 150 m, disposes evicted tiles, and regenerates identical keys on
  return.

## Measured on the integrated renderer (cloud browser, not the native rig)

| Quantity | Value |
| --- | --- |
| Start pose | 52 resident tiles, 6,098 tile triangles, 4,165 vegetation instances, 103 draw calls, ground 66.1 m |
| Resident tiles carrying holes | 2 (35 hole rectangles, quads skipped) |
| Walk | 212 tiles built / 162 disposed, 2 rebases, tiles 50 |
| Return home | 52 tiles, **tile keys identical to the start pose**, 392 built / 340 disposed total, 4 rebases |
| Bench run (150 steps) | median frame 352.7 ms, p95 397.5 ms, worst 425.1 ms, 313,750 triangles / 106 calls peak, 18 rebases, 1,365 built / 1,314 disposed |
| Boot | 547 ms |

The frame times come from a cloud browser whose rAF runs at about 3 fps. They are an environment measurement; **no
smoothness claim is made**.

## Ownership questions resolved

The seven duplicate observations in `representative.js` count instances sharing a 1/64 ownership microcell. They are
**duplicate candidate proposals in the presentation layer**, not duplicate spatial ownership and not duplicate recorded
population: the layer is presentation-labelled, recorded abundance is untouched, and the count is recomputed and matched
against an independent recount in test E. After `resolve`, duplicate spatial ownership measured **0/1,188**, with the probe
returning cover 3 when replacement is disabled, so the detector is real. Intentional transition overlap is bounded by
construction: a coarser tile keeps its uncovered area and records finer tiles as holes, so the only overlap is a tile body
crossing a band radius, never two levels drawing the same ground.

## Polar coverage: an open defect

Strengthening the polar check found a real failure rather than confirming one. At 89.9° the near band covers **12.7 %** of
a 150 m disc, and the subcell aspect there is **573:1** (2.97 m east-west × 1,704 m north-south). The planner chooses the
subdivision level from cell width, so at the pole it produces subcells far shorter in longitude than the disc while their
north-south extent spans kilometres, and only the observer's own column is admitted. The rectangle/disc intersection test
now used is correct and conservative; the level choice is what fails. A polar-aware subdivision (fewer longitude divisions
toward the pole) is required and was **not** attempted here. The ownership suite records the measured 12.7 % and asserts it
stays below 50 % so the defect cannot be quietly forgotten or quietly "fixed" by an assertion change.

## Tracks F and G

- Track F: `EMERGENT-COSMOS-001.md`, `LIFE-001.md` and `CIV-001.md` are published under
  `AI-COLLABORATION/reference/`, indexed in `DESIGN-BIBLE-INDEX.md`. All three repository copies hash to the SHA-256
  digests the attachment interface assigned to the supplied files (21,337 / 31,190 / 32,789 bytes), which is stronger
  evidence of byte identity than the earlier transcription-only claim.
- Track G: `spike2/live/` provides the reproducible entry point (`?bench=1&pace=90`, `window.__liveBench`) for the
  qualified native rig. Integrated measurements exist for this environment only.

## Status of Tracks B–E

| Track | Status |
| --- | --- |
| B — minimum explorable landscape | **delivered as an experimental slice**: one forest biome, real tiles, streaming, holes honoured, rebasing, disposal, deterministic return |
| C — visual quality | forest interior and edge are recognizable at human scale; grassland, coast, mountain and fungal scenes are **not** integrated |
| D — interaction evidence | scripted walk captured in five screenshots plus JSON; continuous movement is real frames, but the capture used a distance-per-step multiplier because the cloud browser runs at ~3 fps |
| E — performance | integrated measurements recorded; **no hardware claim**, native rig not used |
| Polar coverage | **open defect**, 12.7 % at 89.9° |

---

# Revision 2 — renderer correctness, polar fix and design bible

Reference: audit of `b1a16c4` (LIVE-01 … LIVE-10). This revision addresses A, B, D, E and G of the directive. Track C
(real ecological fixtures) and Track F (additional biomes) are **not** delivered.

## Resource ownership (LIVE-01, LIVE-05)

Instanced vegetation geometry and material are shared across resident tiles and are tagged `userData.owned = false`;
teardown counts them as *skipped* rather than disposing them. Terrain buffers and per-tile materials are tile-owned. In the
captured runs: **0 shared disposals**, 165–339 shared resources reached by teardowns and preserved, 55–113 tile-owned
disposals. `mergeParts` now expands indexed parts *before* sizing its buffers, so triangles can no longer be truncated;
`selfTest()` reports 0 problems over 232–236 meshes (complete triangles, matching attribute lengths, finite positions).

## Hierarchical ownership (LIVE-03, LIVE-04)

The mesh grid is chosen so every hole edge lies on a grid line, so a quad is either wholly the finer tile's (omitted) or
wholly the coarser tile's (emitted) — no centre approximation, no seams. Vegetation is filtered through the same mask.
Resident tiles store a hole signature and are rebuilt when it changes even though their geographic key has not. Measured:
2–4 resident tiles carrying 30–33 holes at the captured poses.

## Rebase without reconstruction (LIVE-06)

A rebase translates each resident group by the anchor delta instead of disposing and rebuilding. The rebase log records
`{disposedByRebase: 0, builtByRebase: 0}` at the observed rebase; total rebase-attributable disposals are **0**. Residency
now runs before the camera is placed, removing the one-frame stale camera frame.

## Polar coverage (LIVE-07) — now a positive gate

The old scheme chose one level from cell width; at 89.9° that produced 2.97 m × 1,704 m subcells (573:1) and 12.7 %
coverage. Three changes fix it: level chosen **per axis**, cell width taken as the narrower of row-centre and observer
latitude, and wrapped column enumeration made duplicate-free. Measured coverage is now **100 %** at the equator, 31°N, 60°N,
85°N, ±89.9° and the antimeridian, with 36–41 near items and a 1.12:1 polar subcell (47.6 m × 53.3 m). The known-defect
assertion has been replaced by `> 97 %` gates; that replacement is recorded here deliberately.

## Benchmark and deterministic return (LIVE-08, LIVE-09)

The bench finalises once (verified immutable across a 3 s re-read) and separates measured tile builds (930 samples: median
0.1 ms, p95 0.4 ms) from frame intervals. A rebase re-check gives **identical ground** before and after return
(66.12897116121557 m both times); the earlier 66.1 vs 65.7 discrepancy was a stale HUD read, not terrain drift, and the
HUD now refreshes on demand.

| Run | median frame | p95 | worst | triangles peak | calls peak |
| --- | --- | --- | --- | --- | --- |
| revision 1 | 352.7 ms | 397.5 ms | 425.1 ms | 313,750 | 106 |
| revision 2 | 244.6 ms | 287.6 ms | 333.9 ms | 139,922 | 56 |

Both are cloud-browser measurements at ~3 fps rAF. **No hardware smoothness claim.**

## Not delivered

- **Track C (real ecology):** the page still uses fixed presentation density with an even species split because it does
  not run simulation years. `representative.js` is not yet driving placement. This remains the largest gap.
- **Track F (biomes):** forest only; grassland, coast, mountain, fungal and mixed scenes are not integrated.
- Ground detail still uses a planar metric approximation rather than seam-aware spherical generation.

---

# Revision 3 — ecology first, then geometry

The directive's primary objective was ecological integration; this revision leads with it.

## Track A — the landscape is derived from recorded ecology

The page now runs **3 simulated years** of the production simulation (seed 424242, rules untouched) and reads the
recorded species covers. Species identity, mix and density all come from those records:

- geometry is chosen from each species' own descriptors (`leafType` → conifer/broadleaf, recorded height → shrub,
  fungal species → fungal silhouette) rather than a fixed split;
- the instance budget is allocated by recorded cover share through `representative.localRepresentatives`, a tile-scoped
  extension of `planCell` that keeps its largest-remainder allocation and presentation labelling but never enumerates a
  whole cell;
- a cell whose recorded cover is zero produces **no** instances; terrestrial instances below 0.4 m are excluded;
- the hardcoded `121 per cell` and the even species split are gone. Recorded cover, estimated stems and presented
  instances are reported as three separate numbers.

Two contrasting fixtures, both chosen from the records and captured in the browser:

| Fixture | Recorded cover | Woody / low | Presented | Composition |
| --- | --- | --- | --- | --- |
| wooded (36.25°S 41.25°E) | 1.098 | 0.959 / 0.138 | 3,404 | conifer 907, broadleaf 2,158, shrub 339 |
| open low vegetation (16.25°S 3.75°W) | 1.313 | 0 / 1.313 | 4,637 | low vegetation 4,637, no trees |

The same renderer produces both; only the ecology differs. Screenshots: `r3-forest.png`, `r3-grass.png`.

## Track B — anisotropic rendering

`tileExtent` and every other consumer now use both `nw` and `nh`. Rendered extents were compared against an independent
geographic reference (cell width from the longitude span at the tile's own latitude):

| Fixture | Max width error | Anisotropic keys observed | Aspect range |
| --- | --- | --- | --- |
| wooded | 0.016 % | `L8x9`, `L11` | 0.81–1.61 |
| open | 0.006 % | `L8x9`, `L11` | 0.96–1.92 |
| 70°N | 0.059 % | `L7x9`, `L10x11` | 0.68–1.37 |
| antimeridian (179.99°) | 0 % | `L11`, `L9` | 1.00 |

Screenshots: `r3-high-latitude.png`, `r3-antimeridian.png`. The 70°N fixture has zero recorded cover (oceanic cell), so
it demonstrates geometry, not vegetation.

## Track C — exact ownership

Mesh grids are now dyadic (8, raised to the largest hole denominator as a power of two), so every hole edge is a grid
line; a quad is wholly owned or omitted. Planner ownership compares **both** axes, and the "fully replaced" decision uses
the exact union area of the hole rectangles instead of an 8×8 sample. No sampled ownership counter is used as evidence
for mesh correctness: `selfTest()` reports mesh problems, and the extents probe checks dimensions independently.

## Track D — resource lifecycle

Instanced meshes now release their instance buffers (`InstancedMesh.dispose()`), while shared geometry and material stay
alive. The un-incremented `sharedDisposals` counter was replaced by a measured identity check over all four shared kinds.
Observed: 180 instanced meshes built, 0 shared disposals, 0 mesh problems. Diagnostic histories are bounded at 400 samples.
Context-loss restore was **not** tested.

## Track E — geographic rebasing

Tile geometry is built around a per-tile anchor with the anchor's own longitude scale, and placed by the single transform
the camera uses. A rebase recomputes every resident group's position with the new origin latitude instead of adding a
fixed delta, so retained and new tiles agree. Measured previously: 0 tiles disposed or built by a rebase.

## Track G — evidence

`r3-ecology.json` holds the fixture measurements, extents, resource counts and the explicit not-claimed list. The
revision-2 screenshot `r2-1-interior.png` **was** absent from the published tree at `61273da`; it is republished here and
the absence is recorded rather than hidden.

## Not delivered

- Fungal habitat and coastline/mountain environments: fungal cover was zero in both selected fixtures, so no fungal
  scene was demonstrated.
- Low vegetation uses the shrub silhouette; there is no grass-blade geometry.
- Context loss and restoration were not exercised.
- No native performance measurement; all frame numbers are cloud-browser environment measurements.

---

# Revision 4 — allocation contract, two kingdoms, rendered-geography probes

## Track A — allocation contract (LIVE-R3-01, LIVE-R3-02)

`localRepresentatives` now takes **raw recorded covers** and normalises them itself; the allocation can never exceed the
presentation budget for cover sums below, equal to or above one. Zero cover yields **no** representatives (never an even
split), invalid weights are dropped, and the reported totals separate allocated, habitat-rejected, budget-suppressed and
materialised representatives. Positions hash the **complete tile key** with FNV-1a, so keys of equal length and first
character no longer share layouts. Lineage identity travels separately from the render model, so two conifer lineages
remain distinguishable while sharing a silhouette. Thirteen independent arithmetic checks cover this contract.

## Track B — two kingdoms and five habitats (LIVE-R3-03)

The catalogue is built from `P.species` **and** `P.fungi`; kingdom is a record, never a name match. Low herbaceous plants
now use a grass tuft rather than a shrub.

| Fixture | Cover | Woody / low / fungal | Presented |
| --- | --- | --- | --- |
| wooded 36.25°S 41.25°E | 2.528 | 0.959 / 0.036 / 0.102 | 3,234 |
| open 16.25°S 3.75°W | 2.318 | 0 / 0.756 / 0.557 | 3,600 |
| fungal 16.25°S 6.25°E | 0.860 | 0 / 0 / 0.852 | 3,622 (3,598 fungal) |
| mixed 41.25°S 31.25°E | 2.546 | 0.485 / 0.084 / 0.429 | 3,008 (600 conifer, 476 fungal) |
| zero 63.75°N 11.25°E | 0 | 0 / 0 / 0 | 0 |

The fungal fixture is the evidence the previous revision lacked: fungal cover now drives fungal instances.

## Track C — one coordinate contract (LIVE-R3-04, LIVE-R3-05)

Vertices are metres around each tile's own anchor; the group is placed by the single `toLocal(anchor)` transform, and
`tileExtent` is anchor-relative, so the anchor translation is never applied twice. `toLocal` wraps the longitude
difference. Verification uses actual transformed vertices: each is converted back to geography and forward again through
an independent wrapped transform. Maximum vertex error: **0.016 m** across all five fixtures; extent width error 0 %.

## Track E — eviction campaign (LIVE-R3-06)

Twelve advances (480 m) produced 123 tile evictions and **597 instanced-mesh disposals** against 907 constructions, 310
live, **0 shared disposals** and 0 mesh problems. The disposal path is exercised, not merely present.

## Track G — split timings (LIVE-R3-07)

Planning and ownership resolution are timed in separate intervals (`t1 - t0` and `t2 - t1`). Timing arrays and build
durations are bounded at 400 samples. Native performance remains unmeasured.

## Not delivered

- Context-loss restore, triangle-intersection continuity between resolutions, and the 64-subdivision ownership cap were
  not exercised.
- A walk-back return test was not run; the reset-return fixture is reported alone.

---

# Revision 5 — reporting repair, one projection scale, candidate evidence

- **Five-category consumers corrected:** `cellEcology` groups low vegetation as shrub + grass and fungal cover from index
  4; the HUD iterates the whole catalogue with labels derived from it, so no duplicated mapping remains. Corrected counts
  now match an independent scene recount exactly (forest 3,234 = per-tile sum = `InstancedMesh.count` sum).
- **One projection scale:** widths, vertex sampling and anchor placement all use `cos(home latitude)`, removing the
  anchor-vs-observer scale mismatch. Sampled vertex error stays at 0.016 m.
- **Two return campaigns:** walk-back returns to the identical pose, keys and instance total with a 0.0007 m ground
  difference; reset returns the same pose and ground exactly.
- **Live accounting:** residency is enumerated from the scene; final teardown disposes 56/56 resident tiles with zero
  shared disposals.
- **Test reporting:** the allocation transcript now derives its total from executed assertions (15 passed).

## Defects found while doing this

- The **mixed** fixture is not distinct: its selector resolved to the same cell as the wooded fixture.
- Stable identity across LOD transitions remains unimplemented; identity is deterministic per tile key only.
- Context restore, shared-edge height agreement, the 64-subdivision proof and native performance remain unexecuted.
