// PF-A9: a ten-minute session with active interaction at 390×844. It taps the map, the tools, the clock,
// the views, the Next card's Why? and an organism card, and every half minute checks the phone invariants.
module.exports = async (page, log) => {
  const s = ms => page.waitForTimeout(ms);
  const mins = +(process.env.MINS || 10), W = 390, H = 844;
  const fs = require('fs'), path = require('path');
  const txt = fs.readFileSync(path.join(__dirname, '../../../tests/fixtures/living.s2w.txt'), 'utf8');
  let pass = 0, fail = 0, taps = 0, swipes = 0, errs = 0;
  page.on('pageerror', () => errs++);
  const check = (n, ok, d) => { ok ? pass++ : fail++; log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' — ' + d : ''}`); };
  const tap = async (x, y) => { await page.touchscreen.tap(x, y); taps++; await s(120); };
  const cdp = await page.context().newCDPSession(page);
  const swipe = async (x1, y1, x2, y2) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1 }] }); for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + (x2 - x1) * i / 8, y: y1 + (y2 - y1) * i / 8 }] }); await s(16); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); swipes++; await s(220); };
  const bands = () => page.evaluate(() => {
    const g = sel => { const e = document.querySelector(sel); if (!e || e.hidden || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return r.width && r.height ? { x: r.x, y: r.y, r: r.right, b: r.bottom } : null; };
    const t = g('.fr-time'), c = g('.fr-crumbs'), a = g('#advice'), v = g('#views'), z = g('.fr-right .camctl'), l = g('.fr-laybtn');
    const hs = [['crumbs', c], ['advice', a], ['views', v], ['zoom', z], ['layer', l]].filter(([, r]) => r);
    let hit = 0; for (let i = 0; i < hs.length; i++) for (let j = i + 1; j < hs.length; j++) { const A = hs[i][1], B = hs[j][1]; if (Math.min(A.r, B.r) - Math.max(A.x, B.x) > 2 && Math.min(A.b, B.b) - Math.max(A.y, B.y) > 2) hit++; }
    const conv = document.elementFromPoint(195, 240);
    return { h: t ? t.b - t.y : 0, overlaps: hit, conv: conv ? conv.id || String(conv.className) : null };
  });
  const whyBoth = () => page.evaluate(() => !!(document.querySelector('#advice .fr-advice-why') && document.querySelector('.fr-banner .fr-why') || document.querySelector('#advice .fr-advice-why')));
  await s(4000);
  await page.evaluate(async t => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const o = await Saves.open(t); Saves.apply(o, 'fixture'); const p = document.getElementById('play'); if (p.getAttribute('aria-pressed') === 'true') p.click(); }, txt);
  await s(1000);
  const t0 = Date.now(), rounds = mins * 2;
  for (let i = 0; i < rounds; i++) {
    try {
      await page.evaluate(() => { const b = document.querySelector('.fr-tool[data-ftool="inspect"]'); if (b) b.click(); });
      await page.evaluate(() => { const b = document.querySelector('#views [data-v="surface"]'); if (b) b.click(); });
      await s(250);
      const x = 220 + (i * 13) % 70, y = 285 + (i * 7) % 45;
      await tap(x, y);
      // rail: open, swipe inside it, close
      await page.evaluate(() => { const st = document.getElementById('stage'), t = document.querySelector('.fr-railtoggle'); if (!st.classList.contains('rail-open')) t.click(); });
      await s(350); await swipe(30, 320, 30, 220);
      await page.evaluate(() => { const t = document.querySelector('.fr-railtoggle'); if (document.getElementById('stage').classList.contains('rail-open')) t.click(); });
      await s(250);
      // an organism card: open, swipe it, close
      const card = await page.evaluate(n => { const a = __planet.animals[n % Math.max(1, __planet.animals.length)]; if (!a) return null; __openOrg(a.id); return true; }, i);
      if (card) { await s(500); const r = await page.evaluate(() => { const c = document.getElementById('orgcard'); const p = c.closest('.probe') || c.parentElement; const q = c.getBoundingClientRect(); return { x: q.x + 20, y: q.y + 40, b: q.bottom, scroll: p.scrollHeight > p.clientHeight + 4 }; }); if (r.scroll) await swipe(r.x, r.b - 40, r.x, r.y, 8); await page.evaluate(() => { const b = document.querySelector('#orgcard [data-oc="close"]'); if (b) b.click(); }); }
      // clock fold/expand and a speed/Deep-time tap
      const tc = await page.evaluate(() => { const t = document.querySelector('.fr-tc'), q = t.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2, c: document.getElementById('stage').classList.contains('time-collapsed') }; });
      await tap(tc.x, tc.y); await s(250);
      if (i % 3 === 0) { const d = await page.evaluate(() => { const x = document.querySelector('.fr-dt').getBoundingClientRect(); return { x: x.x + x.width / 2, y: x.y + x.height / 2 }; }); await tap(d.x, d.y); }
      if (i % 5 === 0) { const text = 'The global temperature of the planet has increased to ' + (22 + i / 10).toFixed(1) + ' °C'; await page.evaluate(t => window.__banner(t, 'warm'), text); await s(450); try { await page.locator('.fr-banner .fr-why').first().tap({ timeout: 2500 }); await s(250); await page.evaluate(() => { const o = document.querySelector('.st-why'); if (o) o.hidden = true; }); } catch (e) {} }
      if (i % 2 === 1) {
        const b = await bands();
        const opened = await page.evaluate(() => document.querySelector('#advice').classList.contains('open') || !document.querySelector('.fr-sheet').hidden);
        check(`minute ${(i / 2 + 0.5).toFixed(1)}: no band intersections and the map is reachable`, (b.overlaps === 0 && b.conv === 'map') || opened, JSON.stringify({ ...b, opened }));
        check(`minute ${(i / 2 + 0.5).toFixed(1)}: the Next card keeps its Why?`, await whyBoth());
      }
    } catch (e) { fail++; log('FAIL round ' + i + ' — ' + String(e && e.message || e)); }
    await s(Math.max(600, 30000 - (Date.now() - t0) % 30000));
  }
  check('PF-A9 the whole session ran without a page error', errs === 0, `${errs} page errors, ${taps} taps, ${swipes} swipes, ${Math.round((Date.now() - t0) / 1000)} s`);
  check('PF-A9 the session lasted ten minutes or more', Date.now() - t0 >= mins * 60000 - 2000, `${Math.round((Date.now() - t0) / 1000)} s`);
  log(`PHONE-FIT active session: ${pass} passed, ${fail} failed`);
  return { passed: pass, failed: fail };
};
