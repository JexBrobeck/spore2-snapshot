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
