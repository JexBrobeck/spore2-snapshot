# GFX-001 W2 | What a close frame asks for

Static hypotheses at 96621343a88f606a15ce3c67a7aba253ddcc6926. No timings or attribution.
L = vis3d-loader.js, V = vis3d.js, C = vis3d-core.js, S = vis3d-surface.js,
K = vis3d-surface-core.js, M = vis3d-models.js, F = vis3d-frame-record.js,
T = vendor/three/three.module.min.js:6 (search anchors below).

## H1 | Work independent of visible animals

L:79-85 schedules the next tick, bounds dt to 50 ms and calls V:242-261 with L:53-68.
S:337-348 checks structure, syncs ecology, updates sky, plants, animals and camera, then
V:261 calls S:348. These are candidate allocations and callbacks, including empty worlds.

| Site | Hypothesized transient objects and closures |
|---|---|
| L:58-67 C:16-18,47-57 | layout map callback, array and entry per body, orbit point, sun, snapshot, color map callback and array plus fallback RGB per body |
| render.js:26-30 | fallback RGB or initial RGB, one mix closure and three target/result pairs per loaded body with stats |
| V:247-249 | settlement key string and intermediates |
| S:340-342,289 K:129-146,162-166 | two presence records, two at predicates, six filtered arrays and absent-list fallbacks, three form maps with tuple per species and L fallback, wrapper and structure JSON, ecology quantizer and two cover lambdas, two cover arrays, wrapper and ecology JSON |
| K:15,149-159 S:228 | reliefWindow quantizer and 100 samples, separate reliefKey quantizer, array with n then 4225/2401/1089 metres and joined string every patch frame even if unchanged |
| S:306-317 K:26 | two mix outputs, night literal, fallback sun if missing |
| S:179-198,206-216,321-329 | transforms reuse S:49-52 scratch, camera reuses target, iterator allocation engine-dependent |
| S:219-230,269-271 | alive filter closure and output, begin metadata, counts, Matrix4 with elements, Color and finished counts. Absent patch clears recorder and returns before these allocations |

## H2 | Per-agent CPU work

S:231-245 and F:53-63,82-89 copy inputs before crop. Per recorded agent a species record,
optional L and g copies and color slice. New id adds K:356 state. K:361-375,117-119,102-113
produce world point, grid coordinate and pose per valid live agent. A species cache miss
(S:105,237 K:279-321) builds descriptor, palette, parts, position/rotation/scale arrays and
paired-side literals. No new per-part callback in S:246-261. F:104-118 converts names to
strings and copies 16 local and 16 world numbers into existing Float64 lanes per captured
part (256 bytes of matrix stores), limited by F:29-48. F:145-175 copies only on debug request.

K:287-312 gives three core parts, zero or two eyes, one mutually exclusive limb plan
(up to four legs and four feet), optional tail, up to two reach parts and one compatible
tooth. Example maximum 3+2+8+1+2+1=17 with limbs 2, ends 2, eyes, tail, reach 3 and carn.
Box routes to foot (S:200-204). S:235-264 issues one setMatrixAt and one setColorAt per
recognized in-capacity visible part, zero for cropped/invalid. Each writes 16+3 Float32
values (T setMatrixAt/setColorAt). For A visible maximum-plan animals:

| A | Matrix writes (calls) | Matrix + color payload B | Recorder matrix stores B |
|---:|---:|---:|---:|
| 8 | 136 | 10336 | 34816 |
| 16 | 272 | 20672 | 69632 |
| 128 | 2176 | 165376 | 557056 |

## H3 | Upload requests are batched

S:16,158-171,223-225 K:379-383. D is max(160, peak alive since rebuild), including cropped.
For body, belly, head, eye, leg, tail, fin, wing, beak, trunk, arm, foot, tooth coefficients
are 1,1,1,2,4,1,3,2,1,1,2,4,1. Each capacity is max(8,D*coefficient+8).
Total 24D+104, correcting F:25-29 (GFX-001-F1). At D=160 all three rows reserve 3944.
There is no separate instance upload per animal.

- S:265-268 marks 13 matrices per patch frame, plus each color ever initialized on those
  meshes. T search n.update(a.instanceMatrix and bufferSubData. First use requests bufferData,
  later version changes with no ranges request the entire array. Traversal can update
  zero-count meshes (S:167 disables frustum culling). Hypothesis for all visited at D=160
  is 13 matrix uploads of 252416 B combined plus 0..13 color uploads up to 47328 B combined.
  Color capacity is allocated on first use (T setColorAt). Draw counts alone cannot
  establish those calls (S:365-369 skips empty meshes).
- S:179-197 marks one matrix per flora group, 64N B for N plants and fungi, N writes.
  S:127-155 initializes colors once per rebuild (12N B) and calls updatePlants twice
  on a rebuild frame including S:344. Dirty versions before render can coalesce.
- S:59-91,288-294 terrain changes recompute normals and dirty full RGB, each 12(n²) B
  for n=grid+1 (K:87-89). T computeVertexNormals flags normals. T setY writes CPU data
  without flagging position. GFX-001-F4 P2 hypothesis: changed relief on a retained plane
  can leave GPU positions stale. Check a changed height against uploaded position bytes.
- S:274-303, M:51-99. First render of new geometry can upload complete indices and
  attributes for planes and units, and position/normal/RGB for merges. Reused units
  need no new geometry upload unless their renderer resources are lost.
- V:35-73,117-129,207-216,247-249 can rebuild full globe maps and point positions
  during close. Upload is deferred until those resources are used, outside S:348.

## H4 | Intermittent allocation spikes

V:17-73,117-129 create DOM canvases/contexts, ImageData, color scratch and fallback arrays,
textures, settlement Float32 positions, forEach callback, C:63 points and Three objects.
S:259,18-52 and F:29-63 create surface state, methods, scratch and recorder on lazy entry.
S:274-294 K:26-58,86-99 allocate palette, fog/colors, two relief arrays, window, repeat keys
and their closures. S:59-102 adds planes, color attribute, scratch color, per-vertex grid
objects and conditional color arrays. S:104-155 K:136-142,177-211 add presence filters,
reduce and scatter callbacks, placement lists/records, maps, grouping lists and entries,
form strings/JSON, tint Colors and mesh records. K:215-276 M:11-78 add shape lookup,
parts and palette arrays, unit misses, clones, nonindexed temporaries, Float32 channels,
attributes and merged bounds. S:158-171 M:87-99 add mesh dictionaries, units and instance
arrays on growth. Driver staging, optimized-away closures, internal renderer temporaries
and actual transfers remain unavailable. No timing inference from source.

Relay duet-R14 (DIR-D363/GPT-R31 context) reports Close-16/128 p95 of 16.7/33.4 ms Linux
SwiftShader and 33.5/233.7 ms Windows UHD 630. The latter difference divided by 112
is 1.7875 ms per animal, a two-point fit. Neither that slope nor the fixed capacity
isolates simulation, CPU fill, upload, submission, GPU or presentation.
