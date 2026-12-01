// build 108 (independent audit, F-02; AUD-004): the calendar and the energy bank advance exactly once per completed step, whether the
// watched planet finishes its step in one call or in two halves. The original defect paid the income and advanced the calendar on the
// *first* half, and the completing call paid nothing: the totals after a run still matched, so a totals-only test could not see it.
// This test therefore looks at both sides of a half step, one step at a time (window.__test.step), in normal mode where income is paid.
// The 24-step totals comparison is kept as a second guard.
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  await s(6000);
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };

  /* income is paid in normal mode only; the page starts in creative mode (powers.js), so the test turns it off before measuring */
  const creative0 = await page.evaluate(() => __sys().creative);
  if (creative0) {
    const welcome = page.locator('#welcomeok');
    if (await welcome.isVisible()) await welcome.click();
    const powersTab = page.locator('.fr-icon[data-tab="powers"], [role="tab"][data-tab="powers"]').filter({ visible: true }).first();
    if (!(await page.locator('#creative').isVisible())) await powersTab.click();
    await page.click('#creative');
  }
  const creative = await page.evaluate(() => __sys().creative);
  check('The page is in normal mode, where income is paid', creative === false, 'creative off', `creative ${creative}${creative0 ? ' (switched off by the test)' : ''}`);
  if (creative) { log(pass + ' passed, ' + fail + ' failed'); return; }

  const play = page.locator('#play');
  if (await play.getAttribute('aria-pressed') === 'true') await play.click();
  if (await play.getAttribute('aria-pressed') !== 'false') throw Error('Stepclock requires paused playback');

  const dtStep = await page.evaluate(() => 1 / (window.STEPS_PER_YEAR || 48));

  /* one step at a time, measuring immediately on either side of the call: no helper that hides the half-step state */
  const half = await page.evaluate(() => {
    const p = __planet;
    if (p._half) __test.step();
    // The first annual work batch can be a full model year away.
    for (let i = 0; i < 2 * (window.STEPS_PER_YEAR || 48); i++) {
      const a = { t: __sys().system.t, b: __sys().bank, s: p.step_ || 0 };
      const r = __test.step();
      if (r === false) return { a, z: { t: __sys().system.t, b: __sys().bank, s: p.step_ || 0 } };
    }
    return null;
  });
  check('A half step leaves the calendar and the bank untouched', !!half && half.a.t === half.z.t && half.a.b === half.z.b && half.a.s === half.z.s, 'nothing advanced, nothing paid',
    half ? `calendar ${half.a.t.toFixed(6)} → ${half.z.t.toFixed(6)}, bank ${half.a.b.toFixed(3)} → ${half.z.b.toFixed(3)}, step ${half.a.s} → ${half.z.s}` : 'no half step within two model years');

  const comp = await page.evaluate(() => {
    const p = __planet, a = { t: __sys().system.t, b: __sys().bank, s: p.step_ || 0 };
    const r = __test.step();
    return { r, a, z: { t: __sys().system.t, b: __sys().bank, s: p.step_ || 0 } };
  });
  check('The completing half finishes the step and moves the counter by one', comp.r === true && comp.z.s === comp.a.s + 1, 'complete, one step', `returned ${comp.r}, step ${comp.a.s} → ${comp.z.s}`);
  check('The completing half advances the calendar exactly once', Math.abs((comp.z.t - comp.a.t) - dtStep) < 1e-9, `+${dtStep.toFixed(6)} years`, `+${(comp.z.t - comp.a.t).toFixed(6)} years`);
  const paid = comp.z.b - comp.a.b;
  check('The completing half pays the income once, and it is not zero', paid > 0, 'a positive payment', `+${paid.toFixed(4)} energy`);

  const whole = await page.evaluate(() => {
    const p = __planet;
    const a = { t: __sys().system.t, b: __sys().bank, s: p.step_ || 0 };
    // stepAll chooses split mode for the watched world. Override that setting
    // at the model entry point for this controlled comparison only.
    const step = p.step;
    const own = Object.hasOwn(p, 'step');
    p.step = function () { this.splitSteps = false; return step.call(this); };
    let r;
    try { r = __test.step(); }
    finally { if (own) p.step = step; else delete p.step; }
    return { r, a, z: { t: __sys().system.t, b: __sys().bank, s: p.step_ || 0 } };
  });
  check('A whole step advances the same calendar and pays the same income as the completed split step',
    whole.r === true && Math.abs((whole.z.t - whole.a.t) - dtStep) < 1e-9 && Math.abs((whole.z.b - whole.a.b) - paid) < 1e-9, 'the same as the completed split step',
    `calendar +${(whole.z.t - whole.a.t).toFixed(6)} (split +${(comp.z.t - comp.a.t).toFixed(6)}), income +${(whole.z.b - whole.a.b).toFixed(4)} (split +${paid.toFixed(4)})`);

  /* the second guard: 24 steps whole and 24 completed split steps, totals equal */
  const run = (split, n) => page.evaluate(({ split, n }) => {
    const p = window.__planet, step = p.step, own = Object.hasOwn(p, 'step');
    const a = window.__sys(), t0 = a.system.t, b0 = a.bank, s0 = p.step_ || 0;
    if (!split) p.step = function () { this.splitSteps = false; return step.call(this); };
    try { window.__test.runSteps(n); }
    finally { if (!split) { if (own) p.step = step; else delete p.step; } }
    const b = window.__sys();
    return { dt: b.system.t - t0, db: b.bank - b0, ds: (p.step_ || 0) - s0, spy: window.STEPS_PER_YEAR || 48 };
  }, { split, n });
  const N = 24, un = await run(false, N), sp = await run(true, N);
  check('24 whole steps and 24 completed split steps advance the planet and calendar by the same amount', un.ds === N && sp.ds === N && Math.abs(un.dt - sp.dt) < 1e-9 && Math.abs(sp.dt - N / sp.spy) < 1e-6,
    `planet ${N} steps, calendar +${(N / un.spy).toFixed(4)} years either way`, `planet ${sp.ds} split / ${un.ds} whole, calendar +${sp.dt.toFixed(4)} split / +${un.dt.toFixed(4)} whole`);
  check('24 whole steps and 24 completed split steps pay the same income', Math.abs(un.db - sp.db) < 1e-6, 'the same bank change either way', `+${sp.db.toFixed(3)} split vs +${un.db.toFixed(3)} whole`);
  log(pass + ' passed, ' + fail + ' failed');
};
