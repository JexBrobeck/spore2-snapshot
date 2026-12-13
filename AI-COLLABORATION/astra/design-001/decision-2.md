# Decision 2 · Landscape rail · R326

One Windows Chromium run of node tests/serve.js tests/v_design_001_rail.js with W=430 H=932 and default query. [Raw results](decision-2.log) retained. Nine passes and one failure. No page errors. Do not mark rotation accepted.

At 932×430 each normal 352 px side tray left 1,915 of 3,999 sampled points on the map except World at 1,914. All cleared 40%. Each had a 33 by 33 contiguous square of hits at 10 px spacing. Experiment expanded to 600 px. Both sizes had 15 reachable tool centers with at least 44 px targets. This measures hit regions, not a physical pinch.

Experiment remained open across rotation but scrollTop went from 80 to 0. Keeping the same DOM container was insufficient. A follow-up should distinguish the last user scroll from a resize-induced clamp and restore the first visible item on orientation change. No repeat of this control. GPT review and owner Safari checks remain open.
