// VISUAL-001 (page): losing the WebGL context must actually hand the map back to 2D, not merely set a flag.
// Requires a browser with WebGL; when Playwright is absent this test is NOT RUN, not passed.
const { openTray } = require('./trays.js');
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };
  await s(6000);

  const lit = () => page.evaluate(() => { const c = document.getElementById('map'), x = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < x.length; i += 4) if (x[i] + x[i + 1] + x[i + 2] > 30) n++; return n; });

  /* Known state: the globe. The page opens on `surface` (game.js: view = 'surface'), a view the 3D layer hands back to 2D
     by design (vis3d-loader.js `handles()`: globe, system, close), so asking for 3D from there tests nothing about context
     loss. BASELINE-001 (2026-11-30): test setup only; production code unchanged. */
  const pickView = v => page.evaluate(v => { const b = document.querySelector(`#views [data-v="${v}"]`); if (b) b.click(); return !!b; }, v);
  await pickView('globe');
  await s(600);
  const atGlobe = await page.evaluate(() => window.__sys().view);
  check('The globe view is active before 3D is asked for', atGlobe === 'globe', "'globe'", atGlobe);

  await openTray(page, 'atlas');
  await page.click('#btn3d');
  await s(4000);
  const on = await page.evaluate(() => ({ active: window.__vis3d.active(), cls: document.body.classList.contains('using3d'), pressed: document.getElementById('btn3d').getAttribute('aria-pressed') }));
  check('3D is running before the loss', on.active && on.cls && on.pressed === 'true', 'active', JSON.stringify(on));

  /* deliver the event a browser delivers when the GPU context goes away */
  const sent = await page.evaluate(() => { const ev = new Event('webglcontextlost', { cancelable: true }); return document.getElementById('map3d').dispatchEvent(ev); });
  check('The loss event was cancelable and not swallowed by the page', sent === false, 'default prevented (dispatch false)', String(sent));
  await s(1500);

  const off = await page.evaluate(() => ({
    active: window.__vis3d.active(), cls: document.body.classList.contains('using3d'),
    pressed: document.getElementById('btn3d').getAttribute('aria-pressed'),
    lost: window.__vis3d.lost(), vis: getComputedStyle(document.getElementById('map')).visibility
  }));
  check('The 3D layer stops on context loss', !off.active, 'not active', JSON.stringify(off));
  check('The flat canvas is visible again', !off.cls && off.vis !== 'hidden', 'visible', `class ${off.cls}, visibility ${off.vis}`);
  check('The 3D button is no longer pressed', off.pressed === 'false', 'false', off.pressed);
  check('The loss is recorded for the player-facing notice', off.lost === true, 'true', String(off.lost));

  const after = await lit();
  check('The 2D map is drawn and usable after the loss', after > 100, '> 100 lit pixels', after);

  const click3d = await page.evaluate(() => { const b = document.getElementById('btn3d'); b.click(); return window.__vis3d.active(); });
  await s(800);
  check('Asking for 3D again does not retry the lost context', click3d === false && !(await page.evaluate(() => window.__vis3d.active())), 'stays in 2D', String(click3d));

  /* the loss must not strand the controls: leave the globe for the flat map, then come back, still in 2D */
  await pickView('surface');
  await s(800);
  const toSurface = await page.evaluate(() => ({ view: window.__sys().view, active: window.__vis3d.active() }));
  check('View navigation still works after the loss (back to the flat map)', toSurface.view === 'surface' && !toSurface.active, 'surface, 2D', JSON.stringify(toSurface));
  await pickView('globe');
  await s(800);
  const usable = await page.evaluate(() => ({ view: window.__sys().view, active: window.__vis3d.active() }));
  check('View navigation still works after the loss (back to the globe, still 2D)', usable.view === 'globe' && !usable.active, 'globe, 2D', JSON.stringify(usable));

  await page.screenshot({ path: '/tmp/3d-after-loss.png' });
  log(pass + ' passed, ' + fail + ' failed');
  return { passed: pass, failed: fail }; /* the explicit counts tests/serve.js now decides the exit code from */
};
