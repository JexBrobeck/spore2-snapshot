'use strict';
/* SYSTEM-STEP-ATOMICITY-001 — remaining qualification items (AUD-D207/D215/D221/D223):
   CAL   every completed transaction advances the calendar by exactly 1/STEPS_PER_YEAR (the prescribed 1/48, not a value observed from the code under test); an unfinished attempt advances nothing
   ST-13 a claimed world with no animals: every claimed world takes exactly one whole step and one Roamer turn per transaction, split or not
   ST-14 unclaimed sentinel: an unclaimed body that has a display planet (from browsing) is never stepped, never owes a half, gets no Roamer turn and does not change
   ST-18 instrumented vs unprobed: 480 steps with this suite's counters installed end in the same whole save as 480 steps with nothing installed
   ST-19 old save with a pending half: a save written by the pre-fix build (main c2e1625) while a half was pending, with the selection already moved to the other world, completes in this build with the owner taken from the save — every world one whole step for one calendar step
   Fixture for ST-19: tests/evidence/system-step-atomicity-001/ssa-old-pending.s2w.txt (kept out of tests/fixtures, whose files each need a v_fixtures manifest), made by tests/evidence/system-step-atomicity-001/make-old-pending.js on the pre-fix build. */
const STEPS_PER_YEAR = 48, DT = 1 / STEPS_PER_YEAR;
module.exports = async (page, log) => {
  let passed = 0, failed = 0;
  const check = (name, ok, detail) => { if (ok) passed++; else failed++; log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail === undefined ? '' : ' — ' + JSON.stringify(detail)}`); };
  const fs = require('fs'), path = require('path');
  const OLD = path.join(__dirname, 'evidence', 'system-step-atomicity-001', 'ssa-old-pending.s2w.txt');

  const helpers = () => page.evaluate(() => {
    const byId = id => document.getElementById(id), S = () => window.__sys().system;
    const G = window.__G = {
      byId, S,
      pause() { if (byId('play').getAttribute('aria-pressed') === 'true') byId('play').click(); },
      owed: () => S().bodies.map((b, i) => (b.claimed && b.planet && b.planet._half ? i : -1)).filter(i => i >= 0),
      views: v => byId('views').querySelector(`[data-v="${v}"]`).click(),
      sysBtn(a) { window.__legend(); const b = byId('legend').querySelector(`[data-sys="${a}"]`); if (b) b.click(); return !!b; },
      selectUnclaimed() { G.views('system'); for (let k = 0; k < S().bodies.length && S().bodies[window.__sys().sel].claimed; k++) G.sysBtn('next'); return window.__sys().sel; },
      goTo(i) { G.views('system'); for (let k = 0; k < S().bodies.length && window.__sys().sel !== i; k++) G.sysBtn('next'); G.sysBtn('go'); G.pause(); },
      steps: () => S().bodies.map(b => (b.planet ? b.planet.step_ : null)),
      game: () => { const g = Saves.snapshot(); return Saves.hash(g) + ':' + Saves.hash({ captureSettings: g.settings }); },
      /* Roamer turns counted by wrapping the prototype; uninstall restores the original exactly */
      installRoamerCount() { const P = CloseUp.Roamer.prototype; if (P.__ssaReal) return; const real = P.step; P.__ssaReal = real; G.roam = new Map();
        P.step = function () { G.roam.set(this.P, (G.roam.get(this.P) || 0) + 1); return real.apply(this, arguments); }; },
      uninstallRoamerCount() { const P = CloseUp.Roamer.prototype; if (P.__ssaReal) { P.step = P.__ssaReal; delete P.__ssaReal; } },
      roamOf: i => (G.roam && S().bodies[i].planet ? G.roam.get(S().bodies[i].planet) || 0 : 0),
      /* run attempts until n transactions complete; per transaction record each body's step_ delta, Roamer turns, the calendar delta and whether it was split */
      transactions(n) {
        const out = [];
        for (let k = 0; k < n; k++) {
          /* ST-H01 / SSA-Q02: at most MAX attempts per transaction (a scheduler that never completes fails the fixture explicitly);
             every unfinished attempt's calendar delta is kept, not only the last */
          const MAX = 4, s0 = G.steps(), r0 = S().bodies.map((b, i) => G.roamOf(i)), t0 = S().t, halfTs = []; let calls = 0, completed = false;
          while (calls < MAX) { calls++; const t = S().t; const r = window.__test.step(); if (r === false) { halfTs.push(S().t - t); continue; } completed = true; break; }
          const s1 = G.steps(), r1 = S().bodies.map((b, i) => G.roamOf(i));
          out.push({ completed, split: halfTs.length > 0, calls, halfTs, dt: S().t - t0, d: s1.map((x, i) => (x == null || s0[i] == null ? null : x - s0[i])), r: r1.map((x, i) => x - r0[i]), owedAfter: G.owed() });
          if (!completed) break;
        }
        return out;
      }
    };
    return true;
  });
  const near = (a, b) => Math.abs(a - b) < 1e-12;

  await page.waitForFunction(() => window.__test && window.__sys && window.__legend && window.Saves && window.CloseUp);
  await helpers();

  /* ---- setup: a home world with no animals (the barren path), a second claimed world, creative off ---- */
  const setup = await page.evaluate(async () => {
    const G = window.__G;
    if (G.byId('welcome') && !G.byId('welcome').hidden) G.byId('welcomeok').click();
    G.pause();
    if (window.__sys().creative) G.byId('creative').click();
    window.__grant(20000);
    const home = window.__sys().cur;
    window.__test.restart({ seed: 1234, ocean: 0, geo: 0 }); window.__planet.wipePlants();
    const animals = (window.__planet.animals || []).length;
    const second = G.selectUnclaimed(); G.sysBtn('claim');
    const sentinel = G.selectUnclaimed(); /* the ST-14 sentinel: an unclaimed body that carries a planet */
    /* duet-R76 (CLAUDE-R485): since M1-L02 (10378bff) browsing builds nothing, so the probe builds the sentinel's planet with the game's own builder. ST-14 still reads the same thing: the stepper's claimed guard leaves an unclaimed body's planet alone. */
    if (!G.S().bodies[sentinel].planet) ensurePlanet(G.S().bodies[sentinel]);
    G.goTo(home);
    return { home, second, sentinel, animals, sentinelHasPlanet: !!G.S().bodies[sentinel].planet, sentinelClaimed: !!G.S().bodies[sentinel].claimed, claimed: G.S().bodies.filter(b => b.claimed).length };
  });
  check('Setup: a claimed home world with no animals, a second claimed world, and an unclaimed sentinel with a display planet', setup.animals === 0 && setup.claimed === 2 && setup.sentinelHasPlanet && !setup.sentinelClaimed, setup);

  /* ---- ST-13 + CAL + ST-14 over ≥40 transactions with at least two split ones ---- */
  const run = await page.evaluate(({ sentinel }) => {
    const G = window.__G; G.installRoamerCount();
    const sp = G.S().bodies[sentinel].planet, h0 = Saves.hash({ x: sp.snapshot() });
    let sentinelSteps = 0; const real = sp.step.bind(sp); sp.step = (...a) => { sentinelSteps++; return real(...a); };
    /* splits come from the watched world's time-sliced step and are not every transaction: run until at least two have occurred (≥40, cap 400) */
    let tx = G.transactions(40); while (tx.filter(t => t.split).length < 2 && tx.length < 400) tx = tx.concat(G.transactions(20));
    sp.step = real; delete sp.step; /* own-property wrapper removed: the prototype method is back */
    const r = { tx, sentinelSteps, sentinelHalf: !!sp._half, sentinelRoam: G.roam.get(sp) || 0, sentinelSame: Saves.hash({ x: sp.snapshot() }) === h0 };
    G.uninstallRoamerCount(); return r;
  }, setup);
  const claimedIdx = [setup.home, setup.second];
  const splits = run.tx.filter(t => t.split).length;
  check('Coverage: at least 40 completed transactions, at least two split and at least one whole (SSA-Q01)', run.tx.length >= 40 && splits >= 2 && splits < run.tx.length, { transactions: run.tx.length, split: splits });
  check('Every transaction completed within the attempt bound; a split one in exactly two calls, a whole one in exactly one (ST-H01)', run.tx.every(t => t.completed && t.calls === (t.split ? 2 : 1)), run.tx.filter(t => !t.completed || t.calls !== (t.split ? 2 : 1)).slice(0, 3));
  check('CAL Every completed transaction advanced the calendar by exactly 1/48; every unfinished attempt by 0', run.tx.every(t => near(t.dt, DT) && t.halfTs.every(h => near(h, 0))), run.tx.filter(t => !near(t.dt, DT) || !t.halfTs.every(h => near(h, 0))).slice(0, 3));
  check('ST-13 With a no-animal world, every claimed world took exactly one whole step per transaction', run.tx.every(t => claimedIdx.every(i => t.d[i] === 1)), run.tx.filter(t => !claimedIdx.every(i => t.d[i] === 1)).slice(0, 3));
  check('ST-13 Every claimed world got exactly one Roamer turn per transaction (split or not)', run.tx.every(t => claimedIdx.every(i => t.r[i] === 1)), run.tx.filter(t => !claimedIdx.every(i => t.r[i] === 1)).slice(0, 3).map(t => ({ split: t.split, r: claimedIdx.map(i => t.r[i]) })));
  check('ST-13 No half is left after any completed transaction', run.tx.every(t => t.owedAfter.length === 0), run.tx.filter(t => t.owedAfter.length).length);
  check('ST-14 The unclaimed sentinel was never stepped (counted on every call), holds no half at the end of the run, got no Roamer turn and its state did not change', run.sentinelSteps === 0 && !run.sentinelHalf && run.sentinelRoam === 0 && run.sentinelSame, { steps: run.sentinelSteps, half: run.sentinelHalf, roam: run.sentinelRoam, same: run.sentinelSame });

  /* ---- ST-18 instrumented vs unprobed: same saved start, 480 steps each ---- */
  await page.evaluate(() => Saves.saveTo('ssa-st18'));
  const twin = async instrumented => {
    await helpers();
    return page.evaluate(async instrumented => {
      const G = window.__G; G.pause(); const ok = await Saves.loadFrom('ssa-st18'); G.pause();
      const start = G.game(), t0 = performance.now();
      if (instrumented) { G.installRoamerCount(); const tx = G.transactions(480); G.uninstallRoamerCount(); if (tx.length !== 480 || !tx.every(t => t.completed)) return { ok: false, incomplete: tx.length }; } else window.__runSteps(480);
      return { ok: !!ok, start, end: G.game(), t: G.S().t, owed: G.owed(), ms: Math.round(performance.now() - t0) };
    }, instrumented);
  };
  const U = await twin(false), I = await twin(true);
  check('ST-18 Both twins start from the same saved state', U.ok && I.ok && U.start === I.start, { U: U.start, I: I.start });
  check('ST-18 480 steps with the counters installed end in the same whole save as 480 unprobed steps', U.end === I.end && near(U.t, I.t) && !U.owed.length && !I.owed.length, { U: [U.end, U.t, U.ms], I: [I.end, I.t, I.ms] });

  /* ---- ST-19 old save with a pending half, written by the pre-fix build ---- */
  const haveOld = fs.existsSync(OLD);
  check('ST-19 fixture from the pre-fix build is present', haveOld, OLD);
  if (haveOld) {
    const text = fs.readFileSync(OLD, 'utf8');
    await helpers();
    const o = await page.evaluate(async text => {
      const G = window.__G; G.pause();
      const opened = await Saves.open(text); Saves.apply(opened, 'ST-19 old pending save'); G.pause();
      await new Promise(r => setTimeout(r, 200)); G.pause();
      const owed = G.owed(), cur = window.__sys().cur, claimed = G.S().bodies.map((b, i) => (b.claimed ? i : -1)).filter(i => i >= 0);
      G.installRoamerCount();
      const s0 = G.steps(), t0 = G.S().t; const r = window.__test.step(); const s1 = G.steps(), t1 = G.S().t;
      const roamDone = claimed.map(i => G.roamOf(i));
      const tx = G.transactions(3); G.uninstallRoamerCount();
      return { owed, cur, claimed, completeReturned: r, completeDt: t1 - t0, completeD: claimed.map(i => s1[i] - s0[i]), roamDone, after: tx.map(t => ({ completed: t.completed, dt: t.dt, d: claimed.map(i => t.d[i]), r: claimed.map(i => t.r[i]), owedAfter: t.owedAfter })), owedEnd: G.owed() };
    }, text);
    const ownerI = o.owed[0], others = o.claimed.filter(i => i !== ownerI);
    check('ST-19 The old save loads with its pending half on one world, and the selection is on a different world (the old-build hazard)', o.owed.length === 1 && o.cur !== ownerI && o.claimed.length >= 2, { owed: o.owed, cur: o.cur, claimed: o.claimed });
    check('ST-19 The first call completes the saved transaction: the owner takes its remaining step and Roamer turn, the others take nothing more, the calendar +1/48', o.completeReturned === true && near(o.completeDt, DT) && o.claimed.every((i, k) => o.completeD[k] === (i === ownerI ? 1 : 0)) && o.claimed.every((i, k) => o.roamDone[k] === (i === ownerI ? 1 : 0)),
      { returned: o.completeReturned, dt: o.completeDt, steps: o.completeD, roamer: o.roamDone, owner: ownerI });
    check('ST-19 Then three ordinary transactions: every world one step and one Roamer turn each, calendar 1/48 each, no half after any of them (SSA-Q03)', o.after.length === 3 && o.after.every(t => t.completed && near(t.dt, DT) && t.d.every(x => x === 1) && t.r.every(x => x === 1) && t.owedAfter.length === 0) && !o.owedEnd.length, o.after);
  }

  log(`${passed} passed, ${failed} failed`);
  return { passed, failed };
};
