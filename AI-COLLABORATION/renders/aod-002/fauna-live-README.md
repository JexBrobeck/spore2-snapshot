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
