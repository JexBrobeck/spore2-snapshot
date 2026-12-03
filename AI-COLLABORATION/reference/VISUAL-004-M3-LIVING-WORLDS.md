# VISUAL-004 — M3: Living Worlds

Isolated feature branch `visual-004-m3-living-worlds`, based on the accepted M2 revision 4 tree. No canonical merge, no
reference-hash change, no threshold change, no M1 claim.

The aim is not another terrain demo. It is to make the ground you stand on read as inhabited: organisms whose shapes follow
their recorded traits, whose movement follows their recorded state, and which a player can tell apart before opening a
panel.

## 1. What this milestone changes

| Area | Change | Where |
| --- | --- | --- |
| Plant morphology | Two-level branching (primary limbs carry secondaries), a second canopy layer for dense foliage, a skirt of low growth on shrubs, a species-specific trunk lean and taper | `vis3d-surface-core.js` `plantDescriptor` |
| Fungal morphology | Bracket fungi grow a stack of shelves scaled by the recorded digest trait; a mat fungus is a colony of small caps instead of a bare disc | `fungusDescriptor` |
| Animal morphology | Grazing herbivores carry the head forward and high; large herbivores carry horns and stand on thicker legs; beaked predators carry a crest; head proportions follow diet | `animalDescriptor` |
| Behaviour | Grazing, resting, walking, flying and swimming are derived from recorded state and shown per part | `agentPose` (core), `poseMatrix`/`updateAnimals` (renderer) |
| Environment | Per-biome atmospheric density (cold/wet holds haze, desert does not); wet ground reads darker and greener | `biomeProfile`, `terrainWindow` |
| Observation | A tap on populated ground names what it found (kingdom, name, a distinguishing trait) and marks it with a camera-facing ring | `pickOrganism` (renderer), `pick` (vis3d), `lift` (loader) |
| Distance detail | Animals beyond 22 scene units keep a static pose instead of animating every part | `updateAnimals` |

No new animal part category was added: the model vocabulary stays the thirteen shared geometries, so the per-category draw
call arithmetic and the stated ceilings are unchanged.

## 2. Trait → morphology mapping

Everything below is a pure function of the species record. There is no random draw in any descriptor, so an individual has
the same appearance on every visit, in every session, and after a load.

| Record trait | Visual consequence |
| --- | --- |
| plant `L.stem` | mat / rosette / herb / shrub / tree — the base form |
| plant `L.branches` | number of primary limbs; at ≥ 2 each limb grows two secondaries |
| plant `L.leaves` | number of leaf clusters; at ≥ 2 a second, higher canopy layer |
| plant `L.repro` | berries (≥ 2) and a fruiting cluster (≥ 3) |
| plant `leafType` | leaf geometry: broad / needle / blade / succulent / drip |
| plant `g` (height) | overall scale |
| fungus `L.cap` + `L.stalk` | button / broad / gilled / club / bracket / mat |
| fungus `L.digest` | number of shelves on a bracket; the mat colony's cap count uses the lineage id |
| fungus `L.roots` | a spreading base disc |
| animal `L.limbs` | limbless / finned / quadruped / winged — the body plan |
| animal `L.size` | body length and height, head scale, leg thickness, horns (≥ 2) |
| animal `L.ends` | hoofed (box) or clawed feet; also the foot colour group |
| animal `L.tail` | tail length and thickness |
| animal `L.reach` | beak, trunk or arms |
| animal `diet` | head scale (carnivore larger), crest on beaked predators, horns on large herbivores |
| animal `skin` | body colour variant from the lineage colour |

## 3. Trait → behaviour mapping (and what is simulation)

| Recorded state | Shown | Is it simulated? |
| --- | --- | --- |
| Position moved this frame | Walking: legs swing, body bobs, tail swishes; gait phase advances with distance, not with time | movement is recorded; the gait is presentation |
| No movement, diet herbivore, not sick | Grazing: head lowered, tail swishing slowly | the animal is recorded as stationary; that it is browsing is presentation |
| No movement for > 3 s, or sick | Resting: body settles, legs fold | stillness and sickness are recorded; the pose is presentation |
| `L.limbs === 3` and moving | Flying: wings beat | the lineage has wings; flapping is presentation |
| `L.limbs === 1` | Swimming: fins oscillate | the lineage is finned; the motion is presentation |
| Effort (`thrust`) at 0 | No walk cycle even if the patch position shifted | effort is recorded, and it overrides the distance cue |

No behaviour is invented: an animal the simulation leaves still does not wander because the animation wanted it to. The
distinction matters for the fiction — a resting animal is resting in the record, not only on screen.

## 4. Selection

`__vis3d.pick(x, y)` on the ground raycasts the instanced plant and fungus meshes and the thirteen animal part meshes, maps
the instance back to its species record, and returns `{ kind, name, detail, point }`. A camera-facing ring marks the hit; the
surface reports the selection in `surfaceInfo().selected`.

Measured on the populated tile (`settled.s2w.txt`, cell 6210): **37 of 63 probe points** hit an organism, spanning all three
kingdoms; a real tap produced `Conifer — plant · tall` and `selected: {kind: 'plant', id: 5, name: 'Conifer'}`.

## 5. Resource discipline

| Frame | Draw calls | Triangles | Ceiling | Inside |
| --- | --- | --- | --- | --- |
| Populated close-up at 1400 (M3) | 23 | 65 157 | 48 / 135 000 | yes |
| Same scene at 400 | 23 | 70 077 | 48 / 135 000 | yes |
| Populated close-up at 1400 (M2 R4, before M3) | 23 | 45 573 | 48 / 135 000 | yes |

The increase is the added geometry (second-level branches, canopy layers, shelves, horns, thicker legs), still well inside
the unchanged ceilings. `enforced` remains `false`: these are measured numbers against a configured ceiling, not an allocator.

Tier behaviour is unchanged: the low tier still builds fewer plants and coarser terrain (Node: low `11 758` vs high
`39 716` triangles on the same tile), and every animal of a tile is still kept.

## 6. Determinism and lifecycle evidence

`tests/t_m3_visuals.js` — 29 checks, 0 failures:

- a lineage descriptor is byte-identical when built twice;
- more recorded branches produce more branch geometry (`3` → `13` cylinders) and a second canopy layer (`3` → `7` leaf clusters);
- a shrub and a herb differ by `0.701` in silhouette (not merely in colour);
- bracket shelves rise with the digest trait; a mat is a colony of 4 caps;
- horns only on a large herbivore (`2` vs `0`); a beaked predator carries a crest; heavy legs are thicker (`0.103` vs `0.055`); the body plan still has exactly four legs;
- quadruped / swimmer / flyer outlines differ by `0.21` / `0.41` / `0.37`;
- gait advances only with distance; a standing herbivore grazes; after 5 s still it rests and stops grazing; a sick animal rests and does not walk; winged movers fly and finned bodies swim; identical inputs give identical poses;
- all 16 biomes have a finite fog density and moisture in range, and a desert is thinner than a rainforest (`0.0065` vs `0.011`);
- selection names organisms across three kingdoms, is deterministic, clears on empty sky, and the richer tile stays inside the ceilings with an unchanged geometry count on re-entry (`25` → `25`).

`tests/t_lifecycle_populated.js` (unchanged) still passes 10/10: fifty descents into three populated tiles across three
tiers build the same scene per tile and tier, with no growth in the geometry count.

## 7. Captures

`AI-COLLABORATION/renders/visual-004-m3-preview/`:

| File | What it shows |
| --- | --- |
| `m3-living-1400.png` | a populated close-up at 1400 × 850 dpr 2: layered canopies, shelf fungi, grazing bodies |
| `m3-selection-1400.png` | the same view with a tapped organism marked by the selection ring |
| `m3-living-400.png` | the same scene at 400 × 850 dpr 2 |

Before/after: compare with `renders/visual-003-m2-r4-preview/m2r4-close-1400.png` (same fixture, same tile, M2 R4).

## 8. Regression results

Node gates on this branch: `t_m3_visuals` 29, `t_vis3d_surface` 54, `t_vis3d_surface_render` 10, `t_rendered_frame` 43,
`t_lifecycle_populated` 10, `t_identity_roundtrip` 14, `t_vis3d` 36, `t_presentation` 45, `t_orbit_cycle` 20,
`t_loadorder` 5, `t_saves_model` 15, `t_determinism` 5 — **286 checks, 0 failures**. One earlier failure is worth
recording rather than hiding: `t_rendered_frame` rejected an early version that modelled a grazing neck as a fifth
leg-shaped part. The neck is now expressed by head placement, the four-leg body plan is intact, and the gate passes without
being changed.

Page suites cannot run under `tests/serve.js` here (no local Chromium). The selection and close-up evidence above came from
the cloud browser driving the same page.

## 9. Known limitations

- **Animation is part-instance motion, not skeletal.** Limbs swing about their own centres rather than articulating at a
  joint. It reads at close range and does not at very close range.
- **The observation label uses the shared banner channel.** A simultaneous game event ("the global temperature has
  decreased") can replace the label a moment after the tap; the ring and `surfaceInfo().selected` persist. A dedicated
  observation chip would be the next step, and is UI scope this milestone did not take on.
- **Physical devices are still untested.** Every mobile capture is a CDP-emulated viewport in the cloud browser.
- **Distance detail is a threshold, not a LOD scheme.** Beyond 22 units an animal keeps a static pose; there is no
  geometric fallback.
- **No allocator**, so the ceilings are measured against, not enforced. `enforced: false` is unchanged and still honest.
- **Determinism is per record, not per individual.** Two individuals of one lineage are identical in shape; only placement,
  rotation and scale vary.
