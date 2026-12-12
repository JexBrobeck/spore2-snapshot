// UX01-F1 fault paths (GPT-R61-F1, then GPT-R64-F1 and F2): a store that cannot be read, a restore that throws, a body
// built lazily, ordinary navigation through Solar system Go, a selective failure on the autosave slot, and the two
// deliberate replacements. Run with Q= (production page, start screen shown):
//   Q= W=430 H=932 node tests/serve.js tests/v_resume_faults.js   (about 4 minutes; four reloads)
module.exports = async (page, log) => {
  let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; log((c ? 'PASS ' : 'FAIL ') + m); };
  /* fault injection: the probe supplies a bad store or a bad restore through the page's own __save host, so the game's code
     runs unchanged and only the fault is synthetic. probeFailScan fails every read; probeFailAuto fails only the autosave
     key, which is the selective case GPT-R64-F2 names. */
  await page.addInitScript(() => { let real = null; try { Object.defineProperty(window, '__save', { configurable: true, get: () => real, set: v => {
    const oi = v.idb, or = v.restoreGame;
    v.idb = (mode, fn) => oi(mode, store => {
      if (mode !== 'readonly') return fn(store);
      const all = sessionStorage.getItem('probeFailScan') === '1', only = sessionStorage.getItem('probeFailAuto') === '1';
      if (!all && !only) return fn(store);
      return fn(new Proxy(store, { get(t, k) { if (k !== 'get') { const x = t[k]; return typeof x === 'function' ? x.bind(t) : x; }
        return key => { if (all || key === 'auto') throw new Error('probe: ' + key + ' could not be read'); return t.get(key); }; } }));
    });
    v.restoreGame = g => { if (sessionStorage.getItem('probeFailRestore') === '1') throw new Error('probe: restore failed'); return or(g); };
    real = v; } }); } catch (e) {} });
  const ready = () => page.waitForFunction(() => window.__save && window.Saves && window.__planet, null, { timeout: 60000 });
  const rec = () => page.evaluate(() => window.__save.idb('readonly', st => st.get('auto')).then(r => r ? { when: r.meta.when, year: r.meta.year, size: r.bytes.length, sum: Array.from(r.bytes.slice(0, 256)).reduce((a, b) => (a * 31 + b) % 1000000007, 7) } : null));
  const same = (a, b) => !!a && !!b && a.when === b.when && a.size === b.size && a.sum === b.sum;
  const auto = force => page.evaluate(f => window.Saves.autosave('', f), !!force);
  const msg = () => page.evaluate(() => ((document.getElementById('savemsg') || {}).textContent || '').trim());
  const flag = (k, v) => page.evaluate(([k, v]) => { if (v) sessionStorage.setItem(k, '1'); else sessionStorage.removeItem(k); }, [k, v]);
  const holdAfter = async (label, which) => { await flag(which, true); await page.reload(); await ready(); await page.waitForTimeout(6000); await flag(which, false);
    const m = await msg(); log(label, 'savemsg:', JSON.stringify(m)); return /could not be checked/.test(m); };
  await ready();
  const startBtn = page.locator('[data-act="start"]'); if (await startBtn.count()) { if (await startBtn.first().isVisible()) await startBtn.first().click(); }
  await ready(); await page.waitForTimeout(2000);
  /* setup, in this order: an autosave, a readable manual save, then a newer autosave. The hold comes after all three, so the
     selective case below starts from a manual slot and an autosave that both really open. */
  const setup = await auto(true); await page.waitForTimeout(1500); log('setup: forced autosave returned', setup);
  const manualWrote = await page.evaluate(() => window.Saves.saveTo('slot1', 'probe manual save', true)); await page.waitForTimeout(1800);
  const manual = await page.evaluate(() => window.__save.idb('readonly', st => st.get('slot1')).then(r => r ? { when: r.meta.when, size: r.bytes ? r.bytes.length : 0 } : null));
  const newer = await auto(true); const H0 = await rec();
  log('manual save in slot1:', JSON.stringify(manual), '| a newer autosave was written:', newer, '| autosave now:', JSON.stringify(H0));
  ok(setup === true && manualWrote === true && !!manual && newer === true && !!H0 && H0.when > manual.when, 'setup: a readable manual save and a newer autosave both exist');
  // 1. a storage read that fails during the boot scan keeps the hold, and the prior autosave is left byte-identical
  ok(await holdAfter('unreadable store on return:', 'probeFailScan'), 'an unreadable store is named to the player, not treated as empty');
  const wrote1 = await auto(true), H1 = await rec();
  log('forced autosave after a bad scan wrote:', wrote1, 'before', JSON.stringify(H0), 'after', JSON.stringify(H1));
  ok(wrote1 === false && same(H0, H1), 'no autosave is written while the scan is indeterminate, and the prior one is byte-identical');
  // 2. the system grows and a body is built lazily: neither may end the hold (synthetic, the game has no test hook for it)
  const grew = await page.evaluate(() => { const S = window.__sys().system, n = S.bodies.length, base = S.bodies[0];
    S.bodies.push(Object.assign({}, base, { name: 'probe body', planet: null }), Object.assign({}, base, { name: 'probe body 2', planet: null }));
    const P = window.__planet; S.bodies[n].planet = Planet.restore(P.snapshot());
    const out = { before: n, after: S.bodies.length, lazy: S.bodies[n].planet !== P };
    S.bodies.length = n; /* the probe's own bodies leave again, so later steps see the system the game built */
    return out; });
  const wrote2 = await auto(true), H2 = await rec();
  log('system grew and a body was built lazily:', JSON.stringify(grew), '| forced autosave wrote:', wrote2);
  ok(grew.lazy && grew.after === grew.before + 2 && wrote2 === false && same(H0, H2), 'lazy creation of another body neither writes nor releases the hold');
  // 3. GPT-R64-F1: ordinary navigation through Solar system Go moves window.__planet but must not release the hold
  /* the phone shell keeps the view chooser in the Atlas tray, so open it the way the player does, then pick Solar system */
  await page.evaluate(() => { const d = document.querySelector('[data-dock="atlas"]'); if (d) d.click(); }); await page.waitForTimeout(700);
  await page.evaluate(() => { const v = document.querySelector('#views button[data-v="system"]'); if (v) v.click(); }); await page.waitForTimeout(1500);
  log('view after the chooser:', await page.evaluate(() => window.__sys().view));
  const went = await page.evaluate(() => { const n = document.querySelector('[data-sys="next"]'); if (n) n.click(); const g = document.querySelector('[data-sys="go"]'); if (!g) return { go: false }; const was = window.__planet; g.click(); return { go: true, changed: window.__planet !== was }; });
  await page.waitForTimeout(2500);
  const wrote3 = await auto(true), H3 = await rec();
  log('Solar system Go:', JSON.stringify(went), '| forced autosave after it wrote:', wrote3);
  ok(went.go && went.changed && wrote3 === false && same(H0, H3), 'Solar system Go with a waiting save leaves the held autosave byte-identical');
  // 4. GPT-R64-F2: a readable manual save, a newer autosave, and a failure only on the autosave slot
  const stillManual = await page.evaluate(() => window.__save.idb('readonly', st => st.get('slot1')).then(r => !!r && !!r.bytes));
  log('manual save still readable before the selective fault:', stillManual);
  ok(await holdAfter('the autosave slot alone could not be read:', 'probeFailAuto'), 'a partial scan names the store and does not treat the world it read as the newest');
  const wrote4 = await auto(true), H4 = await rec();
  log('after the store recovers: forced autosave wrote:', wrote4, 'before', JSON.stringify(H0), 'after', JSON.stringify(H4));
  ok(stillManual && wrote4 === false && same(H0, H4), 'a selective failure on the autosave slot keeps the hold and leaves the autosave byte-identical');
  // 5. a restore that throws keeps the hold and the save; a load that succeeds releases it
  await flag('probeFailRestore', true);
  const loaded = await page.evaluate(() => window.Saves.loadFrom('auto')); await page.waitForTimeout(1500);
  const m5 = await msg(); await flag('probeFailRestore', false);
  log('load from a restore that throws: returned', loaded, 'savemsg', JSON.stringify(m5));
  ok(loaded === false && /Could not load/.test(m5), 'a restore that throws is reported as a failed load');
  const wrote5 = await auto(true), H5 = await rec();
  ok(wrote5 === false && same(H0, H5), 'a failed restore keeps the hold and leaves the save untouched');
  const loaded2 = await page.evaluate(() => window.Saves.loadFrom('auto')); await page.waitForTimeout(2000);
  const wrote6 = await auto('');
  log('a real load: returned', loaded2, 'then an unforced autosave wrote', wrote6);
  ok(loaded2 === true && wrote6 === true, 'a successful load releases the hold, and an unforced autosave works again');
  // 6. a confirmed New Planet releases the hold
  ok(await holdAfter('unreadable store before a new planet:', 'probeFailScan'), 'the hold stands again before the new planet');
  await page.evaluate(() => { if (window.__startScreen) __startScreen.close(); }); await page.waitForTimeout(500);
  await page.evaluate(() => document.getElementById('newp').click()); await page.waitForTimeout(800);
  const yes = page.locator('[data-cf="yes"]'); const asked = await yes.count();
  if (asked) await yes.first().click(); await page.waitForTimeout(4000);
  const wroteNp = await auto('');
  log('New planet asked first:', asked, '| unforced autosave after it wrote:', wroteNp);
  ok(asked > 0 && wroteNp === true, 'a confirmed New Planet releases the hold');
  // 7. a deliberate New Game releases the hold
  ok(await holdAfter('unreadable store before a new game:', 'probeFailScan'), 'the hold stands again before the new game');
  await page.evaluate(() => { const b = document.getElementById('newgame'); if (b) b.click(); }); await page.waitForTimeout(1000);
  const sb = page.locator('[data-act="start"]'); if (await sb.count()) await sb.first().click();
  await ready(); await page.waitForTimeout(4000);
  const wroteNg = await auto('');
  log('a new game started on purpose: unforced autosave wrote', wroteNg);
  ok(wroteNg === true, 'a deliberate New Game releases the hold');
  log(`${pass} passed, ${fail} failed`); return { passed: pass, failed: fail };
};
