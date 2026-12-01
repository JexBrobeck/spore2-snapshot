/* vis3d-nav.js — VISUAL-006 M5 R3: the two decisions behind planet navigation, kept out of the UI so they can be tested.
 *
 * QA-007's defect was not a slow gesture recogniser. The first tap of a cold double tap selected a planet, building
 * the card called ensurePlanet(), and that call generated the whole world — about 1,461 ms — inside the two-tap
 * window. The second tap was then measured against a clock that had already moved on, so the gesture was read as two
 * separate selections and the planet was never entered.
 *
 * Two things fix that, and neither of them is a longer timeout:
 *
 *   1. A tap is timed by the *event*, not by when the handler that follows it finished. `isDoubleTap` takes event
 *      timestamps, so work done in between cannot stretch a 180 ms double tap into 1,641 ms.
 *   2. Entering a world goes through a gate. A second press for the same world while it is being built is ignored,
 *      and a request that the player has since superseded cannot land: `accepts` is false for any token but the
 *      newest, so a slow cold build can never replace the planet the player chose afterwards.
 *
 * Engine-agnostic and DOM-free: the page loads this as a classic script (window.Nav3D), the tests require it.
 */
(function (root) {
  'use strict';

  /** The gesture window, unchanged from VISUAL-003. The fix is what the window is measured against. */
  const TAP_MS = 400;

  /**
   * Do two taps name one gesture? `prevAt` and `at` are event timestamps on the same clock (DOMHighResTimeStamp),
   * which is what a blocked handler cannot distort.
   */
  function isDoubleTap(prevTarget, target, prevAt, at, gapMs) {
    if (prevTarget === undefined || prevTarget === null || prevTarget < 0) return false;
    if (target === undefined || target === null || target !== prevTarget) return false;
    if (typeof prevAt !== 'number' || typeof at !== 'number' || !isFinite(prevAt) || !isFinite(at)) return false;
    const gap = gapMs === undefined ? TAP_MS : gapMs;
    const dt = at - prevAt;
    return dt >= 0 && dt < gap; /* a timestamp out of order is not evidence of a gesture */
  }

  /**
   * A gate for work that must run once and must not land after the player changed their mind.
   *
   *   const tok = gate.begin(i);      // -1 when that world is already being entered
   *   ...deferred work...
   *   if (!gate.accepts(tok)) return; // the player picked something else, or asked again
   *   gate.settle(tok);
   */
  function createGate() {
    let seq = 0, current = -1, begins = 0, cancelled = 0, rejected = 0;
    return {
      begin(i) {
        if (current === i) return -1; /* the same world is already being entered: one build, one switch */
        const t = ++seq;
        current = i;
        begins++;
        return t;
      },
      /** Abandon whatever is in flight: any token handed out before now is stale. */
      cancel() {
        if (current !== -1) { cancelled++; seq++; current = -1; }
        return cancelled;
      },
      accepts(tok) {
        const ok = tok > 0 && tok === seq;
        if (!ok) rejected++;
        return ok;
      },
      settle(tok) { if (tok === seq) current = -1; },
      busy(i) { return current === i; },
      current() { return current; },
      stats() { return { begins, cancelled, rejected, seq }; }
    };
  }

  const api = { TAP_MS, isDoubleTap, createGate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Nav3D = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
