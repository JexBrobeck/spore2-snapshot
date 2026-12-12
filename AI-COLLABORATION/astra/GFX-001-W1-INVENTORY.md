# GFX-001 W1 | 3D inventory

Base 96621343a88f606a15ce3c67a7aba253ddcc6926. All locations below are at that commit.
V = vis3d.js, L = vis3d-loader.js, C = vis3d-core.js, S = vis3d-surface.js,
K = vis3d-surface-core.js, M = vis3d-models.js, F = vis3d-frame-record.js,
T = vendor/three/three.module.min.js:6 (minified, search by symbols below).
R2, R3 and Q mean AI-COLLABORATION/reference/VISUAL-002-M2-M6-PROPOSAL.md,
VISUAL-002-M2-M6-R3-AMENDMENT.md and VISUAL-002-M2-M6-R3-DISPOSITION.md in that folder.

## Ownership and handle census

Count application resources requested, including attributes even when a shader omits one.
Bytes sum typed arrays once per distinct geometry and instance attribute. Texture bytes use
RGBA8 with the full default mip chain, sum 4wh down to 1x1 (T Texture.generateMipmaps,
CanvasTexture, SphereGeometry, PlaneGeometry, TorusGeometry, InstancedMesh). GPU residency,
programs, driver buffers, transient Three internals, actual samples and exact JS heap bytes
are unavailable from these requests. Counts below are simultaneous logical handles after
visiting each mode and entering close, excluding discarded objects (V:219-283, S:274-286).

- L:32,43-50,115-128 and V:76-81,232-239. One temporary capability canvas, one WebGLRenderer
  on the view canvas, pixel ratio 1, AA except low. Low at deviceMemory <=2, else mid at DPR
  >=2.5, else high. Default framebuffer only, zero explicit offscreen targets in the three
  render calls (V:258-282, S:348). For width w and height h from C:93-98, RGBA8 equivalent
  4wh, nominal 3,600,000 B at 900k pixels before rounding/minima. Depth and MSAA bytes unavailable.
- V:84-114. Globe Scene, PerspectiveCamera(42,1,.05,60), tilt and spin groups, directional
  and ambient lights. One sphere each for Standard ground, Basic clouds and additive BackSide
  ShaderMaterial atmosphere. V:117-129 adds one Points, BufferGeometry, PointsMaterial and
  one position buffer of 12s B for s>0 settlements. V:35-73,207-216,247 create one surface
  CanvasTexture plus one cloud CanvasTexture if P.cloud exists, even outside globe mode.
- V:132-144,152-192. System Scene, PerspectiveCamera(45,1,.1,400), point and ambient lights.
  Two Basic spheres (star and glow), Basic selection torus. For B bodies, U moons and H claimed
  bodies, dynamic group adds 2B+U+H geometries and as many materials. Per body one 181-point
  BufferGeometry LineBasic orbit and one Standard sphere, each moon one Standard sphere,
  each claim one Basic torus. Include the selection torus even when hidden.
- S:18-34,54-65,94-102. Surface Scene, PerspectiveCamera(52,1,.08,180), content and animal
  groups, directional and hemisphere lights, background Color and FogExp2. Five Standard
  materials for terrain, plants, fungus, water and animals. Two planes, no surface texture.
- S:104-171,203-204,246-268. One InstancedMesh per populated plant or fungus species group
  (G groups, N instances) and 13 animal InstancedMeshes. M:11-38,84-99 share body/head,
  belly and eye spheres, leg/tail/trunk/arm cylinders, wing/fin/beak/tooth cones and foot
  box by shape and detail key. Descriptor box maps to foot. Each category has its own unit.
  M:17-35,51-81 also supply disc/cyl cylinders, blade and needle/blade/drip cones, cap
  partial sphere, box, berry/broad octahedra, succulent sphere and sphere/default icosahedron.
  Clones become nonindexed position/normal/color merges, one per cached form, 3 buffers and
  108t B for t triangles per form. Cached forms can outlive current groups (S:106-116,288-303).
  Exact cache cardinality and transient clone bytes require a world and history.

### Per-tier requests

Each cell is bytes unless labelled. Geometry counts below use pinned Three constructors,
summing attributes and index byteLength. An indexed sphere with u,v segments uses
32(u+1)(v+1)+12u(v-1) B here, a torus uses 32(u+1)(v+1)+12uv. Terrain adds RGB floats.
Instance matrix and optional RGB are 64 and 12 B per capacity slot (T setColorAt).

| Resource and source | Handles | High | Mid | Low |
|---|---:|---:|---:|---:|
| Ground sphere V:95-97 | 4 buffers | 365088 | 365088 | 92448 |
| Clouds + rim V:100-113 | 8 buffers | 298688 | 298688 | 298688 |
| Ground map V:35-52,247 | 1 texture | 11184812 | 2796204 | 699052 |
| Cloud map if present V:56-73 | 1 texture | 2796204 | 2796204 | 2796204 |
| Star, glow, selection V:134-142 | 12 buffers | 66144 | 66144 | 66144 |
| Orbit + body V:168-174 | 5 per body | 20092B | 20092B | 20092B |
| Moons + claims V:178-185 | 4 per object | 4752U+11808H | same | same |
| Terrain S:59-71 K:379-383 | 5 buffers | 235052 | 133292 | 60204 |
| Water S:94-97 | 4 buffers | 140 | 140 | 140 |
| Merged flora M:62-77 S:106-110 | 3 per cached form | 108 sum(t) | same formula | same formula |
| Flora matrices + colors S:121-155 K:181-211,379-383 | 2G | 76N <=24320 | <=15580 | <=8740 |
| Animal units M:84-99 | 65 buffers | 16888 | 16888 | 16888 |
| Animal matrices S:16,158-171 K:379-383 | 13 at initial need 160 | 252416 | 252416 | 252416 |
| Animal colors S:254,267 | 0..13 lazy | <=47328 | <=47328 | <=47328 |
| Recorder CPU F:18-48 S:48 | 12 typed arrays plus 3 JS arrays | 1652225 | 1652225 | 1652225 |

Flora upper counts are round(plants*(.55+.45*leaf))+fungi = 320/205/115 before rejection
(K:183-209,380-382). Recorder typed bytes = 192*29+6144*268+13*5 (F:36-48).
GFX-001-F1 P3. F:25-29 says 4104. S:16,159-171 actually reserve 24*need+104 =
3944 slots at 160, growing to peak live demand until drop. Each of 13 gets eight spare.
F:29 still covers this. Submitted parts may be fewer (K:287-312, S:235-263).

## Pool comparison

| Tier | K:389-398 class sums tris/calls | Ceiling | Slack | Actual fixed surface tris/calls S:59-62,94-99 |
|---|---:|---:|---:|---:|
| high | 132000/26 | 135000/48 | 3000/22 | 8194/2 |
| mid | 108300/25 | 110000/40 | 1700/15 | 4610/2 |
| low | 87600/23 | 88000/40 | 400/17 | 2050/2 |

R2:202-230 and R3:330-357 retain high and low. Q:117-124 makes floors conditional.
GFX-001-F2 P3. Mid accommodates its categories but the rationale for 110000/40 is
unavailable in K:386-393 or R2:202-217. The K:386 comment says five plant calls where
K:390 budgets six. S:358-370 estimates geometry, with actual submissions dependent on
G, species triangles and active parts (S:121-155,246-268). No measured pass follows.
Globe spheres total 29120/29120/16960 triangles in three draws plus optional points
(V:95-128). The existing 3968-triangle rim alone exceeds the future 1000 effects reservation
(R2:215, V:113). System fixed meshes total 2688 triangles plus 720B+168U+480H and
180B line segments, up to 3+2B+U+H calls before culling (V:134-185). Modes draw separately
(V:258-282). The ceilings do not bound resident bytes.

## Frame allocation sites

- L:53-68,79-85, C:16-18,47-57, render.js:26-30. Layout map callback, array and entries,
  orbit point, sun vector, snapshot, body map callback/array, fallback RGB or color arrays
  and mix closure. V:247-249 builds a lights key. On refresh V:17-73,117-129,207-216
  allocate canvases, image data, RGB scratch/fallbacks, textures, points, callback, per-cell
  sphere points (C:60-63) and light resources above.
- System V:152-192,266-280, C:39-57. JSON key, nested arrays, map callback and moon
  lists, body/moon callbacks, points and fallback arrays. Rebuild adds traversal callback,
  group, layouts, mesh arrays, orbit vectors, color strings/objects and meshes above.
- Surface S:337-348, K:129-166. Structure and ecology each filter species into arrays and
  a record with a predicate. Form tuples, fallback objects, map outputs, nested keys,
  quantizers, cover callbacks, relief samples and serialized strings. S:306-317 K:26
  allocates two mixes, night RGB and optional sun. S:179-198,206-216,321-329 reuse math
  scratch. S:223-271 creates filter predicate/list, metadata, relief key, counts, group
  matrix, Color and finished record. F:53-63,82-89 copies species, L/g and color per
  recorded agent. K:102-119,356-375 returns coordinates and pose, new state on miss.
- Structural/ecology/growth only S:54-155,158-171,274-304 K:26-58,85-104,177-276,279-321.
  Profile palettes, terrain arrays/window, per-vertex lookup/mixes, placement records,
  reduce/scatter callbacks, maps/lists/entries, tint colors, form keys and descriptor
  parts, transforms and arrays, model clones/merges (M:51-78), instance sets and lazy colors.
  Debug copies/reducers (S:358-381 F:145-175), picking (V:313-329), bench (L:262-272)
  are caller-driven. Iterator and optimizer allocations unavailable.

## Release and failure paths

V:146-159,207-215,223,338-345 remove dynamic system geometries/materials except shared
surfaceMat, replace textures, dispose surface on switch/exit and provide top-level disposal.
GFX-001-F3 P2. V:118,127 drops settlement geometry without disposing its PointsMaterial.
V:339-345 omits remaining points, cloud/rim geometries and fixed system meshes/materials.
L:98-112,138-144 retains the module on disable/fallback. Resource retention size unavailable.
S:113-116,158-176,277-303,336,382-386 releases instance meshes on replacement, planes and
merged cache on clear, recorder references (F:134-140) and all five materials on dispose.
M:70,101-104 releases part temporaries and offers disposeCache for shared units, absent
from S:11 imports. State/spec maps follow S:44-46,226,303.
T webglcontextlost/At and webglcontextrestored/Rt suspend/reinitialize Three. V:243,313-318,
349-350 prevents default, latches dead and forwards optional callbacks. L:103-124 provides
only onLost, stops RAF, drops surface, marks failure, restores flat map, requires reload.
L:85,97,129-133 also fallback on frame, switch and startup errors. No recovery run claimed.
