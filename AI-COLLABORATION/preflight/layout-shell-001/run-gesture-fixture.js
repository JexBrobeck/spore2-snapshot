// LAYOUT-SHELL-001 — gesture-driver qualification runner (LS-H04, DIR-D172 §3; DIR-D175 §3).
//
// Matrix: the tests-only fixture at Chromium 430x932 and WebKit 430x932, through the shared oracles in ls-oracles.js.
// CONTROLS=1: the clean run, then one run per planted defect, credited only when the clean twin passes the same probe.
//
// Dispositions (LS-H09):
//   EARNED   the clean twin passes the probe and the planted run fails it, in a valid execution
//   MISSED   the clean twin passes and the plant does not discriminate (a harness defect)
//   WITHHELD the clean twin does not pass that probe on this engine (nothing can be credited)
//   INVALID  the plant did not install, the probe is missing, the page errored, or the browser would not start
//
// Exit 0 only when every probe passes on the clean Chromium run AND every plant is EARNED.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const pw = require('playwright');
const DIR = __dirname;
const CHECK = path.join(DIR, 'gesture-fixture-check.js');
const DRIVER = path.join(DIR, 'ls-gestures.js');
const ORACLES = path.join(DIR, 'ls-oracles.js');
const FIXTURE = 'gesture-fixture.html';
const TARGET = require(CHECK).TARGET;
const LOGDIR = process.env.LOGDIR || '';
const ROUND = process.env.ROUND || 'r3';

const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 12);
const HARNESS = { check: sha(CHECK), driver: sha(DRIVER), oracles: sha(ORACLES), fixture: sha(path.join(DIR, FIXTURE)) };

const MIME = f => f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'application/octet-stream';
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/' + FIXTURE;
  const f = path.join(DIR, p);
  if (!f.startsWith(DIR)) { r.writeHead(403); r.end(); return; }
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME(f) }); r.end(d); });
});

async function runOne(base, browserName, W, H, plant, which) {
  const out = { browser: browserName, W, H, plant: plant || null, which: which || 'clean', passed: 0, failed: 0, inconclusive: 0, notApplicable: 0,
    assertions: {}, statuses: {}, lines: [], pageErrors: [], installed: null, note: null, disposition: 'not run', code: 2 };
  const log = (...a) => { const l = a.map(String).join(' '); out.lines.push(l); if (process.env.VERBOSE) console.log(`[${browserName} ${W}x${H}${plant ? ' plant=' + plant : ''}] ${l}`); };
  let b;
  try { b = await pw[browserName].launch({}); }
  catch (e) { out.disposition = 'INVALID: browser would not start — ' + String(e && e.message || e).split('\n')[0]; return out; }
  const version = b.version();
  const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 2,
    userAgent: browserName === 'webkit' ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' : undefined });
  const page = await ctx.newPage();
  page.on('pageerror', e => out.pageErrors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') out.pageErrors.push('console: ' + m.text()); });
  log(`# PROVENANCE ${JSON.stringify({ round: ROUND, fixture: FIXTURE, harness: HARNESS, browser: browserName, browserVersion: version, viewport: W + 'x' + H, dpr: 2, plant: plant || null, which: out.which, runtime: 'bun ' + (process.versions.bun || '') + ' + playwright ' + (() => { try { return require('playwright/package.json').version; } catch (e) { return 'unknown'; } })(), command: 'bun AI-COLLABORATION/preflight/layout-shell-001/run-gesture-fixture.js' })}`);
  try {
    await page.goto(`${base}/${FIXTURE}`, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    if (plant) {
      const inst = await require(CHECK).install(page, plant);
      out.installed = inst.installed; out.note = inst.note;
      log(`PLANT ${plant} installed=${inst.installed} — ${inst.note}`);
      if (!inst.installed) { out.disposition = 'INVALID: plant did not install'; await b.close(); return out; }
      await page.waitForTimeout(120);
    }
    const res = await require(CHECK)(page, log, { browser: browserName, W, H });
    out.assertions = res.assertions; out.statuses = res.statuses;
    out.passed = res.passed; out.inconclusive = res.inconclusive; out.notApplicable = res.notApplicable;
    out.failed = Object.values(res.assertions).filter(a => a.ok === false).length;
  } catch (e) {
    log('TEST ERROR ' + String(e && e.stack || e).split('\n').slice(0, 3).join(' | '));
    out.disposition = 'INVALID: ' + String(e && e.message || e).split('\n')[0];
    await b.close();
    return out;
  }
  await b.close();
  const vals = Object.values(out.statuses);
  out.code = out.pageErrors.length ? 1 : vals.includes('FAIL') ? 1 : vals.includes('INCONCLUSIVE') || vals.includes('MISSING') ? 2 : 0;
  out.disposition = out.pageErrors.length ? 'INVALID: page errors — ' + out.pageErrors.slice(0, 2).join(' | ')
    : out.code === 1 ? 'FAILED' : out.code === 2 ? 'INCOMPLETE' : 'ok';
  log(`page errors: ${out.pageErrors.length ? out.pageErrors.slice(0, 3).join(' | ') : 'none'}`);
  log(`RESULT ${JSON.stringify({ which: out.which, plant: out.plant, statuses: out.statuses, pageErrors: out.pageErrors.length })}`);
  if (LOGDIR) {
    try {
      fs.mkdirSync(LOGDIR, { recursive: true });
      fs.writeFileSync(path.join(LOGDIR, `${ROUND}-gesture-${browserName}-${W}x${H}${plant ? '-plant-' + plant : ''}.log`), out.lines.join('\n') + '\n');
    } catch (e) {}
  }
  return out;
}

const statusOf = (assertions, key) => {
  const a = assertions && assertions[key];
  return a ? (a.ok === true ? 'PASS' : a.ok === false ? 'FAIL' : 'INCONCLUSIVE') : 'MISSING';
};

async function main() {
  const base = `http://127.0.0.1:${srv.address().port}`;
  const W = +(process.env.W || 430), H = +(process.env.H || 932);
  if (process.env.CONTROLS === '1') {
    const browserName = process.env.BROWSER || 'chromium';
    const wanted = (process.env.PLANTS || Object.keys(TARGET).join(',')).split(',').map(s => s.trim()).filter(Boolean);
    const clean = await runOne(base, browserName, W, H, null, 'clean');
    console.log(`clean ${browserName} ${W}x${H}: ${clean.passed} passed, ${clean.failed} failed, ${clean.inconclusive} inconclusive — ${clean.disposition}`);
    const rows = [];
    for (const p of wanted) {
      const key = TARGET[p];
      const pl = await runOne(base, browserName, W, H, p, 'planted');
      const c = statusOf(clean.assertions, key), t = statusOf(pl.assertions, key);
      let credit;
      if (!key || c === 'MISSING' || t === 'MISSING') credit = 'INVALID';
      else if (pl.installed === false || /INVALID/.test(pl.disposition)) credit = 'INVALID';
      else if (c !== 'PASS') credit = 'WITHHELD';
      else if (t === 'FAIL') credit = 'EARNED';
      else credit = 'MISSED';
      rows.push({ plant: p, assertion: key || '(unmapped)', clean: c, planted: t, credit, note: pl.note || null });
      console.log(`  ${p.padEnd(14)} ${(key || '?').padEnd(14)} clean ${c.padEnd(12)} planted ${t.padEnd(12)} ${credit}`);
    }
    const earned = rows.filter(r => r.credit === 'EARNED').length;
    const missed = rows.filter(r => r.credit === 'MISSED').length;
    const invalid = rows.filter(r => r.credit === 'INVALID').length;
    const withheld = rows.filter(r => r.credit === 'WITHHELD').length;
    console.log(`\nCONTROL SUMMARY: ${earned} earned, ${missed} missed, ${withheld} withheld, ${invalid} invalid`);
    console.log(rows.map(r => `${r.plant}\t${r.assertion}\t${r.clean}\t${r.planted}\t${r.credit}`).join('\n'));
    const cleanOk = clean.code === 0;
    console.log(`\nQUALIFICATION ${cleanOk && missed === 0 && invalid === 0 ? 'ok' : 'FAILED'} (clean ${clean.code === 0 ? 'green' : 'not green'}, exit ${cleanOk && missed === 0 && invalid === 0 ? 0 : 1})`);
    srv.close();
    process.exit(cleanOk && missed === 0 && invalid === 0 ? 0 : 1);
  }
  const results = [];
  for (const browserName of ['chromium', 'webkit']) {
    const r = await runOne(base, browserName, W, H, null, 'clean');
    results.push(r);
    console.log(`runner ${browserName}: ${r.passed} passed, ${r.failed} failed, ${r.inconclusive} inconclusive — ${r.disposition}`);
  }
  const worst = results.some(r => r.code === 1) ? 1 : results.some(r => r.code === 2) ? 2 : 0;
  console.log('\nGESTURE MATRIX');
  for (const r of results) console.log(`  ${r.browser.padEnd(9)} ${String(r.passed).padStart(2)} passed ${String(r.failed).padStart(2)} failed ${String(r.inconclusive).padStart(2)} inconclusive  ${r.disposition}`);
  console.log(`GESTURE ${worst === 0 ? 'ok' : worst === 1 ? 'FAILED' : 'INCOMPLETE'} (exit ${worst})`);
  srv.close();
  process.exit(worst);
}

srv.listen(0, '127.0.0.1', () => main());
