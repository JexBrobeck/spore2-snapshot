// T43 step 4 (VIEW-CONTRACT "Step 4 plan", DIR-D413): the page starts in the 3D world.
//  - without ?flat, a browser with WebGL opens on the 3D globe: view 'globe', 3D active, body.world3d, the View row
//    without its Globe and Close-up buttons (the zoom is the way between them), Map still there;
//  - Map shows the flat map (the 3D layer hands the 'surface' view back to 2D); pressing Map again returns to the 3D
//    globe turned to the cell last looked at on the map (the region focus becomes that cell);
//  - a Raise land tap on the 3D view raises the land at the cell under the finger, through powers.js's own entry;
//  - with ?flat the page starts on the flat map as before, with every View button.
// Written without a browser at hand (duet has none here): the first runs are freebuff's or abacus's.
const { openTray, closeTray } = require('./trays.js');

module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };
  const shown = sel => page.evaluate(sel => { const b = document.querySelector(sel); if (!b) return false; const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(b).display !== 'none'; }, sel);
  await s(6000);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
  await s(1500);
  const phone = await page.evaluate(() => { const d = document.querySelector('.ls-dock'); return !!d && getComputedStyle(d).display !== 'none'; });
  if (phone) { await openTray(page, 'atlas'); await s(400); }

  /* ---- the start ---- */
  const st = await page.evaluate(() => ({ view: window.__sys().view, active: window.__vis3d.active(), world3d: document.body.classList.contains('world3d'), using3d: document.body.classList.contains('using3d'), info: window.__vis3d.info() }));
  check('Without ?flat the page opens on the 3D globe', st.view === 'globe' && st.active && st.world3d && st.using3d && !!st.info && st.info.calls > 0, JSON.stringify({ view: st.view, active: st.active, world3d: st.world3d, using3d: st.using3d, calls: st.info && st.info.calls }));
  const row = { map: await shown('#views [data-v="surface"]'), globe: await shown('#views [data-v="globe"]'), close: await shown('#views [data-v="close"]'), system: await shown('#views [data-v="system"]'), cells: await shown('#views [data-v="cells"]') };
  check('The View row keeps Map, System and Cells and hides Globe and Close-up', row.map && row.system && row.cells && !row.globe && !row.close, JSON.stringify(row));

  /* ---- Map over the 3D view, and back to the cell looked at ---- */
  await page.click('#views [data-v="surface"]'); await s(800);
  const onMap = await page.evaluate(() => ({ view: window.__sys().view, using3d: document.body.classList.contains('using3d') }));
  check('Map shows the flat map', onMap.view === 'surface' && !onMap.using3d, JSON.stringify(onMap));
  /* T101: a selected artifact's box shows on the flat Map and hides again while the 3D globe covers the map */
  const art = await page.evaluate(() => {
    const p = window.__planet; let k = -1;
    for (let j = 0; j < p.H && k < 0; j++) for (let i = 0; i < p.W; i++) { const q = window.__pos(i, j); if (q && q.vis) { k = j * p.W + i; break; } }
    if (k < 0) return null;
    const a = { type: 'heat', k }; p.artifacts.push(a); p.rebuildArtifacts(); window.__artSel = a; return k;
  });
  await s(300);
  const mapBox = await page.evaluate(() => !document.body.classList.contains('using3d') && !!window.__artSel && !document.querySelector('.fr-artbox').hidden);
  check('T101: an artifact selected on the flat Map shows its box', art !== null && mapBox, JSON.stringify({ art, mapBox }));
  const cell = await page.evaluate(() => {
    const P = window.__planet, W = P.W, H = P.H;
    for (let j = Math.floor(H * 0.35); j < Math.ceil(H * 0.65); j++) for (let i = Math.floor(W * 0.6); i < W; i++) { const k = j * W + i; if (P.elev[k] > 100) { eval('probeAt = { i: ' + i + ', j: ' + j + ' }'); return { k, i, j }; } }
    return null;
  });
  await page.click('#views [data-v="surface"]');
  if (cell) await page.waitForFunction(k => window.__vis3d.focusIndex() === k, cell.k, { timeout: 6000 }).catch(() => {});
  await s(300);
  const back = await page.evaluate(() => ({ view: window.__sys().view, using3d: document.body.classList.contains('using3d'), zoom: window.__vis3d.zoomState(), focus: window.__vis3d.focusIndex() }));
  check('Map pressed again returns to the 3D view over the cell looked at on the map', !!cell && back.view === 'globe' && back.using3d && !!back.zoom && back.zoom.level === 'region' && back.focus === cell.k, JSON.stringify({ cell, back }));
  const globeBox = await page.evaluate(() => { const b = document.querySelector('.fr-artbox'); return document.body.classList.contains('using3d') && !!b && b.hidden; });
  check('T101: the artifact box stays hidden on the 3D globe', globeBox, JSON.stringify({ globeBox }));
  await page.evaluate(() => { const p = window.__planet, a = window.__artSel, i = a ? p.artifacts.indexOf(a) : -1; if (i >= 0) { p.artifacts.splice(i, 1); p.rebuildArtifacts(); } window.__artSel = null; });
  if (phone) await closeTray(page);

  /* ---- a tool on the 3D view ---- */
  const before = await page.evaluate(() => {
    const t = document.querySelector('[data-tool="raise"]'); if (t) t.click();
    const r = document.getElementById('map3d').getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const hit = window.__vis3d.pick(x, y), P = window.__planet;
    const S = window.__sys();
    return { tool: window.__toolName && window.__toolName(), x, y, k: hit ? hit.cell : -1, elev: hit && hit.cell >= 0 ? P.elev[hit.cell] : null, creative: S.creative, claimed: !!(S.system && S.system.bodies[S.cur] && S.system.bodies[S.cur].claimed) };
  });
  if (before.k >= 0) await page.mouse.click(before.x, before.y);
  await s(400);
  const after = await page.evaluate(k => ({ elev: k >= 0 ? window.__planet.elev[k] : null }), before.k);
  check('A Raise land tap on the 3D view raises the land at the cell under it', before.tool === 'raise' && before.k >= 0 && after.elev > before.elev, JSON.stringify({ before, after }));
  const refused = await page.evaluate(() => { const t = document.querySelector('[data-tool="raise"]'); if (t) t.click(); return window.__toolAt(-1, 'tap'); });
  check('The tool entry refuses a cell off the planet', !!refused && refused.ok === false && refused.reason === 'cell', JSON.stringify(refused));

  /* ---- ?flat keeps the old start ---- */
  const u = new URL(page.url()); u.searchParams.set('flat', '');
  await page.goto(u.toString().replace('flat=', 'flat'));
  await s(6000);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
  await s(1500);
  if (phone) { await openTray(page, 'atlas'); await s(400); }
  const flat = await page.evaluate(() => ({ view: window.__sys().view, active: window.__vis3d.active(), world3d: document.body.classList.contains('world3d') }));
  const flatRow = { globe: await shown('#views [data-v="globe"]'), close: await shown('#views [data-v="close"]') };
  check('With ?flat the page opens on the flat map with every View button', flat.view === 'surface' && !flat.active && !flat.world3d && flatRow.globe && flatRow.close, JSON.stringify({ flat, flatRow }));

  log(pass + ' passed, ' + fail + ' failed');
  return { passed: pass, failed: fail };
};
