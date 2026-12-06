'use strict';
/* SSA-GUARD (SSA-A02, DIR-D212 policy, AUD-D212/D215 acceptance set): while any claimed world has an unfinished system step
   (a pending `_half`), claiming a planet and replacing a planet are refused — before any spend, allocation or mutation — and the
   refusal leaves the pending half, every Planet object, the bank and the calendar exactly as they were. Selection, save/reload and
   whole-system replacement stay legal. Positive controls prove claim and restart still work at a completed boundary.
   Played with creative mode OFF and more than enough energy, so a refusal cannot be an affordability failure. */
const CLAIM_COST = 1500;
module.exports = async (page, log) => {
  let passed = 0, failed = 0;
  const check = (name, ok, detail) => { if (ok) passed++; else failed++; log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail === undefined ? '' : ' — ' + JSON.stringify(detail)}`); };
  const helpers = () => page.evaluate(() => {
    const byId = id => document.getElementById(id);
    const S = () => window.__sys().system;
    const G = window.__G = {
      byId, S,
      pause() { if (byId('play').getAttribute('aria-pressed') === 'true') byId('play').click(); },
      owed: () => S().bodies.filter(b => b.claimed && b.planet && b.planet._half).map(b => S().bodies.indexOf(b)),
      views: v => byId('views').querySelector(`[data-v="${v}"]`).click(),
      sysBtn(a) { window.__legend(); const b = byId('legend').querySelector(`[data-sys="${a}"]`); if (b) b.click(); return !!b; },
      selectUnclaimed() { G.views('system'); for (let k = 0; k < S().bodies.length && S().bodies[window.__sys().sel].claimed; k++) G.sysBtn('next'); return window.__sys().sel; },
      goTo(i) { G.views('system'); for (let k = 0; k < S().bodies.length && window.__sys().sel !== i; k++) G.sysBtn('next'); G.sysBtn('go'); },
      makePending() { for (let k = 0; k < 300; k++) if (window.__test.step() === false) return true; return false; },
      tag(p) { if (p && !p.__gid) p.__gid = (G.n = (G.n || 0) + 1); return p ? p.__gid : null; },
      worlds: () => S().bodies.map((b, i) => ({ i, claimed: !!b.claimed, gid: G.tag(b.planet), half: !!(b.planet && b.planet._half), hash: b.planet && b.claimed ? Saves.hash({ x: b.planet.snapshot() }) : null, visits: b.planet && window.__roamers.get(b.planet) ? window.__roamers.get(b.planet).visits : null })),
      clock: () => ({ t: S().t, bank: window.__sys().bank, creative: window.__sys().creative }),
      msg: () => (byId('legend').textContent + ' ' + (byId('probe') || {}).textContent).replace(/\s+/g, ' ').slice(0, 400),
      continueSteps(n) { let k = 0; while (G.owed().length && k++ < 5) window.__test.step(); window.__runSteps(n); },
      after: () => ({ worlds: G.worlds().filter(w => w.claimed).map(w => ({ i: w.i, hash: w.hash, visits: w.visits })), t: S().t, bank: window.__sys().bank })
    };
    return true;
  });
  /* restore the saved pending state with the clock held on both sides of the load, so no frame can complete the half */
  const restore = async slot => { await helpers(); return page.evaluate(async slot => { const G = window.__G; G.pause(); const ok = await Saves.loadFrom(slot); G.pause(); const m = document.querySelector('.fr-confirm-card'); return { ok, owed: G.owed(), playing: window.__sys().playing }; }, slot); };
  /* the player's path for each replacement button: #newp asks in the front door's dialog (data-danger → "This can't be undone", then
     data-cf="yes"); #earth and #barren are data-confirm buttons that act only on a second tap 450 ms–4 s after the first. Returns how the
     confirmation was given, so a check can require that the real path was walked (a click stopped by a guard proves nothing). */
  const busyClick = async id => {
    const how = await page.evaluate(async id => {
      const b = document.getElementById(id), wait = ms => new Promise(r => setTimeout(r, ms));
      b.click();
      if (b.classList.contains('arm')) { await wait(520); b.click(); return 'second-tap'; }
      const m = document.querySelector('.fr-confirm');
      if (m && !m.hidden) { m.querySelector('[data-cf="yes"]').click(); return 'dialog'; }
      return 'direct';
    }, id);
    await new Promise(r => setTimeout(r, 600));
    return how;
  };

  /* ---- setup: creative off, plenty of energy, two claimed worlds, home selected ---- */
  await page.waitForFunction(() => window.__test && window.__sys && window.__legend && window.Saves);
  await helpers();
  const setup = await page.evaluate(() => {
    const G = window.__G;
    if (G.byId('welcome') && !G.byId('welcome').hidden) G.byId('welcomeok').click();
    G.pause();
    if (window.__sys().creative) G.byId('creative').click();
    window.__grant(20000);
    const home = window.__sys().cur;
    const second = G.selectUnclaimed(); G.sysBtn('claim');
    G.goTo(home);
    return { home, second, claimed: G.S().bodies.filter(b => b.claimed).length, clock: G.clock() };
  });
  check('Setup: creative off, two claimed worlds, energy well above a claim', !setup.clock.creative && setup.claimed === 2 && setup.clock.bank >= 3 * CLAIM_COST, setup);

  /* ---- a pending half on a two-world system ---- */
  const pend = await page.evaluate(() => { const G = window.__G; G.pause(); const ok = G.makePending(); return { ok, owed: G.owed() }; });
  check('A natural pending half exists (an unfinished scheduler attempt)', pend.ok && pend.owed.length === 1, pend);
  await page.evaluate(() => Saves.saveTo('ssa-ctl'));

  /* ---- G-02 claim refused while pending (A02a) ---- */
  const claim = await page.evaluate(() => {
    const G = window.__G, before = { worlds: G.worlds(), clock: G.clock(), owed: G.owed() };
    const target = G.selectUnclaimed(); const targetPlanet = G.S().bodies[target].planet || null;
    G.sysBtn('claim');
    const after = { worlds: G.worlds(), clock: G.clock(), owed: G.owed() };
    return { target, before, after, planetAllocated: (G.S().bodies[target].planet || null) !== targetPlanet, claimedNow: G.S().bodies[target].claimed, msg: G.msg() };
  });
  check('G-02 Claim while a step is pending is refused: target stays unclaimed and gets no planet', !claim.claimedNow && !claim.planetAllocated, { target: claim.target, claimed: claim.claimedNow, allocated: claim.planetAllocated });
  check('G-02 The refused claim spends nothing (exact bank) and moves no clock', claim.after.clock.bank === claim.before.clock.bank && claim.after.clock.t === claim.before.clock.t, { before: claim.before.clock, after: claim.after.clock });
  check('G-02 The pending half survives the refused claim', JSON.stringify(claim.after.owed) === JSON.stringify(claim.before.owed), { before: claim.before.owed, after: claim.after.owed });
  check('G-02 The refusal is explained in plain words', /still finishing/i.test(claim.msg), claim.msg.slice(0, 200));

  /* ---- G-03 every player-reachable planet replacement refused while pending (A02b/A02c) ---- */
  for (const id of ['newp', 'earth', 'barren']) {
    const r = await restore('ssa-ctl'); await helpers();
    await page.evaluate(home => { window.__G.pause(); window.__G.goTo(home); window.__G.pause(); }, setup.home);
    if (!(r.ok && r.owed.length === 1)) { check(`G-03 #${id}: restored pending state`, false, r); continue; }
    const before = await page.evaluate(() => ({ worlds: window.__G.worlds(), clock: window.__G.clock(), owed: window.__G.owed() }));
    const how = await busyClick(id);
    const after = await page.evaluate(() => ({ worlds: window.__G.worlds(), clock: window.__G.clock(), owed: window.__G.owed(), msg: window.__G.msg() }));
    const same = JSON.stringify(after.worlds.map(w => [w.gid, w.hash])) === JSON.stringify(before.worlds.map(w => [w.gid, w.hash]));
    check(`G-03 #${id} while a step is pending (confirmed the player's way): no planet replaced or changed, the half and the clock unchanged`, how !== 'direct' && same && JSON.stringify(after.owed) === JSON.stringify(before.owed) && after.clock.t === before.clock.t && after.clock.bank === before.clock.bank,
      { how, gidsBefore: before.worlds.filter(w => w.claimed).map(w => w.gid), gidsAfter: after.worlds.filter(w => w.claimed).map(w => w.gid), owedBefore: before.owed, owedAfter: after.owed });
  }
  /* the already-advanced world (A02c): select the other claimed world, try to replace it */
  await restore('ssa-ctl');
  const c3 = await page.evaluate(second => { const G = window.__G; G.pause(); G.goTo(second); G.pause(); const b = { worlds: G.worlds(), owed: G.owed() }; return b; }, setup.second);
  await busyClick('newp');
  const c3a = await page.evaluate(() => ({ worlds: window.__G.worlds(), owed: window.__G.owed() }));
  check('G-03 Replacing a world already advanced in this transaction is refused too', JSON.stringify(c3a.worlds.map(w => [w.gid, w.hash])) === JSON.stringify(c3.worlds.map(w => [w.gid, w.hash])) && JSON.stringify(c3a.owed) === JSON.stringify(c3.owed), { before: c3.worlds.filter(w => w.claimed).map(w => w.gid), after: c3a.worlds.filter(w => w.claimed).map(w => w.gid) });

  /* ---- G-04 matched continuation: attempted arm equals a never-attempted control (worlds, roamer visits, calendar, bank) ---- */
  const arm = async attempt => {
    await restore('ssa-ctl');
    if (attempt) {
      await page.evaluate(home => { const G = window.__G; G.selectUnclaimed(); G.sysBtn('claim'); G.goTo(home); }, setup.home);
      await busyClick('newp'); await busyClick('barren');
    }
    return page.evaluate(() => { const G = window.__G; const owed = G.owed(); G.continueSteps(3); return Object.assign({ owedAtStart: owed }, G.after()); });
  };
  const A = await arm(true), B = await arm(false);
  check('G-04 After the refused attempts the attempted arm still holds the same pending half as the control', A.owedAtStart.length === 1 && JSON.stringify(A.owedAtStart) === JSON.stringify(B.owedAtStart), { A: A.owedAtStart, B: B.owedAtStart });
  check('G-04 After refused attempts, completing the step and 3 more equals the control: every world, roamer visits, calendar and bank', JSON.stringify(A) === JSON.stringify(B), { A, B });

  /* ---- G-05 save/reload with the step pending, then authority actions (A02d) ---- */
  await restore('ssa-ctl');
  const savedOk = await page.evaluate(async () => { window.__G.pause(); const s = await Saves.saveTo('ssa-d'); return !!s; });
  await page.reload();
  await page.waitForFunction(() => window.__test && window.__sys && window.__legend && window.Saves && window.__save);
  await helpers();
  const d = await page.evaluate(async home => {
    const G = window.__G; G.pause(); const loaded = await Saves.loadFrom('ssa-d'); G.pause();
    const before = { worlds: G.worlds(), clock: G.clock(), owed: G.owed() };
    G.selectUnclaimed(); G.sysBtn('claim'); G.goTo(home);
    return { savedLoaded: !!loaded, before, afterClaim: { worlds: G.worlds(), clock: G.clock(), owed: G.owed() } };
  }, setup.home);
  const howReplace = await busyClick('newp');
  const dAfter = await page.evaluate(() => ({ worlds: window.__G.worlds(), owed: window.__G.owed(), clock: window.__G.clock() }));
  check('G-05 A pending step survives save and reload into a new document', savedOk && d.savedLoaded && d.before.owed.length === 1, { saved: savedOk, loaded: d.savedLoaded, owed: d.before.owed });
  check('G-05 After reload, claim is refused with no spend and the half kept', d.afterClaim.clock.bank === d.before.clock.bank && d.afterClaim.worlds.filter(w => w.claimed).length === d.before.worlds.filter(w => w.claimed).length && JSON.stringify(d.afterClaim.owed) === JSON.stringify(d.before.owed), { before: d.before.clock, after: d.afterClaim.clock });
  /* claimed worlds only: browsing the system view to reach Claim builds an unclaimed planet for display (pre-existing, legal observation); G-02 checks the refused claim itself allocates nothing */
  check('G-05 After reload, planet replacement is refused with every claimed world\'s Planet object and state kept', JSON.stringify(dAfter.worlds.filter(w => w.claimed).map(w => [w.i, w.gid, w.hash])) === JSON.stringify(d.before.worlds.filter(w => w.claimed).map(w => [w.i, w.gid, w.hash])) && JSON.stringify(dAfter.owed) === JSON.stringify(d.before.owed), { before: d.before.worlds.filter(w => w.claimed).map(w => [w.gid, w.hash]), after: dAfter.worlds.filter(w => w.claimed).map(w => [w.gid, w.hash]), owedBefore: d.before.owed, owedAfter: dAfter.owed, howReplace });

  /* ---- G-06 positive controls at a completed boundary ---- */
  const pos = await page.evaluate(home => {
    const G = window.__G; let k = 0; while (G.owed().length && k++ < 5) window.__test.step();
    const owed = G.owed(), bank0 = window.__sys().bank, n0 = G.S().bodies.filter(b => b.claimed).length;
    const target = G.selectUnclaimed(); G.sysBtn('claim');
    const claimed = G.S().bodies[target].claimed, bank1 = window.__sys().bank;
    G.goTo(home);
    return { owed, claimed, spent: bank0 - bank1, n0, n1: G.S().bodies.filter(b => b.claimed).length, gidBefore: G.tag(G.S().bodies[home].planet) };
  }, setup.home);
  check('G-06 At a completed boundary a claim still works and costs exactly the claim price', pos.owed.length === 0 && pos.claimed && pos.spent === CLAIM_COST && pos.n1 === pos.n0 + 1, pos);
  for (const id of ['newp', 'earth', 'barren']) {
    const g0 = await page.evaluate(home => { const G = window.__G; let k = 0; while (G.owed().length && k++ < 5) window.__test.step(); G.goTo(home); return { gid: G.tag(G.S().bodies[home].planet), owed: G.owed() }; }, setup.home);
    const how = await busyClick(id);
    const g1 = await page.evaluate(home => ({ gid: window.__G.tag(window.__G.S().bodies[home].planet), owed: window.__G.owed() }), setup.home);
    check(`G-06 At a completed boundary #${id} (confirmed the player's way) still replaces the planet`, how !== 'direct' && g0.owed.length === 0 && g1.gid !== g0.gid, { how, before: g0.gid, after: g1.gid });
  }

  /* ---- G-07 whole-system replacement stays legal while a step is pending, and ends the old lifecycle ---- */
  const e = await page.evaluate(async () => {
    const G = window.__G; const ok = G.makePending(); const old = G.S();
    window.__newGame({ seed: 4321 });
    for (let k = 0; k < 100 && G.S() === old; k++) await new Promise(r => setTimeout(r, 50));
    return { pending: ok, replaced: G.S() !== old, owedNew: G.owed() };
  });
  check('G-07 A new system is allowed while a step is pending and carries no pending half', e.pending && e.replaced && e.owedNew.length === 0, e);

  log(`${passed} passed, ${failed} failed`);
  return { passed, failed };
};
