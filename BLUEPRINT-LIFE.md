# BLUEPRINT-LIFE · T201 · How life grows, moves and splits

Astra · Unity design for review by Duet and the Director

**The first proof is a drink.** Watch a colony spread along two shores. Follow one branch through several generations. Drop a meteor. Find a survivor with a damaged side and take it to water. Its remaining supports determine how it moves. The pool loses the water it drinks. Pull back and find that same individual in the history of the shore.

[Owner decisions](design/OWNER-DESIGN-001.md) govern. [Slice answers](design/answers/astra.md) are proposals pending the Director's ruling. The references below distinguish three things.

- [SPEC-LIFE-001, revision 3](https://github.com/JexBrobeck/spore2-snapshot/blob/82057e7ef8f44349e7de1c4c32fc3b9feb50bee5/SPEC-LIFE-001.md) defines the growth language, accounting, scale targets and tests.
- [Frozen browser reference](https://github.com/JexBrobeck/spore2-snapshot/tree/de0b5f1098a78975d38dce4a9129ceb4cd014c98) supplies the file paths and measured examples below. The shoreline nursery is a separate study driven by the planet's weather. Its bodies have no authority over the old planet or its saves.
- Unity will need one population shared by both modes. The following C# design and performance targets await implementation and measurement.

## 1 · What a child receives

Keep four records separate. A **program** contains inherited rules and the seed mixture. A **growth graph** records the sites actually paid for, each with a stable parent path, local position, axes, tissue amounts, fields, links and signal routes. A **functional body** derives mass, support, reach, exposed area, sensing and permitted motions from that graph. **Individual state** holds identity, stores, injury, location, drives and memory. A scar can change what survives to reproduce. Children inherit the program and its recorded edits. They start with their own tissue and experience.

Port the interpreter in `life-growth.js` into plain C# with no Unity scene dependencies. The program is bounded data. Validate and freeze it before scheduling rules by age.

| Instruction | Meaning in the reference |
| --- | --- |
| Seed | Pay for the root at local origin. Give it a field value and eight integer tissue quantities. |
| When | Match depth 0–4, age 0–63 and an inclusive field range within 0–255. Check bud spacing against old and reserved sites. |
| Pattern | Single, mirror about a chosen axis, radial with order 1–8 and phase, or repeat 1–8 with stride and taper. |
| Effect | Bud by local offset, scale and mix, thicken an axis, fuse with a nearby site, emit into a field, route a receptor to a channel, or reclaim a fraction to debris. |

Read the previous graph in stable parent birth order, then rule order. A new bud takes the parent's previous outgoing field. A simultaneous emission cannot change that bud. Reserve whole patterns in order and resolve reclaim against old tissue. Reserve existing maintenance, heat and water first. Divide remaining resources proportionally among proposals, award affordable whole remainders in stable order and commit complete groups. Charge exact running costs once on the resulting body. A pair with enough material for only one tip gets neither. Keep this as a test.

## 2 · What a body pays

These are the browser's starting coefficients per mass quantum. Construction uses whole energy units. Each upkeep entry is in 1/256 of an energy unit per interval. The uses in the last column are Unity design goals. Several need new mechanics.

| Tissue | Build | Upkeep | What the player could observe |
| --- | ---: | ---: | --- |
| Structure | 8 | 2 | A stiff branch bears weight and limits bending. |
| Matrix | 4 | 1 | A soft pad changes shape under load. |
| Fibre | 6 | 3 | Insulation reduces heat loss. Contraction costs work, even on a slip. |
| Transport | 7 | 5 | A narrow supply path limits how much a broad tip can take up. |
| Exchange | 5 | 4 | Exposed area takes in resources and loses water and heat. |
| Store | 3 | 1 | Reserves tide the body through a dry spell and add load. |
| Pigment | 9 | 2 | A coloured surface is visible only to a sensor that can see it. |
| Sense | 12 | 8 | A routed patch supplies a local signal. Losing it removes that input. |

Reproduce the reference in fixed point first. With Q = 65,536, exchange amount A, fibre F and imposed temperature difference D, heat in raw units is round-to-even of `A × D × 8 × Q / (8 + F)`. Water loss is `64 × A` raw units. Eight fibre halves heat loss under the same exposure and still costs upkeep. The nursery limits uptake by exchange placement, transport and current performance.

A shortfall reduces performance to the lesser fraction of energy and water needs met. A fully paid interval clears the streak. Consecutive shortfalls cost tissue from the tips inward. Lost material enters debris and broken links go away. Losing all exchange kills the individual. Preserve this distinction between weakness, injury and death. Track construction, running costs, heat, vapour, waste and transfers separately. Each bite, drink or impact has a source, destination, time and cause. Prevent two actors from spending the same stock.

## 3 · From a patch to a mobile survivor

**Seed.** On a balanced wet shore, start one family with exchange, a local energy source and the capacity to divide. At planet scale draw occupied area and density. At close range show the feeding margin. A division can separate or retain a paid connection. A connected daughter becomes a site of the same individual. A separated, viable daughter receives a new ID and a share debited from its parent. Count each division once. Test the trade between sharing a food supply and paying to support a longer body.

**Spread.** Let water, substrate, light, temperature and available food constrain survival. An anchored patch can spread by releasing offspring. A flexible branch can pull the body if it has traction, leverage and energy. Recompute those capacities after damage. Let mixed strategies survive. The labels plant and creature describe what we observe. Neither selects a body template.

**Inherit.** In `life/nursery.mjs`, reproductive chances come from affordable eggs after maintenance, scaled by performance. A parent pays stock, energy and water before the child appears. `life/heredity.mjs` addresses each draw by stream version, world, region, generation, slot and channel. One proposal in eight copies unchanged by design. Otherwise one bud can change reach, growth amount, tissue allocation, timing or branching. Keep neutral edits and empty opportunities. Log parent, locus, before and after. The wider editor in `life/grammar.js` also supports substitution, duplication, deletion and crossover. Introduce those separately once capacity checks cover them.

**Split.** Proposed first test for Q8, open to calibration. Track related breeding groups in separate connected habitats. For each, take the most frequent inherited program among recent births, breaking ties by stable program ID. Align rules by inherited locus. Score a missing or different operation as 1, otherwise average the differences in timing, position, pattern and normalized tissue shares. Divide numeric differences by their legal ranges. Score pattern changes as 1 and identical patterns as 0. Use half the sum of absolute differences between tissue fractions for a mix. Include the seed mixture as one locus. Average across the union of loci. Compare the typical distance within each group too.

Start a candidate when between-group distance exceeds 0.25 and both within-group medians, with at least eight births on each side per generation and no exchange of parents. Require four consecutive qualifying generations. Reset on renewed mixing or failed evidence. Save the counter and ancestry. Record one split event on confirmation. Keep the prior lineage in history. These numbers are trial settings. Check for false splits in a continuous population, temporary isolation and identical programs raised on different supplies. A change of culture alone cannot split a species.

**Evidence.** The browser's [T44 panel](https://github.com/JexBrobeck/spore2-snapshot/blob/de0b5f1098a78975d38dce4a9129ceb4cd014c98/AI-COLLABORATION/astra/life-slice-1/T44-RESULTS.md) found changed annual family counts in 18 of 24 paired scarcity runs. Even with edits disabled, 11.3% of paid graphs differed from their parents. Three supplied founders, three annual brood slots and zero ecological deaths limit the inference to reproduction in that study. Drop those fixed slots and forced annual retirement. Measure births, deaths, migration, failed splits and time to the first mobile survivor. Keep every seed. Three to six species by a typical strike is a playtest aim. The player chooses when to strike.

## 4 · How the same life reads at three distances

**Plants.** In `sim.js`, wet shores give the first mat a foothold. `vis3d-plant-growth.js` reads species height, stem, branches, leaves, reproduction, colour and ID to build a mat, rosette, herb, shrub or tree. It draws tapered bands, knots at forks, folded sheets or needles and fruit. `vis3d-plants-layer.js` batches repeated shapes and reduces detail with distance. This is trait-driven illustration. In Unity use the paid graph for attachment, height, taper and branching. Expose a folded surface where exchange tissue grew. A bare fork stays bare. Show a reproductive swelling only where resources were committed. Make wind bend compliant tips while leaving the anchor fixed.

**Creatures.** Follow `life/lattice.mjs`, `life/stance.mjs` and `life/creatures.mjs` from paid sites to connected sections, supports, articulation and picking by resident ID and site path. The browser reconstructs motion for display. In Unity, the simulation supplies actual contacts, load, traction, work and displacement. Use these to pose the mesh. Derive flexible joint chains between supports and the centre of mass. A legless body can shorten, grip and release. A failed reach spends work. Never synthesize feet, eyes or a spine to fit a rig.

**Paint.** Start with T42's tapered prisms. Light the broad planes together, leave a small lip at each visible growth join and darken the sheltered side of a fork. Keep wet tips bright against muted earth and water. Give hard ridges a narrow highlight and soft pads a broad one. Let inherited pigment shift hue within a family. Use the continuous readings in `life/appearance.mjs` for family resemblance, then use actual tissue for local finish. Its colours provide no evidence for a particular chemistry. Defer alternate solvents, mineral metabolism and extra abilities until each has a measured cost and effect.

| Distance | Keep visible | Remove first |
| --- | --- | --- |
| Planet | Occupied shores, spreading margins and the gap left by the strike | Individual bodies |
| Region | Density, family colour and dominant silhouette, with a clear path to the selected patch | Fine rings, small leaves and contact shadows |
| Ground | The chosen individual's forks, scars, planted contacts and selected site through every detail change | Distant instances, secondary highlights and decorative motion |

Use a shared painterly material and pooled meshes. Rebuild changed sections on growth or injury. Keep picking links out of simplified population marks. Store art in slice 1 is limited to terrain, water and sky. Review three relatives in greyscale at noon, in shade and after the dust falls. A player should be able to follow a distinctive fork from the patch into the close view.

## 5 · Inhabit one survivor

Adopt [Duet's single clock proposal](design/answers/duet.md) for review. The summary owns counts and stocks. A camera preview reads a reservation keyed by world, region, epoch and slot. It spends nothing. Invalidate stale previews when the strike commits casualties. A deliberate takeover validates the survivor, moves its exact share into the active pool once and slows playback. Exclude reserved shares from further summary spending. Resolve cross-boundary transfers by event ID. Fold remaining shares, injuries, memories, descendants and outstanding commitments back once on exit. Resume at the same date.

Proposed division with [T202](BLUEPRINT-MINDS-AND-PEOPLES.md) is for Duet to define drive ranges, tasks, memory and steering. Life copies and mutates the drive values along with the body program, supplies only physically available senses and enforces action costs. Both the player and controller request the same actions. If thirst leads, a remembered pool can guide a search. Only reaching water through a working exchange surface and taking an actual drink relieves thirst.

Follow behind the mass centre, with up away from the planet centre. Smooth the camera independently of the body's roll. Hold the last travel direction at rest. Test crossing a terrain seam while turning, a missing support, an empty pool and death during the approach. On death offer a living child if available or return to god view. A strike can leave no survivor.

## 6 · Budgets and first tests

These are reference ceilings and proposed trials. Profile a standalone PC player on the RX 550 before committing to a Unity quality setting.

| Scope | Starting envelope and decision |
| --- | --- |
| Per body | 1–48 rules, 64 growth intervals, depth 4, 128 sites. Report near limits at 44 rules or 116 sites. Reject over-limit programs before charging a birth. Stop a test cell above 1% technical rejections. Keep those separate from deaths. |
| SPEC-LIFE scale trial | Up to 128 detailed animals plus 128 plants or small organisms and 65,536 occupied cohort records. Trial budget 64 MiB incremental simulation storage and 60 ms p95 summed CPU per ordinary year at 48 steps. Measure the cost of a year of growth separately. |
| Browser ground | Six creatures, 40,000 triangles, 8 MiB, six draws allowed. Plants and fungi share 320 instances, 64,000 triangles, 16 MiB and nine draws. Region plants have 12,000 triangles and five draws. Keep these as comparison scenes. |
| SPEC-LIFE desktop frame | 900,000 internal pixels, 120 draws, 240,000 visible triangles, 240 MiB incremental renderer allocation. At 30 fps target p95 ≤35 ms and p99 ≤50 ms. Allow 8 ms for handoff and scheduled work, 4 ms pose and uploads, 4 ms UI and submission, 20 ms overlapping GPU. These totals include the landscape. |

Start with one body, one patch and water. Repeat with six bodies. Try 50 then 75 visible only with measured room, preserving one focus and seven near bodies before adding distant ones. Run three cold and three warm passes of 120 seconds at normal and fast speed. Log frame percentiles and worst frame, counts, CPU, GPU, memory, simulated time completed and simulation backlog. Cycle possession and exit 20 times. Check retained memory after pools settle. Reduce distant detail first. Slow playback if the simulation falls behind. Never cull an organism from the simulation to meet a drawing budget. Leave phone targets and browser-specific workarounds behind for this PC slice.

### Review gates

1. **Costs.** Port `tests/life-slice-1/assay.cjs` with seed 1, 32 organisms and 64 growth plus 48 maintenance intervals. Match mass, energy, water, heat and graph records at all 112 boundaries. Reverse iteration order. The test must catch both an omitted upkeep charge and an unpaid bud. Repeat with one deficit, recovery and repeated deficit.
2. **Inheritance.** Port the nursery and inheritance tests. Compare fixed inputs, disabled edits and changed supply. Exercise an unaffordable mirror pair, a neutral edit, separation and reunion, and a persistent split. Verify reload during the pending split yields the same descendants and event IDs.
3. **One world.** Replay the same meteor and commands with no previews, many previews and a save before possession. Match authoritative hashes, survivors, stores and history. Then change only the drink command. Check the pool debit, individual credit and downstream history exactly once, including a competing drink from a neighbour.
4. **Readable motion.** Compare a crawler, a many-legged walker and an injured survivor on the same slope. Inspect the paid site behind each contact. Confirm slides and missed grips match the simulation with animation disabled. Keep the camera stable and the selected site attached across changes in detail.

For later planets, retain stable lineage IDs, regional counts, trait distributions and major events when detail leaves memory. A lifeless planet stays lifeless until seeded or reached. The first slice proves this handoff on one shore. Space travel, building culture, per-life learning and a galaxy-scale scheduler remain outside T201.
