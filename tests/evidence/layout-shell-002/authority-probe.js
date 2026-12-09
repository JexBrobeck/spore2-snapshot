// DIR-D266 evidence: does the save snapshot carry the camera or the viewport?
//   W=430 H=932 node tests/serve.js tests/evidence/layout-shell-002/authority-probe.js
//
// It pauses the world, reads the whole snapshot, reads it again 500 ms later, resizes 430×932 → 1400×900 and reads it
// twice more. A paused world must read identically at all four points; if `hash` moved on a resize, the field that moved
// would have to be named and justified before the oracle could keep it. It does not move, and no planet field matches
// cam/view/zoom/vw/vh/scr, so the oracle normalizes none of them (only `when`, the wall-clock stamp, would ever be set).
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  await s(3500);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
  await s(900);
  await page.evaluate(() => { const p = document.getElementById('play'); if (p && p.getAttribute('aria-pressed') === 'true') p.click(); });
  await s(1400);
  const probe = () => page.evaluate(() => {
    const g = window.__save.snapshotGame();
    g.format = Saves.FORMAT; g.v = Saves.SAVE_VERSION;
    const P = g.system.bodies[g.cur].planet;
    const sig = v => { try { const t = JSON.stringify(v); return t.length + ':' + t.slice(0, 32); } catch (e) { return 'fn'; } };
    const planet = {}; for (const k of Object.keys(P)) planet[k] = sig(P[k]);
    const body = {}; for (const k of Object.keys(g.system.bodies[g.cur])) if (k !== 'planet') body[k] = sig(g.system.bodies[g.cur][k]);
    const sys = {}; for (const k of Object.keys(g.system)) if (k !== 'bodies') sys[k] = sig(g.system[k]);
    return { hash: Saves.hash(g), planet, body, sys, vp: { w: innerWidth, h: innerHeight }, year: P.year,
      cam: window.__cam ? { cx: window.__cam.cx, cy: window.__cam.cy, z: window.__cam.z } : null,
      play: document.getElementById('play').getAttribute('aria-pressed'),
      suspicious: Object.keys(P).filter(k => /cam|view|zoom|scr|vw|vh|px/i.test(k)) };
  });
  const a = await probe(); await s(500); const a2 = await probe();
  await page.setViewportSize({ width: 1400, height: 900 }); await s(1600);
  const b = await probe(); await s(500); const b2 = await probe();
  const diff = (x, y) => Object.keys(x).filter(k => JSON.stringify(x[k]) !== JSON.stringify(y[k]));
  const out = { hashA: a.hash, hashA2: a2.hash, hashB: b.hash, hashB2: b2.hash, playA: a.play, playB: b.play,
    frozenAtPhone: a.hash === a2.hash, frozenAtDesktop: b.hash === b2.hash, acrossTheResize: a.hash === b.hash,
    planetDiff: diff(a.planet, b.planet), bodyDiff: diff(a.body, b.body), sysDiff: diff(a.sys, b.sys),
    vpA: a.vp, vpB: b.vp, camA: a.cam, camB: b.cam, yearA: a.year, yearB: b.year, suspiciousFields: a.suspicious };
  log('SNAPSHOT ' + JSON.stringify(out));
  const ok = out.frozenAtPhone && out.frozenAtDesktop && out.acrossTheResize && out.planetDiff.length === 0
    && out.bodyDiff.length === 0 && out.sysDiff.length === 0 && out.suspiciousFields.length === 0;
  log((ok ? 'PASS' : 'FAIL') + ' a paused snapshot is identical across a 430×932 → 1400×900 resize, and holds no camera or viewport field');
  log((ok ? 1 : 0) + ' passed, ' + (ok ? 0 : 1) + ' failed');
  return { passed: ok ? 1 : 0, failed: ok ? 0 : 1 };
};
