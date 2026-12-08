'use strict';
/* SSA-GUARD (SSA-A02, DIR-D212 policy; acceptance set AUD-D212/D215 §3.1 + AUD-D220 §4 + AUD-D221 SSA-F01…F05).
   While any claimed world has an unfinished system step (a pending `_half`), claiming a planet and replacing a planet are refused before
   any spend, allocation, randomness or mutation, and the refusal leaves the whole save — every claimed world's state, RNG words, event
   records and pending work, the bank, unlocked powers and the calendar — exactly as it was. Selection, save/reload and whole-system
   replacement stay legal. Positive controls prove claim and every replacement route still work at a completed boundary, so an
   implementation that refuses everything cannot pass.
   Played with creative mode OFF and far more energy than a claim costs, so a refusal cannot be an affordability failure.
   Identity is tracked in a WeakMap outside the Planet objects (nothing is written onto the model). */
const CLAIM_COST = 1500, BUSY_MS = 4000;
module.exports = async (page, log) => {
  let passed = 0, failed = 0;
  const check = (name, ok, detail) => { if (ok) passed++; else failed++; log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail === undefined ? '' : ' — ' + JSON.stringify(detail)}`); };

  const helpers = () => page.evaluate(() => {
    const byId = id => document.getElementById(id), S = () => window.__sys().system;
    const ids = window.__ssaIds || (window.__ssaIds = { map: new WeakMap(), n: 0 });
    const idOf = p => { if (!p) return null; if (!ids.map.has(p)) ids.map.set(p, ++ids.n); return ids.map.get(p); };
    /* AUD-D237 §5.1: the goals observer (goals.js setInterval, 2,000 ms) calls window.__fingerBusy() before check(). A read-only wrapper
       counts only calls from goals.js and returns the original value, so the suite can see a real observer opportunity happen. */
    if (!window.__ssaGoalTicks && typeof window.__fingerBusy === 'function' && !(window.__ssaPlant === 'nosettle')) {
      const real = window.__ssaPlant === 'busy' ? () => true : window.__fingerBusy; window.__ssaGoalTicks = { n: 0 }; /* plant 'busy': every observer opportunity refused — the settle must time out, not credit them */
      /* SSA-H02: credit a tick only when the observer was allowed to run (the original returned falsy); a busy-finger refusal is not an observation */
      window.__fingerBusy = function () { const busy = real.apply(this, arguments); if (!busy && /goals\.js/.test(new Error().stack || '')) window.__ssaGoalTicks.n++; else if (busy && /goals\.js/.test(new Error().stack || '')) window.__ssaGoalTicks.refused = (window.__ssaGoalTicks.refused || 0) + 1; return busy; };
    }
    const G = window.__G = {
      byId, S, idOf,
      pause() { if (byId('play').getAttribute('aria-pressed') === 'true') byId('play').click(); },
      owed: () => S().bodies.map((b, i) => (b.claimed && b.planet && b.planet._half ? i : -1)).filter(i => i >= 0),
      views: v => byId('views').querySelector(`[data-v="${v}"]`).click(),
      sysBtn(a) { window.__legend(); const b = byId('legend').querySelector(`[data-sys="${a}"]`); if (b) b.click(); return !!b; },
      selectUnclaimed() { G.views('system'); for (let k = 0; k < S().bodies.length && S().bodies[window.__sys().sel].claimed; k++) G.sysBtn('next'); return window.__sys().sel; },
      goTo(i) { G.views('system'); for (let k = 0; k < S().bodies.length && window.__sys().sel !== i; k++) G.sysBtn('next'); G.sysBtn('go'); },
      states: () => S().bodies.map(b => (b.claimed && b.planet ? Saves.hash({ x: b.planet.snapshot() }) : null)),
      /* step until an attempt returns false; keep each claimed world's state hash from just before and after that attempt (SSA-F04 evidence) */
      makePending() { for (let k = 0; k < 300; k++) { const y = G.states(); if (window.__test.step() === false) return { ok: true, statesBefore: y, statesAfter: G.states(), owed: G.owed() }; } return { ok: false }; },
      /* every claimed world: identity, full state hash (the planet snapshot carries its RNG words, event records and pending _jd),
         RNG words, pending work and event records separately, Roamer visits */
      worlds: () => S().bodies.map((b, i) => !(b.claimed && b.planet) ? null : ({ i, id: idOf(b.planet), half: !!b.planet._half,
        state: Saves.hash({ x: b.planet.snapshot() }), rng: JSON.stringify(Array.from(b.planet.rs || [])), jd: Saves.hash({ j: b.planet._jd || null }),
        events: Saves.hash({ e: [b.planet.events || null, b.planet.fightLog || null, b.planet.battles || null] }),
        visits: window.__roamers.get(b.planet) ? window.__roamers.get(b.planet).visits : null })).filter(Boolean),
      /* SSA-F06: Saves.hash skips the top-level when/settings/meta, so the save is identified the way the recovery code does it: the authoritative
         hash plus a separate hash of the captured settings (goals, speed, player) */
      game: () => { const g = Saves.snapshot(); return Saves.hash(g) + ':' + Saves.hash({ captureSettings: g.settings }); },
      clock: () => ({ t: S().t, bank: window.__sys().bank, creative: window.__sys().creative }),
      full: () => { const g = Saves.snapshot(); return { worlds: G.worlds(), owed: G.owed(), game: G.game(), clock: G.clock(), parts: { world: Saves.hash(g), settings: Saves.hash({ captureSettings: g.settings }), goals: Saves.hash({ goals: window.Goals ? Goals.state() : null }) } }; }, /* AUD-D237 §5.3: components reported separately on a mismatch */
      legend: () => byId('legend').textContent.replace(/\s+/g, ' '),
      probe: () => (byId('probe') || {}).textContent || ''
    };
    return true;
  });
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  /* AUD-D237 §5.1: after legal navigation and before a refusal baseline, wait until at least one goals-observer tick has run AFTER the
     navigation (covering a genuine observer opportunity, not a fixed sleep), then let that check() finish. Bounded; a timeout fails the fixture. */
  const settles = [];
  const settle = async label => {
    const r = await page.evaluate(async () => {
      const T = window.__ssaGoalTicks, g = () => Saves.hash({ goals: window.Goals ? Goals.state() : null }), t0 = performance.now(), g0 = g();
      if (!T) return { ok: false, why: 'no observer hook', ms: 0 };
      const n0 = T.n; while (T.n === n0 && performance.now() - t0 < 5000) await new Promise(r => setTimeout(r, 20));
      if (T.n === n0) return { ok: false, why: 'no goals-observer tick within 5 s', ms: Math.round(performance.now() - t0) };
      await new Promise(r => setTimeout(r, 0)); await new Promise(r => setTimeout(r, 0));
      return { ok: true, ms: Math.round(performance.now() - t0), goalsChanged: g() !== g0, refusedTicks: T.refused || 0 };
    });
    settles.push(Object.assign({ label }, r));
    if (!r.ok) check(`Fixture: the goals observer settled before the ${label} baseline`, false, r);
    return r.ok;
  };
  /* across two loads the Planet objects are different objects by design: compare everything but the WeakMap identity number */
  const noId = ws => ws.map(({ id, ...rest }) => rest);
  const claimedIds = st => st.worlds.map(w => w.id);

  /* SSA-F02: a replacement is judged only after busy() has observably finished: the splash appeared and is hidden again, and either a FRESH
     refusal message (the probe is cleared first) or a replaced planet is seen. A timeout fails the fixture; it never earns credit.
     SSA-F01: Math.random calls made from input.js during the action are counted (a refused replacement must draw none).
     Each button is confirmed the player's way: #newp through the front door's dialog, #earth/#barren by a second tap 450 ms–4 s later. */
  const PLANT = process.env.SSA_PLANT || ''; /* planted controls only (never in a tier): settings | world | nosettle | busy */
  const replace = (id, home) => page.evaluate(async ({ id, home, BUSY_MS, PLANT }) => {
    const G = window.__G, wait = ms => new Promise(r => setTimeout(r, ms));
    G.goTo(home); G.pause();
    const before = G.idOf(G.S().bodies[home].planet);
    const probe = G.byId('probe'); if (probe) probe.textContent = '';
    let draws = 0; const real = Math.random;
    Math.random = function () { if (/input\.js/.test(new Error().stack || '')) draws++; return real.apply(this, arguments); };
    let how = 'direct', splashSeen = false;
    const splash = G.byId('splash'), mo = new MutationObserver(() => { if (!splash.hidden) splashSeen = true; }); mo.observe(splash, { attributes: true });
    try {
      const b = G.byId(id); b.click();
      if (PLANT === 'settings') localStorage.setItem('spore2.player', 'planted-' + Date.now()); /* as if the refused action changed a captured setting */
      if (PLANT === 'world') { const h = window.__saveHold; window.__test.step(); window.__test.step(); window.__test.step(); } /* as if it advanced a world */
      if (b.classList.contains('arm')) { await wait(520); b.click(); how = 'second-tap'; }
      else { const m = document.querySelector('.fr-confirm'); if (m && !m.hidden) { m.querySelector('[data-cf="yes"]').click(); how = 'dialog'; } }
      const t0 = performance.now(); let done = false, refused = false, replaced = false;
      while (performance.now() - t0 < BUSY_MS) {
        await wait(25);
        refused = /still finishing/i.test(G.probe()); replaced = G.idOf(G.S().bodies[home].planet) !== before;
        if (splashSeen && splash.hidden && (refused || replaced)) { done = true; break; }
      }
      return { how, done, refused, replaced, splashSeen, draws, ms: Math.round(performance.now() - t0) };
    } finally { Math.random = real; mo.disconnect(); }
  }, { id, home, BUSY_MS, PLANT });

  /* restore the saved pending state with the clock held on both sides of the load, so no frame can complete the half */
  const restore = async slot => { await helpers(); return page.evaluate(async slot => { const G = window.__G; G.pause(); const ok = await Saves.loadFrom(slot); G.pause(); return { ok: !!ok, owed: G.owed(), state: G.full() }; }, slot); };

  /* ---- setup: creative off, plenty of energy, two claimed worlds, home selected ---- */
  await page.waitForFunction(() => window.__test && window.__sys && window.__legend && window.Saves);
  if (PLANT) await page.evaluate(p => { window.__ssaPlant = p; }, PLANT);
  await helpers();
  const setup = await page.evaluate(() => {
    const G = window.__G;
    if (G.byId('welcome') && !G.byId('welcome').hidden) G.byId('welcomeok').click();
    G.pause();
    if (window.__sys().creative) G.byId('creative').click();
    window.__grant(20000);
    const home = window.__sys().cur;
    const second = G.selectUnclaimed(); G.sysBtn('claim');
    G.goTo(home); G.pause();
    return { home, second, claimed: G.S().bodies.filter(b => b.claimed).length, clock: G.clock() };
  });
  check('Setup: creative off, two claimed worlds, energy well above a claim', !setup.clock.creative && setup.claimed === 2 && setup.clock.bank >= 3 * CLAIM_COST, setup);

  const pend = await page.evaluate(() => window.__G.makePending());
  const owner = pend.owed && pend.owed[0], other = owner === setup.home ? setup.second : setup.home;
  check('A natural pending half exists on exactly one world', pend.ok && pend.owed.length === 1, pend);
  /* SSA-F04: the other participant already completed its share of this transaction (its year advanced in the attempt that returned false) */
  /* the other world's whole step ran inside the attempt that returned false (its state changed and it holds no half); the owner holds the half */
  check('SSA-F04 The two cases are distinct: the pending owner, and another world that already advanced in this transaction', owner !== other && pend.owed.indexOf(other) < 0 && pend.statesAfter[other] !== pend.statesBefore[other],
    { owner, other, otherState: [pend.statesBefore[other], pend.statesAfter[other]], ownerState: [pend.statesBefore[owner], pend.statesAfter[owner]] });
  await page.evaluate(() => Saves.saveTo('ssa-ctl'));

  /* ---- G-02 claim refused while pending (A02a); baseline taken after the legal navigation, immediately before the claim ---- */
  await restore('ssa-ctl');
  await page.evaluate(() => {
    const G = window.__G;
    const target = G.selectUnclaimed(); const targetPlanet = G.S().bodies[target].planet || null;
    window.__ssaG02 = { target, targetPlanet };
    return null; });
  const g02ok = await settle('G-02 claim');
  const claim = await page.evaluate(() => {
    const G = window.__G, { target, targetPlanet } = window.__ssaG02;
    const before = G.full();
    G.sysBtn('claim');
    const after = G.full();
    return { target, hadDisplayPlanet: !!targetPlanet, planetAfter: G.S().bodies[target].planet === targetPlanet ? 'same' : (G.S().bodies[target].planet ? 'new' : 'none'), claimedNow: G.S().bodies[target].claimed, before, after, msg: G.legend() };
  });
  check('G-02 Claim while a step is pending is refused: the target stays unclaimed and its planet slot is untouched', !claim.claimedNow && claim.planetAfter === 'same', { target: claim.target, hadDisplayPlanet: claim.hadDisplayPlanet, planetAfter: claim.planetAfter, claimed: claim.claimedNow });
  check('G-02 The refused claim leaves the whole save identical (bank, powers, calendar, every world)', g02ok && claim.after.game === claim.before.game && same(claim.after.clock, claim.before.clock), { before: claim.before.clock, after: claim.after.clock, parts: { world: claim.before.parts.world === claim.after.parts.world, settings: claim.before.parts.settings === claim.after.parts.settings, goals: claim.before.parts.goals === claim.after.parts.goals } });
  check('G-02 Every claimed world keeps its identity, state, RNG words, event records, pending work and Roamer visits', same(claim.after.worlds, claim.before.worlds) && same(claim.after.owed, claim.before.owed), { ids: [claimedIds(claim.before), claimedIds(claim.after)], owed: [claim.before.owed, claim.after.owed] });
  check('G-02 The refusal is explained in plain words', /still finishing/i.test(claim.msg), claim.msg.slice(0, 160));

  /* ---- G-03 every replacement route refused while pending, on the pending owner (A02b) and on the already-advanced world (A02c) ---- */
  const cases = [['newp', owner], ['earth', owner], ['barren', owner], ['newp', other]];
  for (const [id, target] of cases) {
    const r = await restore('ssa-ctl');
    if (!(r.ok && r.owed.length === 1 && r.owed[0] === owner)) { check(`G-03 #${id} on world ${target}: restored pending state`, false, { ok: r.ok, owed: r.owed }); continue; }
    await helpers();
    await page.evaluate(t => { window.__G.goTo(t); window.__G.pause(); }, target);
    if (!(await settle(`G-03 #${id} on world ${target}`))) continue;
    const before = await page.evaluate(() => window.__G.full());
    const act = await replace(id, target);
    const after = await page.evaluate(() => window.__G.full());
    const role = target === owner ? 'the pending owner' : 'a world already advanced this transaction';
    check(`G-03 #${id} on ${role}: confirmed the player's way, busy() observably finished with a fresh refusal`, act.how !== 'direct' && act.done && act.refused && !act.replaced, act);
    check(`G-03 #${id} on ${role}: the whole save, every claimed world (state, RNG, events, pending work, visits) and the half unchanged`, after.game === before.game && same(after.worlds, before.worlds) && same(after.owed, before.owed), { ids: [claimedIds(before), claimedIds(after)], owed: [before.owed, after.owed], parts: { world: before.parts.world === after.parts.world, settings: before.parts.settings === after.parts.settings, goals: before.parts.goals === after.parts.goals }, worldDiff: before.worlds.map((w, k) => Object.keys(w).filter(f => JSON.stringify(w[f]) !== JSON.stringify((after.worlds[k] || {})[f])).map(f => [w.i, f])).flat() });
    if (id !== 'earth') check(`G-03 #${id} on ${role}: the refused replacement drew no random seed (SSA-F01)`, act.draws === 0, { draws: act.draws });
  }

  /* ---- G-04 matched continuation (SSA-F05): attempted arm vs never-attempted control from the same saved pending state ---- */
  const arm = async attempt => {
    const r = await restore('ssa-ctl');
    const start = r.state, refusals = [];
    /* the control walks the same legal observation (browse to the unclaimed target, back home) without the actions, so the arms differ only by the refused attempts */
    if (!attempt) await page.evaluate(home => { const G = window.__G; G.selectUnclaimed(); G.goTo(home); G.pause(); }, setup.home);
    if (attempt) {
      refusals.push(await page.evaluate(home => { const G = window.__G; G.selectUnclaimed(); G.sysBtn('claim'); const ok = /still finishing/i.test(G.legend()); G.goTo(home); G.pause(); return { kind: 'claim', refused: ok }; }, setup.home));
      for (const id of ['newp', 'earth', 'barren']) { const a = await replace(id, owner); refusals.push({ kind: id, refused: a.done && a.refused && !a.replaced }); }
    }
    const run = await page.evaluate(() => {
      const G = window.__G, t0 = G.S().t; let completes = 0, calls = 0;
      while (G.owed().length && calls < 5) { calls++; if (window.__test.step() === true) completes++; }
      const t1 = G.S().t; window.__runSteps(3); const t2 = G.S().t;
      const snap = Saves.snapshot(), parts = {}; for (const k of Object.keys(snap)) parts[k] = Saves.hash({ k: snap[k] });
      const bodies = (snap.system && snap.system.bodies || []).map((b, i) => ({ i, claimed: !!b.claimed, hasPlanet: !!b.planet, h: Saves.hash({ b }) }));
      return { completes, calls, owedLeft: G.owed(), tComplete: t1 - t0, tThree: t2 - t1, end: { worlds: G.worlds(), game: G.game(), clock: G.clock() }, parts, bodies };
    });
    return { restored: r.ok, startOwed: r.owed, startGame: start.game, startWorlds: start.worlds, refusals, run };
  };
  const A = await arm(true), B = await arm(false);
  check('G-04 Both arms restore the same saved pending state and start equal', A.restored && B.restored && A.startOwed.length === 1 && same(A.startOwed, B.startOwed) && A.startGame === B.startGame && same(noId(A.startWorlds), noId(B.startWorlds)), { A: [A.restored, A.startOwed, A.startGame], B: [B.restored, B.startOwed, B.startGame] });
  check('G-04 Every attempt in the attempted arm reached its refusal (claim, #newp, #earth, #barren)', A.refusals.length === 4 && A.refusals.every(x => x.refused), A.refusals);
  const step = B.run.tThree / 3;
  check('G-04 In both arms the pending transaction completes exactly once, then exactly three more steps', step > 0 && [A, B].every(x => x.run.completes === 1 && x.run.calls === 1 && x.run.owedLeft.length === 0 && Math.abs(x.run.tComplete - step) < 1e-9 && Math.abs(x.run.tThree - 3 * step) < 1e-9),
    { A: [A.run.completes, A.run.calls, A.run.tComplete, A.run.tThree], B: [B.run.completes, B.run.calls, B.run.tComplete, B.run.tThree] });
  check('G-04 Continuation equals the control: whole save, every world (state, RNG, events, pending work, Roamer visits), calendar and bank', A.run.end.game === B.run.end.game && same(noId(A.run.end.worlds), noId(B.run.end.worlds)) && same(A.run.end.clock, B.run.end.clock), { A: A.run.end.clock, B: B.run.end.clock, games: [A.run.end.game, B.run.end.game], partsDiffer: Object.keys(A.run.parts).filter(k => A.run.parts[k] !== B.run.parts[k]), bodiesDiffer: A.run.bodies.filter((b, i) => !B.run.bodies[i] || b.h !== B.run.bodies[i].h).map(b => [b.i, b.claimed, b.hasPlanet, (B.run.bodies[b.i] || {}).hasPlanet]) });

  /* ---- G-05 save → page reload → load with the step pending, then the authority actions (A02d); selection stays legal ---- */
  await restore('ssa-ctl');
  const savedOk = await page.evaluate(async () => { window.__G.pause(); return !!(await Saves.saveTo('ssa-d')); });
  await page.reload();
  await page.waitForFunction(() => window.__test && window.__sys && window.__legend && window.Saves && window.__save);
  await helpers();
  const d = await page.evaluate(async other => {
    const G = window.__G; G.pause(); const loaded = await Saves.loadFrom('ssa-d'); G.pause();
    const owedLoaded = G.owed();
    G.goTo(other); G.pause(); const afterSelect = G.owed(); /* selection is legal and must not move ownership */
    G.selectUnclaimed();
    return { loaded: !!loaded, owedLoaded, afterSelect };
  }, other);
  const g05ok = await settle('G-05 claim after reload');
  Object.assign(d, await page.evaluate(() => { const G = window.__G; const before = G.full(); G.sysBtn('claim'); const afterClaim = G.full(); return { before, afterClaim, msg: G.legend() }; }));
  check('G-05 A pending step survives save and reload into a new document, and selecting another world keeps its owner', savedOk && d.loaded && d.owedLoaded.length === 1 && d.owedLoaded[0] === owner && same(d.afterSelect, d.owedLoaded), { saved: savedOk, loaded: d.loaded, owed: d.owedLoaded, afterSelect: d.afterSelect });
  check('G-05 After reload, claim is refused with the whole save and every claimed world identical', g05ok && /still finishing/i.test(d.msg) && d.afterClaim.game === d.before.game && same(d.afterClaim.worlds, d.before.worlds) && same(d.afterClaim.owed, d.before.owed), { before: d.before.clock, after: d.afterClaim.clock });
  await page.evaluate(o => { window.__G.goTo(o); window.__G.pause(); }, owner);
  const g05bok = await settle('G-05 replacement after reload');
  const dBefore = await page.evaluate(() => window.__G.full());
  const dAct = await replace('newp', owner);
  const dAfter = await page.evaluate(() => window.__G.full());
  check('G-05 After reload, replacing the pending owner is refused (observed refusal) with everything kept', g05bok && dAct.done && dAct.refused && !dAct.replaced && dAfter.game === dBefore.game && same(dAfter.worlds, dBefore.worlds), { act: dAct, ids: [claimedIds(dBefore), claimedIds(dAfter)] });

  /* ---- G-06 positive controls at a completed boundary ---- */
  const pos = await page.evaluate(home => {
    const G = window.__G; let k = 0; while (G.owed().length && k++ < 5) window.__test.step();
    const owed = G.owed(), bank0 = window.__sys().bank, n0 = G.S().bodies.filter(b => b.claimed).length;
    const target = G.selectUnclaimed(); G.sysBtn('claim');
    const claimed = G.S().bodies[target].claimed, bank1 = window.__sys().bank;
    G.goTo(home); G.pause();
    return { owed, claimed, spent: bank0 - bank1, n0, n1: G.S().bodies.filter(b => b.claimed).length };
  }, setup.home);
  check('G-06 At a completed boundary a claim still works and costs exactly the claim price', pos.owed.length === 0 && pos.claimed && pos.spent === CLAIM_COST && pos.n1 === pos.n0 + 1, pos);
  for (const id of ['newp', 'earth', 'barren']) {
    const act = await replace(id, setup.home);
    check(`G-06 At a completed boundary #${id} (confirmed the player's way) still replaces the planet`, act.how !== 'direct' && act.done && act.replaced && !act.refused, act);
  }

  /* ---- G-08 oracle self-test (SSA-F06): a change to a captured setting alone must change the save identity ---- */
  const o = await page.evaluate(() => {
    const G = window.__G, key = 'spore2.player', old = localStorage.getItem(key);
    const a = G.game(); localStorage.setItem(key, (old || '') + '-ssa-f06'); const b = G.game();
    if (old === null) localStorage.removeItem(key); else localStorage.setItem(key, old); const c = G.game();
    const plainA = Saves.hash(Saves.snapshot()); localStorage.setItem(key, (old || '') + '-ssa-f06'); const plainB = Saves.hash(Saves.snapshot());
    if (old === null) localStorage.removeItem(key); else localStorage.setItem(key, old);
    return { detected: a !== b, restored: a === c, plainHashBlind: plainA === plainB };
  });
  check('G-08 The save-identity oracle sees a settings-only change (which the plain Saves.hash cannot), and returns when it is undone', o.detected && o.restored && o.plainHashBlind, o);

  /* ---- G-07 whole-system replacement stays legal while a step is pending, and ends the old lifecycle ---- */
  const e = await page.evaluate(async () => {
    const G = window.__G; G.pause(); const p = G.makePending(); const old = G.S();
    window.__newGame({ seed: 4321 });
    for (let k = 0; k < 100 && G.S() === old; k++) await new Promise(r => setTimeout(r, 50));
    return { pending: p.ok, replaced: G.S() !== old, owedNew: G.owed() };
  });
  check('G-07 A new system is allowed while a step is pending and carries no pending half', e.pending && e.replaced && e.owedNew.length === 0, e);

  log('SSA-SETTLE ' + JSON.stringify(settles));
  log(`${passed} passed, ${failed} failed`);
  return { passed, failed };
};
