// Base negative for PF-A15 (run from a 61b09cd worktree with `bun tests/serve.js probe-base-a15.js`).
// Holds Pause for 600 ms and counts timer writes in the clock row; base has no window.__fingerBusy.
module.exports = async (page, log) => {
  const s = ms => page.waitForTimeout(ms);
  const cdp = await page.context().newCDPSession(page);
  await s(3500);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') !== 'true') pl.click(); });
  await s(400);
  const r = await page.evaluate(() => { const p = document.getElementById('play'), q = p.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x, y: r.y }] });
  await s(60);
  await page.evaluate(() => { const e = document.querySelector('.fr-time') || document.getElementById('play').parentNode; window.__bm = 0; window.__bo = new MutationObserver(l => { window.__bm += l.length; }); window.__bo.observe(e, { subtree: true, childList: true, characterData: true, attributes: true }); });
  await s(600);
  const out = await page.evaluate(() => { window.__bo.disconnect(); return { mutations: window.__bm, guard: typeof window.__fingerBusy }; });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  log('BASE-A15 ' + JSON.stringify(out));
};
