/* tests/v_boot_order.js — BOOT-001: startup initialization and dependency ordering.
 *
 * Run:  node tests/serve.js tests/v_boot_order.js
 *
 * The properties asserted here are the ones BOOT-001 corrected, stated as observable facts rather than as an
 * implementation detail:
 *
 *   1. `Saves` is defined by the time the game's parts run. It is a `window.Saves` property (saves.js:356), so
 *      `Saves.esc` in ui.js/places.js throws ReferenceError if it is missing — which used to abort loop.js before
 *      its `frame` declaration, leaving __sys() throwing for the life of the page.
 *   2. `__sys()` does not throw, and the numbers it reports are initialized.
 *   3. `frame` and `aTick` are initialized numbers in the page's scope, not a temporal dead zone.
 *   4. The loop is scheduled and advancing.
 *   5. Boot completed: the splash is cleared and the start screen is ready.
 *   6. No page error was raised during boot or while this test observed.
 *
 * It does not inspect source text: a source-order assertion would pass even if the runtime order were still
 * wrong, which is exactly the bug. Nothing here is bypassed or delayed beyond a short observation window.
 *
 * Contract: async (page, log) => ({ passed, failed }), as tests/runner-gate.js expects.
 */
'use strict';

module.exports = async (page, log) => {
  let passed = 0;
  let failed = 0;
  const check = (name, ok, detail) => {
    ok ? passed++ : failed++;
    if (typeof log === 'function') log((ok ? 'PASS ' : 'FAIL ') + name + (detail === undefined ? '' : ' — ' + detail));
  };
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  /* Attach before the first read so a boot error is caught even if it is raised while this test is starting. */
  const pageErrors = [];
  if (page.on) page.on('pageerror', e => pageErrors.push(String((e && e.message) || e)));

  const read = () => page.evaluate(() => {
    const out = {
      hasSaves: false, savesEsc: false, hasSys: false, hasTick: false,
      splashHidden: null, startReady: false,
      sys: null, sysError: null, scoped: null,
    };
    try {
      out.hasSaves = typeof window.Saves === 'object' && window.Saves !== null;
      out.savesEsc = !!(window.Saves && typeof window.Saves.esc === 'function');
    } catch (e) { out.savesError = String((e && e.message) || e); }
    try {
      out.hasSys = typeof window.__sys === 'function';
      if (out.hasSys) {
        const s = window.__sys();
        out.sys = { frame: s.frame, view: s.view, system: !!s.system, planet: !!s.patch };
      }
    } catch (e) { out.sysError = String((e && e.message) || e); }
    try { out.hasTick = typeof tick === 'function'; } catch (e) { out.hasTick = false; }
    try { const s = document.getElementById('splash'); out.splashHidden = s ? !!s.hidden : null; } catch (e) { }
    try { out.startReady = typeof window.__newGame === 'function'; } catch (e) { }
    try { out.scoped = eval('"frame:" + typeof frame + " aTick:" + typeof aTick'); } catch (e) { out.scoped = 'unreadable: ' + String((e && e.message) || e); }
    return out;
  });

  const first = await read();

  check('Saves is defined by the time the game runs', first.hasSaves && first.savesEsc,
    first.savesError || ('Saves.esc present: ' + first.savesEsc));
  check('__sys() does not throw', !!first.sys && !first.sysError, first.sysError || 'ok');
  check('__sys() reports an initialized frame counter',
    !!(first.sys && typeof first.sys.frame === 'number' && Number.isFinite(first.sys.frame) && first.sys.frame >= 0),
    first.sys ? 'frame=' + first.sys.frame : 'no reading');
  check('frame and aTick are initialized in the page scope, not a temporal dead zone',
    first.scoped === 'frame:number aTick:number', first.scoped);
  check('the loop is installed', first.hasTick === true);
  check('the splash is cleared once boot completes', first.splashHidden === true, String(first.splashHidden));
  check('the start screen finished initializing', first.startReady === true);

  /* The loop must actually be scheduled, not merely defined. */
  const before = first.sys ? first.sys.frame : null;
  await sleep(700);
  const second = await read();
  check('the frame counter advances while the page runs',
    !!(second.sys && before !== null && typeof second.sys.frame === 'number' && second.sys.frame > before),
    'frame ' + before + ' -> ' + (second.sys ? second.sys.frame : 'unreadable'));
  check('Saves is still present after the observation window', second.hasSaves === true);
  check('__sys() still does not throw after the observation window', !!second.sys && !second.sysError, second.sysError || 'ok');

  check('no page error during boot or the observation window', pageErrors.length === 0,
    pageErrors.slice(0, 3).join(' | ') || 'none');

  if (page.off) page.off('pageerror', () => { });
  return { passed, failed };
};
