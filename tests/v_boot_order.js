/* tests/v_boot_order.js — BOOT-001: startup initialization and dependency ordering.
 *
 * Run:  node tests/serve.js tests/v_boot_order.js
 *
 * BOOT-001-R1. The first version took one immediate observation and asserted against it. Independent verification
 * showed why that is wrong: in five of six launches the first read found `frame` undefined, and the read 700 ms later
 * found `frame 0`. Initialization had progressed between the two reads — a statement about that interval, not proof
 * that the whole application had finished starting. The test was measuring the gap before asynchronous boot rather
 * than the build. No launch raised a page error, so nothing failed outright; that is not the same as every subsystem
 * having completed.
 *
 * This version waits, within a bounded ceiling, for the application itself to report that it is ready, and only then
 * asserts. Nothing is delayed inside the application, no readiness is manufactured, and no failure is concealed: if
 * the ceiling is reached, the conditions still unsatisfied are named in the failure.
 *
 * Readiness requires all of the following, each an existing application behaviour:
 *
 *   1. `Saves` is available with a working `esc`. It is a `window.Saves` property (saves.js:356), so `Saves.esc` in
 *      ui.js/places.js throws if it is missing — which used to abort loop.js before its `frame` declaration.
 *   2. `__sys()` is readable and does not throw.
 *   3. `frame` is an initialized, finite, non-negative number.
 *   4. `aTick` is an initialized number in the page scope (not a temporal dead zone).
 *   5. `tick` is installed: the animation loop exists.
 *   6. The splash is cleared.
 *   7. The start screen is initialized: the overlay exists, `window.__startScreen.open` and `.close` are functions,
 *      and the `#newgame` control exists. The *card* is deliberately not required here. start.js builds the card
 *      inside `open()`, and `?nostart` — the runner's default query — suppresses opening, so a healthy unopened start
 *      screen has no card. Initialization and presentation are separate questions; the card is proved afterwards, by
 *      opening the screen through its own interface.
 *
 * The maximum readiness wait is 30 seconds. That is a ceiling on how long this test will observe, not an application
 * delay and not a performance acceptance threshold; a startup that takes 29 s still passes readiness.
 *
 * Frame progression is observed only after readiness, and only when playback is active. Playback is read from the
 * application's own indicator: `#play` carries `aria-pressed="true"` while the planet runs (input.js:61 flips it,
 * frame.js:72 reads it). If playback is not active, advancement is not required — the playback assertion already
 * records why.
 *
 * After readiness and frame progression, the start screen is opened through `window.__startScreen.open()` and closed
 * again through `close()`, and the card is required to exist *then*. That exercises the real interface instead of
 * demanding that a suppressed screen behave as though it had been opened.
 *
 * Page errors are monitored from before the first observation to the end, and the listener is removed by its own
 * reference afterwards.
 *
 * Contract: async (page, log) => ({ passed, failed }), as tests/runner-gate.js expects.
 */
'use strict';

const READINESS_CEILING_MS = 30000; /* observation ceiling only — see the note above */
const POLL_MS = 100;
const PROGRESS_CEILING_MS = 5000; /* how long an active loop may take to show one frame */

module.exports = async (page, log) => {
  let passed = 0;
  let failed = 0;
  const check = (name, ok, detail) => {
    ok ? passed++ : failed++;
    if (typeof log === 'function') log((ok ? 'PASS ' : 'FAIL ') + name + (detail === undefined ? '' : ' — ' + detail));
  };
  const note = line => { if (typeof log === 'function') log('note: ' + line); };
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  /* Attach before the first read so a boot error raised while this test starts is still caught, and keep the actual
     callback so it can be removed rather than leaving a dead listener behind. */
  const pageErrors = [];
  const onPageError = e => pageErrors.push(String((e && e.message) || e));
  if (page.on) page.on('pageerror', onPageError);

  /* One observation of everything readiness needs. Never throws: a probe that throws would be indistinguishable from
     a page that has not started. */
  const probe = () => page.evaluate(() => {
    const out = {
      saves: false, savesEsc: false, savesError: null,
      hasSys: false, sys: null, sysError: null,
      scopeFrame: 'absent', scopeATick: 'absent', loop: false,
      splashHidden: null, startOverlay: false, startApi: false, newgame: false,
      playback: null, view: null,
    };
    try {
      out.saves = typeof window.Saves === 'object' && window.Saves !== null;
      out.savesEsc = !!(window.Saves && typeof window.Saves.esc === 'function');
    } catch (e) { out.savesError = String((e && e.message) || e); }
    try {
      out.hasSys = typeof window.__sys === 'function';
      if (out.hasSys) {
        const s = window.__sys();
        out.sys = { frame: s.frame, view: s.view };
        out.view = s.view;
      }
    } catch (e) { out.sysError = String((e && e.message) || e); }
    try { out.scopeFrame = typeof frame; } catch (e) { out.scopeFrame = 'temporal dead zone'; }
    try { out.scopeATick = typeof aTick; } catch (e) { out.scopeATick = 'temporal dead zone'; }
    try { out.loop = typeof tick === 'function'; } catch (e) { out.loop = false; }
    try { const s = document.getElementById('splash'); out.splashHidden = s ? !!s.hidden : null; } catch (e) { }
    try { out.startOverlay = !!document.querySelector('#stage .fr-start'); } catch (e) { }
    try {
      const S = window.__startScreen;
      out.startApi = !!(S && typeof S.open === 'function' && typeof S.close === 'function');
    } catch (e) { }
    try { out.newgame = !!document.getElementById('newgame'); } catch (e) { }
    try {
      const b = document.getElementById('play');
      out.playback = b ? b.getAttribute('aria-pressed') === 'true' : null;
    } catch (e) { }
    return out;
  });

  /* The start screen's own interface. start.js builds the card inside open(), and ?nostart leaves the screen closed,
     so the card can only be observed by opening it — which is what an application does, and what this exercises. */
  const openStart = () => page.evaluate(() => {
    const S = window.__startScreen;
    if (!S || typeof S.open !== 'function') return { ok: false, reason: 'window.__startScreen.open is not a function' };
    S.open();
    const ov = document.querySelector('#stage .fr-start');
    const card = ov ? ov.querySelector('.fr-startcard') : null;
    const h = card ? card.querySelector('h2') : null;
    return { ok: true, overlay: !!ov, card: !!card, hidden: ov ? !!ov.hidden : null, heading: h ? h.textContent.trim() : null };
  });
  const closeStart = () => page.evaluate(() => {
    const S = window.__startScreen;
    if (!S || typeof S.close !== 'function') return { ok: false, reason: 'window.__startScreen.close is not a function' };
    S.close();
    const ov = document.querySelector('#stage .fr-start');
    return { ok: true, hidden: ov ? !!ov.hidden : null };
  });

  /* The named conditions, evaluated together so a timeout can say exactly what is still missing. */
  const conditions = s => ({
    'Saves is available with esc': s.savesEsc === true,
    '__sys() is readable': s.hasSys === true && !s.sysError && !!s.sys,
    'frame is an initialized number': !!(s.sys && typeof s.sys.frame === 'number' && Number.isFinite(s.sys.frame) && s.sys.frame >= 0),
    'aTick is initialized': s.scopeATick === 'number',
    'frame is initialized in page scope': s.scopeFrame === 'number',
    'the animation loop is installed': s.loop === true,
    'the splash is cleared': s.splashHidden === true,
    'the start screen is initialized': s.startOverlay === true && s.startApi === true && s.newgame === true,
  });
  const ready = s => Object.values(conditions(s)).every(Boolean);
  const unsatisfied = s => Object.keys(conditions(s)).filter(k => !conditions(s)[k]);

  const describe = s => JSON.stringify({
    saves: s.saves, savesEsc: s.savesEsc,
    hasSys: s.hasSys, sysFrame: s.sys ? s.sys.frame : null, sysError: s.sysError,
    scopeFrame: s.scopeFrame, scopeATick: s.scopeATick, loop: s.loop,
    splashHidden: s.splashHidden, startOverlay: s.startOverlay, startApi: s.startApi, newgame: s.newgame,
    playback: s.playback, view: s.view, pageErrors: pageErrors.length,
  });

  /* --- readiness ------------------------------------------------------------------------------------------------ */

  const startedAt = Date.now();
  const initial = await probe();
  let state = initial;
  let elapsed = 0;
  while (true) {
    state = await probe();
    elapsed = Date.now() - startedAt;
    if (ready(state) || elapsed >= READINESS_CEILING_MS) break;
    await sleep(POLL_MS);
  }
  const isReady = ready(state);
  const missing = unsatisfied(state);

  note('readiness elapsed ' + elapsed + ' ms');
  note('initial state ' + describe(initial));
  note('final state   ' + describe(state));

  check('readiness is reached within the ' + (READINESS_CEILING_MS / 1000) + ' s ceiling', isReady,
    isReady ? 'ready after ' + elapsed + ' ms'
      : 'not ready after ' + elapsed + ' ms; unsatisfied: ' + (missing.length ? missing.join('; ') : 'none reported'));

  /* --- the substantive startup assertions, unchanged in meaning, now read after readiness ------------------------ */

  check('Saves is defined by the time the game runs', state.savesEsc === true,
    state.savesError ? 'probe raised ' + state.savesError : 'Saves.esc present: ' + state.savesEsc);
  check('__sys() does not throw', !state.sysError && !!state.sys,
    state.sysError ? 'threw: ' + state.sysError : (state.hasSys ? 'readable' : 'window.__sys is absent'));
  check('__sys() reports an initialized frame counter',
    !!(state.sys && typeof state.sys.frame === 'number' && Number.isFinite(state.sys.frame) && state.sys.frame >= 0),
    state.sys ? 'frame=' + state.sys.frame : 'no reading: __sys was not readable');
  check('frame and aTick are initialized in the page scope, not a temporal dead zone',
    state.scopeFrame === 'number' && state.scopeATick === 'number',
    'frame:' + state.scopeFrame + ' aTick:' + state.scopeATick);
  check('the loop is installed', state.loop === true, 'typeof tick: ' + (state.loop ? 'function' : 'not a function'));
  check('the splash is cleared once boot completes', state.splashHidden === true,
    'splash hidden: ' + String(state.splashHidden));
  check('the start screen finished initializing', state.startOverlay && state.startApi && state.newgame,
    'overlay: ' + state.startOverlay + ', __startScreen.open/close: ' + state.startApi + ', #newgame: ' + state.newgame);
  check('playback is active before frame advancement is required', state.playback === true,
    state.playback === null ? '#play is absent, so playback cannot be read' : '#play aria-pressed true: ' + state.playback);

  /* --- progression, only once the page is ready and running ----------------------------------------------------- */

  if (isReady && state.playback === true) {
    const before = state.sys.frame;
    const progressStart = Date.now();
    let after = state;
    let advanced = false;
    while (Date.now() - progressStart < PROGRESS_CEILING_MS) {
      await sleep(POLL_MS);
      after = await probe();
      if (after.sys && typeof after.sys.frame === 'number' && after.sys.frame > before) { advanced = true; break; }
    }
    check('the frame counter advances while the page runs', advanced,
      'frame ' + before + ' -> ' + (after.sys ? after.sys.frame : 'unreadable (__sys stopped reading)') +
      ' in ' + (Date.now() - progressStart) + ' ms');
    check('Saves is still present after the observation window', after.savesEsc === true);
    check('__sys() still does not throw after the observation window', !after.sysError && !!after.sys,
      after.sysError ? 'threw: ' + after.sysError : 'readable');
  } else {
    note('frame advancement was not required: ' +
      (isReady ? 'playback was not active' : 'readiness was not reached') +
      ' (see the readiness failure above)');
    check('Saves is still present after the observation window', state.savesEsc === true);
    check('__sys() still does not throw after the observation window', !state.sysError && !!state.sys,
      state.sysError ? 'threw: ' + state.sysError : (state.hasSys ? 'readable' : 'window.__sys is absent'));
  }

  /* --- the start screen, opened and closed through its own interface -------------------------------------------- */

  const opened = await openStart();
  check('the start screen opens through its own interface', opened.ok === true, opened.reason || 'open() returned');
  check('the start screen card renders when it is opened', opened.ok === true && opened.card === true,
    opened.ok ? 'overlay: ' + opened.overlay + ', card: ' + opened.card + ', heading: ' + JSON.stringify(opened.heading)
      : opened.reason);
  check('the start screen overlay is visible while it is open', opened.ok === true && opened.hidden === false,
    opened.ok ? 'overlay hidden: ' + String(opened.hidden) : opened.reason);
  const closed = await closeStart();
  check('the start screen closes again', closed.ok === true && closed.hidden === true,
    closed.ok ? 'overlay hidden after close(): ' + String(closed.hidden) : closed.reason);
  note('start screen opened and closed; close() records spore2.started in localStorage, as it does for a player');

  check('no page error during boot or the observation window', pageErrors.length === 0,
    pageErrors.length ? pageErrors.slice(0, 3).join(' | ')
      : 'none observed across the ' + elapsed + ' ms readiness wait and the ' + (Date.now() - startedAt - elapsed) +
        ' ms that followed');

  if (page.off) page.off('pageerror', onPageError);
  return { passed, failed };
};
