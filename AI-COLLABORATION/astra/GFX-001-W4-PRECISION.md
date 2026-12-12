# GFX-001 W4 | Q5 independent arithmetic

Agree with Option A for now. Keep coordinated spaces to avoid changing the scale of
terrain, camera, fog, gait and their tests by a factor of 99.596. Current positional
precision permits either design. The near/far ratio by itself does not prove superior
local depth resolution. Revisit B if the cost of keeping seams continuous exceeds the
cost of rescaling. Dynamic clipping remains open.

Base 96621343a88f606a15ce3c67a7aba253ddcc6926. From the root of this candidate run
node AI-COLLABORATION/astra/tools/precision.js. It reads the three constructors
(vis3d.js:85,133 and vis3d-surface.js:21) and checks four ratios and five boundary pairs.
Inputs follow VISUAL-002-M2-PRECISION-STUDY.md:31-44,61-82,100-118 and
VISUAL-002-M2-M6-R3-DISPOSITION.md:49-106 under AI-COLLABORATION/reference.

## Projection

At height 850, vertical FOV 52 degrees and distance 7, one pixel spans 0.008033243
tile units. The study's equatorial example gives k = 44*128/(9*2π) = 99.595627 tile
units per radius. For positive Float32 coordinates subtract the rounded value from
its immediate successor by incrementing the shared Uint32 bit pattern. Multiply half
the spacing by k for globe units and divide by pixel width in tile units. Multiply
by sqrt(3) for the simultaneous three-axis norm bound. This is a conservative envelope,
not a measured jitter distribution. Matrix composition and viewport changes are outside it.

| Magnitude | Half spacing | Axis pixels |
|---|---:|---:|
| A 30 tile | 9.53674e-7 | 0.000119 |
| B 1.44 | 5.96046e-8 | 0.000739 |
| B 3.2 | 1.19209e-7 | 0.001478 |
| B 14.4 | 4.76837e-7 | 0.005912 |
| B 86 | 3.81470e-6 | 0.047294 |
| B 1038 | 6.10352e-5 | 0.756710 |

GFX-001-F5 P3. Study §3 understates half spacing at 86 and 1038 by a factor of two.
The first pixel estimate at 86 survives, the one at 1038 does not. With the disposition's
implied 1.44r envelope, scan positive integer radii until the bound reaches the target.
The jump at coordinate 1024 gives ceil(1024/1.44)=712. The norm crosses at 512.
This envelope extrapolates the study's r=10 row, it is not an orbital law.

| Distance | Pixel target | Axis first r | Norm first r |
|---:|---:|---:|---:|
| 7 | 0.5 | 712 | 356 |
| 7 | 1 | 1423 | 712 |
| 10 | 0.5 | 712 | 712 |
| 20 | 0.5 | 1423 | 1423 |
| 30 | 0.5 | 2845 | 1423 |

The disposition's approximate boundaries agree to within one integer radius.
Its line 73 confuses the 60 system zoom limit (vis3d.js:307) with far 400 (line 133).

## Depth

Using the study approximation z²/(near*2^24), fixed conventional 24-bit depth:

| Space | far/near | z samples | Approximate spacing in that space |
|---|---:|---|---|
| Globe | 1200 | 1.35, 3.1, 8 | 2.17e-6, 1.15e-5, 7.63e-5 |
| Surface | 2250 | 7, 30, 180 | 3.65e-5, 6.71e-4, 2.41e-2 |
| System | 4000 | 4.5, 15, 60 | 1.21e-5, 1.34e-4, 2.15e-3 |
| B fixed | 40000 | .07, 2, 60 | 2.92e-8, 2.38e-5, 2.15e-2 |

GFX-001-F6 P2. Study §4's 18x B water margin is not reproduced. Compare the same
depth and offset in both units. A gives .032/dz(30,.08)=47.72. B gives
(.032/k)/dz(30/k,.01)=594.11. The ratio of far/near ratios is 17.78, a different
quantity. B's near plane here is about .996 tile units, so its clipping risk also
differs. A vertical offset is not a guaranteed view-axis separation. No conclusion
about observed z-fighting, hardware depth format, performance or admission follows.
