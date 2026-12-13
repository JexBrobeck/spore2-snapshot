// T06: phone deep-time speed. On the mature and realms fixtures at 430x932, time the simulation step at x64,
// report steps per second (fixed batches and the clock's own measure), and print the hash of a fixed 480-step run
// so a before/after comparison can prove the results are byte-identical.
// Run: CPU=4 W=430 H=932 Q= node tests/serve.js tests/v_deeptime.js
const fs = require('fs'), path = require('path');
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, fail = 0;
  const check = (n, ok, exp, got) => { ok ? pass++ : fail++; log(`${ok ? 'PASS' : 'FAIL'} ${n} — expected ${exp}, measured ${got}`); };
  await s(6000);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
  const prof = (process.env.CPU ? `CPU ÷${process.env.CPU}` : 'full speed') + ', ' + (process.env.W || '400') + 'x' + (process.env.H || '850');
  const out = { profile: prof, fixtures: {} };
  for (const name of ['mature', 'realms']) {
    const text = fs.readFileSync(path.join(__dirname, 'fixtures', name + '.s2w.txt'), 'utf8');
    /* the fixed run: same start, same 480 steps, one hash */
    const h = await page.evaluate(async t => {
      const o = await Saves.open(t); Saves.apply(o, 'deeptime');
      const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click();
      __runSteps(480); return Saves.hash(Saves.snapshot());
    }, text);
    /* the timed run: 10 batches of 48 steps, no drawing between them */
    const r = await page.evaluate(async t => {
      const o = await Saves.open(t); Saves.apply(o, 'deeptime');
      const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click();
      const ts = []; for (let i = 0; i < 10; i++) { const t0 = performance.now(); __runSteps(48); ts.push(performance.now() - t0); }
      const total = ts.reduce((a, b) => a + b, 0); ts.sort((a, b) => a - b);
      return { total, median: ts[5], worst: ts[9], batches: ts.map(x => +x.toFixed(1)) };
    }, text);
    /* the clock's own measure: play at x64 for 8 s on the production frame path */
    const rt = await page.evaluate(async t => {
      const o = await Saves.open(t); Saves.apply(o, 'deeptime');
      __setSpeed(64); const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') !== 'true') pl.click();
      await new Promise(r => setTimeout(r, 8000));
      const a = Clock.actual(), c = Clock.reached();
      if (pl.getAttribute('aria-pressed') === 'true') pl.click();
      return { stepsPerSecond: +a.toFixed(1), reachedX: +c.x.toFixed(1), behind: c.behind, wanted: Clock.wanted() };
    }, text);
    const sps = 480 / (r.total / 1000);
    out.fixtures[name] = { hash480: h, msPerStep: +(r.total / 480).toFixed(3), stepsPerSecond: +sps.toFixed(1), medianBatch: +r.median.toFixed(1), worstBatch: +r.worst.toFixed(1), batches: r.batches, clock: rt };
    log(`INFO ${name}: 480 steps in ${r.total.toFixed(0)} ms, ${(r.total / 480).toFixed(2)} ms a step, ${sps.toFixed(1)} steps/s (fixed); clock at x64: ${rt.stepsPerSecond} steps/s, reached x${rt.reachedX}${rt.behind ? ' (behind)' : ''}; hash ${h}`);
    check(`${name}: the fixed 480-step run has a hash`, /^[0-9a-f]{16}$/.test(h), '16 hex digits', h);
  }
  log('DEEPTIME ' + JSON.stringify(out));
  log(pass + ' passed, ' + fail + ' failed');
};
