// VISUAL-001 (page): the 3D layer lives on its own canvas, switches off cleanly, and never touches the simulation.
// Requires a browser with WebGL; when Playwright is absent this test is NOT RUN, not passed.
//
// BASELINE-001 (2026-11-30): this gate could not pass, and neither failure was the renderer's. The page opens on the flat
// map (game.js: `view = 'surface'`) and the 3D layer deliberately hands `surface` back to it (vis3d-loader.js `handles()`:
// globe, system, close). The test asked for 3D in the one view designed to refuse it and read the refusal as a broken
// renderer. It also hashed the world 2.5 s apart without pausing the planet, so ordinary simulation progress read as the
// renderer touching the world. Both were test defects: production code is unchanged. The test now enters each view it
// means to test, asserts it is there first, and pauses the planet while proving the pause stopped the clock rather than
// trusting the button's label.
const { openTray } = require('./trays.js');
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };
  const curView = () => page.evaluate(() => window.__sys().view);
  /* a real click on the view's own button, so the test goes the way a player goes; hidden on a phone, so click through the DOM */
  const pickView = v => page.evaluate(v => { const b = document.querySelector(`#views [data-v="${v}"]`); if (b) b.click(); return !!b; }, v);
  await s(6000);

  const boot = await page.evaluate(() => {
    let two = false;
    try { two = !!document.getElementById('map').getContext('2d'); } catch (e) { two = false; }
    return { loader: !!window.__vis3d, three: !!document.getElementById('map3d'), two };
  });
  check('The page has the 2D canvas, a separate 3D canvas and the loader', boot.loader && boot.three && boot.two, JSON.stringify(boot));
  const cap = await page.evaluate(() => Vis3DMath.decide3D({}));
  check('With no WebGL available the maths says to stay in 2D', cap === '2d', cap);

  /* known state 1: the globe, entered the way a player enters it, and confirmed before 3D is asked for */
  const atStart = await curView();
  check('The page opens on the surface map, which the 3D layer hands back to 2D by design', atStart === 'surface', "'surface'", atStart);
  await pickView('globe');
  await s(600);
  const atGlobe = await curView();
  check('The globe view is the current view before 3D is asked for', atGlobe === 'globe', "'globe'", atGlobe);

  const lit = () => page.evaluate(() => { const c = document.getElementById('map'), x = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < x.length; i += 4) if (x[i] + x[i + 1] + x[i + 2] > 30) n++; return n; });
  const before = await lit();
  check('The 2D map has a drawn frame before 3D is asked for', before > 100, '> 100 lit pixels', before);

  await openTray(page, 'atlas');
  await page.click('#btn3d');
  await s(4500);
  const on = await page.evaluate(() => ({ active: window.__vis3d.active(), cls: document.body.classList.contains('using3d'), buf: window.__vis3d.buffer(), info: window.__vis3d.info(), view: window.__sys().view, err: !!window.__vis3d.lost() }));
  check('3D switches on, on its own canvas', on.active && on.cls, 'active', JSON.stringify(on));
  check('The 3D view has a drawing buffer', !!(on.buf && on.buf.w > 0 && on.buf.h > 0), 'a buffer', JSON.stringify(on.buf));
  if (on.buf) check('The 3D buffer stays within the 900,000-pixel cap', on.buf.w * on.buf.h <= 909000, '≤ 909,000', on.buf.w + '×' + on.buf.h);
  check('The 3D renderer reports drawn triangles', !!(on.info && on.info.triangles > 0), '> 0 triangles', JSON.stringify(on.info));

  const pick = await page.evaluate(() => { const r = document.getElementById('map3d').getBoundingClientRect(); return window.__vis3d.pick(r.left + r.width / 2, r.top + r.height / 2); });
  check('Picking the middle of the planet returns a grid cell', !!(pick && pick.cell >= 0), 'a cell', JSON.stringify(pick));
  await page.screenshot({ path: '/tmp/3d-globe.png' });

  /* the planet legitimately moves while it runs, so pause it — and prove the pause stops the clock, not just the label */
  const pause = await page.evaluate(async () => {
    const play = document.getElementById('play'), P = window.__planet, C = window.Clock;
    if (play.getAttribute('aria-pressed') === 'true') play.click(); /* the button says Pause while it plays */
    const a = { pressed: play.getAttribute('aria-pressed'), year: P.year, steps: C ? C.steps : -1 };
    await new Promise(r => setTimeout(r, 1200));
    return { a, b: { pressed: play.getAttribute('aria-pressed'), year: P.year, steps: C ? C.steps : -1 } };
  });
  check('The pause button reports paused', pause.a.pressed === 'false', 'false', pause.a.pressed);
  check('The pause really stops the simulation (step count and year hold still)', pause.b.steps === pause.a.steps && pause.b.year === pause.a.year,
    `year ${pause.a.year} and ${pause.a.steps} steps hold for 1.2 s`, `year ${pause.b.year}, ${pause.b.steps} steps`);

  /* the simulation must not move while only the 3D view animates */
  const hash = () => page.evaluate(() => {
    const p = eval('planet'); let h = 2166136261;
    const add = a => { for (let i = 0; i < a.length; i += 37) { const v = Math.round(a[i] * 1000) | 0; h ^= v; h = (h * 16777619) | 0; } };
    add(p.elev); add(p.Ts); add(p.rain); return { h: h >>> 0, year: p.year, species: p.species.length + ':' + p.animals.length + ':' + p.fungi.length };
  });
  const h0 = await hash();
  await s(2500);
  const h1 = await hash();
  const still = await page.evaluate(() => window.__vis3d.active());
  check('The 3D layer is still drawing while the planet is paused (so the next check cannot pass by 3D stopping)', still === true, 'active', String(still));
  check('Two and a half seconds of 3D animation, with the planet paused, leaves the world unchanged', h0.h === h1.h && h0.year === h1.year && h0.species === h1.species, 'same hash', JSON.stringify(h0) + ' → ' + JSON.stringify(h1));

  await page.click('#btn3d');
  await s(1500);
  const off = await page.evaluate(() => ({ active: window.__vis3d.active(), cls: document.body.classList.contains('using3d') }));
  const after = await lit();
  check('Switching 3D off restores the working 2D map', !off.active && !off.cls && after > 100, '2D drawn again', JSON.stringify(off) + ', ' + after + ' lit');

  /* known state 2: the system, again confirmed before 3D is asked for */
  await pickView('system');
  await s(600);
  const atSystem = await curView();
  check('The system view is the current view before 3D is asked for', atSystem === 'system', "'system'", atSystem);
  /* the planet card shares this corner; ask the browser what is really at the button's centre, so a card covering it fails
     by name instead of timing out the whole run (VISUAL-001, BASELINE-001: it did, on desktop, in this view) */
  const hit = await page.evaluate(() => { const r = document.getElementById('btn3d').getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e ? (e.id || e.className || e.tagName) : 'nothing'; });
  check('Nothing covers the 3D button in the system view (the planet card included)', hit === 'btn3d', 'btn3d', String(hit));
  await page.click('#btn3d');
  await s(3500);
  const sys = await page.evaluate(() => ({ active: window.__vis3d.active(), cls: document.body.classList.contains('using3d'), v: window.__sys().view, info: window.__vis3d.info() }));
  check('The solar system also draws in 3D', sys.active && sys.cls && sys.v === 'system', 'system in 3D', JSON.stringify(sys));
  const pickB = await page.evaluate(() => { const r = document.getElementById('map3d').getBoundingClientRect(); return window.__vis3d.pick(r.left + r.width / 2, r.top + r.height / 2); });
  check('The middle of the system view is the star, not a planet', pickB === null, 'no body at the centre', JSON.stringify(pickB));
  await page.screenshot({ path: '/tmp/3d-system.png' });

  log(pass + ' passed, ' + fail + ' failed');
  return { passed: pass, failed: fail }; /* the explicit counts tests/serve.js now decides the exit code from */
};
