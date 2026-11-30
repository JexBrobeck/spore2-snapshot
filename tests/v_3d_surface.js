// VISUAL-002 M1 (page): the living tile draws from the real close-up patch, keeps the simulation still, and hands the
// view back cleanly. Requires a browser with WebGL; when Playwright or WebGL is absent this is NOT RUN, not passed.
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };
  await s(6000);

  await page.click('#btn3d');
  await s(2500);
  const on = await page.evaluate(() => ({ active: window.__vis3d.active(), cls: document.body.classList.contains('using3d') }));
  check('3D is on before the descent', on.active && on.cls, 'active', JSON.stringify(on));

  /* choose the recorded land tile with the most lineages, then open its close-up through the normal view switch */
  const tile = await page.evaluate(() => {
    const P = eval('planet'); let best = -1, bv = -1;
    for (let k = 0; k < P.N; k++) {
      if (!(P.elev[k] > 0)) continue;
      const v = (P.animals || []).filter(a => a.cover[k] > 0.01).length * 3 + (P.species || []).filter(x => x.cover[k] > 0.02).length + (P.fungi || []).filter(x => x.cover[k] > 0.02).length + (P.animTot ? P.animTot[k] : 0);
      if (v > bv) { bv = v; best = k; }
    }
    if (best < 0) best = 0;
    eval('probeAt = { i: ' + (best % P.W) + ', j: ' + ((best / P.W) | 0) + ' }');
    eval('diveExact = true'); eval("setView('close')");
    return { k: best, v: bv, view: eval('view') };
  });
  check('The close-up view opens on a land tile', tile.view === 'close', 'close', JSON.stringify(tile));
  await s(3000);

  const st = await page.evaluate(() => ({
    cls: document.body.classList.contains('using3d'),
    view: eval('view'),
    patch: !!window.__patch,
    agents: window.__patch ? window.__patch.agents.filter(a => a.alive).length : 0,
    info: window.__vis3d.surfaceInfo(),
    debug: window.__vis3d.surfaceDebug()
  }));
  check('The surface takes over the close-up canvas', st.cls && st.view === 'close', 'surface active', JSON.stringify({ cls: st.cls, view: st.view }));
  check('The surface reads a live close-up patch', st.patch && st.agents > 0, 'a patch with agents', st.agents);
  check('The surface draws triangles and reports its categories', !!(st.info && st.info.triangles > 0 && st.info.calls > 0), '> 0', JSON.stringify(st.info && { calls: st.info.calls, tris: st.info.triangles }));
  check('Every live agent is either drawn or reported hidden by the crop', !!st.debug && st.debug.animals + st.debug.hidden === st.agents, st.agents, st.debug && (st.debug.animals + ' drawn + ' + st.debug.hidden + ' hidden'));
  check('The tile reports a visible relief window', !!(st.debug && st.debug.win && st.debug.win.n > 1 && st.debug.win.max > st.debug.win.min), 'relief', JSON.stringify(st.debug && st.debug.win));

  const rows = (st.debug && st.debug.rows) || [];
  const expected = await page.evaluate(rowsIn => rowsIn.map(r => {
    const S = window.Vis3DSurface, p = window.__patch && window.__patch.agents.find(a => a.id === r.id);
    const w = p ? S.patchToWorld(p.x, p.y) : null;
    return { id: r.id, x: w ? w.x : null, z: w ? w.z : null, yaw: p ? -p.th : null, visible: p ? S.patchVisible(p.x, p.y) : null };
  }), rows);
  let bad = 0;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i], e = expected[i];
    if (Math.abs(r.x - e.x) > 1e-6 || Math.abs(r.z - e.z) > 1e-6 || Math.abs(r.yaw - e.yaw) > 1e-6 || r.visible !== e.visible) bad++;
  }
  check('Rendered positions and headings equal the real agents', rows.length > 0 && bad === 0, '0 mismatches', bad + '/' + rows.length);
  check('The fidelity sample is not empty', rows.length > 0, '> 0', rows.length);
  await page.screenshot({ path: '/tmp/3d-surface-tile.png' });

  /* the planet must not advance while the surface animates */
  const hash = () => page.evaluate(() => {
    const p = eval('planet'); let h = 2166136261;
    const add = a => { for (let i = 0; i < a.length; i += 37) { const v = Math.round(a[i] * 1000) | 0; h ^= v; h = (h * 16777619) | 0; } };
    add(p.elev); add(p.Ts); add(p.rain);
    return { h: h >>> 0, year: p.year, species: p.species.length + ':' + p.animals.length + ':' + p.fungi.length };
  });
  const h0 = await hash();
  await s(2500);
  const h1 = await hash();
  check('Two and a half seconds of surface animation leaves the planet unchanged', h0.h === h1.h && h0.year === h1.year && h0.species === h1.species, 'same hash', JSON.stringify(h0) + ' → ' + JSON.stringify(h1));

  /* climb out: the existing view switch must restore the 2D map and release the surface */
  await page.evaluate(() => { eval('climbOut()'); });
  await s(1200);
  const out = await page.evaluate(() => {
    const c = document.getElementById('map'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let lit = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 30) lit++;
    return { cls: document.body.classList.contains('using3d'), view: eval('view'), lit, info: window.__vis3d.info() };
  });
  check('Climbing out restores the 2D map', !out.cls && out.view === 'surface' && out.lit > 100, '2D drawn', JSON.stringify({ cls: out.cls, view: out.view, lit: out.lit }));

  /* two more entries must not accumulate geometries */
  const before = out.info ? out.info.geometries : 0;
  for (let i = 0; i < 2; i++) {
    await page.evaluate(() => { eval("setView('close')"); });
    await s(1500);
    await page.evaluate(() => { eval('climbOut()'); });
    await s(600);
  }
  const after = await page.evaluate(() => window.__vis3d.info().geometries);
  check('Two entry/exit cycles do not accumulate geometries', after <= before + 4, '<= ' + (before + 4), after);

  log(pass + ' passed, ' + fail + ' failed');
};
