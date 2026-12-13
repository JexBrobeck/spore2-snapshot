// UX01-F6/F7: the top line shows deep time once real deep-time play has passed it; the folded phone clock gives the story
// its own full line inside the open Time tray. Run at W=430 H=932 (phone layout): W=430 H=932 node tests/serve.js tests/v_ux01_f6_f7.js
// Written for two queries: Q unset (the runner's ?nostart default) and Q empty (the production page, where this probe closes the start screen and presses Start itself).
module.exports = async (page, log) => {
  let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; log((c ? 'PASS ' : 'FAIL ') + m); };
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForFunction(() => window.__planet, null, { timeout: 60000 }); await page.waitForTimeout(2000);
  await page.evaluate(() => { if (window.__startScreen) __startScreen.close(); }); /* the probe runs at Q= or ?nostart alike */
  await page.getByText('Start watching').click().catch(() => {});
  const top = () => page.evaluate(() => (document.querySelector('.ls-topl-t') || {}).textContent || '');
  const t0 = await top(); log('top line before deep time:', JSON.stringify(t0)); ok(/· Year \d/.test(t0) && !/years ·/.test(t0), 'no deep time shown before any has passed');
  // open the Time tray from the dock and prove it is open
  await page.getByText('Time', { exact: true }).last().click(); await page.waitForTimeout(1200);
  const tray = await page.evaluate(() => { const t = document.querySelector('.ls-tray[data-tray="time"]'); const f = document.querySelector('.fr-time'); return { open: !!t && !t.hidden && t.getBoundingClientRect().height > 50, holds: !!(t && f && t.contains(f)), collapsed: document.getElementById('stage').classList.contains('time-collapsed'), phone: document.getElementById('stage').classList.contains('ls-phone') }; });
  log('tray:', JSON.stringify(tray)); ok(tray.open && tray.holds && tray.collapsed && tray.phone, 'the phone Time tray is open with the clock folded inside it');
  // real deep-time play: step Deep time to 1 million and let the world run
  for (let i = 0; i < 4; i++) { const lab = await page.evaluate(() => document.getElementById('frdt').textContent); if (/1 million/.test(lab)) break; await page.click('#frdt'); await page.waitForTimeout(400); }
  log('deep time button:', JSON.stringify(await page.evaluate(() => document.getElementById('frdt').textContent)));
  await page.waitForFunction(() => (window.__planet.geoYears || 0) >= 2e6, null, { timeout: 90000 }).catch(() => {});
  await page.waitForTimeout(1000);
  const g = await page.evaluate(() => window.__planet.geoYears || 0), t1 = await top(); log('after deep-time play: geoYears', g, 'top line', JSON.stringify(t1));
  ok(g >= 2e6 && /\d million years · Year \d/.test(t1), 'deep time reached by play is shown next to the year');
  await page.evaluate(() => { window.__planet.year = Math.max(window.__planet.year, 12345); }); await page.waitForTimeout(1200); /* a long year, to measure the widest line */
  const fit = await page.evaluate(() => { const t = document.querySelector('.ls-topl-t'); return { text: t.textContent, scroll: t.scrollWidth, client: t.clientWidth }; });
  log('top line fit:', JSON.stringify(fit)); ok(fit.client > 0 && fit.scroll <= fit.client + 1, 'the deep-time top line fits without being cut');
  // the story line inside the open tray
  await page.waitForFunction(() => { const s = document.querySelector('.fr-time .fr-story'); return s && !s.hidden && s.textContent.length > 5; }, null, { timeout: 60000 }).catch(() => {});
  const m = await page.evaluate(() => { const t = document.querySelector('.ls-tray[data-tray="time"]'), s = document.querySelector('.fr-time .fr-story'), c = document.querySelector('.fr-time .gl-chip'); if (!s || !t) return null; const r = s.getBoundingClientRect(), q = c ? c.getBoundingClientRect() : null, tr = t.getBoundingClientRect(); return { sr: [Math.round(r.left), Math.round(r.right), Math.round(r.top), Math.round(r.bottom)], tr: [Math.round(tr.left), Math.round(tr.right), Math.round(tr.top), Math.round(tr.bottom)], inTray: t.contains(s) && r.left >= tr.left - 2 && r.right <= tr.right + 2 && r.top >= tr.top - 1 && r.bottom <= tr.bottom + 1 && r.width > 0, trayW: Math.round(tr.width), w: Math.round(r.width), clipped: s.scrollWidth > s.clientWidth + 1, below: q ? r.top >= q.bottom - 1 : null, txt: s.textContent }; });
  log('story line:', JSON.stringify(m)); await page.screenshot({ path: require('os').tmpdir() + '/v_ux01_f6_f7.png' });
  ok(m && m.inTray, 'the story is laid out inside the open tray');
  ok(m && m.w >= m.trayW * 0.8, 'the story takes the tray width, not one letter beside the chip');
  ok(m && m.below, 'the story sits on its own line under the controls');
  // formatter at the billion mark (labelled: set directly, display only)
  await page.evaluate(() => { window.__planet.geoYears = 1.24e9; }); await page.waitForTimeout(1500);
  const t2 = await top(); log('top line at 1.24e9 (set directly):', JSON.stringify(t2)); ok(/1\.24 billion years · Year/.test(t2), 'a billion years reads in billions');
  log(`${pass} passed, ${fail} failed`); return { passed: pass, failed: fail };
};
