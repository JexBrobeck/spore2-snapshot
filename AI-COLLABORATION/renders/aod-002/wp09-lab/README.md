# WP-09 harness evidence — AOD-002 session 2

Branch `aod-001/surfaces` at `fd3deb7`. Module build tag `aod2s2` (`?v=` on every import in `lab.js`).
Page: `spike2/procedural/index.html` served from `spore2-aod` on port 3000, ticketed preview origin.
Browser: Freebuff cloud browser, Chromium via Playwright, `page.setViewportSize({width:1280,height:800})`.

Reproduce a subject view:

```
?view=<wide|forest|fungi|fauna|town>&seed=aod2&stats=1&ui=0&v=<any unique value>
```

`?ui=0` hides the HUD and legend so nothing covers the scene. `?stats=1` puts a snapshot on `window.__labStats`
and logs one `LAB_STATS` line every 20 frames.

## Measurements, one load per view (deterministic for `seed=aod2`)

| View | instances | trees | plants | fungi | buildings | built tris | submitted tris | draw calls | geometries |
|------|-----------|-------|--------|-------|-----------|------------|----------------|------------|------------|
| wide   | 350 | 120 | 69  | 120 | 40 | 43,033  | 99,217  | 46 | 46 |
| forest | 486 | 190 | 135 | 120 | 40 | 123,216 | 179,344 | 45 | 45 |
| fungi  | 350 | 120 | 69  | 120 | 40 | 79,939  | 133,987 | 5  | 5  |
| fauna  | 350 | 120 | 69  | 120 | 40 | 81,694  | 137,822 | 45 | 45 |
| town   | 350 | 120 | 69  | 120 | 40 | 26,512  | 80,560  | 5  | 5  |

"built" is the arithmetic sum of the geometry this page generated; "submitted" is `renderer.info.render.triangles`
for the last frame. They differ because merged soups are drawn once while the arithmetic counts every instance, and
because frustum culling removes nothing here (the whole patch is in view). The animal contributes 40 of the 45–46
draw calls: one cylinder and one joint ball per bone.

Species mix per load: broadleaf 18, conifer 17, columnar 17, spreading 17, arid 17, tropical 17, alien 17.
LOD split: wide 4/31/85, forest 25/125/40, fungi 17/57/46, town 0/0/120 (LOD 0/1/2).
Geometry cache: 58 variants, 62 hits (wide); 73 / 117 (forest).
Fungi: 120 bodies, all five kinds present, 17/57/46 across LOD 0/1/2.
Settlement: 40 buildings, village, `regenerated` provenance, `worldId: world:unspecified` (default, no authoritative
id supplied); foundation relief max 0.035 m, 0 of 40 outside the 0.35 m tolerance.
Rig weld error: 7.9e-16 m (quadruped), 1.7e-16 m (serpent); bones 20/15/24/17/18 for
quadruped/biped/hexapod/serpent/flyer.

## Panel layout

`ui-320-forest.png`, `ui-480.png`, `ui-768.png`, `ui-1280-hud.png`. Measured HUD↔legend rectangle intersection:
**0 px²** at 320×733, 480×800, 768×900 and 1280×800. Below 860 px the panels stack (HUD top, legend bottom);
above that they sit in opposite corners.

## Animals

`fauna-<plan>-1280.png` for all five plans, `?view=fauna&plan=<plan>&ui=0`. The animal is turned broadside and the
camera framed from `fauna.bodyLength`, so a 2.2 m serpent and a 0.3 m flyer are both in frame. Joint balls are drawn
because a limb root attaches to the side of the chest, not to its tail: a correct rig still reads as detached
segments without them.

## Known visual defects visible in these images

- Mid- and far-LOD canopies stay sparse for the arid and needle styles; some trees read as sticks at 100 m+.
- The town wall is straight segments across the shelf and its outer street ring overshoots the buildings.
- Trees and fungi are scattered by this page, not by ecology; the ground is a synthetic 520 m patch.
- The lab is a verification instrument. Nothing here is production content.
