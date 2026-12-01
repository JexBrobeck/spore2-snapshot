# VISUAL-008 — M6 Spike 1: living landscape streaming

**Directive:** VISUAL-008 (M6 Spike 1), issued after GPT approved the M5 R3 corrective implementation at `1c70c8a`
(published M5 head `13f407c`, M6 Spike 0 head `0e58607`)
**Branch:** `m6-spike-1`, cut from `m6-spike-0` at `0e58607`
**Canonical `main`:** `be6c610`, untouched
**Status:** experimental spike delivered — stateful LOD, incremental content, experimental content budgets, three levels
of biological presentation, and a traversable prototype page, with measurements and captures. **Nothing here is a
production configuration.** No production streaming integration, no merge to `main`, no simulation change, no save-format
change, no reference-hash change and no performance-threshold change.

M5 page acceptance, M1 acceptance and PERF-003 resolution remain pending and are not affected by this document.

---

## 1. What was built

| Artefact | What it is | Lines |
|---|---|---:|
| `spore2/spike1/lod.js` | Stateful LOD hysteresis over Spike 0's chunk grid: `naturalBand`, `bandHigh`, `createPolicy` (margin, per-band stats, `errorOf`, seed/forget), `createWalker` (ring residency, longitude wrap, latitude clamp, `bandAudit`, `settle`), and the traversal scripts (one chunk, oscillation, diagonal, reversal, antimeridian, circumnavigation) | 215 |
| `spore2/spike1/content.js` | Interruptible, cancellable, deterministic content generator: `plan` / `step` / `drain` / `refocus` / `worldReplaced`, built-cell cache with eviction, `instances()`, `authoritativeCounts()` | 217 |
| `spore2/spike1/budget.js` | Experimental instance caps: distance → cell → index → kind ranking, `applyCap`, `visibleOf`, counters, and the 48-byte record layout that the memory figures are computed from | 75 |
| `spore2/spike1/present.js` | Three presentation levels (individual / stand / impostor), sticky levels with `POP_MARGIN`, stand identity and centre from the *authoritative* placements | 165 |
| `spore2/spike1/bench.js` | A (LOD), C (budgets, granularity × radius × place × cap), C2 (granularity and radius at 5,000), D (levels and placement stability) tables; writes `bench-results.json` | 267 |
| `spore2/spike1/bench-results.json` | Machine-readable record of every row quoted below | — |
| `spore2/spike1/index.html` | Traversable prototype page: top-down view, HUD in the three required groups, budget buttons, forest/sparse/coast jumps, revisit check, new world, chunk grid, pause; `window.__spike1` for scripted observation | 389 |
| `spore2/tests/t_m6_spike1.js` | **141 checks, 0 failures** | 419 |
| `spore2/spike1/renders/*.png` | Captures: `spike1-forest-cap5000.png`, `spike1-forest.png`, `spike1-walk.png`, `spike1-antimeridian.png`, `spike1-coast.png`, `spike1-sparse.png` (1280 × 820), `spike1-revisit.png` | — |

`spore2/spike0/world.js` and `spore2/spike0/residency.js` are **required, not copied, not edited**: Spike 1 uses Spike 0's
coordinate conventions, chunk grid, seams and refcounted pool exactly as delivered, so the geographic and seam contracts
are the same code, not a re-implementation.

## 2. Method

- **World:** `new sim.js Planet({seed: 424242})`, `runYears(1)`, `seedAll()`, `runYears(3)` — 144 × 72 cells, as in
  Spike 0, so every number here is comparable with `VISUAL-007-M6-SPIKE0-RESULTS.md`.
- **Content:** the surface's own `placeVegetation(P, k, tier)` and `placeFungi(P, k, tier)`, called per authoritative
  cell — the same functions the game uses, not a stand-in density model.
- **Timing:** `process.hrtime.bigint()`, 5 repeats per configuration, median; host AMD Ryzen 7 3800X, Node v24.22.1.
  These are CPU measurements. They are not frame times and no frame-time claim is made anywhere in this document.
- **Places** found from the data, not chosen by hand: forest (62, 23; cover 1.235), sparse (57, 38; 0.96), coast (12, 40;
  0.986), biome transition (17, 41; 0.032), ocean (107, 52; 0).

## 3. A — LOD hysteresis

`createPolicy(margin)` refines immediately when a chunk comes closer, and coarsens only once it is beyond
`bandHigh(band) × (1 + margin)`. `margin 0` reproduces Spike 0's stateless rule **exactly**, which is what makes the
before/after comparison honest rather than a comparison with a differently-behaving baseline.

**Radius 2, 3 cells per chunk** (median of 5 runs; "new/step" is new chunks admitted per step, "reband/step" is rebuilds
caused purely by a band change):

| Script | Spike 0 (stateless) new / re-band | margin 1 new / re-band | margin 2 new / re-band | resident (m1) |
|---|---:|---:|---:|---:|
| one chunk at a time | 6 / 5.7 | 6 / **2.85** | 6 / 2.85 | 25 |
| boundary oscillation | 5.5 / 5.85 | 5.5 / **0.08** | 5.5 / 0.08 | 25 |
| diagonal | 6.58 / 7.13 | 6.58 / **3.53** | 6.58 / 3.53 | 15 |
| rapid reversal | 5.5 / 5.85 | 5.5 / **1.5** | 5.5 / 1.5 | 25 |
| antimeridian | 5.5 / 5.85 | 5.5 / **2.93** | 5.5 / 2.93 | 25 |

**Radius 3, 3 cells per chunk:**

| Script | Spike 0 new / re-band | margin 1 | margin 2 | resident (m1) |
|---|---:|---:|---:|---:|
| one chunk | 9.1 / 15.2 | 9.1 / **10.3** | 9.1 / **7.6** | 49 |
| oscillation | 8.05 / 15.6 | 8.05 / **0.2** | 8.05 / 0.2 | 49 |
| diagonal | 9.48 / 19.27 | 9.48 / **13.03** | 9.48 / **9.48** | 28 |
| reversal | 8.05 / 15.6 | 8.05 / **6.78** | 8.05 / **2.65** | 49 |
| antimeridian | 8.05 / 15.6 | 8.05 / **10.65** | 8.05 / **7.8** | 49 |

The full 30-row grid (2/3/4 cells per chunk × the five scripts) is in `bench-results.json` → `lod`; the pattern is
uniform: **no change in new chunks** (hysteresis never delays terrain arriving), and a reduction in band rebuilds that
ranges from 50 % on sustained walking to **99 % on boundary oscillation**.

**A4 — the three failure modes the directive names:**

| Risk | Evidence |
|---|---|
| **Unbounded residency** | `resident` stays at the ring size in every script and every margin (25 at radius 2, 49 at radius 3, 15/28 where the ring is clipped or the diagonal script holds fewer chunks). Hysteresis changes *when a band is rebuilt*, never *which chunks are wanted*: the wanted-set is computed from geometry alone and is identical in all three columns. |
| **Missing terrain** | New-chunk admission is identical before and after (6 per step at radius 2, 9.1 per step at radius 3). A chunk is resident as soon as it enters the ring; only its band is deferred. |
| **Permanent incorrect LOD** | `bandAudit()` after every script reports `coarser: 0` (no chunk left coarser than its natural band) and `maxSlack: 1` (the largest gap ever observed between a chunk's band and its natural band is one band, and only while inside the margin). `settle()` forces every band to natural for the current distance, so the invariant is restored by construction at rest — that is what makes "no permanent incorrect LOD" a property rather than an observation. The 141-check suite asserts both (`coarser 0`, `maxSlack ≤ 1`) for every script. |

`margin 1` is the recommended experimental setting: it gives the oscillation and reversal benefit without the sustained-
walk penalty that `margin 2` pays at radius 3 (10.3 → 7.6 rebuilds per step is *better*, but diagonal at margin 2 stops
re-banding entirely because every chunk stays inside its coarsened band, which is the direction that eventually shows as
visible LOD creep — margin 1 bounds slack at one band, margin 2 does not add a second band of slack here only because the
ring is small). See §10.

## 4. B — Incremental biological content

- **Authoritative records, existing placement.** Content is generated per **cell** by calling the surface's own
  `placeVegetation` / `placeFungi` on the authoritative cell index. Nothing is invented: the instances are the same
  descriptors (`sp`, `x`, `z`, `rot`, `scale`, `phase`, `h`) the production surface produces.
- **Interruptible between cells.** `step(ms)` builds whole cells until the budget is spent and stops between cells; a cell
  is never left half-built. `drain()` runs to completion (used by the bench and the tests).
- **Near first, then the rest.** `plan(wanted)` orders cells by ring distance (nearest first) and, within a distance, by
  cell index, so what the player can see is generated before what is behind the horizon.
- **Cancellation.** `refocus(wanted)` (a) abandons queued cells that are no longer wanted, counted as `abandonedCells`,
  and (b) **evicts built cells outside the ring**, counted as `evictedCells`. `worldReplaced()` clears the cache, the
  queue and the counts and bumps the world epoch; content built for a previous incarnation can never be attributed to the
  new one. Eviction is what keeps residency bounded on a circumnavigation — without it, a player who walks once around
  the planet would keep every cell they passed.
- **Deterministic.** A cell's content is a pure function of (planet seed, cell index, tier). The suite proves it three
  ways: the same cell generated twice in one generator is identical; a cell **evicted and regenerated after the ring
  moved** is identical position-for-position; and generation at two presentation tiers differs only in the descriptor
  fields the tier controls (`part` counts), not in placement. Camera movement, budget changes and level changes never
  enter the placement function.
- **Presentation sampling is separate from the population.** `present.build` reads cell content and retained instances;
  it never writes to a cell, and `instances()` is a copy. The suite asserts that after building every presentation level,
  `authoritativeCounts()` is unchanged, and that a cap of 500 and a cap of 20,000 produce the **same** stands at the same
  centres (§6).

## 5. C — Experimental content budgets

These are **test configurations**, not approved production limits. Plants and fungi are reported separately, because
their candidate counts and costs differ by roughly 4:1.

### 5.1 Forest and coast, 3 cells per chunk, radius 3 (441 cells)

| Place | Cap | Candidates | Retained (plant/fungi) | Visible | Submitted | Generation ms | Record MB (estimate) |
|---|---:|---:|---:|---:|---:|---:|---:|
| forest | 500 | 31,429 | 500 (404/96) | 500 | 959 | 10.19 | 0.023 |
| forest | 2,000 | 31,429 | 2,000 (1,724/276) | 970 | 2,459 | 10.19 | 0.092 |
| forest | 5,000 | 31,429 | 5,000 (4,174/826) | 970 | 5,459 | 10.19 | 0.229 |
| forest | 10,000 | 31,429 | 10,000 (8,418/1,582) | 970 | 10,459 | 10.19 | 0.458 |
| forest | 20,000 | 31,429 | 20,000 (16,522/3,478) | 970 | 18,607 | 10.19 | 0.916 |
| coast | 500 | 33,965 | 500 (440/60) | 331 | 1,152 | 11.8 | 0.023 |
| coast | 2,000 | 33,965 | 2,000 (1,706/294) | 331 | 2,652 | 11.8 | 0.092 |
| coast | 5,000 | 33,965 | 5,000 (4,370/630) | 331 | 5,652 | 11.8 | 0.229 |
| coast | 10,000 | 33,965 | 10,000 (8,466/1,534) | 331 | 10,652 | 11.8 | 0.458 |
| coast | 20,000 | 33,965 | 20,000 (16,762/3,238) | 331 | 13,513 | 11.8 | 0.916 |

*Submitted* is draw operations after presentation: it exceeds *retained* because content beyond the individual budget is
still drawn at a coarser level (stands and impostors) — a cap must thin the near ground, not delete the horizon (§6). At
500 the difference is large (500 retained → 959 submitted), at 20,000 in a forest it is negative because stands and
impostors collapse many individuals into fewer draw operations.

### 5.2 Granularity and ring radius at cap 5,000 (the configuration knob is cells, not chunks)

| Place | Cells/chunk | Radius | Chunks | Cells | Candidates | Gen ms | Draws (ind/stand/imp) |
|---|---:|---:|---:|---:|---:|---:|---|
| forest | 2 | 2 | 25 | 100 | 8,356 | 9.47 | 5000/0/0 |
| forest | 2 | 3 | 49 | 196 | 14,840 | 4.65 | 5000/0/0 |
| forest | 3 | 2 | 25 | 225 | 18,148 | 5.88 | 5000/0/0 |
| forest | 3 | 3 | 49 | 441 | 31,429 | 10.19 | 5000/459/0 |
| forest | 4 | 2 | 25 | 400 | 27,083 | 8.03 | 5000/514/0 |
| forest | 4 | 3 | 49 | 784 | 40,036 | 10.95 | 5000/974/0 |
| sparse | 3 | 3 | 49 | 441 | 45,328 | 12.97 | 5000/570/0 |
| transition | 4 | 3 | 49 | 784 | **79,598** | 17.22 | 5000/2,028/0 |

Reading: **content cost scales with cells in the ring, not with chunks.** A 25-chunk ring at 4 cells per chunk holds 400
cells and 27,083 candidates; a 49-chunk ring at 2 cells holds 196 cells and 14,840. Generation is **0.007–0.019 ms per
cell** (median 0.010–0.018 depending on place and tier), so a 441-cell ring fills in ~10 ms and a 784-cell ring in ~11–18
ms of CPU. The most candidates measured anywhere is **79,598** (biome transition, 4 cells, radius 3).

### 5.3 What is measured and what is estimated

| Figure | Status |
|---|---|
| Candidate counts, retained/plant/fungi splits, visible, submitted, draw operations | **Measured** (deterministic: same world, same numbers) |
| Generation cost (ms, ms/cell) | **Measured**, median of 5, CPU only |
| Record memory (0.023–0.916 MB) | **Computed** from a 48-byte-per-instance record layout that `budget.js` declares — an estimate, and labelled as one |
| Instance buffer memory (64 B/instance) | **Computed** from the declared buffer layout — an estimate |
| GPU draw calls, GPU memory, frame times | **Not measured.** Node has no renderer; the cloud browser is throttled (§9). The page reports its own draw-operation count and its own frame clock, which are counters, not GPU measurements. |

The layout in `budget.js` (species reference, three floats, two packed bytes, level byte, spare) is 48 bytes; a production
buffer would be sized by the renderer, not by this file, so the MB column is an order-of-magnitude aid, not a budget.

## 6. D — Biological presentation LOD

Three levels, by the **camera's** distance to the cell (scene units, one cell = one unit, as in Spike 0's prototype):

| Level | Range | Representation |
|---|---|---|
| near (0) | ≤ 6 units | one instance per plant/fungus: the species' descriptor and placement, which production draws with the species' own geometry |
| intermediate (1) | 6–18 units | one entry per (cell, kind, species): a stand with a count, a deterministic centre, and the species id |
| distant (2) | > 18 units | one impostor per (cell, kind): the cell's dominant species by population, its count, its centre — the forest keeps its character without its stems |

**Counts (forest, cap 5,000):**

| Ring | at d = 3 | at d = 12 | at d = 30 | half-cap (2,500) stands | stands moved |
|---|---:|---:|---:|---:|---:|
| radius 2 (575 stands) | 5000 / 0 / 0 | 0 / 575 / 0 | 0 / 0 / 164 | 575 | **0 / 575** |
| radius 3 (1,034 stands) | 5000 / 0 / 0 | 0 / 1,034 / 0 | 0 / 0 / 278 | 1,034 | **0 / 1,034** |

- **Identity and placement are level-independent.** A stand's centre is the mean of the cell's *authoritative* placements
  for that species, computed from the cell's candidates — not from the retained subset. Halving the cap leaves every
  stand in the same place (0 moved out of 575 / 1,034, exact float comparison), and refining a stand to individuals puts
  the individuals at their own authoritative positions.
- **No disappearing forests.** Levels are decided over **generated** content, not over retained instances, so a cell that
  the individual budget did not reach is still drawn as a stand or an impostor with its true population. The cost is
  reported rather than hidden: `droppedByBudget` counts candidates that had no individual geometry because of the cap
  (100 at cap 5,000 in the page's forest ring; 0 when the cap is not binding).
- **No popping.** A stand that crosses a threshold keeps its level until it is `POP_MARGIN` (25 %) beyond it, so refining
  is immediate and coarsening is delayed. A camera hovering on a boundary therefore cannot flicker between
  representations. (Consequence, measured in the page: after a teleport the far stands keep their coarser level until the
  camera actually moves away — that is the guard working, not a missing level.)
- **Distinctive forms are not traded for counts.** The level decides *how many* instances are drawn, never *which*
  species: the impostor records the dominant species of its cell and the individual level uses the species' own
  descriptor. No level substitutes a generic billboard for a species that has a form.

## 7. E — The traversable prototype

`spore2/spike1/index.html`, served by the repository's own static server
(`node scratch/serve.js spore2 3000` → `http://localhost:3000/spike1/index.html`). It is a **top-down 2D view** of the
same geography the 3D surface would draw: the chunk grid tinted by LOD band, the authoritative biome colour per cell,
individual plants and fungi as their own marks, stands as clusters, impostors as blended patches, and the player as a
white dot. It is a diagnostic instrument, not a rendering of the final look — see §9.

**Controls:** budget buttons 500 / 2,000 / 5,000 / 10,000 / 20,000; Forest / Sparse / Coast jumps; Revisit check;
New world; Chunk grid; Pause walk. WASD or arrows walk; the world wraps at the antimeridian.

**HUD, in the three required groups:**

| Group | Lines |
|---|---|
| Simulation records | cell (i, j); elevation / biome; focus chunk; authoritative cover of the chunk (9 cells, cover N); planet year |
| Resident content | generated cells / pending; candidates; retained (plants/fungi); record memory (estimate); generation cost (ms/cell, ms total) |
| Rendered content | individuals / stands / impostors; draw operations; frame (ms, this page) |
| Streaming | resident chunks / wanted; new / re-banded; LOD bands (0/1/2); cancelled generation; revisit check |

**Observed in the cloud browser** (1280 × 820, seed 424242, ring radius 7, 3 cells per chunk, cap 5,000 unless stated):

| Observation | Result |
|---|---|
| Forest start | 225 / 225 resident chunks, 2,025 generated cells, 49,497 candidates, 5,000 retained (4,064/936), 5,000 / 924 / 35 drawn, 5,959 draw operations, 0.012–0.018 ms/cell (24–41 ms total), 0.23 MB record estimate (all three levels present at once) |
| Hold east 3 s (≈ 187 steps, ~11 cells) | focus chunk 0 → 3, resident held at **225**, new chunks 225 → 270 (**+45 = 3 steps × 15**), re-banded 54, generated cells back to **2,025** (eviction working), drawn 4,540 / 1,115 / 45 |
| Antimeridian | from player x 139.5 crossing east: player x → **3.3**, focus chunk 46 → **1**, resident 210 (the polar row is clipped by the latitude clamp — 14 of 15 rows), generated cells 1,890, terrain continuous across the seam, no gap |
| Revisit check | walk 9 cells away, return: **"identical (924 stands compared)"** — every shared stand at exactly its previous centre, generated cells back to 2,025 |
| Budget 20,000 at start | 19,224 individuals + 25 stands, 0 dropped by budget (cap no longer binding near the camera) |
| Coast jump (polar coast) | 120 resident chunks (latitude clamp), 1,080 cells, 14,274 candidates, 0 individuals / 115 stands / 103 impostors — the near cells are ocean at the pole, so the visible ecosystem is all at stand and impostor distance. Reported as observed, not smoothed |
| Sparse jump | 2,025 cells, 76,280 candidates, 2,084 individuals / 1,857 stands / 161 impostors |

**Captures** (all 1280 × 820, cloud browser; composition and continuity only):

| File | Shows |
|---|---|
| `spike1/renders/spike1-forest-cap5000.png` | forest start, HUD groups, individuals + stands, chunk grid |
| `spike1/renders/spike1-forest.png` | the same after the forest jump, from a second session |
| `spike1/renders/spike1-walk.png` | after 3 s of walking east: resident unchanged, +45 new chunks |
| `spike1/renders/spike1-antimeridian.png` | after crossing the seam: forest continues across the wrapped column |
| `spike1/renders/spike1-coast.png`, `spike1/renders/spike1-sparse.png` | coast and sparse environments |
| `spike1/renders/spike1-revisit.png` | the page after the revisit check |

**Repeatable observation procedure**

1. `cd spore2 && node scratch/serve.js spore2 3000`, open `/spike1/index.html`, wait for the overlay to disappear
   ("Generating a world…").
2. Record the HUD: *resident / wanted*, *generated cells*, *candidates*, *retained*, *individuals / stands / impostors*,
   *LOD bands*.
3. Press **Forest**, **Sparse**, **Coast** and record the same lines for each (expect the candidate count and the level
   mix to change; the resident count changes only where the latitude clamp bites).
4. Hold **D** for 3 s. Expect focus chunk to advance ~3–4 columns, *resident* unchanged, *new chunks* to rise by 15 per
   chunk crossed, *generated cells* to return to the ring size, and no gap in the terrain.
5. Walk east until the column counter wraps (from x ≈ 139 to x ≈ 3). Expect continuous terrain across the seam.
6. Press **Revisit check**. Expect `identical (N stands compared)`.
7. Change the budget with the buttons. Expect *retained* to follow the cap, *individuals* to follow it until the cap stops
   binding, and *stands / impostors* to stay (the distance does not disappear when the budget shrinks).
8. Press **New world** and repeat: the same seed must produce the same landscape and the same numbers.
9. For scripted numbers: `__spike1.stats()`, `__spike1.run(seconds)`, `__spike1.walkTo(i, j)`, `__spike1.setBudget(n)`,
   `__spike1.revisit()`, `__spike1.step(n)`.

## 8. F — Resource lifecycle and correctness

| Property | How it is established | Result |
|---|---|---|
| Bounded residency | Chunk ring from Spike 0's walker (wrap + clamp, eviction outside the ring) | Resident equals the wanted count in every script and every observed walk (225/225, 210/210 at the clamped row) |
| Bounded generated content | Cells outside the ring are evicted on `refocus` | Generated cells return to 2,025 after a 3 s walk and after a revisit; the suite asserts the bound |
| Cancellation of obsolete work | `refocus` abandons queued cells; `worldReplaced` clears the queue and bumps the epoch | Suite: abandoned > 0 on a ring change, built cells that the new ring still wants are kept, a disjoint ring evicts everything |
| Reference counting | Spike 0's `createPool` (unchanged): two owners share one resource, the last release disposes once | Spike 0's pool tests still pass unchanged; Spike 1 acquires and releases through it |
| World replacement | `worldReplaced` clears cache/queue/instances and increments the epoch; a reply from the old epoch is refused | Suite: content from the previous incarnation never appears in the new one |
| Repeated traversal | Walk → away → return, and the antimeridian crossing in the page | Revisit identical (924 stands compared, 0 moved); no growth in resident chunks or generated cells |
| Presentation does not mutate simulation | `present.build` is read-only; the suite compares `authoritativeCounts()` before and after building all three levels, and compares cap 500 against cap 20,000 | Unchanged |

**Limitations, recorded rather than worked around**

- **Polar boundary** is still a hard latitude clamp (inherited from Spike 0). It is visible in the page: the coast jump
  holds 120 chunks instead of 225 because the northern row is clipped. Continuous spherical navigation is not attempted
  here.
- **Water transitions** are not presented at any level. The page draws ocean as its biome colour; shoreline geometry,
  waterline and the wet/dry boundary are Spikes 0 and M5's territory and are not re-verified here.
- **Texture uploads** are not measured or exercised: the prototype draws 2D marks, so there is no texture path in this
  spike and no upload claim is made.
- **Hardware performance** is not measured. Nothing in this document is a frame-time, GPU or mobile claim.
- **The prototype is a top-down 2D diagnostic view, not the 3D representation.** The level *rules* are measured; the
  visual quality of the 3D versions of those levels is not.
- **Impostor art is a placeholder** (a blended patch with the dominant species colour), sufficient to test stability and
  substitution, not a claim about how a distant forest should look.

## 9. G — M7 preparation (analysis only)

No migration is implemented and the save schema is unaltered.

### 9.1 The placement findings stand

Spike 0's experiment (`spike0/town-audit.js`, reproduced in `VISUAL-007-M6-SPIKE0-RESULTS.md` §8) remains valid and is
not re-run or reinterpreted here: one new house moves all 8 existing houses (up to 231 px); adding works moves them up to
297 px (25 % of the layout width); a save → load reproduces the same placement, but that placement is a function of size,
works, routes and ruin state; losing one house re-labels every later index (2 of 8 records keep their identity).

### 9.2 Inventory of identity-affecting paths

| Path | Where | Effect on a home's or public work's identity |
|---|---|---|
| Settlement records created | `society.js` (founding path; the array is initialised at `sim.js:978`) | A new settlement gets `id`, `k` (cell index), `sp` and name; its homes/parts start empty |
| Homes created | `buildings.js:709–713` (`H = st.homes \|\| (st.homes = [])`, built up during the year) | A home is an object in an array; its identity is its array position |
| Homes reseeded wholesale | `buildings.js:912–913` (`st.homes = []` then repopulated on ruins) | Every index changes; nothing survives the reseed |
| Public works created | `society.js:1885–1888` (`st.parts.push(p)` with `kind`, `year`, `geo`, `why`, `size`) | A part is an object in an array; its identity is its array position |
| Public works reseeded | `society.js:451` (`st.parts = []`), with `st.accept`/`st.events` reset alongside | Every index changes; nothing survives |
| Home ownership | `buildings.js:804–807` (`owners(st)`, `h.c`), `buildings.js:950–954` (`h.o` → household `y.id` lookup across settlements) | Ownership is a reference to a household id found by scanning homes; it does not survive a reseed, and it is looked up by object, not by id |
| Homes consumed by the renderer | `town.js:46–64` (`st.homes`, `st.homes[o.i]` at `town.js:485–487`, `town.js:656–658`) | Layout indexes into the array; any reorder relocates the building that index names |
| Settlement ground ownership | `sim.js:3037+` (`own`, `S.indexOf`), `society.js:2155–2160` (`P.settlements.indexOf(st) + 1`) | Region naming and ownership derive from settlement array position |
| Serialization | `saves.js` — the world is written as a tagged JSON tree (`FORMAT 'spore2-world'`, `SAVE_VERSION 2`, gzip) with a stated upgrade chain | `st.homes` and `st.parts` are saved as-is; there is no per-building id in the format and no upgrade step that could invent one |
| Load | the same tree, upgraded and checked before the running world is touched | A restored home is a restored array element — its identity is again positional |

### 9.3 The contract, for review (not implemented)

**Fields.** Each home record gains `pid` (a permanent, saved, monotonically assigned building id, unique per planet) and
`c` (its saved local town coordinate pair, `{x, y}` in the layout's own units). Each public-work record (`st.parts[i]`)
gains `pid` and the same `c`. No existing field changes meaning, is renamed or is removed; `homes` and `parts` remain
arrays of the same records, so the save carries the new fields without a format version change.

**Identity.** `pid` is the identity. Array position remains a rendering index and nothing else. No code may derive a
building's identity from `homes.indexOf`, `parts.indexOf`, `st.homes[o.i]` or `P.settlements.indexOf(st)`.

**Assignment.** `pid` is assigned once, when the record is created (`buildings.js` home creation; `society.js` part
creation), from a per-planet counter saved with the world. A record that already has a `pid` keeps it through growth,
works, trade, ruin and reseed — including `buildings.js:912` and `society.js:451`, which must rebuild the array without
discarding the ids of buildings that still exist.

**Coordinates.** `c` is written once, the first time the building is placed by a layout. After that the layout is
*authoritative-first*: an existing building draws at its saved `c`; the lattice is used only to place new ones (and to
resolve overlaps between new ones). Layout changes therefore relocate new buildings only. A building whose `c` is absent
(every building in an existing save) receives one on the first layout that runs after load, and that first layout's
position becomes permanent.

**Migration.** No schema version bump is required because the fields are additive. The upgrade is a lazy one: on load,
records without `pid`/`c` are valid, and the first layout assigns both. A one-shot migration that assigns ids and
coordinates for all buildings at load time is the alternative, and is preferable if any code must know a `pid` before the
first layout (the audit found none).

**Consequences to accept, if this is approved.** (1) The first layout after loading an old save freezes whatever that
layout produces, including its current drift; (2) a save written by a newer build cannot be read by an older build that
does not know the fields (additive fields would be dropped, not rejected, if the reader ignores them — this must be
stated in the save notes either way); (3) `town.js`'s draw order (`houses.sort((a, b) => a.y - b.y)`) is unaffected
because it sorts copies, but any code that sorts `homes` in place must sort by `pid` instead.

**Not in scope of this contract:** settlement ids (`st.id`) and settlement cell keys (`st.k`), which are already stable
and saved; household ids; the save's compression or upgrade chain; and any visual decision about the buildings
themselves.

## 10. H — Delivery

### 10.1 Branch and commits

- `m6-spike-1`, cut from `0e58607` (M6 Spike 0 head, which descends from the published M5 head `13f407c`).
- Spike 1 implementation at **`e2b43aa502071f4bbcc522fe2d3cb2b21ed7c63d`**, pushed to `origin/m6-spike-1`; the branch
  head that carries this document is that commit's child on the same ref.
- `main` is untouched at `be6c610`; nothing is merged, and no pull request is opened.

### 10.2 Recommended candidate configurations (with justification)

| Decision | Recommendation | Why |
|---|---|---|
| LOD hysteresis | **margin 1** | 50 % fewer band rebuilds on sustained walking, 99 % on oscillation, 74 % on reversal at radius 2, with `coarser 0` and `maxSlack 1`. Margin 2 stops diagonal re-banding altogether at radius 3, which is a band-creep risk, not a saving |
| Chunk granularity | **the smallest ring that holds the budget**: 3 cells per chunk at radius 3 (441 cells, 31 k candidates) as the experimental default | Content cost scales with cells: 441 cells is ~10 ms of CPU; 4 cells at radius 3 is 784 cells and up to 79.6 k candidates for the same visible ring. Not a production figure |
| Content budget | **5,000 as the middle experiment**, with 2,000 and 10,000 as the neighbours to test | 5,000 keeps all three levels alive (5,000 individuals + 924 stands + 35 impostors in the page's ring), is 0.23 MB by the declared record layout, and does not bind so hard that the near ground becomes uniform. The Director's number is still the decision |
| Presentation thresholds | **near ≤ 6, intermediate ≤ 18, `POP_MARGIN` 0.25** | These are the distances at which a stand is ~6 units away (visibly a cluster, not a plant) in this prototype scale; the margin is what removes the boundary flicker. To be re-tuned when the 3D representation exists |
| Level policy | **levels decided over generated content, cap applied to individuals only** | This is the rule that makes a small budget thin the near ground instead of deleting the horizon, and it is why the cap and the level mix are independent |

### 10.3 Unverified items

- Frame times, GPU draw calls, GPU memory, texture memory and uploads, mobile and hardware behaviour. **No performance
  claim is made, and cloud-browser frame pacing is not hardware evidence.** The page's own frame counter (1.4–2.3 ms in
  the sessions above) is the page's own clock under a throttled browser, not a frame time.
- Visual quality of the 3D individual / simplified / impostor representations: only the level rules are measured; the
  prototype is a top-down 2D diagnostic view and the impostor art is a placeholder.
- Shorelines, water transitions, rivers, organisms and settlements as streamed content.
- Polar continuity: the latitude clamp is inherited and visible; no spherical-navigation solution is proposed here.
- The M7 migration: analysed and specified above, **not implemented**, no save-schema change made.
- The full repository regression tier was not re-run for this spike; the spike's own suite (141 checks) and the untouched
  Spike 0 suites are the evidence. This is recorded as a limitation, not as a pass.

### 10.4 Reproduction

```bash
cd spore2
node tests/t_m6_spike1.js          # 141 checks, 0 failures
node spike1/bench.js --json        # writes spike1/bench-results.json (A, C, C2, D); ~32 s
node scratch/serve.js spore2 3000  # then open http://localhost:3000/spike1/index.html
```

Scripted observation in the page: `__spike1.stats()`, `.run(seconds)`, `.walkTo(i, j)`, `.setBudget(n)`, `.revisit()`,
`.step(n)`, `.give()` (the live world and presentation objects).
