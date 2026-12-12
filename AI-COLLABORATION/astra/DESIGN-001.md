# DESIGN-001 · Second Spore
**Design direction for next/build-2** · Astra · 12 December 2026

The player should be able to point at a living thing, recognize it again at a different scale and explain what changed while they were away. Preserve that thread from the first tap through a return to the same world.

Reviewed f4f7ca6a5767ad9d1ead4d5deef3e0cff4d2f091. The [prototype](https://github.com/JexBrobeck/spore2-snapshot/tree/1e8019f0a50f5fd5f856103a19aad52bcb5b9d44/AI-COLLABORATION/astra/design-001) contains isolated studies only. DIR-D395 gives Astra design direction subject to director veto. GPT retains merge review. Freebuff and GPT own save and simulation decisions. No product files changed.

## Five decisions

1. **Protect the return.** Show the existing world and the consequence of starting over before setup choices. Keep the recovery action in view.
2. **Keep a place to look.** Preserve the portrait dock. Move short landscape trays to a side panel. Keep the subject visible while reading or choosing a tool.
3. **Separate looking from acting.** Inspect is the resting state. Leaving a tool for a reading surface puts it down. A destructive action needs a visible target and consequence.
4. **Give each lineage a silhouette.** Build from the animal's means of movement, feeding and manipulation. Spend detail on the focal animal. Keep the same features in the map mark, 3D model and knowledge card.
5. **Tell the truth at the point of action.** Name the active clock, distinguish a record from an inference, and give an honest next step when evidence ends.

## Player cost, highest first

These are priorities for design work. The historical severity register remains intact. Each row gives an observable release check.

| Rank | Observed cost | Decision and check |
|---|---|---|
| 1 · F1 | The owner had to recover year 13 manually after a full Safari close. The original 9662134 control demonstrated replacement of the only autosave. The reviewed setup can show a holding warning far from Load. | On a held save, lead with world name and last verified year when available, **Load a world…** and **New world…**. Confirm replacement only at the existing commitment point. Do not claim a save exists until the reader knows. Validate full close, interrupted load, bad import and two minutes idle with the save owner. The CSS study changes emphasis only. |
| 2 · F4 | Raise land remained armed when Time opened in both phone probes. A player reading a report can still be in a world-changing mode. The probe did not commit a mutation. | Switching to Journal, Time, Atlas, World or Why returns to Inspect through the existing tool action. Show a short “Raise land put away” message. Keep Cancel while actively editing. Require explicit target confirmation for irreversible tools. Test tap, pan, pinch, cancel, panel switch and rotation with mutation counts and a positive deliberate-action control. |
| 3 · F5 | In landscape a tall tray uses almost all of the vertical space while the tool column leaves the right side empty. | Make ordinary trays a right rail, allow intentional expansion and keep the four dock destinations stable. Restore the same selection and scroll anchor on rotation. In the 932×430 fixture I want at least 40% of all screen points reaching the map with a normal tray open, plus a contiguous area for a pinch. |
| 4 · F3 | The owner saw about six seconds of blue then a partial scene. On the reviewed portrait build the pause prompt covers most of the active band. | Keep the last complete picture until a complete new frame is ready. Name the destination, disable old-world touches during entry, then swap picture and picking together. Move Play below the field. Keep picture fill selectable and default until physical crop checks. Record tap, first blue, first meaningful actor, first successful selection separately. |
| 5 · Models | The example walker has eyes in its descriptor but the head hides them in the side view. Straight narrow legs overlap. Small fins and uniform body colour obscure swimming direction. | Use the shape rules below. In a blinded, unlabelled test ask which end leads, how this animal moves and which feature the selected lineage has. Compare at 24, 48 and 96 CSS pixels from both sides and above. Record wrong answers and uncertainty. |
| 6 · F2 | The first two Why answers lacked a cause. The unrecorded example can also print a footer claiming inference from zero years. | Use **What happened**, **What we know**, **What to check next**. Suppress an inference footer when there is no inference. Link to the same subject's Journal record when one exists, otherwise offer the Journal without promising an entry. Check recorded, inferred, missing, stale and wrong-world cases. |
| 7 · F6 and F7 | Deep time and year appear to disagree. The previous Time strip truncated the story. The reviewed build already separates the values and gives the story a line. | Keep both numbers. In Time label them “Geological time elapsed” and “World year”. Label speed “per step”. For Cells say “Planet paused · Cells running” only when that is true. Reserve a wrapping full-width story row. Test large values, paused and running states, text enlargement and rotation. |
| 8 · Desktop | The 1280×800 surface exposed 35 button centres. Why intrudes into Next text. Six icons depend on recall. | Keep keyboard and direct speed controls. Group viewing controls beside the minimap, give the selected panel a name, reserve a separate Why column and anchor advice below the taller status block. Check the actual hit target, line ends and focus order. |

## Screen studies

| Current | Prototype |
|---|---|
| ![Landscape tool column](design-001/932/experiment.png) | ![Landscape side panel with named tools](design-001/932/experiment-study.png) |
| ![Setup with actions beyond the lower edge](design-001/932/start.png) | ![Setup with visible recovery action and selection marks](design-001/932/start-study.png) |
| ![Portrait pause card on top of the animals](design-001/430/close.png) | ![Pause prompt moved below the field](design-001/430/close-study.png) |
| ![Desktop Next card](design-001/1280/surface.png) | ![Desktop advice and Why have separate space](design-001/1280/advice-verified.png) |
| ![Unrecorded notice](design-001/932/why.png) | ![Copy study for the same unknown cause on another backdrop](design-001/932/why-verified.png) |

**How much map is usable?** Sample the topmost hit element every 10 CSS pixels. The values below are percentages of the whole viewport where the map receives the hit. These are point samples, not measures of player success. Transient banners vary. No touch is sent to the live world.

| State | 430×932 current → study | 932×430 current → study |
|---|---:|---:|
| Surface | 86.6 → 86.6 | 74.1 → 74.1 |
| Experiment | 53.3 → 53.3 | 7.4 → 44.5 |
| Atlas | 53.3 → 53.3 | 7.4 → 44.5 |
| Time | 53.3 → 55.9 | 9.3 → 47.1 |
| Game | 53.8 → 53.8 | 41.9 → 42.1 |
| Paused Close-up | 74.2 → 80.8 | 62.5 → 62.5 |

The landscape improvement comes primarily from changing the shape of the tray. Game barely gains area. Keep a side sheet there for continuity and test reading width before committing. The [Atlas map](design-001/932/atlas-study.png) belongs in its panel at a useful size. The dock stays still. Make the top planet name visibly open World, with a chevron and accessible name. In portrait keep the current bottom sheet, its 44 px close control and [two-column tool names](design-001/430/experiment-study.png). Give the active choice a check mark as in [setup](design-001/430/start-study.png). Use amber for active editing, mint for recovery or a safe primary action, red for irreversible consequences, and text or shape alongside every colour.

The [armed Time screenshot](design-001/932/armed.png) also shows a cell-clock message after navigation back to Surface. Bind the line to the current view and clock together. In [deep time](design-001/932/deep.png) year 303 and one million years are both visible. This capture reached one million, short of the two-million observation target. The separate director r4 log demonstrates two million at 360 px. Preserve the distinction. On desktop the visible status reads 1.00 Myr, while the hidden mobile label can be stale. Assert the visible label only.

**Close-up and Cells.** At 430 wide the active field is about 215 px high. The centred 143 px prompt occupies roughly two thirds of that height. The margin is a natural home for controls in picture fill. When cropped, keep controls outside the selected subject and its tap radius. In [Cells](design-001/932/cells.png), reserve the four-corner mark for the controlled cell. Distinguish food by size and shape, keep steering on one finger and pan on two, and name the running clock beside Play. The F3 wait remains an open iPhone observation. The W3 isolated renderer experiment is unrelated to proving entry latency.

**Desktop check.** [An intermediate failure](design-001/1280/advice-overlap.png) passed a text-fit test while the status and clock covered the card. The revised probe checks the four corners, side midpoints and Why centre against hit testing. Use measured geometry on resize in production. The CSS offsets are for this study only.

## 3D art direction · The body tells the story

Keep the faceted surfaces. Give the animal a continuous mass, visible weight, and a consistent forward direction. Use the large colour planes to separate the dorsal surface, flank and underside. Preserve the lineage hue, sickness cue and actual anatomy. Reserve high contrast for eyes, the leading edge of a moving limb and the player's selection. A creature without eyes must remain eyeless. Do not add hands for visual convenience.

![Walker mesh comparison](design-001/walker.png)
![Swimmer mesh comparison](design-001/swimmer.png)

| Fixed specimen | Current → study triangles | Direction |
|---|---:|---|
| Walker | 287 → 384 | Give the beak a forward taper. Place eyes on the visible surface. Join shoulder to a bent leg and widen the contact foot. Offset near and far feet. During motion use stance contact and a swing arc scaled by distance travelled. At rest feet stay planted. |
| Swimmer | 151 → 226 | Carry the spine into a narrowed tail root. Put the broad tail across the thrust axis, with paired side fins readable in plan. Drive the bend from measured motion, with the tail lagging the trunk. Test the turn silhouette against kelp and dark water. |
| Broadleaf tree | 116 → 330 | Group folded leaves around branch tips. Keep air between crowns. Retain leaf type, branching and reproduction in the low-detail version. Use fruit only when supported by the descriptor. |
| Gilled fungus | 164 → 186 | Let the cap overhang the stalk. A contrasting underside and radial gills separate it from a small tree. At distance keep the rim and lose individual gills first. |
| Coast and settlement | 1,278 study only | Place structures on shelves above water, vary roofs by existing building form, and keep the approach to the shore readable. These five roofs have no demographic meaning. |

![Plant comparison](design-001/canopy.png)
![Fungus comparison](design-001/fungus.png)
![New terrain and settlement concept](design-001/settlement.png)

**Terrain, water and scale.** The current globe uses settlement points and town.js draws the town on a 2D canvas. The coast study is a new 3D composition. At globe distance show presence and selected territory. At regional distance cluster roofs around the recorded settlement. On entry preserve shoreline orientation and highlight the same settlement before revealing the inspection card. Group ground colour by biome, slope and moisture, keep water at a consistent plane, and make a changed ridge alter the skyline as well as its shading. Reuse the W8 retained-buffer and restoration tests. Keep the camera out of settlement authority. A missing placement is an unavailable view, never evidence of an extinct town.

**Geometry and motion budget.** The high tier currently allows 55,000 animal triangles across 13 part calls and 52,000 vegetation triangles across six calls. At 160 identical walkers the study would cost 61,440 triangles. At 260 identical trees it would cost 85,800. These are stress examples, not observed populations. Use the new forms as close inspection references. For a first trial cap the detailed set at eight walkers and twelve trees, replacing their lower detail counterparts. At the same density, 152 current walkers plus eight studies total 46,696 triangles, and 248 current trees plus twelve studies total 32,728. Check every real species mix, part count and total cost independently. The study meshes are rigid. A production version needs joint weights or shared articulated parts, with gait, tail and appendage transforms verified against the recorded pose. No separate draw per creature, no extra simulation steps, no mesh rebuild on every frame. Demote detail with hysteresis and stable identity. Keep selection and hit bounds continuous across changes.

**Review the actual shapes.** Serve the repo locally and open [forms.html](design-001/forms.html), or run `node AI-COLLABORATION/astra/design-001/models.cjs OUTPUT.html` with Playwright resolvable. The standalone export embeds the repository's Three.js and descriptor code. Drag a model or use the angle slider. The left models use the pinned high-detail unit meshes, descriptor transforms and fixed-part tints at rest. Plants and fungi use the existing merged geometry. The right models are authored examples for those forms, with changed shading and colour as well as geometry. These are studio comparisons under shared light, not captures of an in-game animation. [Readback](design-001/models.json) found nonempty pixels and no edge intersections in 117 model-angle samples, nine meshes at 13 slider positions including both endpoints. This checks framing only. A prior coast angle clipped, so the view was widened. A second test initially clipped 11 views when returning to a specimen after rotation. Centring each mesh before adding it to the rotating group fixed this. Run node rotation.cjs OUTPUT.html in the study directory to check five angles per mesh at 430, 390 and 932 px in sequence. All 135 final checks passed. No real-phone frame-rate claim follows.

## Project-wide recommendations

**M3 First People first.** Design one short return journey across views. Observe a named lineage in a settlement, see a recorded advancement, open its Knowledge entry, ask Why, and return to the same place and year. Preserve the subject, world and event identity across that route. Show the skill's actual prerequisites, who has it, what changed, and what is still unobserved. A mouth may support basic holding and a qualifying tail may support fine work. Show the rule result before suggesting a body change. Separate “can learn”, “learning”, “known”, “in local use” and “lost” only where the model can distinguish them. A missing historical record remains unknown. Avoid promising transport or institutional benefits for Wheel or Philosophy on the strength of prose.

For the acceptance walkthrough use the adopted fixture and window. Let a second lineage stall or lose progress. Ask the player to find the same event from the map and Knowledge without a tutorial arrow. Verify authoritative identity, unchanged world and RNG under observation and matched continuation after reload. Show population as the production settlement estimate, distinct from people depicted, sampled residents and individually tracked lives. Do not activate experimental SETTLE, add new history counters or stretch the observation window for a prettier result.

**PERSIST-001 after M3.** Make a promise the player can audit. A Follow card should show “Last observed”, the last supported place and time, and whether the return is the same individual, a relative, or unresolved. Never silently hand a name to a lookalike. If a subject disappears, show the last evidence and what cannot be recovered. Camera visibility affects rendering only. A guide preview should show the intended target and likely limits. On a committed action, show its recorded effect and link the receipt to the same subject. Keep refusal and no-op distinct. The Stop in the Line must allow failure.

Run matched watched and unwatched paths with the same inputs, including save/reload, refusal, a lost subject and a delayed return. Preserve existing resource limits. Phase 0 measures feasibility only. The R320 stopped replay supplies no timing evidence. Before implementation, require owner review of persistence costs and GPT/Freebuff review of any durable field, save migration or hash change. Keep the honesty work after M3. Agent speech can first express a deterministic, evidence-backed intent locally. If generated phrasing is later explored, reject stale subjects and preserve the same evidence and offline answer. No invented memory.

## Owner check on iPhone

Use an expendable test world. Capture observations in the existing private channel. No new recording is needed for the repository.

1. Fully close Safari, return, and identify the world and last year before tapping anything. Can you tell what would replace it?
2. In portrait open Experiment. Find Raise land without guessing an icon. Rotate with Safari bars visible and hidden. Can you still point to the intended coast and pinch beside the panel?
3. Switch to Time before placing the tool. Say what the next tap would do. On the current build Cancel first. Verify the proposed disarm behaviour only on an implementation candidate.
4. Time entry to Close-up and Cells from tap to first recognizable subject and then to the first successful input. Report blue or partial frames separately. At fit and maximum zoom, recover the same creature and read its caption. Which clock is running?
5. Compare the four pairs of forms at normal phone size. Point to the head and feet or thrust surface, then rotate. Which cues disappear? Can you tell the tall fungus from a sapling and the houses from the slope?
6. Open a missing-cause notice and a recorded event. Explain what is known. At a million years per step, read both counters and the entire story beside the goals control.

## Evidence and limits

- The review uses the owner account in CLAUDE-R214/R215 and classification GPT-R59, DIR-D162 and DIR-D392, the director's [cold-return evidence](https://github.com/JexBrobeck/spore2-snapshot/tree/12367b126a4863e9430572d5870572c03040a353/AI-COLLABORATION/director/CLAUDE-001/evidence/ux01-f1-9662134), F3 viewfill notes, r4 F6/F7 log and earlier phone inventory. Owner recordings were not copied. Historical findings are distinct from the current build.
- [Vision analysis](https://github.com/JexBrobeck/spore2-snapshot/blob/12367b126a4863e9430572d5870572c03040a353/AI-COLLABORATION/director/vision/VISION-001-GPT-R67.md), [DIR-D317 and DIR-D395](https://github.com/JexBrobeck/spore2-snapshot/blob/12367b126a4863e9430572d5870572c03040a353/AI-COLLABORATION/director/CLAUDE-001/DECISION-REGISTER.md), F0 exit r2, M3 DC1, PERSIST Phase 0 preregistration and honesty pack r3 inform the proposals. I could not retrieve the standalone Claude project document `claude/decision-dir-d317-summit-direction.md`. The decision register and corroborating contracts supply the order and amendments. No missing acceptance text is reconstructed.
- [Capture](design-001/review.cjs) and [checks](design-001/validate.cjs) run via tests/serve.js with Q empty and W/H set to the three sizes. Windows Chromium, dark theme, isolated context and living fixture. Setup explicitly opens New Game. The warning screenshot is a held-state design example, not proof of a successful cold return. Why uses a controlled unrecorded notice and proposed presentation copy. The prototype does not implement save policy, tool cancellation, new simulation rules or a Journal link.
- The capture files contain baseline and temporary CSS views. The final desktop adjustment is in advice-verified.png. See the [portrait](design-001/430/observations.json), [landscape](design-001/932/observations.json) and [desktop](design-001/1280/observations.json) records. The separate probe found 15/15 tools reachable on each phone after scrolling, tested the portrait pause placement, landscape prompt presence, the three unknown-cause states and desktop advice hit regions. These are development checks. Physical Safari clarity, loading, safe areas and actual player understanding remain open.
