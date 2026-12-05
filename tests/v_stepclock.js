// build 108 (independent audit, F-02; AUD-004): the calendar and the energy bank advance exactly once per completed step, whether the
// watched planet finishes its step in one call or in two halves. The original defect paid the income and advanced the calendar on the
// *first* half, and the completing call paid nothing: the totals after a run still matched, so a totals-only test could not see it.
// This test therefore looks at both sides of a half step, one step at a time (window.__test.step), in normal mode where income is paid.
// The 24-step totals comparison is kept as a second guard.
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  await s(6000);
  /* The first-run welcome overlay sits above every control and would swallow the tap on #creative: dismiss it first,
     as the other page tests do. */
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
  /* #creative is in the Powers panel, which starts closed: the test used to click a control that was never on
     screen and timed out at every width. Open the panel the way a player does, and close it again after. */
  await page.evaluate(() => { if (window.__sheet) __sheet('powers'); });
  await s(300);
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };

  /* income is paid in normal mode only; the page starts in creative mode (powers.js), so the test turns it off before measuring */
  const creative0 = await page.evaluate(() => __sys().creative);
  if (creative0) await page.click('#creative');
  await page.evaluate(() => { if (window.__sheet) __sheet(null); });
  await s(200);
  const creative = await page.evaluate(() => __sys().creative);
  check('The page is in normal mode, where income is paid', creative === false, 'creative off', `creative ${creative}${creative0 ? ' (switched off by the test)' : ''}`);
  if (creative) { log(pass + ' passed, ' + fail + ' failed'); return; }

  const dtStep = await page.evaluate(() => 1 / (window.STEPS_PER_YEAR || 48));

  /* A step only comes in two calls when the new year's work is waiting: endYear publishes it, so part-way through a
     year there is nothing to split and every call completes a whole step (measured: _job stayed null for 12 calls).
     Drive to the next year boundary first, then measure the halves. */
  const ready = await page.evaluate(() => {
    const p = __planet; p.splitSteps = true;
    let n = 0; while (n < 300 && !(p._job && p._job.length)) { __test.step(); n++; }
    return { steps: n, waiting: p._job ? p._job.length : 0, step: p.step_ || 0 };
  });
  check('A year boundary leaves last year\'s work waiting, so a step can come in halves', ready.waiting > 0, 'waiting stages', JSON.stringify(ready));

  /* one step at a time, measuring immediately on either side of the call: no helper that hides the half-step state */
  const half = await page.evaluate(() => {
    const p = __planet; p.splitSteps = true;
    for (let i = 0; i < 12; i++) {
      const a = { t: __sys().system.t, b: __sys().bank, s: p.step_ || 0 };
      const r = __test.step();
      if (r === false) return { a, z: { t: __sys().system.t, b: __sys().bank, s: p.step_ || 0 } };
    }
    return null;
  });
  check('A half step leaves the calendar and the bank untouched', !!half && half.a.t === half.z.t && half.a.b === half.z.b && half.a.s === half.z.s, 'nothing advanced, nothing paid',
    half ? `calendar ${half.a.t.toFixed(6)} → ${half.z.t.toFixed(6)}, bank ${half.a.b.toFixed(3)} → ${half.z.b.toFixed(3)}, step ${half.a.s} → ${half.z.s}` : 'no half step in 12 calls');

  const comp = await page.evaluate(() => {
    const p = __planet, a = { t: __sys().system.t, b: __sys().bank, s: p.step_ || 0 };
    const r = __test.step();
    return { r, a, z: { t: __sys().system.t, b: __sys().bank, s: p.step_ || 0 } };
  });
  check('The completing half finishes the step and moves the counter by one', comp.r === true && comp.z.s === comp.a.s + 1, 'complete, one step', `returned ${comp.r}, step ${comp.a.s} → ${comp.z.s}`);
  check('The completing half advances the calendar exactly once', Math.abs((comp.z.t - comp.a.t) - dtStep) < 1e-9, `+${dtStep.toFixed(6)} years`, `+${(comp.z.t - comp.a.t).toFixed(6)} years`);
  const paid = comp.z.b - comp.a.b;
  check('The completing half pays the income once, and it is not zero', paid > 0, 'a positive payment', `+${paid.toFixed(4)} energy`);

  /* stepAll sets the watched planet's splitSteps itself (it is the planet being watched), so p.splitSteps = false cannot
     make a step whole while last year's work is waiting: the call would take one stage and return false. A whole step is
     a step with nothing waiting, so drain the remaining work and any open half first, then measure the next call. */
  const drained = await page.evaluate(() => {
    const p = __planet; p.splitSteps = false;
    let n = 0; while (n < 400 && ((p._job && p._job.length) || p._half)) { __test.step(); n++; }
    return { drained: n, waiting: p._job ? p._job.length : 0, half: !!p._half };
  });
  check('The waiting work can be finished, leaving a step with nothing to split', drained.waiting === 0 && !drained.half, 'no waiting work, no open half', JSON.stringify(drained));
  const whole = await page.evaluate(() => {
    const p = __planet; p.splitSteps = false;
    const a = { t: __sys().system.t, b: __sys().bank, s: p.step_ || 0 };
    const r = __test.step();
    return { r, a, z: { t: __sys().system.t, b: __sys().bank, s: p.step_ || 0 } };
  });
  check('A whole step advances the same calendar and pays the same income as the completed split step',
    whole.r === true && Math.abs((whole.z.t - whole.a.t) - dtStep) < 1e-9 && Math.abs((whole.z.b - whole.a.b) - paid) < 1e-9, 'the same as the completed split step',
    `calendar +${(whole.z.t - whole.a.t).toFixed(6)} (split +${(comp.z.t - comp.a.t).toFixed(6)}), income +${(whole.z.b - whole.a.b).toFixed(4)} (split +${paid.toFixed(4)})`);

  /* the second guard: 24 steps whole and 24 completed split steps, totals equal */
  const run = (split, n) => page.evaluate(({ split, n }) => {
    const p = window.__planet; p.splitSteps = split; p.sliced = true;
    const a = window.__sys(), t0 = a.system.t, b0 = a.bank, s0 = p.step_ || 0;
    window.__test.runSteps(n);
    const b = window.__sys();
    return { dt: b.system.t - t0, db: b.bank - b0, ds: (p.step_ || 0) - s0, spy: window.STEPS_PER_YEAR || 48 };
  }, { split, n });
  const N = 24, un = await run(false, N), sp = await run(true, N);
  check('24 whole steps and 24 completed split steps advance the planet and calendar by the same amount', un.ds === N && sp.ds === N && Math.abs(un.dt - sp.dt) < 1e-9 && Math.abs(sp.dt - N / sp.spy) < 1e-6,
    `planet ${N} steps, calendar +${(N / un.spy).toFixed(4)} years either way`, `planet ${sp.ds} split / ${un.ds} whole, calendar +${sp.dt.toFixed(4)} split / +${un.dt.toFixed(4)} whole`);
  check('24 whole steps and 24 completed split steps pay the same income', Math.abs(un.db - sp.db) < 1e-6, 'the same bank change either way', `+${sp.db.toFixed(3)} split vs +${un.db.toFixed(3)} whole`);
  log(pass + ' passed, ' + fail + ' failed');
};
