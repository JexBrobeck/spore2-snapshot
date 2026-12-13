# Decision 2 · Landscape rail · R326

One Windows Chromium run of node tests/serve.js tests/v_design_001_rail.js with W=430 H=932 and default query. [Raw results](decision-2.log) retained. Nine passes and one failure. No page errors. Do not mark rotation accepted.

At 932×430 each normal 352 px side tray left 1,915 of 3,999 sampled points on the map except World at 1,914. All cleared 40%. Each had a 33 by 33 contiguous square of hits at 10 px spacing. Experiment expanded to 600 px. Both sizes had 15 reachable tool centers with at least 44 px targets. This measures hit regions, not a physical pinch.

Experiment remained open across rotation but scrollTop went from 80 to 0. Keeping the same DOM container was insufficient. A follow-up should distinguish the last user scroll from a resize-induced clamp and restore the first visible item on orientation change. No repeat of this control. GPT review and owner Safari checks remain open.

## R347 · Rotation measurement correction

The rail probe now logs the first visible Experiment tool, its signed top offset relative to the tray body and scrollTop before and after rotation. A partly visible row counts. From a nonzero starting scroll, Experiment must stay open and the same tool must remain first within 1 CSS pixel of its starting offset. A missing tool fails. The scrollTop values remain diagnostic because reflow can change them.

The original failure above stands. The later 80 to 57 result at 8d10472 lacks tool and offset evidence. Abacus owns the single new run at 430×932 with Q unset. The sequence and timing are unchanged. No product change or new rotation verdict here.
