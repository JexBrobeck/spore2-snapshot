// Build 57: benchmarks on the mature fixture. Frame times per view (median, 95th percentile, worst), the longest single simulation step, years per
// minute reached at ×1 and ×64, and how long a save holds the page. Run on the phone profile with a slowed CPU: CPU=4 node tests/serve.js tests/v_bench.js
// Gates (plan): no frame over 50 ms in any view; ground view median under 4 ms (its own drawing); longest sim step 50 ms or less; a save's hold 50 ms or less.
const fs = require('fs'), path = require('path');
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, fail = 0; const check = (n, ok, exp, got) => { ok ? pass++ : fail++; log(`${ok ? 'PASS' : 'FAIL'} ${n} — expected ${exp}, measured ${got}`); };
  await s(6000);
  const text = fs.readFileSync(path.join(__dirname, 'fixtures', 'mature.s2w.txt'), 'utf8');
  await page.evaluate(async t => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const o = await Saves.open(t); Saves.apply(o, 'bench'); }, text);
  const prof = (process.env.CPU ? `CPU ÷${process.env.CPU}` : 'full speed') + ', ' + (process.env.W ? 'desktop' : 'phone');
  const res = { profile: prof, views: {} };
  /* frame times from requestAnimationFrame stamps while the planet runs at ×1 */
  const frames = (ms) => page.evaluate(ms => new Promise(res => { const ts = []; let last = 0; const t0 = performance.now(); const f = t => { if (last) ts.push(t - last); last = t; if (t - t0 < ms) requestAnimationFrame(f); else { ts.sort((a, b) => a - b); res({ n: ts.length, median: ts[ts.length >> 1], p95: ts[Math.floor(ts.length * 0.95)], max: ts[ts.length - 1] }); } }; requestAnimationFrame(f); }), ms);
  await page.evaluate(() => { const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') !== 'true') pl.click(); __setSpeed(1); });
  for (const v of ['surface', 'globe', 'system', 'close', 'ground']) {
    if (v === 'ground') await page.evaluate(() => __ground(__planet.settlements[0].k)); else await page.evaluate(v => document.querySelector(`#views [data-v="${v}"]`).click(), v);
    await s(1500); const r = await frames(4000); res.views[v] = r;
    check(`${v}: no frame over 50 ms (${prof})`, r.max <= 50, '≤ 50 ms', `median ${r.median.toFixed(1)}, p95 ${r.p95.toFixed(1)}, worst ${r.max.toFixed(1)} ms over ${r.n} frames`);
  }
  /* the ground view's own drawing, on a canvas of the screen's size */
  const g = await page.evaluate(() => { const P = __planet, k = P.settlements[0].k, c = document.createElement('canvas'); c.width = innerWidth; c.height = innerHeight; const g = c.getContext('2d'), ts = [];
    for (let i = 0; i < 200; i++) { const t0 = performance.now(); Ground.draw(g, c.width, c.height, P, k, 20 + i / 60); ts.push(performance.now() - t0); } ts.sort((a, b) => a - b); return { median: ts[100], p95: ts[190], max: ts[199], repaints: Ground.repaints() }; });
  res.ground = g; check(`ground view drawing: median under 4 ms (${prof})`, g.median < 4, '< 4 ms', `median ${g.median.toFixed(2)}, p95 ${g.p95.toFixed(2)}, worst ${g.max.toFixed(2)} ms`);
  /* the longest single simulation step (sliced, as in play): two years of steps on the mature world */
  await page.evaluate(() => { document.querySelector('#views [data-v="surface"]').click(); const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click(); });
  const st = await page.evaluate(() => { const ts = []; for (let i = 0; i < 96; i++) { const t0 = performance.now(); __runSteps(1); ts.push(performance.now() - t0); } ts.sort((a, b) => a - b); return { median: ts[48], p95: ts[91], max: ts[95] }; });
  res.step = st; check(`longest simulation step 50 ms or less (${prof})`, st.max <= 50, '≤ 50 ms', `median ${st.median.toFixed(1)}, p95 ${st.p95.toFixed(1)}, worst ${st.max.toFixed(1)} ms`);
  /* speed reached */
  for (const x of [1, 64]) { await page.evaluate(x => { const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') !== 'true') pl.click(); __setSpeed(x); }, x); await s(5000);
    const r = await page.evaluate(() => { const C = Clock.reached(); return { x: C.x, ypm: Clock.yearsPerMinute ? Clock.yearsPerMinute() : null, behind: C.behind }; }); res['speed' + x] = r;
    log(`INFO speed ×${x}: reached ×${(+r.x).toFixed(1)}${r.behind ? ' (behind)' : ''}`); }
  /* a save's hold on the page (the synchronous part) */
  const sv = await page.evaluate(async () => { const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click(); const out = []; for (let i = 0; i < 3; i++) { const t0 = performance.now(); const p = Saves.saveTo('slot3'); const hold = performance.now() - t0; await p; out.push(hold); } return out; });
  res.saveHold = sv; check(`a save holds the page 50 ms or less (${prof})`, Math.max(...sv) <= 50, '≤ 50 ms', sv.map(x => x.toFixed(1)).join(', ') + ' ms');
  log('BENCH ' + JSON.stringify(res));
  log(pass + ' passed, ' + fail + ' failed');
};
