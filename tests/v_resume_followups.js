'use strict';
/* SENTINEL-R72-F11, F14, F16 and SENTINEL-R73-F22, F23, F24 — the save follow-ups the Director ordered (CLAUDE-R364 part 2).
   F22: the start screen's waiting note follows the hold while its panel is open.
   F23: the warning claims only what is true of the store, that this tab did not overwrite the kept world.
   F24: a record names its writer, so another tab's change is named and this tab's own change is silent.
   F11: an autosave that waits its turn in the queue must not commit after the hold went up.
   F14: a release of the hold is said where it happens, on a plain load and on a confirmed replacement alike.
   F16: the reason commitReplacement is given reaches a record, so the audit trail exists in the code.
   The probe uses the product's own API (Saves.autosave/loadFrom/commitReplacement/holding, window.__save.idb) and makes a
   load partial through the page's own goal record; it reads no diagnostic. One run per pin, failures kept.
   Run: Q= W=430 H=932 node tests/serve.js tests/v_resume_followups.js */
module.exports = async (page, log) => {
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.waitForFunction(() => window.__save && window.Saves && window.Goals, null, { timeout: 90000 });
  log('pin: ' + await page.evaluate(() => (document.querySelector('meta[name="build"]') || {}).content || 'no build tag'));
  const rows = await page.evaluate(async () => {
    const out = [];
    const check = (name, pass, detail = '') => out.push({ name, pass: !!pass, detail: (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 420) });
    const delay = ms => new Promise(r => setTimeout(r, ms));
    const msg = () => ((document.getElementById('savemsg') || {}).textContent || '').trim();
    const get = k => window.__save.idb('readonly', st => st.get(k));
    const ident = r => r ? (((r.meta || {}).when) || 0) + ':' + (r.bytes ? r.bytes.length : 0) : 'none';
    const realLoad = window.Goals.load;
    const makePartial = () => { window.Goals.load = () => { throw new Error('probe: the goal record will not restore'); }; return window.Goals.load !== realLoad; };
    const heal = () => { window.Goals.load = realLoad; };

    if (document.getElementById('welcome') && !document.getElementById('welcome').hidden) document.getElementById('welcomeok').click();
    await delay(400);
    await window.Saves.saveTo('auto', 'probe seed', true);
    await delay(1600);
    const before = ident(await get('auto'));
    check('a world is in the autosave slot to protect', before !== 'none', before);

    /* ---- F23 and F24: the warning's words, and who wrote the change. This runs first, on this page's first hold, so the
       one warning the watch is allowed to say is the one these checks are about. ---- */
    const until = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await delay(250); } return false; };
    makePartial(); await window.Saves.loadFrom('auto'); heal();      /* a hold is up, with a record to protect */
    const held = await get('auto');
    await delay(5200);                                              /* one watch tick: the held record becomes the baseline */
    const before3 = msg();
    /* this tab's own writer, a later order, the same time stamp and byte count: it must not be called another tab */
    const own = Object.assign({}, held, { meta: Object.assign({}, held.meta, { seq: ((held.meta || {}).seq || 0) + 7 }) });
    await window.__save.idb('readwrite', st => st.put(own, 'auto'));
    const spokeOwn = await until(() => msg() !== before3, 6500);
    check("F24 this tab's own write is not reported as another tab", !spokeOwn, { before: before3, after: msg() });
    /* another writer, the same time stamp and the same byte count: the old identity could not see this at all */
    const other = Object.assign({}, held, { meta: Object.assign({}, held.meta, { by: 'probe-other-tab', seq: 1 }) });
    await window.__save.idb('readwrite', st => st.put(other, 'auto'));
    const spokeOther = await until(() => msg() !== before3, 6500);
    const t3 = msg();
    check('F23 the warning says the kept autosave was not overwritten', spokeOther && /has not overwritten it/.test(t3) && !/written nothing/.test(t3), t3);
    check('F24 a record with the held time stamp and byte count is seen when another writer wrote it', spokeOther && /another tab/.test(t3), t3);
    check('F24 the warning names the world that changed', t3.indexOf(String(other.meta.planet)) >= 0 && t3.indexOf('year ' + other.meta.year) >= 0, t3);
    await window.Saves.loadFrom('auto');                            /* a complete load releases the hold for the rest */

    /* ---- F11: a write that waits its turn must not commit after the hold went up ---- */
    /* only writes are slow, so the hold goes up (a fast read and a fast apply) long before the queued write's turn comes */
    const realIdb = window.__save.idb;
    window.__save.idb = (mode, fn) => (mode === 'readwrite' ? new Promise(r => setTimeout(r, 2000)) : Promise.resolve()).then(() => realIdb(mode, fn));
    const first = window.Saves.autosave('probe first write', true);
    await delay(150);
    const queued = window.Saves.autosave('probe queued write', true);
    await delay(150);
    const injected = makePartial();
    const partial = await window.Saves.loadFrom('auto');
    heal();
    const holdUp = window.Saves.holding();
    const holdWhenQueuedTurnComes = window.Saves.holding();
    const rFirst = await first;
    /* the record as it stands once the first write has had its turn and the hold is up: the queued write must add nothing */
    const mid = ident(await get('auto'));
    const rQueued = await queued;
    await delay(500);
    window.__save.idb = realIdb;
    const after = ident(await get('auto'));
    check('the probe can make a load partial', injected && partial === false && holdUp === true, { injected, partial, holdUp, msg: msg() });
    check('the hold is up while the queued write waits its turn', holdWhenQueuedTurnComes === true, holdWhenQueuedTurnComes);
    check('F11 the queued autosave reports no success', rQueued === false, { first: rFirst, queued: rQueued });
    check('F11 the queued autosave added no record after the hold went up', after === mid, { before, mid, after });

    /* ---- F14: a successful load says that autosave runs again ---- */
    const injected2 = makePartial();
    await window.Saves.loadFrom('auto');            /* partial: the hold is up */
    heal();
    const up2 = window.Saves.holding();
    const ok = await window.Saves.loadFrom('auto'); /* a plain load of the same slot, complete */
    await delay(300);
    const text1 = msg();
    check('a second, complete load releases the hold', injected2 && up2 === true && ok === true && window.Saves.holding() === false, { up2, ok, hold: window.Saves.holding() });
    check('F14 a plain load says that autosave is running again', /Autosave is running again/.test(text1), text1);

    /* ---- F14 and F16: a confirmed replacement says it too, and keeps its reason ---- */
    makePartial();
    await window.Saves.loadFrom('auto');
    heal();
    const up3 = window.Saves.holding();
    const why = 'a probe replacement';
    if (window.Saves.commitReplacement) window.Saves.commitReplacement(why);
    await delay(200);
    const text2 = msg(), rec = window.Saves.lastReplacement ? window.Saves.lastReplacement() : null;
    check('the replacement ran while the hold was up', up3 === true, up3);
    check('F14 a confirmed replacement says that autosave is running again, and names itself', /Autosave is running again/.test(text2) && text2.indexOf(why) >= 0, text2);
    check('F16 the reason reaches a record', !!rec && rec.why === why && typeof rec.when === 'number' && rec.released === true, rec);

    /* ---- F22: the start screen's waiting note follows the hold while its panel is open ---- */
    let f22 = { hiddenWhileFree: null, visible: null, text: '' };
    if (window.__startScreen && window.__startScreen.open) {
      await window.Saves.loadFrom('auto');                 /* a complete load: nothing waits */
      window.__startScreen.open();
      await delay(250);
      const p0 = document.getElementById('sthold');
      f22.hiddenWhileFree = !!p0 && p0.hidden === true;
      makePartial(); await window.Saves.loadFrom('auto'); heal();   /* a hold goes up while the panel stays open */
      await delay(250);
      const p1 = document.getElementById('sthold');
      f22.visible = !!p1 && p1.hidden === false;
      f22.text = p1 ? p1.textContent.trim() : '';
      window.__startScreen.close();
    }
    check('F22 the start screen note follows the hold while its panel stays open',
      f22.hiddenWhileFree === true && f22.visible === true && /saved world is waiting/.test(f22.text) && window.Saves.holding() === true,
      { hiddenWhileFree: f22.hiddenWhileFree, visible: f22.visible, hold: window.Saves.holding(), text: f22.text });

    return out;
  });
  for (const r of rows) log((r.pass ? 'PASS ' : 'FAIL ') + r.name + (r.detail === '' ? '' : ' — ' + r.detail));
  const passed = rows.filter(r => r.pass).length, failed = rows.length - passed;
  log(passed + ' passed, ' + failed + ' failed');
  if (errs.length) log('page errors seen by the probe: ' + errs.length);
  return { passed, failed };
};
