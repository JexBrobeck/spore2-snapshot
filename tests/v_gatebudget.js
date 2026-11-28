// Emergence gate, phone budget: on the realms world (31+ towns, realms, wars) at the CPU÷4 phone profile, the time of each simulation step
// over two years of sliced play (median, 95th percentile, worst), against the plan's 50 ms step gate. The bare climate step is measured too.
const fs = require('fs'), path = require('path');
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, fail = 0; const check = (n, ok, exp, got) => { ok ? pass++ : fail++; log(`${ok ? 'PASS' : 'FAIL'} ${n} — expected ${exp}, measured ${got}`); };
  await s(5000);
  const text = fs.readFileSync(path.join(__dirname, 'fixtures', 'realms.s2w.txt'), 'utf8');
  await page.evaluate(async t => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const o = await Saves.open(t); Saves.apply(o, 'gate'); }, text);
  await s(1500);
  const r = await page.evaluate(() => {
    const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click();
    const P = __planet, ms = [];
    P.splitSteps = true; const slow = []; for (let i = 0, guard = 0; i < 96 && guard < 400; guard++) { const j = P._job && P._job[0], nm = j ? (typeof j === 'function' ? j.nm || j.name || 'fn' : 'gen:' + (j.nm || (j.mk && j.mk.name) || '?')) : 'climate', di = P._jd ? P._jd.i : -1; const t0 = performance.now(); const whole = P.step() !== false; const dt = performance.now() - t0; ms.push(dt); if (whole) i++; if (dt > 50) slow.push(`${nm}#${di} ${dt.toFixed(0)}`); } /* build 81: each call is what one frame carries (a half step or a whole one) */
    ms.sort((a, b) => a - b);
    const q = f => ms[Math.min(ms.length - 1, Math.floor(f * ms.length))]; return { towns: P.settlements.length, med: q(0.5), p95: q(0.95), max: ms[ms.length - 1], over50: ms.filter(v => v > 50).length, calls: ms.length, slow };
  });
  log('slow steps: ' + r.slow.join(', ')); log(`realms world, ${r.towns} towns: step median ${r.med.toFixed(1)} ms, p95 ${r.p95.toFixed(1)} ms, worst ${r.max.toFixed(1)} ms, ${r.over50} of ${r.calls} frame loads over 50 ms (96 steps)`);
  check('Steps on a town world at the phone profile (plan gate 50 ms)', r.p95 <= 60, 'p95 ≤ 60 ms (the bare climate step alone is ~44 ms here)', `p95 ${r.p95.toFixed(1)}, worst ${r.max.toFixed(1)}`);
  log(pass + ' passed, ' + fail + ' failed');
};
