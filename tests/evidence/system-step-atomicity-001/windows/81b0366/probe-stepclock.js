// DIR-D241(c): v_stepclock raw capture — the completing call, instrumented.
//
// The unmodified tests/v_stepclock.js measures the completing half with a single __test.step() and reports only the
// three deltas. That is enough to fail, not enough to say why. This script runs the SAME fixture setup as the suite,
// then wraps window.__test.step so every call is recorded: its return value, the calendar, bank and counter before
// and after, the call number, and whether the watched planet still had waiting work or an open half.
//
// It changes no product file and no test file. It is a separate page script, run through tests/serve.js the same way
// a suite is, so the browser, viewport and toolchain are the qualified ones.
//
// Usage: W=430 H=932 node tests/serve.js tests/evidence/system-step-atomicity-001/windows/81b0366/probe-stepclock.js
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  await s(6000);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
  await page.evaluate(() => { if (window.__sheet) __sheet('powers'); });
  await s(300);
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };

  const creative0 = await page.evaluate(() => __sys().creative);
  if (creative0) await page.click('#creative');
  await page.evaluate(() => { if (window.__sheet) __sheet(null); });
  await s(200);
  const creative = await page.evaluate(() => __sys().creative);
  log('SETUP creative ' + creative + ' (was ' + creative0 + ')');
  if (creative) { log(pass + ' passed, ' + fail + ' failed'); return; }

  const dtStep = await page.evaluate(() => 1 / (window.STEPS_PER_YEAR || 48));
  log('SETUP dtStep ' + dtStep.toFixed(10) + ' (STEPS_PER_YEAR ' + await page.evaluate(() => window.STEPS_PER_YEAR) + ')');

  // Same drive to the year boundary as the suite.
  const ready = await page.evaluate(() => {
    const p = __planet; p.splitSteps = true;
    let n = 0; while (n < 300 && !(p._job && p._job.length)) { __test.step(); n++; }
    return { steps: n, waiting: p._job ? p._job.length : 0, step: p.step_ || 0 };
  });
  check('A year boundary leaves last year\'s work waiting', ready.waiting > 0, JSON.stringify(ready));

  // Same 12 half-step calls, then instrument the completing call.
  const half = await page.evaluate(() => {
    const p = __planet; p.splitSteps = true;
    for (let i = 0; i < 12; i++) {
      const a = { t: __sys().system.t, b: __sys().bank, s: p.step_ || 0 };
      const r = __test.step();
      if (r === false) return { a, z: { t: __sys().system.t, b: __sys().bank, s: p.step_ || 0 } };
    }
    return null;
  });
  check('A half step leaves the calendar and the bank untouched',
    !!half && half.a.t === half.z.t && half.a.b === half.z.b && half.a.s === half.z.s, 'nothing advanced, nothing paid',
    half ? `calendar ${half.a.t.toFixed(6)} → ${half.z.t.toFixed(6)}, bank ${half.a.b.toFixed(3)} → ${half.z.b.toFixed(3)}, step ${half.a.s} → ${half.z.s}` : 'no half step in 12 calls');

  // ---- THE CAPTURE ----
  const comp = await page.evaluate((dtStep) => {
    const p = __planet;
    const snap = () => ({
      t: __sys().system.t, b: __sys().bank, s: p.step_ || 0,
      waiting: p._job ? p._job.length : 0, half: !!p._half,
      splitSteps: p.splitSteps, sliced: p.sliced,
    });
    const calls = [];
    const real = __test.step;
    let n = 0;
    __test.step = function () {
      const before = snap();
      const r = real.apply(this, arguments);
      const after = snap();
      calls.push({
        n: ++n,
        ret: r === undefined ? 'undefined' : (r === null ? 'null' : r),
        before, after,
        dt: after.t - before.t, db: after.b - before.b, ds: after.s - before.s,
        dtVsStep: (after.t - before.t) / dtStep,
      });
      return r;
    };
    const a = snap();
    const r = real.apply(__test, []);
    const z = snap();
    __test.step = real;
    return { r: r === undefined ? 'undefined' : r, a, z, calls, dtStep };
  }, dtStep);

  log('CAPTURE ' + JSON.stringify(comp));

  // ---- DIAGNOSIS ----
  check('The completing half finishes the step and moves the counter by one',
    comp.r === true && comp.z.s === comp.a.s + 1, 'complete, one step', `returned ${comp.r}, step ${comp.a.s} → ${comp.z.s}`);
  check('The completing half advances the calendar exactly once',
    Math.abs((comp.z.t - comp.a.t) - dtStep) < 1e-9, `+${dtStep.toFixed(6)} years`, `+${(comp.z.t - comp.a.t).toFixed(6)} years`);
  const paid = comp.z.b - comp.a.b;
  check('The completing half pays the income once, and it is not zero', paid > 0, 'a positive payment', `+${paid.toFixed(4)} energy`);

  // What actually happened, in the terms the three failures are asking about.
  const multi = comp.calls.filter(c => c.ret === true && (c.dtVsStep > 1.5 || c.ds > 1));
  const zero = comp.calls.filter(c => c.ret === false && c.dt === 0 && c.db === 0 && c.ds === 0);
  log('DIAG completing call: ret=' + comp.r + ' waitingBefore=' + comp.a.waiting + ' halfBefore=' + comp.a.half +
      ' splitSteps=' + comp.a.splitSteps + ' counter ' + comp.a.s + '→' + comp.z.s +
      ' calendar +' + (comp.z.t - comp.a.t).toFixed(8) + ' bank +' + (comp.z.b - comp.a.b).toFixed(4) +
      ' | outer call count=' + comp.calls.length);
  log('DIAG calls that completed more than one step\'s worth: ' + multi.length + (multi.length ? ' ' + JSON.stringify(multi) : ''));
  log('DIAG calls that were refused with no effect: ' + zero.length + (zero.length ? ' ' + JSON.stringify(zero) : ''));

  log(pass + ' passed, ' + fail + ' failed');
};
