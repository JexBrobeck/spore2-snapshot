// UX01-F1 fault paths (GPT-R61-F1): a store that cannot be read, a restore that throws, a body built lazily, and the two
// deliberate replacements. Run with Q= (production page, start screen shown):
//   Q= W=430 H=932 node tests/serve.js tests/v_resume_faults.js   (about 3 minutes; three reloads)
module.exports = async (page, log) => {
  let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; log((c ? 'PASS ' : 'FAIL ') + m); };
  /* fault injection: the probe supplies a bad store or a bad restore through the page's own __save host, once chosen by a
     sessionStorage flag, so the game's code runs unchanged and only the fault is synthetic */
  await page.addInitScript(() => { let real = null; try { Object.defineProperty(window, '__save', { configurable: true, get: () => real, set: v => {
    const oi = v.idb, or = v.restoreGame;
    v.idb = (mode, fn) => (mode === 'readonly' && sessionStorage.getItem('probeFailScan') === '1') ? Promise.reject(new Error('probe: storage read failed')) : oi(mode, fn);
    v.restoreGame = g => { if (sessionStorage.getItem('probeFailRestore') === '1') throw new Error('probe: restore failed'); return or(g); };
    real = v; } }); } catch (e) {} });
  const ready = () => page.waitForFunction(() => window.__save && window.Saves && window.__planet, null, { timeout: 60000 });
  const rec = () => page.evaluate(() => window.__save.idb('readonly', st => st.get('auto')).then(r => r ? { when: r.meta.when, year: r.meta.year, size: r.bytes.length, sum: Array.from(r.bytes.slice(0, 256)).reduce((a, b) => (a * 31 + b) % 1000000007, 7) } : null));
  const same = (a, b) => !!a && !!b && a.when === b.when && a.size === b.size && a.sum === b.sum;
  const auto = force => page.evaluate(f => window.Saves.autosave('', f), !!force);
  const msg = () => page.evaluate(() => ((document.getElementById('savemsg') || {}).textContent || '').trim());
  const flag = (k, v) => page.evaluate(([k, v]) => { if (v) sessionStorage.setItem(k, '1'); else sessionStorage.removeItem(k); }, [k, v]);
  const holdAfterBadScan = async label => { await flag('probeFailScan', true); await page.reload(); await ready(); await page.waitForTimeout(6000); await flag('probeFailScan', false);
    const m = await msg(); log(label, 'savemsg:', JSON.stringify(m)); return /could not be checked/.test(m); };
  await ready();
  // a real autosave to protect (valid bytes, so a real load can succeed later)
  const startBtn = page.locator('[data-act="start"]'); if (await startBtn.count()) { if (await startBtn.first().isVisible()) await startBtn.first().click(); }
  await ready(); await page.waitForTimeout(2000);
  const setup = await auto(true); await page.waitForTimeout(1500); log('setup: forced autosave returned', setup); ok(setup === true, 'setup: a forced autosave was written');
  const A = await rec(); log('autosave to protect', JSON.stringify(A)); ok(!!A && A.size > 1000, 'a real autosave exists before the faults');
  // 1. a storage read that fails during the boot scan keeps the hold, and the prior autosave is left byte-identical
  ok(await holdAfterBadScan('unreadable store on return:'), 'an unreadable store is named to the player, not treated as empty');
  const H0 = await rec(), wrote1 = await auto(true), H1 = await rec();
  log('forced autosave after a bad scan wrote:', wrote1, 'before', JSON.stringify(H0), 'after', JSON.stringify(H1));
  ok(wrote1 === false, 'no autosave is written while the scan is indeterminate');
  ok(same(H0, H1), 'the prior autosave is byte-identical after the refused write');
  // 2. the system grows and a body is built lazily: neither may end the hold (synthetic, the game has no test hook for it)
  const grew = await page.evaluate(() => { const S = window.__sys().system, n = S.bodies.length;
    S.bodies.push({ name: 'probe body', planet: null }, { name: 'probe body 2', planet: null });
    const P = window.__planet; S.bodies[n].planet = Planet.restore(P.snapshot()); /* what ensurePlanet does for another body */
    return { before: n, after: S.bodies.length, lazy: S.bodies[n].planet !== P }; });
  log('system grew and a body was built lazily:', JSON.stringify(grew));
  const wrote2 = await auto(true), H2 = await rec();
  log('forced autosave after the system grew wrote:', wrote2);
  ok(grew.lazy && grew.after === grew.before + 2, 'the probe really added bodies and built one planet');
  ok(wrote2 === false && same(H0, H2), 'lazy creation of another body neither writes nor releases the hold');
  // 3. a restore that throws keeps the hold and the save; a load that succeeds releases it
  await flag('probeFailRestore', true);
  const loaded = await page.evaluate(() => window.Saves.loadFrom('auto')); await page.waitForTimeout(1500);
  const m3 = await msg(); await flag('probeFailRestore', false);
  log('load from a restore that throws: returned', loaded, 'savemsg', JSON.stringify(m3));
  ok(loaded === false && /Could not load/.test(m3), 'a restore that throws is reported as a failed load');
  const wrote3 = await auto(true), H3 = await rec();
  ok(wrote3 === false && same(H0, H3), 'a failed restore keeps the hold and leaves the save untouched');
  const loaded2 = await page.evaluate(() => window.Saves.loadFrom('auto')); await page.waitForTimeout(2000);
  const wrote4 = await auto('');
  log('a real load: returned', loaded2, 'then an unforced autosave wrote', wrote4);
  ok(loaded2 === true && wrote4 === true, 'a successful load releases the hold, and an unforced autosave works again');
  // 4. a confirmed New Planet releases the hold
  ok(await holdAfterBadScan('unreadable store before a new planet:'), 'the hold stands again before the new planet');
  await page.evaluate(() => { if (window.__startScreen) __startScreen.close(); }); await page.waitForTimeout(500);
  await page.evaluate(() => document.getElementById('newp').click()); await page.waitForTimeout(800);
  const yes = page.locator('[data-cf="yes"]'); const asked = await yes.count();
  if (asked) await yes.first().click(); await page.waitForTimeout(4000);
  const wroteNp = await auto('');
  log('New planet asked first:', asked, '| unforced autosave after it wrote:', wroteNp);
  ok(asked > 0 && wroteNp === true, 'a confirmed New Planet releases the hold');
  // 5. a deliberate New Game releases the hold
  ok(await holdAfterBadScan('unreadable store before a new game:'), 'the hold stands again before the new game');
  await page.evaluate(() => { const b = document.getElementById('newgame'); if (b) b.click(); }); await page.waitForTimeout(1000);
  const sb = page.locator('[data-act="start"]'); if (await sb.count()) await sb.first().click();
  await ready(); await page.waitForTimeout(4000);
  const wroteNg = await auto('');
  log('a new game started on purpose: unforced autosave wrote', wroteNg);
  ok(wroteNg === true, 'a deliberate New Game releases the hold');
  log(`${pass} passed, ${fail} failed`); return { passed: pass, failed: fail };
};
