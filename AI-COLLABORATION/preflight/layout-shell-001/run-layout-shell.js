// LAYOUT-SHELL-001 — matrix runner and planted-control sweep (DIR-D169).
//
// Matrix (default): run check-layout-shell.js at the widths S-01 names, in Chromium and at 430 in WebKit, plus 1400 for S-11.
//   0 every applicable assertion passed · 1 something failed · 2 not green (inconclusive or a browser that would not start)
//
// Control sweep (CONTROLS=1): run the clean case, then one run per planted control, and credit a control only when the clean
// twin PASSES the named assertion and the planted run FAILS it. A pair where the clean twin does not pass is reported as
// WITHHELD (nothing earns credit on a build where the requirement is already unmet). A pair where the plant does not bite is
// reported as MISSED — that is a harness defect.
//
// env: MATRIX=chromium:430x932,webkit:430x932   override the matrix
//      CONTROLS=1 PLANTS=panel,interceptor    the sweep (default: every registered plant)
//      W/H with CONTROLS=1                    the viewport the sweep runs at (default 430x932)
//      LOGDIR=<dir>                           write one log per run
/* the four carried suites are S-10's subject; RUN_SUITES=1 runs them, the default matrix stays fast */
if (process.env.RUN_SUITES !== '1') process.env.SUITES = '0';
const http = require('http'), fs = require('fs'), path = require('path');
const pw = require('playwright');
const root = path.resolve(__dirname, '../../..');
const CHECK = path.join(__dirname, 'check-layout-shell.js');
const LOGDIR = process.env.LOGDIR || '';
const MATRIX = (process.env.MATRIX || 'chromium:360x740,chromium:390x844,chromium:400x850,chromium:412x915,chromium:430x932,webkit:430x932,chromium:1400x850').split(',').map(s => s.trim()).filter(Boolean);

/* each planted control names the assertion it must break; the clean twin must pass that same assertion for credit */
const TARGET = {
  panel: 'S-01.chrome',
  interceptor: 'S-01.grid',
  overlay70: 'S-02.floor',
  overlayplus: 'S-02.floor',
  twotrays: 'S-03.one',
  pinchlayer: 'S-05.pinch',
  postpinch: 'S-05.pinch',
  secondcell: 'S-05.doubletap',
  dupact: 'S-05.tap',
  earlyguard: 'S-05.guard',
  movedock: 'S-06.stable',
  banneroverdock: 'S-07.place',
  thirdrefresh: 'S-08.direct',
  staleadvice: 'S-08.clear',
  jdup: 'S-07.copy',
  bannernel: 'S-07.expiry',
  focuswrong: 'S-03.focus',
  notrap: 'S-09.trap',
  cancelacts: 'S-09.cancel',
  escapefail: 'S-09.escape',
  noop: 'S-04.oracles',
  whywrong: 'S-04.journal',
  minimapwrong: 'S-04.atlas',
  capmissing: 'S-04.oracles',
  initmissing: 'S-04.init',
  rngtray: 'S-10.containment',
  toolbarclip: 'S-06.toolbar',
  a3false: 'S-11.clockRowH',
  longpressdbl: 'S-04.longpress',
  nocancel: 'S-01.armed',
  nopan: 'S-05.drag',
  rewriteadvice: 'S-05.norewrite'
};

const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(root, p);
  fs.readFile(f, (e, d) => {
    if (e) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'application/octet-stream' });
    r.end(d);
  });
});

async function runOne(base, browserName, W, H, plant) {
  /* the check reads PLANT/W/H at module load: refresh both, and its module, for every run */
  process.env.PLANT = plant || ''; process.env.W = String(W); process.env.H = String(H); process.env.BROWSER = browserName;
  try { delete require.cache[require.resolve(CHECK)]; } catch (e) {}
  let b, out = { browser: browserName, W, H, plant: plant || null, passed: 0, failed: 0, inconclusive: 0, notApplicable: 0, assertions: {}, lines: [], code: 2, disposition: 'not run' };
  try { b = await pw[browserName].launch({}); }
  catch (e) { out.disposition = 'infrastructure: ' + String(e && e.message || e).split('\n')[0]; return out; }
  const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: W < 700, deviceScaleFactor: 2,
    userAgent: browserName === 'webkit' ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' : undefined });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load/.test(m.text())) errs.push('console: ' + m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await page.goto(`${base}/?nostart`);
  const log = (...a) => { const l = a.map(String).join(' '); out.lines.push(l); if (process.env.VERBOSE) console.log(`[${browserName} ${W}x${H}${plant ? ' plant=' + plant : ''}] ${l}`); };
  let result = null, thrown = null;
  try { result = await require(CHECK)(page, log, { W, H, browser: browserName }); }
  catch (e) { thrown = e; console.log('TEST ERROR', e); }
  if (result) {
    const st = result.statuses || {}, vals = Object.values(st);
    out.passed = vals.filter(v => v === 'PASS').length;
    out.failed = vals.filter(v => v === 'FAIL').length;
    out.inconclusive = vals.filter(v => v === 'INCONCLUSIVE').length;
    out.notApplicable = vals.filter(v => v === 'N/A').length;
    out.assertions = result.assertions || {}; out.statuses = st;
  }
  out.pageErrors = errs.length;
  out.code = thrown || errs.length ? 1 : out.failed > 0 ? 1 : out.inconclusive > 0 ? 2 : 0;
  out.disposition = out.code === 0 ? 'ok' : out.code === 1 ? 'FAILED' : 'INCOMPLETE';
  if (out.failed === 0 && out.inconclusive === 0 && out.passed === 0) out.code = 2, out.disposition = 'no result';
  await b.close();
  if (LOGDIR) {
    try {
      fs.mkdirSync(LOGDIR, { recursive: true });
      const nm = `checks-${W}x${H}-${browserName}${plant ? '-plant-' + plant : ''}${process.env.CAPTURE ? '-capture' : ''}.log`;
      fs.writeFileSync(path.join(LOGDIR, nm), out.lines.join('\n') + `\npage errors: ${errs.length ? errs.slice(0, 4).join(' | ') : 'none'}\n`);
    } catch (e) {}
  }
  return out;
}

function statusOf(assertions, key) { const a = assertions && assertions[key]; return a ? (a.ok === true ? 'PASS' : a.ok === false ? 'FAIL' : 'INCONCLUSIVE') : 'MISSING'; }

async function main() {
  const base = `http://127.0.0.1:${srv.address().port}`;
  if (process.env.CONTROLS === '1') {
    const W = +(process.env.W || 430), H = +(process.env.H || 932), browserName = process.env.BROWSER || 'chromium';
    const wanted = (process.env.PLANTS || Object.keys(TARGET).join(',')).split(',').map(s => s.trim()).filter(Boolean);
    const clean = await runOne(base, browserName, W, H, null);
    console.log(`clean ${browserName} ${W}x${H}: ${clean.passed} passed, ${clean.failed} failed, ${clean.inconclusive} inconclusive — ${clean.disposition}`);
    const rows = [];
    for (const p of wanted) {
      const key = TARGET[p];
      const pl = await runOne(base, browserName, W, H, p);
      const c = statusOf(clean.assertions, key), t = statusOf(pl.assertions, key);
      const credit = c === 'PASS' && t === 'FAIL' ? 'EARNED' : c === 'PASS' && t === 'PASS' ? 'MISSED' : c === 'PASS' && t === 'INCONCLUSIVE' ? 'MISSED' : 'WITHHELD';
      rows.push({ plant: p, assertion: key, clean: c, planted: t, credit });
      console.log(`  ${p.padEnd(16)} ${key.padEnd(18)} clean ${c.padEnd(12)} planted ${t.padEnd(12)} ${credit}`);
    }
    const earned = rows.filter(r => r.credit === 'EARNED').length, missed = rows.filter(r => r.credit === 'MISSED').length;
    console.log(`\nCONTROL SUMMARY: ${earned} earned, ${missed} missed, ${rows.length - earned - missed} withheld (clean twin does not pass on this build)`);
    console.log(rows.map(r => `${r.plant}\t${r.assertion}\t${r.clean}\t${r.planted}\t${r.credit}`).join('\n'));
    srv.close();
    process.exit(missed ? 1 : 0);   // a plant that does not bite is a harness defect; withheld is not
  }
  const results = [];
  for (const spec of MATRIX) {
    const [browserName, size] = spec.split(':');
    const [W, H] = size.split('x').map(Number);
    const r = await runOne(base, browserName, W, H, null);
    results.push(r);
    console.log(`runner ${spec}: ${r.passed} passed, ${r.failed} failed, ${r.inconclusive} inconclusive, ${r.notApplicable} n/a — ${r.disposition}${r.pageErrors ? ' (page errors: ' + r.pageErrors + ')' : ''}`);
  }
  const worst = results.some(r => r.code === 1) ? 1 : results.some(r => r.code === 2) ? 2 : 0;
  console.log('\nMATRIX SUMMARY');
  for (const r of results) console.log(`  ${(r.browser + ':' + r.W + 'x' + r.H).padEnd(18)} ${String(r.passed).padStart(2)} passed ${String(r.failed).padStart(2)} failed ${String(r.inconclusive).padStart(2)} inconclusive ${String(r.notApplicable).padStart(2)} n/a  ${r.disposition}`);
  console.log(`MATRIX ${worst === 0 ? 'ok' : worst === 1 ? 'FAILED' : 'INCOMPLETE'} (exit ${worst})`);
  srv.close();
  process.exit(worst);
}

srv.listen(0, () => main());
