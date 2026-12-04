// Static server + browser runner for the PHONE-FIT-001 checks.
// env: BROWSER=chromium|webkit W=390 H=844 DESC=... ;
// PF-F06: exit 0 only when every check passed; 1 when anything failed; 2 when any mandatory check was INCONCLUSIVE
// (not reproduced is not fixed, and not executed is not passed).
const http = require('http'), fs = require('fs'), path = require('path');
const pw = require('playwright');
const root = path.resolve(__dirname, '../../..');
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(root, p);
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'application/octet-stream' }); r.end(d); });
});
srv.listen(0, async () => {
  const port = srv.address().port;
  const browserName = process.env.BROWSER || 'chromium';
  const W = +(process.env.W || 390), H = +(process.env.H || 844);
  let b;
  try { b = await pw[browserName].launch(process.env.CHROME_PATH && browserName === 'chromium' ? { executablePath: process.env.CHROME_PATH } : {}); }
  catch (e) { console.log(`runner could not start ${browserName} (infrastructure): ${String(e && e.message || e).split('\n')[0]}`); srv.close(); process.exit(2); }
  const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: W < 700, deviceScaleFactor: 2, userAgent: browserName === 'webkit' ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' : undefined });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load/.test(m.text())) errs.push('console: ' + m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await page.goto(`http://localhost:${port}/?nostart`);
  const lines = [];
  const log = (...a) => { const l = a.map(String).join(' '); lines.push(l); console.log(l); };
  let result = null, err = null;
  try { result = await require('./check-phone-fit.js')(page, log, { W, H, browser: browserName }); } catch (e) { err = e; console.log('TEST ERROR', e); }
  console.log('page errors:', errs.length ? errs.slice(0, 5).join(' | ') : 'none');
  const passed = result ? result.passed : lines.filter(l => l.startsWith('PASS ')).length;
  const failed = (result ? result.failed : lines.filter(l => l.startsWith('FAIL ')).length) + (err ? 1 : 0) + (errs.length ? 1 : 0);
  const inconclusive = result ? (result.inconclusive || 0) : lines.filter(l => l.startsWith('INCONCLUSIVE ')).length;
  const disposition = failed ? 'FAILED' : inconclusive ? 'INCOMPLETE' : 'ok';
  console.log(`runner ${browserName} ${W}x${H}: ${passed} passed, ${failed} failed, ${inconclusive} inconclusive — ${disposition}`);
  await b.close(); srv.close();
  process.exit(failed ? 1 : inconclusive ? 2 : 0);
});
