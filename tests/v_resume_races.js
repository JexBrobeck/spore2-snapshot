// UX01-F1 races and partial loads (GPT-R70-F1, F2, F4): boot work still in flight must never override a choice the player made,
// the hold ends only when a load is complete, and the changed-save warning starts from the boot scan and stops when the hold ends.
// Run with Q= (production page):  Q= W=430 H=932 node tests/serve.js tests/v_resume_races.js   (about 5 minutes)
module.exports = async (page, log) => {
  let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; log((c ? 'PASS ' : 'FAIL ') + m); };
  /* fault injection through the page's own __save host, as in v_resume_faults: probeSlow delays every read, probeFailRestore
     makes restoreGame throw; the game's code runs unchanged */
  await page.addInitScript(() => { let real = null; try { Object.defineProperty(window, '__save', { configurable: true, get: () => real, set: v => {
    const oi = v.idb, or = v.restoreGame;
    v.idb = (mode, fn) => { const slow = +(sessionStorage.getItem('probeSlow') || 0); return slow > 0 && mode === 'readonly' ? new Promise(r => setTimeout(() => r(oi(mode, fn)), slow)) : oi(mode, fn); };
    v.restoreGame = g => { if (sessionStorage.getItem('probeFailRestore') === '1') throw new Error('probe: restore failed'); (window.__restores = window.__restores || []).push({ h: window.Saves ? window.Saves.hash(g) : null, t: Date.now() }); return or(g); };
    real = v; } }); } catch (e) {} });
  const ready = () => page.waitForFunction(() => window.__save && window.Saves && window.__planet, null, { timeout: 60000 });
  const flag = (k, v) => page.evaluate(([k, v]) => { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, String(v)); }, [k, v]);
  const rec = k => page.evaluate(k => window.__save.idb('readwrite', st => st.get(k)).then(r => r ? { when: r.meta.when, year: r.meta.year, size: r.bytes.length } : null), k || 'auto');
  /* the live world keeps running, so a world is identified by what was restored into the page and when, never by a live hash */
  const restores = () => page.evaluate(() => (window.__restores || []).map(x => ({ h: x.h, t: x.t })));
  const now = () => page.evaluate(() => Date.now());
  const storedWorld = k => page.evaluate(async k => { const r = await window.__save.idb('readwrite', st => st.get(k)); return r ? Saves.hash((await Saves.open(r.bytes)).g) : null; }, k);
  const auto = () => page.evaluate(() => Saves.autosave(''));
  const msg = () => page.evaluate(() => ((document.getElementById('savemsg') || {}).textContent || '').trim());
  const holding = () => page.evaluate(() => Saves.holding ? Saves.holding() : 'unknown');
  const newGame = async () => { await page.evaluate(() => { const b = document.getElementById('newgame'); if (b) b.click(); }); await page.waitForTimeout(600);
    const sb = page.locator('[data-act="start"]'); if (await sb.count()) await sb.first().click(); await page.waitForTimeout(2500); };
  await ready();
  const sb0 = page.locator('[data-act="start"]'); if (await sb0.count() && await sb0.first().isVisible()) await sb0.first().click();
  await ready(); await page.waitForTimeout(3000);
  /* setup: slot1 holds world S, the autosave holds a later world A (A is newest, so boot chooses it) */
  await page.evaluate(() => Saves.saveTo('slot1', 'probe', true)); await page.waitForTimeout(1500); const S = await storedWorld('slot1');
  await page.evaluate(() => __runSteps(48)); await page.evaluate(() => Saves.autosave('', true)); await page.waitForTimeout(1500); const A = await storedWorld('auto');
  ok(!!S && !!A && S !== A, 'setup: slot1 and the newer autosave hold two different worlds');

  // 1. GPT-R70-F1: a New Game committed while the boot scan is still pending stands; boot never applies over it
  await flag('probeSlow', 1500); await page.reload(); await ready(); await page.waitForTimeout(800);
  const pending1 = await holding(); const tNG = await now(); await newGame(); const seedNG = await page.evaluate(() => __planet.p.seed);
  await page.waitForTimeout(12000); await flag('probeSlow', null);
  const R = await restores(), late1 = R.filter(x => x.t >= tNG), h1 = await holding(), seed1 = await page.evaluate(() => __planet.p.seed);
  log('boot pending at New Game:', pending1, '| restores after New Game:', late1.length, '| still the new game seed:', seed1 === seedNG, '| holding:', h1);
  ok(pending1 && late1.length === 0 && seed1 === seedNG && !h1, 'New Game during a pending boot scan: boot restores nothing over it and the hold is released');
  const w1 = await auto(); await page.waitForTimeout(1500); const R1seed = await page.evaluate(async () => { const r = await window.__save.idb('readwrite', st => st.get('auto')); return (await Saves.open(r.bytes)).g; }).then(() => page.evaluate(async () => { const r = await window.__save.idb('readwrite', st => st.get('auto')); const o = await Saves.open(r.bytes); return o.preview && o.preview.planet; }));
  const R1 = await storedWorld('auto');
  ok(w1 === true && R1 !== A && R1 !== S, 'the next unforced autosave stores the new game, not either waiting world');

  // 2. a manual load of slot1 while the boot scan is pending wins over boot's own choice (the newer autosave)
  await page.evaluate(() => Saves.autosave('', true)); await page.waitForTimeout(600);
  await page.evaluate(async () => { const r = await window.__save.idb('readwrite', st => st.get('auto')); r.meta.when = Date.now() + 60000; await window.__save.idb('readwrite', st => st.put(r, 'auto')); }); /* keep the autosave newest */
  const A2 = await storedWorld('auto');
  await flag('probeSlow', 1500); await page.reload(); await ready(); await page.waitForTimeout(300);
  const l2 = await page.evaluate(() => Saves.loadFrom('slot1'));
  await page.waitForTimeout(12000); await flag('probeSlow', null);
  const R2 = await restores(), last2 = R2[R2.length - 1], h2 = await holding();
  log('manual load returned', l2, '| restores', R2.length, '| last restore is slot1:', !!last2 && last2.h === S, '| any restore of the autosave:', R2.some(x => x.h === A2), '| holding:', h2);
  ok(l2 === true && !!last2 && last2.h === S && !R2.some(x => x.h === A2) && !h2, 'a manual load during a pending boot scan stands; boot does not apply its own choice over it');

  // 3. an import applied while the boot scan is pending stands
  const fx = await page.evaluate(async () => { const o = await Saves.open(await (await fetch('tests/fixtures/realms.s2w.txt')).text()); return Saves.hash(o.g); });
  await flag('probeSlow', 1500); await page.reload(); await ready(); await page.waitForTimeout(300);
  await page.evaluate(async () => { const o = await Saves.open(await (await fetch('tests/fixtures/realms.s2w.txt')).text()); Saves.apply(o, 'the probe import'); });
  await page.waitForTimeout(12000); await flag('probeSlow', null);
  const R3 = await restores(), last3 = R3[R3.length - 1], h3 = await holding();
  log('after import during the pending scan: restores', R3.length, '| last restore is the import:', !!last3 && last3.h === fx, '| holding:', h3);
  ok(!!last3 && last3.h === fx && R3.length === 1 && !h3, 'an import during a pending boot scan stands');

  // 4. GPT-R70-F2: a load that fails after the world is back (goals) keeps the hold and says the load is partial
  await page.evaluate(() => Saves.autosave('', true)); await page.waitForTimeout(800);
  await flag('probeFailRestore', 1); await page.reload(); await ready(); await page.waitForTimeout(5000); await flag('probeFailRestore', null);
  const h4a = await holding(), before4 = await rec();
  await page.evaluate(() => { window.__realGoalsLoad = Goals.load; Goals.load = () => { throw new Error('probe: goals failed'); }; });
  const l4 = await page.evaluate(() => Saves.loadFrom('slot1')); const m4 = await msg(); const h4 = await holding();
  const w4 = await auto(); await page.waitForTimeout(800); const after4 = await rec();
  await page.evaluate(() => { Goals.load = window.__realGoalsLoad; });
  log('hold after a failed boot restore:', h4a, '| partial load returned', l4, '| savemsg', JSON.stringify(m4), '| holding', h4, '| autosave wrote', w4);
  ok(h4a && l4 === false && /only in part/.test(m4) && h4 && w4 === false && after4 && before4 && after4.when === before4.when && after4.size === before4.size, 'a load that fails after the world is back keeps the hold, says it is partial, and the waiting autosave is untouched');

  // 5. GPT-R70-F4: a write made before the first poll is still noticed, and nothing is said once the hold has ended
  await flag('probeFailRestore', 1); await page.reload(); await ready(); await page.waitForTimeout(1200); await flag('probeFailRestore', null);
  await page.evaluate(async () => { const r = await window.__save.idb('readwrite', st => st.get('auto')); r.meta.when = r.meta.when + 1; await window.__save.idb('readwrite', st => st.put(r, 'auto')); }); /* another tab's write, before any poll */
  let seen = false; for (let i = 0; i < 16 && !seen; i++) { await page.waitForTimeout(1000); seen = /changed while this tab was waiting/.test(await msg()); }
  ok(seen, 'a write made before the first poll is noticed while the hold stands');
  await flag('probeFailRestore', 1); await page.reload(); await ready(); await page.waitForTimeout(1200); await flag('probeFailRestore', null);
  await newGame(); const h5 = await holding();
  await page.evaluate(async () => { const r = await window.__save.idb('readwrite', st => st.get('auto')); r.meta.when = r.meta.when + 7; await window.__save.idb('readwrite', st => st.put(r, 'auto')); });
  let said = false; for (let i = 0; i < 12 && !said; i++) { await page.waitForTimeout(1000); said = /changed while this tab was waiting/.test(await msg()); }
  log('hold after New Game:', h5, '| warning shown after the release:', said);
  ok(!h5 && !said, 'after an intentional release, a later write raises no waiting-tab warning');
  log(`${pass} passed, ${fail} failed`); return { passed: pass, failed: fail };
};
