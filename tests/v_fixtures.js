// Build 54: every fixture world opens on the page, matches its stored summary (numbers fixed when it was made), stays healthy, and runs the same twice.
const fs = require('fs'), path = require('path');
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, fail = 0; const check = (n, ok, exp, got) => { ok ? pass++ : fail++; log(`${ok ? 'PASS' : 'FAIL'} ${n} — expected ${exp}, measured ${got}`); };
  await s(6000); await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click(); });
  const dir = path.join(__dirname, 'fixtures'), stress = process.env.TIER === 'stress';
  const names = fs.readdirSync(dir).filter(f => f.endsWith('.s2w.txt') && !f.startsWith('v89')).sort().filter(f => stress || process.env.TIER === 'full' || /young|living|settled|mature/.test(f));
  for (const f of names) {
    const n = f.replace('.s2w.txt', ''), meta = JSON.parse(fs.readFileSync(path.join(dir, n + '.json'), 'utf8')), text = fs.readFileSync(path.join(dir, f), 'utf8');
    const r = await page.evaluate(async ({ text, years }) => {
      const u = text;
      const run = async () => { const o = await Saves.open(u); Saves.apply(o, 'fixture'); const sum = Saves.summary(Saves.snapshot()), h0 = Saves.hash(Saves.snapshot()); __runSteps(years * 48); return { sum, h0, h: Saves.hash(Saves.snapshot()) }; };
      const t0 = performance.now(), a = await run(), ms = performance.now() - t0, b = await run();
      const P = __planet, bad = []; for (const k of Object.keys(P)) { const v = P[k]; if (v instanceof Float32Array || v instanceof Float64Array) for (let i = 0; i < v.length; i++) if (!Number.isFinite(v[i])) { bad.push(k); break; } }
      for (const key of ['species', 'fungi', 'animals']) for (const sp of P[key] || []) for (let i = 0; i < sp.cover.length; i++) if (!(sp.cover[i] >= 0 && sp.cover[i] <= 1.0001)) { bad.push(sp.name); break; }
      return { a, b, bad, ms: Math.round(ms) };
    }, { text, years: stress ? 5 : 1 });
    const want = meta.summary, got = r.a.sum, keys = ['year', 'species', 'fungi', 'animals', 'peoples', 'towns', 'realms'];
    check(`${n}: opens with the summary it was made with`, keys.every(k => want[k] === got[k]) && r.a.h0 === meta.hash, keys.map(k => k + ' ' + want[k]).join(', ') + ', hash ' + meta.hash.slice(0, 8), keys.map(k => k + ' ' + got[k]).join(', ') + ', hash ' + r.a.h0.slice(0, 8));
    check(`${n}: healthy after ${stress ? 5 : 1} year(s)`, !r.bad.length, 'no NaN, covers 0..1', r.bad.join(', ') || 'none');
    check(`${n}: the same world runs the same twice`, r.a.h === r.b.h, 'equal hashes', r.a.h === r.b.h ? 'equal (' + r.ms + ' ms a run)' : r.a.h.slice(0, 8) + ' vs ' + r.b.h.slice(0, 8));
  }
  log(pass + ' passed, ' + fail + ' failed');
};
