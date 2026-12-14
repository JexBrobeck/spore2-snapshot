'use strict';
/* M1-L02 (LIMITATIONS v7 L7-16, CLAUDE-R398 part 5, GPT-ASTRA-R38): browsing an unclaimed body builds nothing.
   The probe walks the real card (previous / next / claim / go) and reads what the page made of it: the body's own planet
   stays null while it is browsed, nothing is written to the save store and the current world is untouched; the card says
   Not surveyed for every number that needs a world; no surface action is offered before a claim; and the claim builds the
   world once, from that body's own seed, flux and tilt, and going away and back reuses it. It cannot count random draws
   directly, so it reads creation itself: ensurePlanet is the only place a body's world is made, and a body with no planet
   has had no constructor run. One run per pin, failures kept.
   Run: Q= W=430 H=932 node tests/serve.js tests/v_m1_l02_preview.js */
module.exports = async (page, log) => {
  let pass = 0, fail = 0;
  const check = (n, ok, d) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (d === undefined ? '' : ' ' + JSON.stringify(d))); };
  const wait = ms => page.waitForTimeout(ms);
  await page.waitForFunction(() => window.__planet && window.__sys && window.Saves, null, { timeout: 60000 });
  await page.evaluate(() => {
    if (window.__startScreen) __startScreen.close();
    const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click();
    window.__m1 = { writes: 0 };
    const realIdb = window.__save.idb;
    window.__save.idb = (mode, fn) => { if (mode === 'readwrite') window.__m1.writes++; return realIdb(mode, fn); };
    window.__m1.click = a => { const el = document.querySelector('#legend [data-sys="' + a + '"]'); if (el) el.click(); return !!el; };
    window.__m1.card = () => (document.getElementById('legend') || {}).innerHTML || '';
    window.__m1.to = i => { let g = 0; while (window.__sys().sel !== i && g++ < 12) { if (!window.__m1.click('next')) break; } return window.__sys().sel; };
  });
  await wait(300);
  const start = await page.evaluate(async () => {
    document.querySelector('#views [data-v="system"]').click();
    await new Promise(r => setTimeout(r, 250));
    const S = window.__sys(), B = S.system.bodies;
    return { view: S.view, sel: S.sel, home: S.system.home, unclaimed: B.map((b, i) => i).filter(i => !B[i].claimed), built: B.filter(b => b.planet).length };
  });
  log('solar system at the start: ' + JSON.stringify(start));
  check('the solar system view is on and has an unclaimed body', start.view === 'system' && start.unclaimed.length > 0, start);
  const target = start.unclaimed.find(i => i !== start.sel);
  if (target === undefined) { log(pass + ' passed, ' + fail + ' failed'); return { passed: pass, failed: fail }; }

  /* ---- browse to it: the card must not build the world ---- */
  const at = await page.evaluate(async t => {
    const d = ms => new Promise(r => setTimeout(r, ms));
    const B = window.__sys().system.bodies, b = B[t], world = window.__planet;
    window.__m1.writes = 0;
    const sel = window.__m1.to(t); await d(200);
    const card = window.__m1.card();
    return { sel, planet: !!b.planet, built: B.filter(x => x.planet).length, writes: window.__m1.writes, sameWorld: window.__planet === world,
      hasClaim: !!document.querySelector('#legend [data-sys="claim"]'), hasGo: !!document.querySelector('#legend [data-sys="go"]'),
      hasLook: /Look at its surface/.test(card), name: card.indexOf(b.name) >= 0, ord: /planet/.test(card),
      surveyed: (card.match(/Not surveyed/g) || []).length, degrees: /°C/.test(card),
      rows: { tilt: /Axial tilt/.test(card), sun: /Sunlight/.test(card), moons: /Moons/.test(card) },
      seed: b.seed, flux: +b.flux.toFixed(3), tilt: +b.tilt.toFixed(3) };
  }, target);
  log('the card on the unclaimed body: ' + JSON.stringify(at));
  check('browsing reaches the body', at.sel === target, { sel: at.sel, target });
  check('M1-L02 browsing an unclaimed body creates no planet', at.planet === false && at.built === start.built, { planet: at.planet, built: at.built, before: start.built });
  check('M1-L02 browsing writes nothing to the save store', at.writes === 0, at.writes);
  check('M1-L02 browsing leaves the current world alone', at.sameWorld === true, at.sameWorld);
  check('the preview keeps the frame: name, ordinal, tilt, sunlight, moons', at.name && at.ord && at.rows.tilt && at.rows.sun && at.rows.moons, at.rows);
  check('unknown is said as Not surveyed, never as zero or a temperature', at.surveyed >= 4 && at.degrees === false, { surveyed: at.surveyed, degrees: at.degrees });
  check('the claim is offered with the same wording', at.hasClaim === true, at.hasClaim);
  check('no surface action is offered before the claim', at.hasGo === false && at.hasLook === false, { go: at.hasGo, look: at.hasLook });

  /* ---- away and back: still nothing built ---- */
  const back = await page.evaluate(async t => {
    const d = ms => new Promise(r => setTimeout(r, ms));
    const B = window.__sys().system.bodies, b = B[t], world = window.__planet;
    window.__m1.writes = 0;
    window.__m1.click('next'); await d(150);
    const away = window.__sys().sel;
    window.__m1.click('prev'); await d(200);
    return { sel: window.__sys().sel, away, planet: !!b.planet, built: B.filter(x => x.planet).length, writes: window.__m1.writes, sameWorld: window.__planet === world };
  }, target);
  log('after browsing away and back: ' + JSON.stringify(back));
  check('browsing away and back returns to the same body', back.sel === target && back.away !== target, back);
  check('M1-L02 the return visit still creates nothing', back.planet === false && back.built === start.built && back.writes === 0 && back.sameWorld === true, back);

  /* ---- a save from before this branch: cur on an unclaimed body (M1L02-RESTORE-F1) ---- */
  const restored = await page.evaluate(async t => {
    const d = ms => new Promise(r => setTimeout(r, ms));
    const S0 = window.__sys(), home = S0.system.home, g = window.__save.snapshotGame();
    g.cur = t; /* the old page could save while the system card stood on an unclaimed body */
    window.__save.restoreGame(g); await d(400);
    const S = window.__sys(), B = S.system.bodies;
    return { cur: S.cur, sel: S.sel, view: S.view, home, target: t, claimed: !!(B[S.cur] && B[S.cur].claimed),
      onPlanet: !!(B[S.cur] && window.__planet === B[S.cur].planet), targetPlanet: !!B[t].planet, built: B.filter(x => x.planet).length };
  }, target);
  log('restoring a save whose current body is unclaimed: ' + JSON.stringify(restored));
  check('M1L02-RESTORE-F1 restore falls back to a claimed world when the saved body is unclaimed', restored.cur !== target && restored.claimed === true && restored.onPlanet === true, restored);
  check('M1L02-RESTORE-F1 the fallback is the home world', restored.cur === restored.home, restored);
  check('M1L02-RESTORE-F1 the restore builds nothing for the unclaimed body', restored.targetPlanet === false && restored.built === start.built, restored);

  /* ---- a dive into an unclaimed body stays on the system card (M1L02-DIVE-F2) ---- */
  const dive = await page.evaluate(async t => {
    const d = ms => new Promise(r => setTimeout(r, ms));
    document.querySelector('#views [data-v="system"]').click(); await d(250);
    window.__m1.to(t); await d(200);
    const world = window.__planet, before = window.__sys();
    const ret = window.__zoomStep(2); await d(300);
    const S = window.__sys();
    return { ret, view: S.view, sel: S.sel, cur: S.cur, world: before.cur, sameWorld: window.__planet === world, target: t, claimed: !!S.system.bodies[t].planet };
  }, target);
  log('zooming into an unclaimed body: ' + JSON.stringify(dive));
  check('M1L02-DIVE-F2 a dive into an unclaimed body stays on the system card', dive.view === 'system' && dive.sel === target && dive.sameWorld === true, dive);
  check('M1L02-DIVE-F2 the dive builds nothing and changes no world', dive.claimed === false && dive.cur === dive.world, dive);

  /* ---- the claim: one world, from this body's own data ---- */
  const claim = await page.evaluate(async t => {
    const d = ms => new Promise(r => setTimeout(r, ms));
    document.querySelector('#views [data-v="system"]').click(); await d(200); window.__m1.to(t); await d(200); /* after the restore and dive checks, the card must be back on the body */
    const B = window.__sys().system.bodies, b = B[t], world = window.__planet;
    window.__grant(1000000);
    window.__m1.writes = 0;
    const clicked = window.__m1.click('claim'); await d(600);
    const P = b.planet, card = window.__m1.card();
    return { clicked, claimed: b.claimed, planet: !!P, built: B.filter(x => x.planet).length, sameWorld: window.__planet === world,
      p: P ? { seed: P.p.seed, solar: +P.p.solar.toFixed(3), tilt: +P.p.tilt.toFixed(3) } : null,
      seed: b.seed, flux: +b.flux.toFixed(3), tilt: +b.tilt.toFixed(3),
      hasGo: !!document.querySelector('#legend [data-sys="go"]'), hasLook: /Look at its surface/.test(card),
      owns: /Owned/.test(card), claims: /Claim this planet/.test(card) };
  }, target);
  log('after the claim: ' + JSON.stringify(claim));
  check('the claim lands and builds exactly one world', claim.claimed === true && claim.planet === true && claim.built === start.built + 1, claim);
  check('the claim does not change the world in view', claim.sameWorld === true, claim.sameWorld);
  check('the world is the one this body makes: its own seed, flux and tilt', !!claim.p && claim.p.seed === claim.seed && claim.p.solar === claim.flux && Math.abs(claim.p.tilt - claim.tilt) < 1e-9, claim.p);
  check('the claimed card offers the surface and drops the claim', claim.hasGo === true && claim.claims === false && claim.owns === true, claim);
  check('the claimed card offers no Look at its surface button', claim.hasLook === false, claim.hasLook);

  /* ---- the surface, home, then back: one world, reused ---- */
  const surf = await page.evaluate(async t => {
    const d = ms => new Promise(r => setTimeout(r, ms));
    const S = window.__sys(), B = S.system.bodies, P = B[t].planet, h = S.system.home;
    window.__m1.click('go'); await d(700);
    const one = { view: window.__sys().view, cur: window.__sys().cur, same: window.__planet === P };
    document.querySelector('#views [data-v="system"]').click(); await d(250);
    window.__m1.to(h); window.__m1.click('go'); await d(600);
    document.querySelector('#views [data-v="system"]').click(); await d(250);
    window.__m1.to(t); window.__m1.click('go'); await d(600);
    return { one, view: window.__sys().view, cur: window.__sys().cur, same: window.__planet === P, built: B.filter(x => x.planet).length };
  }, target);
  log('the surface, home, then back: ' + JSON.stringify(surf));
  check('the surface opens on the world the claim built', surf.one.view === 'surface' && surf.one.cur === target && surf.one.same === true, surf.one);
  check('M1-L02 a second visit reuses the same world and builds nothing', surf.same === true && surf.built === start.built + 1, surf);

  log(pass + ' passed, ' + fail + ' failed');
  return { passed: pass, failed: fail };
};
