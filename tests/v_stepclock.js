// build 108 (independent audit, F-02): the calendar and the energy bank advance exactly once per completed step, whether the
// watched planet finishes its step in one call or in two halves. Before the fix the payment came on the first half and the
// completing call paid nothing: the total was right, the timing was half a step early, and no test looked at it.
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  await s(6000);
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };
  const run = (split, n) => page.evaluate(({ split, n }) => {
    const p = window.__planet; p.splitSteps = split; p.sliced = true;
    const a = window.__sys(), t0 = a.system.t, b0 = a.bank, s0 = p.step_ || 0;
    window.__test.runSteps(n);
    const b = window.__sys();
    return { dt: b.system.t - t0, db: b.bank - b0, ds: (p.step_ || 0) - s0, spy: window.STEPS_PER_YEAR || 48 };
  }, { split, n });
  const N = 24, un = await run(false, N), sp = await run(true, N);
  check('A whole step advances the planet once, split or not', un.ds === N && sp.ds === N, `unsplit ${un.ds}, split ${sp.ds}, of ${N}`);
  check('The calendar advances exactly once per completed step, split or not', Math.abs(un.dt - sp.dt) < 1e-9 && Math.abs(sp.dt - N / sp.spy) < 1e-6, `+${sp.dt.toFixed(4)} split vs +${un.dt.toFixed(4)} unsplit years over ${N} steps`);
  check('The energy bank is paid exactly once per completed step, split or not', Math.abs(un.db - sp.db) < 1e-6, `+${sp.db.toFixed(2)} split vs +${un.db.toFixed(2)} unsplit (a creative game pays no income, so both may be 0)`);
  log(pass + ' passed, ' + fail + ' failed');
};
