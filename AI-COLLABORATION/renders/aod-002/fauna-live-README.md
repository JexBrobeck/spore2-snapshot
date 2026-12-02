# WP-03c live fauna captures

All captures are 1280×800 from the isolated `spike2/live` page in the cloud browser, HUD included. They are evidence of
what was on screen, not proof of production visual quality. The HUD's "pace walk ×N" is the capture-only distance
multiplier; it changes metres per step, never the frame rate or geometry.

| File | URL flags | What it shows |
|---|---|---|
| `fauna-t0.png` | `ui=0&site=forest&fauna=1` | First settled frame. Quadrupeds on grass at the expected scale among the crown vegetation. |
| `fauna-forest-wide.png` | `...&pace=4` | The same world before walking: animals distributed across near tiles. |
| `fauna-forest-walked.png` | `...&pace=4`, `W` held ~2.6 s | After moving, the same populations; one animal close to the camera at the left edge. |
| `fauna-zero-quad-close.png` | `ui=0&site=zero&fauna=1&faunaOrgs=2&faunaAnim=0&pace=5` | Frozen 6 m view of one quadruped on bare ground: four legs, body, neck, tail. No joint balls, so the limbs read as sticks. |
| `fauna-zero-serpent-close.png` | `...&faunaPlan=serpent...` | Frozen 7 m view of the serpent fixture (recorded fins lineage forced to the axial plan): tapering segmented body on sand. |
| `fauna-combined-fungus.png` | `ui=0&site=fungus&flora=1&fungi=1&fauna=1&pace=3` | Flora, fungi and fauna in one scene: 1,093 plants / 2,487 fungi / 222 animals, no budget overruns, no errors. |

Not captured: an airborne body plan close up (the one attempt landed inside another animal), and any motion *seen* as
motion — the numeric motion evidence (positions and headings from emitted matrices) is in the development register.

## WP-03c R2 captures — recorded, not claimed as close-up evidence

These frames were taken after the R2 body/ecology work on the cloud browser. They are kept because they document what
the capture attempt produced, not because they show the new bodies clearly.

| File | Flags | What it actually shows |
|---|---|---|
| `fauna-r2-forest-wide.png` | `fauna=1&flora=1&fungi=1` at spawn | Forest after `advance(0)`: 179 representatives / 60 tiles; animals are distributed but none is close enough to read. |
| `fauna-r2-forest-walked.png` | the same page, dragged 76° and `advance(24)` then `advance(9)` | A walked position with a representative 12.7 m ahead; open ground and mushrooms, the animal itself not legible. |
| `fauna-r2-coast-wide.png` | `lat=17.5&lon=-167.5&fauna=1&flora=1&fungi=1` | Coastal fixture: 76 representatives (12 fish, 42 flyers, 22 quadrupeds) but the camera is above an empty stretch of beach. |
| `fauna-r2-fish-close.png` | same, `inspectFauna(fish, 4.5, 1.1, {hideWater})` | Deep-water fixture with the water plane hidden; no fish is legible in frame. |
| `fauna-r2-flyer-close.png` | same, `inspectFauna(flyer, 6, 1.2)` | Airborne fixture; the flyer is not legible in frame. |
| `fauna-r2-quad-close.png` | forest, `inspectFauna(quadruped, 3.28, 0.45)` | A tree trunk between camera and animal; the animal is not visible. |

**Honest status:** no usable R2 close, medium or distant capture of a terrestrial, aquatic or airborne body was obtained.
The inspection fixture (`__live.inspectFauna`) aims the camera and freezes the pose, but its vegetation occlusion test
reported no hit where a trunk or mushroom cap was plainly in the way, and the aquatic attempts framed deep water. R1
captures in this folder (`fauna-t0.png`, `fauna-forest-wide.png`, `fauna-zero-quad-close.png`,
`fauna-zero-serpent-close.png`, `fauna-combined-fungus.png`) show the older stick-limbed bodies and are not evidence for
R2. The R2 numbers in the development register come from `__live.fauna()` on the live page (local coverage, ids,
contact, membranes, matrix accounting), not from these images.
