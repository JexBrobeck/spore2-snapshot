// UX01-F5: the phone shell turns on for a short stage as well as a narrow one (520 CSS px high or less, inclusive), with
// portrait and a normal desktop unchanged, every tool and the layer control still reachable, and map gestures working while
// a tray is open. Run at the short stage: W=932 H=430 node tests/serve.js tests/v_ux01_f5_short_stage.js
// "Reachable" means the player can get to it: the control is scrolled into view inside its own tray and then takes its own
// centre point. That is stronger than "painted now" and it is the only honest reading for a scrolling tray.
// Written for two queries: Q unset (the runner's ?nostart default) and Q empty (the production page, where this probe presses Start first).
module.exports = async (page, log) => {
  let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; log((c ? 'PASS ' : 'FAIL ') + m); };
  const ready = () => page.waitForFunction(() => window.__planet && document.getElementById('stage'), null, { timeout: 60000 });
  const at = async (w, h) => { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(900); };
  const stage = () => page.evaluate(() => { const st = document.getElementById('stage'), s = st.getBoundingClientRect();
    const box = sel => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.left), y: Math.round(r.top), shown: cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0 }; };
    return { w: Math.round(s.width), h: Math.round(s.height), shell: st.classList.contains('ls-phone'), top: box('.ls-topl'), dock: box('.ls-dock'), tray: box('.ls-trays') }; });
  const openDock = n => page.evaluate(k => { const b = document.querySelector(`[data-dock="${k}"]`); if (b) b.click(); return !!b; }, n);
  /* reachable: scroll the control into view inside its own tray, then let it take its own centre point */
  const reachable = sel => page.evaluate(s => {
    const out = [...document.querySelectorAll(s)];
    const got = [];
    for (const e of out) { try { e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (x) {}
      const r = e.getBoundingClientRect(), c = getComputedStyle(e);
      const hit = r.width > 2 && r.height > 2 && c.display !== 'none' && c.visibility !== 'hidden' && r.top >= -1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.right <= innerWidth + 1 ? document.elementFromPoint(Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)) : null;
      got.push({ t: (e.dataset.ftool || e.id || e.textContent || '').trim().slice(0, 14), ok: !!hit && (hit === e || e.contains(hit) || hit.closest('.fr-tool') === e) }); }
    return { total: out.length, ok: got.filter(g => g.ok).length, bad: got.filter(g => !g.ok).map(g => g.t) }; }, sel);
  const freePoint = () => page.evaluate(() => { const st = document.getElementById('stage').getBoundingClientRect(); for (let y = Math.round(st.top + st.height * 0.12); y < st.top + st.height * 0.9; y += 8) for (let x = Math.round(st.left + st.width * 0.1); x < st.left + st.width * 0.9; x += 8) { const e = document.elementFromPoint(x, y); if (e && e.id === 'map') return { x, y }; } return null; });
  /* production-page mode (CLAUDE-R316): written for the runner default, where ?nostart opens the world directly, and for Q
     empty, where the production page opens on the start screen and nothing under it can be measured until Start is pressed.
     The probe presses Start only when the start screen is on show, then waits for the world. */
  const startWorld = async () => {
    const b = page.locator('[data-act="start"]');
    if (await b.count() && await b.first().isVisible()) await b.first().click();
    await page.waitForFunction(() => window.__planet, null, { timeout: 60000 });
    await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
    await page.waitForTimeout(400);
  };
  await startWorld();
  await ready(); await page.waitForTimeout(1500);
  const S = await stage(); log('932 by 430:', JSON.stringify(S));
  ok(S.shell === true, 'a 932 by 430 stage turns the phone shell on');
  ok(!!S.top && S.top.shown && S.top.h <= 48, 'the top line is on and no taller than 48 px');
  ok(!!S.dock && S.dock.shown && S.dock.h >= 48, 'the dock is on and at least 48 px tall');
  // every tool, from the Experiment dock target
  await openDock('experiment'); await page.waitForTimeout(900);
  const trayOpen = await page.evaluate(() => { const t = document.querySelector('.ls-tray[data-tray="experiment"]'); return !!t && !t.hidden; });
  ok(trayOpen, 'the Experiment dock target opens the tray that holds the tools');
  const scroll = await page.evaluate(() => { const b = document.querySelector('.ls-tray[data-tray="experiment"] .ls-traybody'); return b ? { h: Math.round(b.clientHeight), scrollH: Math.round(b.scrollHeight), scrolls: b.scrollHeight > b.clientHeight + 2 } : null; });
  log('experiment tray body:', JSON.stringify(scroll));
  const tools = await reachable('.fr-tool');
  log('tools:', JSON.stringify(tools));
  ok(tools.total === 15 && tools.ok === 15, `all 15 tools are reachable at 932 by 430 (${tools.ok} of ${tools.total}${tools.bad.length ? ', not reachable: ' + tools.bad.join(', ') : ''})`);
  // the layer control, from the Atlas dock target
  await openDock('atlas'); await page.waitForTimeout(900);
  const atlasOpen = await page.evaluate(() => { const t = document.querySelector('.ls-tray[data-tray="atlas"]'); return !!t && !t.hidden; });
  await page.evaluate(() => { const b = document.querySelector('.fr-laybtn'); if (b) b.scrollIntoView({ block: 'nearest' }); }); await page.waitForTimeout(300);
  const lay = await page.evaluate(() => { const b = document.querySelector('.fr-laybtn'); if (!b) return null; const r = b.getBoundingClientRect(); return { onScreen: r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, r: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] }; });
  log('atlas tray open:', atlasOpen, '| layer control:', JSON.stringify(lay));
  ok(atlasOpen, 'the Atlas dock target opens the tray that holds the layer control');
  ok(!!lay && lay.onScreen, 'the layer control is reachable at 932 by 430');
  await page.evaluate(() => { const b = document.querySelector('.fr-laybtn'); if (b) b.click(); }); await page.waitForTimeout(700);
  const layers = await page.evaluate(() => { const l = document.querySelector('.fr-layers'); if (!l || l.hidden) return { open: false, n: 0 }; const btn = [...l.querySelectorAll('button')].filter(b => { const r = b.getBoundingClientRect(); return r.width > 2 && r.height > 2; }).length; return { open: l.getBoundingClientRect().height > 10, n: btn }; });
  log('layer list after the tap:', JSON.stringify(layers));
  ok(layers.open && layers.n >= 2, 'the layer control opens a layer list with choices');
  // routine map gestures with a tray still open: a pan, then a tap
  const openTray = await page.evaluate(() => { const t = document.querySelector('.ls-tray:not([hidden])'); return t ? t.dataset.tray : null; });
  const p0 = await page.evaluate(() => ({ cx: window.__cam.cx, cy: window.__cam.cy }));
  const pt = await freePoint(); log('tray open while gesturing:', openTray, '| free map point:', JSON.stringify(pt));
  ok(!!pt, 'a part of the map is visible and free while a tray is open');
  if (pt) {
    await page.mouse.move(pt.x, pt.y); await page.mouse.down();
    for (let i = 1; i <= 6; i++) await page.mouse.move(pt.x - i * 12, pt.y - i * 5);
    await page.mouse.up(); await page.waitForTimeout(900);
    const p1 = await page.evaluate(() => ({ cx: window.__cam.cx, cy: window.__cam.cy }));
    log('camera before', JSON.stringify(p0), 'after the pan', JSON.stringify(p1));
    ok(Math.abs(p1.cx - p0.cx) > 0.01 || Math.abs(p1.cy - p0.cy) > 0.01, 'a drag on the map pans it while a tray is open');
    const q = await freePoint(); if (q) { await page.mouse.click(q.x, q.y); await page.waitForTimeout(900); }
    const sel = await page.evaluate(() => ({ probe: window.__sys().probe, text: (document.getElementById('probe') || {}).textContent || '' }));
    log('after a tap on the map:', JSON.stringify({ probe: sel.probe, text: sel.text.slice(0, 60) }));
    ok(!!sel.probe || /climate|Tap/.test(sel.text), 'a tap on the map is answered while a tray is open');
  }
  // the boundary, inclusive at 520
  await at(932, 520); const S520 = await stage();
  await at(932, 521); const S521 = await stage();
  log('932 by 520:', JSON.stringify({ shell: S520.shell, top: S520.top && S520.top.h }), '| 932 by 521:', JSON.stringify({ shell: S521.shell, top: S521.top && S521.top.h }));
  ok(S520.shell === true, '520 px high is still a phone shell');
  ok(S521.shell === false, '521 px high is not');
  // portrait and a normal desktop
  await at(430, 932); const SP = await stage();
  log('430 by 932 portrait:', JSON.stringify(SP));
  ok(SP.shell === true && SP.top && SP.top.h <= 48 && SP.dock && SP.dock.h >= 48, 'portrait keeps the phone shell it had');
  await at(1280, 800); const SD = await stage();
  log('1280 by 800 desktop:', JSON.stringify(SD));
  ok(SD.shell === false && SD.top && !SD.top.shown, 'a normal-height desktop keeps the wide frame');
  await page.screenshot({ path: require('os').tmpdir() + '/v_ux01_f5_1280x800.png' });
  await at(932, 430); await page.screenshot({ path: require('os').tmpdir() + '/v_ux01_f5_932x430.png' });
  log(`${pass} passed, ${fail} failed`); return { passed: pass, failed: fail };
};
