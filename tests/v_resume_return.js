// UX01-F1: a cold return reopens the newest save, and no autosave replaces it before that. Run with Q= (production page): Q= node tests/serve.js tests/v_resume_return.js
module.exports = async (page, log) => {
  let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; log((c ? 'PASS ' : 'FAIL ') + m); };
  const readAuto = () => page.evaluate(() => window.__save.idb('readonly', st => st.get('auto')).then(r => r ? { year: r.meta.year, when: r.meta.when } : null));
  const state = () => page.evaluate(() => ({ year: Math.round(window.__planet.year || 0), sp: (window.__planet.species || []).length, hash: window.Saves.hash ? window.Saves.hash(window.Saves.snapshot()) : null }));
  await page.waitForFunction(() => window.__save && window.Saves && window.__planet, null, { timeout: 60000 });
  await page.evaluate(() => { if (window.__startScreen) __startScreen.close(); });
  await page.waitForTimeout(30000);
  await page.evaluate(() => Saves.autosave('', true)); await page.waitForTimeout(1500);
  const A = await readAuto(); log('session 1 autosave', JSON.stringify(A));
  ok(A && A.year > 1, 'session 1 wrote an autosave past year 1');
  await page.reload();
  await page.waitForFunction(() => window.__save && window.Saves && window.__planet, null, { timeout: 60000 });
  await page.waitForTimeout(8000);
  const s2 = await state(); const msg = await page.evaluate(() => ((document.getElementById('savemsg') || {}).textContent || '').trim());
  log('after return', JSON.stringify(s2), 'savemsg', JSON.stringify(msg));
  ok(s2.year >= A.year, 'the returned world carries on from the saved year, not year 1');
  ok(/^Loaded/.test(msg), 'the save was opened by itself on return');
  log('waiting 130 s with no input');
  await page.waitForTimeout(130000);
  const B = await readAuto(); const s3 = await state(); log('autosave after 130 s', JSON.stringify(B), 'world', JSON.stringify(s3));
  ok(B && B.year >= A.year, 'the autosave still holds the returning world (no fresh-world overwrite)');
  ok(s3.year > s2.year, 'the resumed world runs');
  log(`${pass} passed, ${fail} failed`); return { passed: pass, failed: fail };
};
