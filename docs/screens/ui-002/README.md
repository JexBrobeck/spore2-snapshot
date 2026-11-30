# UI-002 — screenshots

Rendering evidence for the Lineages fate block, taken at commit `f2311ae` in the cloud browser against the page served
from this working tree.

| File | Viewport | What it shows |
| --- | --- | --- |
| `fate-phone-400x850.png` | 400 × 850 | the Lineages panel with a line marked whose record is not kept: the sentence wraps inside the panel, no horizontal overflow |
| `fate-desktop-1400x850.png` | 1400 × 850 | the same panel at desktop width, same wording, same wrapping |

Both were taken with a marked line of an intentionally very long name, to show that the longest sentence in the set wraps
rather than widening the panel.

Measured at the same time: the fate block was 329 px wide inside a 329 px column, 57 px tall, with the document width equal
to the viewport at both sizes (400 = 400, 1400 = 1400). No page errors were raised. Marking updated the panel and the real
**Stop following** button restored the legend.

What these images do **not** show, and must not be read as showing:

- the death, eviction or tombstone-overflow transitions (`held`, `lost`, `unknown`) rendered live — those were not observed;
- the formal page gate (browser tests at both viewports, timing) — that remains **not run**;
- the 21 model suites that remain not run.

A picture of one state is not a page gate.
