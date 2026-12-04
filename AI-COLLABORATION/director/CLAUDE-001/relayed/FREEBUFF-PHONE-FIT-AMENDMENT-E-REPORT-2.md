Continuing Amendment E: the one open failure is PF-A15f. I need to know whether a CDP touch actually delivers DOM touch events here, because that decides whether the guard can survive a mid-touch re-render.

The guard expires mid-hold because something cancels the pointer before the harness lifts. Reproducing A15's exact advice hold to see which event does it.

The app's guard is correct in isolation; the false reading comes from a janky in-page timer racing the 350 ms window. Sampling from inside the page's own `touchend` task removes that race.




360×740 is green (60/60). Committing the harness sampling fix and running the full matrix plus the 600 s session on that commit.

The 430 overlap is real: the advice card and toast are placed from the constant 34/40 px, but the crumb row wraps taller at that width. Measuring the crumb row instead, and hooking the WebKit pointer path in the guard sampler.




These last experiments made WebKit worse, not better, so I am discarding them and leaving the pushed commit clean rather than shipping churn.

**Amendment E is implemented on top of the approved `bf0cd54`, but I am not requesting the delta audit: PF-A15f is still red on 430×932 and WebKit.** Lane A is the only queue I have touched; SIM-FIX-001A stays with Codex, and I have not rebased anything onto `c901ab8`.

State: branch `candidate/phone-fit-001` at `29c340b` (code `4755c61`), working tree clean, pushed. The two DIR-D126 edits in `bf0cd54` (guarded banner `drop()`/`whenFree`, A10 travel tracking) are untouched.

What Amendment E does, and its result at `4755c61`:

- **OW-01** toggle not drawn under an open sheet/card/notice; PF-A14 now measures its own state.
- **OW-02** rail pinned to the top chrome without `--st` and made the topmost band — **0 px drift across 40 samples over 20 s at ×64**.
- **OW-03** collapsed clock row left-anchored so the event line cannot re-centre the controls — identical rects with and without a line at 360.
- **OW-04** Next card starts clear of the open rail.
- **OW-05** tool notice never covers the toggle, dismisses itself, toggle returns.
- Also: `--bannerH` written immediately (no frame under a toast), PF-A5's fixture opens the most-populated lineage instead of a cover-less krill.

Measured at `4755c61` (logs committed beside `preflight.md`):

| Run | Result |
|---|---|
| 360×740 Chromium | 60 passed, 0 failed |
| 430×932 Chromium | 59 passed, 1 failed (PF-A15f) |
| 1400×850 desktop | 12 passed, 0 failed |
| 430×932 WebKit | 54 passed, 2 failed (PF-A13 759 px², PF-A15f), 4 inconclusive |
| 600 s active | 22 passed, 0 failed, 0 page errors |

The blocker, precisely: `window.__fingerBusy` is `fingerDown || now - fingerUpAt < 350`. A15f samples it through a harness timer that, after a CDP round trip at ×16, can land past 350 ms on a busy frame — and on WebKit the harness's synthetic path dispatches only pointer events, so a page-side `touchend` hook never fires. I reproduced the advice hold in isolation and the guard is correct there (busy at +160 ms after a real lift). I tried two fixes and reverted both rather than ship churn: a `physical` touch guard in `input.js` (did not hold under CDP and destabilised A13) and sampling the guard from the page's own lift task (`82c64ea`, kept on `backup/a15f-sampling`; 430 still failed A15h/OW-03 and WebKit dropped to 32 passed with 3 inconclusive).

I need your call on which way to close it, because they are different corrections:

1. **App guard**: make `input.js` keep the guard until a real lift even when the browser cancels the pointer mid-touch (re-render/Why sheet), with a bounded grace so it cannot block timers indefinitely.
2. **Harness contract**: accept that a canceled pointer ends the guard, and restate A15f as "the guard is up at the lift and clears shortly after", sampled from inside the page for both CDP and synthetic WebKit paths.

Either way the delta-audit request should cover only the delta from `bf0cd54` to the resulting commit; I will write that request as soon as the subcheck is settled.