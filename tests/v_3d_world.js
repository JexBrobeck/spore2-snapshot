// T62 (duet-R123, duet-R124): browser check of T43 step 2 on the real page, at desktop 1400x850 and phone 400x850.
// Loads the committed mature world through the page's import path, turns 3D on, and then uses ONLY the zoom buttons
// over the 3D view (no wheel, so WebKit can run the same clicks):
//  - zoom in from the globe into the region band; zoomState() reads mode, level, h and dist with level 'region';
//  - info().region reports the region chunk and its layer counts (plants and creatures);
//  - focusCell(k) eases the camera so cell k is the region focus and sits under the screen centre (pick at centre);
//  - zoom out from the region returns to the globe with the region objects gone and the globe still drawing;
//  - no page or console error (tests/serve.js fails the run when the page throws or logs an error).
const fs = require('fs'), path = require('path');
const { openTray, closeTray } = require('./trays.js');
const FIXTURE = 'mature.s2w.txt';
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };
  const pickView = v => page.evaluate(v => { const b = document.querySelector(`#views [data-v="${v}"]`); if (b) b.click(); return !!b; }, v);
  await s(6000);

  /* ---- load the committed world the way the Import world control loads one ---- */
  const loaded = await page.evaluate(async (text) => {
    const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click();
    const o = await Saves.open(text); Saves.apply(o, 'T62 world view check');
    const P = window.__planet;
    return { year: P.year, W: P.W, H: P.H };
  }, fs.readFileSync(path.join(__dirname, 'fixtures', FIXTURE), 'utf8'));
  check('The committed world loads for the world view check', loaded.W > 0 && loaded.H > 0 && loaded.year > 0, JSON.stringify({ fixture: FIXTURE, W: loaded.W, H: loaded.H, year: loaded.year }));

  /* ---- switch to the globe view and turn 3D on, as a player does ---- */
  await pickView('globe'); await s(600);
  await openTray(page, 'atlas');
  await page.click('#btn3d');
  await s(4000);
  await closeTray(page);
  await s(400);

  const visibleButton = dir => page.evaluate(dir => {
    for (const id of (dir > 0 ? ['zin3d', 'zin'] : ['zout3d', 'zout'])) {
      const b = document.getElementById(id); if (!b) continue;
      const r = b.getBoundingClientRect(), st = getComputedStyle(b);
      if (r.width >= 1 && r.height >= 1 && st.display !== 'none' && st.visibility !== 'hidden') return { id, w: Math.round(r.width), h: Math.round(r.height) };
    }
    return null;
  }, dir);
  const before = await page.evaluate(() => ({ active: window.__vis3d.active(), view: window.__sys().view, zoom: window.__vis3d.zoomState(), info: window.__vis3d.info() }));
  const btnIn = await visibleButton(1), btnOut = await visibleButton(-1);
  check('3D is active on the globe and both zoom buttons are on screen', before.active && before.view === 'globe' && before.zoom && before.zoom.level === 'globe' && before.info && before.info.calls > 0 && !!btnIn && !!btnOut,
    'globe, drawing, zoom buttons visible — ' + JSON.stringify({ zoom: before.zoom, calls: before.info && before.info.calls, btnIn, btnOut }));
  if (btnIn) log('zoom button in: #' + btnIn.id + ' ' + btnIn.w + 'x' + btnIn.h + '; out: #' + (btnOut && btnOut.id) + ' ' + (btnOut && btnOut.w) + 'x' + (btnOut && btnOut.h));

  /* ---- zoom buttons: globe -> region band (never the wheel) ---- */
  const useZoom = async dir => {
    const b = await visibleButton(dir);
    if (!b) return null;
    await page.click('#' + b.id);
    await s(180);
    return b.id;
  };
  let inClicks = 0;
  for (; inClicks < 30; inClicks++) {
    const z = await page.evaluate(() => window.__vis3d.zoomState());
    if (z && z.level === 'region') break;
    if (!(await useZoom(1))) break;
  }
  await s(700);
  const inRegion = await page.evaluate(() => ({ zoom: window.__vis3d.zoomState(), info: window.__vis3d.info(), view: window.__sys().view, focus: window.__vis3d.focusIndex() }));
  const zr = inRegion.zoom, reg = inRegion.info && inRegion.info.region;
  check('Zoom buttons take the globe into the region band', inRegion.view === 'globe' && !!zr && zr.mode === 'globe' && zr.level === 'region' && zr.h >= 0.27 - 1e-3 && zr.h <= 1.08 + 1e-3,
    `${inClicks} zoom-in clicks — ` + JSON.stringify(zr));
  check('zoomState in the region has mode, level, h and dist fields with dist = 1 + h', !!zr && typeof zr.mode === 'string' && zr.mode === 'globe' && zr.level === 'region' && typeof zr.h === 'number' && typeof zr.dist === 'number' && Math.abs(zr.dist - (1 + zr.h)) < 0.002,
    'mode/level/h/dist — ' + JSON.stringify(zr));
  check('info().region reports the region chunk and its layer counts', !!reg && reg.level === 'region' && reg.chunk === true && reg.vertices === 97 * 97 && Array.isArray(reg.layers) && reg.layers.some(l => l.id === 'plants') && reg.layers.some(l => l.id === 'creatures') && reg.layers.every(l => typeof l.draws === 'number' && typeof l.tris === 'number'),
    'chunk 97x97, plants and creatures layers — ' + JSON.stringify(reg));
  check('The region layers draw inside their counts', !!reg && reg.layers.length >= 2 && reg.layers.some(l => l.draws > 0) && reg.layers.every(l => l.tris >= 0),
    '>= 1 drawing layer — ' + JSON.stringify(reg && reg.layers));

  /* ---- T120: region cloud sheet at h 0.45 on a cloudy and a clear cell ---- */
  const cloudCells = await page.evaluate(() => {
    const P = window.__planet, W = P.W, H = P.H;
    let cloudy = null, clear = null;
    for (let j = 0; j < H && (!cloudy || !clear); j++) for (let i = 0; i < W; i++) {
      const k = j * W + i; if (P.elev[k] <= 0) continue;
      const c = P.cloud ? P.cloud[k] : 0;
      if (!cloudy && c > 0.9) cloudy = { k, cloud: c };
      if (!clear && c < 0.22) clear = { k, cloud: c };
    }
    return { cloudy, clear };
  });
  check('T120: a cloudy and a clear land cell exist in the mature world', !!cloudCells.cloudy && !!cloudCells.clear,
    cloudCells.cloudy && cloudCells.clear ? cloudCells.cloudy.cloud.toFixed(3) + ' / ' + cloudCells.clear.cloud.toFixed(3) : 'missing');
  for (const [name, cell] of [['cloudy', cloudCells.cloudy], ['clear', cloudCells.clear]]) {
    if (!cell) continue;
    await page.evaluate(k => window.__vis3d.focusCell(k, { h: 0.45, now: true }), cell.k);
    await s(350);
    const fr = await page.evaluate(() => { const focus = window.__vis3d.focusIndex(); return { zoom: window.__vis3d.zoomState(), info: window.__vis3d.info(), focus, cloudNow: window.__planet && window.__planet.cloud ? window.__planet.cloud[focus] : -1 }; });
    const rc = fr.info && fr.info.region && fr.info.region.clouds;
    const coverOk = typeof fr.cloudNow === 'number' && Math.abs(rc.cover - fr.cloudNow) < 0.001 && Math.abs(rc.shadow - fr.cloudNow) < 0.001;
    const bandOk = name === 'cloudy' ? fr.cloudNow > 0.5 : fr.cloudNow < 0.35;
    const ok = !!fr.zoom && fr.zoom.level === 'region' && Math.abs(fr.zoom.h - 0.45) < 0.02 && fr.focus === cell.k && !!rc && rc.draws === 1 && rc.tris === 2048 && Math.abs(rc.opacity - 0.648) < 0.01 && coverOk && bandOk;
    check('T120: page frame at h 0.45 on a ' + name + ' cell draws the region cloud sheet', ok,
      rc ? rc.draws + ' draw, ' + rc.tris + ' tris, h ' + (fr.zoom && fr.zoom.h) + ', focus ' + fr.focus + ', opacity ' + rc.opacity + ', cover ' + rc.cover + ' vs recorded ' + fr.cloudNow + ', shadow ' + rc.shadow : 'none');
  }

  /* ---- focusCell(k): cell k becomes the region focus and sits under the screen centre ---- */
  const target = await page.evaluate(() => {
    const P = window.__planet || (typeof planet !== 'undefined' ? planet : null);
    const W = P.W, H = P.H, cur = window.__vis3d.focusIndex();
    for (let j = Math.floor(H * 0.4); j < Math.ceil(H * 0.6); j++) for (let i = 0; i < W; i++) {
      const k = j * W + i;
      if (P.elev[k] > 100 && k !== cur) return { k, i, j };
    }
    return null;
  });
  check('A land target cell exists for focusCell', !!target, target && `cell ${target.i},${target.j}`);
  const asked = target ? await page.evaluate(k => window.__vis3d.focusCell(k), target.k) : false;
  /* T72-F1: the focus eases over 1.4 s of presentation time, which a slow engine (WebKit on a phone profile) spends
     over more than 2 s of wall time, so wait for the focus to land, up to 6 s, instead of a fixed 2 s */
  if (target) await page.waitForFunction(k => window.__vis3d.focusIndex() === k && (window.__vis3d.pick(innerWidth / 2, innerHeight / 2) || {}).cell === k, target.k, { timeout: 6000 }).catch(() => {});
  const focused = await page.evaluate(() => {
    const hit = window.__vis3d.pick(innerWidth / 2, innerHeight / 2);
    return { focus: window.__vis3d.focusIndex(), centre: hit && hit.cell, zoom: window.__vis3d.zoomState(), targetBand: (window.__vis3d.zoomState() || {}).level };
  });
  check('focusCell(k) makes cell k the region focus and brings it under the screen centre', asked === true && !!target && focused.focus === target.k && focused.centre === target.k && focused.targetBand === 'region',
    `asked ${asked}, focus ${focused.focus}, centre pick ${focused.centre}, target ${target && target.k} — ` + JSON.stringify(focused.zoom));

  /* ---- T43 step 3: zoom buttons cross the handoff into the close-up and back ---- */
  let surfClicks = 0;
  for (; surfClicks < 15; surfClicks++) {
    const z = await page.evaluate(() => window.__vis3d.zoomState());
    if (z && z.mode === 'surface') break;
    if (!(await useZoom(1))) break;
  }
  await s(800);
  const inSurf = await page.evaluate(() => ({ zoom: window.__vis3d.zoomState(), info: window.__vis3d.info(), view: window.__sys().view, focus: window.__vis3d.focusIndex() }));
  check('Zoom buttons cross the handoff into the close-up', !!inSurf.zoom && inSurf.zoom.mode === 'surface' && inSurf.zoom.dist >= 29.9 && inSurf.zoom.dist <= 30.6 && inSurf.view === 'close' && !!(inSurf.info && inSurf.info.surface) && inSurf.focus === (target && target.k),
    `${surfClicks} zoom-in clicks from the region — ` + JSON.stringify({ zoom: inSurf.zoom, view: inSurf.view, focus: inSurf.focus, surfaceCalls: inSurf.info && inSurf.info.surface && inSurf.info.surface.calls }));
  const outBtn = await useZoom(-1);
  await s(900);
  const afterOut = await page.evaluate(() => ({ zoom: window.__vis3d.zoomState(), info: window.__vis3d.info(), view: window.__sys().view, focus: window.__vis3d.focusIndex() }));
  const ar = afterOut.info && afterOut.info.region;
  check('One zoom-out click at the close-up far limit returns to the region over the same cell', !!outBtn && !!afterOut.zoom && afterOut.zoom.mode === 'globe' && afterOut.zoom.level === 'region' && Math.abs(afterOut.zoom.h - 0.27 * 1.08) < 0.005 && Math.abs(afterOut.zoom.dist - (1 + afterOut.zoom.h)) < 0.003 && !!afterOut.info && afterOut.info.surface === null && !!ar && typeof ar.handoff === 'number' && typeof ar.fov === 'number' && 'fade' in ar && typeof ar.heading === 'number' && afterOut.focus === (target && target.k),
    `returned at h ${afterOut.zoom && afterOut.zoom.h} over cell ${target && target.k} — ` + JSON.stringify({ zoom: afterOut.zoom, view: afterOut.view, focus: afterOut.focus, region: ar && { h: ar.h, handoff: ar.handoff, fov: ar.fov, fade: ar.fade, heading: ar.heading } }));


  /* ---- zoom buttons: region -> globe ---- */
  let outClicks = 0;
  for (; outClicks < 30; outClicks++) {
    const z = await page.evaluate(() => window.__vis3d.zoomState());
    if (z && z.level === 'globe') break;
    if (!(await useZoom(-1))) break;
  }
  await s(700);
  const back = await page.evaluate(() => ({ zoom: window.__vis3d.zoomState(), info: window.__vis3d.info(), active: window.__vis3d.active(), view: window.__sys().view, focus: window.__vis3d.focusIndex() }));
  check('Zoom buttons back out from the region to the globe, with the region objects gone and the globe still drawing', back.active && back.view === 'globe' && !!back.zoom && back.zoom.mode === 'globe' && back.zoom.level === 'globe' && back.zoom.h >= 1.08 && Math.abs(back.zoom.dist - (1 + back.zoom.h)) < 0.003 && back.info && back.info.region === null && back.info.calls > 0,
    `${outClicks} zoom-out clicks — ` + JSON.stringify({ zoom: back.zoom, region: back.info && back.info.region, calls: back.info && back.info.calls, focus: back.focus }));

  log(pass + ' passed, ' + fail + ' failed');
  return { passed: pass, failed: fail };
};
