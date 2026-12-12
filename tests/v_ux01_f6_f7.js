// UX01-F6/F7: the top line shows deep time once it has passed; the folded phone clock gives the story its own full line. Run at W=430 H=932.
module.exports = async (page, log) => {
  let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; log((c ? 'PASS ' : 'FAIL ') + m); };
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForFunction(() => window.__planet, null, { timeout: 60000 }); await page.waitForTimeout(2000);
  await page.getByText('Start watching').click().catch(() => {});
  const top = () => page.evaluate(() => (document.querySelector('.ls-topl-t') || {}).textContent || '');
  const t0 = await top(); log('top line before deep time:', JSON.stringify(t0)); ok(/· Year \d/.test(t0) && !/million years|years ·/.test(t0.replace(/^[^·]*·/, '')), 'no deep time shown before any has passed');
  await page.evaluate(() => { window.__planet.geoYears = 12400000; }); await page.waitForTimeout(2500);
  const t1 = await top(); log('top line after 12.4 Myr:', JSON.stringify(t1)); ok(/12\.4 million years · Year \d/.test(t1), 'deep time shown next to the year');
  await page.getByText('Time', { exact: true }).last().click(); await page.waitForTimeout(1500);
  await page.waitForFunction(() => { const s = document.querySelector('.fr-time .fr-story'); return s && !s.hidden && s.textContent.length > 5; }, null, { timeout: 60000 }).catch(() => {});
  const m = await page.evaluate(() => { const s = document.querySelector('.fr-time .fr-story'), c = document.querySelector('.fr-time .gl-chip'), st = document.getElementById('stage'); if (!s) return null; const r = s.getBoundingClientRect(), q = c ? c.getBoundingClientRect() : null; return { collapsed: st.classList.contains('time-collapsed'), phone: st.classList.contains('ls-phone'), w: Math.round(r.width), clipped: s.scrollWidth > s.clientWidth + 1, below: q ? r.top >= q.bottom - 1 : null, txt: s.textContent }; });
  log('story line:', JSON.stringify(m)); await page.screenshot({ path: require('os').tmpdir() + '/v_ux01_f6_f7.png' });
  ok(m && m.collapsed && m.phone, 'phone layout with the clock folded');
  ok(m && m.w >= 300 && !m.clipped, 'the story is shown at full width, not cut to one letter');
  ok(m && m.below, 'the story sits on its own line under the controls');
  log(`${pass} passed, ${fail} failed`); return { passed: pass, failed: fail };
};
