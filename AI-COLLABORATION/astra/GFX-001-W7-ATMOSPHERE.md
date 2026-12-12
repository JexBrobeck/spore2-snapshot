# GFX-001 W7 | One-draw globe limb

Design only against 96621343a88f606a15ce3c67a7aba253ddcc6926. D-B gives M2 the globe,
M3 the surface, with one environmental interpretation (VISUAL-002-M2-M6-PROPOSAL.md
§§6.6, 6.12 criterion 5, 11.2). The tighter W7 brief replaces the two-shell sketch.
No surface implementation, new weather, simulation field or production renderer change.

## Draw contract

Replace the existing BackSide atmospheric sphere (vis3d.js:104-114), never overlay it
with a second effect. Its 64 by 32 segments cost 3968 triangles. Use one indexed quad,
four clip-space vertices and six Uint16 indices, one shader, one transparent additive
draw with depth writes off. Two triangles consume 2/1000 of the conditional effects
reservation and its only call. Leave the other 998 unspent. No texture, intermediate
target, depth copy or additional pass. Keep ground and clouds identical in both captures.
Create once per globe renderer, update numeric uniforms in place, dispose geometry
and material with the renderer and recreate only through the normal reload path
(vis3d.js:339-350, vis3d-loader.js:103-117).

## Recorded inputs

One pure environmentView(P,k) owns the following proposed mapping in linear RGB.
Surface and globe must use identical per-cell values before aggregation. Use pressure
in atm and oxygen in percent (sim.js:25-26), cloud fraction P.cloud[k] (sim.js:958).
Clamp normalized inputs to [0,1]. Missing or invalid pressure or oxygen disables the
rim and reports unavailable. Missing clouds omit cloud tint and report incomplete data.
Never seed noise, read a clock or infer storms. These are appearance choices.

- air = pressure/(1+pressure) for nonnegative pressure. Zero gives no glow.
- oxygen = clamp(o2/100). Interpolate from warm gray (0.56,0.46,0.38) to cool blue
  (0.22,0.48,0.92) by clamp(oxygen/0.30).
- Move that color toward (0.86,0.88,0.92) by 0.25 times the clamped cloud fraction.
  The globe uses the arithmetic mean over valid grid cells, accumulated in fixed order
  on recorded environment refresh. The later surface uses the same function locally.
  Return the valid count and missing flag. Cache by planet identity and source revision,
  invalidate on edits even within a year. If no revision is exposed, recompute on the
  existing environment refresh and document potential staleness. No per-frame grid scan.
- Use the existing snapshot sun direction (vis3d-loader.js:58-66, vis3d-core.js:16-18)
  transformed into view space. A missing vector suppresses the rim. No extra orbital
  clock. Check the same cell and epoch through both callers before averaging.

## Shader outline

The globe is a unit sphere at the origin, camera aimed at its centre with vertical FOV
42 degrees, distance d in [1.35,8] (vis3d.js:85,95,198-202,263-264,307-309).
For a centred perspective camera the tangent cone gives projected radius
R = H/(2 tan(FOV/2) sqrt(d²-1)) in drawing-buffer pixels, H from vis3d.js:232-239.
Use drawing-buffer width and height separately for the quad transform. If the camera
moves off axis during a future flight, use a ray/sphere silhouette or suppress the
effect for the transition. Never substitute a centred mask for an off-axis disc.

Vertex stage expands quad corners to ±(R+width+2) pixels about the projected centre.
Use the tangent-plane depth and ordinary depth testing, with opaque geometry first.
Fragment stage uses high precision and additive ONE, ONE RGB with destination alpha
preserved. Emit premultiplied linear contribution once and apply the renderer's color
conversion once. Restrict the draw to the projected bounding box.

    width = clamp(0.055 * R, 3.0, 28.0)
    p = fragCoord.xy - centrePx
    outside = length(p) - R
    if outside <= 1.0 or outside >= width + 1.0: discard
    u = (outside - 1.0) / width
    fade = smoothstep(0.0, 0.18, u) * (1.0 - smoothstep(0.18, 1.0, u))
    n = vec3(normalize(p) * sqrt(1.0 - 1.0/(d*d)), 1.0/d)
    light = smoothstep(-0.12, 0.30, dot(n, sunView))
    rgb = tint * (0.32 * air * fade * light)

The one-pixel guard protects antialiased silhouettes. The tangent normal is evaluated
at the nearest limb azimuth, with positive view Z toward the camera. The exterior falloff
models the visible rim only. Disc-centre contribution is identically zero. If the disc
fills the viewport the rim can be entirely clipped. No inward brightening to compensate.

## Coastline oracle for later review

1. Pair atmosphere off/on at identical saved world, camera matrix, tilt, rotation, sun,
   cloud phase, buffer, tone mapping and exposure. Freeze presentation and steps. Capture
   lossless frames before UI at desktop 1400x850 and phone 400x850, both high and low,
   d = 1.35, 3.1 and 8. Record actual backing dimensions. Include day, terminator,
   night, thin and thick air, islands, ice and an airless negative control.
2. Decode sRGB to linear and compute Y = .2126R + .7152G + .0722B. Inside radius
   0.92R measure mean absolute deviation from each frame's mean Y over the identical
   pixel mask. Require on/off >= 0.85 per pair (R2:376). A zero baseline is inconclusive.
   Require maximum interior RGB difference <=1 code value per 8-bit channel.
3. Independently project adjacent opposite-sign land/water cells (land iff elev>0,
   vis3d.js:17-25) through the frozen globe transform. Include visible coastlines outside
   0.92R as a separate stratum up to the last fully covered disc pixel. At each resolvable
   boundary sample 1–3 pixels to either side along the projected normal, verifying both
   cell labels by inverse projection. Use the same sample locations on and off. For
   baseline absolute delta Y >=0.02 require preserved sign and >=85% magnitude at every
   edge. List weaker, unresolved, clipped and cloud-covered samples separately. No
   qualifying edge means unavailable for that stratum. Review paired crops side by side.
4. Positive control: in a test-only copy cover one eligible island with a flat patch.
   The local edge test must reject it even if the global metric survives. Negative
   controls: repeated off frames and zero pressure must agree. A lit, positive-pressure,
   fully visible limb must also have nonzero exterior energy above quantization noise
   (at least 16 exterior pixels differ by >=2 codes). This rejects an invisible shader.
5. Record draw deltas, triangles, source values, masks, counts, worst coordinates,
   image hashes and pose per pair. Require one additional call and two triangles when
   enabled and visible, inside the full transition ceiling. Any failed control, unmatched
   pose or unavailable required stratum blocks that claim. No image result is claimed here.
