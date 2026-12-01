# VISUAL-004 M3 R2 — Biological visual fidelity

Branch `visual-004-m3-living-worlds`, descending from M3 revision 1 (`457afd6`).
This revision is the development baseline M4 descends from. **No canonical merge. M1 remains unaccepted. PERF-003
remains unresolved.** No reference hash, simulation threshold, save field or rendering budget was changed.

## 1. What this revision is for

M3 R1 gave organisms traits mapped to parts. R2 asks the harder question: does a player meeting the world at normal
distance see a body, a plant, a fungus — and can they tell the kinds apart without reading a panel? The work below is
judged by that, not by the number of traits represented.

The rule kept throughout: **a shape may only be built from a trait the record carries.** A lineage with no beak cannot
grow one; a small soft-footed grazer cannot carry a large animal's horns; a fungus cannot become a small tree.

## 2. Animal bodies (`animalDescriptor`)

| Trait | What it now changes |
| --- | --- |
| `size` (0–2) | body length, barrel depth, leg height, foot stride width, horn size |
| `diet` | gut bulk (herbivore barrel vs hunter's lean body), snout vs jaw, dorsal ridge, jaw tooth |
| `limbs` (0–3) | limbless drifter, finned swimmer (dorsal, caudal, pectoral), quadruped, two-winged flyer |
| `ends` (0–3) | hoofed bodies stand taller on longer legs; hands shorten the leg and lengthen the foot; plain tips leave a stump |
| `tail` (0–2) | absent, straight, or carried curled (a grasping tail reads differently at a glance) |
| `reach` (0–3) | plain mouth, beak (+ crest on a predator), trunk, two grasping arms |
| `eyes` (0–2) | absent, small and lateral, larger and forward-set on a hunter |
| `skin` (0–2) | flank value/markings: thin skin near body colour, scales darker and wider, fur pale and narrow |
| `brain` (0–3) | head size, so a large-brained lineage reads larger-headed |
| `speed` / `land` | carried into the descriptor and the observation record |

Neck and posture: a browsing plant eater carries its head forward and up on a neck; a hunter's head sits low on the
shoulders. Related lineages keep the same plan and **build** (`grazer`, `hunter`, `runner`, `swimmer`, `flyer`,
`drifter`), and differ only in the proportions their own traits name.

**Decision — markings.** The animal budget fixes the draw categories at thirteen (`animals: [55000, 13]`). A separate
stripe or patch would be a fourteenth category, which the budget does not authorise, and an instanced mesh cannot carry
a per-instance pattern without a shader. Markings are therefore expressed through the flank panel's width and value.
This is a real limitation, recorded rather than hidden.

**Decision — hooves.** `t_rendered_frame` requires the `ends=2` feet to keep the supported foot's dimensions and colour
exactly, so a hoof is told apart by the longer leg above it and by the box shape its descriptor names. The foot category
draws its own fixed tint, so a hoof-specific colour would be ignored by the renderer anyway.

## 3. Coordinated motion (`poseMatrix`, `agentPose`, behaviour weights)

- **Gait follows distance, not wall-clock time.** The phase advances by the distance an agent actually moved
  (0.24 rad per patch unit), so a blocked or sick animal cannot look like it is running.
- **Diagonal pairs.** Legs and their feet share one phase offset (front-left with back-right, front-right with
  back-left), the foot travels with the leg that carries it, and only the swing foot lifts.
- **Stride scales with effort.** The recorded thrust sets the stride length, so a run is longer-strided than a walk.
- **The body follows the record.** It bobs at twice the stride, banks into the recorded heading change (`turn`), and
  counter-swings the tail.
- **Behaviour is observed, not invented.** The pose reports one of `Feeding`, `Walking`, `Running`, `Standing`,
  `Resting`, `Resting (sick)`, `Flying`, `Swimming`. A finned body swimming while hovering is a body in water, not a
  standing animal; a winged body flying only while it moves is a perched bird otherwise.
- **Transitions are eased.** The renderer holds a weight per state and crosses in about 220 ms (`easeWeights`), so a
  walk becomes a rest over several frames instead of cutting between poses. The weights carry no behaviour: at rest
  they describe the state the record already reported.
- **Distance detail.** Beyond 22 scene units an animal keeps its pose and drops the motion, which is where the detail
  could not be seen anyway.

## 4. Plants (`plantDescriptor`)

The stem is two segments: a lower trunk and an upper segment that bends with the species' deterministic lean and thins
toward the crown. The recorded leaf type decides the **canopy archetype** — the part a player recognises:

| `leafType` | Canopy |
| --- | --- |
| `needle` | tiered conifer cones stacked up the trunk |
| `drip` | high flat umbrella crown on a bare trunk |
| `succulent` | stacked fleshy pads (column) |
| `blade` and no stem | grass tuft of many thin blades |
| broad / deciduous | branching dome with a second canopy layer when foliage is dense |

Stem height and lineage `g.h` set absolute size; `branches` sets limb and secondary counts; `repro` adds fruit. Shrubs
keep a low skirt; herbs stay single-crowned.

**Placement.** Plants now grow in **stands**: a few deterministic centres per tile carry most instances and the rest
seed between them. The instance count is exactly what the tier and recorded cover ask for — clustering changes where
they stand, not how many exist. Fungi fruit in colonies of their own.

## 5. Fungi (`fungusDescriptor`)

Pale smooth stalks (a plant stem is bark), flared bases, rims, a stalk ring and gills on a gilled cap, stacked shelves
on a bracket, and a colony of caps on a mat. A gilled mushroom and a shrub of the same recorded size differ by 0.451 of
their union outline, so the two kingdoms are told apart by form at normal distance.

## 6. Observation (`organismRecord`, the observation chip)

A tap now opens a small standing panel, **not a banner** — a game event cannot overwrite it, and it no longer competes
with the event strip:

```
Broadleaf   PLANT                                            ×
Rooted · deciduous leaf · tall
[trunk] [three branches] [megaphylls] [fruit]
Lineage 6 · Plant
```

- Kingdom, name, form, **current recorded behaviour**, trait words from the simulation's own level names, and the
  lineage id it belongs to.
- **Stable while it moves**: the selection is tracked by agent id (or by instance for a sessile organism), and each
  frame re-reads the pose, so the ring and the panel follow the organism rather than the screen point it was tapped at.
- **Clears safely**: it hides when the organism leaves the crop, dies, or the tile changes, and the close button clears
  it without tapping empty sky.
- Sized 300 × 108 px at 1400, 236 × 120 at 400, 156 × 120 at 320 — measured clear of the breadcrumb and the pause pill
  at every width (see the evidence file).
- Names and traits are written as text nodes, never as markup.

## 7. Tests

| Test | Result |
| --- | --- |
| `tests/t_m3r2_biology.js` (new, 52 checks) | 52 passed, 0 failed |
| `tests/t_m3_visuals.js` (M3 R1, unchanged) | 29 passed, 0 failed |
| `tests/t_rendered_frame.js` | 43 passed, 0 failed |
| `tests/t_vis3d_surface.js` | 54 passed, 0 failed |
| `tests/t_vis3d_surface_render.js` | 10 passed, 0 failed |

The new test measures outline differences between every pair a player is asked to tell apart, the absence of
unsupported anatomy, deterministic stand placement and the unchanged instance count, the four canopy archetypes, the
eased transition (no single-frame jump), the reported turn, foot/leg pairing, and the observation record's fields.
`t_m3r2_biology` is registered in both model lists of `tests/run.js`.

## 8. Evidence

`AI-COLLABORATION/renders/visual-004-m3r2-preview/`:

- `m3r2-observation-1400.png`, `m3r2-observation-400.png`, `m3r2-observation-320.png` — the same populated tile with an
  organism selected and the observation chip shown.
- `m3r2-evidence.json` — counts, chip rectangles, overlap checks, selection tracking, test totals.

One presented frame on the captured tile: **22 calls / 76 086 triangles**, inside the unchanged configured ceiling of
48 / 135 000 (`enforced: false`, as the renderer reports — the ceiling is a configured limit, not a runtime clamp).

## 9. Known defects and unexecuted verification

- **No physical-device verification.** All narrow-screen evidence is an emulated viewport with synthesised touch
  pointers. Real thumbs on real glass were not tested.
- **No animal was observed moving on its own in the capture**, because the close-up holds the planet paused. The
  tracking check advanced one agent's recorded patch position by 8 units; the renderer's own identity tracking moved
  the marker and the recorded behaviour, and the selection then cleared when the animal left the crop.
- **Markings are limited to the flank panel** (see §2).
- **The narrow-screen top stack is tall.** At 320 the status card, clock row, event strip and advice panel push the
  breadcrumb to y≈288. The observation chip clears them, but the HUD itself compresses the world more than it should;
  that is interface work for M4, not a selection defect.
- **No frame-time measurement** was taken on this revision. Triangle and call counts are structural, not timings.
- Page suites (`v_3d_surface` and the rest) were not executed here: this environment has no local Chromium and the
  suites cannot launch their own browser. The browser checks above were driven through the cloud browser directly.

## 10. Next

M4 (`VISUAL-005`) descends from this commit: planetary presentation, solar-system navigation, surface immersion, camera
continuity and interface polish.
