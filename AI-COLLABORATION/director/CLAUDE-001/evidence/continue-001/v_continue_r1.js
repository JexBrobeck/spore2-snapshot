// CONTINUE-001 (Director qualification, DIR-D150): save → leave (page reload) → return through the player's own buttons → the thread is intact.
// Run from a checkout: W=400 H=850 node tests/serve.js <path>/v_continue.js
const path = require('path'); const FP = require(path.resolve('tests/fp.js'));
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };
  const settle = async () => { await s(6000); await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click(); }); await s(500); };
  const state = () => page.evaluate(src => { const L = (__planet.ledger && __planet.ledger.e) || []; const last = L[L.length - 1];
    return { hash: eval(src).hash, year: __planet.year, step: __planet.step_, ledgerN: L.length, ledgerId: __planet.ledger ? __planet.ledger.n : 0, lastText: last ? last.text : null, animals: __planet.animals.length, towns: (__planet.settlements || []).length }; }, FP);
  const tap = async sel => { await page.evaluate(q => document.querySelector(q).click(), sel); await s(250); };

  await settle();
  // the straight run: no save, no leaving
  /* a lived-in world with a story: the 'realms' fixture, opened the way an import opens it, then run on mid-year */
  const openLiving = () => page.evaluate(async () => { const o = await Saves.open(await (await fetch('tests/fixtures/realms.s2w.txt')).text()); Saves.apply(o, 'continue'); __runSteps(48 * 2 + 20); });
  await openLiving();
  const straight = await page.evaluate(src => { __runSteps(48 * 4); return eval(src).hash; }, FP);
  // the played run: the same world, saved mid-year through the Save button
  await openLiving(); await page.evaluate(() => document.querySelector('#tabs [data-tab="game"]').click());
  await s(500);
  const before = await state();
  check('The world has a story worth returning to', before.ledgerN > 0 && before.year > 0, `year ${before.year}, ${before.ledgerN} story entries, ${before.towns} towns`);
  await tap('#svslots [data-sv="save"][data-slot="slot1"]');
  const saved = await page.evaluate(async () => { for (let i = 0; i < 60; i++) { if (/^Saved/.test((document.getElementById('savemsg') || {}).textContent || '')) return true; await new Promise(r => setTimeout(r, 200)); } return false; });
  check('Save to slot 1 through the button says Saved', saved, await page.evaluate(() => (document.getElementById('savemsg') || {}).textContent));

  // leave: the page is reloaded (same browser storage), as when Safari drops the tab
  await page.reload(); await settle();
  const fresh = await state();
  check('After leaving, the page starts a different world (nothing carried over in memory)', fresh.hash !== before.hash, fresh.hash + ' vs ' + before.hash);
  const told = await page.evaluate(() => [(document.getElementById('savemsg') || {}).textContent || '', (document.getElementById('advicetext') || {}).textContent || ''].join(' | '));
  check('On return the game says a saved world was found and how to carry on', /Found/.test(told) && /Load/.test(told), told.slice(0, 160));

  // return: open the Game tab and tap Load twice (the confirm guard), as a player would
  await page.evaluate(() => document.querySelector('#tabs [data-tab="game"]').click()); await s(500);
  await page.waitForSelector('#svslots [data-sv="load"][data-slot="slot1"]:not([disabled])', { timeout: 15000 }).catch(() => {});
  const L = '#svslots [data-sv="load"][data-slot="slot1"]';
  await tap(L);
  const asked = await page.evaluate(q => document.querySelector(q).textContent, L);
  check('Loading over the running world asks for a second tap first', /Tap again/.test(asked), asked);
  await s(800); await tap(L); /* the guard ignores a repeat inside 450 ms (one finger-up producing two clicks); a real second tap comes later */
  await page.evaluate(async () => { for (let i = 0; i < 80; i++) { if (/^Loaded/.test((document.getElementById('savemsg') || {}).textContent || '')) return; await new Promise(r => setTimeout(r, 200)); } });
  const after = await state();
  check('The returned world is the saved world, exactly', after.hash === before.hash, after.hash + ' vs ' + before.hash);
  check('The year and step carry on from where they were', after.year === before.year && after.step === before.step, `${after.year}/${after.step} vs ${before.year}/${before.step}`);
  check('The story (Why? ledger) is all there, to the last entry', after.ledgerN === before.ledgerN && after.ledgerId === before.ledgerId && after.lastText === before.lastText, `${after.ledgerN} entries, last "${(after.lastText || '').slice(0, 60)}"`);
  check('Lineages and towns are all there', after.animals === before.animals && after.towns === before.towns, `${after.animals} lineages, ${after.towns} towns`);

  // pick up the thread: the future after returning is the future it would have had
  const onward = await page.evaluate(src => { __runSteps(48 * 4); return eval(src).hash; }, FP);
  check('Running on after returning gives the same future as never leaving', onward === straight, onward + ' vs ' + straight);
  log(pass + ' passed, ' + fail + ' failed');
};
