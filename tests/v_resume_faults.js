// UX01-F1 fault paths (GPT-R61-F1, GPT-R64-F1 and F2, then GPT-R65): a store that cannot be read, a restore that throws,
// a body built lazily, Solar system Go, a selective autosave failure, save routes that fire while the scan or a load is
// still pending, export and import during the hold, the legacy manual fallback, ?nostart, a write in flight across a reload,
// a second tab, and the two deliberate replacements. Run with Q= (production page):
//   Q= W=430 H=932 node tests/serve.js tests/v_resume_faults.js   (about 6 minutes; six reloads)
module.exports = async (page, log) => {
  let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; log((c ? 'PASS ' : 'FAIL ') + m); };
  /* fault injection: the probe supplies a bad store, a slow store or a bad restore through the page's own __save host, so the
     game's code runs unchanged and only the fault is synthetic. probeFailScan fails every read, probeFailAuto fails only the
     autosave key, probeSlow delays every read so a save route can be fired while the scan or a load is still pending. */
  await page.addInitScript(() => { let real = null; try { Object.defineProperty(window, '__save', { configurable: true, get: () => real, set: v => {
    const oi = v.idb, or = v.restoreGame;
    v.idb = (mode, fn) => {
      const slow = +(sessionStorage.getItem('probeSlow') || 0);
      const run = store => {
        if (mode !== 'readonly') return fn(store);
        const all = sessionStorage.getItem('probeFailScan') === '1', only = sessionStorage.getItem('probeFailAuto') === '1';
        if (!all && !only) return fn(store);
        return fn(new Proxy(store, { get(t, k) { if (k !== 'get') { const x = t[k]; return typeof x === 'function' ? x.bind(t) : x; }
          return key => { if (all || key === 'auto') throw new Error('probe: ' + key + ' could not be read'); return t.get(key); }; } }));
      };
      return slow > 0 && mode === 'readonly' ? new Promise(r => setTimeout(() => r(oi(mode, run)), slow)) : oi(mode, run);
    };
    v.restoreGame = g => { if (sessionStorage.getItem('probeFailRestore') === '1') throw new Error('probe: restore failed'); return or(g); };
    real = v; } }); } catch (e) {} });
  const ready = () => page.waitForFunction(() => window.__save && window.Saves && window.__planet, null, { timeout: 60000 });
  const rec = () => page.evaluate(() => window.__save.idb('readonly', st => st.get('auto')).then(r => r ? { when: r.meta.when, year: r.meta.year, size: r.bytes.length, sum: Array.from(r.bytes.slice(0, 256)).reduce((a, b) => (a * 31 + b) % 1000000007, 7) } : null));
  const same = (a, b) => !!a && !!b && a.when === b.when && a.size === b.size && a.sum === b.sum;
  const auto = force => page.evaluate(f => window.Saves.autosave('', f), !!force);
  const msg = () => page.evaluate(() => ((document.getElementById('savemsg') || {}).textContent || '').trim());
  const flag = (k, v) => page.evaluate(([k, v]) => { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, String(v)); }, [k, v]);
  const holdAfter = async (label, which) => { await flag(which, 1); await page.reload(); await ready(); await page.waitForTimeout(6000); await flag(which, null);
    const m = await msg(); log(label, 'savemsg:', JSON.stringify(m)); return /could not be checked/.test(m); };
  await ready();
  const startBtn = page.locator('[data-act="start"]'); if (await startBtn.count()) { if (await startBtn.first().isVisible()) await startBtn.first().click(); }
  await ready(); await page.waitForTimeout(2000);
  /* setup, in this order: an autosave, a readable manual save, then a newer autosave. The hold comes after all three. */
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
    S.bodies.length = n; return out; });
  const wrote2 = await auto(true), H2 = await rec();
  log('system grew and a body was built lazily:', JSON.stringify(grew), '| forced autosave wrote:', wrote2);
  ok(grew.lazy && grew.after === grew.before + 2 && wrote2 === false && same(H0, H2), 'lazy creation of another body neither writes nor releases the hold');
  // 3. GPT-R64-F1: ordinary navigation through Solar system Go moves window.__planet but must not release the hold
  await page.evaluate(() => { const d = document.querySelector('[data-dock="atlas"]'); if (d) d.click(); }); await page.waitForTimeout(700);
  await page.evaluate(() => { const v = document.querySelector('#views button[data-v="system"]'); if (v) v.click(); }); await page.waitForTimeout(1500);
  const went = await page.evaluate(() => { const n = document.querySelector('[data-sys="next"]'); if (n) n.click(); const g = document.querySelector('[data-sys="go"]'); if (!g) return { go: false }; const was = window.__planet; g.click(); return { go: true, changed: window.__planet !== was }; });
  await page.waitForTimeout(2500);
  const wrote3 = await auto(true), H3 = await rec();
  log('Solar system Go:', JSON.stringify(went), '| forced autosave after it wrote:', wrote3);
  ok(went.go && went.changed && wrote3 === false && same(H0, H3), 'Solar system Go with a waiting save leaves the held autosave byte-identical');
  // 4. GPT-R64-F2: a readable manual save, a newer autosave, and a failure only on the autosave slot
  const stillManual = await page.evaluate(() => window.__save.idb('readonly', st => st.get('slot1')).then(r => !!r && !!r.bytes));
  ok(await holdAfter('the autosave slot alone could not be read:', 'probeFailAuto'), 'a partial scan names the store and does not treat the world it read as the newest');
  const wrote4 = await auto(true), H4 = await rec();
  log('after the store recovers: forced autosave wrote:', wrote4, 'before', JSON.stringify(H0), 'after', JSON.stringify(H4));
  ok(stillManual && wrote4 === false && same(H0, H4), 'a selective failure on the autosave slot keeps the hold and leaves the autosave byte-identical');
  // 5. a restore that throws keeps the hold and the save; a load that succeeds releases it
  await flag('probeFailRestore', 1);
  const loaded = await page.evaluate(() => window.Saves.loadFrom('auto')); await page.waitForTimeout(1500);
  const m5 = await msg(); await flag('probeFailRestore', null);
  log('load from a restore that throws: returned', loaded, 'savemsg', JSON.stringify(m5));
  ok(loaded === false && /Could not load/.test(m5), 'a restore that throws is reported as a failed load');
  const wrote5 = await auto(true), H5 = await rec();
  ok(wrote5 === false && same(H0, H5), 'a failed restore keeps the hold and leaves the save untouched');
  // 6. GPT-R65: the forced timer, the hidden tab and the goal route all land on the same gate while the scan is pending
  await flag('probeSlow', 4000); await flag('probeFailScan', 1); await page.reload();
  await page.waitForTimeout(1200); /* the scan is still pending: every read is 4 s slow */
  const pending = await page.evaluate(() => ({ hold: !!(window.Saves && window.Saves.autosave), saves: !!window.Saves }));
  const routeTimer = await page.evaluate(() => window.Saves.autosave('', true));
  const routeHidden = await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); return window.Saves.autosave('', true); });
  const routeGoal = await page.evaluate(() => window.Saves.autosave('after a goal', true));
  await ready(); await page.waitForTimeout(5000); await flag('probeSlow', null); await flag('probeFailScan', null);
  const H6 = await rec();
  log('save routes while the scan was pending:', JSON.stringify({ pending, routeTimer, routeHidden, routeGoal }), '| autosave now:', JSON.stringify(H6));
  ok(pending.saves && routeTimer === false && routeHidden === false && routeGoal === false, 'the forced timer, the hidden tab and the goal route are refused while the boot scan is pending');
  ok(same(H0, H6), 'a save route fired while the scan was pending leaves the original autosave byte-identical');
  // 7. a save route while a load is still pending: the hold is not released until the restore returns
  const pendingLoad = await page.evaluate(async () => { const p = window.Saves.loadFrom('auto'); const during = await window.Saves.autosave('', true); const done = await p; return { during, done }; });
  await page.waitForTimeout(1500);
  log('a forced save fired while a load was pending:', JSON.stringify(pendingLoad));
  ok(pendingLoad.during === false, 'a forced save is refused while a load is still pending, before the restore returns');
  // 8. export and the pre-action autosave during the hold; import cancelled does not release, a committed import does
  ok(await holdAfter('unreadable store before export and import:', 'probeFailScan'), 'the hold stands again before export and import');
  const H7 = await rec();
  const exp = await page.evaluate(async () => { const b = document.getElementById('svexport'); if (b) b.click(); await new Promise(r => setTimeout(r, 1500)); return !!document.querySelector('#svexptext'); });
  await page.waitForTimeout(1000);
  const H8 = await rec();
  log('export during the hold:', exp, '| autosave after export:', JSON.stringify(H8));
  ok(exp && same(H7, H8), 'exporting during the hold writes no autosave');
  await page.evaluate(t => { window.__probeFixture = t; }, require('fs').readFileSync(require('path').join(__dirname, 'fixtures', 'young.s2w.txt'), 'utf8'));
  const impOpen = await page.evaluate(() => { const b = document.getElementById('svimport'); if (b) b.click(); const box = document.getElementById('svimp'); const c = document.getElementById('svimpclose'); if (c) c.click(); return !!box; });
  const H9 = await rec();
  ok(impOpen && same(H7, H9), 'opening and cancelling the import panel writes no autosave and releases nothing');
  const imported = await page.evaluate(async () => { const b = document.getElementById('svimport'); if (b) b.click();
    const ta = document.getElementById('svpaste'); ta.value = window.__probeFixture; document.getElementById('svcheck').click(); await new Promise(r => setTimeout(r, 3000));
    const go = document.getElementById('svload'); if (go) go.click(); await new Promise(r => setTimeout(r, 3500));
    return { applied: !!go, msg: (document.getElementById('savemsg') || {}).textContent || '' }; });
  await page.waitForTimeout(1500); const wroteImp = await auto('');
  log('a committed import:', JSON.stringify(imported), '| unforced autosave after it wrote:', wroteImp);
  ok(imported.applied && wroteImp === true, 'a committed import is a choice the player made, so it releases the hold and the autosave runs again');
  // 9. the legacy manual slot and a reload into ?nostart: a hold stands in both
  await page.evaluate(() => window.__save.idb('readwrite', st => st.put({ meta: { name: 'Older save', planet: 'Ixlo', when: Date.now() }, v: 1 }, 'manual')));
  ok(await holdAfter('a legacy manual save beside an unreadable store:', 'probeFailScan'), 'the legacy manual slot is found but the hold stands while the autosave slot cannot be read');
  await page.evaluate(() => window.__save.idb('readwrite', st => st.delete('slot1')));
  await page.evaluate(() => window.__save.idb('readwrite', st => st.put({ meta: { name: 'Older save', planet: 'Ixlo', when: 1, year: 3 }, v: 1 }, 'manual')));
  await page.waitForTimeout(800);
  const legacy = await page.evaluate(() => window.Saves.loadFrom('slot1')); await page.waitForTimeout(2500);
  const legacyMsg = await msg();
  const wroteLegacy = await auto('');
  log('the legacy manual slot, with slot1 removed:', legacy, 'savemsg', JSON.stringify(legacyMsg), '| unforced autosave after it wrote:', wroteLegacy);
  ok(legacy === false && wroteLegacy === false, 'a legacy record that holds no world is refused, and refusing it keeps the hold');
  await flag('probeFailScan', 1); await page.goto(page.url().split('?')[0] + '?nostart'); await page.waitForTimeout(7000); await flag('probeFailScan', null);
  const nostart = { shell: await page.evaluate(() => !!document.getElementById('stage')), msg: await msg() };
  const wroteNs = await auto(true);
  log('reload into ?nostart during a failed scan:', JSON.stringify(nostart), '| forced autosave wrote:', wroteNs);
  ok(/could not be checked/.test(nostart.msg) && wroteNs === false, '?nostart runs the same scan and keeps the same hold');
  // 10. a write in flight across a reload, then a second tab of the game
  const before10 = await rec();
  /* GPT-R70-F3: the record left after the reload must decode to one of the two legitimate worlds, compared in stored form:
     the world that was in the autosave before, or the world the in-flight write was carrying */
  const storedAuto = () => page.evaluate(async () => { const r = await window.__save.idb('readwrite', st => st.get('auto')); if (!r) return null; try { return window.Saves.hash((await window.Saves.open(r.bytes)).g); } catch (e) { return 'undecodable'; } });
  const prior10 = await storedAuto();
  const carried10 = await page.evaluate(async () => window.Saves.hash((await window.Saves.open(await window.Saves.encode(window.Saves.snapshot()))).g));
  const fired = page.evaluate(() => { const S = window.Saves; if (S.commitReplacement) S.commitReplacement('the probe'); return S.autosave('', true); }).catch(() => 'the page reloaded');
  await page.reload(); await ready(); await page.waitForTimeout(5000); await fired;
  const after10 = await rec(), left10 = await storedAuto();
  log('a write fired just before a reload:', JSON.stringify({ before: before10, after: after10, prior: prior10, carried: carried10, left: left10 }));
  ok(!!after10 && !!left10 && (left10 === prior10 || left10 === carried10), 'a write in flight across a reload leaves exactly one of the two legitimate worlds, decodable, never a torn third');
  ok(await holdAfter('unreadable store before a second tab:', 'probeFailScan'), 'the hold stands again before the second tab');
  const p2 = await page.context().newPage(); await p2.goto(page.url()); await p2.waitForFunction(() => window.__save && window.Saves && window.__planet, null, { timeout: 60000 }).catch(() => {});
  await p2.waitForTimeout(3000);
  const second = await p2.evaluate(() => ({ hold: !!(window.Saves && window.Saves.autosave), msg: (document.getElementById('savemsg') || {}).textContent || '' })).catch(() => null);
  const wroteTab = await p2.evaluate(() => window.Saves.autosave('', true)).catch(() => 'error');
  const afterTab = await rec(); await page.waitForTimeout(7000);
  const told = await msg();
  log('a second tab of the game:', JSON.stringify({ second, wroteTab, afterTab }), '| first tab now says:', JSON.stringify(told));
  ok(!!second, 'a second tab of the game opens; there is no cross-tab lock, so the first tab cannot stop it writing (stated, not prevented)');
  ok(/saved world changed while this tab was waiting/.test(told), 'the waiting tab tells the player when another tab has written over the waiting record');
  await p2.close();
  // 11. a confirmed New Planet releases the hold
  ok(await holdAfter('unreadable store before a new planet:', 'probeFailScan'), 'the hold stands again before the new planet');
  await page.evaluate(() => { if (window.__startScreen) __startScreen.close(); }); await page.waitForTimeout(500);
  await page.evaluate(() => document.getElementById('newp').click()); await page.waitForTimeout(800);
  const yes = page.locator('[data-cf="yes"]'); const asked = await yes.count();
  if (asked) await yes.first().click(); await page.waitForTimeout(4000);
  const wroteNp = await auto('');
  log('New planet asked first:', asked, '| unforced autosave after it wrote:', wroteNp);
  ok(asked > 0 && wroteNp === true, 'a confirmed New Planet releases the hold');
  // 12. a deliberate New Game releases the hold
  ok(await holdAfter('unreadable store before a new game:', 'probeFailScan'), 'the hold stands again before the new game');
  await page.evaluate(() => { const b = document.getElementById('newgame'); if (b) b.click(); }); await page.waitForTimeout(1000);
  const sb = page.locator('[data-act="start"]'); if (await sb.count()) await sb.first().click();
  await ready(); await page.waitForTimeout(4000);
  const wroteNg = await auto('');
  log('a new game started on purpose: unforced autosave wrote', wroteNg);
  ok(wroteNg === true, 'a deliberate New Game releases the hold');
  // 13. GPT-R68: the three in-place replacements end the hold only after their own confirmation says so and the replacement succeeds
  const arm = id => page.evaluate(i => { const b = document.getElementById(i); b.click(); return { text: b.textContent, armed: b.classList.contains('arm') }; }, id);
  const tapId = id => page.evaluate(i => document.getElementById(i).click(), id);
  // Reset to Earth-like: the armed label says it in plain words; an arm left to time out keeps the hold
  ok(await holdAfter('unreadable store before Reset to Earth-like:', 'probeFailScan'), 'the hold stands again before Reset to Earth-like');
  const earthArm = await arm('earth');
  log('Reset to Earth-like, first tap:', JSON.stringify(earthArm));
  ok(earthArm.armed && /autosave will then replace the waiting world/.test(earthArm.text), 'Reset to Earth-like asks in plain words that autosave will then replace the waiting world');
  await page.waitForTimeout(4600);
  const earthLeft = await page.evaluate(() => ({ armed: document.getElementById('earth').classList.contains('arm'), text: document.getElementById('earth').textContent }));
  const wroteEarthCancel = await auto('');
  log('Reset to Earth-like, the arm left to time out:', JSON.stringify(earthLeft), '| unforced autosave after it wrote:', wroteEarthCancel);
  ok(!earthLeft.armed && wroteEarthCancel === false, 'a Reset to Earth-like that is not confirmed changes nothing and keeps the hold');
  await arm('earth'); await page.waitForTimeout(700); await tapId('earth'); await page.waitForTimeout(4500);
  const wroteEarth = await auto('');
  log('a confirmed Reset to Earth-like: unforced autosave wrote', wroteEarth);
  ok(wroteEarth === true, 'a confirmed Reset to Earth-like releases the hold after the replacement succeeds');
  // New barren planet: the same, with its own confirmation and its own rejected path
  ok(await holdAfter('unreadable store before New barren planet:', 'probeFailScan'), 'the hold stands again before New barren planet');
  const barrenArm = await arm('barren');
  log('New barren planet, first tap:', JSON.stringify(barrenArm));
  ok(barrenArm.armed && /autosave will then replace the waiting world/.test(barrenArm.text), 'New barren planet asks in plain words that autosave will then replace the waiting world');
  await page.waitForTimeout(4600);
  const wroteBarrenCancel = await auto('');
  ok(wroteBarrenCancel === false, 'a New barren planet that is not confirmed changes nothing and keeps the hold');
  await arm('barren'); await page.waitForTimeout(700); await tapId('barren'); await page.waitForTimeout(5000);
  const wroteBarren = await auto('');
  log('a confirmed New barren planet: unforced autosave wrote', wroteBarren);
  ok(wroteBarren === true, 'a confirmed New barren planet releases the hold after the replacement succeeds');
  // New solar system: the question says it in plain words; Cancel keeps the hold, the confirmed answer releases it
  ok(await holdAfter('unreadable store before New solar system:', 'probeFailScan'), 'the hold stands again before New solar system');
  await tapId('newsys'); await page.waitForTimeout(700);
  const sysQ = await page.evaluate(() => { const q = document.getElementById('fr-confirm-q'), m = document.querySelector('[role="dialog"][aria-modal="true"]'); return { shown: !!(m && !m.hidden), text: q ? q.textContent : '' }; });
  log('New solar system, the question:', JSON.stringify(sysQ));
  ok(sysQ.shown && /autosave replace the world that is waiting to be loaded/.test(sysQ.text), 'New solar system asks in plain words that completing it lets autosave replace the waiting world');
  await page.evaluate(() => document.querySelector('[data-cf="no"]').click()); await page.waitForTimeout(1500);
  const wroteSysCancel = await auto('');
  log('New solar system, cancelled: unforced autosave wrote', wroteSysCancel);
  ok(wroteSysCancel === false, 'a New solar system that is cancelled changes nothing and keeps the hold');
  await tapId('newsys'); await page.waitForTimeout(700);
  await page.evaluate(() => document.querySelector('[data-cf="yes"]').click()); await page.waitForTimeout(4500);
  const wroteSys = await auto('');
  log('a confirmed New solar system: unforced autosave wrote', wroteSys);
  ok(wroteSys === true, 'a confirmed New solar system releases the hold after the whole system changed');
  log(`${pass} passed, ${fail} failed`); return { passed: pass, failed: fail };
};
