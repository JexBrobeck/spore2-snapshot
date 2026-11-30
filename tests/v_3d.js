// VISUAL-001 (page): the 3D layer lives on its own canvas, switches off cleanly, and never touches the simulation.
// Requires a browser with WebGL; when Playwright is absent this test is NOT RUN, not passed.
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };
  await s(6000);

  const boot = await page.evaluate(() => {
    let two = false;
    try { two = !!document.getElementById('map').getContext('2d'); } catch (e) { two = false; }
    return { loader: !!window.__vis3d, three: !!document.getElementById('map3d'), two };
  });
  check('The page has the 2D canvas, a separate 3D canvas and the loader', boot.loader && boot.three && boot.two, JSON.stringify(boot));
  const cap = await page.evaluate(() => Vis3DMath.decide3D({}));
  check('With no WebGL available the maths says to stay in 2D', cap === '2d', cap);

  const lit = () => page.evaluate(() => { const c = document.getElementById('map'), x = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < x.length; i += 4) if (x[i] + x[i + 1] + x[i + 2] > 30) n++; return n; });
  const before = await lit();
  check('The 2D map has a drawn frame before 3D is asked for', before > 100, '> 100 lit pixels', before);

  await page.click('#btn3d');
  await s(4500);
  const on = await page.evaluate(() => ({ active: window.__vis3d.active(), cls: document.body.classList.contains('using3d'), buf: window.__vis3d.buffer(), info: window.__vis3d.info(), view: eval('view'), err: !!window.__vis3d.lost() }));
  check('3D switches on, on its own canvas', on.active && on.cls, 'active', JSON.stringify(on));
  check('The 3D view has a drawing buffer', !!(on.buf && on.buf.w > 0 && on.buf.h > 0), 'a buffer', JSON.stringify(on.buf));
  if (on.buf) check('The 3D buffer stays within the 900,000-pixel cap', on.buf.w * on.buf.h <= 909000, '≤ 909,000', on.buf.w + '×' + on.buf.h);
  check('The 3D renderer reports drawn triangles', !!(on.info && on.info.triangles > 0), '> 0 triangles', JSON.stringify(on.info));

  const pick = await page.evaluate(() => { const r = document.getElementById('map3d').getBoundingClientRect(); return window.__vis3d.pick(r.left + r.width / 2, r.top + r.height / 2); });
  check('Picking the middle of the planet returns a grid cell', !!(pick && pick.cell >= 0), 'a cell', JSON.stringify(pick));
  await page.screenshot({ path: '/tmp/3d-globe.png' });

  /* the simulation must not move while only the 3D view animates */
  const hash = () => page.evaluate(() => {
    const p = eval('planet'); let h = 2166136261;
    const add = a => { for (let i = 0; i < a.length; i += 37) { const v = Math.round(a[i] * 1000) | 0; h ^= v; h = (h * 16777619) | 0; } };
    add(p.elev); add(p.Ts); add(p.rain); return { h: h >>> 0, year: p.year, species: p.species.length + ':' + p.animals.length + ':' + p.fungi.length };
  });
  const h0 = await hash();
  await s(2500);
  const h1 = await hash();
  check('Two and a half seconds of 3D animation leaves the world unchanged', h0.h === h1.h && h0.year === h1.year && h0.species === h1.species, 'same hash', JSON.stringify(h0) + ' → ' + JSON.stringify(h1));

  await page.click('#btn3d');
  await s(1500);
  const off = await page.evaluate(() => ({ active: window.__vis3d.active(), cls: document.body.classList.contains('using3d') }));
  const after = await lit();
  check('Switching 3D off restores the working 2D map', !off.active && !off.cls && after > 100, '2D drawn again', JSON.stringify(off) + ', ' + after + ' lit');

  await page.evaluate(() => eval('setView("system")'));
  await page.click('#btn3d');
  await s(3500);
  const sys = await page.evaluate(() => ({ active: window.__vis3d.active(), cls: document.body.classList.contains('using3d'), v: eval('view'), info: window.__vis3d.info() }));
  check('The solar system also draws in 3D', sys.active && sys.cls && sys.v === 'system', 'system in 3D', JSON.stringify(sys));
  const pickB = await page.evaluate(() => { const r = document.getElementById('map3d').getBoundingClientRect(); return window.__vis3d.pick(r.left + r.width / 2, r.top + r.height / 2); });
  check('The middle of the system view is the star, not a planet', pickB === null, 'no body at the centre', JSON.stringify(pickB));
  await page.screenshot({ path: '/tmp/3d-system.png' });

  log(pass + ' passed, ' + fail + ' failed');
};
