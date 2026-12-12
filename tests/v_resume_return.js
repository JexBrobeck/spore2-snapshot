// UX01-F1: a cold return reopens the newest save, and no autosave replaces a waiting save before that.
// Run with Q= (production page): Q= W=430 H=932 node tests/serve.js tests/v_resume_return.js   (about 5 minutes)
module.exports = async (page, log) => {
  let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; log((c ? 'PASS ' : 'FAIL ') + m); };
  const readAuto = () => page.evaluate(() => window.__save.idb('readonly', st => st.get('auto')).then(r => r ? { year: r.meta.year, when: r.meta.when, size: r.bytes ? r.bytes.length : null } : null));
  const year = () => page.evaluate(() => Math.round(window.__planet.year || 0));
  const ready = () => page.waitForFunction(() => window.__save && window.Saves && window.__planet, null, { timeout: 60000 });
  await ready();
  // Part A: a first visit starts through the player's own Start on the start screen (no saves yet)
  const startBtn = page.locator('[data-act="start"]'); const hadStart = await startBtn.count().then(n => n > 0 && startBtn.first().isVisible());
  ok(hadStart, 'a first visit shows the start screen'); if (hadStart) await startBtn.first().click();
  await ready(); await page.waitForTimeout(30000);
  await page.evaluate(() => Saves.autosave('', true)); await page.waitForTimeout(1500); // setup only: make sure session 1 has an autosave
  const A = await readAuto(); log('session 1 autosave', JSON.stringify(A)); ok(A && A.year > 1, 'session 1 has an autosave past year 1');
  // Part B: a cold return opens that save by itself and says so
  await page.reload(); await ready();
  let banner = ''; for (let i = 0; i < 40 && !/Welcome back/.test(banner); i++) { await page.waitForTimeout(250); banner = await page.evaluate(() => [...document.querySelectorAll('.fr-banner')].map(e => e.textContent).join(' | ')); }
  await page.waitForTimeout(3000);
  const y2 = await year(), msg = await page.evaluate(() => ((document.getElementById('savemsg') || {}).textContent || '').trim());
  log('after return: year', y2, 'savemsg', JSON.stringify(msg), 'banners', JSON.stringify(banner.slice(0, 200)));
  ok(y2 >= A.year, 'the returned world carries on from the saved year, not year 1');
  ok(/^Loaded/.test(msg), 'the save was opened by itself on return');
  ok(/Welcome back/.test(banner), 'the player is told the world was picked up');
  // Part C: a waiting save that cannot open by itself is never overwritten (the hold, without any forced save)
  await page.evaluate(() => window.__save.idb('readwrite', st => st.put({ v: 1, bytes: new Uint8Array([1, 2, 3]), meta: { name: 'Autosave', planet: 'Ixlo', year: 777, when: Date.now() } }, 'auto')));
  await page.reload(); await ready(); await page.waitForTimeout(5000);
  const m3 = await page.evaluate(() => ((document.getElementById('savemsg') || {}).textContent || '').trim()); log('unreadable save on return: savemsg', JSON.stringify(m3));
  ok(/kept but could not open/.test(m3), 'the player is told the save is kept and how to get it');
  log('waiting 130 s with no input: the 2-minute autosave comes due while the save waits');
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); // the hidden-tab path runs too (document is visible here, so it only exercises the listener)
  await page.waitForTimeout(130000);
  const C = await readAuto(), m4 = await page.evaluate(() => ((document.getElementById('savemsg') || {}).textContent || '').trim());
  log('autosave after 130 s', JSON.stringify(C), 'savemsg', JSON.stringify(m4), 'world year', await year());
  ok(C && C.year === 777 && C.size === 3, 'the waiting save is untouched after the autosave came due');
  ok(/Autosave is waiting/.test(m4), 'the refused autosave says why');
  // Part D: a deliberate new game releases the hold
  await page.evaluate(() => { const b = document.getElementById('newgame'); if (b) b.click(); }); await page.waitForTimeout(800);
  const sb = page.locator('[data-act="start"]'); if (await sb.count()) await sb.first().click();
  await ready(); await page.waitForTimeout(3000); await page.evaluate(() => Saves.autosave('', true)); await page.waitForTimeout(2000);
  const D = await readAuto(); log('after a new game and a save', JSON.stringify(D)); ok(D && D.size > 3 && D.year !== 777, 'a new game started on purpose saves normally again');
  log(`${pass} passed, ${fail} failed`); return { passed: pass, failed: fail };
};
