// VISUAL-002 M1 (page): the living tile draws from the real close-up patch, keeps the simulation still, and hands the
// view back cleanly. Requires a browser with WebGL; when Playwright or WebGL is absent this is NOT RUN, not passed.
//
// Corrections, 2026-11-30 (test setup only — no renderer, simulation or fixture was changed):
//  1. The page opens on the flat `surface` map, which the 3D layer hands back to 2D by design, so the gate now enters
//     `globe` through the game's own view buttons, asserts it, and checks the globe really draws before the descent.
//  2. The old gate searched whichever world the page happened to make, which can honestly contain no animals. It now
//     loads a committed world that does (`settled.s2w.txt`: 6 land lineages on one tile) through the page's own import
//     path — Saves.open → Saves.apply, the same path the Import world control uses — measures animal coverage per land
//     tile, asserts the chosen tile, and only then opens its close-up.
//  3. A separate negative case loads `frozen.s2w.txt` (0 animals, 0 plants, 0 fungi: an authentic dead world) and
//     requires terrain with no agents, no drawn animals and no hidden ones. "A barren planet stays barren" is its own
//     assertion; the living check's `rows.length > 0` is not made vacuous for it.
//  4. The counts are returned as { passed, failed } so a failed check fails the process (tests/runner-gate.js).
const fs = require('fs'), path = require('path');
/* The patch geometry and the crop rule are pure modules, so the expected values can be built here, in Node, from the
   agents themselves — never from the renderer's own reported row values. */
const CORE = require(path.join(__dirname, '..', 'vis3d-surface-core.js'));
const RF = require('./rendered-frame.js');
const { openTray } = require('./trays.js');
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };
  const pickView = v => page.evaluate(v => { const b = document.querySelector(`#views [data-v="${v}"]`); if (b) b.click(); return !!b; }, v);
  const curView = () => page.evaluate(() => window.__sys().view);
  await s(6000);

  /* ---- the living world: a committed save, loaded the way the Import world control loads one ---- */
  const LIVING = 'settled.s2w.txt', EMPTY = 'frozen.s2w.txt';
  /* Playwright takes ONE payload, so both values travel together: a second argument is silently dropped. */
  const loadWorld = (text, label) => page.evaluate(async ({ text, label }) => {
    const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click();
    const o = await Saves.open(text); Saves.apply(o, label);
    const P = window.__planet;
    return { year: P.year, W: P.W, N: P.N, animals: P.animals.length, plants: P.species.length, fungi: P.fungi.length, land: P.animals.filter(a => a.land).length };
  }, { text, label });
  const living = await loadWorld(fs.readFileSync(path.join(__dirname, 'fixtures', LIVING), 'utf8'), 'VISUAL-002 M1 gate');
  check('The committed world loads through the import path with animal lineages in it', living.animals > 0 && living.land > 0, '> 0 land animals', JSON.stringify(Object.assign({ fixture: LIVING }, living)));

  /* the tile: measured local animal coverage, on land, chosen here rather than assumed */
  const tile = await page.evaluate(() => {
    const P = eval('planet'); let best = -1, bestK = -1;
    for (let k = 0; k < P.N; k++) {
      if (!(P.elev[k] > 0)) continue;
      const n = P.animals.filter(a => a.land && a.cover[k] > 0.01).length;
      if (n > best) { best = n; bestK = k; }
    }
    return { k: bestK, lineages: best, i: bestK % P.W, j: (bestK / P.W) | 0 };
  });
  check('Measured coverage finds a land tile with a living community', tile.k >= 0 && tile.lineages >= 2, '≥ 2 land lineages on one tile', `tile ${tile.k} (${tile.i},${tile.j}) carries ${tile.lineages} land lineages`);

  /* ---- enter the globe the way a player does, and check the globe itself before the descent ---- */
  const atStart = await curView();
  check('The page is on the flat surface map, which the 3D layer hands back to 2D by design', atStart === 'surface', "'surface'", atStart);
  await pickView('globe');
  await s(600);
  const atGlobe = await curView();
  check('The globe view is current before 3D is asked for', atGlobe === 'globe', "'globe'", atGlobe);
  await openTray(page, 'atlas');
  await page.click('#btn3d');
  await s(3000);
  const on = await page.evaluate(() => ({ active: window.__vis3d.active(), cls: document.body.classList.contains('using3d'), view: window.__sys().view, info: window.__vis3d.info() }));
  check('3D is on before the descent', on.active && on.cls && on.view === 'globe', 'active on the globe', JSON.stringify({ active: on.active, cls: on.cls, view: on.view }));
  check('The 3D globe actually draws before the descent', !!(on.info && on.info.triangles > 0), '> 0 triangles', JSON.stringify(on.info && { calls: on.info.calls, tris: on.info.triangles }));

  /* open that tile's close-up through the same view switch the Close-up button uses */
  const opened = await page.evaluate(k => {
    const P = eval('planet');
    eval('probeAt = { i: ' + (k % P.W) + ', j: ' + ((k / P.W) | 0) + ' }');
    eval('diveExact = true'); eval("setView('close')");
    return { view: eval('view'), land: P.elev[k] > 0 };
  }, tile.k);
  check('The close-up view opens on the measured land tile', opened.view === 'close' && opened.land, 'close on land', JSON.stringify(opened));
  await s(3000);

  const st = await page.evaluate(() => ({
    cls: document.body.classList.contains('using3d'),
    view: eval('view'),
    patch: !!window.__patch,
    agents: window.__patch ? window.__patch.agents.filter(a => a.alive).length : 0,
    lineages: window.__patch ? window.__patch.lineages.length : 0,
    names: window.__patch ? window.__patch.lineages.map(l => l.name).slice(0, 6) : [],
    info: window.__vis3d.surfaceInfo(),
    debug: window.__vis3d.surfaceDebug()
  }));
  check('The surface takes over the close-up canvas', st.cls && st.view === 'close', 'surface active', JSON.stringify({ cls: st.cls, view: st.view }));
  check('The surface reads a live close-up patch', st.patch && st.agents > 0, 'a patch with agents', `${st.agents} live agents from ${st.lineages} lineages: ${st.names.join(', ')}`);
  check('The patch holds the lineages measured on the tile', st.lineages === tile.lineages, tile.lineages, st.lineages);
  check('The surface draws triangles and reports its categories', !!(st.info && st.info.triangles > 0 && st.info.calls > 0), '> 0', JSON.stringify(st.info && { calls: st.info.calls, tris: st.info.triangles }));
  const flora = st.info?.vegetation;
  check('The living tile uses the registered ground layer for every plant and fungus',
    flora?.level === 'ground' && flora.instances > 0 && flora.instances === st.info.plants + st.info.fungi &&
      flora.draws <= 9 && flora.triangles <= flora.budgetTris,
    JSON.stringify({ plants: st.info?.plants, fungi: st.info?.fungi, flora }));
  /* ---- one coherent frame ---------------------------------------------------------------------------------------
     The rows the renderer reported and the agents they were drawn from are read in the same requestAnimationFrame
     callback. The gate used to read the rows in one evaluate() and the agents in a second; the page keeps animating
     between the two, so a row could be compared with an agent that had already stepped. That is a verification race in
     the harness, not a renderer defect, and it is fixed here rather than hidden.

     Why this callback is the right observation point: the loop's tick and the surface's draw both re-register each
     frame, so for the next frame they are queued ahead of the callback registered here; when it runs, that frame's
     steps and that frame's draw have both happened, and no further step can run before it returns. The simulation is
     not paused and nothing about the renderer changes.

     The expectations are then built in Node from the captured agents through the same pure patch geometry the
     renderer uses (vis3d-surface-core.js). The renderer's own x/z/yaw/visible are never used as expected values. */
  /* Two observations, separated by real frames: the earlier record is kept and later checked against its own inputs, so
     freshness is demonstrated by the token advancing rather than assumed by passing the record its own frameId. */
  const sample = await page.evaluate(() => new Promise(resolve => {
    const a = window.__vis3d.surfaceDebug() || {};
    const again = window.__vis3d.surfaceDebug() || {};
    setTimeout(() => requestAnimationFrame(() => {
      const b = window.__vis3d.surfaceDebug() || {};
      const P = window.__patch;
      resolve({
        first: a.frame || null,
        repeatSame: !!(a.frame && again.frame && again.frame.frameId === a.frame.frameId && JSON.stringify(again.frame) === JSON.stringify(a.frame)),
        later: b.frame || null,
        focus: P ? P.k : -1,
        win: b.win || null
      });
    }), 300);
  }));
  const first = sample.first, later = sample.later;
  const codesOf = v => v.failures.map(f => f.code);
  const verdict = RF.verify(later, CORE, { frameId: later && later.frameId, focus: sample.focus, requireComplete: true });
  const vFirst = RF.verify(first, CORE, { frameId: first && first.frameId });
  /* No exception for any failure code: the living-world frame must be fully faithful, unsupported geometry included. */
  check('The submitted matrices and part coverage match the agents (read back from the buffers)', verdict.failures.length === 0, '0 fidelity failures', verdict.failures.length + ' of ' + verdict.stats.instances + ' instances — ' + RF.describe(verdict));
  check('The frame carries no unsupported or mis-aliased descriptor geometry', verdict.failures.filter(f => f.code === 'unsupported' || f.code === 'alias-mismatch' || f.code === 'unknown-mesh').length === 0, '0 unsupported or alias faults', JSON.stringify(verdict.stats.unsupported) + ' aliased ' + JSON.stringify(verdict.stats.aliased));
  check('The tile reports a visible relief window', !!(sample.win && sample.win.n > 1 && sample.win.max > sample.win.min), 'relief', JSON.stringify(sample.win));
  check('A diagnostic read is repeatable within a frame', sample.repeatSame, 'same token and data', sample.repeatSame);
  check('Frames advance and the record belongs to the current patch', !!(first && later && later.frameId > first.frameId && later.focus === sample.focus), 'newer token, same focus', JSON.stringify({ first: first && first.frameId, later: later && later.frameId, focus: later && later.focus, observed: sample.focus }));
  check('An earlier record still verifies against its own inputs', vFirst.failures.length === 0, '0 fidelity failures', vFirst.failures.length + ' — ' + RF.describe(vFirst));
  check('A stale frame token is rejected', codesOf(RF.verify(later, CORE, { frameId: (later ? later.frameId : 0) - 1 })).includes('stale'), 'stale', 'rejected');
  check('The rendered sample is not empty', !!(later && later.captured.length > 0), '> 0 instances', later && later.captured.length);
  await page.screenshot({ path: '/tmp/3d-surface-tile.png' });

  /* the planet must not advance while the surface animates (the close-up pauses the planet by design; the step count
     proves it, so an unchanged hash cannot come from a run that advanced a year without touching these three arrays) */
  const hash = () => page.evaluate(() => {
    const p = eval('planet'); let h = 2166136261;
    const add = a => { for (let i = 0; i < a.length; i += 37) { const v = Math.round(a[i] * 1000) | 0; h ^= v; h = (h * 16777619) | 0; } };
    add(p.elev); add(p.Ts); add(p.rain);
    return { h: h >>> 0, year: p.year, steps: window.Clock ? window.Clock.steps : -1, species: p.species.length + ':' + p.animals.length + ':' + p.fungi.length };
  });
  const h0 = await hash();
  await s(2500);
  const h1 = await hash();
  check('Two and a half seconds of surface animation leaves the planet unchanged', h0.h === h1.h && h0.year === h1.year && h0.steps === h1.steps && h0.species === h1.species, 'same hash and step count', JSON.stringify(h0) + ' → ' + JSON.stringify(h1));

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

  /* ---- the negative case: a committed world with no life at all draws terrain and invents nothing ---- */
  const empty = await loadWorld(fs.readFileSync(path.join(__dirname, 'fixtures', EMPTY), 'utf8'), 'VISUAL-002 M1 gate (empty)');
  check('The empty world really is empty (authentic world state, not assumed)', empty.animals === 0 && empty.plants === 0 && empty.fungi === 0, 'no life of any kind', JSON.stringify(Object.assign({ fixture: EMPTY }, empty)));
  const bareLand = await page.evaluate(() => { const P = eval('planet'); let n = 0, k = -1; for (let q = 0; q < P.N; q++) if (P.elev[q] > 0) { n++; if (k < 0) k = q; } return { land: n, k }; });
  check('The empty world has land to look at', bareLand.land > 0 && bareLand.k >= 0, '> 0 land tiles', bareLand.land);
  await pickView('globe');
  await s(600);
  await page.evaluate(k => {
    const P = eval('planet');
    eval('probeAt = { i: ' + (k % P.W) + ', j: ' + ((k / P.W) | 0) + ' }');
    eval('diveExact = true'); eval("setView('close')");
  }, bareLand.k);
  await s(2500);
  const bare = await page.evaluate(() => ({
    cls: document.body.classList.contains('using3d'), view: eval('view'),
    agents: window.__patch ? window.__patch.agents.length : -1,
    lineages: window.__patch ? window.__patch.lineages.length : -1,
    info: window.__vis3d.surfaceInfo(), debug: window.__vis3d.surfaceDebug()
  }));
  check('The empty world opens a close-up and draws terrain', bare.cls && bare.view === 'close' && !!(bare.info && bare.info.triangles > 0), 'terrain, 3D', JSON.stringify({ cls: bare.cls, view: bare.view, tris: bare.info && bare.info.triangles }));
  check('The empty world invents no life: no agents and no submitted instances',
    bare.agents === 0 && bare.lineages === 0 && !!bare.debug && !!bare.debug.frame && bare.debug.frame.inputs.length === 0 && bare.debug.frame.captured.length === 0,
    '0 agents, 0 instances', JSON.stringify({ agents: bare.agents, lineages: bare.lineages, inputs: bare.debug && bare.debug.frame && bare.debug.frame.inputs.length, instances: bare.debug && bare.debug.frame && bare.debug.frame.captured.length }));

  log(pass + ' passed, ' + fail + ' failed');
  return { passed: pass, failed: fail };
};
