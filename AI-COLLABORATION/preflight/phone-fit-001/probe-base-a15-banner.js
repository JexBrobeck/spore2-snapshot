// Base negative for PF-A15/D: with no fingerBusy guard a banner is removed at 5.2 s under a held touch.
module.exports = async (page, log) => {
  const s = ms => page.waitForTimeout(ms);
  const cdp = await page.context().newCDPSession(page);
  await s(3200);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') !== 'true') pl.click(); window.__banner('A held banner test', 'cool'); });
  await s(700);
  const l = await page.evaluate(() => { const b = [...document.querySelectorAll('.fr-banner')].find(x => x.getClientRects().length); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + Math.min(20, r.height / 2) }; });
  if (!l) { log('BASE-A15-BANNER {"missing":true}'); return; }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [l] });
  await s(5600);
  const alive = await page.evaluate(() => !!([...document.querySelectorAll('.fr-banner')].find(x => x.getClientRects().length)));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  log('BASE-A15-BANNER ' + JSON.stringify({ aliveUnderHold: alive, guard: await page.evaluate(() => typeof window.__fingerBusy) }));
};
