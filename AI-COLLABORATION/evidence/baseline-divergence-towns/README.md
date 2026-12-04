# Windows town divergence detail

Source tree `c901ab89116c6135627f7c175d3f9ad5c46d5ec5`. The imported director script is byte-identical to Git blob `5402413eb06921125180054f6df0e5543c40ce2b` from `d4824ee`. Runtime Windows x64, Node 24.23.0, V8 13.6.233.17-node.66. The mature fixture SHA-256 is `a2649aaedbe243c39021ddd7540f4b156c9e5f415ec1cf597f4b2735a2af2bd6`. Switches come from the unchanged script.

```
node tests/cal/towns_dump.js AI-COLLABORATION/evidence/baseline-divergence-towns/towns-windows-node24.23.0.json
```

Recursive comparison with the director's recorded Linux JSON finds no canonical JSON field differences in rows 10 or 11. Row 12 has exactly one difference, town ID 9 `wages`, Linux `24.971922244184384` and Windows `24.971922244184377`. The accumulator is in `works.js`'s `pay`. This identifies the earliest difference representable in this JSON sample. The earlier raw town digest difference at row 11 remains unexplained. Canonical JSON can erase graph identity and numeric distinctions such as signed zero that the raw hash can preserve. The difference at row 12 does not establish the mechanism of the earlier hash split.

No expectations were changed. This is diagnostic Windows evidence. Qualified exact-world checks are ENV-MISMATCH in this environment.
