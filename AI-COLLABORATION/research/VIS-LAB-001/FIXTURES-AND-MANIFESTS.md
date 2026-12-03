# Deterministic fixtures and comparison manifests

**Status:** schema and content proposal only. No JSON file is committed by this package; the values below are the
measured inputs a future `fixtures.json` must contain.

Assignment item 7.

---

## 1. Three manifests, three jobs

| Manifest | Answers | Changes when |
|---|---|---|
| `fixtures.json` | what exactly is being compared, with what declared traits and expected anatomy | a fixture or its shape opts change |
| `comparison.json` | which rows exist: fixture × representation × view × phase × light × quality | the matrix changes |
| `run.json` | what actually happened: build SHA, engine, timings, verdicts, cancellations, ledger | every run |

They are separate because a run must be reproducible from the first two alone, and a run's measurements must never
feed back into the definition of the experiment.

---

## 2. `fixtures.json`

### 2.1 Entry schema

```json
{
  "version": 1,
  "reference": {
    "r5Commit": "18b5653d98a795f42f05fce1af07d10721cec16f",
    "player002Commit": "0ce9be2919a489df642f4fc0f399020f5d733f41",
    "modules": ["fauna-record.js", "fauna.js", "rig.js", "animation.js", "fauna-body.js", "fauna-habitat.js"]
  },
  "fixtures": [
    {
      "id": "quadruped",
      "plan": "quadruped",
      "contact": "land",
      "seed": "fixture:quadruped",
      "provenance": "derived-fixture",
      "massKg": 90,
      "traits": { "limbs": 2, "size": 1, "eyes": 1, "ends": 1, "reach": 0, "tail": 1, "skin": 0 },
      "anatomyOpts": { "mass": 90, "tailSegs": 2, "neck": 1, "bodyMul": 1.05, "girthMul": 0.9, "stanceMul": 1.0,
                       "headMul": 1.05 },
      "shapeKey": "quadruped|e1|d1|r0|t1",
      "expected": {
        "joints": 19, "bodyCapsules": 12, "membranes": 0,
        "chargedTriangles": 1488, "emittedTriangles": 1116,
        "axisStations": 7,
        "bodyLength": 1.322145, "hipHeight": 0.732617
      },
      "descriptorHash": "<computed, see §2.2>",
      "notes": "record-derivable plan; readable in R5; the control baseline"
    }
  ]
}
```

`expected` is an **assertion**, not a display value. A build whose counts differ from `expected` has changed the
fixture and must fail the run rather than silently comparing a different animal. The counts below were measured
from the pinned modules.

### 2.2 Measured table to commit

| id | plan | contact | joints | capsules | membranes | charged | emitted | stations | bodyLength | hipHeight |
|---|---|---|---|---|---|---|---|---|---|---|
| quadruped | quadruped | land | 19 | 12 | 0 | 1488 | 1116 | 7 | 1.322145 | 0.732617 |
| biped | biped | land | 15 | 9 | 0 | 1152 | 864 | 5 | 1.742961 | 2.225555 |
| hexapod | hexapod | land | 25 | 14 | 0 | 1872 | 1404 | 7 | 0.436535 | 0.276208 |
| fish | serpent | water | 13 | 4 | 4 | 824 | 620 | 13 | 4.306354 | 0.195743 |
| worm | serpent | water | 13 | 1 | 0 | 672 | 504 | 13 | (see note) | (see note) |
| flyer | flyer | air | 19 | 10 | 4 | 1400 | 1052 | 7 | 0.558682 | 0.253946 |

Notes: `emitted` counts 36 triangles per shared sphere and 2 per membrane; `charged` uses R5's 48. The worm's
`bodyLength`/`hipHeight` were not captured in this session's probe output and must be read from `anatomy()` before
the manifest is committed — do not copy a placeholder. The biped's 2.23 m hip height is not an error: the fixture
declares size 2 (900 kg), and length scales as `mass^(1/3)`.

### 2.3 Descriptor hash

```
canonical = sorted keys, numbers toFixed(6), provenance retained, hash field removed
hash      = hash32(JSON.stringify(canonical))       // fauna-record.hash32, reused
```

The hash is written into the fixture entry, the comparison rows and every capture sidecar. A mismatch between a
sidecar and the manifest voids that capture.

### 2.4 Contact requirements per fixture

| Fixture | Contact | Habitat requirement | Capture requirement |
|---|---|---|---|
| quadruped | land | `validateSweep` valid with `landMargin ≥ 0.4` | flat-ish ground under the whole footprint |
| biped | land | same | same |
| hexapod | land | same | same |
| fish | water | `minDepth ≥ 0.35` (R5 aquatic fixtures request 0.35) | water plane at the declared level, body at depth 0 (surface swimmer) |
| worm | water | same | same |
| flyer | air | `flightY` supplied, clearance ≥ 0.5 m | declared clearance, no ground contact |

If a fixture cannot satisfy its own habitat requirement in the lab scene, the row is `refuse: habitat` — the lab
does not relax the rule to get a picture.

---

## 3. `comparison.json`

### 3.1 Row identity

A row is the tuple `(fixture, representation, view, phase, light, quality)`. Everything else is derived.

```json
{
  "version": 1,
  "quality": [
    { "id": "base", "ringCount": 3, "radialSegments": 8, "limbSegments": 2, "capSegments": 1 },
    { "id": "fine", "ringCount": 5, "radialSegments": 12, "limbSegments": 3, "capSegments": 2 }
  ],
  "views": [
    { "id": "three-quarter", "yawDeg": 35, "pitchDeg": 12, "framing": "subject-height", "distanceMul": 2.4 },
    { "id": "front", "yawDeg": 0, "pitchDeg": 8, "framing": "subject-height", "distanceMul": 2.2 },
    { "id": "side", "yawDeg": 90, "pitchDeg": 6, "framing": "subject-height", "distanceMul": 2.4 },
    { "id": "silhouette", "yawDeg": 35, "pitchDeg": 12, "framing": "subject-height", "distanceMul": 2.4,
      "material": "flat-black", "background": "flat-white" },
    { "id": "mid", "yawDeg": 35, "pitchDeg": 12, "framing": "subject-height", "distanceMul": 6.0 },
    { "id": "far", "yawDeg": 35, "pitchDeg": 12, "framing": "subject-height", "distanceMul": 14.0 },
    { "id": "low", "yawDeg": 35, "pitchDeg": 2, "framing": "subject-height", "distanceMul": 2.6 },
    { "id": "habitat", "yawDeg": 35, "pitchDeg": 10, "framing": "subject-height", "distanceMul": 3.2,
      "backdrop": "habitat" }
  ],
  "phases": [0, 0.25, 0.5, 0.75],
  "rest": true,
  "lights": ["neutral", "species"],
  "matrix": {
    "stage3": { "fixtures": ["quadruped", "biped", "fish", "flyer"],
                "representations": ["capsule", "loft", "hybrid"],
                "views": ["three-quarter", "front", "side", "silhouette", "mid", "far", "low", "habitat"],
                "phases": [0, 0.25, 0.5, 0.75], "lights": ["neutral"],
                "quality": ["base"], "rows": 4 * 3 * 8 * 4 * 1 * 1 },
    "shortlist": { "fixtures": "all-six", "representations": ["capsule", "loft", "hybrid"],
                   "views": ["three-quarter", "side", "silhouette"], "phases": [0], "lights": ["neutral", "species"],
                   "quality": ["base", "fine"], "rows": 6 * 3 * 3 * 1 * 2 * 2 }
  }
}
```

`rows` is written out so a manifest cannot quietly grow: 384 rows in Stage 3, 216 in the shortlist sweep. A run that
produces fewer must account for every missing row in `run.json`.

### 3.2 Framing rule

`distanceMul` multiplies the fixture's **declared height** (`2 × hipHeight` for land plans, `bodyLength` for axial
plans, wing span for the flyer), not a constant. This is how a 4.3 m fish and a 0.56 m flyer fill the same fraction
of frame without normalising away their real size. A scale bar and the fixture's declared length are drawn in every
frame; the bar is labelled with metres, never with "relative".

### 3.3 Rendering constants (frozen)

| Constant | Value | Why |
|---|---|---|
| Focal length | 50 mm equivalent, no zoom | one perspective for all |
| Key light | fixed azimuth/elevation, colour temperature 5600 K | no per-representation lighting |
| Fill | cool sky fill, fixed intensity | readability without drama |
| Exposure | fixed, no auto-exposure, no tone-map variation | a darker representation must not be "corrected" |
| Background | neutral mid-grey (studio) or one declared habitat | identical across representations |
| Shadow | one contact shadow on the ground plane, not a full shadow map | readability; R5 has no shadow map |
| Anti-aliasing | fixed sample count; DPR recorded | avoids hiding seams with MSAA |
| Post | none: no bloom, vignette, DOF, motion blur, grain | a comparison instrument, not a beauty pass |

`scene-spec.json` holds these; the manifest references it by hash. A capture whose effective scene hash differs is
void.

---

## 4. `run.json`

```json
{
  "version": 1,
  "buildSha": "<lab commit>",
  "reference": { "r5Commit": "18b5653d…", "fixturesHash": "<sha256 of fixtures.json>",
                 "comparisonHash": "<sha256 of comparison.json>", "sceneHash": "<sha256 of scene-spec.json>" },
  "engine": { "browser": "...", "version": "...", "renderer": "WebGL2 / ...", "dpr": 1, "viewport": [1280, 720] },
  "startedAt": "2026-12-??T??:??:??Z",
  "rows": [
    {
      "id": "quadruped|capsule|three-quarter|0.25|neutral|base",
      "status": "captured",
      "technical": { "verdict": "valid", "checks": { "weld": 7.3e-16, "axis": 2.1e-8, "socket": 0,
                     "appendages": "ok", "determinism": "ok", "loopSeam": "ok", "contactDelta": 0.014,
                     "silhouetteRatio": 1.0 } },
      "stats": { "emittedTriangles": 1116, "drawCalls": 2, "objects": 2, "geometryBytes": 0,
                 "buildMs": null, "applyMs": null, "cache": "shared-geometry" },
      "capture": { "file": "quadruped__capsule__three-quarter__p025__neutral__base.png",
                   "sidecar": "quadruped__capsule__three-quarter__p025__neutral__base.json",
                   "sha256": "..." }
    }
  ],
  "refused": [],
  "cancelled": [],
  "ledger": { "geometries": { "created": 24, "disposed": 24 }, "leaks": [] },
  "consoleErrors": [],
  "limitations": ["single machine", "cloud browser", "no native measurement"]
}
```

Rules:

- Every requested row appears exactly once as `captured`, `refused`, `cancelled` or `failed`.
- A capture row without a file on disk is `failed`, never `captured`.
- `buildMs` is `null` for a representation that reuses a cached build; the cache hit is recorded instead. A null is
  not a zero.
- `limitations` is mandatory and human-written. The manifest must not be able to imply native performance from a
  browser run.

---

## 5. File naming and checksums

```
fixture__representation__view__p<phase3>__<light>__<quality>.png
fixture__representation__view__p<phase3>__<light>__<quality>.json
contact-sheet-stage3.png
SHA256SUMS
```

`SHA256SUMS` follows R5's evidence convention (`sha256sum` lines, verifiable with `sha256sum -c`). Any image whose
hash does not match is excluded from the report and named in `run.json`.

---

## 6. Determinism rules for the whole experiment

1. No `Math.random()`, no `Date.now()`, no `performance.now()` inside geometry, pose or manifest code. Timing is
   measured by the runner, outside the geometry.
2. Phase is an explicit list, not a wall clock. Animation loops only for the "motion" capture, and then with a fixed
   accumulator, never with `deltaTime` from the browser.
3. Iteration order is fixed: fixture order as listed, representation order `capsule, loft, hybrid`, view order as
   listed. Object key order is sorted before hashing.
4. Colour conversion happens once, with the same function for all representations (R5 learned this: skipping
   sRGB→linear made every surface chalky).
5. The camera is placed from `scene-spec.json` values, not from a fit to the subject's bounding box after the mesh
   is built — a bounding-box fit would let a wider mesh get a different camera.

Rule 5 is the subtle one. A "frame the subject" helper is convenient and biased: representation B may be slightly
larger and would be zoomed out, changing the apparent detail. Frame from the *descriptor*, not the geometry.

---

## 7. What the manifests must make impossible

| Failure | Prevented by |
|---|---|
| Comparing different animals | `expected` counts + descriptor hash assertion |
| Comparing under different cameras | scene hash + `distanceMul` from declared size |
| Comparing at different poses | phase list + pose hash in the sidecar |
| A silent missing row | `refused`/`cancelled`/`failed` accounting |
| Claiming a capture that was not saved | file existence + sha256 check |
| Implying native performance | mandatory `limitations`, engine block |
| Re-running and getting a different mesh | determinism signature per row |

---

## 8. Open questions

1. Should `expected` counts be a hard failure or a warning? A hard failure is safer but blocks a run when R5 changes
   intentionally. This package proposes hard failure with an explicit `--accept-new-baseline` flag that rewrites
   the manifest and records the old hashes.
2. Should the shortlist sweep use two quality tiers, doubling rows, or one tier at the higher setting? The second is
   cheaper but loses the cost-quality curve, which is one of the lab's better outputs.
3. Is 384 rows too many for one run? At roughly 0.3 s per capture it is ~2 minutes of capture plus build time, which
   is acceptable; the risk is operator fatigue, not time.
4. Should habitat captures use a real landscape fixture from R5, or a synthetic ground/water plane? A real landscape
   adds a variable (streaming, flora occlusion) that this lab is not measuring.
