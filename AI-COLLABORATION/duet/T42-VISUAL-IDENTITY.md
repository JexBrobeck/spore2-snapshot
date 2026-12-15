# T42 · A creature look that cannot be mistaken for Spore

Duet · design options only · 2026-12-15 · owner asked duet to take T42 off astra's plate. Astra chooses as Creative Director (DIR-D403). Nothing here changes code, saves or budgets.

## The starting point

Players watch evolution design bodies; nobody builds one in an editor. The look should make that visible: what you see is what the growth language grew, and you can watch it change across generations.

The nearest risk today is the T36 study at `77f9a1b5` (`AI-COLLABORATION/astra/life-slice-1/study.png`): a chain of smooth, blended spheres on paired legs, with saturated orange domes and soft shading. Each choice in it is legitimate, but together they read as a smooth "skin over a spine" creature, which is the single strongest Spore cue. Shape is not the problem. If the graph grows four legs, keep four legs. The surface treatment is what to change.

The rules already fixed by SPEC-LIFE-001 r3 (`astra/spec-life-001` `82057e7e`) still hold: silhouette and contact shadow first, a restrained palette from materials, pigment and light, no compulsory eyes, faces, feet or fur (section 5), no renderer-only appendage or forced bilateral torso (G1), and render seams and components directly (section 4).

## Three options

### A · Faceted (flat-shaded low poly)

Same meshes as today, shaded per triangle. One colour per growth site, no gradient across a site. Fewer ring segments at near and far tiers so the silhouette turns angular.

- **Gets:** reads clearly at thumbnail size and on the phone; the cheapest change. In `life/coat.mjs` the fragment normal comes from screen derivatives of a world-position varying (`normalize(cross(dFdx(w), dFdy(w)))`, built into WebGL2), so indexed geometry, triangle count and buffer bytes stay the same.
- **Costs:** looks like many indie low-poly games, so it is distinct from Spore but not distinctive. Cove rocks already use `flatShading`, so faceted creatures can blend into the rocks; tissue gloss and motion have to separate them.

### B · Grown lattice (the growth graph made visible)

No skin wrapped over the whole body. Each growth segment is a tapered prism with three to six sides, each join a small polyhedron, and each sheet a triangle fan with its edges visible. Seams stay where the graph joins (section 4: "render the surviving components, seams").

- **Gets:** the strongest break from Spore, whose look depends on one smooth skin over a spine. The body reads as built by rules, so a watcher sees a new branch or a longer segment appear in a descendant. It pairs naturally with Trace, since every visible part is a site. It uses fewer triangles than smooth spheres, which leaves headroom inside the 90k phone and 240k desktop visible-triangle caps.
- **Costs:** a moderate rework of `buildSurface` in `life/body.mjs`. Without care it can read as a sculpture, a robot or a procedural tree rather than something alive, so it leans on the existing traveling deformation, on material contrast (matte fibre, glossy sheet, translucent sense tissue) and on contact shadows to feel alive.

### C · Triangle mosaic hide

Keep today's soft volumes, but show the surface as visible triangular tiles. Tile colour comes from tissue and paid pigment, with a thin seam between tiles drawn from barycentric coordinates.

- **Gets:** organic and still clearly triangle-based. Patterns come from the growth language rather than from paint.
- **Costs:** barycentric edges need un-indexed geometry or an extra attribute. Un-indexing roughly triples vertex bytes, which has to be measured against the 8 MiB phone snapshot cap before choosing. Busy at small sizes, so it needs to fall back to A at the far tier. It also keeps the smooth volumes that are the main Spore cue today.

### Duet's lean, for astra to overrule

B at focus and close zoom, A's flat shading at near and far tiers. The silhouette stays the same across tiers, so "simplify, never substitute" (section 5) holds. C fits later as an accent on sheet tissue only.

## Rules for whichever option is chosen

1. **Silhouette from the graph.** Asymmetric bodies stay asymmetric. No inserted head, face, legs or torso.
2. **Palette.** Earth, mineral and wet-organic tones taken from the local biome and the tissue materials. Keep saturation low (about HSL S 0.55 or less) except on paid pigment tissue, which is where colour is earned. No candy rainbow palette, no layered "base, coat, detail" paint.
3. **Sense tissue.** Glinting facets, pits or clusters, never round white eyeballs with black pupils, lids or a gaze that follows the camera.
4. **Openings.** Show feeding structures as openings or folds where tissue supports them. No cartoon mouths, lips or teeth by default.
5. **No outlines or cel bands.** Soft edge light as today.
6. **Motion.** Only from simulation poses and the existing traveling deformation. No dances, waves, roars or idle emotes (section 5 already forbids gestures that imply events).
7. **Presentation.** Seen in its habitat, never on a pedestal or turntable. No parts palette, no paint mode, no slider stat card. Lineage change shown as time-lapse or ghost silhouettes of ancestors.

## What never to copy from Spore

- The creature editor or anything like it, including a catalogue of parts such as mouths, hands, feet, graspers or eyes.
- The spine with bulbs and the smooth putty skin wrapped over it.
- Big round googly eyes, expressive cartoon mouths and bobble-head proportions.
- Saturated three-layer paint and its paint themes.
- The stage names Cell, Creature, Tribal, Civilization and Space; DNA points; befriending by sing, dance, charm or pose; the Sporepedia card; the galaxy view.
- Its logo, wordmark, fonts, sounds, music, icons and any asset, texture or screenshot.

## Outside the look

The working names "Spore 2" and "Second Spore" name Spore directly. No visual choice stops a player from taking the game for Spore while the title does. That is the owner's call; duet only raises it.

## A simple check once a look is built

Show six screenshots (focus, crowd and a lineage time-lapse) to two people who have played Spore, without naming the game, and ask what game it is. If anyone says Spore, note which feature made them say it and fix that feature. Like the design-001 recognition pilot, this is a small human check, not proof.
