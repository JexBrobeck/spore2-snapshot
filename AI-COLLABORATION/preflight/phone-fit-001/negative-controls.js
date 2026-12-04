// Negative controls: run this against the BASE checkout, not the candidate.
//   GAME_ROOT=/path/to/base NODE_PATH=... CHROME_PATH=... bun negative-controls.js
// Each line prints BUG REPRODUCED (the check would fail on base) or NOT REPRODUCED (record INCONCLUSIVE, never tune).
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = process.env.GAME_ROOT || path.resolve(__dirname, '../../..');
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(root, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'application/octet-stream' }); r.end(d); }); });
srv.listen(0, async () => {
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const page = await ctx.newPage(); const s = ms => page.waitForTimeout(ms); const cdp = await ctx.newCDPSession(page);
  await page.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await page.goto(`http://localhost:${srv.address().port}/?nostart`); await s(4000);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const p = document.getElementById('play'); if (p.getAttribute('aria-pressed') === 'true') p.click(); });
  const txt = fs.readFileSync(path.join(root, 'tests/fixtures/living.s2w.txt'), 'utf8');
  await page.evaluate(async t => { const o = await Saves.open(t); Saves.apply(o, 'fixture'); }, txt); await s(900);
  const say = (k, v) => console.log((v ? 'BUG REPRODUCED ' : 'NOT REPRODUCED ') + k + ' — ' + JSON.stringify(v));
  say('PF-A1 Next card Why? absent', await page.evaluate(() => !document.querySelector('#advice .fr-advice-why')));
  await page.evaluate(() => __openOrg(__planet.animals[0].id)); await s(600);
  say('PF-A5 card actions off screen', await page.evaluate(() => { const c = document.getElementById('orgcard'), b = c.querySelector('[data-oc="close"]'); if (!b) return 'no card'; const r = b.getBoundingClientRect(); return !(r.top >= 0 && r.bottom <= innerHeight && r.height > 0); }));
  say('PF-A11 invisible camera column', await page.evaluate(() => { const e = document.elementFromPoint(300, 300); return e ? (e.className || e.id || e.tagName) : null; }));
  say('PF-A14 Tools toggle covered', await page.evaluate(() => { const st = document.getElementById('stage'), t = document.querySelector('.fr-railtoggle'); if (!st.classList.contains('rail-open')) t.click(); const r = t.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { cover: e ? e.className : null, covered: !(e && (e === t || t.contains(e))) }; }));
  say('PF-A4 toolbar past its clip', await page.evaluate(() => { const t = document.querySelector('.fr-tools'), r = t.getBoundingClientRect(); return { bottom: r.bottom, toggleTop: document.querySelector('.fr-railtoggle').getBoundingClientRect().top, beyond: r.bottom > document.querySelector('.fr-railtoggle').getBoundingClientRect().top }; }));
  await page.evaluate(() => { const b = document.querySelector('.fr-railtoggle'); if (document.getElementById('stage').classList.contains('rail-open')) b.click(); const c = document.querySelector('#orgcard [data-oc="close"]'); if (c) c.click(); const v = document.querySelector('#views [data-v="surface"]'); if (v) v.click(); const i = document.querySelector('.fr-tool[data-ftool="inspect"]'); if (i) i.click(); });
  await s(900);
  const before = await page.evaluate(() => Saves.hash(Saves.snapshot()));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 560 }] });
  for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200, y: 560 - 60 * i / 8 }] }); await s(16); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await s(700);
  const d = await page.evaluate(() => ({ card: !!document.querySelector('#orgcard:not([hidden])'), probe: !!document.querySelector('#probe [data-org]') }));
  d.same = before === await page.evaluate(() => Saves.hash(Saves.snapshot()));
  say('PF-A10 drag opens no card', !(d.card || d.probe) && d.same ? false : true);
  await b.close(); srv.close();
});
