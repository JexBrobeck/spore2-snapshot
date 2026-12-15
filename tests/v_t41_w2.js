// T41 W2: a two-finger pinch zooms the world, even when it lands on an open panel, tray or card, and the page never pinch-zooms.
// Owner walkthrough W2 (Build 2): "pinch zoom acts on an open panel or box instead of the world".
// Run: node tests/serve.js tests/v_t41_w2.js   (Chromium touch emulation through CDP; phone shell 400x850)
// NOTE: Playwright WebKit cannot deliver genuine multi-touch (see AI-COLLABORATION/preflight/layout-shell-001/ls-gestures.js),
// so this probe measures Chromium only; the WebKit iPhone profile was not measured here.
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log(`${ok ? 'PASS' : 'FAIL'} ${n}${x !== undefined ? ' — ' + x : ''}`); };
  await s(6000);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && document.getElementById('welcome') && !document.getElementById('welcome').hidden) w.click(); });
  await s(2500);
  const cdp = await page.context().newCDPSession(page);
  const touch = async (type, pts) => {
    const map = { start: 'touchStart', move: 'touchMove', end: 'touchEnd', cancel: 'touchCancel' };
    await cdp.send('Input.dispatchTouchEvent', { type: map[type], touchPoints: (pts || []).map(p => ({ x: Math.round(p.x), y: Math.round(p.y), id: p.id, radiusX: 8, radiusY: 8, force: 1 })) });
    await s(16);
  };
  /* fingers stay down for the whole gesture; `at(i)` gives finger i's point for gap step i of `steps` */
  const pinch = async (at, steps = 6) => {
    await touch('start', [at(0, 0), at(0, 1)]); /* at(step, finger) returns ONE finger's point */
    for (let i = 1; i <= steps; i++) { await touch('move', [at(i, 0), at(i, 1)]); await s(40); }
    await touch('end', []);
    await s(350);
  };
  /* at(step, finger): finger 0 is the left one, finger 1 the right one; the gap runs from `from` to `to` over 6 steps */
  const flat = (cx, cy, from, to) => (step, finger) => { const g = from + (to - from) * step / 6; return { x: cx + (finger ? g / 2 : -g / 2), y: cy, id: finger + 1 }; };
  const state = () => page.evaluate(() => {
    const q = s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length || e.hidden) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; };
    const S = window.__sys ? __sys() : {};
    return { vv: +visualViewport.scale.toFixed(3), tz: window.__cam ? +__cam.tz.toFixed(3) : null, view: S.view, probe: S.probe ? [S.probe.i, S.probe.j] : null, phone: document.getElementById('stage').classList.contains('ls-phone'),
      tray: q('.ls-tray:not([hidden])'), head: q('.ls-tray:not([hidden]) .ls-trayhead'), body: q('.ls-tray:not([hidden]) .ls-traybody'), card: q('.fr-closeplay:not([hidden])') };
  });
  const mid = async () => { await page.evaluate(() => { if (window.__cam && window.__zoomStep && __sys().view === 'surface') { const z = __cam.z; if (z) window.__zoomStep(3 / z); } }); await s(450); };
  const noPageZoom = (b, a) => a.vv <= b.vv + 0.001;

  const init = await state();
  check('setup: phone shell on the map view', init.phone && init.view === 'surface' && init.vv === 1, JSON.stringify({ phone: init.phone, view: init.view, vv: init.vv }));

  /* 1. baseline: pinch on the open map zooms the world, not the page */
  await mid();
  let b = await state(); await pinch(flat(195, 220, 60, 160)); let a = await state();
  check('pinch on the map zooms the world and not the page', a.tz > b.tz && noPageZoom(b, a), `tz ${b.tz} → ${a.tz}, page scale ${b.vv} → ${a.vv}`);

  /* 2. the paused close-up card (a box over the map): pinch on the card reaches the world, not the page.
     Run before any tray case, while the page has not yet been zoomed by a browser pinch. */
  await page.evaluate(() => { document.querySelector('#views [data-v="close"]').click(); });
  await s(1400);
  await page.evaluate(() => { const p = document.getElementById('play'); if (p.getAttribute('aria-pressed') === 'true') p.click(); });
  await s(900);
  b = await state();
  check('the paused close-up card is open over the map', !!b.card, b.card ? `card ${Math.round(b.card.l)},${Math.round(b.card.t)} ${Math.round(b.card.w)}x${Math.round(b.card.h)}` : 'no card');
  if (b.card) {
    await pinch(flat(Math.round(b.card.cx), Math.round(b.card.cy), 50, 150)); a = await state();
    const worldMoved = a.view !== b.view || a.tz !== b.tz;
    check('pinch on the close-up card acts on the world, not the page', worldMoved && noPageZoom(b, a), `view ${b.view} → ${a.view}, tz ${b.tz} → ${a.tz}, page scale ${b.vv} → ${a.vv}`);
  }
  await page.evaluate(() => { const v = document.querySelector('#views [data-v="surface"]'); if (v) v.click(); });
  await s(900);

  /* 3. Time tray open: pinch on its header, its body, and straddling map and tray */
  await page.evaluate(() => { const d = document.querySelector('[data-dock="time"]'); if (d) d.click(); });
  await s(700);
  const t0 = await state();
  check('the Time tray opens', !!t0.tray && !!t0.head, t0.tray ? `tray at ${Math.round(t0.tray.t)} h ${Math.round(t0.tray.h)}` : 'no tray');
  if (t0.tray) {
    await mid(); b = await state();
    await pinch(flat(Math.round(b.head.l + 70), Math.round(b.head.cy), 50, 140)); a = await state();
    check('pinch on the tray header zooms the world, not the page', a.tz > b.tz && noPageZoom(b, a) && !!a.tray, `tz ${b.tz} → ${a.tz}, page scale ${b.vv} → ${a.vv}, tray open ${!!a.tray}`);

    await mid(); b = await state();
    await pinch(flat(Math.round(b.body.l + 0.5 * b.body.w), Math.round(b.body.t + 40), 50, 150)); a = await state();
    check('pinch on the tray body zooms the world, not the page', a.tz > b.tz && noPageZoom(b, a) && !!a.tray, `tz ${b.tz} → ${a.tz}, page scale ${b.vv} → ${a.vv}, tray open ${!!a.tray}`);

    /* one finger on the map above the tray, one on the tray header: the gesture is a pinch, not a tap or a scroll */
    await mid(); b = await state();
    const y1 = Math.round(b.tray.t - 40), y2 = Math.round(b.head.cy), xm = 195;
    const strad = (step, finger) => { const g = 50 + 90 * step / 6; return finger ? { x: xm + g / 2, y: y2, id: 2 } : { x: xm - g / 2, y: y1, id: 1 }; };
    await pinch(strad); a = await state();
    check('pinch with one finger on the map and one on the tray zooms the world, not the page', a.tz > b.tz && noPageZoom(b, a) && !!a.tray, `tz ${b.tz} → ${a.tz}, page scale ${b.vv} → ${a.vv}, tray open ${!!a.tray}`);
    check('no pinch selected a tile', JSON.stringify(a.probe) === JSON.stringify(b.probe), `probe ${JSON.stringify(b.probe)} → ${JSON.stringify(a.probe)}`);
  }

  log(pass + ' passed, ' + fail + ' failed');
};
