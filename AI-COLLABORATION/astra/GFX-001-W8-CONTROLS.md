# GFX-001 W8 | Controls for independent review before release

Both proposed branches start separately at 96621343a88f606a15ce3c67a7aba253ddcc6926.
No implementation, run, admission or merge in this submission. Require pin, candidate
and a planted reversal per branch. Save the exact fixture, code, evidence and browser
identity. Stop on context loss or missing observability and label the affected control
INCONCLUSIVE. No changes to frozen UX files.

## astra/gfx-001-w8-f3 | Settlement ownership

At vis3d.js:117-129,248-249,339-345 instrument creation and disposal by object identity
in an isolated page. Count actual dispose events and calls for Points geometry and
material, including the last live pair at renderer teardown. Record parent removal and
scene membership. Spy also on shared surfaceMat, sphereGeo and retained cloud material.
Use a fixed world and sequence with counts 0, 2, 2 unchanged, 3, 3 after year change,
0, 1, then teardown. Repeat the cycle on three fresh renderers. Expect four owned
pairs per cycle, no replacement on identical key, precisely one release per retired
object, no removed object drawn again, and no shared resource disposed during rebuild.
At normal renderer teardown require each previously owned shared resource's established
release count. Invoke the new pair-release helper twice on an empty slot to test idempotence.
Reject a missing material release, duplicate release and premature shared release in
separate mutants. Retain baseline failure. Renderer.info counts alone cannot prove disposal.

## astra/gfx-001-w8-f4 | Retained plane

At vis3d-surface.js:67-92,288-295 freeze camera after entry, lights, atmosphere, time,
water and all other content. Use a dry plane with a visible sloped ridge at K-1,
a fixed biome and no plants or animals. Capture the terrain geometry, position attribute,
typed array, GL buffer and VAO position binding by identity on the first indexed draw.
Use a diagnostic solid-color silhouette and an oblique camera in a second pass with the
same geometry so a change to color or normals alone cannot satisfy the image oracle.

Run A unchanged, B raise the visible neighbour by 3000 metres with grid and biome
unchanged, C identical to B, D restore A. Verify a changed relief key only on B and D.
Retain plane, attribute and GL buffer identities. Compare CPU positions to independently
sampled heightAtWorld, record version and intercept bufferData/bufferSubData ranges for
that exact position buffer before the draw. Read back its WebGL2 bytes after drawing
outside any timed section. Require full current positions byte-for-byte, actual transfer
covering every altered vertex on B and D, none on unchanged repeats. Require a predeclared
visible projected ridge displacement of at least two pixels with at least ten changed
silhouette pixels on B, zero on C and exact restoration on D. Record screenshots,
pixel masks, maximum projected displacement and raw upload trace. Reject removal of
the position dirty flag, a color-only update and replacement geometry. Baseline CPU
height change without GPU submission must be shown before crediting the fix.
