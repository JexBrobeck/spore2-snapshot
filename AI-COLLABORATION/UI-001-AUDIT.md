# UI-001 — Visual experience audit and overhaul proposal

**Status:** proposal only. No implementation, no renderer change, no simulation change. Prepared 29 November 2026 against
build 108 (`f82dae3`), read from source.

**How this was produced, and what it is not.** Everything below is a source-and-architecture reading: the page, the
frame, the renderer, the views, the panels, the stylesheet, and the only performance numbers the repository holds
(build 57, `tests/results/57-bench-phone-cpu4.json`). **No browser rendered this game in this environment** — the page's
renderer segfaults here — so there are no screenshots, no visual comparison, and no frame timings for build 108. Where a
claim depends on seeing the screen, it says so. Where a number is from build 57, it says that too; the simulation has
grown a great deal since, so treat those timings as a floor, not a current measurement.

---

## 1. Executive summary

**The interface is not a dashboard with a map in it. It is already a map-first shell, and that is the strongest asset the
project has.** `frame.js` fills the screen with the world, overlays the controls on its edges, and moves every old panel
into a sheet. The six-scale camera — solar system → globe → region → land → ground → close-up → cells — is more
ambitious than most commercial god-games attempt. The ground view is already a 2.5D scene with sky, hills, weather,
plants drawn from their body plans and animals that walk. That is the thing to build on, and it is why the right answer
is **not** "replace the interface with 3D".

**The real problem is that the simulation's richness is not what the screen shows.** The world is rendered at the
simulation's own resolution (144 × 72 tiles) as one coloured field at a time. Every plant, fungus and animal lineage
carries a full per-tile range array, and none of it can be seen: the Plants layer averages all species into one colour,
the Animals layer collapses grazers and hunters into two. Evolution is a text list. Selection is invisible. Trade routes
exist on the map, but only as a decoration inside two other layers. Extinction is a ledger line. History past 40 years is
prose. The player can watch a world change without ever being able to see *who* changed, *where*, or *why* — which is the
one thing this simulation is uniquely good at.

So the proposal is in two parts:

1. **Make the world carry the information.** Turn the 17 independent layer toggles into a small number of *lenses* that
   can show individual lineages, ecological roles, selection and history directly on the planet, and add a century-scale
   timeline so deep time is visible rather than remembered.
2. **Raise the world's visual resolution without touching its data.** Relief lighting, coastlines, a day/night terminator,
   atmosphere and sub-tile texture can all be render-side. A true rotating sphere is feasible and worth it; full 3D
   terrain and 3D creatures are not, and would trade the strongest existing asset (the 2.5D ground) for a worse version
   of it.

The estimate that matters: **80% of the perceived improvement is available at low risk, in 2D and 2.5D, without a single
change to `sim.js`.** The remaining 20% — a WebGL sphere — is worth a measured spike, not a commitment.

---

## 2. Existing UI architecture

### 2.1 The shell

`index.html` holds all markup and styles (464 lines, a full panel set). `frame.js` (226 lines) then builds the real
shell over it:

- **Stage**: the canvas fills the screen; every view fills it except close-up, cells, town and battle, which keep an
  864 × 432 letterboxed picture.
- **Top**: energy HUD, title and climate state, the clock, play/pause, a ×1/×4/×16/×64 speed menu, a Deep-time button that
  cycles Off → 10 → 100 → 10,000 → 1 million, a measured "years a minute" readout with an honest "this device is behind"
  warning, panel icons, breadcrumbs, and a banner strip.
- **Right**: zoom +/−, a Layer button opening a 17-button scrolling row, and a 144 × 72 minimap that flies the camera.
- **Left**: a 15-icon tool column, mirrored from the hidden `#tools` buttons by a `MutationObserver`, with a 3.2-second
  tool card.
- **Bottom**: the tile/organism/ask cards, foldable.
- **Panels**: the six old tabs become a sheet (half-screen on a phone, side panel on a wide screen), with the old tab
  buttons still present and still clickable.

Two facts follow, and they drive several findings:

1. **There are three coexisting layers of controls.** The hidden originals (`#tabs`, `#geoRow`, `#views`, `#tools`),
   the shell's visible versions, and the sheet's duplicates. The original handlers are deliberately preserved ("every
   control keeps its id and its old handler"), which is good for risk and bad for design: every new control must be wired
   in two places, and discoverability is whatever the shell happens to expose.
2. **The old layout still exists.** `?frame=0` returns the pre-build-45 scrolling page. Two interfaces are maintained.

### 2.2 Views and how a player moves

| View | What it is | Renderer |
| --- | --- | --- |
| System | Sun, orbits, planets, moons, claim brackets, planet card | Canvas 2D |
| Globe | The map wrapped on a sphere you can turn, **drawn from the same `ImageData` as the flat map** | Canvas 2D + per-pixel LUT |
| Surface | Flat map, camera pan/zoom to ×12, relief lighting, vector coastlines, live layer recolour | Canvas 2D + `ImageData` |
| Ground | Side-on 2.5D: sky, stars, sun, drifting clouds, rain/snow, three bands of real hills, plants and fungi as cached sprites, animals drawn from body plans, huts | Canvas 2D + cached back canvases |
| Close-up | One tile as a patch with individual animals, their own brains, life histories, an ask box, a network view | Canvas 2D |
| Cells | Cell stage with organelles | Canvas 2D |
| Town | A settlement drawn as a place: fields, river, sea, walls, buildings, wonders | Canvas 2D |
| Battle | A siege fought out | Canvas 2D |

Movement is continuous, not modal: wheel/pinch zooms; past the ends of a scale it dives (globe ↔ surface ↔ ground ↔
close-up ↔ cells). `startDive()` fades and swells a snapshot of the previous frame for 520 ms. Double-tap flies in.
Breadcrumbs climb back up. The minimap flies anywhere.

**This is a strong interaction model and the audit found nothing wrong with it in principle.** What is wrong is that its
intermediate scales are hidden: the six view buttons were moved into **Game › Jump to**, so a player who never opens that
panel may never learn that Close-up and Cells exist.

### 2.3 Where the data reaches the screen

| Surface | Content | Count |
| --- | --- | --- |
| Planet › All the numbers | Grouped readouts: climate, air and water, life, peoples, the planet | ~62 rows |
| Map layers | Biomes, temperature, rainfall, clouds, albedo, elevation, winds, plates, ground, currents, tides, plants, fungi, animals, peoples, realms, sickness | 17 |
| Life › Lineages | Plants, fungi, animals with traits, share, parent, energy cost; the marked-line bar | text + portraits |
| Peoples | Peoples list, technology, Chronicle (Markdown export), Why? feed, History scrubber, discoveries feed | 6 collapsibles |
| Organism card | Stats/logs/skills/homes/kin tables, Mark line, Evolve | ~20 rows |
| Town card | Population, food, stores, works, sickness, events, buildings | long |
| Banners | Big events as 3.4–5.2 s toasts, each with a Why? button | transient |

The data is not missing. It is **serialised as text and lists**, one field at a time.

---

## 3. Major usability and presentation problems

Numbered for reference; severity is the audit's own, using the project's P-levels.

**U-1 (P1) — Individual life is invisible on the map.** Every lineage has a `cover[]` array over all 144 × 72 tiles.
The Plants layer averages all species into one blended colour; Animals collapses everything into grazer/hunter density;
Fungi into three feeding modes. A player cannot see a species' range, follow it shrinking, or watch a daughter lineage
take over its parent's ground. *The single most valuable visualisation the data permits, and it does not exist.*

**U-2 (P1) — Evolution has no visual form.** `parent`/`parentName` chains and `Insight.lineage()` exist. There is no tree,
no branch view, no ancestry path, no trait history. The marked line — the feature built specifically to follow a lineage
through deep time — is a paragraph of text plus a highlight, not a thread through the world or the record.

**U-3 (P1) — History beyond 40 years is prose.** `P.hist` keeps 40 yearly records; the History panel is a sparkline of one
metric with a scrubber. `P.annals` keeps up to 60 century summaries as text. So the game's long memory is a book, and
"deep time changed the world" cannot be seen as a curve, a map-over-time, or an event timeline. Deep time is the game's
whole premise and its least visible dimension.

**U-4 (P1) — The world is drawn at simulation resolution.** 144 × 72 cells, upscaled with smoothing (and deliberately
crisp when zoomed in). Relief is one scalar per tile; there is no sub-tile texture, no terminator, no atmosphere, no
seasonal tint. At world zoom the planet reads as a coloured grid with a coastline. This is a rendering problem, not a
data problem — the tile grid is 10,368 cells and can be shaded far more richly than it is.

**U-5 (P2) — Two thirds of the interface is undiscoverable.** Close-up and Cells live behind Game › Jump to. Deep time is
a cycling button that looks like a label. Layers are behind a button that opens 17 equal-weight options. The Ask box, the
lineage marker, the Chronicle download, the minimap's click-to-fly, and double-tap-to-dive are all unannounced. The
welcome card gives three sentences and then removes itself.

**U-6 (P2) — Controls are duplicated, and the duplicates disagree.** The 15 map tools appear as an icon column *and* as a
button grid in the Tools sheet; tool kinds (impactor size/speed, artifact, omen) live only in the sheet while the column
is the primary control. Six panel tabs exist as icons, as the hidden tab bar, and as the sheet. Three Deep-time rows
exist (button, hidden row, hidden Game row). This is how a UI accumulates layers instead of being redesigned.

**U-7 (P2) — Information hierarchy is flat within each surface.** 62 stat rows, all equal weight, including "Month length"
and "Magnetic field" beside "Settlements" and "Wars". Seventeen layers, all equal weight. The tile card can run to several
screens. Nothing on the screen says *this is the important number now*.

**U-8 (P2) — Notifications compete and vanish.** Banners (transient), the advice line, `clockmsg`, `savemsg`, the tool
card, goal banners, and the pause badge all occupy the same visual band. A banner lives 3.4–5.2 s and is gone; the only
durable record is the Why? feed inside a sheet. A player who looks away misses the century's biggest event.

**U-9 (P2) — War, plague, migration and trade are map-adjacent rather than map-visible.** Routes are drawn inside the
Peoples and Realms layers; plague has a layer but wars, fronts, sieges, sacks, migrations and abandoned towns have no
map expression at all, despite rich records (`P.wars`, `P.fights`, ruins, `migrated` entries).

**U-10 (P2) — The close-up is the only place where behaviour is visible, and it is buried.** Individual brains, predator
and prey, fear, sickness, memory and speech all exist in the patch view. It is reachable only by diving to maximum zoom or
through a panel, and it is paused while you watch.

**U-11 (P3) — Mobile layout is careful but fragile.** Breakpoints at 899/900/640/600/520/460 px; the organism card docks
below a 198 px offset plus safe area; 44 px targets; the layer row masks its overflow. Three control layers and a
bottom sheet on a 400 × 850 screen leave little world. Sources disagree with themselves in places (two 899 px media
queries, one for the planet card and one for the organism dock).

**U-12 (P3) — Accessibility is partial.** The splash respects `prefers-reduced-motion`; the 520 ms dive transitions, the
camera easing and the banner animations do not. The sheet is a `<section>` with a close button, not a dialog with focus
management. There is no colour-blind-safe check on the 17 layer ramps, five of which are red/green pairs (plants,
animals, disease, plates, temperature).

**U-13 (P3) — Text density in the Chronicle and cards.** The Chronicle is a book, which is right, but it is presented
inside a collapsible in a sheet with a Copy and a Download button and no navigation, no chapter list, and no link back to
the map or the year.

---

## 4. Rendering architecture and its limits

### 4.1 What it is

- **Plain Canvas 2D, no libraries, no build step.** This is a deliberate project constraint and a real strength.
- **The map is an `ImageData` at 144 × 72**, recoloured cell by cell in a single loop, then `putImageData` into an
  offscreen canvas and drawn (three copies, for the wrap) into the visible canvas. Smoothing is off when zoomed in.
- **Relief** is a cached `Float32Array` of slope shading per land tile, applied to every layer with a per-layer strength.
- **Coastlines** are marching-squares segments built once into a `Path2D`.
- **Globe** is a 300 × 300 `ImageData`, a per-pixel longitude/latitude lookup recomputed on rotation, shaded by a
  distance-from-centre term. No mesh, no texture map, no normals.
- **Ground** is the most elaborate: cached back canvases for sky and hills (repainted only when the tile, light band, dust
  or size changes), per-plant cached sprites, per-lineage stable variation, day/night from a 50-second day.
- **Close-up, town, cells, battle** are bespoke 2D scenes, each drawn procedurally from the model.
- **Camera** eases with `requestAnimationFrame` and never touches the simulation. Drawing never advances time. That
  separation is correctly built and must stay.

### 4.2 The performance evidence that exists

Build 57, phone profile with CPU throttled ÷4 (`tests/results/57-bench-phone-cpu4.json`):

| Measure | Median | p95 | Max |
| --- | --- | --- | --- |
| Surface frame | 16.7 ms | 49.9 | 166.6 |
| Globe frame | 16.7 ms | 33.4 | 66.7 |
| System frame | 16.7 ms | 33.4 | 200 |
| Close-up frame | 16.7 ms | 50 | 66.8 |
| Ground frame | **99.9 ms** | **216.7** | 266.5 |
| Simulation step | **23.8 ms** | **89.2** | 146.9 |
| ×64 reached | **×7.18** (asked ×64) | — | — |
| Save hold | 12–15 ms | — | — |

Two conclusions, both of which constrain every proposal below:

1. **The ground view is already six frames a second on a slow phone** (build 57). Any new 2.5D work there is a
   performance project before it is a visual one.
2. **The simulation step, not rendering, is the dominant cost** (23.8 ms median, 89 ms p95) and ×64 cannot be reached on
   that device. Render work must not steal from the step budget, and "it looks better" must never be bought by slowing
   the world.

Build 108 is heavier than build 57 (peoples, war, disease, trade, wonders, beliefs, persons). **These numbers must be
re-measured before any budget is set**; `tests/v_bench.js` and `tests/v_rate.js` already do the measurement and are
waiting on a browser that renders the page.

### 4.3 Constraints the renderer imposes

- No GPU path exists. There is no shader, no WebGL context, no mesh, no depth buffer.
- The globe is a software rasterisation: every degree of rotation costs a full 90,000-pixel LUT rebuild.
- Nothing can show two fields at once: one layer is selected and every other field is discarded for that frame.
- Nothing can show an individual lineage, because the layers are computed as aggregates before the colour loop.
- Text is DOM, not canvas. That is correct for accessibility and must stay that way.

---

## 5. 2D vs 2.5D vs 3D: an honest comparison

Effort is sized S (days) / M (1–2 weeks) / L (3–5 weeks) / XL (a season). Risk is risk to the simulation, the schedule and
the mobile target, not to visual ambition.

| Option | What it actually buys here | Effort | Perf risk | Sim risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| **A. Improved 2D surface** — richer ramps, sub-tile noise, terminators, seasonal tint, shadows, better coast and river rendering, two-layer compositing | A world that reads as terrain rather than a chart, at every zoom | M | Low (same 10k-cell loop, cached) | None | **Do it.** Highest value per unit of risk |
| **B. 2.5D globe** — normals from elevation, atmosphere rim, terminator, cloud shell, ice sheen, all in the existing software sphere | The "it's a planet" moment, without a renderer replacement | M–L | Medium (software raster is the bottleneck) | None | **Do it** as the safe version of the globe |
| **C. WebGL sphere** — one sphere mesh, equirectangular texture generated from the tile arrays, shader lighting, atmosphere, terminator; Canvas 2D fallback kept | Rotation, perspective and lighting that feel genuinely planetary; the strongest single visual upgrade available | L | Medium (context loss, mobile GPU variance, texture size) | None (render-only) | **Spike it, then decide.** Worth one measured prototype |
| **D. Full 3D terrain and creatures** — heightmap mesh, LOD, camera at the surface, 3D animals and buildings | Immersion at close range | XL | **High** (draw calls, LOD, mobile fill rate) | None, but it competes for the same screen as the existing ground view | **Do not do.** It replaces the strongest asset with a worse version of it |
| **E. Hybrid** — 3D or 2.5D globe at the top, Canvas 2D lenses in the middle, existing 2.5D ground and bespoke town/close-up at the bottom | A planet you can hold, layers you can analyse, a ground you can stand on | L, staged | Medium, contained | None | **Recommended direction** |
| **F. Close-up ecosystem upgrade** — terrain, weather, herds, chase and flight, sickness, day/night, all in the existing patch | The only place behaviour is legible becomes compelling | M | High already (99.9 ms median at CPU÷4 in the ground view; the patch is cheaper) | None | **Do it after A/B**, with a frame budget |

**The objective comparison, in one sentence each:** improved 2D makes the planet legible; 2.5D makes it feel like a
planet; a WebGL sphere makes it feel like *your* planet; full 3D makes the close range expensive and the far range worse;
the hybrid keeps the best of the three at the cost of two renderers to maintain.

**The recommendation is E, entered through A and B, with C as a measured spike and D explicitly rejected.**

Why reject D with confidence rather than caution: the ground view already draws a horizon, three bands of real hills,
clouds, rain, snow, day and night, plants from their body plans and animals that walk — all from the real tile. A 3D
terrain at 144 × 72 would have 10,368 height samples to build a horizon from, which is *less* detail than the current
side-on rendering invents from the same data. Full 3D would cost a season and lose the hand-drawn legibility of the
existing art.

---

## 6. Recommended visual direction

**Identity: a planet you can hold, and a record you can read.**

Three principles, in priority order:

1. **The world is the interface.** No new permanent chrome. Every new capability appears as either a lens on the planet,
   a transient inspector, or a timeline — never as another panel of equal weight.
2. **Show the simulation, not its summary.** If a lineage, a war, a migration or a selection event exists in the model, the
   default view should have somewhere to put it. Aggregates are a fallback, not the primary language.
3. **Deep time is the product.** The game's differentiator is that a world changes over millions of years and remembers
   it. The interface should make that legible as a thread — a marked line, a timeline, a map that replays.

Concretely, the visual identity:

- **Palette**: one warm accent (the existing amber) for the player and for "you are here"; biome colour stays naturalistic;
  analytical lenses move to a single cool sequential ramp plus one categorical palette that is colour-blind checked.
- **Light**: a real terminator on globe and surface, a sun direction shared by the ground view and the planet, relief
  shading from the north-west (already there) kept as the terrain's constant.
- **Type**: the existing Chakra Petch / IBM Plex pairing is good and stays; the change is hierarchy — three sizes, not
  eight, and numbers only where a player is meant to compare them.
- **Motion**: one authored transition (the existing dive) rather than many; everything else instant; all motion obeys
  `prefers-reduced-motion`.
- **Density**: at most seven things on screen at once outside a sheet. Today a single screen can show HUD, clock, speed
  menu, deep time, rate line, six panel icons, breadcrumbs, banner, advice, 15 tools, zoom, layer button, minimap,
  tile card, legend and a welcome card.

---

## 7. Proposed information architecture

### 7.1 Lenses instead of layers

Replace the 17 equal-weight layer buttons with **six lenses**, each a coherent question with 2–4 sub-views:

| Lens | Answers | Contents |
| --- | --- | --- |
| **Living World** | What does this planet look like? | Biome, relief, water, ice, clouds, terminator, settlements as points — the default |
| **Ecology** | Who lives where, and who eats whom? | Per-lineage ranges, grazer/hunter density, herds, migration, extinction marks, sickness |
| **Climate** | What is the physical state? | Temperature, rain, currents, tides, winds, albedo, CO2/O2 as a paired readout |
| **Evolution** | What is changing, and from what? | Lineage tree, selected lineage range over time, trait sparklines, speciation and extinction marks |
| **Civilisation** | Who holds what, and what is happening? | Territory, towns by tier, routes with loads, wars and fronts, sacks, ruins |
| **History** | What happened, when? | Century timeline, event markers linked to ledger entries, Chronicle chapters, replay |

Two capabilities the current 17-toggle model cannot express, and both are cheap because the data already exists:

- **A selected lineage as a lens.** Pick a species and its range becomes the map, its parent and daughters become a
  halo, and its share over time becomes a sparkline. This is the single highest-value addition in the whole proposal.
- **Two fields at once.** One continuous field (temperature) under one categorical overlay (lineages), with opacity. The
  colour loop already has both values in hand.

### 7.2 The screen, at rest

- The planet, full screen. Nothing else, except:
  - a thin status line (year, climate word, energy) — not a card;
  - the clock and speed control, bottom centre, compact;
  - a lens rail, six small icons, bottom or right edge;
  - one contextual inspector, collapsed to a single line until something is selected.
- Everything else — the 62 numbers, technology, Chronicle, saves, powers, the Lab — lives behind one **Atlas** action and
  keeps the sheet mechanism already built.
- The **timeline** is the only new permanent element: a thin century-scale strip that can be expanded into the History
  lens.

### 7.3 Transitions

Keep the existing continuous zoom and the dive. Add one rule: **the lens persists across scales**. Choosing Ecology and
diving to the ground should keep ecological emphasis (ranges as ground cover, predators visible) rather than silently
switching to the default view. That single rule is what makes the lenses feel like ways of seeing rather than filters.

### 7.4 What moves where

| Today | Proposed |
| --- | --- |
| 17 layers in a scrolling row | 6 lenses with sub-views; per-lineage selection |
| Tools sheet duplicating the icon column | Column only; kind selectors in a small popover attached to the tool |
| Game › Jump to (the six view buttons) | A visible zoom ladder beside the scale name; Cells remains a deliberate entry |
| 62 stat rows, equal weight | An Atlas grouped by lens, with 6 headline numbers promoted to the inspector |
| History sparkline (40 years) | Century timeline + scrubber + replay |
| Lineages as three text lists | Lineage tree + selected-lineage lens |
| Chronicle in a collapsible | History lens, chapters on the timeline, Markdown export unchanged |

---

## 8. Prioritised roadmap

Columns: **Cx** complexity, **Pf** performance risk, **Sim** whether simulation code must change, **Keep** whether
existing behaviour and controls are preserved during the change, **Pri** priority.

### P0 — fundamental architecture and legibility

| # | Current problem | Proposed solution | Player benefit | Cx | Pf | Sim | Keep | Pri |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Three control layers (hidden originals, shell, sheet duplicates) make every change ambiguous | One control registry: shell owns the control, originals become generated; freeze `?frame=0` as unsupported | Nothing visibly, but every later item gets cheaper and safer | M | None | No | Yes, ids and handlers kept | P0 |
| 2 | 17 equal layers, one at a time, aggregates only | Lenses with a selected-lineage view and two-field compositing | See *who* lives where, and watch a range change | L | Medium (per-lineage colour loop, cached) | No | Layer data unchanged; old buttons map onto lenses | P0 |
| 3 | World drawn at 144 × 72 with flat colour and one relief scalar | Render at up to 4× data resolution: sub-tile noise, relief normals, terminator, seasonal tint, better rivers and coasts | The planet reads as a world, not a grid | M | Low–medium (static layers cached per year, not per frame) | No | Field values unchanged | P0 |
| 4 | Close-up and Cells hidden in Game › Jump to | Visible zoom ladder with named scales; Cells a deliberate entry | The richest views become reachable | S | None | No | Views unchanged | P0 |
| 5 | Long history is prose; 40 years of memory | Century timeline fed by `annals` + ledger, with map replay | Deep time becomes visible, and the game's premise lands | L | Medium (replay decodes saved records only) | No, reads existing records | Chronicle text unchanged | P0 |

### P1 — immersion and the core visual experience

| # | Current problem | Proposed solution | Player benefit | Cx | Pf | Sim | Keep | Pri |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 6 | The globe is a software raster with no normals or atmosphere | 2.5D globe first (normals, rim, terminator, clouds); then a WebGL sphere spike with a Canvas fallback | The "my planet" moment; rotation worth watching | L | Medium | No | Same map data; fallback preserved | P1 |
| 7 | Evolution is text | Lineage tree + selected-lineage range over time + trait sparklines | Evolution becomes something you can see and follow | M–L | Low | No | `Insight.lineage` reused | P1 |
| 8 | Wars, sacks, migrations and ruins have no map expression | Civilisation lens: territory, fronts, sacks, ruins, routes with loads | History happens *somewhere*, visibly | M | Low–medium | No | Records unchanged | P1 |
| 9 | Events are 3.4–5.2 s toasts | Persistent event marks on the map and timeline; toasts become pointers | Nothing important is missed | S–M | None | No | Banner API kept | P1 |
| 10 | Player actions are hard to attribute | Action feedback: the tile changes, a ledger mark appears, the inspector says what it cost | Agency becomes legible | S | None | No | Tools unchanged | P1 |

### P2 — significant enhancements

| # | Current problem | Proposed solution | Player benefit | Cx | Pf | Sim | Keep | Pri |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 11 | 62 flat stat rows | Atlas grouped by lens; 6 headline numbers promoted | Numbers become findable | M | None | No | All values available | P2 |
| 12 | Close-up is legible but plain, and buried | Ecosystem upgrade: terrain, weather, herds, chase and flight, sickness visual | The behaviour you can watch becomes the reason to watch | M | **High** (ground already 99.9 ms at CPU÷4) | No | Patch physics unchanged | P2 |
| 13 | No day/night or season on the flat map | Terminator and seasonal tint from the same sun the ground view uses | Coherence between scales | S–M | Low | No | Field values unchanged | P2 |
| 14 | Inspector cards grow to several screens | One adaptive inspector: three primary figures, everything else one tap away | Focus | M | None | No | All fields kept | P2 |

### P3 — polish

| # | Current problem | Proposed solution | Player benefit | Cx | Pf | Sim | Keep | Pri |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 15 | Motion ignores reduced-motion | Gate dive, easing and banner animation | Accessibility | S | None | No | Same transitions when allowed | P3 |
| 16 | Layer ramps include red/green pairs | Colour-blind-checked ramps and one categorical palette | Accessibility, and clearer lenses | S | None | No | Same values | P3 |
| 17 | Text panels carry the visual load | Typographic hierarchy pass across sheet, cards and Chronicle | Calm | S | None | No | Content unchanged | P3 |
| 18 | No way to show a world without the UI | Screenshot/observation mode: hide chrome, keep the clock | Sharing and study | S | None | No | Opt-in | P3 |

---

## 9. What must not change

These are non-negotiable, and every proposal above is written to respect them.

- **`sim.js`, `society.js` and the other simulation modules**: no behavioural change, no new draws, no reordered calls.
- **Randomness**: no rendering, camera, transition or lens may draw from a simulation stream (D-001, D-002). Cosmetic
  randomness stays in its own deterministic stream, as naming does.
- **The clock**: rendering never advances time; drawing never steps the planet.
- **Saves**: same format, same fingerprints, same migrations. A visual feature that alters `snapshot()` is a defect, the
  same way `P.markLine` was constrained when it was added.
- **The ledger**: written when things happen, never reconstructed for display.
- **Tests and baselines**: model tier and reference identities unchanged; page tests extended, never weakened.
- **The existing 2.5D ground and the bespoke town/close-up/cells art**: kept and built on. They are the project's visual
  signature.
- **Accessible DOM text**: numbers and names stay in the DOM where they can be read, selected and translated; canvas
  carries the world, not the labels.

---

## 10. Technical risks and performance considerations

1. **The step budget is the real constraint.** The frame loop pays for simulation steps and drawing from the same frame.
   On a throttled phone the step alone is 23.8 ms median. A lens that costs 10 ms a frame will slow the world, which is a
   worse outcome than an uglier map. **Rule: static fields render to cached canvases on a year/event dirty flag; per-frame
   work is compositing only.**
2. **Software rasterisation of the globe does not scale.** The LUT rebuild is 90,000 pixels per rotation frame. Any globe
   improvement must either reduce rebuild frequency (tile the sphere, cache columns) or move to WebGL. A WebGL spike must
   measure on the CPU÷4 profile before it is believed.
3. **Per-lineage rendering multiplies layer cost by species count.** 14 plants + 10 fungi + 12 animals is 36 potential
   range textures; render the selected lineage plus aggregates, and cache the rest lazily.
4. **Memory on a phone.** A 4× surface canvas is ~576 × 288 × 4 bytes per static layer; a lens with two fields needs two
   and a composite. Budget it explicitly; release textures when the lens changes.
5. **WebGL context loss and old devices.** Any WebGL path needs a Canvas fallback selected by feature test, and the game
   must be fully playable without it. That is a requirement, not a nicety, because the page tier currently cannot be
   verified in this environment at all.
6. **Hit-testing must survive the render change.** Camera, `pos()`, `cellAt()` and every map tool depend on the canvas
   coordinate transform. A new renderer must present the same contract or all 15 tools break silently.
7. **Visual truth.** New visualisations are claims. A range layer must be the lineage's own `cover[]`, not a smoothed
   impression; a war front must come from recorded fights; a replay must decode saved records, not re-simulate. "A
   beautiful rendering of inaccurate data would be worse than the current interface" is the correct standard.
8. **Measurement before and after.** `tests/v_bench.js`, `v_rate.js`, `v_soak.js` and `v_clock.js` already exist. Every
   proposal below that touches the loop must record: surface/globe/ground frame p50/p95, step p50/p95, reached speed at
   ×16 and ×64, and save-hold time — on the same profile, per commit. The build 57 numbers are the baseline until
   replaced.
9. **Two renderers are a maintenance cost.** The hybrid is only worth it if the Canvas path stays first-class. If the
   WebGL sphere proves expensive to keep, the 2.5D globe is a perfectly good end state.

---

## 11. Recommended first prototype

**A lens study, not a renderer change.** One stand-alone page, no game code touched, no simulation run:

- Input: a small JSON extracted once from a fixture (`ancient`), containing biome, elevation, temperature, ice, and the
  `cover[]` arrays of six lineages plus settlement positions — a Node script, read-only.
- Four panels on one screen, the same data rendered as: biome + relief + terminator; six individual lineage ranges;
  ecology (grazers/hunters/herds/migration); civilisation (territory, routes, conflicts).
- A second row: the same planet sphere rendered three ways — the current software sphere, the same with normals and
  atmosphere, and a WebGL sphere with the same texture.
- Purpose: answer four questions before any commitment. Does per-lineage range read clearly at 144 × 72? Does relief plus
  a terminator make the surface feel like terrain? Does the lens model explain the world better than the layer list? What
  does a WebGL sphere cost on a throttled profile?
- Success criterion: a reviewer can say which of the four panels they would want to play in, and the WebGL row has a
  measured frame time.
- **Built, after the director's review, as UI-001-P1:** see `UI-001-P1-STUDY.md` and `prototype/`. The director narrowed the
  four panels to the selected-lineage question, so the study shows: the current surface, every lineage's range, the selected
  lineage with its ancestry/descendants/history, and the software sphere — and it reports which of the four questions could
  not be answered from the data. The WebGL row was not built: with no browser here it would have been an unmeasured claim.

---

## 12. Questions for the director and the auditor

1. **Is 144 × 72 acceptable as the world's visual resolution**, with rendering doing the detail — or should there be a
   render-only high-resolution terrain layer (a second grid, derived once, never simulated)? The second is a larger
   project but would change the ceiling.
2. **Is a sphere worth its cost if 2.5D gets 80% of the feeling?** The audit's answer is "measure the spike, then decide",
   but the director's instinct on the emotional value of rotation should override a purely technical comparison.
3. **Does the lens model replace the panel tabs, or sit beside them?** The audit proposes replacing the tabs for
   world-facing information and keeping sheets for text (Chronicle, technology, saves, Lab).
4. **Is the Chronicle's book form the destination, or a source for the timeline?** The proposal treats chapters as events
   on a timeline with the prose one tap away; the director may prefer the book.
5. **How much simulation may the UI *ask for*?** Nothing in this proposal requires a model change. If a lens would be much
   better with a new recorded field (for example, per-lineage population history beyond 40 years), that becomes a model
   request and should be decided separately.

---

## 13. Appendix — the audit's own limits

- Read: `index.html`, `frame.js`, `frame.css`, `render.js`, `mapui.js`, `view.js`, `ground.js`, `closeview.js`,
  `closeup.js` (head), `art.js` (head), `town.js` (draw), `panel.js`, `ui.js`, `saves.js`, `clock.js`, `chronicle.js`,
  `lab.js`, `ledger.js`, `docs/how-it-connects.md`, `REVIEW-BRIEF.md`, and `tests/results/57-bench-phone-cpu4.json`.
- Not read in full: `cells.js`, `speech.js`, `places.js`, `story.js`, `battle.js`. They are scene renderers of the same
  kind; no proposal here depends on their internals except U-10 and P12, which would need their own reading before
  implementation.
- Not verified: anything visual. No screenshot, no layout check, no colour check, no timing for build 108. The single
  segfault in the developer sandbox is the reason, and it is recorded in the ledger as an environment failure, not a
  defect.
