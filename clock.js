/* Spore 2: one clock for every device (build 52).
 * The planet's time no longer depends on the screen. Real time fills an account of steps owed; whole steps are paid out of it, as many
 * as fit in a frame's work budget; the screen draws whatever state is newest. One step is 1/48 of a year and is always done whole
 * (Planet.step does one piece of last year's queued work and that step's climate); a slow device takes longer per step, it never skips one.
 *   x1 = 4 steps a second = 12 s a game year; x4, x16, x64 (Brendan, 26 Nov 2026).
 *   Debt is capped at 2 s of steps: when a device cannot keep up, the time beyond the cap is dropped, counted and shown, never hidden.
 *   A hidden tab or a sleeping phone stops the clock: nothing is owed for time away.
 * Clock.frame(step) is called once per animation frame while the planet runs; Clock.idle() while it waits (close-up, cells, battle, paused).
 * Clock.runSteps(n, step) runs exactly n steps with no timing at all (tests). Pure: no DOM. */
(function (root) {
  'use strict';
  const STEPS_PER_SEC = 4, SPEEDS = [1, 4, 16, 64], BUDGET_MS = 12, CAP_S = 2;
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const C = {
    SPEEDS, STEPS_PER_SEC,
    speed: 1, owed: 0, last: 0, dropped: 0, steps: 0, hist: [], away: 0,
    /** steps per second asked for */
    wanted() { return STEPS_PER_SEC * C.speed; },
    setSpeed(s) { if (SPEEDS.includes(s)) { C.speed = s; C.owed = Math.min(C.owed, 1); C.hist.length = 0; } },
    /** One animation frame while the planet runs. step(): advance every running planet by one step. Returns steps done. */
    frame(step) {
      const t = now();
      if (!C.last) C.last = t;
      const dt = Math.min(0.25, Math.max(0, (t - C.last) / 1000)); C.last = t; // a frame later than 250 ms (a stall, a debugger) counts as 250 ms
      C.owed += dt * C.wanted();
      const cap = CAP_S * C.wanted(); if (C.owed > cap) { C.dropped += (C.owed - cap) / C.wanted(); C.owed = cap; }
      let n = 0; const t0 = now();
      while (C.owed >= 1) { if (step() === false) { if (now() - t0 > BUDGET_MS) break; continue; } C.owed -= 1; n++; C.steps++; if (now() - t0 > BUDGET_MS) break; } /* build 81: a half step (step() === false) is not counted; the frame may end between its halves */
      C.hist.push([t, n]); while (C.hist.length && t - C.hist[0][0] > 3000) C.hist.shift();
      return n;
    },
    /** The planet is waiting (paused, or a view that pauses it): owe nothing for this time. */
    idle() { C.last = 0; C.owed = Math.min(C.owed, 1); C.hist.length = 0; },
    /** Steps a second actually reached over the last 3 s (0 until there is enough to measure). */
    actual() { const h = C.hist; if (h.length < 10) return 0; const span = (h[h.length - 1][0] - h[0][0]) / 1000; if (span < 1) return 0; let s = 0; for (let i = 1; i < h.length; i++) s += h[i][1]; return s / span; },
    /** The speed reached as a multiple of x1, and whether the device is behind (under 90% of what was asked, measured). */
    reached() { const a = C.actual(); return { x: a / STEPS_PER_SEC, behind: a > 0 && a < 0.9 * C.wanted(), measured: a > 0 }; },
    yearsPerMinute(geo) { const a = C.actual() || C.wanted(); return (a * 60 / 48) * Math.max(1, geo || 1); },
    /** Exactly n steps, no timing (tests, scripts). */
    runSteps(n, step) { for (let i = 0; i < n; i++) { step(); C.steps++; } },
    /** Tab hidden / shown: stop owing; report how long it was away. */
    hidden(h) { if (h) C.away = now(); else { const a = C.away ? (now() - C.away) / 1000 : 0; C.away = 0; C.idle(); return a; } return 0; }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = C; else root.Clock = C;
})(typeof window !== 'undefined' ? window : globalThis);
