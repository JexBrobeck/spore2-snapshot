// LAYOUT-SHELL-001 — the shared gesture driver (LS-H04, DIR-D172 §3).
//
// One driver, used by the qualification fixture (gesture-fixture-check.js) and by S-05 in the game harness. The whole
// point of the fixture is that it exercises THIS code, not a parallel copy: nothing here knows whether it is driving
// the fixture or the real page.
//
// Rules this file is built to keep:
//   * Chromium sends explicit Input.dispatchTouchEvent sequences (touchStart / touchMove / touchEnd / touchCancel)
//     with stable pointer ids and, where a probe needs event time, an explicit timestamp. It never relies on
//     Input.synthesizePinchGesture behaving as assumed.
//   * A send is not a delivery. Every operation reads back what the PAGE actually received from an in-page recorder
//     installed before any gesture, and reports `delivered` from that, never from the CDP call resolving.
//   * Errors are recorded, not swallowed: a failed send leaves the error string in `transport` and returns
//     delivered:false.
//   * WebKit cannot deliver genuine multi-touch or a synthetic pointercancel through Playwright. Those operations
//     report delivered:false with a reason so the caller can classify the probe INCONCLUSIVE. Multi-touch is NEVER
//     faked by dispatching PointerEvents from page JS as if they were transport — that is the exact defect LS-H04
//     names in the harness it replaces.
//
// CDP note: Input.dispatchTouchEvent takes the ACTIVE points after the event, so `end` passes the points still down
// (usually []), and `cancel` passes []. `points` on start/move is every point currently down.
//
// Usage:
//   const driver = require('./ls-gestures.js')(page, { browser: 'chromium' });
//   await driver.recordArrival();
//   await driver.pinch({ cx: 200, cy: 300, fromGap: 60, toGap: 180, steps: 5, stepMs: 40 });
//   console.log(driver.delivered.count, driver.transport);

module.exports = function makeGestures(page, opts) {
  const o = opts || {};
  const browser = o.browser || 'chromium';
  const chromium = browser === 'chromium';
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  const transport = [];
  const delivered = { count: 0, last: [], via: 'in-page recorder (window.__lsGestEv)', errors: 0 };
  const caps = chromium
    ? { multitouch: true, twoFinger: true, cancel: true, hold: true, explicitTimestamps: true, why: 'explicit CDP Input.dispatchTouchEvent sequences' }
    : { multitouch: false, twoFinger: false, cancel: false, hold: false, explicitTimestamps: false, why: 'Playwright WebKit cannot deliver genuine multi-touch or a synthetic pointercancel; a synthetic page-side stand-in would not be transport' };

  let cdpPromise = null;
  const cdp = () => {
    if (!cdpPromise) cdpPromise = page.context().newCDPSession(page).catch(e => {
      delivered.errors++;
      transport.push({ t: Date.now(), op: 'newCDPSession', type: 'session', ids: [], delivered: false, error: String(e && e.message || e) });
      return null;
    });
    return cdpPromise;
  };

  let recorderOn = false;
  let recorderScope = null;
  async function recordArrival(selector) {
    if (recorderOn) return true;
    recorderScope = selector || null;
    try {
      await page.evaluate(sel => {
        if (window.__lsGestEv && window.__lsGestRec) return;
        window.__lsGestEv = [];
        window.__lsGestRec = true;
        /* delivery is observed at window capture, whatever element the event landed on: a recorder scoped to one
           element would miss exactly the events a wrong layer swallowed, which is the failure this driver exists to
           catch. The optional selector is kept for provenance and to mark whether the target matched. */
        const scope = sel ? document.querySelector(sel) : null;
        window.__lsGestScope = sel || null;
        const take = ev => {
          window.__lsGestEv.push({
            type: ev.type, pointerId: ev.pointerId, pointerType: ev.pointerType,
            x: Math.round(ev.clientX), y: Math.round(ev.clientY),
            ts: +ev.timeStamp.toFixed(1), at: +performance.now().toFixed(1),
            inScope: scope ? !!(ev.target && scope.contains(ev.target)) : null
          });
        };
        ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach(t =>
          window.addEventListener(t, take, { capture: true, passive: true }));
        window.__lsGestReset = () => { window.__lsGestEv = []; };
      }, selector || null);
      recorderOn = true;
      return true;
    } catch (e) {
      delivered.errors++;
      return false;
    }
  }

  async function seen() {
    try { return await page.evaluate(() => (window.__lsGestEv || []).map(e => Object.assign({}, e))); }
    catch (e) { return null; }
  }

  async function record(op, type, ids, before, error, extra) {
    const now = await seen();
    const after = now ? now.length : before;
    const delta = now ? now.slice(before) : [];
    delivered.count = now ? now.length : delivered.count;
    delivered.last = delta;
    if (error) delivered.errors++;
    transport.push(Object.assign({ t: Date.now(), op, type, ids, delivered: delta.length > 0, got: delta.length, error: error || null }, extra || {}));
    return { delivered: delta.length > 0, got: delta.length, events: delta, error: error || null };
  }

  async function count() {
    const ev = await seen();
    return ev ? ev.length : 0;
  }

  /* one CDP touch event; `points` are the points still down after it */
  async function touch(type, points, tsSec) {
    const map = { start: 'touchStart', move: 'touchMove', end: 'touchEnd', cancel: 'touchCancel' };
    const cdpType = map[type];
    const pts = (points || []).map(p => ({ x: Math.round(p.x), y: Math.round(p.y), id: p.id == null ? 1 : p.id, radiusX: 8, radiusY: 8, force: 1 }));
    const ids = pts.map(p => p.id);

    if (!chromium) {
      /* WebKit: one finger, one tap, nothing else. Never faked. */
      if (type === 'start' && pts.length === 1) {
        const b = await count();
        transport.push({ t: Date.now(), op: 'touch', type, ids, delivered: false, got: 0, error: 'webkit: no touch-down transport; use tap()' });
        return { delivered: false, got: 0, error: caps.why };
      }
      transport.push({ t: Date.now(), op: 'touch', type, ids, delivered: false, got: 0, error: caps.why });
      return { delivered: false, got: 0, error: caps.why };
    }

    const b = await count();
    const s = await cdp();
    if (!s) return { delivered: false, got: 0, error: 'no CDP session' };
    let error = null;
    try {
      await s.send('Input.dispatchTouchEvent', Object.assign({ type: cdpType, touchPoints: pts }, tsSec != null ? { timestamp: tsSec } : {}));
    } catch (e) { error = String(e && e.message || e).split('\n')[0]; }
    await sleep(16);
    return record('touch', type, ids, b, error, { cdp: cdpType, ts: tsSec == null ? null : tsSec });
  }

  async function tap(x, y, tsSec) {
    if (process.env.LS_TAPLOG) { try { const h = await page.evaluate(([x, y]) => { const t = document.elementFromPoint(x, y);
      return { x: Math.round(x), y: Math.round(y), hit: t ? (t.tagName.toLowerCase() + (t.id ? '#' + t.id : '') + (t.className ? '.' + String(t.className).split(' ')[0] : '')) : null,
        fingers: window.__fingerCount ? window.__fingerCount() : null, busy: window.__fingerBusy ? window.__fingerBusy() : null,
        view: window.__sys ? __sys().view : null, acts: window.__activations && window.__activations.count }; }, [x, y]); console.log('TAPLOG ' + JSON.stringify(h)); } catch (e) {} }
    if (!chromium) {
      const b = await count();
      let error = null;
      try { await page.touchscreen.tap(Math.round(x), Math.round(y)); } catch (e) { error = String(e && e.message || e).split('\n')[0]; }
      await sleep(60);
      return record('tap', 'tap', [1], b, error);
    }
    await touch('start', [{ x, y, id: 1 }], tsSec);
    await sleep(40);
    return touch('end', [], tsSec == null ? null : tsSec + 0.04);
  }

  async function doubleTap(a) {
    const o2 = a || {};
    const x1 = o2.x1, y1 = o2.y1, x2 = o2.x2 == null ? o2.x1 : o2.x2, y2 = o2.y2 == null ? o2.y1 : o2.y2;
    const gap = o2.gapMs == null ? 300 : o2.gapMs;
    if (!chromium) {
      const b = await count();
      let error = null;
      try { await page.touchscreen.tap(Math.round(x1), Math.round(y1)); await sleep(gap); await page.touchscreen.tap(Math.round(x2), Math.round(y2)); }
      catch (e) { error = String(e && e.message || e).split('\n')[0]; }
      await sleep(120);
      return record('doubleTap', 'doubleTap', [1], b, error, { gapMs: gap });
    }
    /* The interval that matters is EVENT time, so it is stamped, not slept: sleeping it would make the gap depend on
       harness overhead and drift past the 400 ms window under load. The wall gap is kept short and deliberately
       different from the event gap, which is what lets the eventtime probe separate the two. */
    const t0 = Date.now() / 1000;
    await touch('start', [{ x: x1, y: y1, id: 1 }], t0);
    await touch('end', [], t0 + 0.04);
    await sleep(Math.min(gap, 120));
    const t1 = t0 + gap / 1000;
    await touch('start', [{ x: x2, y: y2, id: 1 }], t1);
    return touch('end', [], t1 + 0.04);
  }

  async function pinch(a) {
    const o2 = a || {};
    const cx = o2.cx, cy = o2.cy;
    const from = o2.fromGap == null ? 60 : o2.fromGap;
    const to = o2.toGap == null ? 180 : o2.toGap;
    const steps = Math.max(1, o2.steps == null ? 5 : o2.steps);
    const stepMs = o2.stepMs == null ? 40 : o2.stepMs;
    if (!chromium) {
      transport.push({ t: Date.now(), op: 'pinch', type: 'pinch', ids: [1, 2], delivered: false, got: 0, error: caps.why });
      return { delivered: false, got: 0, gapFrom: from, gapTo: to, error: caps.why };
    }
    const b = await count();
    let error = null;
    try {
      await touch('start', [{ x: cx - from / 2, y: cy, id: 1 }, { x: cx + from / 2, y: cy, id: 2 }]);
      for (let i = 1; i <= steps; i++) {
        const gap = from + (to - from) * (i / steps);
        await touch('move', [{ x: cx - gap / 2, y: cy, id: 1 }, { x: cx + gap / 2, y: cy, id: 2 }]);
        await sleep(stepMs);
      }
      await touch('end', []);
    } catch (e) { error = String(e && e.message || e).split('\n')[0]; }
    await sleep(120);
    const r = await record('pinch', 'pinch', [1, 2], b, error, { gapFrom: from, gapTo: to, steps });
    return Object.assign({ gapFrom: from, gapTo: to }, r);
  }

  async function hold(points, ms) {
    const pts = (points || []).map((p, i) => ({ x: p.x, y: p.y, id: p.id == null ? i + 1 : p.id }));
    if (!chromium) {
      transport.push({ t: Date.now(), op: 'hold', type: 'hold', ids: pts.map(p => p.id), delivered: false, got: 0, error: caps.why });
      return { delivered: false, got: 0, error: caps.why };
    }
    const b = await count();
    let error = null;
    try { await touch('start', pts); await sleep(ms); await touch('end', []); }
    catch (e) { error = String(e && e.message || e).split('\n')[0]; }
    await sleep(80);
    return record('hold', 'hold', pts.map(p => p.id), b, error, { ms });
  }

  async function longPress(a) {
    const o2 = a || {};
    return hold([{ x: o2.x, y: o2.y, id: 1 }], o2.ms == null ? 480 : o2.ms);
  }

  /* two fingers down, lift the first, keep the second down for ms, then lift it */
  async function releaseFirstThenHold(ms) {
    if (!chromium) {
      transport.push({ t: Date.now(), op: 'releaseFirstThenHold', type: 'guard', ids: [1, 2], delivered: false, got: 0, error: caps.why });
      return { delivered: false, got: 0, error: caps.why };
    }
    const b = await count();
    let error = null;
    /* LS-R3-03: the page clock either side of each release, so the guard's lifetime can be measured from THIS gesture's
       final release instead of from whatever interval happens to be in the transition log. */
    let firstReleaseAt = null, finalReleaseAt = null;
    const pts = k => [{ x: k.x1, y: k.y1, id: 1 }, { x: k.x2, y: k.y2, id: 2 }];
    const k = { x1: (ms && ms.x1) || 160, y1: (ms && ms.y1) || 300, x2: (ms && ms.x2) || 260, y2: (ms && ms.y2) || 300 };
    try {
      await touch('start', pts(k));
      await sleep(80);
      try { firstReleaseAt = await page.evaluate(() => performance.now()); } catch (e) {}
      await touch('end', [{ x: k.x2, y: k.y2, id: 2 }]);   /* the first finger lifts; the second stays down */
      await sleep(ms && ms.ms != null ? ms.ms : 500);
      try { finalReleaseAt = await page.evaluate(() => performance.now()); } catch (e) {}
      await touch('end', []);
    } catch (e) { error = String(e && e.message || e).split('\n')[0]; }
    await sleep(120);
    /* record() is async: assign onto its RESULT, not onto the promise, or the stamps vanish with the promise. */
    const rec = await record('releaseFirstThenHold', 'guard', [1, 2], b, error, { ms: ms && ms.ms });
    return { ...rec, firstReleaseAt, finalReleaseAt };
  }

  async function cancel(x, y) {
    if (!chromium) {
      transport.push({ t: Date.now(), op: 'cancel', type: 'cancel', ids: [1], delivered: false, got: 0, error: caps.why });
      return { delivered: false, got: 0, error: caps.why };
    }
    const b = await count();
    let error = null;
    try { await touch('start', [{ x, y, id: 1 }]); await sleep(60); await touch('cancel', []); }
    catch (e) { error = String(e && e.message || e).split('\n')[0]; }
    await sleep(80);
    return record('cancel', 'cancel', [1], b, error);
  }

  async function resetRecorder() {
    try { await page.evaluate(() => { if (window.__lsGestReset) window.__lsGestReset(); }); } catch (e) {}
  }

  return {
    caps, transport, delivered,
    recordArrival, resetRecorder, events: seen,
    touch, tap, doubleTap, pinch, hold, longPress, releaseFirstThenHold, cancel,
    browser, chromium
  };
};
