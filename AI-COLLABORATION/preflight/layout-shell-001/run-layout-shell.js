// LAYOUT-SHELL-001 — matrix runner and planted-control sweep (DIR-D169, correction round r2 / LS-H09).
//
// Matrix (default): Chromium at the widths S-01 names, WebKit at 430, Chromium 1400 for S-11.
//   0 every applicable assertion passed · 1 something failed · 2 not green (inconclusive or a browser that would not start)
//
// Control sweep (CONTROLS=1): the clean case, then one run per planted control. Credit (LS-H09):
//   WITHHELD  the clean twin does not pass the target assertion on this build — nothing can be credited
//   EARNED    clean passes, the planted run fails the same assertion, the plant installed, and both runs are clean
//   MISSED    clean passes and the plant does not bite — a harness defect
//   INVALID   the plant did not install, the assertion is missing, or a page error / infrastructure failure voided the run
// A page error voids credit in both directions. The sweep exits 1 when any control is MISSED or INVALID: the round cannot
// be reported successful with mandatory controls unqualified.
//
// env: MATRIX=chromium:430x932,webkit:430x932   override the matrix
//      CONTROLS=1 PLANTS=cancelacts,interceptor  the sweep (default: every registered plant)
//      W/H with CONTROLS=1                        the viewport the sweep runs at (default 430x932)
//      LOGDIR=<dir>                              write one log per run, with a provenance header
//      FIXTURE=mature|barren|unclaimed           which A-4 world to load (default mature)
/* the four carried suites are S-10's subject; RUN_SUITES=1 runs them, the default matrix stays fast */
if (process.env.RUN_SUITES !== '1') process.env.SUITES = '0';
const http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process');
const pw = require('playwright');
const root = path.resolve(__dirname, '../../..');
const CHECK = path.join(__dirname, 'check-layout-shell.js');
const LOGDIR = process.env.LOGDIR || '';
/* DIR-D288: the caller's scope, if any. A planted run takes ITS OWN target: the old `||` kept the first plant's
   scope for every later plant in the sweep, so wrongfixture never ran S-02 and n09 never ran S-13. */
const USER_ONLY = process.env.ONLY || '';
const MATRIX = (process.env.MATRIX || 'chromium:360x740,chromium:390x844,chromium:400x850,chromium:412x915,chromium:430x932,webkit:430x932,chromium:1400x850').split(',').map(s => s.trim()).filter(Boolean);

/* each planted control names the assertion it must break; the clean twin must pass that same assertion for credit */
const TARGET = {
  panel: 'S-01.chrome',
  interceptor: 'S-01.grid',
  nocancel: 'S-01.armed',
  overlay70: 'S-02.floor',
  overlayplus: 'S-02.floor',
  deltashort: 'S-02.delta',
  twotrays: 'S-03.one',
  focuswrong: 'S-03.focus',
  noop: 'S-04.time',
  whywrong: 'S-04.journal',
  whydead: 'S-04.journal',
  minimapwrong: 'S-04.atlas',
  initmissing: 'S-04.init',
  capmissing: 'S-04.gating',
  longpressdbl: 'S-05.longpress',
  pinchlayer: 'S-05.pinch',
  postpinch: 'S-05.pinch',
  secondcell: 'S-05.doubletap',
  dupact: 'S-05.tap',
  earlyguard: 'S-05.guard',
  nopan: 'S-05.drag',
  rewriteadvice: 'S-05.norewrite',
  movedock: 'S-06.stable',
  toolbarclip: 'S-06.toolbar',
  banneroverdock: 'S-07.place',
  jdup: 'S-07.copy',
  bannernel: 'S-07.expiry',
  thirdrefresh: 'S-08.refreshes',
  staleadvice: 'S-08.clearedByLoad',
  pathcount: 'S-09.paths',
  cancelacts: 'S-09.cancel',
  escapefail: 'S-09.escape',
  notrap: 'S-09.trap',
  rngtray: 'S-10.containment',
  energygrant: 'S-10.containment',
  a3false: 'S-11.baseline.clockRowH',
  wrongfixture: 'S-02.matched',
  n09: 'S-13.region.status'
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

function sha(file) { try { return cp.execSync(`git hash-object "${file}"`, { cwd: root, encoding: 'utf8' }).trim().slice(0, 12); } catch (e) { return 'unknown'; } }
function head() { try { return cp.execSync('git rev-parse --short HEAD', { cwd: root, encoding: 'utf8' }).trim(); } catch (e) { return 'unknown'; } }
const HARNESS = { file: sha(CHECK), runner: sha(__filename), head: head(), fixture: process.env.FIXTURE || 'mature' };

async function runOne(base, browserName, W, H, plant, fixtureName) {
  process.env.PLANT = plant || ''; process.env.W = String(W); process.env.H = String(H); process.env.BROWSER = browserName;
  process.env.FIXTURE = fixtureName || process.env.FIXTURE || 'mature';
  process.env.ONLY = USER_ONLY ? USER_ONLY : (plant ? (TARGET[plant] || '') : '');
  try { delete require.cache[require.resolve(CHECK)]; } catch (e) {}
  let b, out = { browser: browserName, W, H, plant: plant || null, passed: 0, failed: 0, inconclusive: 0, notApplicable: 0, assertions: {}, lines: [], code: 2, disposition: 'not run', pageErrors: 0, version: 'unknown' };
  try { b = await pw[browserName].launch({}); }
  catch (e) { out.disposition = 'infrastructure: ' + String(e && e.message || e).split('\n')[0]; return out; }
  try { out.version = b.version(); } catch (e) {}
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
  try { result = await require(CHECK)(page, log, { W, H, browser: browserName, build: out.version, fixture: process.env.FIXTURE || 'mature' }); }
  catch (e) { thrown = e; console.log('TEST ERROR', e); }
  if (result) {
    const st = result.statuses || {}, vals = Object.values(st);
    out.passed = vals.filter(v => v === 'PASS').length;
    out.failed = vals.filter(v => v === 'FAIL').length;
    out.inconclusive = vals.filter(v => v === 'INCONCLUSIVE').length;
    out.notApplicable = vals.filter(v => v === 'N/A').length;
    out.assertions = result.assertions || {}; out.statuses = st; out.plantInfo = result.plant || null;
  }
  out.pageErrors = errs.length;
  out.code = thrown || errs.length ? 1 : out.failed > 0 ? 1 : out.inconclusive > 0 ? 2 : 0;
  out.disposition = out.code === 0 ? 'ok' : out.code === 1 ? 'FAILED' : 'INCOMPLETE';
  if (process.env.CAPTURE === '1' && !thrown) { out.code = 0; out.disposition = 'captured'; }   // a capture run asserts nothing; it writes the baseline
  else if (out.passed === 0 && out.failed === 0 && out.inconclusive === 0 && out.notApplicable === 0) { out.code = 2; out.disposition = 'no result'; }
  await b.close();
  if (LOGDIR) {
    try {
      fs.mkdirSync(LOGDIR, { recursive: true });
      /* LS-H09: keep the round's logs beside the b5d96f3 ones, never instead of them */
      /* the scope and the allowlist mode belong in the name: without them a scoped or prod-mode run overwrote the
         full tests-mode log of the same viewport (this happened in r4 and lost the S-05 evidence) */
      const scope = process.env.ONLY ? '-only-' + process.env.ONLY.replace(/[^A-Za-z0-9]+/g, '+') : '';
      const allowMode = process.env.ALLOW_MODE ? '-allow-' + process.env.ALLOW_MODE : '';
      const nm = `r4-checks-${W}x${H}-${browserName}${scope}${allowMode}${process.env.FIXTURE && process.env.FIXTURE !== 'mature' ? '-' + process.env.FIXTURE : ''}${plant ? '-plant-' + plant : ''}${process.env.CAPTURE ? '-capture' : ''}.log`;
      const prov = ['# PROVENANCE',
        `# application_sha: ${HARNESS.head}`,
        `# harness_sha: check-layout-shell.js ${HARNESS.file}`,
        `# request_shape_sha: ${HARNESS.runner}`,
        `# command: ${process.env.LS_COMMAND || 'run-layout-shell.js'}`,
        `# browser: ${browserName} ${out.version}`,
        `# viewport: ${W}x${H} dpr 2`,
        `# fixture: ${process.env.FIXTURE || 'mature'}`,
        `# mutation: ${plant || 'none (clean twin)'}`,
        `# captured: ${new Date().toISOString()}`].join('\n');
      fs.writeFileSync(path.join(LOGDIR, nm), prov + '\n' + out.lines.join('\n') + `\npage errors: ${errs.length ? errs.slice(0, 4).join(' | ') : 'none'}\n`);
    } catch (e) {}
  }
  return out;
}

function statusOf(assertions, key) { const a = assertions && assertions[key]; return a ? (a.ok === true ? 'PASS' : a.ok === false ? 'FAIL' : 'INCONCLUSIVE') : 'MISSING'; }

async function main() {
  const base = `http://127.0.0.1:${srv.address().port}`;
  if (process.env.INSTALL_AUDIT === '1') {
    const W = +(process.env.W || 430), H = +(process.env.H || 932), browserName = process.env.BROWSER || 'chromium';
    const wanted = (process.env.PLANTS || Object.keys(TARGET).join(',')).split(',').map(s => s.trim()).filter(Boolean);
    let ok = 0, bad = [];
    for (const p of wanted) {
      const r = await runOne(base, browserName, W, H, p);
      const installed = !!(r.plantInfo && r.plantInfo.installed);
      if (installed) ok++; else bad.push(p);
      console.log(`  ${p.padEnd(16)} ${installed ? 'installed' : 'NOT INSTALLED'}  ${(r.plantInfo && r.plantInfo.note) || ''}`);
    }
    console.log(`
INSTALL AUDIT: ${ok}/${wanted.length} installed${bad.length ? ' · not installed: ' + bad.join(', ') : ''}`);
    srv.close();
    process.exit(bad.length ? 1 : 0);
  }
  if (process.env.CONTROLS === '1') {
    const W = +(process.env.W || 430), H = +(process.env.H || 932), browserName = process.env.BROWSER || 'chromium';
    const wanted = (process.env.PLANTS || Object.keys(TARGET).join(',')).split(',').map(s => s.trim()).filter(Boolean);
    const clean = await runOne(base, browserName, W, H, null);
    console.log(`clean ${browserName} ${W}x${H}: ${clean.passed} passed, ${clean.failed} failed, ${clean.inconclusive} inconclusive, ${clean.pageErrors} page errors — ${clean.disposition}`);
    const rows = [];
    for (const p of wanted) {
      const key = TARGET[p];
      const pl = await runOne(base, browserName, W, H, p);
      const c = statusOf(clean.assertions, key), t = statusOf(pl.assertions, key);
      const installed = !!(pl.plantInfo && pl.plantInfo.installed);
      let credit;
      if (key === undefined || c === 'MISSING' || t === 'MISSING') credit = 'INVALID';                 // the assertion ids do not line up: a harness defect
      else if (clean.disposition.startsWith('infrastructure') || pl.disposition.startsWith('infrastructure')) credit = 'INVALID';
      else if (c !== 'PASS') credit = 'WITHHELD';                                                      // the clean twin is not green on this build, so nothing can be credited
      else if (clean.pageErrors || pl.pageErrors) credit = 'INVALID';                                  // page errors void credit in both directions
      else if (!installed) credit = 'INVALID';                                                         // the clean twin is green but the plant never installed
      else if (t === 'FAIL') credit = 'EARNED';
      else credit = 'MISSED';                                                                          // the plant installed and did not bite
      rows.push({ plant: p, assertion: key || null, clean: c, planted: t, installed, pageErrors: clean.pageErrors + pl.pageErrors, credit, note: (pl.plantInfo && pl.plantInfo.note) || null });
      console.log(`  ${p.padEnd(16)} ${String(key).padEnd(18)} clean ${c.padEnd(12)} planted ${t.padEnd(12)} ${credit}${installed ? '' : '  (not installed)'}`);
    }
    const earned = rows.filter(r => r.credit === 'EARNED').length, missed = rows.filter(r => r.credit === 'MISSED').length;
    const invalid = rows.filter(r => r.credit === 'INVALID').length, withheld = rows.filter(r => r.credit === 'WITHHELD').length;
    console.log(`\nCONTROL SUMMARY: ${earned} earned, ${missed} missed, ${withheld} withheld, ${invalid} invalid`);
    const withheldPlants = rows.filter(r => r.credit === 'WITHHELD');
    if (withheldPlants.length) console.log(`withheld (clean twin not green on this build, so the plant cannot be credited): ${withheldPlants.map(r => r.plant).join(', ')}`);
    console.log(rows.map(r => `${r.plant}\t${r.assertion}\t${r.clean}\t${r.planted}\t${r.credit}\t${r.note || ''}`).join('\n'));
    srv.close();
    process.exit(missed || invalid ? 1 : 0);   // a plant that does not bite, or one that never installed, is a harness defect
  }
  const results = [];
  for (const spec of MATRIX) {
    const [browserName, rest] = spec.split(':');
    const [size, fx] = rest.split('@');
    const [W, H] = size.split('x').map(Number);
    const r = await runOne(base, browserName, W, H, null, fx);
    results.push(r);
    console.log(`runner ${spec}: ${r.passed} passed, ${r.failed} failed, ${r.inconclusive} inconclusive, ${r.notApplicable} n/a — ${r.disposition}${r.pageErrors ? ' (page errors: ' + r.pageErrors + ')' : ''}`);
  }
  const worst = results.some(r => r.code === 1) ? 1 : results.some(r => r.code === 2) ? 2 : 0;
  console.log('\nMATRIX SUMMARY');
  console.log(`  provenance: app ${HARNESS.head} · harness ${HARNESS.file} · fixture ${HARNESS.fixture}`);
  for (const r of results) console.log(`  ${(r.browser + ':' + r.W + 'x' + r.H).padEnd(18)} ${String(r.passed).padStart(2)} passed ${String(r.failed).padStart(2)} failed ${String(r.inconclusive).padStart(2)} inconclusive ${String(r.notApplicable).padStart(2)} n/a  ${r.disposition}`);
  console.log(`MATRIX ${worst === 0 ? 'ok' : worst === 1 ? 'FAILED' : 'INCOMPLETE'} (exit ${worst})`);
  srv.close();
  process.exit(worst);
}

srv.listen(0, () => main());
