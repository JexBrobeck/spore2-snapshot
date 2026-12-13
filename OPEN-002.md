# Living worlds · ASTRA-OPEN-002

**The population comes first.** The renderer accepts one animal record. No species names, ancestry IDs, painted fox assets or outcome scripts select the mesh. A branch can acquire a familiar silhouette while keeping unexpected traits. Stalek, for instance, has scales.

## Play and audit

Open `open-002.html` over HTTP at the reviewed commit. The pinned preview is in the relay. On the preview host choose **Open the page**. Drag the creature to rotate it.

1. **Evolution → Ancestry** opens Stalek’s actual family. Visit Kreamard (117), then revisit Ancestry and follow Cheasard (119), Hussamek (141) and Stalek (148). The first has fins and gills. A branch acquired legs and lungs, then feet, then family groups. Its red colour, tail and complex eyes predate the transition. Stalek’s direct child Goloth (161) has a different thermal profile. No claim that a fox species emerged.
2. **Early life** starts at year 50 with 12 populations. Change lineage, play years, or choose **Grow a fresh planet**. A dedicated worker runs the unmodified Planet for 80 full years, first from seed 12, then consecutive seeds. When complete, explore its annual observations. No world slot is touched. Selections follow an ID while present, then prefer an extant direct child, otherwise the first available population. A jump on disappearance is a change of focus. Use Ancestry to confirm descent.
3. **View planet** turns the same world into a draggable globe. Tap cells for ice, ocean or ground cover. The pin marks the highest-cover cell or selected town. The camera landscape is illustrative and uses local temperature and vegetation. The globe uses the simulation grid. Climate and terrain are sampled annually.
4. **Resources** switches explicitly to seed 4242, the mature fixture. Inspect a settlement and its **Stores & tools**. Advance a year and compare local production with remaining stock. Ilquer begins with 38.87 timber, has local output of 3.65 and ends with 36.42. Production alone cannot explain inventory. The recorded digging tool progresses from a digging stick in year 42 to a stone-tipped stick in 57 and a stone hoe in 58. Those earlier innovations belong to the lineage. They do not prove which settlement, individual or piece of material created a tool. Hyfenen drops out during year 150. Missing output and closing stock stay blank.

## Where the appearance comes from

| Input from sim.js | Drawing rule |
| --- | --- |
| L.size, digest, brain, g.tW | Body scale 0.65/0.84/1, digestive girth, head scale and torso length. Water lengthens the body. |
| L.limbs, ends, speed.land | None, fins, articulated legs or wings. Feet get toes, hands get digits, hooves and plain tips stay compact. Speed affects leg length. Limb count is artistic. |
| L.eyes, land, ends, g.tOpt | No eyes, pinholes or full eyes. Ear-like crests appear on sighted land forms. Height uses eye level, feet and thermal optimum. There is no independent ear gene. |
| L.tail, skin | No tail, ordinary tail or curled grasping tail. Thin skin stays smooth, scales add facets, fur adds cheek tufts and volume. |
| species.color, diet, reach | Engine RGB with a warm tint and derived underside. Diet affects muzzle projection. Beak and trunk use the recorded reach. Colour in the engine partly depends on lineage ID, not a separate pigment gene. |
| speed, habitat | Preview sway, fins and breathing are display motion. They make no claim about an individual’s decisions. Social changes appear in the record, without inventing visible family members. |

## Provenance and limits

From base `72ef1760`, run `node atlas.cjs` and `node resources.cjs` in the repository root to regenerate both projections. Seed 12 was selected after looking for actual descendant variation. It uses a 48×24 research grid, geo 1000, mutation rate 3 and natural succession. No genes are assigned. The selected mature observation is year 80 of 130. The stock mature fixture’s descendants all start from Krill, so it would be misleading to claim the same trajectory there. The second projection reads that fixture through tests/lib and advances six years, observing sliced society production at phase 3 and inventory at completed year boundaries. Production is the local model input before further processing. This is an observer, with no new autonomous gathering, invention rules or save path.

For the next simulation review, trace a **specific need → local material → attempt → measured benefit → adoption or abandonment**. Different environments should support different solutions. Distinguish an observation, a failed attempt and a learned practice. A material used locally should leave an inventory trace. A new technique should survive loss of its maker only through recorded transmission. Test against depleted supply, isolation, trade, a failed attempt and the same seed after reload. These require an engine decision and separate audit.

## Display cost

One foreground animal or one globe at a time. The simulator updates every population, including offscreen ones. Seed 12 produced 58 animal records with up to 18 present at once. Drawing is capped at 420,000 backing pixels and DPR 1.5. The model requests roughly 30 frames/s and the globe redraws on changes. No time samples are taken from the owner’s foreground.

Headless Windows, 4 seconds after 700 ms settling, Stalek idle, no world generation in flight. Each pair is median / p95 in milliseconds. Submission measures CPU time inside renderer.render only. Frame spacing includes browser scheduling. These are development measurements, not GPU timings or hardware acceptance.

| Browser and CSS size | Frames | Frame spacing | Submission | Draw calls |
| --- | ---: | ---: | ---: | ---: |
| Chromium 400×820 | 121 | 33.3 / 33.4 | 0.5 / 0.7 | 142 |
| Chromium 1400×850 | 89 | 50 / 50.1 | 0.5 / 0.8 | 150 |
| WebKit 390×844 | 125 | 32 / 33 | 1 / 1 | 142 |

Desktop missed the 30 fps goal even after lowering the earlier 66.7 ms median. Physical iPhone Safari remains unmeasured. Check safe areas, touch rotation, memory after repeated generation and frame spacing while the worker runs. The first worker test exposed a missing browser dependency. Loading the model modules resolved it. Run `node open-002-check.cjs` with Playwright available, optionally supplying the pinned URL. Duet audit required. No merge, production changes or save changes.
