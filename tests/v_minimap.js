// The minimap: tapping it from the globe or the map flies there and the map still draws (bug found by Brendan: from the globe it locked on a black screen)
const { openTray } = require('./trays.js');
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };
  await s(6000); await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
  const lit = () => page.evaluate(() => { const c = document.getElementById('map'), g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data; let n = 0, lit = 0; for (let i = 0; i < d.length; i += 4 * 97) { n++; if (d[i] + d[i + 1] + d[i + 2] > 40) lit++; } return { frac: lit / n, view: __sys().view, z: __cam.z, tz: __cam.tz, cx: __cam.cx }; });
  for (const start of ['globe', 'surface']) {
    await openTray(page, 'atlas');
    await page.evaluate(v => document.querySelector(`#views [data-v="${v}"]`).click(), start); await s(800);
    const before = await page.evaluate(() => __sys().view);
    const box = await page.evaluate(() => { const r = document.getElementById('minimap').getBoundingClientRect(); return { x: r.left + r.width * 0.3, y: r.top + r.height * 0.5, shown: !document.getElementById('minimap').hidden && r.width > 0 }; });
    if (!box.shown) { check(`minimap shown in the ${start} view`, false, before); continue; }
    await page.mouse.click(box.x, box.y); await s(1500);
    const r = await lit();
    check(`Tapping the minimap from the ${before} view flies to the map and it still draws`, r.view === 'surface' && Number.isFinite(r.z) && Number.isFinite(r.tz) && Number.isFinite(r.cx) && r.frac > 0.5, JSON.stringify(r));
  }
  await page.screenshot({ path: '/tmp/minimap.png' });
  log(pass + ' passed, ' + fail + ' failed');
};
