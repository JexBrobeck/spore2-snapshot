'use strict';
/* D1-BOOT-F1 / T02: Saves.scanned() is the boot-scan-done flag Astra's start screen gates on.
   It must be a boolean, false until this page's boot scan of the store has ended, true after it ends whatever it
   found, and it must never go back to false within the page - a manual load and a new game both leave it true.
   The false-before case is made by page.addInitScript, which delays every IndexedDB open's success callback, so the
   scan of a page that holds a world takes seconds; the probe reads the flag as soon as Saves.scanned exists, then
   waits for boot to end. The control is the same file at the base, where the flag does not exist.
   Run: Q= W=430 H=932 node tests/serve.js tests/v_scanned.js */
module.exports = async (page, log) => {
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.waitForFunction(() => window.__save && window.Saves, null, { timeout: 90000 });
  const rows = [];
  const check = (name, pass, detail = '') => rows.push({ name, pass: !!pass, detail: (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 420) });
  const flag = () => page.evaluate(() => (window.Saves && typeof window.Saves.scanned === 'function' ? window.Saves.scanned() : 'missing'));
  const waitTrue = () => page.waitForFunction(() => window.Saves && typeof window.Saves.scanned === 'function' && window.Saves.scanned() === true, null, { timeout: 60000 }).then(() => true).catch(() => false);
  const delay = ms => new Promise(r => setTimeout(r, ms));

  /* ---- this page's own boot ---- */
  log('phase: this page\'s boot');
  const has = await page.evaluate(() => typeof (window.Saves || {}).scanned === 'function');
  const ended = await waitTrue();
  const v1 = await flag();
  check('Saves.scanned is a function', has === true, has);
  check('the flag is true once this page\'s boot scan has ended', ended === true && v1 === true, { ended, v1 });
  const type = await page.evaluate(() => (window.Saves.scanned ? typeof window.Saves.scanned() : 'missing'));
  check('the flag is a boolean, never a truthy object', type === 'boolean', type);

  /* a world in the store, so the next page's scan has real work to do */
  log('phase: seed the autosave slot');
  await page.evaluate(async () => { await window.Saves.saveTo('auto', 'probe seed', true); });
  await delay(1800);

  /* ---- a reload whose store reads are slow: the flag must be false first, then true ---- */
  /* the page gives saves.js its store through window.__save.idb; wrap that promise so every slot read takes 1.2 s.
     Nothing in the browser's own event handling is touched, so the store still answers and boot still finishes. */
  await page.addInitScript(() => {
    let v;
    Object.defineProperty(window, '__save', {
      configurable: true,
      get: () => v,
      set: o => {
        if (o && typeof o === 'object') {
          const idb = o.idb;
          if (typeof idb === 'function') o.idb = (mode, fn) => new Promise(r => setTimeout(r, 1200)).then(() => idb(mode, fn));
        }
        v = o;
      }
    });
  });
  let early = { seen: false };
  log('phase: reload with slow store reads');
  try {
    await page.goto(page.url(), { waitUntil: 'load', timeout: 45000 });
    early = await page.evaluate(() => new Promise(res => {
      const t0 = performance.now();
      const tick = () => {
        if (window.Saves && typeof window.Saves.scanned === 'function') { res({ seen: true, value: window.Saves.scanned(), ms: Math.round(performance.now() - t0) }); return; }
        if (performance.now() - t0 > 20000) { res({ seen: false }); return; }
        setTimeout(tick, 5);
      };
      tick();
    }));
  } catch (e) { early = { seen: false, error: String(e && e.message || e) }; }
  log('phase: early read done — ' + JSON.stringify(early));
  const slowEnded = await waitTrue();
  const v2 = await flag();
  check('the probe reaches a page while its boot scan is still running', early.seen === true, early);
  check('the flag is false while the boot scan is still running', early.value === false, early);
  check('the flag turns true when that scan ends, with no reload', slowEnded === true && v2 === true, { slowEnded, v2 });

  /* ---- a manual load and a new game leave it true, in this same page ---- */
  log('phase: a manual load');
  const load = await page.evaluate(async () => { const r = await Promise.race([window.Saves.loadFrom('auto'), new Promise(res => setTimeout(() => res('timeout'), 20000))]); return { r, s: window.Saves.scanned ? window.Saves.scanned() : 'missing' }; });
  check('a manual load leaves the flag true', load.r === true && load.s === true, load);
  log('phase: a new game');
  const newer = await page.evaluate(async () => {
    try { if (window.__startScreen) window.__startScreen.close(); } catch (e) {}
    let ok = true; try { window.__newGame({ mode: 'normal', name: 'probe', custom: null }); } catch (e) { ok = false; }
    await new Promise(r => setTimeout(r, 1200));
    return { ok, s: window.Saves.scanned ? window.Saves.scanned() : 'missing', hold: window.Saves.holding() };
  });
  check('a new game leaves the flag true', newer.ok === true && newer.s === true, newer);

  for (const r of rows) log((r.pass ? 'PASS ' : 'FAIL ') + r.name + (r.detail === '' ? '' : ' — ' + r.detail));
  const passed = rows.filter(r => r.pass).length, failed = rows.length - passed;
  log(passed + ' passed, ' + failed + ' failed');
  if (errs.length) log('page errors seen by the probe: ' + errs.length);
  return { passed, failed };
};
