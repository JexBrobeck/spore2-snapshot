// UX01-F4 (CLAUDE-R233 part 3): with Raise land armed, a reader's own gestures inside the Journal, Atlas and Time
// trays must not change the world. Run: W=430 H=932 node tests/serve.js tests/v_ux01_f4_armed.js
// Real touch input (CDP): a swipe scrolls, a tap presses, and the world itself is paused, so any change in the
// fingerprint comes from a gesture and not from the clock. A deliberate tap on the open map at the end proves
// the fingerprint does catch a raise.
module.exports = async (page, log) => {
  let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; log((c ? 'PASS ' : 'FAIL ') + m); };
  const wait = ms => page.waitForTimeout(ms);
  const cdp = await page.context().newCDPSession(page);
  const one = (x, y) => [{ x: Math.round(x), y: Math.round(y) }];
  async function swipe(x1, y1, x2, y2, steps = 10) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: one(x1, y1) });
    for (let i = 1; i <= steps; i++) { const t = i / steps; await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: one(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t) }); await wait(16); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await wait(350);
  }
  /* The world, in its own terms: the terrain, what lives where, the settlements, the artifacts, the clock and the ledger.
     Read only, and kept apart from the planet's own settable knobs (`p`), because a control the reader taps on purpose —
     Deep time, for one — is meant to change its own setting. A knob that moves is logged beside its cause, not counted
     as a change to the world. Numbers are rounded before they are mixed, so a float wobbling in its last bit is not a change. */
  const fp = () => page.evaluate(() => {
    const P = window.__planet; if (!P) return JSON.stringify({ world: 'no planet', knobs: null });
    const sum = (a, step) => { if (!a) return null; let x = 0; for (let i = 0; i < a.length; i += step) x = (x * 31 + Math.round((a[i] || 0) * 1000)) | 0; return x; };
    const p = P.p || {}, knobs = {}; for (const k of Object.keys(p).sort()) knobs[k] = p[k];
    return JSON.stringify({ world: { elev: sum(P.elev, 97), anim: sum(P.animTot, 89), plant: sum(P.plantTot, 83), water: sum(P.water, 71), seed: P.seed, N: P.N, W: P.W, H: P.H,
      set: (P.settlements || []).length, art: (P.artifacts || []).length, ani: (P.animals || []).length, sp: (P.species || []).length,
      hist: (P.hist || []).length, year: Math.round(P.year || 0), geo: Math.round(P.geoYears || 0),
      ledger: P.ledger ? (P.ledger.length || (P.ledger.ev || []).length || 0) : null }, knobs });
  });
  const part = (s, k) => { try { return JSON.stringify(JSON.parse(s)[k]); } catch (e) { return 'unreadable'; } };
  const world = s => part(s, 'world'), knobs = s => part(s, 'knobs');
  const diffKeys = (a, b, k) => { try { const x = JSON.parse(a)[k || 'world'], y = JSON.parse(b)[k || 'world']; const d = []; for (const key of Object.keys(x)) if (JSON.stringify(x[key]) !== JSON.stringify(y[key])) d.push(key + ' ' + JSON.stringify(x[key]) + '→' + JSON.stringify(y[key])); return d.length ? d.join('; ') : 'none'; } catch (e) { return 'unreadable'; } };
  const sameWorld = (a, b) => world(a) === world(b);
  const knobNote = (a, b) => { const d = diffKeys(a, b, 'knobs'); return d === 'none' ? 'no setting moved' : 'settings moved: ' + d; };
  const armedNow = () => page.evaluate(() => ({ tool: (window.__atlasArm || {}).tool || null, text: ((document.querySelector('.fr-arm-t') || {}).textContent || '').trim() }));
  const trayBox = name => page.evaluate(n => { const t = document.querySelector('.ls-tray[data-tray="' + n + '"]'); if (!t || t.hidden) return null;
    const r = t.getBoundingClientRect(), b = t.querySelector('.ls-traybody').getBoundingClientRect(), x = t.querySelector('.ls-x');
    if (!x) return null; const xr = x.getBoundingClientRect();
    return { tray: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], body: [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)], scrollH: t.querySelector('.ls-traybody').scrollHeight, clientH: Math.round(b.height), close: [xr.left + xr.width / 2, xr.top + xr.height / 2] }; }, name);
  const openTray = name => page.evaluate(n => { const b = document.querySelector('.ls-dockbtn[data-dock="' + n + '"]'); if (!b) return false; if (b.getAttribute('aria-expanded') !== 'true') b.click(); return true; }, name);
  const closeStory = () => page.evaluate(() => { const c = document.querySelector('.st-why .st-close'); if (c) { c.click(); return true; } return false; });

  await page.waitForFunction(() => window.__planet && window.__sys && document.getElementById('map'), null, { timeout: 90000 });
  await wait(2500);
  await page.evaluate(() => { if (window.__startScreen) __startScreen.close(); });
  await page.getByText('Start watching').click().catch(() => {});
  await wait(3000);
  // give the world a little history, so the Journal has rows to tap
  await page.evaluate(() => { const b = document.querySelector('[data-x="64"]'); if (b) b.click(); });
  await wait(30000);
  await page.evaluate(() => { const p = document.getElementById('play'); if (p && p.getAttribute('aria-pressed') === 'true') p.click(); });
  await wait(1500);
  const paused = await page.evaluate(() => document.getElementById('play').getAttribute('aria-pressed') !== 'true');
  ok(paused, 'the world is paused for the check, so a change in the fingerprint can only come from a gesture');
  const c1 = await fp(); await wait(1800); const c2 = await fp();
  ok(sameWorld(c1, c2) && knobNote(c1, c2) === 'no setting moved', 'control: with no gesture nothing moves in 1.8 s — world: ' + diffKeys(c1, c2) + ', ' + knobNote(c1, c2));

  // arm Raise land the way a player does: Experiment, then the tool
  await openTray('experiment'); await wait(500);
  const found = await page.evaluate(() => !!document.querySelector('.fr-tool[data-ftool="raise"]'));
  ok(found, 'the Raise land tool is in the Experiment tray on a phone');
  if (found) await page.touchscreen.tap(...await page.evaluate(() => { const r = document.querySelector('.fr-tool[data-ftool="raise"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }));
  await wait(700);
  const armed = await armedNow();
  const pressed = await page.evaluate(() => { const b = document.querySelector('#tools button[data-tool="raise"]'); return !!b && b.getAttribute('aria-pressed') === 'true'; });
  log('arming:', JSON.stringify(armed), 'tool button pressed:', pressed);
  ok(/Raise land is armed/.test(armed.text) && armed.tool === 'raise' && pressed, 'Raise land is armed, and the notice says the next tap changes the world');
  const ex = await trayBox('experiment');
  if (ex) { await page.touchscreen.tap(ex.close[0], ex.close[1]); await wait(500); }
  ok(await page.evaluate(() => { const t = document.querySelector('.ls-tray[data-tray="experiment"]'); return !t || t.hidden; }), 'the Experiment tray closes again with its own ×, and the map is in sight');

  const rows = [];
  async function checkTray(name) {
    const before = await fp();
    const armBefore = (await armedNow()).tool;
    await openTray(name); await wait(600);
    const box = await trayBox(name);
    ok(!!box, name + ': the tray opens from its dock target');
    if (!box) return;
    const hit = await page.evaluate(n => { const t = document.querySelector('.ls-tray[data-tray="' + n + '"]'), b = t.querySelector('.ls-traybody'), r = b.getBoundingClientRect();
      const e = document.elementFromPoint(Math.round(r.left + r.width / 2), Math.round(r.top + 24));
      return { tag: e && e.tagName, where: e ? (e.id || e.className || '') + '' : '', inTray: !!(e && t.contains(e)), onMap: !!(e && e.closest && e.closest('#map')) }; }, name);
    ok(hit.inTray && !hit.onMap, name + ': a finger in the tray body lands on the tray, not on the map — ' + JSON.stringify(hit));
    const b = box.body;
    // 1. scroll the reader's list
    const s0 = await page.evaluate(n => { const t = document.querySelector('.ls-tray[data-tray="' + n + '"] .ls-traybody'); return t.scrollTop; }, name);
    await swipe(b[0] + b[2] / 2, b[1] + b[3] * 0.82, b[0] + b[2] / 2, b[1] + b[3] * 0.18);
    const s1 = await page.evaluate(n => { const t = document.querySelector('.ls-tray[data-tray="' + n + '"] .ls-traybody'); return t.scrollTop; }, name);
    const afterScroll = await fp();
    log(name + ' scrollTop', s0, '→', s1, '| world diff:', diffKeys(before, afterScroll), '|', knobNote(before, afterScroll));
    ok(sameWorld(afterScroll, before), name + ': scrolling the tray leaves the world as it was');
    // 2. a swipe that starts in the tray and finishes over the map
    const below = await page.evaluate(() => innerHeight);
    await swipe(b[0] + b[2] / 2, b[1] + b[3] * 0.6, b[0] + b[2] / 2, Math.min(below - 70, b[1] + b[3] + 160));
    const afterCross = await fp();
    log(name + ' swipe onto the map | world diff:', diffKeys(before, afterCross), '|', knobNote(before, afterCross));
    ok(sameWorld(afterCross, before), name + ': a swipe that runs from the tray onto the map leaves the world as it was');
    // 3. a real tap on a row the reader would tap
    const row = await page.evaluate(n => {
      const body = document.querySelector('.ls-tray[data-tray="' + n + '"] .ls-traybody');
      const list = n === 'journal' ? [...body.querySelectorAll('#ls-journal-list li[data-j], #ls-journal-list .ls-why, .fr-advice .fr-why')]
        : n === 'atlas' ? [...body.querySelectorAll('#views button, .fr-laybtn')]
          : [...body.querySelectorAll('[data-x], #frdt, .fr-tc')];
      const e = list.find(x => { const r = x.getBoundingClientRect(); return r.width > 8 && r.height > 8 && r.top > 8 && r.bottom < innerHeight - 8; });
      if (!e) return null; const r = e.getBoundingClientRect();
      return { what: ((e.textContent || '') + ' ' + (e.getAttribute('aria-label') || '') + ' ' + (e.id || '')).trim().replace(/\s+/g, ' ').slice(0, 48), x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; }, name);
    if (row) {
      await page.touchscreen.tap(row.x, row.y); await wait(900);
      const afterRow = await fp();
      log(name + ' tap on "' + row.what + '" | world diff:', diffKeys(before, afterRow), '|', knobNote(before, afterRow));
      ok(sameWorld(afterRow, before), name + ': a tap on "' + row.what + '" leaves the world as it was' + (diffKeys(before, afterRow, 'knobs') === 'none' ? '' : ' (the control changed its own setting, which is what it is for)'));
      await closeStory(); await wait(300);
    } else { ok(false, name + ': no row was on screen to tap — ' + JSON.stringify({ scrollH: box.scrollH, clientH: box.clientH })); }
    // 4. close the panel the way the reader does
    const box2 = await trayBox(name);
    if (box2) await page.touchscreen.tap(box2.close[0], box2.close[1]);
    await wait(600);
    const closed = await page.evaluate(n => { const t = document.querySelector('.ls-tray[data-tray="' + n + '"]'); return !t || t.hidden; }, name);
    const afterClose = await fp();
    ok(closed, name + ': the tray closes when its × is tapped');
    ok(sameWorld(afterClose, before), name + ': closing the tray leaves the world as it was');
    const armAfter = (await armedNow()).tool;
    log(name + ' armed before/after: ' + armBefore + ' / ' + armAfter);
    rows.push({ name, unchanged: sameWorld(afterClose, before), diff: diffKeys(before, afterClose), knobs: diffKeys(before, afterClose, 'knobs'), armBefore, armAfter });
    // the tray may have switched the view (Atlas lists the views): put the map back before the next one
    await page.evaluate(() => { const v = document.querySelector('#views [data-v="surface"]'); if (v && window.__sys && window.__sys().view !== 'surface') v.click(); });
    await wait(400);
  }

  await checkTray('journal');
  await checkTray('atlas');
  await checkTray('time');

  // the same fingerprint must catch a raise asked for on purpose, or the checks above prove nothing
  const before = await fp();
  const stillArmed = (await armedNow()).tool;
  const pt = await page.evaluate(() => { const r = document.getElementById('map').getBoundingClientRect(); return { x: Math.round(r.left + r.width * 0.5), y: Math.round(r.top + r.height * 0.72) }; });
  await page.touchscreen.tap(pt.x, pt.y); await wait(1500);
  const after = await fp();
  const said = await page.evaluate(() => ((document.getElementById('probe') || {}).textContent || '').trim().replace(/\s+/g, ' ').slice(0, 70));
  log('control tap on the map at', JSON.stringify(pt), 'armed before it:', stillArmed, '| card says:', JSON.stringify(said));
  ok(!sameWorld(after, before), 'control: a tap on the open map with Raise land armed does change the world — ' + diffKeys(before, after));
  log('summary:', JSON.stringify(rows));
  log(`${pass} passed, ${fail} failed`); return { passed: pass, failed: fail };
};
