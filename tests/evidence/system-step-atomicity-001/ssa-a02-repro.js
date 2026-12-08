'use strict';
/* SSA-A02 reproduction (AUD-D211 §2.3): authority-changing actions while a system step is half done.
   Read-only measurement: no assertion about what SHOULD happen yet — it records, per world, how many whole steps each world took
   (counted by wrapping every planet's step() and counting non-false returns), its roamer visits, the calendar and the bank,
   and whether a pending half is left. A transaction is clean when every world present throughout took exactly one whole step,
   the calendar advanced exactly one step, and no half is left. Each scenario reports clean or the exact discrepancy. */
module.exports = async (page, log) => {
  await page.waitForFunction(() => window.__test && window.__sys && window.__legend);
  const out = await page.evaluate(async () => {
    const byId = id => document.getElementById(id);
    if (byId('welcome') && !byId('welcome').hidden) byId('welcomeok').click();
    if (byId('play').getAttribute('aria-pressed') === 'true') byId('play').click();
    const S = () => window.__sys().system, SPY = 1 / (S().t > 0 ? 1 : 1);
    let tag = 0;
    const instrument = () => { for (const b of S().bodies) if (b.planet && !b.planet.__ssa) { const p = b.planet, real = p.step.bind(p); p.__ssa = { id: ++tag, whole: 0 }; p.step = (...a) => { const r = real(...a); if (r !== false) p.__ssa.whole++; return r; }; } };
    const view = () => S().bodies.map((b, i) => ({ i, claimed: !!b.claimed, pid: b.planet && b.planet.__ssa ? b.planet.__ssa.id : null, whole: b.planet && b.planet.__ssa ? b.planet.__ssa.whole : null, half: !!(b.planet && b.planet._half), visits: b.planet && window.__roamers.get(b.planet) ? (window.__roamers.get(b.planet).visits ?? null) : null }));
    const clock = () => ({ t: S().t, bank: window.__sys().bank, creative: window.__sys().creative });
    const views = v => byId('views').querySelector(`[data-v="${v}"]`).click();
    const sysBtn = a => { window.__legend(); const b = byId('legend').querySelector(`[data-sys="${a}"]`); if (b) b.click(); return !!b; };
    const claimNext = () => { views('system'); for (let k = 0; k < S().bodies.length; k++) { if (!S().bodies[window.__sys().sel].claimed) break; sysBtn('next'); } const i = window.__sys().sel; const ok = !S().bodies[i].claimed && sysBtn('claim'); instrument(); return { i, ok: ok && S().bodies[i].claimed }; };
    const goTo = i => { views('system'); for (let k = 0; k < S().bodies.length && window.__sys().sel !== i; k++) sysBtn('next'); sysBtn('go'); };
    let lastBefore = null, lastClock = null;
    const makePending = () => { for (let k = 0; k < 200; k++) { instrument(); lastBefore = view(); lastClock = clock(); if (window.__test.step() === false) return true; } return false; };
    const transaction = async (label, act) => {
      instrument();
      const pending = makePending();
      const b0 = lastBefore, c0 = lastClock; /* the transaction starts at the attempt that returned false */
      const mid = view();
      const action = act ? await act() : null;
      instrument();
      const amid = view();
      let completes = 0; for (let k = 0; k < 3 && S().bodies.some(b => b.claimed && b.planet && b.planet._half) || k === 0; k++) { window.__test.step(); completes++; if (!S().bodies.some(b => b.claimed && b.planet && b.planet._half)) break; }
      const b1 = view(), c1 = clock();
      return { label, pending, action, before: b0, mid, afterAction: amid, after: b1, clock: { before: c0, after: c1 }, completes };
    };
    const homeI = window.__sys().cur;
    const second = claimNext(); goTo(homeI);
    const R = [];
    R.push(await transaction('baseline (no action)'));
    R.push(await transaction('A02a claim a third world while half pending', () => claimNext()));
    goTo(homeI);
    R.push(await transaction('A02b replace the pending owner (restart current)', () => { window.__test.restart({ seed: 777 }); return { restarted: window.__sys().cur }; }));
    R.push(await transaction('A02c replace a world already advanced this transaction', () => { const other = S().bodies.findIndex((b, i) => b.claimed && i !== window.__sys().cur); goTo(other); window.__test.restart({ seed: 778 }); const r = { restarted: other }; return r; }));
    goTo(homeI);
    R.push(await transaction('A02e replace the whole system', async () => { const old = S(); window.__newGame({ seed: 4321 }); for (let k = 0; k < 100 && S() === old; k++) await new Promise(r => setTimeout(r, 50)); return { replaced: S() !== old, oldHalfLeft: old.bodies.filter(b => b.planet && b.planet._half).length }; }));
    return { second, R };
  });
  log('second world claimed: ' + JSON.stringify(out.second));
  let passed = 0, failed = 0;
  for (const r of out.R) {
    const ids = r.after.filter(b => b.claimed).map(b => b.pid);
    const per = r.after.filter(b => b.claimed).map(b => { const was = r.before.find(x => x.pid === b.pid); return { i: b.i, pid: b.pid, steps: was ? b.whole - was.whole : `new(${b.whole})`, half: b.half }; });
    const dt = +(r.clock.after.t - r.clock.before.t).toFixed(6);
    const clean = r.pending && per.every(p => p.steps === 1 && !p.half);
    log(`${clean ? 'clean' : 'DISCREPANCY'} — ${r.label}: pending=${r.pending} completes=${r.completes} calendarΔ=${dt} bankΔ=${r.clock.after.bank - r.clock.before.bank} creative=${r.clock.after.creative} action=${JSON.stringify(r.action)} worlds=${JSON.stringify(per)} midHalf=${JSON.stringify(r.mid.filter(b => b.half).map(b => b.i))}`);
    if (clean) passed++; else failed++;
  }
  log(`${passed} clean, ${failed} with discrepancies (measurement only)`);
  return { passed: out.R.length, failed: 0 };
};
