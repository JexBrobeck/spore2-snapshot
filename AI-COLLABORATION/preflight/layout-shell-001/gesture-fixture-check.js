// LAYOUT-SHELL-001 — gesture-driver qualification (LS-H04, DIR-D172 §3).
//
// Runs the SAME driver (ls-gestures.js) and the same assertion shape as the game harness against a tests-only
// fixture, so the machinery is shown to pass a known-good case and reject a known-bad one before it is trusted to
// judge the real page. Every probe below is a measurement — a zoom value, an activation count, a descent cell, an
// event-time interval — never a presence check.
//
// PLANTED DEFECTS are real behaviour mutations, installed by install() inside the fixture. Each one breaks exactly one
// probe, and the runner credits it only when the clean twin passes that same probe.

module.exports = async function checkGestureFixture(page, log, meta) {
  const m = meta || {};
  const browser = m.browser || process.env.BROWSER || 'chromium';
  const driver = require('./ls-gestures.js')(page, { browser });
  const J = o => JSON.stringify(o);
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  let pass = 0, fail = 0, inc = 0, na = 0;
  const A = {};
  const say = (tag, id, detail) => log(`${tag} ${id}${detail !== undefined ? ' — ' + detail : ''}`);
  const assert = (id, ok, detail) => {
    A[id] = { ok, detail };
    if (ok !== true) say(ok === false ? 'ASSERT FAIL' : 'ASSERT INCONCLUSIVE', id, detail === undefined ? 'applicable, could not be qualified' : String(J(detail)).slice(0, 700));
  };
  const check = (id, keys, detail) => {
    const vals = keys.map(k => (A[k] ? A[k].ok : null));
    let v = true;
    if (vals.some(x => x === false)) v = false;
    else if (vals.some(x => x === null)) v = null;
    if (v === true) { pass++; say('PASS', id, detail); }
    else if (v === false) { fail++; say('FAIL', id, detail); }
    else { inc++; say('INCONCLUSIVE', id, detail === undefined ? 'applicable, could not be qualified on this run' : detail); }
  };
  const notApplicable = (id, detail) => { na++; say('NOT APPLICABLE', id, detail); };

  const fx = () => page.evaluate(() => window.__fx.state());
  const reset = async () => { await page.evaluate(() => window.__fx.reset()); await driver.resetRecorder(); };
  const box = await page.evaluate(() => {
    const el = document.getElementById('world');
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
  });
  const C = { x: Math.round(box.x + box.w / 2), y: Math.round(box.y + box.h / 2) };
  const cap = await page.evaluate(() => ({ vp: { w: innerWidth, h: innerHeight }, dpr: devicePixelRatio, fx: !!window.__fx }));
  say('PASS', 'SETUP fixture', J({ browser, viewport: cap.vp, dpr: cap.dpr, world: box, fixture: !!cap.fx, driverCaps: driver.caps }));

  await driver.recordArrival();
  /* the recorder is the source of truth for delivery; prove it is live before believing any delivered:false */
  const rec = await page.evaluate(() => Array.isArray(window.__lsGestEv));

  /* ---------------- FX.pinch — two live pointers change the zoom and activate nothing ---------------- */
  if (!driver.caps.multitouch) {
    assert('FX.pinch', null, { why: driver.caps.why, note: 'this engine cannot deliver genuine two-pointer transport; the probe is INCONCLUSIVE rather than faked' });
  } else {
    await reset();
    const z0 = (await fx()).cam.z;
    const r = await driver.pinch({ cx: C.x, cy: C.y, fromGap: 60, toGap: 180, steps: 6, stepMs: 40 });
    await sleep(120);
    const s1 = await fx();
    const twoIds = [...new Set((r.events || []).filter(e => e.type !== 'pointerup').map(e => e.pointerId))];
    assert('FX.pinch', r.delivered && twoIds.length >= 2 ? !!(s1.cam.z !== z0 && s1.activations === 0) : null,
      { z: [z0, s1.cam.z], activations: s1.activations, delivered: r.delivered, got: r.got, ids: twoIds, error: r.error || null });
  }

  /* ---------------- FX.guard — the remaining finger held past 350 ms delivers no tap ---------------- */
  if (!driver.caps.multitouch) {
    assert('FX.guard', null, { why: driver.caps.why, note: 'two-finger hold is not deliverable on this engine' });
  } else {
    await reset();
    const r = await driver.releaseFirstThenHold(500);
    await sleep(450);
    /* the guard is judged from its own transitions, not from one sample: a sample taken after the fact races the 350 ms
       timer and would make the result depend on harness latency rather than on the page. */
    const s = await fx();
    const log = s.guardLog || [];
    const raised = log.find(e => e.on === true), cleared = log.find(e => e.on === false);
    const heldMs = raised && cleared ? cleared.at - raised.at : null;
    assert('FX.guard', r.delivered ? !!(raised && cleared && heldMs >= 300 && s.activations === 0) : null,
      { delivered: r.delivered, got: r.got, guardRaisedAt: raised ? raised.at : null, guardClearedAt: cleared ? cleared.at : null,
        guardHeldMs: heldMs, guardLog: log, activations: s.activations, error: r.error || null,
        note: 'one finger released, the second held past 350 ms: the guard raises, holds at least 350 ms and then clears, with no tap' });
  }

  /* ---------------- FX.doubletap — adjacent cells, exactly one descent to the FIRST cell ---------------- */
  const first = { x: Math.round(box.x + box.w * 0.35), y: Math.round(box.y + box.h * 0.4) };
  const second = { x: Math.round(box.x + box.w * 0.35 + 40), y: Math.round(box.y + box.h * 0.4) };
  const cells = await page.evaluate(({ a, b }) => ({ a: window.__fx.cellAt(a.x, a.y), b: window.__fx.cellAt(b.x, b.y) }), { a: first, b: second });
  if (!driver.caps.multitouch) {
    assert('FX.doubletap', null, { why: driver.caps.why });
  } else {
    await reset();
    await driver.doubleTap({ x1: first.x, y1: first.y, x2: second.x, y2: second.y, gapMs: 300 });
    await sleep(250);
    const s = await fx();
    const d = s.lastDescent;
    assert('FX.doubletap', !!(d && d.which === 'first' && J(d.cell) === J(cells.a)),
      { first: cells.a, second: cells.b, descended: d && d.cell, distinctCells: J(cells.a) !== J(cells.b), activations: s.activations });
  }

  /* ---------------- FX.eventtime — the interval is event time, not handler time ---------------- */
  if (!driver.caps.multitouch || !driver.caps.explicitTimestamps) {
    assert('FX.eventtime', null, { why: 'this engine cannot stamp event time' });
  } else {
    await reset();
    /* 300 ms apart by EVENT timestamp, ~700 ms apart by the time the handler runs */
    const t0 = Date.now() / 1000;
    await driver.tap(first.x, first.y, t0);
    await sleep(700);
    const t1 = t0 + 0.30;
    await driver.tap(second.x, second.y, t1);
    await sleep(250);
    const s = await fx();
    const d = s.lastDescent;
    const obs = await page.evaluate(() => { const ev = (window.__lsGestEv || []).filter(e => e.type === 'pointerdown'); return ev.map(e => e.ts); });
    const observedGapMs = obs.length >= 2 ? +(obs[obs.length - 1] - obs[obs.length - 2]).toFixed(1) : null;
    assert('FX.eventtime', !!(d && d.which === 'first' && J(d.cell) === J(cells.a)),
      { intendedEventGapMs: 300, handlerGapMs: '~700 (deliberately different)', observedEventGapMs: observedGapMs, descended: d && d.cell, expected: cells.a, activations: s.activations });
  }

  /* ---------------- FX.cancel — a cancelled gesture activates nothing and the next tap works ---------------- */
  if (!driver.caps.cancel) {
    assert('FX.cancel', null, { why: driver.caps.why });
  } else {
    await reset();
    const r = await driver.cancel(C.x, C.y);
    await sleep(150);
    const afterCancel = await fx();
    await driver.tap(C.x + 20, C.y + 10);
    await sleep(200);
    const afterTap = await fx();
    assert('FX.cancel', r.delivered ? !!(afterCancel.activations === 0 && afterTap.activations === 1) : null,
      { delivered: r.delivered, cancelledActivations: afterCancel.activations, afterFreshTap: afterTap.activations, error: r.error || null });
  }

  /* ---------------- FX.tap — exactly one activation by activation count ---------------- */
  if (!driver.chromium) {
    /* WebKit can deliver a single tap; that much is transport */
    await reset();
    await driver.tap(C.x, C.y);
    await sleep(200);
    const s = await fx();
    assert('FX.tap', s.activations === 1, { activations: s.activations, transport: 'webkit touchscreen.tap' });
  } else {
    await reset();
    await driver.tap(C.x, C.y);
    await sleep(200);
    const s = await fx();
    assert('FX.tap', s.activations === 1, { activations: s.activations, selections: s.selections });
  }

  /* ---------------- FX.drag — out and back: pans, selects nothing ---------------- */
  if (!driver.chromium) {
    assert('FX.drag', null, { why: driver.caps.why });
  } else {
    await reset();
    const cam0 = (await fx()).cam;
    await driver.touch('start', [{ x: C.x - 150, y: C.y, id: 3 }]);
    for (let i = 1; i <= 6; i++) { await driver.touch('move', [{ x: C.x - 150 + i * 50, y: C.y, id: 3 }]); await sleep(20); }
    /* the pan is measured while the finger is still out there: an out-and-back ends where it began, by design */
    const camMid = (await fx()).cam;
    for (let i = 5; i >= 0; i--) { await driver.touch('move', [{ x: C.x - 150 + i * 50, y: C.y, id: 3 }]); await sleep(20); }
    await driver.touch('end', []);
    await sleep(200);
    const s = await fx();
    assert('FX.drag', !!(s.activations === 0 && (camMid.cx !== cam0.cx || camMid.cy !== cam0.cy)),
      { activations: s.activations, camBefore: cam0, camDuringDrag: camMid, camAfter: s.cam, note: 'the drag panned while out, returned to its origin, and selected nothing' });
  }

  /* ---------------- FX.longpress — one play toggle, no tray ---------------- */
  if (!driver.chromium) {
    assert('FX.longpress', null, { why: driver.caps.why });
  } else {
    await reset();
    const r = await driver.longPress({ x: C.x, y: C.y, ms: 500 });
    await sleep(250);
    const s = await fx();
    assert('FX.longpress', r.delivered ? !!(s.play === true && s.trayOpen === false && s.activations === 0) : null,
      { delivered: r.delivered, got: r.got, play: s.play, trayOpen: s.trayOpen, activations: s.activations, error: r.error || null, recorder: rec });
  }

  const statuses = {};
  for (const k of ['FX.pinch', 'FX.guard', 'FX.doubletap', 'FX.eventtime', 'FX.cancel', 'FX.tap', 'FX.drag', 'FX.longpress']) {
    const a = A[k];
    statuses[k] = a ? (a.ok === true ? 'PASS' : a.ok === false ? 'FAIL' : 'INCONCLUSIVE') : 'MISSING';
  }
  check('FX gesture driver qualification', Object.keys(statuses), J({ browser, caps: driver.caps, transport: driver.transport.slice(-6), delivered: driver.delivered.count }));
  log('ASSERTIONS ' + J(statuses));
  log(`GESTURE-DISPOSITION ${J({ browser, viewport: cap.vp, passed: pass, failed: fail, inconclusive: inc, notApplicable: na })}`);
  return { passed: pass, failed: fail + inc, inconclusive: inc, notApplicable: na, statuses, assertions: A, driver };
};

/* install a planted defect: a real behaviour mutation inside the fixture, verified to be in place */
module.exports.install = async function install(page, id) {
  const note = await page.evaluate(pid => (window.__fx && window.__fx.install ? window.__fx.install(pid) : 'no fixture'), id);
  const state = await page.evaluate(() => (window.__fx ? window.__fx.planted : null));
  return { installed: state === id, note, planted: state };
};

module.exports.TARGET = {
  swallow2: 'FX.pinch',
  guardearly: 'FX.guard',
  secondcell: 'FX.doubletap',
  handlertime: 'FX.eventtime',
  canceltap: 'FX.cancel',
  dupact: 'FX.tap',
  finaldrag: 'FX.drag',
  longpressdbl: 'FX.longpress'
};
