// Build 54, step 2 of 2 (after make_fixtures.js): each grown planet is put into a whole game on the page, run one year there (so its roaming
// creatures exist too), and written as a world file in the build 53 format: tests/fixtures/<name>.s2w.txt (S2W: text).
//   node tests/serve.js tests/wrap_fixtures.js        (reads /tmp/fxplanets/*.json.gz, or IN=<dir>)
const fs = require('fs'), path = require('path'), zlib = require('zlib');
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms)); await s(6000);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click(); });
  const IN = process.env.IN || '/tmp/fxplanets', names = fs.readdirSync(IN).filter(f => f.endsWith('.json.gz')).map(f => f.replace('.json.gz', '')).filter(n => !process.env.ONLY || process.env.ONLY.split(',').includes(n));
  let pass = 0, fail = 0;
  for (const n of names) {
    const text = zlib.gunzipSync(fs.readFileSync(path.join(IN, n + '.json.gz'))).toString(), info = JSON.parse(fs.readFileSync(path.join(IN, n + '.json'), 'utf8'));
    const r = await page.evaluate(async ({ text, n }) => {
      const snap = Saves.fromTree(JSON.parse(text), []);
      __restart(Object.assign({}, PlanetSim.DEFAULTS, snap.p));
      const g = Saves.snapshot(); g.system.bodies[g.cur].planet = snap; g.system.bodies[g.cur].roamer = null; g.year = snap.year; g.geoYears = snap.geoYears || 0; g.when = Date.parse('2026-11-26T12:00:00Z');
      const o = Saves.openObject(Saves.fromTree(JSON.parse(JSON.stringify(Saves.toTree(g))), []), 0); Saves.apply(o, n);
      __runSteps(48);
      const g2 = Saves.snapshot(); g2.when = Date.parse('2026-11-26T12:00:00Z'); const bytes = await Saves.encode(g2);
      let b = ''; for (let i = 0; i < bytes.length; i += 0x8000) b += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      return { b64: btoa(b), sum: Saves.summary(g2), hash: Saves.hash(g2) };
    }, { text, n });
    const out = path.join(__dirname, 'fixtures', n + '.s2w.txt'); fs.writeFileSync(out, 'S2W:' + r.b64); /* S2W: text: the artifact does not serve .s2w files */
    const ok = info.ok !== false; ok ? pass++ : fail++;
    log(`${ok ? 'PASS' : 'FAIL'} ${n}.s2w.txt — ${(fs.statSync(out).size / 1024) | 0} KB · ${JSON.stringify(r.sum)} · recipe: ${info.note || 'natural'}${info.ok === false ? ' · its goal was not reached' : ''}`);
    fs.writeFileSync(path.join(__dirname, 'fixtures', n + '.json'), JSON.stringify({ name: n, made: '2026-11-26', recipe: info, summary: r.sum, hash: r.hash }, null, 1));
  }
  log(pass + ' passed, ' + fail + ' failed');
};
