// UX01-F3: on a phone the close-up and the cell stage fill the stage instead of a 2:1 band, a tap or drag still lands on
// the thing it was aimed at, and a wide screen keeps the 2:1 picture it had. Also times the first frames on entering the
// close-up (the Owner saw about 6 s of blank blue and then a partly drawn grid) and the work built on that first draw.
// Run: W=430 H=932 node tests/serve.js tests/v_ux01_f3_viewfill.js   (also 390x844 for a phone and 1280x800 for desktop)
module.exports = async (page, log) => {
  let pass = 0, fail = 0; const ok = (c, m, d) => { c ? pass++ : fail++; log((c ? 'PASS ' : 'FAIL ') + m + (d !== undefined ? ' — ' + JSON.stringify(d) : '')); };
  await page.waitForFunction(() => window.__planet && window.__save && window.__sys, null, { timeout: 60000 });
  const began = await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); return { w: innerWidth, h: innerHeight, portrait: innerHeight > innerWidth * 1.2 }; });
  log('viewport', JSON.stringify(began));
  // a world with life in it, so the close-up opens on animals that a tap can select (the page's own young world holds none yet)
  await page.evaluate(async () => { document.querySelector('#views [data-v="surface"]').click(); const t = await Saves.open(await fetch('/tests/fixtures/living.s2w.txt').then(r => r.text())); Saves.apply(t, 'UX01-F3 probe'); });
  await page.waitForTimeout(2000);
  log('world', JSON.stringify(await page.evaluate(() => ({ year: Math.round(__planet.year), animals: __planet.animals.length, view: __sys().view }))));
  const geometry = () => page.evaluate(() => { const cv = document.getElementById('map'), st = document.getElementById('stage'), r = cv.getBoundingClientRect(), sr = st.getBoundingClientRect(), g = cv.getContext('2d');
    const px = fy => { const d = g.getImageData(Math.round(cv.width * 0.5), Math.round(cv.height * fy), 1, 1).data; return d[0] + ',' + d[1] + ',' + d[2]; };
    return { view: __sys().view, cw: cv.width, ch: cv.height, rw: Math.round(r.width), rh: Math.round(r.height), rtop: Math.round(r.top), srh: Math.round(sr.height), srtop: Math.round(sr.top), at5: px(0.05), at95: px(0.95) }; });
  const toScreen = (x, y, Wl, Hl) => page.evaluate(([x, y, Wl, Hl]) => { const cv = document.getElementById('map'), r = cv.getBoundingClientRect(), s = cv.width / Wl, oy = Math.max(0, (cv.height - Hl * s) / 2); return { x: r.left + (x * s) / cv.width * r.width, y: r.top + (y * s + oy) / cv.height * r.height }; }, [x, y, Wl, Hl]);
  const fills = (g, label) => {
    ok(Math.abs(g.rh - g.srh) <= 2, label + ': the picture covers the whole stage height', { pictureH: g.rh, stageH: g.srh });
    ok(g.rh >= 0.9 * g.srh, label + ': the picture fills at least 90 percent of the stage height', { covered: +(g.rh / g.srh).toFixed(3) });
    const frame = '7,11,20';
    ok(g.at5 !== frame && g.at95 !== frame, label + ': the scene is drawn at the top and the bottom of the stage, not a black band', { at5: g.at5, at95: g.at95 });
  };

  // ---------- close-up: time the entry and the work built on the first draw, then the geometry and a tap on one animal ----------
  await page.evaluate(() => { // count and time every art build made while the close-up comes up (first-build work, if any)
    window.__artT = { n: 0, ms: 0, per: {} };
    for (const k of ['creature', 'plant', 'fungus', 'wonder']) { const f = window.Art[k]; if (!f) continue; window.Art[k] = function () { const t = performance.now(); const r = f.apply(this, arguments); window.__artT.n++; window.__artT.ms += performance.now() - t; window.__artT.per[k] = (window.__artT.per[k] || 0) + 1; return r; }; }
  });
  const tl = await page.evaluate(async () => {
    const q = s => document.querySelector(s), cv = document.getElementById('map'), g = cv.getContext('2d');
    const sample = fy => { const d = g.getImageData(Math.round(cv.width * 0.5), Math.round(cv.height * fy), 1, 1).data; return d[0] + ',' + d[1] + ',' + d[2]; };
    let done = false, frames = 0, longest = 0, last = performance.now();
    const tick = () => { const t = performance.now(); longest = Math.max(longest, t - last); last = t; frames++; if (!done) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    const t0 = performance.now(); q('#views [data-v="close"]').click(); const clickMs = +(performance.now() - t0).toFixed(1);
    let viewMs = null, firstContentMs = null, firstPaint = null;
    for (let i = 0; i < 900; i++) {
      await new Promise(r => requestAnimationFrame(r));
      const t = performance.now() - t0;
      if (viewMs === null && window.__sys().view === 'close') viewMs = +t.toFixed(1);
      const c = sample(0.95);
      if (viewMs !== null && c !== '7,11,20') { firstContentMs = +t.toFixed(1); firstPaint = c; break; }
    }
    done = true;
    return { clickMs, viewMs, firstContentMs, firstPaint, framesThisFar: frames, longestFrameMs: +longest.toFixed(1), art: window.__artT };
  });
  log('close-up entry timeline (ms)', JSON.stringify(tl));
  ok(tl.viewMs !== null, 'the close-up opens on the view button');
  await page.waitForTimeout(1200);
  const gClose = await geometry();
  log('close-up geometry', JSON.stringify(gClose));
  log('art built during the entry', JSON.stringify(await page.evaluate(() => window.__artT)));
  if (began.portrait) fills(gClose, 'close-up'); else ok(gClose.cw === 864 && gClose.ch === 432, 'desktop close-up keeps the 864 by 432 picture at the pin', { cw: gClose.cw, ch: gClose.ch });
  // a tap on a known animal must select that animal
  const animal = await page.evaluate(() => { const p = __sys().patch; if (!p) return null; const a = p.agents.filter(x => x.alive)[0]; return a ? { id: a.id, x: a.x, y: a.y, W: p.W, H: p.H, count: p.agents.length } : null; });
  if (animal) {
    const pt = await toScreen(animal.x, animal.y, animal.W, animal.H);
    await page.mouse.click(pt.x, pt.y); await page.waitForTimeout(500);
    const sel = await page.evaluate(() => { const s = __sys().patch.selected; return s ? s.id : null; });
    ok(sel === animal.id, 'a tap on a known animal selects that animal', { tapped: animal.id, selected: sel, animalsInPatch: animal.count, at: { x: Math.round(pt.x), y: Math.round(pt.y) } });
    await page.evaluate(() => { __sys().patch.selected = null; });
  } else log('CHECKPOINT no animal in the patch to tap');
  await page.screenshot({ path: require('os').tmpdir() + '/v_ux01_f3_close.png' });

  // ---------- cells: the same, with a tap and a drag that must steer where they land ----------
  const tl2 = await page.evaluate(async () => {
    const q = s => document.querySelector(s), t0 = performance.now(); q('#views [data-v="cells"]').click();
    let viewMs = null; for (let i = 0; i < 600; i++) { await new Promise(r => requestAnimationFrame(r)); if (window.__sys().view === 'cells' && window.__stage) { viewMs = +(performance.now() - t0).toFixed(1); break; } }
    return { viewMs };
  });
  log('cells entry', JSON.stringify(tl2));
  ok(tl2.viewMs !== null, 'the cell stage opens on the view button');
  await page.waitForTimeout(1200);
  const gCells = await geometry();
  log('cells geometry', JSON.stringify(gCells));
  if (began.portrait) fills(gCells, 'cells'); else ok(gCells.cw === 864 && gCells.ch === 432, 'desktop cells keeps the 864 by 432 picture at the pin', { cw: gCells.cw, ch: gCells.ch });
  const arena = await page.evaluate(() => ({ W: __stage.W, H: __stage.H, me: { x: __stage.me.x, y: __stage.me.y } }));
  const target = { x: arena.W * 0.30, y: arena.H * 0.72 };
  const at = await toScreen(target.x, target.y, arena.W, arena.H);
  await page.mouse.click(at.x, at.y); await page.waitForTimeout(400);
  const steered = await page.evaluate(() => ({ tx: __stage.me.tx, ty: __stage.me.ty, mark: !!__stage.mark }));
  ok(Math.hypot(steered.tx - target.x, steered.ty - target.y) < 6, 'a tap steers the cell to the water it was aimed at', { aimed: target, steered });
  const d2 = { x: arena.W * 0.62, y: arena.H * 0.35 };
  const from = await toScreen(target.x, target.y, arena.W, arena.H), to = await toScreen(d2.x, d2.y, arena.W, arena.H);
  await page.mouse.move(from.x, from.y); await page.mouse.down(); await page.mouse.move(to.x, to.y, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(400);
  const dragged = await page.evaluate(() => ({ tx: __stage.me.tx, ty: __stage.me.ty }));
  ok(Math.hypot(dragged.tx - d2.x, dragged.ty - d2.y) < 6, 'a drag steers the cell to where the finger stopped', { aimed: d2, steered: dragged });
  await page.screenshot({ path: require('os').tmpdir() + '/v_ux01_f3_cells.png' });

  // ---------- the Owner's own way in: a zoom from the map (this is where the blank blue was seen) ----------
  const dive = await page.evaluate(async () => {
    const q = s => document.querySelector(s), cv = document.getElementById('map'), g = cv.getContext('2d');
    window.__artT = { n: 0, ms: 0, per: {} };
    const sample = () => { const d = g.getImageData(Math.round(cv.width * 0.5), Math.round(cv.height * 0.95), 1, 1).data; return d[0] + ',' + d[1] + ',' + d[2]; };
    q('#views [data-v="surface"]').click(); await new Promise(r => setTimeout(r, 800));
    const P = __planet; let k = -1, bs = 0; for (let i = 0; i < P.N; i++) { const c = P.species.reduce((a, sp) => a + sp.cover[i], 0) + P.animals.reduce((a, sp) => a + sp.cover[i], 0); if (P.elev[i] > 0 && c > bs) { bs = c; k = i; } }
    if (k < 0) return { skipped: true };
    __camFly(k, 11.9, true); await new Promise(r => setTimeout(r, 400));
    const W = P.W, pos = __pos(k % W, (k / W) | 0);
    const t0 = performance.now(); let steps = 0;
    while (__sys().view !== 'close' && steps < 12) { __zoomStep(1.8, pos.x, pos.y); steps++; await new Promise(r => setTimeout(r, 700)); }
    let first = null;
    for (let i = 0; i < 900 && __sys().view === 'close'; i++) { await new Promise(r => requestAnimationFrame(r)); const c = sample(); if (c !== '7,11,20') { first = +(performance.now() - t0).toFixed(1); break; } }
    return { view: __sys().view, steps, toCloseMs: +(performance.now() - t0).toFixed(1), firstSceneMs: first, blueAt95: sample(), tile: k };
  });
  log('zoom-in entry (the Owner\'s path)', JSON.stringify(dive));
  if (!dive.skipped) {
    ok(dive.view === 'close', 'zooming in from the map still reaches the close-up', { steps: dive.steps });
    ok(dive.firstSceneMs !== null && dive.firstSceneMs < 6000, 'the close-up shows its scene well inside the 6 s the Owner saw', { firstSceneMs: dive.firstSceneMs });
    log('art built during the zoom-in', JSON.stringify(await page.evaluate(() => window.__artT)));
    // a tap on a known animal on this land patch must select that animal (a young world has no animal on it yet, so put
    // three of an existing animal species into the patch here; the same call the game uses, and it touches the planet not at all)
    const live = await page.evaluate(() => {
      const p = __sys().patch; if (!p) return null;
      if (!p.agents.some(a => a.alive)) { const sp = __planet.animals.find(x => x.alive !== false) || __planet.animals[0]; if (sp) { try { p.lineages = [sp]; for (let i = 0; i < 3; i++) { p.spawn(sp); const a = p.agents[p.agents.length - 1]; a.x = 120 + i * 160; a.y = 150; } } catch (e) { } } }
      const a = p.agents.filter(x => x.alive)[0]; return { id: a ? a.id : null, x: a ? a.x : 0, y: a ? a.y : 0, n: p.agents.length, land: !!p.land, W: p.W, H: p.H }; });
    log('patch after the zoom', JSON.stringify(live));
    if (live && live.id !== null) {
      const pt = await toScreen(live.x, live.y, live.W, live.H);
      await page.mouse.click(pt.x, pt.y); await page.waitForTimeout(500);
      const sel = await page.evaluate(() => { const s = __sys().patch.selected; return s ? s.id : null; });
      ok(sel === live.id, 'a tap on a known animal selects that animal in the close-up', { tapped: live.id, selected: sel, animalsInPatch: live.n, land: live.land });
    } else log('CHECKPOINT the patch holds no animal: none to tap (' + JSON.stringify(live) + ')');
  }
  log(`${pass} passed, ${fail} failed`); return { passed: pass, failed: fail };
};
