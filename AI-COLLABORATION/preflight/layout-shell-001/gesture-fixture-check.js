// LAYOUT-SHELL-001 — gesture-driver qualification (LS-H04, DIR-D172 §3; behavioural oracles DIR-D175 §3).
//
// Runs the SAME driver (ls-gestures.js) and the SAME behavioural oracles (ls-oracles.js) the game harness calls, against
// a tests-only fixture. The qualification therefore proves two things at once: that the transport is real, and that the
// predicates used to judge the real page can pass a known-good case and reject a known-bad one.
//
// Every probe is a measurement through an oracle function — a camera value, an activation delta, a descent cell, a guard
// transition interval — never a presence check and never a fallback to unrelated state. Where an observation is missing
// or the transport cannot deliver the events, the probe is INCONCLUSIVE, never PASS.
//
// PLANTED DEFECTS are real behaviour mutations inside the fixture; the runner credits one only when the clean twin
// passes the same probe.
'use strict';

module.exports = async function checkGestureFixture(page, log, meta) {
  const m = meta || {};
  const browser = m.browser || process.env.BROWSER || 'chromium';
  const driver = require('./ls-gestures.js')(page, { browser });
  const O = require('./ls-oracles.js')(page, { source: 'fixture' });
  const J = o => JSON.stringify(o);
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  let pass = 0, fail = 0, inc = 0, na = 0;
  const A = {};
  const say = (tag, id, detail) => log(`${tag} ${id}${detail !== undefined ? ' — ' + detail : ''}`);
  const assert = (id, ok, detail) => {
    A[id] = { ok, detail };
    if (ok !== true) say(ok === false ? 'ASSERT FAIL' : 'ASSERT INCONCLUSIVE', id, detail === undefined ? 'applicable, could not be qualified' : String(J(detail)).slice(0, 900));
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
  const UP = { x: Math.round(box.x + box.w / 2), y: Math.round(box.y + box.h * 0.3) };
  const cap = await page.evaluate(() => ({ vp: { w: innerWidth, h: innerHeight }, dpr: devicePixelRatio, fx: !!window.__fx, zMin: window.__fx && window.__fx.zMin, zMax: window.__fx && window.__fx.zMax }));
  say('PASS', 'SETUP fixture', J({ browser, viewport: cap.vp, dpr: cap.dpr, world: box, fixture: !!cap.fx, driverCaps: driver.caps, oracles: 'ls-oracles.js' }));

  await driver.recordArrival();
  const rec = await page.evaluate(() => Array.isArray(window.__lsGestEv));
  await O.arm();

  /* one pinch probe, reused by the whole matrix: outward, inward, both scale boundaries and the three tray states */
  async function pinchProbe(id, opt) {
    const p = opt || {};
    if (!driver.caps.multitouch) { assert(id, null, { why: driver.caps.why, note: 'this engine cannot deliver genuine two-pointer transport; the probe is INCONCLUSIVE rather than faked' }); return; }
    await reset();
    if (p.tray) await page.evaluate(n => window.__fx.openTray(n), p.tray);
    if (p.z != null) await page.evaluate(v => { window.__fx.cam.z = v; window.__fx.paint(); }, p.z);
    const before = await O.collect();
    const r = await driver.pinch({ cx: p.x == null ? C.x : p.x, cy: p.y == null ? C.y : p.y, fromGap: p.fromGap, toGap: p.toGap, steps: 6, stepMs: 40 });
    await sleep(160);
    const after = await O.collect();
    const moved = O.cameraMoved(before, after, { axis: 'z', min: 1e-6 });
    const delta = O.cameraDelta(before, after, 'z');
    const actDelta = O.activationDelta(before, after);
    const trays = O.openTrays(after) || [];
    const trayKept = p.tray ? trays.includes(p.tray) : trays.length === 0;
    let ok;
    if (!r.delivered) ok = null;
    else if (p.expect === 'clampHi') ok = !!(delta !== null && delta > 0 && after.camera && +after.camera.z === +cap.zMax && actDelta === 0 && trayKept);
    else if (p.expect === 'clampLo') ok = !!(delta !== null && delta < 0 && after.camera && +after.camera.z === +cap.zMin && actDelta === 0 && trayKept);
    else if (p.expect === 'out') ok = !!(moved === true && delta > 0 && actDelta === 0 && trayKept);
    else ok = !!(moved === true && delta < 0 && actDelta === 0 && trayKept);
    assert(id, ok, { delivered: r.delivered, got: r.got, error: r.error || null, z: [before.camera && before.camera.z, after.camera && after.camera.z],
      delta, moved, actDelta, tray: p.tray || null, trays, bounds: [cap.zMin, cap.zMax], missing: after.missing });
  }

  /* ---------------- the full pinch matrix: in and out, both boundaries, and with a tray open ---------------- */
  await pinchProbe('FX.pinch', { fromGap: 60, toGap: 180, expect: 'out' });
  await pinchProbe('FX.pinchIn', { fromGap: 180, toGap: 60, expect: 'in' });
  await pinchProbe('FX.pinchBoundHi', { fromGap: 60, toGap: 180, z: 6, expect: 'clampHi' });
  await pinchProbe('FX.pinchBoundLo', { fromGap: 200, toGap: 40, z: 0.3, expect: 'clampLo' });
  for (const t of ['atlas', 'journal', 'place']) {
    await pinchProbe('FX.pinch' + t[0].toUpperCase() + t.slice(1), { fromGap: 60, toGap: 160, x: UP.x, y: UP.y, tray: t, expect: 'out' });
  }

  /* ---------------- FX.guard — the remaining finger held past 350 ms delivers no tap ---------------- */
  if (!driver.caps.multitouch) {
    assert('FX.guard', null, { why: driver.caps.why, note: 'two-finger hold is not deliverable on this engine' });
  } else {
    await reset();
    const before = await O.collect();
    const r = await driver.releaseFirstThenHold(500);
    await sleep(450);
    const after = await O.collect();
    const lasted = O.guardLasted(after, 300);
    const actDelta = O.activationDelta(before, after);
    /* no guard transition is only unobservable when nothing was activated either; a tap during the hold IS the defect */
    const guardOk = lasted === null ? (actDelta === 0 ? null : false) : !!(lasted && actDelta === 0);
    assert('FX.guard', r.delivered ? guardOk : null,
      { delivered: r.delivered, got: r.got, guard: after.guard, guardLasted: lasted, actDelta, error: r.error || null,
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
    const before = await O.collect();
    await driver.doubleTap({ x1: first.x, y1: first.y, x2: second.x, y2: second.y, gapMs: 300 });
    await sleep(250);
    const after = await O.collect();
    assert('FX.doubletap', O.descendedTo(after, cells.a),
      { first: cells.a, second: cells.b, descent: after.selected && after.selected.descent, distinctCells: J(cells.a) !== J(cells.b), actDelta: O.activationDelta(before, after) });
  }

  /* ---------------- FX.eventtime — the interval is event time, not handler time ---------------- */
  if (!driver.caps.multitouch || !driver.caps.explicitTimestamps) {
    assert('FX.eventtime', null, { why: 'this engine cannot stamp event time' });
  } else {
    await reset();
    const t0 = Date.now() / 1000;
    await driver.tap(first.x, first.y, t0);
    await sleep(700);
    await driver.tap(second.x, second.y, t0 + 0.30);
    await sleep(250);
    const after = await O.collect();
    const obs = await page.evaluate(() => (window.__lsGestEv || []).filter(e => e.type === 'pointerdown').map(e => e.ts));
    const observedEventGapMs = obs.length >= 2 ? +(obs[obs.length - 1] - obs[obs.length - 2]).toFixed(1) : null;
    assert('FX.eventtime', O.descendedTo(after, cells.a),
      { intendedEventGapMs: 300, handlerGapMs: '~700 (deliberately different)', observedEventGapMs, descent: after.selected && after.selected.descent, expected: cells.a });
  }

  /* ---------------- FX.cancel — a cancelled gesture activates nothing and the next tap works ---------------- */
  if (!driver.caps.cancel) {
    assert('FX.cancel', null, { why: driver.caps.why });
  } else {
    await reset();
    const a0 = await O.collect();
    const r = await driver.cancel(C.x, C.y);
    await sleep(150);
    const a1 = await O.collect();
    await driver.tap(C.x + 20, C.y + 10);
    await sleep(200);
    const a2 = await O.collect();
    assert('FX.cancel', r.delivered ? !!(O.activationDelta(a0, a1) === 0 && O.exactlyOnce(a1, a2) === true) : null,
      { delivered: r.delivered, cancelledDelta: O.activationDelta(a0, a1), freshTapOnce: O.exactlyOnce(a1, a2), error: r.error || null });
  }

  /* ---------------- FX.tap — exactly one activation by activation count ---------------- */
  await reset();
  const t0 = await O.collect();
  await driver.tap(C.x, C.y);
  await sleep(220);
  const t1 = await O.collect();
  assert('FX.tap', O.exactlyOnce(t0, t1), { activationDelta: O.activationDelta(t0, t1), transport: driver.chromium ? 'CDP touch' : 'webkit touchscreen.tap' });

  /* ---------------- FX.drag — out and back: pans while out, selects nothing ---------------- */
  if (!driver.chromium) {
    assert('FX.drag', null, { why: driver.caps.why });
  } else {
    await reset();
    const a0 = await O.collect();
    await driver.touch('start', [{ x: C.x - 150, y: C.y, id: 3 }]);
    for (let i = 1; i <= 6; i++) { await driver.touch('move', [{ x: C.x - 150 + i * 50, y: C.y, id: 3 }]); await sleep(20); }
    const mid = await O.collect();
    for (let i = 5; i >= 0; i--) { await driver.touch('move', [{ x: C.x - 150 + i * 50, y: C.y, id: 3 }]); await sleep(20); }
    await driver.touch('end', []);
    await sleep(200);
    const a2 = await O.collect();
    const panned = O.cameraMoved(a0, mid, { axis: 'cx', min: 1 }) === true;
    assert('FX.drag', !!(panned && O.noSelection(a2) === true && O.activationDelta(a0, a2) === 0),
      { panned, camBefore: a0.camera, camDuringDrag: mid.camera, camAfter: a2.camera, selection: a2.selected, actDelta: O.activationDelta(a0, a2),
        note: 'the drag panned while out, returned to its origin, and selected nothing' });
  }

  /* ---------------- FX.longpress — one play toggle, no tray ---------------- */
  if (!driver.chromium) {
    assert('FX.longpress', null, { why: driver.caps.why });
  } else {
    await reset();
    const a0 = await O.collect();
    const r = await driver.longPress({ x: C.x, y: C.y, ms: 500 });
    await sleep(300);
    const s = await fx();
    const a1 = await O.collect();
    assert('FX.longpress', r.delivered ? !!(s.play === true && (O.openTrays(a1) || []).length === 0 && O.activationDelta(a0, a1) === 0) : null,
      { delivered: r.delivered, got: r.got, play: s.play, trays: O.openTrays(a1), actDelta: O.activationDelta(a0, a1), error: r.error || null, recorder: rec });
  }

  await O.disarm();

  const IDS = ['FX.pinch', 'FX.pinchIn', 'FX.pinchBoundHi', 'FX.pinchBoundLo', 'FX.pinchAtlas', 'FX.pinchJournal', 'FX.pinchPlace',
    'FX.guard', 'FX.doubletap', 'FX.eventtime', 'FX.cancel', 'FX.tap', 'FX.drag', 'FX.longpress'];
  const statuses = {};
  for (const k of IDS) {
    const a = A[k];
    statuses[k] = a ? (a.ok === true ? 'PASS' : a.ok === false ? 'FAIL' : 'INCONCLUSIVE') : 'MISSING';
  }
  check('FX gesture driver qualification', IDS, J({ browser, caps: driver.caps, transport: driver.transport.slice(-6), delivered: driver.delivered.count, oracles: 'ls-oracles.js' }));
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

/* each plant must break the probe it names; the pinch matrix is covered by swallow2 and the tray probes by the clean run */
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
