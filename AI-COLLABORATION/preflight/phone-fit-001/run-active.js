const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '../../..');
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(root, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'application/octet-stream' }); r.end(d); }); });
srv.listen(0, async () => {
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await page.goto(`http://localhost:${srv.address().port}/?nostart`);
  const lines = [], log = (...a) => { const l = a.map(String).join(' '); lines.push(l); console.log(l); };
  let res = null, err = null;
  try { res = await require('./active-run.js')(page, log); } catch (e) { err = e; console.log('TEST ERROR', e); }
  console.log('page errors:', errs.length ? errs.slice(0, 5).join(' | ') : 'none');
  const ok = !err && !errs.length && res && res.failed === 0;
  console.log(`active run: ${res ? res.passed : 0} passed, ${res ? res.failed : 1} failed — ${ok ? 'ok' : 'FAILED'}`);
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
});
