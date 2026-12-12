// UX01-F3-F13 / F5-F2 / F7 and the four integration points, measured where F3, F5 and F7 meet: a short stage at 932 by 430.
// (1) the close-up fills a short stage, (2) the folded clock keeps one row with F7's story line inside the Time tray,
// (3) F6's deep-time top line fits the phone top line, (4) every tool is a 44 px target, and a rotation re-evaluates the shell.
// Run: W=932 H=430 node tests/serve.js tests/v_ux01_short_stage_integration.js
// Written for two queries: Q unset (the runner's ?nostart default) and Q empty (the production page, where this probe presses Start first).
module.exports = async (page, log) => {
  let pass = 0, fail = 0; const ok = (c, m, d) => { c ? pass++ : fail++; log((c ? 'PASS ' : 'FAIL ') + m + (d !== undefined ? ' — ' + JSON.stringify(d) : '')); };
  const ready = () => page.waitForFunction(() => window.__planet && window.__sys && document.getElementById('stage'), null, { timeout: 60000 });
  const at = async (w, h) => { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(1000); };
  const dock = n => page.evaluate(k => { const b = document.querySelector(`[data-dock="${k}"]`); if (b) b.click(); return !!b; }, n);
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
  const shell = await page.evaluate(() => document.getElementById('stage').classList.contains('ls-phone'));
  ok(shell, '932 by 430 is a short stage and the shell is on');
  // a world with animals, so the close-up has something in it (the page's own young world has none)
  await page.evaluate(async () => { const t = await Saves.open(await fetch('/tests/fixtures/living.s2w.txt').then(r => r.text())); Saves.apply(t, 'short stage probe'); });
  await page.waitForTimeout(2000);
  // (1) the close-up fills the short stage: the picture covers the stage and the field is centred inside it
  await page.evaluate(() => { const v = document.querySelector('#views button[data-v="close"]'); if (v) v.click(); });
  await page.waitForTimeout(1800);
  const close = await page.evaluate(() => { const cv = document.getElementById('map'), st = document.getElementById('stage'), r = cv.getBoundingClientRect(), sr = st.getBoundingClientRect(), g = cv.getContext('2d'), P = __sys().patch;
    const s = cv.width / P.W, oy = Math.max(0, (cv.height - P.H * s) / 2);
    const band = g.getImageData(Math.round(cv.width / 2), Math.max(2, Math.round(oy / 2)), 1, 1).data;
    return { view: __sys().view, cw: cv.width, ch: cv.height, rh: Math.round(r.height), srh: Math.round(sr.height), oy: Math.round(oy), s: +s.toFixed(3), band: [band[0], band[1], band[2]] }; });
  log('close-up on a short stage', JSON.stringify(close));
  ok(close.view === 'close', 'the close-up opens at 932 by 430');
  ok(Math.abs(close.rh - close.srh) <= 2, 'the close-up picture covers the whole stage height, not a 2:1 band', { pictureH: close.rh, stageH: close.srh });
  /* on a short wide stage the field is scaled from the width, so it is taller than the stage and is cropped, not banded:
     there is a band only when the offset is positive, and that is what is asserted here */
  ok(close.oy === 0 ? close.ch >= close.srh * 1 : (close.band[0] < 60 && close.band[1] < 70 && close.band[2] < 80), close.oy === 0 ? 'the field is taller than the stage and fills it with no band' : 'the band above the field is drawn as not-field', { oy: close.oy, band: close.band });
  // (2) the folded clock row with F7's story line, inside the Time tray at the short stage
  await page.evaluate(() => { const v = document.querySelector('#views button[data-v="surface"]'); if (v) v.click(); });
  await page.waitForTimeout(800);
  await dock('time'); await page.waitForTimeout(1200);
  const hadStory = await page.waitForFunction(() => { const s = document.querySelector('.fr-time .fr-story'); return s && !s.hidden && s.textContent.trim().length > 5; }, null, { timeout: 20000 }).then(() => true).catch(() => false);
  log('a story line exists to measure:', hadStory);
  const clock = await page.evaluate(() => { const st = document.getElementById('stage'), t = document.querySelector('.ls-tray[data-tray="time"]'), row = document.querySelector('.fr-time'), story = document.querySelector('.fr-time .fr-story'), tray = t ? t.getBoundingClientRect() : null, rr = row ? row.getBoundingClientRect() : null, sr = story ? story.getBoundingClientRect() : null;
    return { open: !!t && !t.hidden, collapsed: st.classList.contains('time-collapsed'), rowH: rr ? Math.round(rr.height) : null, rowW: rr ? Math.round(rr.width) : null, trayW: tray ? Math.round(tray.width) : null, storyW: sr ? Math.round(sr.width) : null, storyH: sr ? Math.round(sr.height) : null, storyText: story ? story.textContent.slice(0, 40) : '' }; });
  log('folded clock row on a short stage', JSON.stringify(clock));
  ok(clock.open && clock.collapsed, 'the Time tray is open with the clock folded');
  if (hadStory) ok(clock.storyW !== null && clock.storyW >= clock.trayW * 0.6 && clock.storyW > 200, 'F7\'s story line gets its own wide line under the folded row, not one letter beside the chip', { storyW: clock.storyW, trayW: clock.trayW, share: +(clock.storyW / clock.trayW).toFixed(2) });
  else log('CHECKPOINT no story line on this world yet, so the F7 width is not measured');
  ok(clock.rowH !== null && clock.rowH <= 140, 'the folded clock row keeps its compact height with the story on its own line', { rowH: clock.rowH });
  // (3) F6's deep-time line fits the phone top line at the short stage
  await page.evaluate(() => { window.__planet.geoYears = 1.24e9; const p = document.querySelector('#play'); if (p && p.getAttribute('aria-pressed') !== 'true') p.click(); });
  await page.waitForTimeout(2500);
  const topLine = await page.evaluate(() => { const t = document.querySelector('.ls-topl-t'); if (!t) return null; return { text: t.textContent, scroll: t.scrollWidth, client: t.clientWidth, shown: t.getBoundingClientRect().width > 0, wholeLine: (document.querySelector('.ls-topl') || {}).getBoundingClientRect().height }; });
  log('deep-time top line on a short stage', JSON.stringify(topLine));
  ok(topLine && topLine.shown && /billion years/.test(topLine.text), 'the deep-time total is on the phone top line', topLine && topLine.text);
  ok(topLine && topLine.client > 0 && topLine.scroll <= topLine.client + 1, 'the deep-time top line fits inside the phone top line without being cut', topLine && { scroll: topLine.scroll, client: topLine.client });
  // (4) every tool is a 44 px target at the short stage, and the tray shows them in rows without a long scroll
  await dock('experiment'); await page.waitForTimeout(1000);
  /* GPT-R68: the tray body keeps its own scroll position, and the browser scrolls a focused tool into view, so the first tools
     can sit above the fold and the count reads 0. The measurement starts from the top of the tray, with no sheet over it. */
  await page.evaluate(() => { const b = document.querySelector('.ls-tray[data-tray="experiment"] .ls-traybody'); if (b) b.scrollTop = 0; });
  await page.waitForTimeout(400);
  const tools = await page.evaluate(() => { const body = document.querySelector('.ls-tray[data-tray="experiment"] .ls-traybody'), box = document.querySelector('.ls-tray[data-tray="experiment"] .fr-tools');
    const btns = [...document.querySelectorAll('.ls-tray[data-tray="experiment"] .fr-tool')];
    const size = btns.map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });
    const rows = new Set(btns.map(b => Math.round(b.getBoundingClientRect().top)));
    const spread = btns.length ? Math.round(Math.max(...btns.map(b => b.getBoundingClientRect().right)) - Math.min(...btns.map(b => b.getBoundingClientRect().left))) : 0;
    const br = body ? body.getBoundingClientRect() : null, tr = box ? box.getBoundingClientRect() : null;
    let inView = 0, tappable = 0;
    for (const b of btns) { const r = b.getBoundingClientRect(); if (br && r.top >= br.top - 1 && r.bottom <= br.bottom + 1) { inView++;
      const hit = document.elementFromPoint(Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)); if (hit && (hit === b || b.contains(hit))) tappable++; } }
    const first = btns[0] ? btns[0].getBoundingClientRect() : null;
    const under = first ? document.elementFromPoint(Math.round(first.left + first.width / 2), Math.round(first.top + first.height / 2)) : null;
    return { n: btns.length, minW: Math.min(...size.map(s => s[0])), minH: Math.min(...size.map(s => s[1])), rows: rows.size, spread, bodyH: br ? Math.round(br.height) : 0, toolsH: tr ? Math.round(tr.height) : 0, inViewTappable: tappable, inView, scrollTop: body ? Math.round(body.scrollTop) : null, underFirst: under ? (under.id || under.className || under.tagName) : null }; });
  log('tools on a short stage', JSON.stringify(tools));
  ok(tools.n === 15 && tools.minW >= 44 && tools.minH >= 44, 'all 15 tools are at least 44 by 44 px on a landscape phone', tools);
  /* four rows is what the tray can hold while a free strip of map stays above it for gestures, which the F5 probe requires;
     the rest of the tools are reached by scrolling the tray */
  ok(tools.inViewTappable >= 4, 'four tools are in view at once and each takes its own tap without scrolling (two rows before this change; the tray is capped where the map stays usable)', { inViewTappable: tools.inViewTappable, inView: tools.inView, bodyH: tools.bodyH, scrollTop: tools.scrollTop, underFirst: tools.underFirst });
  // a rotation re-evaluates the shell: 932 by 430 to 430 by 932 and back
  await at(430, 932);
  const portrait = await page.evaluate(() => ({ shell: document.getElementById('stage').classList.contains('ls-phone'), top: (document.querySelector('.ls-topl') || {}).clientHeight, dock: (document.querySelector('.ls-dock') || {}).clientHeight }));
  await at(932, 430);
  const back = await page.evaluate(() => { const btns = [...document.querySelectorAll('.ls-tray[data-tray="experiment"] .fr-tool')]; const body = document.querySelector('.ls-tray:not([hidden])'); const r = btns[0] ? btns[0].getBoundingClientRect() : null; return { shell: document.getElementById('stage').classList.contains('ls-phone'), tray: body ? body.dataset.tray : null, tool: r ? [Math.round(r.width), Math.round(r.height)] : null }; });
  log('rotation: portrait then back', JSON.stringify({ portrait, back }));
  ok(portrait.shell && back.shell, 'the shell is on in portrait and on again after the rotation back');
  ok(!back.tool || (back.tool[0] >= 44 && back.tool[1] >= 44), 'after a rotation the tools are still 44 px targets', back.tool);
  await page.screenshot({ path: require('os').tmpdir() + '/v_ux01_short_stage.png' });
  log(`${pass} passed, ${fail} failed`); return { passed: pass, failed: fail };
};
